// Contrôle géographique du registre territorial : doublons, superpositions, lieux dans l'eau, accès et rattachements
// manquants, distances, correspondances entre surface et souterrains, sites économiques sans métier représenté.
// Usage : node tools/verifier-territoire.mjs [--detail]   Échoue sur les défauts durs (identifiants, références).
import { DB, registerExtension } from '../src/registry.js';
import { initProvince, layoutOf } from '../src/province.js';
import { initRivers, riverNear } from '../src/rivers.js';
import base from '../content/base.js'; import places from '../content/stirland-localites.js'; import rivers from '../content/stirland-rivieres.js';
registerExtension(base); initRivers(rivers); initProvince(places);
const T = await import('../src/territoire.js'), { METIERS, fonctionDe } = await import('../src/metiers.js'), { JOBS } = await import('../src/people.js').catch(() => ({ JOBS: {} }));
const detail = process.argv.includes('--detail'), L = T.lieuxDuTerritoire(), surface = L.filter((r) => r.famille !== 'souterrain'), R = {}, durs = [];
const note = (k, texte) => { (R[k] ??= []).push(texte); };
const rayon = (r) => T.emprise(r); /* emprise estimée pour les localités ; exacte pour les sites et les lieux remarquables */
// 1. identifiants et références
for (const id of T.identifiantsEnDouble()) durs.push('identifiant en double : ' + id);
for (const r of L) { if (r.rattachement && T.lieu(r.rattachement)?.source !== 'localite') durs.push(`${r.id} : rattaché à ${r.rattachement}, qui n'est pas une localité`); if (r.source === 'galerie') for (const b of r.acces.souterrain) if (T.lieu(b)?.source !== 'remarquable') durs.push(`${r.id} : bout de galerie inconnu ${b}`); if (r.source === 'cite' && T.lieu(r.acces.souterrain[0])?.source !== 'galerie') durs.push(`${r.id} : cité sans galerie`); }
// 2. superpositions et doublons de sites
for (const a of surface) for (const x of T.lieuxProches(a.gx, a.gz, 900)) { const b = x.lieu; if (b.id <= a.id) continue; const ra = rayon(a), rb = rayon(b); if (x.d < (ra + rb) * 0.8) { const couple = [a.source, b.source].sort().join(' / '); note('superpositions ' + couple, `${a.nom} (${a.type}) et ${b.nom} (${b.type}) : ${Math.round(x.d)} m pour ${Math.round(ra + rb)} m d'emprises`); }
  if (a.type === b.type && a.source !== b.source && x.d < 400) note('doublons entre générateurs', `${a.nom} [${a.source}] et ${b.nom} [${b.source}] à ${Math.round(x.d)} m`); if (a.type === b.type && a.source === b.source && x.d < 60) note('doublons dans un même registre', `${a.nom} et ${b.nom} à ${Math.round(x.d)} m`); }
// 3. dans l'eau
for (const r of surface) { const q = riverNear(r.gx, r.gz); if (q && q.d < q.w / 2 && r.type !== 'quai') note('centre dans un cours d’eau', `${r.nom} (${r.type}) dans ${q.name || 'un cours d’eau'}, large de ${q.w.toFixed(0)} m`); }
// 4. accès
for (const r of surface) { if (r.source === 'localite' && !r.acces.voies) note('localités sans route ni chemin', r.nom + ' (' + r.type + ')'); if (r.source === 'rural' && !r.acces.voies) note('sites ruraux sans chemin', r.nom); }
// 5. distances au rattachement
for (const r of surface) { const p = r.rattachement && T.lieu(r.rattachement); if (!p) { if (r.source !== 'localite' || r.ref.type) note('sans rattachement', r.nom + ' (' + r.type + ')'); continue; } const km = Math.hypot(r.gx - p.gx, r.gz - p.gz) / 1000, max = r.source === 'remarquable' ? 16 : r.source === 'rural' ? 8 : 6; if (km > max) note('loin de leur rattachement', `${r.nom} à ${km.toFixed(1)} km de ${p.nom}`); }
// 6. surface et souterrains
for (const r of L.filter((x) => x.source === 'remarquable' && x.sousType)) if (!r.acces.souterrain.length) note('ouvrages nains sans passage souterrain', `${r.nom} (${r.sousType})`);
// 6 bis. relief : altitude, pente et accès de tous les sites de surface
const { height } = await import('../src/terrain.js'), { placesNear } = await import('../src/province.js'), H = (x, z) => height(x, z, placesNear(x, z, 900)), cond = {}; let altMin = 1e9, altMax = -1e9;
for (const r of surface) { const q = T.reliefDe(r, H); cond[q.condition] = (cond[q.condition] || 0) + 1; altMin = Math.min(altMin, q.alt); altMax = Math.max(altMax, q.alt); const bati = r.source === 'rural' || (r.source === 'localite' && r.ref.type); if (bati && q.pente > T.REGLES_ACCES.pied) note('bâtis sur pente impraticable', `${r.nom} (${r.type}) : ${q.pente}° sur son emprise`); if (bati && q.condition === 'escarpé') note('accès escarpés', `${r.nom} (${r.type}) : ${q.penteAcces}° sur l'accès`); if (q.franchissement && r.source === 'rural') note('accès coupés par un cours d’eau', r.nom); }
console.log(`Relief : altitudes de ${Math.round(altMin)} à ${Math.round(altMax)} m ; accès ` + Object.entries(cond).map(([k, n]) => `${k} ${n}`).join(', '));
// 7. sites économiques sans métier représenté
const metiers = new Set([...Object.values(METIERS).flatMap((m) => m.nom || []), ...Object.keys(JOBS || {})]); const sans = {}; for (const r of L.filter((x) => x.source === 'rural')) if (r.activite?.metier && !metiers.has(r.activite.metier) && !METIERS[fonctionDe({ title: r.activite.metier })]) sans[r.activite.metier] = (sans[r.activite.metier] || 0) + 1; for (const [m, n] of Object.entries(sans)) note('métiers de sites absents du référentiel', `${m} : ${n} sites`);
// Rapport
const B = T.bilanTerritoire(); console.log(`${B.lieux} lieux : ` + Object.entries(B.familles).map(([f, v]) => `${f} ${v.total}`).join(', '));
const M = L.filter((r) => r.type === 'moulin'); console.log(`Moulins : ${M.filter((r) => r.sousType === 'eau').length} à eau, ${M.filter((r) => r.sousType === 'vent').length} à vent`);
for (const [k, v] of Object.entries(R).sort((a, b) => b[1].length - a[1].length)) { console.log(`\n${k} : ${v.length}`); for (const t of v.slice(0, detail ? 40 : 4)) console.log('  ' + t); }
console.log(`\nDéfauts durs : ${durs.length}`); for (const d of durs.slice(0, 20)) console.log('  ' + d); if (durs.length) process.exit(1);

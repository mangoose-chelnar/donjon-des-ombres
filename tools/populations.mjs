// Populations de la province, hors jeu. Trois usages :
//   node tools/populations.mjs mesurer [années]     fait vivre la province et affiche l'évolution des factions
//   node tools/populations.mjs apprendre [années]   même chose, apprentissage ouvert ; écrit src/strategie/poids-candidat.js
//   node tools/populations.mjs valider [années]     confronte les poids en service et les poids candidats sur les mêmes
//                                                   graines, poids figés ; ajouter --adopter pour remplacer si le verdict est bon
// En jeu les poids sont figés : un réseau ne change de comportement que par cette porte.
import { writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { registerExtension, DB } = await import(root + 'src/registry.js');
const rivers = await import(root + 'src/rivers.js'); rivers.initRivers((await import(root + 'content/stirland-rivieres.js')).default);
registerExtension((await import(root + 'content/base.js')).default);
const P = await import(root + 'src/province.js'); P.initProvince((await import(root + 'content/stirland-localites.js')).default);
const Pop = await import(root + 'src/populations.js'), M = await import(root + 'src/strategie/monde.js');
const [mode = 'mesurer', a2] = process.argv.slice(2).filter((s) => !s.startsWith('--')), years = +a2 || (mode === 'valider' ? 2 : 3), wb = DB.province.list[0];
const F = ['orques', 'gobelins', 'morts_vivants', 'brigands', 'hommes_betes', 'empire', 'faune'];
function run(opts, show) { Pop.resetPopulations(); const S = Pop.initPopulations(null, opts), start = Pop.provinceReport().populations; Pop.advanceTo(0, wb.gx, wb.gz);
  for (let d = 1; d <= years * 400; d++) { Pop.advanceTo(d, wb.gx, wb.gz); if (show && d % 200 === 0) { const r = Pop.provinceReport(); console.log('jour ' + String(d).padStart(4), F.map((f) => f.slice(0, 7) + ' ' + Math.round(r.populations[f])).join('  '), '| camps', r.groupes.camp, 'hordes', r.groupes.horde, 'armées', r.groupes.armee); } }
  return { start, end: Pop.provinceReport().populations, counters: S.counters, errors: M.validateWorld(S), S }; }
if (mode === 'mesurer' || mode === 'apprendre') {
  const r = run({ learn: mode === 'apprendre' }, true);
  console.log('\nBilan sur ' + years + ' ans :'); for (const f of F) console.log('  ' + f.padEnd(14), String(r.start[f]).padStart(6), '→', String(Math.round(r.end[f])).padStart(6), ((r.end[f] / r.start[f] - 1) * 100).toFixed(0).padStart(5) + ' %');
  console.log('  raids réussis', r.counters.raid_reussi || 0, '· repoussés', r.counters.raid_repousse || 0, '· affrontements', r.counters.affrontement || 0, '· comptes', r.errors.length ? r.errors.slice(0, 3) : 'justes');
  if (mode === 'apprendre') { writeFileSync(root + 'src/strategie/poids-candidat.js', '// Poids candidats, appris hors jeu par tools/populations.mjs ; à valider avant adoption\nexport default ' + JSON.stringify(M.exportWeights(r.S)) + ';\n'); console.log('Poids candidats écrits : src/strategie/poids-candidat.js. Les confronter : node tools/populations.mjs valider'); }
} else if (mode === 'valider') {
  if (!existsSync(root + 'src/strategie/poids-candidat.js')) { console.log("Pas de poids candidats : lancer d'abord « node tools/populations.mjs apprendre »."); process.exit(1); }
  const cand = (await import(pathToFileURL(root + 'src/strategie/poids-candidat.js').href)).default, rows = [];
  for (const seed of [2522, 77, 4011]) for (const [name, w] of [['en service', undefined], ['candidat', cand]]) { const r = run({ seed, learn: false, ...(w ? { weights: w } : {}) }); rows.push({ seed, name, r });
    console.log(`graine ${String(seed).padStart(4)} ${name.padEnd(10)}`, F.map((f) => f.slice(0, 7) + ' ' + Math.round(r.end[f])).join('  '), '| raids réussis', r.counters.raid_reussi || 0); }
  // Verdict : comptes justes, aucune faction hostile au-delà de quatre fois son départ, Empire à 60 % au moins, pas plus de 25 % de raids réussis en plus
  const cur = rows.filter((x) => x.name === 'en service'), nw = rows.filter((x) => x.name === 'candidat'), raids = (l) => l.reduce((a, x) => a + (x.r.counters.raid_reussi || 0), 0), bad = [];
  for (const x of nw) { if (x.r.errors.length) bad.push('comptes faux (graine ' + x.seed + ')'); for (const f of F.slice(0, 5)) if (x.r.end[f] > x.r.start[f] * 4) bad.push(f + ' × ' + (x.r.end[f] / x.r.start[f]).toFixed(1) + ' (graine ' + x.seed + ')'); if (x.r.end.empire < x.r.start.empire * 0.6) bad.push('Empire effondré (graine ' + x.seed + ')'); }
  if (raids(nw) > raids(cur) * 1.25) bad.push('raids réussis : ' + raids(nw) + ' contre ' + raids(cur));
  console.log(bad.length ? '\nVerdict : REFUSÉ — ' + bad.join(' ; ') : '\nVerdict : accepté.');
  if (!bad.length && process.argv.includes('--adopter')) { copyFileSync(root + 'src/strategie/poids.js', root + 'src/strategie/poids-precedent.js'); writeFileSync(root + 'src/strategie/poids.js', '// Poids validés par tools/populations.mjs\nexport default ' + JSON.stringify(cand) + ';\n'); console.log('Poids candidats adoptés (les précédents sont gardés dans poids-precedent.js).'); }
} else console.log('Mode inconnu : mesurer, apprendre ou valider.');

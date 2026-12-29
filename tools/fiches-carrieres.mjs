// Régénère les fiches « en lecture humaine » de la section 16.3 du cahier des carrières à partir du catalogue importé,
// pour qu'elles ne s'écartent jamais des tables. node tools/fiches-carrieres.mjs [--ecrire | --verifier]
import { readFileSync, writeFileSync } from 'node:fs';
import { VOCATIONS, CARRIERES, ADMISSIONS, DEBOUCHES, RECONVERSIONS } from '../src/carrieres/catalogue.js';
const C = Object.fromEntries(CARRIERES.map((c) => [c.id, c])), nom = (id) => `${C[id].name} [${id}]`, liste = (ids) => (ids.length ? ids.map(nom).join('; ') + '.' : 'aucun.');
const out = [];
for (const v of VOCATIONS) { out.push(`--- ${v.name.toUpperCase()} ---`, '');
  for (const c of CARRIERES.filter((q) => q.vocationId === v.id)) { const p = ADMISSIONS[c.id], ri = Object.entries(RECONVERSIONS).filter(([, l]) => l.includes(c.id)).map(([f]) => f);
    out.push(`${c.name} [${c.id}] — ${c.tier === 'I' ? 'initiale' : 'avancée'}`, `  Création : ${c.tier === 'I' ? 'oui (0 XP)' : 'non'}`,
      `  Accès directs : ${liste(DEBOUCHES.filter((e) => e.to === c.id).map((e) => e.from))}`, `  Débouchés DI : ${liste(DEBOUCHES.filter((e) => e.from === c.id && e.rule === 'DI').map((e) => e.to))}`,
      `  Débouchés DA : ${liste(DEBOUCHES.filter((e) => e.from === c.id && e.rule === 'DA').map((e) => e.to))}`, `  Reconversions RI sortantes : ${liste(RECONVERSIONS[c.id] || [])}`);
    if (c.tier === 'I') { out.push('  Accès RI supplémentaires :'); for (const o of VOCATIONS) { if (o.id === v.id) continue; const l = ri.filter((f) => C[f].vocationId === o.id); if (l.length) out.push(`    ${o.name} : ${liste(l)}`); } }
    else out.push('  Accès RI supplémentaires : aucun (profession avancée).');
    out.push(`  Mentor : ${p.mentor}. Équipement de l'épreuve : ${p.equipment.join(', ')}.`, `  Épreuve : ${p.activity} Test : ${p.stat}.`, '  Coût de transition : 200 XP ; 0 PS ; appliquer DI/DA/RI selon la route.', ''); } }
const url = new URL('../docs/systeme-vocations-professions.txt', import.meta.url), t = readFileSync(url, 'utf8'), a = t.indexOf('--- GUERRIER ---'), b = t.indexOf('16.4 — TABLE EXHAUSTIVE');
if (a < 0 || b < 0) { console.log('section 16.3 introuvable'); process.exit(1); }
const neuf = t.slice(0, a) + out.join('\n') + '\n' + t.slice(b);
if (process.argv.includes('--verifier')) { console.log(neuf === t ? 'fiches à jour' : 'fiches DIFFÉRENTES des tables'); process.exit(neuf === t ? 0 : 1); }
if (process.argv.includes('--ecrire')) { writeFileSync(url, neuf); console.log(`${CARRIERES.length} fiches écrites`); } else console.log(out.slice(0, 14).join('\n'));

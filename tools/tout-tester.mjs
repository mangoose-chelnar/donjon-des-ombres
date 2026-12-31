// Lance toutes les suites du dépôt, pour qu'aucune ne soit oubliée. Usage : npm run test:tout
// Les suites qui demandent une préparation sont nommées ici, avec leur raison ; rien d'autre n'est sauté.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const dir = new URL('.', import.meta.url).pathname, SAUTEES = { 'test-kit-lieux.mjs': 'demande un kit exporté (node tools/export-kit-lieux.mjs)' };
// La matrice des compétences suit le code : elle est régénérée avant les suites (son test vérifie ensuite qu'elle est juste)
{ const m = spawnSync(process.execPath, [dir + 'matrice-competences.mjs'], { encoding: 'utf8' }); console.log((m.stdout || m.stderr || '').trim()); }
const suites = readdirSync(dir).filter((f) => /^(test-|verifier-).*\.mjs$/.test(f)).sort(), echecs = [];
for (const f of suites) { if (SAUTEES[f]) { console.log(`sautée  ${f} — ${SAUTEES[f]}`); continue; } const t = Date.now(), r = spawnSync(process.execPath, [dir + f, ...(f === 'verifier-assets.mjs' ? ['--rapport'] : [])], { encoding: 'utf8', timeout: 900000 });
  const ok = r.status === 0; console.log(`${ok ? 'ok     ' : 'ÉCHEC  '} ${f} (${((Date.now() - t) / 1000).toFixed(1)} s)`); if (!ok) { echecs.push(f); console.log((r.stderr || r.stdout || '').split('\n').filter((l) => !/^\s+at /.test(l)).slice(-8).join('\n')); } }
console.log(`\n${suites.length - Object.keys(SAUTEES).length - echecs.length} suites réussies, ${echecs.length} en échec${echecs.length ? ' : ' + echecs.join(', ') : ''}`); process.exit(echecs.length ? 1 : 0);

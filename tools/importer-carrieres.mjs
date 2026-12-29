// Importe le cahier des charges des vocations, professions et arbres (docs/systeme-vocations-professions.txt) vers le
// catalogue du jeu (src/carrieres/catalogue.js). Les lignes « machine » du document sont lues telles quelles : rien n'est
// ressaisi à la main. node tools/importer-carrieres.mjs [--verifier] (--verifier : compare sans écrire).
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../docs/systeme-vocations-professions.txt', import.meta.url), 'utf8').split('\n').map((l) => l.replace(/\r$/, ''));
const vocations = [], branches = [], talents = [], careers = [], knowHow = {}, spells = [], proofs = {}, equipment = {}, edges = [], reconv = {};
const VOC = { G: 'Guerrier', F: 'Forestier', R: 'Filou', L: 'Lettré' }, COEF = { P: 50, F: 75, N: 100, S: 150, D: 200, X: 0 };
let branch = null;
for (const l of src) { let m;
  if ((m = /^([A-ZÉ]+) \[([GFRL])\] : (.+)$/.exec(l))) vocations.push({ id: m[2], name: VOC[m[2]], branchIds: m[3].split('/').map((s) => m[2] + '-' + s.trim()) });
  else if ((m = /^\[([GFRL]-[A-Z]{3})\] (.+)$/.exec(l))) { branch = { id: m[1], vocationId: m[1][0], name: m[2].trim(), talentIds: [] }; branches.push(branch); }
  else if ((m = /^([GFRL]-[A-Z]{3})-(\d\d)\|([^|]+)\|([PAUC])\|(.+)$/.exec(l))) { const id = m[1] + '-' + m[2]; talents.push({ id, branchId: m[1], rank: +m[2], name: m[3].trim(), type: m[4], description: m[5].trim() }); branches.find((b) => b.id === m[1]).talentIds.push(id); }
  else if ((m = /^([GFRL]-[A-Z0-9]{3})\|([^|]+)\|([IA])\|([PFNSDX,]+)\|([\d,]+)\|([^|]*)\|([^|]*)\|([^|]*)$/.exec(l))) { const voc = vocations.find((v) => v.id === m[1][0]), aff = m[4].split(','), caps = m[5].split(',').map(Number);
    careers.push({ id: m[1], vocationId: m[1][0], name: m[2].trim(), tier: m[3], affinities: Object.fromEntries(voc.branchIds.map((b, i) => [b, aff[i]])), coefficients: Object.fromEntries(voc.branchIds.map((b, i) => [b, COEF[aff[i]]])), caps: Object.fromEntries(voc.branchIds.map((b, i) => [b, caps[i]])),
      plan: Object.fromEntries(m[6].split(',').filter(Boolean).map((s) => { const [k, v] = s.split(':'); return [k.trim(), +v]; })), knowHow: m[7].split(',').map((s) => s.trim()).filter(Boolean), exits: m[8].split(',').map((s) => s.trim()).filter(Boolean) }); }
  else if ((m = /^([A-ZÉ_]+) = (.+)$/.exec(l))) knowHow[m[1]] = m[2].trim();
  else if ((m = /^(S\d\d)\|([^|]+)\|([A-Z]+)\|([GFRL]-[A-Z]{3}-\d\d)\|(\d+)\|(.+)$/.exec(l))) spells.push({ id: m[1], name: m[2].trim(), path: m[3], talent: m[4], cost: +m[5], description: m[6].trim() });
  else if ((m = /^P\|([GFRL]-[A-Z0-9]{3})\|([^|]+)\|([^|]+)\|([A-Z]+)\|(.+)$/.exec(l))) proofs[m[1]] = { mentor: m[2].trim(), equipment: m[3].split(',').map((s) => s.trim()), stat: m[4], activity: m[5].trim() };
  else if ((m = /^E\|([A-Z_]+)\|(.+)$/.exec(l))) equipment[m[1]] = m[2].trim();
  else if ((m = /^D\|([GFRL]-[A-Z0-9]{3})\|([GFRL]-[A-Z0-9]{3})\|(DI|DA)\|(\d+)\|(\d+)\|(même|inter)\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)$/.exec(l))) { const q = (s) => (s === '-' ? null : s.split(':'));
    const r = q(m[7]), g = q(m[8]); edges.push({ from: m[1], to: m[2], rule: m[3], xp: +m[4], ps: +m[5], inter: m[6] === 'inter', rank: r ? { branch: r[0], min: +r[1] } : null, gain: g ? { stat: g[0], min: +g[1].replace('+', '') } : null, proof: m[9] !== '-', training: m[10] === '-' ? null : m[10].trim() }); }
  else if ((m = /^R\|([GFRL]-[A-Z0-9]{3})\|RI\|(\d+)\|(\d+)\|(\d+)\|[^|]*\|(.+)$/.exec(l))) reconv[m[1]] = m[5].split(',').map((s) => s.trim()); }
const STATS = [['M', 'Mouvement', 1, false], ['CC', 'Capacité de combat', 10, true], ['CT', 'Capacité de tir', 10, true], ['F', 'Force', 1, false], ['E', 'Endurance', 1, false], ['B', 'Blessures', 1, false], ['I', 'Initiative', 10, true], ['A', 'Attaques', 1, false], ['DEX', 'Dextérité', 10, true], ['CD', 'Commandement', 10, true], ['INT', 'Intelligence', 10, true], ['CL', 'Calme', 10, true], ['FM', 'Force mentale', 10, true], ['SOC', 'Sociabilité', 10, true]].map(([id, name, step, pct]) => ({ id, name, step, pct }));
const out = `// Catalogue des vocations, professions et arbres. FICHIER GÉNÉRÉ par tools/importer-carrieres.mjs à partir de
// docs/systeme-vocations-professions.txt : ne pas le modifier à la main, corriger le document et relancer l'import.
export const STATS = ${JSON.stringify(STATS)};
export const VOCATIONS = ${JSON.stringify(vocations)};
export const BRANCHES = ${JSON.stringify(branches)};
export const TALENTS = ${JSON.stringify(talents, null, 0).replace(/\},\{/g, '},\n{')};
export const CARRIERES = ${JSON.stringify(careers, null, 0).replace(/\},\{"id"/g, '},\n{"id"')};
export const SAVOIR_FAIRE = ${JSON.stringify(knowHow, null, 1)};
export const SORTS_SECOURS = ${JSON.stringify(spells, null, 1)};
export const ADMISSIONS = ${JSON.stringify(proofs, null, 0).replace(/\},"/g, '},\n"')};
export const MATERIEL = ${JSON.stringify(equipment, null, 1)};
export const DEBOUCHES = ${JSON.stringify(edges, null, 0).replace(/\},\{/g, '},\n{')};
export const RECONVERSIONS = ${JSON.stringify(reconv, null, 0).replace(/\],"/g, '],\n"')};
`;
const dest = new URL('../src/carrieres/catalogue.js', import.meta.url);
console.log(JSON.stringify({ vocations: vocations.length, branches: branches.length, talents: talents.length, professions: careers.length, savoirFaire: Object.keys(knowHow).length, sorts: spells.length, admissions: Object.keys(proofs).length, materiel: Object.keys(equipment).length, debouches: edges.length, reconversions: Object.values(reconv).reduce((s, l) => s + l.length, 0) }));
if (process.argv.includes('--verifier')) { const same = readFileSync(dest, 'utf8') === out; console.log(same ? 'catalogue à jour' : 'catalogue DIFFÉRENT du document'); process.exit(same ? 0 : 1); }
writeFileSync(dest, out);

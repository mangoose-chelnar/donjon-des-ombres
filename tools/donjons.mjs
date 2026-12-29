// Contrôle du générateur de donjons : node tools/donjons.mjs [graines=200] [--plan=type]
// Pour chaque type et chaque graine : tout est-il d'un seul tenant, la sortie, les escaliers, le chef et les coffres
// sont-ils atteignables, les occupants connus ? Avec --plan=crypte, affiche un donjon.
import { DONJONS, genererNiveau, distances, zonesDuDonjon, donjonDuLieu } from '../src/donjons.js';
import { MONSTERS, ITEMS } from '../src/data.js';
import LR from '../content/stirland-lieux-remarquables.js';
const N = +(process.argv.find((a) => /^\d+$/.test(a)) || 200), plan = process.argv.find((a) => a.startsWith('--plan='))?.slice(7);
if (plan) { for (let n = 1; n <= 2; n++) { const lv = genererNiveau(plan, 12345, n, 2); console.log(`\n${DONJONS[plan].nom}, niveau ${n} :`, JSON.stringify(lv.stats)); console.log(lv.map.join('\n')); } process.exit(0); }
let bad = 0; const out = {};
for (const type of Object.keys(DONJONS)) { const s = { niveaux: 0, cases: 0, occupants: 0, coffres: 0, profondeur: 0, min: 1e9, max: 0 };
  for (let k = 0; k < N; k++) for (let n = 1; n <= 3; n++) { const lv = genererNiveau(type, k * 2654435761 >>> 0, n, 3), g = lv.map.map((r) => r.split('')), find = (ch) => { for (let r = 0; r < g.length; r++) { const c = g[r].indexOf(ch); if (c >= 0) return [c, r]; } return null; };
    const start = find(n === 1 ? '<' : '+'), err = (m) => { bad++; if (bad < 8) console.log(`ERREUR ${type} graine ${k} niveau ${n} : ${m}`); };
    if (!start) { err('pas de départ'); continue; } const d = distances(g, start);
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) { const ch = g[r][c]; if (ch === '#') continue; if (d[r][c] < 0) err(`case ${ch} hors d'atteinte en ${c},${r}`); if (/[a-zB]/.test(ch) && !MONSTERS[lv.letters[ch]]) err('occupant inconnu ' + ch + ' ' + lv.letters[ch]); }
    if (n < 3 && !find('-')) err('pas de descente'); if (n === 3 && !find('B')) err('pas de chef');
    if (lv.map.join('').split('C').length - 1 !== lv.chests.length) err('coffres et butins ne se correspondent pas');
    for (const c of lv.chests) for (const it of c.items) if (!ITEMS[it]) err('objet inconnu ' + it);
    s.niveaux++; s.cases += lv.stats.cases; s.occupants += lv.stats.occupants; s.coffres += lv.stats.coffres; s.profondeur += lv.stats.profondeur; s.min = Math.min(s.min, lv.stats.cases); s.max = Math.max(s.max, lv.stats.cases); }
  out[type] = { niveaux: s.niveaux, casesMoy: Math.round(s.cases / s.niveaux), casesMin: s.min, casesMax: s.max, occupantsMoy: +(s.occupants / s.niveaux).toFixed(1), coffresMoy: +(s.coffres / s.niveaux).toFixed(1), profondeurMoy: Math.round(s.profondeur / s.niveaux) }; }
// même graine, même donjon
const a = JSON.stringify(genererNiveau('crypte', 42, 2, 3)), b = JSON.stringify(genererNiveau('crypte', 42, 2, 3)); if (a !== b) { bad++; console.log('ERREUR : non reproductible'); }
// lieux remarquables
const parType = {}; let avec = 0; for (const s of LR.sites) { const d = donjonDuLieu(s); if (!d) continue; avec++; parType[d.type] = (parType[d.type] || 0) + 1; Object.keys(zonesDuDonjon(s.id, d, 'x', { x: 0, z: 0 })).length === d.niveaux || bad++; }
console.log(JSON.stringify({ graines: N, erreurs: bad, types: out, lieux: { total: LR.sites.length, avecDonjon: avec, parType } }, null, 1));
process.exit(bad ? 1 : 0);

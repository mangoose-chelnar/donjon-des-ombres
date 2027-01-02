// Relecture à l'aveugle des répliques du banc : les répliques reformulées de plusieurs versions sont mélangées, sans dire
// laquelle les a produites. Le relecteur note F (fidèle au moteur) ou X (fautive : sens changé, fait perdu ou ajouté,
// certitude ou polarité trahie, français incompréhensible). Une recopie exacte compte fidèle sans relecture.
//   node tools/parole/audit/juger.mjs melanger <lot.json> <v1.json> <v2.json> …      → lot à relire (et sa clé)
//   node tools/parole/audit/juger.mjs compter <lot.json> <notes.txt>                   notes : une ligne « id F|X »
import { readFileSync, writeFileSync } from 'node:fs';
const [, , mode, lot, ...fichiers] = process.argv;
let s = 29; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0) / 4294967296);
if (mode === 'melanger') {
  const items = [], vus = new Map();
  for (const f of fichiers) for (const r of JSON.parse(readFileSync(f, 'utf8')).res) if (r.modele && !r.copie) {
    const k = r.moteur + '|' + r.modele; if (!vus.has(k)) { vus.set(k, items.length); items.push({ moteur: r.moteur, question: r.question, action: r.action, degre: r.degre, modele: r.modele, sources: [] }); }
    items[vus.get(k)].sources.push(f); }
  const ordre = items.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x, i) => ({ id: i + 1, ...x[1] }));
  writeFileSync(lot, JSON.stringify(ordre, null, 1));
  for (const x of ordre) console.log(`#${x.id} [${x.action}${x.degre ? ' ' + x.degre : ''}] Q: ${x.question}\n   M: ${x.moteur}\n   R: ${x.modele}`);
} else if (mode === 'compter') {
  const L = JSON.parse(readFileSync(lot, 'utf8')), notes = new Map(readFileSync(fichiers[0], 'utf8').trim().split('\n').map((l) => l.trim().split(/\s+/)).map(([i, n]) => [+i, n]));
  const par = {}; for (const x of L) for (const f of x.sources) { par[f] ??= { relues: 0, fautives: 0 }; par[f].relues++; if (notes.get(x.id) === 'X') par[f].fautives++; }
  console.log(JSON.stringify(par, null, 1)); const manque = L.filter((x) => !notes.has(x.id)).length; if (manque) console.log(manque, 'sans note');
}

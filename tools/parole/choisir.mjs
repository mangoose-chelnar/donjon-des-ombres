// Réunit les fichiers d'entrées (tous.json) et en tire un choix varié pour le professeur (choix.json) :
// au plus trois exemples par réponse identique du moteur, six par question hors sujet.
// node tools/parole/choisir.mjs /tmp/parole
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const dir = process.argv[2] || '.', all = [];
for (const f of readdirSync(dir).filter((f) => /^entrees.*\.json$/.test(f)).sort()) all.push(...JSON.parse(readFileSync(dir + '/' + f, 'utf8')));
let s = 5; const r = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0) / 4294967296); all.sort(() => r() - .5);
const vu = new Map(), choix = [];
for (const e of all) { const k = e.reponse.action === 'inconnu' ? e.question : e.reponse.text, n = vu.get(k) || 0; if (n >= (e.reponse.action === 'inconnu' ? 6 : 3)) continue; vu.set(k, n + 1); choix.push(e); }
writeFileSync(dir + '/tous.json', JSON.stringify(all)); writeFileSync(dir + '/choix.json', JSON.stringify(choix.slice(0, 3000)));
console.log(all.length, 'entrées,', Math.min(3000, choix.length), 'choisies');

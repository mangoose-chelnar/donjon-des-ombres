// Professeur : Gemma 4 E2B (Ollama, nommé gemma4e2b) reformule les réponses du moteur ; seules les répliques validées sont gardées.
// node tools/parole/professeur-lancer.mjs choix.json maitre.jsonl [requêtes parallèles]
import { construireMessages, validerReplique } from './professeur.mjs';
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
const [,, entree, sortie, par = 4, debut = 0, fin = 1e9] = process.argv, E = JSON.parse(readFileSync(entree, 'utf8')).slice(+debut, +fin);
const deja = new Set(existsSync(sortie) ? readFileSync(sortie, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).k) : []);
let n = 0, ok = 0; const t0 = Date.now();
async function un(e, k) {
  if (deja.has(k)) return;
  for (let essai = 0; essai < 2; essai++) {
    const r = await (await fetch('http://127.0.0.1:11434/api/chat', { method: 'POST', body: JSON.stringify({ model: 'gemma4e2b', messages: construireMessages(e), stream: false, think: false, options: { num_predict: 110, temperature: .75 + essai * .2, num_ctx: 1024, seed: k * 7 + essai } }) })).json();
    const v = validerReplique(r.message?.content, e);
    if (v) { ok++; appendFileSync(sortie, JSON.stringify({ k, ...e, cible: v }) + '\n'); return; }
  }
}
const file = E.map((e, i) => [e, +debut + i]);
await Promise.all(Array.from({ length: +par }, async () => { while (file.length) { const [e, k] = file.shift(); await un(e, k).catch(() => {}); if (++n % 50 === 0) console.log(n, ok, ((Date.now() - t0) / n).toFixed(0) + ' ms/ex'); } }));
console.log('fini', n, ok);

// Assemble le corpus du réseau de compréhension : paraphrases du professeur + questions du jeu, sans les jeux de test.
// Usage : node tools/parole/comprendre/corpus.mjs paraphrases.jsonl corpus.json
import { readFileSync, writeFileSync } from 'node:fs';
import '../../../src/dialogue-contenu.js';
import { TOPICS } from '../../../src/dialogue-registre.js';
const [,, src, dst] = process.argv, ici = (f) => new URL(f, import.meta.url);
const intentions = JSON.parse(readFileSync(ici('./intentions.json'), 'utf8')), questions = JSON.parse(readFileSync(ici('../questions.json'), 'utf8'));
const classes = [...Object.keys(TOPICS), ...Object.keys(intentions)];
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const tests = new Set(['../audit/comprehension.json', '../audit/comprehension-2.json', '../audit/intentions-sociales.json', '../audit/intentions-sociales-2.json'].flatMap((f) => JSON.parse(readFileSync(ici(f), 'utf8')).map(([q]) => norm(q))));
const vus = new Map(), ex = [];
const ajouter = (p, c) => { const k = norm(p); if (!k || tests.has(k)) return; if (vus.has(k)) { if (vus.get(k) !== c) vus.set(k, null); return; } vus.set(k, c); ex.push([p, c]); };
for (const l of readFileSync(src, 'utf8').split('\n').filter(Boolean)) { const { classe, phrases } = JSON.parse(l); for (const p of phrases) ajouter(p, classe); }
for (const [c, qs] of Object.entries(questions)) if (c !== '_libre') for (const q of qs) ajouter(q, c); // _libre mélange plusieurs intentions : écarté
for (const [c, t] of Object.entries(intentions)) for (const q of t.exemples) ajouter(q, c);
for (const [c, t] of Object.entries(TOPICS)) { ajouter(t.label, c); for (const a of t.aliases || []) ajouter(a, c); }
const propres = ex.filter(([p]) => vus.get(norm(p)) !== null && classes.includes(vus.get(norm(p))));
const par = {}; for (const [, c] of propres) par[c] = (par[c] || 0) + 1;
writeFileSync(dst, JSON.stringify({ classes, exemples: propres }));
console.log(propres.length, 'exemples,', classes.length, 'classes'); console.log(par);

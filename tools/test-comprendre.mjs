// Réseau de compréhension : traits identiques à l'entraînement (Python), chargement, qualité minimale sur les jeux de
// test écrits à la main, sujets ajoutés sans entraînement qui ne l'emportent jamais sur les mots-clés, coût par question.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import './../src/dialogue-contenu.js';
import { topicOf } from '../src/dialogues.js';
import { TOPICS } from '../src/dialogue-registre.js';
import { traits, normaliser, lireComprehension, completerSujets, sujetCompris } from '../src/comprendre.js';

// Valeurs calculées par tools/parole/comprendre/traits.py
assert.deepEqual(traits('Où est l’auberge ?').slice(0, 6), [22138, 21552, 352, 21808, 30142, 26668]);
assert.equal(traits('Sœur Élise vend du blé, 12 sacs !').length, 67);
assert.deepEqual(traits('  '), [0]);
assert.equal(normaliser('L’Œuvre de Sœur Élise'), 'l oeuvre de soeur elise');

const chemin = new URL('../assets/ia/comprendre.bin', import.meta.url), octets = statSync(chemin).size;
assert.ok(octets < 6e6, 'le réseau de compréhension reste léger');
const b = readFileSync(chemin), M = completerSujets(lireComprehension(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), TOPICS);
const sujets = new Set(Object.keys(TOPICS));
for (const id of sujets) assert.ok(M.classes.includes(id), 'chaque sujet du moteur a un prototype : ' + id);

// Qualité : règle du jeu (réseau, puis mots-clés) sur les deux jeux de test, jamais vus à l'entraînement
let ok = 0, n = 0, motscles = 0;
for (const f of ['comprehension.json', 'comprehension-2.json']) for (const [q, att] of JSON.parse(readFileSync(new URL('./parole/audit/' + f, import.meta.url), 'utf8'))) {
  const a = (Array.isArray(att) ? att : [att]).map((x) => (x === 'mission' ? 'aide' : x)); if (!a.some((x) => sujets.has(x))) continue;
  const t = topicOf(q), j = sujetCompris(M, q, sujets, t) ?? t; n++; if (a.includes(j)) ok++; if (a.includes(t)) motscles++;
}
assert.ok(ok / n >= 0.6, `compréhension : ${ok}/${n}`); assert.ok(ok > motscles + 30, 'nettement mieux que les mots-clés seuls');

// Un sujet ajouté après l'entraînement : désigné par ses mots-clés, il passe ; deviné par le réseau seul, jamais
M.ajouterClasse('essai_puits', ['Le puits du village', 'eau du puits', 'margelle']);
assert.equal(sujetCompris(M, 'Le puits du village', sujets, 'essai_puits'), 'essai_puits');
for (const q of ['Le puits du village est-il propre ?', 'On tire de l’eau où ?']) assert.notEqual(sujetCompris(M, q, sujets, null), 'essai_puits');

// Coût : la compréhension tourne dans le fil principal, elle doit rester négligeable
const t0 = performance.now(); for (let i = 0; i < 200; i++) M.classer('Est-ce que la route du sud est sûre en ce moment ?'); const ms = (performance.now() - t0) / 200;
assert.ok(ms < 5, 'moins de 5 ms par question');
console.log(JSON.stringify({ taille: (octets / 1e6).toFixed(1) + ' Mo', comprehension: `${ok}/${n}`, motsCles: `${motscles}/${n}`, msParQuestion: +ms.toFixed(2) }));

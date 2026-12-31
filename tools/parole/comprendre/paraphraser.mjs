// Corpus du réseau de compréhension : des façons variées de poser chaque question.
// Professeur (Gemma 4 E2B via Ollama) utilisé hors jeu seulement. Les jeux de test de tools/parole/audit/ sont exclus.
// Usage : node tools/parole/comprendre/paraphraser.mjs sortie.jsonl [appels par classe = 8] [parallèle = 4]
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import '../../../src/dialogue-contenu.js';
import { TOPICS } from '../../../src/dialogue-registre.js';

const [,, sortie = 'paraphrases.jsonl', APPELS = 8, PAR = 4] = process.argv;
const ici = (f) => new URL(f, import.meta.url);
const questions = JSON.parse(readFileSync(ici('../questions.json'), 'utf8'));
const intentions = JSON.parse(readFileSync(ici('./intentions.json'), 'utf8'));
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const tests = new Set(['../audit/comprehension.json', '../audit/comprehension-2.json'].flatMap((f) => JSON.parse(readFileSync(ici(f), 'utf8')).map(([q]) => norm(q))));

const classes = [
  ...Object.entries(TOPICS).map(([id, t]) => ({ id, label: t.label, description: [t.words, ...(t.aliases || [])].filter(Boolean).join(', '), exemples: (questions[id] || []).slice(0, 5) })),
  ...Object.entries(intentions).map(([id, t]) => ({ id, ...t })),
];
const ANGLES = [
  'sur un ton familier, comme un mercenaire un peu rustre',
  'sur un ton poli et soigné, comme un noble ou un érudit',
  'en phrases très courtes, parfois sans verbe',
  'de façon indirecte, sans jamais employer les mots du thème',
  'avec des tournures orales, des hésitations ou une petite faute de frappe',
  'en mentionnant un détail concret (un lieu, un objet, une personne inventée)',
  'comme un étranger qui découvre la région',
  'avec des questions longues qui donnent un peu de contexte',
];
const fait = existsSync(sortie) ? new Set(readFileSync(sortie, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).k)) : new Set();
// Par angle puis par classe : chaque classe est servie tôt, on peut arrêter à tout moment avec un corpus équilibré
const travaux = Array.from({ length: +APPELS }, (_, i) => classes.map((c) => ({ c, i, k: c.id + ':' + i }))).flat().filter((t) => !fait.has(t.k));

async function appel({ c, i, k }) {
  const prompt = `Monde : un jeu de rôle de fantasy médiévale, un aventurier parle à un habitant d'un village.
Thème : « ${c.label} » (${c.description}).
Exemples : ${c.exemples.map((e) => '« ' + e + ' »').join(' ')}
Écris 15 phrases différentes que l'aventurier pourrait dire à l'habitant sur ce thème, ${ANGLES[i % ANGLES.length]}.
Varie le vocabulaire et la structure ; ne recopie pas les exemples. En français. Une phrase par ligne, sans numéro ni guillemets.`;
  const r = await fetch('http://127.0.0.1:11434/api/generate', { method: 'POST', body: JSON.stringify({ model: 'gemma4e2b', prompt, stream: false, think: false, options: { temperature: 0.9, num_predict: 420, seed: i + 1 } }) });
  const txt = (await r.json()).response || '';
  const lignes = [...new Set(txt.split('\n').map((l) => l.replace(/^\s*[-*\d.)]+\s*/, '').replace(/^[«"“]\s*|\s*[»"”]$/g, '').trim()).filter((l) => l.length >= 3 && l.length <= 140 && !/[<>{}#|@]|https?:/.test(l) && !tests.has(norm(l))))];
  appendFileSync(sortie, JSON.stringify({ k, classe: c.id, phrases: lignes }) + '\n');
  return lignes.length;
}
let n = 0, total = 0; const t0 = Date.now();
await Promise.all(Array.from({ length: +PAR }, async () => { while (travaux.length) { const t = travaux.shift(); try { total += await appel(t); } catch (e) { console.error(t.k, e.message); } if (++n % 20 === 0) console.log(n, 'appels', total, 'phrases', Math.round((Date.now() - t0) / 1000) + ' s'); } }));
console.log('fini', n, 'appels', total, 'phrases');

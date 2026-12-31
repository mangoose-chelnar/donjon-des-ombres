// Compréhension des questions reformulées, sur les jeux de test écrits à la main (jamais utilisés à l'entraînement).
// Usage : node tools/parole/audit/comprendre.mjs [jeu.json…] [--modele assets/ia/comprendre.bin] [--detail]
import { readFileSync } from 'node:fs';
import '../../../src/dialogue-contenu.js';
import { topicOf } from '../../../src/dialogues.js';
import { TOPICS } from '../../../src/dialogue-registre.js';
import { lireComprehension, completerSujets, sujetCompris, VERS_SUJET } from '../../../src/comprendre.js';

const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
const chemin = opt('--modele'), detail = args.includes('--detail'), jeux = args.filter((a) => !a.startsWith('--'));
const fichiers = jeux.length ? jeux : ['comprehension.json', 'comprehension-2.json'];
let M = null; if (chemin) { const b = readFileSync(chemin); M = completerSujets(lireComprehension(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), TOPICS); }
const sujets = new Set(Object.keys(TOPICS)), vers = (c) => VERS_SUJET[c] ?? c;
const bon = (att, x) => x != null && (Array.isArray(att) ? att : [att]).some((a) => a === x || vers(a) === vers(x));
const S = { motscles: [0, 0], reseau: [0, 0], intentions: [0, 0], jeu: [0, 0] }, compte = (k, ok) => { S[k][1]++; if (ok) S[k][0]++; };
for (const f of fichiers) for (const [q, att] of JSON.parse(readFileSync(new URL(f.includes('/') ? 'file://' + f : './' + f, import.meta.url), 'utf8'))) {
  if (att == null) continue;
  const sujet = (Array.isArray(att) ? att : [att]).some((a) => sujets.has(vers(a)));
  const t = topicOf(q), r = M?.classer(q)[0], jeu = M ? (sujetCompris(M, q, sujets, t) ?? t) : t;
  if (sujet) { compte('motscles', bon(att, t)); compte('jeu', bon(att, jeu)); if (M) compte('reseau', bon(att, r.classe)); }
  else if (M) compte('intentions', bon(att, r.classe));
  if (detail) console.log([bon(att, jeu) ? 'OK' : '--', q, JSON.stringify(att), 'mots-clés=' + t, M ? 'réseau=' + r.classe + ' ' + r.p.toFixed(2) : ''].join(' | '));
}
const pc = ([a, n]) => `${a}/${n} (${n ? Math.round(100 * a / n) : 0} %)`;
console.log('Sujets, mots-clés seuls :', pc(S.motscles));
if (M) { console.log('Sujets, réseau seul :', pc(S.reseau)); console.log('Sujets, règle du jeu (réseau puis mots-clés) :', pc(S.jeu)); console.log('Intentions hors sujets (mission, négociation…), réseau :', pc(S.intentions)); }

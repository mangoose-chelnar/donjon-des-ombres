// Préparation des exemples d'entraînement du modèle de parole (voir tools/parole/README.md).
// Entrées : réponses du moteur (entrees*.json) et reformulations du professeur (maitre.jsonl). Sortie : jetons.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { masquer, invite, etiquette, sansGuillemets, Jetons, BALISES, FENTES, validerReplique } from '../../src/parole-modele.js';
import { profession } from '../../src/dialogues.js';
const dir = process.argv[2] || '/tmp/ia', VOCAB = +(process.argv[3] || 3000), REPRISE = process.argv[4] || null; // REPRISE : jetons.json d'un modèle à affiner (même vocabulaire)
const tous = JSON.parse(readFileSync(dir + '/tous.json', 'utf8')), maitre = existsSync(dir + '/maitre.jsonl') ? readFileSync(dir + '/maitre.jsonl', 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const Q = JSON.parse(readFileSync(dir + '/questions.json', 'utf8'));
let graine = 3; const alea = () => ((graine = Math.imul(graine ^ (graine >>> 15), 2246822507) + 0x6d2b79f5 >>> 0) / 4294967296), un = (a) => a[Math.floor(alea() * a.length)];
// Mots communs : tout mot que le corpus écrit au moins une fois en minuscules
const communs = new Set(); const noter = (t) => { for (const w of String(t).match(/[\p{L}\p{M}]+/gu) || []) if (w === w.toLocaleLowerCase('fr')) communs.add(w); };
for (const e of [...tous, ...maitre]) { noter(e.reponse.text); noter(e.question); if (e.cible) noter(e.cible); }
for (const l of Object.values(Q)) l.forEach(noter);
// Noms de métier : les titres des habitants, au masculin comme au féminin (un mot seul)
const metiers = [...new Set([...tous, ...maitre].map((e) => String(e.npc.title || '').toLocaleLowerCase('fr')).filter((t) => /^[\p{L}-]+$/u.test(t)))].sort();
const profil = (e) => ({ metier: profession(e.npc), peuple: e.npc.race || 'humain', age: e.npc.age === 'enfant' || e.npc.age === 'adolescent' ? e.npc.age : 'adulte', lien: (e.memoire?.affinity || 0) >= .25 ? 'ami' : (e.memoire?.visits || 0) > 1 ? 'revu' : 'inconnu', titre: e.npc.title });
const ex = [], rejet = { nom: 0, vide: 0 };
// Groupe d'un exemple : la réponse du moteur, noms et nombres effacés. La validation tient des groupes entiers à part, pour
// qu'aucune quasi-copie d'un exemple appris n'y figure (elle surestimerait ce que le modèle sait faire de neuf).
const groupe = (e) => String(e.reponse.text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\d+/g, '#').replace(/(?<![\p{L}])\p{Lu}[\p{L}’'-]*/gu, '@').replace(/[^a-z#@]+/g, ' ').trim();
function ajouter(e, cible, mode) {
  if (mode === 'libre' && !validerReplique(cible, e, { lexique: communs, metiers: new Set(metiers.map((w) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) })) { rejet.controle = (rejet.controle || 0) + 1; return; }
  const m = masquer(e, communs), avant = m.carte.size, cm = m.remplacer(sansGuillemets(cible));
  if (m.carte.size !== avant) { rejet.nom++; return; } // la cible nomme ce que l'entrée ne nomme pas : écartée
  if (!cm || cm.length < 2) { rejet.vide++; return; }
  ex.push({ src: invite(profil(e), etiquette(e.reponse), m, mode), tgt: cm + '<f>', mode, g: groupe(e) });
}
for (const e of maitre) ajouter(e, e.cible, 'libre');
// Copie fidèle : le modèle apprend aussi à redire exactement, ce qui tient ses reformulations près des faits
for (const e of tous) if (e.reponse.action !== 'inconnu') ajouter({ ...e, question: un(Q[e.topic] || Q.quotidien) }, e.reponse.text, 'copie');
// --- BPE : fusions apprises sur les mots du corpus (même découpage que Jetons.encode)
const ATOMES = new RegExp('(' + [...BALISES, ...FENTES].join('|') + ')'), MOTS = / ?[\p{L}\p{M}]+|\d| ?[^\s\p{L}\p{M}\d]/gu, freq = new Map();
for (const { src, tgt } of ex) for (const p of (src + tgt).split(ATOMES)) if (p && !BALISES.includes(p) && !FENTES.includes(p)) for (const m of p.match(MOTS) || []) { const k = m.replace(/^ /, '▁'); freq.set(k, (freq.get(k) || 0) + 1); }
const mots = [...freq].map(([w, f]) => ({ s: [...w], f })), car = new Map(); for (const { s, f } of mots) for (const c of s) car.set(c, (car.get(c) || 0) + f);
const ancien = REPRISE ? JSON.parse(readFileSync(REPRISE, 'utf8')) : null;
const vocab = ancien ? [...ancien.vocab] : [...BALISES, ...FENTES, ...[...car].filter(([, f]) => f >= 2).sort((a, b) => b[1] - a[1]).map(([c]) => c)], fusions = ancien ? [...ancien.fusions] : [];
while (!ancien && vocab.length < VOCAB) {
  const paires = new Map(); for (const { s, f } of mots) for (let i = 0; i < s.length - 1; i++) { const k = s[i] + ' ' + s[i + 1]; paires.set(k, (paires.get(k) || 0) + f); }
  let best = null, bf = 1; for (const [k, f] of paires) if (f > bf) { bf = f; best = k; } if (!best) break;
  const [a, b] = best.split(' '), ab = a + b; fusions.push(best); vocab.push(ab);
  for (const w of mots) { const s = w.s; if (s.length < 2) continue; for (let i = 0; i < s.length - 1; i++) if (s[i] === a && s[i + 1] === b) s.splice(i, 2, ab); }
}
const J = new Jetons({ vocab, fusions }), seqs = ex.map(({ src, tgt, mode, g }) => ({ s: J.encode(src), t: J.encode(tgt), mode, g }));
writeFileSync(dir + '/jetons.json', JSON.stringify({ vocab, fusions, communs: [...communs].sort(), metiers, seqs }));
const L = seqs.map((q) => q.s.length + q.t.length).sort((a, b) => a - b), inc = seqs.reduce((n, q) => n + [...q.s, ...q.t].filter((i) => i === 1).length, 0);
console.log({ exemples: ex.length, libre: ex.filter((e) => e.mode === 'libre').length, rejet, vocab: vocab.length, communs: communs.size, longueur: { mediane: L[L.length >> 1], max: L.at(-1), p99: L[Math.floor(L.length * .99)] }, inconnus: inc, jetons: L.reduce((a, b) => a + b, 0) });
console.log(ex.slice(0, 2), ex.find((e) => e.mode === 'copie'));

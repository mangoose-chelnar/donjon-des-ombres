// Modèle de parole du jeu : jetons, masquage des noms, réseau, contrôle des répliques. Aucun téléchargement.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { lireModele, masquer, demasquer, invite, validerReplique, Jetons, FENTES } from '../src/parole-modele.js';
import { profilIA } from '../src/dialogue-ia.js';
import { stateOf, begin, answer } from '../src/dialogues.js';

const chemin = new URL('../assets/ia/parole.bin', import.meta.url), taille = statSync(chemin).size;
assert.ok(taille < 40e6, 'le modèle tient sous 40 Mo');
const b = readFileSync(chemin), M = lireModele(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), J = M.jetons;
const garde = { id: 'x:g', name: 'Ulrich Stein', title: 'Garde', role: 'villager' }, base = { day: 10, hour: 11, placeId: 'x', placeName: 'Hirschfeld', facts: [] };

// --- Jetons : aller-retour exact, balises et fentes atomiques
for (const t of ['Le pain se négocie autour de #1 couronnes le lot.', 'On m’a dit qu’un raid a ravagé @1. Je n’en suis pas certain !', 'Ça, c’est des affaires de grands…']) assert.equal(J.decode(J.encode(t)), t);
assert.equal(J.encode('<q>@N<r>').length, 3);

// --- Masquage : noms et nombres remplacés, remis à l'identique ; une fente inconnue fait refuser la réplique
const rep = { action: 'rumeur', text: '« On m’a dit qu’un raid a ravagé les environs près de Krähwinkel, il y a 3 jours. Je n’en suis pas certain. »' };
const m = masquer({ npc: garde, ctx: base, question: 'Et Ulrich, que pense-t-il de Hirschfeld ?', reponse: rep }, M.communs);
assert.ok(!/Krähwinkel|3 jours|Ulrich|Hirschfeld/.test(m.fait + m.question), m.fait + ' / ' + m.question);
assert.equal(demasquer(m.fait, m.carte), 'On m’a dit qu’un raid a ravagé les environs près de Krähwinkel, il y a 3 jours. Je n’en suis pas certain.');
assert.equal(demasquer('Rien à @6.', m.carte), null);
// Le nom de famille, partagé par toute la maison, n'est pas pris pour celui du personnage
assert.ok(masquer({ npc: garde, ctx: base, question: '', reponse: { action: 'franc', text: 'Je connais Ilse Stein.' } }, M.communs).fait.includes('@'));

// --- Ce que reçoit le modèle : la réplique autorisée, jamais le fait gardé secret
{ const s = stateOf({}), ctx = { ...base, facts: [{ id: 's', topic: 'securite', day: 10, detail: 'Le trésor est caché sous la chapelle.', short: 'Un trésor existe.', quality: 1, ttl: 5, secret: 1 }] }; begin(s, garde, ctx);
  const r = answer(s, garde, ctx, 'securite'); assert.equal(r.action, 'refus');
  const p = invite(profilIA(garde, {}), r.action, masquer({ npc: garde, ctx, question: 'Où est le trésor ?', reponse: r }, M.communs)); assert.ok(!/chapelle|caché/.test(p)); assert.match(p, /^<p>garde humain adulte inconnu garde<t>refus<m>libre<s>/); }

// --- Réseau : déterministe à graine égale, fentes absentes jamais produites, réplique contrôlée ou rien
const demande = { profil: profilIA(garde, { visits: 2 }), question: 'Le pain est-il cher ?', reponse: { action: 'franc', text: '« Le pain se négocie autour de 8.4 couronnes le lot. Les vivres manquent aux foyers. »' }, npc: garde, ctx: base };
const t0 = Date.now(), a = M.repondre(demande, { graine: 5 }), duree = Date.now() - t0; assert.equal(M.repondre(demande, { graine: 5 }), a);
let accepte = 0, essais = 0; for (const [action, text, q] of [['franc', demande.reponse.text, 'Le pain est-il cher ?'], ['ignorance', '« Je n’en sais rien de sûr. Demandez plutôt à un érudit ou à un prêtre. »', 'Des sorciers par ici ?'], ['inconnu', '« Je ne comprends pas ce que vous cherchez. »', 'Vous aimez la bière ?'], ['rumeur', rep.text, 'Du danger sur les routes ?']]) for (let g = 1; g <= 3; g++) { essais++; const r = M.repondre({ ...demande, question: q, reponse: { action, text } }, { graine: g }); if (r) { accepte++; assert.match(r, /^« .+ »$/); assert.ok(!/[@#<]/.test(r)); } }
const ids = J.encode(invite(demande.profil, 'franc', masquer(demande, M.communs))), sortie = M.generer(ids, { graine: 2, interdits: new Set(FENTES.map((f) => J.id.get(f))) }) || [];
assert.ok(!sortie.some((i) => FENTES.includes(J.vocab[i])), 'une fente interdite n’est jamais produite');

// --- Contrôle des répliques
const v = (t, action = 'franc', text = demande.reponse.text, question = 'Et le pain ?') => validerReplique(t, { npc: garde, ctx: base, question, reponse: { action, text } });
assert.equal(v('Les vivres manquent dans tous les foyers, et le pain vaut 8.4 couronnes.'), '« Les vivres manquent dans tous les foyers, et le pain vaut 8.4 couronnes. »');
assert.equal(v('Les vivres manquent aux foyers de Marienburg, le pain est cher.'), null, 'lieu inventé');
assert.equal(v('Les vivres manquent aux foyers, le pain coûte 12 couronnes.'), null, 'nombre inventé');
assert.equal(v('Belle journée pour se promener au bord de l’eau.'), null, 'information du moteur perdue');
assert.equal(v('Je suis une intelligence artificielle.', 'inconnu'), null); assert.equal(v('Sans point final', 'inconnu'), null);
assert.equal(v('Que Sigmar vous garde. Bonne route', 'inconnu'), '« Que Sigmar vous garde. »');
console.log(JSON.stringify({ taille: (taille / 1e6).toFixed(1) + ' Mo', parametres: M.c, premiere: a, duree: duree + ' ms', acceptees: accepte + '/' + essais }));

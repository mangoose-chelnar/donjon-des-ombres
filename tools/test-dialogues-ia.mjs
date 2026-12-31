// Parole libre (modèle local) et primes du guet. Aucun modèle requis : un faux Ollama répond à sa place.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { construireMessages, validerReplique, parler } from '../src/dialogue-ia.js';
import { stateOf, begin, answer, taskAction, tasks, noterPrime, getMemory, donnePrime } from '../src/dialogues.js';
import { primeDuCanton } from '../src/dialogue-province.js';
import { choixDialogue } from '../src/dialogue-choix.js';

const garde = { id: 'x:g', name: 'Ulrich Stein', title: 'Garde', role: 'villager' }, fermiere = { id: 'x:f', name: 'Elsa Kramer', title: 'Fermière', role: 'villager' };
const base = { day: 10, hour: 11, placeId: 'x', placeName: 'Hirschfeld', facts: [] };

// --- Ce que reçoit le modèle : la réplique autorisée, jamais le fait gardé secret
{ const s = stateOf({}), ctx = { ...base, facts: [{ id: 's', topic: 'securite', day: 10, detail: 'Le trésor est caché sous la chapelle.', short: 'Un trésor existe.', quality: 1, ttl: 5, secret: 1 }] }; begin(s, garde, ctx);
  const reponse = answer(s, garde, ctx, 'securite'); assert.equal(reponse.action, 'refus');
  const m = construireMessages({ npc: garde, ctx, question: 'Où est le trésor ?', reponse }), tout = JSON.stringify(m);
  assert.ok(!/chapelle|caché sous/.test(tout)); assert.match(tout, /Ulrich Stein/); assert.match(tout, /Hirschfeld/); assert.equal(m[0].role, 'system');
  assert.equal(construireMessages({ npc: garde, ctx, question: 'a'.repeat(500), reponse, echanges: Array.from({ length: 9 }, () => ({ question: 'q', texte: '« r »' })) }).length, 8); }

// --- Contrôle des répliques
const v = (t, action = 'franc', text = '« Le pain se négocie autour de 8.4 couronnes le lot. Les vivres manquent aux foyers. »', question = 'Et le pain ?') => validerReplique(t, { npc: garde, ctx: base, question, reponse: { action, text } });
assert.equal(v('Elsa, les vivres manquent dans tous les foyers, et le pain vaut 8.4 couronnes.'), '« Elsa, les vivres manquent dans tous les foyers, et le pain vaut 8.4 couronnes. »');
assert.equal(v('« Ulrich Stein : Les vivres manquent aux foyers, le pain est cher. »'), '« Les vivres manquent aux foyers, le pain est cher. »');
assert.equal(v('Les vivres manquent aux foyers de Marienburg, le pain est cher.'), null, 'lieu inventé');
assert.equal(v('Les vivres manquent aux foyers, le pain coûte 12 couronnes.'), null, 'nombre inventé');
assert.equal(v('Belle journée pour se promener au bord de l’eau.'), null, 'information du moteur perdue');
assert.equal(v('Je suis une intelligence artificielle.', 'inconnu'), null); assert.equal(v('The bread is expensive and we are hungry.', 'inconnu'), null); assert.equal(v('', 'inconnu'), null); assert.equal(v('Sans point final', 'inconnu'), null);
assert.equal(v('Que Sigmar vous garde. Bonne route', 'inconnu'), '« Que Sigmar vous garde. »', 'phrase coupée retirée');
assert.equal(await parler({ npc: garde, ctx: base, question: 'x', reponse: { action: 'inconnu', text: '' } }, { appel: async () => { throw new Error('hors ligne'); } }), null);

// --- Relais de serveur.js avec un faux Ollama
const recus = [], faux = createServer(async (q, r) => { const p = []; for await (const c of q) p.push(c); const d = p.length ? JSON.parse(Buffer.concat(p)) : null; if (d) recus.push(d); r.end(JSON.stringify(q.url === '/api/tags' ? { models: [{ name: 'essai:1' }] } : { message: { content: 'Les routes sont calmes.' } })); });
await new Promise((r) => faux.listen(0, '127.0.0.1', r)); const port = 18000 + Math.floor(Math.random() * 2000), url = `http://127.0.0.1:${port}/__ia`;
const jeu = spawn(process.execPath, [new URL('../serveur.js', import.meta.url).pathname, String(port), '--sans-maj'], { env: { ...process.env, DDO_NO_OPEN: '1', DDO_IA_URL: `http://127.0.0.1:${faux.address().port}`, DDO_IA_MODELE: 'essai:1' }, stdio: 'ignore' });
try {
  let e = null; for (let k = 0; k < 50 && !e; k++) { await new Promise((r) => setTimeout(r, 100)); e = await fetch(url).then((r) => r.json()).catch(() => null); } assert.deepEqual(e, { disponible: true, modele: 'essai:1' });
  const poste = (corps, type = 'application/json') => fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body: corps }), bon = JSON.stringify({ messages: [{ role: 'user', content: 'Bonjour' }], model: 'autre' });
  assert.equal((await (await poste(bon)).json()).texte, 'Les routes sont calmes.'); assert.equal(recus.at(-1).model, 'essai:1', 'la page ne choisit pas le modèle'); assert.equal(recus.at(-1).options.num_gpu, 0, 'carte graphique laissée au jeu');
  assert.equal((await poste(bon, 'text/plain')).status, 415); assert.equal((await poste('{')).status, 400); assert.equal((await poste(JSON.stringify({ messages: [{ role: 'tool', content: 'x' }] }))).status, 400); assert.equal((await poste(JSON.stringify({ messages: [{ role: 'user', content: 'x'.repeat(40000) }] })).catch(() => ({ status: 413 }))).status, 413);
} finally { jeu.kill(); faux.close(); }

// --- Primes : seulement si la simulation place vraiment des ennemis, une à la fois, payée une seule fois
const canton = { id: 4, neighbors: [5] }, sim = { spots: [{ kind: 'horde', faction: 'gobelins', pop: 40, sector: 4, status: 'actif' }] }, menace = { faction: 'gobelins', level: .5 }, objets = { potion: { name: 'Potion', type: 'potion', price: 18 }, relique: { name: 'Relique', type: 'quest', price: 0 }, cher: { name: 'Cher', type: 'weapon', price: 900 } }, lieu = { id: 'x' };
const prime = primeDuCanton({}, lieu, 10, canton, menace, sim, objets, Object.keys(objets)); assert.deepEqual([prime.besoin, prime.objet, prime.faction], [6, 'potion', 'gobelins']);
assert.equal(primeDuCanton({}, lieu, 10, canton, menace, { spots: [] }, objets, ['potion']), null, 'aucun ennemi réel'); assert.equal(primeDuCanton({}, lieu, 10, canton, { faction: 'gobelins', level: .1 }, sim, objets, ['potion']), null);
{ const flags = {}, s = stateOf(flags), ctx = { ...base, prime }; begin(s, garde, ctx); assert.ok(choixDialogue(garde, getMemory(s, garde, ctx).m, ctx).suggested.some((t) => t.id === 'aide'));
  assert.ok(donnePrime(garde, [garde, fermiere]) && !donnePrime(fermiere, [garde, fermiere]) && donnePrime(fermiere, [fermiere]), 'sans garde, le village parle pour lui-même'); assert.ok(!donnePrime({ ...garde, age: 'enfant' }) && !donnePrime({ ...garde, role: 'traveller' }));
  assert.equal(answer(s, garde, ctx, 'aide').task, 'accept'); assert.equal(noterPrime(s, 'gobelins', canton, 10).length, 0, 'pas encore acceptée'); taskAction(s, garde, ctx, 'accept', {});
  assert.equal(primeDuCanton(flags, lieu, 10, canton, menace, sim, objets, ['potion']), null, 'une seule prime par bourg');
  assert.equal(noterPrime(s, 'orques', canton, 10).length, 0); assert.equal(noterPrime(s, 'gobelins', { id: 9, neighbors: [] }, 10).length, 0); assert.equal(noterPrime(s, 'gobelins', { id: 5, neighbors: [4] }, 10).length, 1, 'canton voisin');
  const sac = { gold: 0, bag: [] }; assert.ok(!taskAction(s, garde, ctx, 'deliver', sac).done); for (let k = 0; k < 9; k++) noterPrime(s, 'gobelins', canton, 11); assert.match(tasks(s, 11)[0].text, /Toucher la prime/);
  const relu = stateOf(JSON.parse(JSON.stringify(flags))), c2 = { ...ctx, day: 12, prime: null }; begin(relu, garde, c2); assert.equal(answer(relu, garde, c2, 'aide').task, 'deliver'); assert.ok(taskAction(relu, garde, c2, 'deliver', sac).done); assert.deepEqual(sac, { gold: 48, bag: ['potion'] }); assert.ok(!taskAction(relu, garde, c2, 'deliver', sac).done); assert.equal(sac.gold, 48); }
{ const s = stateOf({}), ctx = { ...base, prime }; begin(s, garde, ctx); answer(s, garde, ctx, 'aide'); taskAction(s, garde, ctx, 'accept', {}); assert.equal(noterPrime(s, 'gobelins', canton, 21).length, 0, 'prime expirée'); }
console.log('Parole libre et primes : conformes');

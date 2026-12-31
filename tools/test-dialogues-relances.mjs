// Relances sur un fait (source, précision, lieu, enquête) : cohérence avec ce que le personnage sait vraiment.
// Aucun fait inventé, aucun secret livré, la source dite est celle du fait, et une ancienne sauvegarde se relit.
import assert from 'node:assert/strict';
import { stateOf, begin, answer, relance, relancesPossibles, certitude, getMemory, RELANCES_FAIT } from '../src/dialogues.js';
import { relancesProposees, MAX_CHOIX } from '../src/dialogue-choix.js';
import { registerDialoguePack, collectDialogueFacts } from '../src/dialogue-registre.js';

const marchand = { id: 'r:m', name: 'Hans Eber', title: 'Marchand', role: 'merchant' };
const fermiere = { id: 'r:f', name: 'Elsa Kramer', title: 'Fermière', role: 'villager' };
const garde = { id: 'r:g', name: 'Ulrich Stein', title: 'Garde', role: 'villager' };
const base = { day: 20, hour: 11, placeId: 'r', placeName: 'Rodeck', shortage: false, facts: [] };
const pain = { id: 'f:pain', topic: 'commerce', day: 18, detail: 'Le pain se négocie à 8 couronnes au marché de Rodeck.', short: 'Le pain est cher.', quality: 1, ttl: 10, hops: 0, source: 'étals et ateliers', lieu: 'le marché', mapHint: { id: 'lieu:marche', level: 3, radius: 400 } };
const raid = { id: 'f:raid', topic: 'securite', day: 16, news: true, detail: 'Un raid a ravagé la ferme Holzer ; il est question de gobelins.', short: 'Un raid a ravagé la ferme Holzer.', quality: .6, ttl: 18, hops: 2, source: 'relais routiers', secret: .12 };
const secret = { id: 'f:secret', topic: 'securite', day: 19, detail: 'La garnison partira de nuit vers le nord.', short: 'La garnison bouge.', quality: .9, ttl: 5, hops: 0, source: 'observation du guet', secret: .9 };

// Un fait franc : la source dite est celle du fait, le lieu conduit à l'indication du fait, rien d'autre
let s = stateOf({}), ctx = { ...base, facts: [pain] }; begin(s, marchand, ctx);
const r = answer(s, marchand, ctx, 'commerce');
assert.ok(r.fact && r.action !== 'refus', r.action);
const m = getMemory(s, marchand, ctx).m;
assert.deepEqual(relancesPossibles(m, ctx.day).sort(), ['enqueter', 'source', ...(r.action === 'deforme' ? [] : ['lieu']), ...(r.action === 'franc' ? [] : ['preciser'])].sort());
const src = relance(s, marchand, ctx, 'source');
assert.match(src.text, r.action === 'deforme' ? /Tout le monde le dit/ : /yeux|Étals et ateliers/); if (src.fact) assert.equal(src.fact.source, 'étals et ateliers');
if (r.action !== 'deforme') { const ou = relance(s, marchand, ctx, 'lieu'); assert.equal(ou.mapHint.id, 'lieu:marche'); assert.ok(ou.mapHint.level <= 2, 'une indication de seconde main reste approximative'); }
assert.ok(!relancesPossibles(m, ctx.day).includes('source'), 'une relance faite ne revient pas');
assert.match(relance(s, marchand, ctx, 'source').text, /De quoi parlions-nous/, 'une relance déjà faite ne répète rien');
assert.ok(relancesProposees(m, ctx.day).length <= 2);

// Une rumeur de seconde main : précision = le détail du fait, source = les relais, certitude jamais « observé »
s = stateOf({}); ctx = { ...base, facts: [raid] }; begin(s, garde, ctx);
let r2 = null; for (let i = 0; i < 3 && !(r2 && r2.fact); i++) r2 = answer(s, garde, ctx, 'securite');
assert.ok(r2.fact, 'le garde connaît le raid'); assert.notEqual(r2.action, 'franc', 'deux relais : jamais certain');
const mg = getMemory(s, garde, ctx).m;
assert.notEqual(certitude(mg.knowledge.find((k) => k.id === 'f:raid'), ctx.day, r2.action), 'observé');
if (relancesPossibles(mg, ctx.day).includes('preciser')) { const p = relance(s, garde, ctx, 'preciser'); assert.ok([raid.detail, raid.short].some((t) => p.text.includes(t)) || p.action === 'deforme', p.text); }
const s2 = relance(s, garde, ctx, 'source'); if (s2.action !== 'refus') assert.match(s2.text, /Relais routiers/);
assert.match(s2.text, /changer depuis|yeux|Relais|Peu importe|dit/);

// Un secret : refusé, et aucune relance ne le rattrape
s = stateOf({}); ctx = { ...base, facts: [secret] }; begin(s, fermiere, ctx);
const r3 = answer(s, fermiere, ctx, 'securite');
if (r3.action === 'refus') assert.deepEqual(relancesPossibles(getMemory(s, fermiere, ctx).m, ctx.day), []);
for (const k of Object.keys(RELANCES_FAIT)) assert.ok(!relance(s, fermiere, ctx, k).text.includes('nord'), 'le secret ne sort jamais par une relance');

// Ignorance : l'enquête oriente vers quelqu'un du voisinage qui en sait plus, jamais vers soi
s = stateOf({}); ctx = { ...base, facts: [] }; begin(s, fermiere, ctx);
assert.equal(answer(s, fermiere, ctx, 'securite').action, 'ignorance');
assert.deepEqual(relancesProposees(getMemory(s, fermiere, ctx).m, ctx.day).map((x) => x.id), ['enqueter']);
const e = relance(s, fermiere, ctx, 'enqueter', [{ id: 'r:f', name: 'Elsa Kramer', title: 'Fermière', kind: 'voisin', strength: .9 }, { ...garde, kind: 'voisin', strength: .5 }]);
assert.match(e.text, /Ulrich Stein/); assert.equal(e.contact, 'r:g');
s = stateOf({}); begin(s, fermiere, ctx); answer(s, fermiere, ctx, 'securite');
assert.match(relance(s, fermiere, ctx, 'enqueter', []).text, /garde/, 'sans voisin mieux placé, le métier qui saurait');
assert.ok(!relancesPossibles(getMemory(s, fermiere, ctx).m, ctx.day).includes('enqueter'), 'pas deux fois la même enquête');
s = stateOf({}); begin(s, fermiere, ctx); answer(s, fermiere, ctx, 'securite');
assert.match(relance(s, fermiere, ctx, 'enqueter', [{ id: 'r:f2', name: 'Lotte Kramer', title: 'Fermière', kind: 'famille', strength: 1 }]).text, /garde/, 'un proche du même métier n’en sait pas plus : on oriente vers le métier qui saurait');

// Un nouveau sujet efface le contexte des relances ; le lendemain aussi
s = stateOf({}); ctx = { ...base, facts: [pain] }; begin(s, marchand, ctx); answer(s, marchand, ctx, 'commerce'); answer(s, marchand, ctx, 'metier');
assert.deepEqual(relancesPossibles(getMemory(s, marchand, ctx).m, ctx.day), []);
s = stateOf({}); begin(s, marchand, ctx); answer(s, marchand, ctx, 'commerce');
assert.deepEqual(relancesPossibles(getMemory(s, marchand, { ...ctx, day: 21 }).m, 21), []);

// Ancienne sauvegarde : mémoire sans « dernier » ni « relances »
const vieux = { dialogues: { v: 1, npcs: { 'p:r:m': { name: 'Hans Eber', role: 'marchand', visits: 3, affinity: .2, asked: {}, knowledge: [], personality: { social: .5, honesty: .6, caution: .4 }, last: 19 } }, heard: [], serial: 4 } };
s = stateOf(JSON.parse(JSON.stringify(vieux))); begin(s, marchand, base);
assert.deepEqual(relancesPossibles(getMemory(s, marchand, base).m, base.day), []); assert.match(relance(s, marchand, base, 'source').text, /De quoi/);

// Contrat de faits : lieu et témoin direct acceptés et bornés ; un témoin direct sans relais = « observé »
registerDialoguePack({ id: 'essai_relances', topics: { essai_puits: { label: 'Le puits', words: 'puits eau' } }, providers: [{ id: 'puits', topics: ['essai_puits'], read: (c) => [{ key: 'puits', topic: 'essai_puits', detail: 'Le puits est à sec depuis trois jours.', short: 'Le puits est à sec.', lieu: '  la place du marché  ', temoin: true, hops: 0, quality: .7 }] }] });
const [fp] = collectDialogueFacts({ day: 20, placeId: 'r' }, 'essai_puits');
assert.equal(fp.lieu, 'la place du marché'); assert.equal(fp.temoin, true); assert.equal(certitude(fp, 20), 'observé');
assert.equal(certitude({ ...fp, temoin: undefined, quality: .7, hops: 1 }, 20), 'rapporté'); assert.equal(certitude({ ...fp, day: 1, ttl: 10 }, 20), 'périmé');
assert.equal(certitude(fp, 20, 'deforme'), 'erroné'); assert.equal(certitude(null, 20), 'inconnu');
// Jour 0 de la partie : une relance faite ne revient pas non plus
s = stateOf({}); ctx = { ...base, day: 0, facts: [{ ...pain, day: 0 }] }; begin(s, marchand, ctx); answer(s, marchand, ctx, 'commerce');
const k0 = relancesPossibles(getMemory(s, marchand, ctx).m, 0)[0]; relance(s, marchand, ctx, k0);
assert.ok(!relancesPossibles(getMemory(s, marchand, ctx).m, 0).includes(k0), 'jour 0');
assert.ok(MAX_CHOIX >= 3);
console.log('Relances : source, précision, lieu, enquête, secrets, oubli, anciennes sauvegardes et contrat de faits OK.');

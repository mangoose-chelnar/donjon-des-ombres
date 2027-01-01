// B04 : voix des PNJ selon métier, peuple, rang, tempérament et mémoire. La voix ne change que la manière de dire :
// le fait, sa certitude, ses négations, ses repères et sa source restent ceux du moteur (contrôle `sensGarde`).
import assert from 'node:assert/strict';
import { identiteVoix, cadreVoix, accueilVoix, adresse, humeurDe, VOIX, REGISTRE_PROFIL, PEUPLES_VOIX, PARTICULARITES, CADRES, texteDe, permise, auTravail } from '../src/dialogue-voix.js';
import { stateOf, begin, getMemory, profession, answer } from '../src/dialogues.js';
import { relationLue, retenir, ajuster, dimensions } from '../src/memoire.js';
import { sensGarde } from '../src/parole-modele.js';
import { METIERS } from '../src/metiers.js';
import { chance, etatSocial } from '../src/social.js';
import { HEROES } from '../src/data.js';
import { stableNumber } from '../src/dialogue-horizon.js';

const fait = { id: 'securite:nord:1', topic: 'securite', day: 9, detail: 'Une bande de brigands a été signalée sur la route du nord, hier.', short: 'Une bande de brigands a été signalée sur la route du nord.', quality: .7, hops: 1, source: 'un charretier', ttl: 6 };
const _base = { rumeur: '« On m’a dit qu’une bande de brigands a été signalée sur la route du nord. Je n’en suis pas certain. »', prudent: '« ' + fait.short + ' »', franc: '« ' + fait.detail + ' »', refus: '« Je préfère ne pas en parler. »' };
const m = (social = .5) => ({ personality: { social, honesty: .6, caution: .4 } });
// Un nain qui garde les tournures de son peuple (une voix par personne : pas tous)
const idNain = [...Array(50).keys()].map((k) => 'nain:' + k).find((id) => stableNumber(id + ':voix-peuple') < PEUPLES_VOIX.nain.part);
const gens = {
  forgeron: { id: 'bourg:forgeron', name: 'Jörg', title: 'Forgeron', fonction: 'forgeron', role: 'villager' },
  noble: { id: 'bourg:noble', name: 'Dame Adelheid', title: 'Seigneur', fonction: 'seigneur', role: 'villager', foyer: { id: 'F1', rang: 'noble' } },
  nain: { id: idNain, name: 'Thori', title: 'Forgeron', fonction: 'forgeron', role: 'villager', race: 'nain' },
  mendiant: { id: 'bourg:mendiant', name: 'Le vieux Kaspar', title: 'Mendiant', fonction: 'mendiant', role: 'villager', foyer: { id: 'F2', rang: 'marginal' } },
};
const V = (npc, mm = m()) => identiteVoix(npc, profession(npc), mm);

// 0. Couverture : 13 profils, chacun avec un registre ; particularités seulement pour de vrais métiers ; peuples du jeu
assert.equal(Object.keys(VOIX).length, 13); for (const r of Object.keys(VOIX)) assert.ok(REGISTRE_PROFIL[r], r);
for (const k of Object.keys(PARTICULARITES)) assert.ok(METIERS[k], 'métier inconnu : ' + k);
assert.deepEqual(Object.keys(PEUPLES_VOIX).sort(), ['elfe', 'halfelin', 'humain', 'nain'], 'aucun peuple inventé');

// 1. Un même fait, quatre voix : le fait, le doute, les négations et les repères du moteur ne bougent pas
const norm = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), compte = (n, re) => (n.match(re) || []).length;
const NEG = /\b(pas|jamais|rien|aucun|aucune|nul|nulle|guere|non|point)\b/g, DOUTE = /\b(dit que|dit qu|on raconte|raconte|parait|entendu|se dit|pas certain|pas sur|rien n.est)\b/, REP = /\b(nord|sud|hier|demain)\b/g;
const dits = {};
for (const [k, npc] of Object.entries(gens)) for (const action of ['rumeur', 'prudent', 'franc', 'refus']) {
  for (let jour = 10; jour < 16; jour++) { const t = '« ' + cadreVoix(V(npc), action, fait, { jour }) + ' »';
    const n = norm(t), corps = norm(action === 'franc' ? fait.detail : fait.short).replace(/^une /, '').replace(/[.]$/, '');
    if (action !== 'refus') assert.ok(n.includes(corps), k + ' / ' + action + ' : le fait est redit tel quel → ' + t);
    assert.equal(compte(n, NEG) - compte(norm(action === 'refus' ? '' : action === 'franc' ? fait.detail : fait.short), NEG) > 0, ['rumeur', 'refus'].includes(action), k + ' / ' + action + ' : négations → ' + t); // réserve du doute, refus : une négation ; le fait garde les siennes
    assert.equal(DOUTE.test(n), action === 'rumeur', k + ' / ' + action + ' : certitude → ' + t); // un ouï-dire reste douteux, un fait sûr n'en devient pas un
    for (const r of (norm(fait.detail).match(REP) || [])) if (action === 'franc') assert.ok(n.includes(r), 'repère perdu : ' + r);
    // Le contrôle du modèle de parole accepte la phrase du moteur redite telle quelle, dans chaque voix
    assert.ok(sensGarde(t.slice(2, -2), { text: t, action }), k + ' / ' + action + ' : contrôle de fidélité');
    (dits[action] ??= new Set()).add(t); }
}
assert.ok(dits.rumeur.size >= 4, 'des voix différentes pour le même ouï-dire'); console.log('Ouï-dire :', [...dits.rumeur].slice(0, 6).join(' | '));
assert.equal(V(gens.noble).registre, 'soutenu'); assert.equal(V(gens.mendiant).registre, 'familier'); assert.equal(V(gens.forgeron).registre, 'courant');
assert.ok(V(gens.nain).culture && V(gens.nain).peuple === 'nain');

// 2. Deux forgerons humains de même rang, tempéraments différents
const chaud = { ...gens.forgeron, id: 'bourg:forgeron2' }, froid = { ...gens.forgeron, id: 'bourg:forgeron3' };
for (let j = 0; j < 6; j++) { const a = accueilVoix(V(chaud, m(.85)), { jour: j }), b = accueilVoix(V(froid, m(.15)), { jour: j });
  assert.notEqual(a, b); assert.ok(a.split(/[.!?]/).filter((x) => x.trim()).length > b.split(/[.!?]/).filter((x) => x.trim()).length, 'le chaleureux en dit plus : ' + a + ' / ' + b); }

// 3. Le même PNJ avant et après une trahison, puis un service rendu (mémoire B03)
const flags = {}; stateOf(flags); const D = flags.dialogues, ctx = (day, orateur = null) => ({ day, hour: 11, placeId: 'bourg', placeName: 'Bourg', facts: [], roster: [], orateur });
const otto = { id: 'bourg:otto', name: 'Otto', title: 'Aubergiste', fonction: 'aubergiste', role: 'villager' };
begin(D, otto, ctx(1)); const neutre = begin(D, otto, ctx(2)).text;
retenir(D, otto, 'promesse_rompue', { jour: 2, ref: 'p:1' }); ajuster(D, otto, -.4, 2);
const mefie = begin(D, otto, ctx(3)).text; assert.equal(humeurDe(relationLue(D, otto.id), dimensions(relationLue(D, otto.id), 3, otto.id)), 'mefiant');
assert.match(mefie, /Que voulez-vous|Faites vite/, 'trahi, il se fait sec : ' + mefie); assert.notEqual(mefie, neutre);
const bob = { id: 'bourg:bob', name: 'Bob', title: 'Aubergiste', fonction: 'aubergiste', role: 'villager' }; begin(D, bob, ctx(1));
retenir(D, bob, 'mission_accomplie', { jour: 1, ref: 'm:1' }); ajuster(D, bob, .4, 1);
const ami = begin(D, bob, ctx(5)).text; assert.match(ami, /content de vous revoir|mon ami/, 'servi, il est familier : ' + ami);

// 4. Changement d'orateur et de rang : l'adresse seulement ; ni les chances, ni les faits
const Vo = V(gens.forgeron); const noble = { rang: 'noble' }, gueux = { rang: 'peuple' };
assert.equal(adresse(Vo, noble), 'Messire'); assert.equal(adresse(Vo, gueux), null); assert.equal(adresse(V(gens.mendiant), noble), 'mon bon seigneur'); assert.equal(adresse(V(gens.mendiant), gueux), 'l’ami');
assert.match(accueilVoix(Vo, { orateur: noble, jour: 1 }), /Messire/); assert.doesNotMatch(accueilVoix(Vo, { orateur: gueux, jour: 1 }), /Messire/);
const P = HEROES.map((h) => structuredClone(h)), Cx = (o) => ({ npc: gens.forgeron, role: 'artisan', m: getMemory(D, gens.forgeron, ctx(4, o)).m, ctx: ctx(4, o), monde: {}, flags, skill: () => .5 });
for (const acte of ['persuader', 'marchander', 'intimider']) assert.equal(chance(P[0], acte, Cx(noble)), chance(P[0], acte, Cx(gueux)), 'le rang de l’orateur ne change pas les chances');
const fx = { ...fait, hops: 0, quality: .95, secret: 0, news: false }, rep = (o) => { const S = {}; stateOf(S); const n = { ...gens.forgeron }; getMemory(S.dialogues, n, ctx(10, o)).m.knowledge.push({ ...fx, learned: 10, day: 10 }); return answer(S.dialogues, n, { ...ctx(10, o), facts: [{ ...fx, day: 10 }] }, 'securite'); };
const rn = rep(noble), rg = rep(gueux); assert.equal(rn.action, rg.action); assert.deepEqual(rn.fact, rg.fact, 'même fait, même source, quel que soit l’orateur');
assert.ok(rn.fact, 'il répond sur le fait : ' + rn.text); assert.equal(rn.fact.source, fx.source, 'la source du moteur reste');

// 5. Changement de métier : la voix suit le métier, la mémoire reste
const pid = { id: 'h77', name: 'Lotte', title: 'Lavandière', fonction: 'lavandiere', role: 'villager' };
begin(D, pid, ctx(1)); retenir(D, pid, 'aide', { jour: 1, ref: 'r:1' }); ajuster(D, pid, .35, 1);
const avant = V(pid, getMemory(D, pid, ctx(2)).m), apres = { ...pid, title: 'Aubergiste', fonction: 'aubergiste' };
const s2 = begin(D, apres, ctx(20)); assert.notEqual(V(apres, getMemory(D, apres, ctx(20)).m).role, avant.role);
assert.match(s2.text, /Je me souviens de vous/); assert.equal(relationLue(D, pid.id).affinite, .35);

// 6. Stabilité après sauvegarde et rechargement : même identité de voix, même accueil le même jour
const relu = JSON.parse(JSON.stringify(flags));
for (const n of [otto, bob, pid]) { const a = getMemory(D, n, ctx(30)).m, b = getMemory(relu.dialogues, n, ctx(30)).m;
  assert.deepEqual(V(n, a), V(n, b)); assert.equal(accueilVoix(V(n, a), { jour: 30, humeur: 'neutre' }), accueilVoix(V(n, b), { jour: 30, humeur: 'neutre' })); }
// Une voix reconnaissable qui varie : même registre d'un jour à l'autre, des tournures différentes
const vs = new Set([...Array(12).keys()].map((j) => cadreVoix(V(gens.noble), 'rumeur', fait, { jour: j })));
assert.ok(vs.size >= 2 && [...vs].every((t) => CADRES.soutenu.rumeur.some((c) => t.startsWith(c.split('{')[0]))), 'le noble varie sans changer de registre');
// Aucune formule n'ajoute une promesse, une menace ou une décision
const formules = [...Object.values(VOIX).flatMap((v) => [...v.inconnu, ...v.revu, ...v.refus]), ...Object.values(PARTICULARITES).flat(), ...Object.values(PEUPLES_VOIX).flatMap((p) => p.accueil ? [...p.accueil.inconnu, ...p.accueil.revu] : [])];
const toutes = [...formules.map(texteDe), ...Object.values(CADRES).flatMap((c) => Object.values(c).flat())];
// Une formule qui évoque un lieu, une activité ou une situation porte une condition, et n'est dite que si le moteur l'établit
const SITUE = /\b(salle|fer|forge|cuisine|ouvrage|ville|servir|sers|lame|maille|pièces?|remède|herbe|affaires|halte|rapport|approchez)\b/i;
for (const x of formules) if (SITUE.test(texteDe(x))) assert.ok(typeof x !== 'string', 'formule située sans condition : ' + texteDe(x));
for (const x of formules.filter((x) => typeof x !== 'string')) assert.ok(!permise(x, {}), 'sans contexte, pas de formule située : ' + x.t);
// Un refus ne crée pas de contexte absent : l'aubergiste ne parle de « sa salle » que pour ce qui s'y est dit ; un notable
// ne parle d'« affaires » que pour un fait confidentiel ; un forgeron loin de sa forge ne dit pas que « le fer n'attend pas »
const aub = identiteVoix({ id: 'aub', fonction: 'aubergiste' }, 'aubergiste', m(.5)), dehors = { ...fait, hops: 0, source: 'observation locale' }, salle = { ...fait, hops: 2, source: 'voyageurs de passage' };
const refus = (V, f, c = {}) => new Set([...Array(40).keys()].map((j) => cadreVoix(V, 'refus', f, { jour: j, contexte: c })));
assert.ok(![...refus(aub, dehors, { auTravail: true })].some((t) => /salle/.test(t)), 'fait qui ne vient pas de la salle : refus générique');
assert.ok(![...refus(aub, salle, { auTravail: false })].some((t) => /salle/.test(t)), 'aubergiste hors de son auberge : refus générique');
assert.ok([...refus(aub, salle, { auTravail: true })].some((t) => /salle/.test(t)), 'confidence entendue dans sa salle : le refus du métier');
const nob = identiteVoix({ id: 'nob', fonction: 'bourgmestre', foyer: { rang: 'noble' } }, 'notable', m(.5));
assert.ok(![...refus(nob, { ...fait, secret: 0 })].some((t) => /affaires/.test(t))); assert.ok([...refus(nob, { ...fait, secret: .8 })].some((t) => /affaires/.test(t)));
for (const t of refus(aub, salle, { auTravail: true })) assert.match(norm(t), /\b(pas|rien|jamais|non|point)\b/, 'un refus reste un refus');
const forg = identiteVoix({ id: 'forg', fonction: 'forgeron' }, 'artisan', m(.5)), acc = (c) => new Set([...Array(40).keys()].map((j) => accueilVoix(forg, { jour: j, contexte: c })));
assert.ok(![...acc({ auTravail: false })].some((t) => /fer|ouvrage/.test(t)), 'chez lui, le forgeron ne parle pas de sa forge'); assert.ok([...acc({ auTravail: true })].some((t) => /fer|ouvrage/.test(t)), 'à son poste, oui');
assert.equal(auTravail({ doing: 'dort' }), false); assert.equal(auTravail({ doing: 'est rentré chez lui' }), false); assert.equal(auTravail({ doing: 'bat le fer à la forge' }), true); assert.equal(auTravail({}), false);
for (const t of toutes) assert.doesNotMatch(t, /\b(je vous promets|promis|je jure|je vais vous|vous allez|vous paierez|ou sinon|je vous tuerai|c’est décidé|c'est certain|sans aucun doute|assurément)\b/i, t);

console.log('Voix des PNJ (B04) : conformes.');

// 8. Par le moteur : un aubergiste qui n'est pas à son poste, ou un fait qui ne vient pas de sa salle, n'a que le refus générique
{
  const secretFait = { ...fait, hops: 0, quality: .9, secret: .95, news: false, source: 'observation locale' }, vus = { hors: [], poste: [] };
  for (let i = 0; i < 160; i++) for (const [cle, doing] of [['hors', 'est rentré chez lui'], ['poste', 'sert en salle']]) {
    const S = {}; stateOf(S); const n = { id: 'aub' + i, name: 'Aub' + i, title: 'Aubergiste', fonction: 'aubergiste', role: 'villager', doing };
    getMemory(S.dialogues, n, ctx(10)).m.knowledge.push({ ...secretFait, learned: 10, day: 10 });
    const r = answer(S.dialogues, n, { ...ctx(10), facts: [{ ...secretFait, day: 10 }] }, 'securite'); if (r.action === 'refus') vus[cle].push(r.text);
  }
  assert.ok(vus.hors.length + vus.poste.length > 0, 'le moteur refuse parfois un fait très secret');
  for (const t of [...vus.hors, ...vus.poste]) assert.doesNotMatch(t, /salle/, 'un fait vu de ses yeux n’est pas une confidence de la salle : ' + t);
}
console.log('refus : aucune formule située sans contexte du moteur');

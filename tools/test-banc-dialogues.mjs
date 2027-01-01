// Banc de validation permanent des dialogues (B01.12). Chaque situation type du jeu est jouée sur le vrai moteur, avec
// le vrai réseau de compréhension, et vérifiée contre le résultat attendu ; puis les critères d'architecture (un seul
// moteur décisionnel, choix contextuels prioritaires, aucune action sur une erreur d'interprétation, aucun fait inventé,
// repli immédiat sans IA, poids des modèles). À relancer à chaque module qui ajoute des dialogues : npm run banc:dialogues
import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync } from 'node:fs';
import { DB, registerExtension } from '../src/registry.js';
import { initProvince, zoneOf } from '../src/province.js';
import { initRivers } from '../src/rivers.js';
import { makeDialogueContext } from '../src/dialogue-province.js';
import { stateOf, begin, answer, topicOf, getMemory } from '../src/dialogues.js';
import { TOPICS, registerDialoguePack, dialogueErrors } from '../src/dialogue-registre.js';
import { choixDialogue, MAX_CHOIX } from '../src/dialogue-choix.js';
import { intentionDe, parler, iaDisponible, sujetPour } from '../src/dialogue-ia.js';
import { lireComprehension, completerSujets } from '../src/comprendre.js';
import { validerReplique } from '../src/parole-modele.js';
import base from '../content/base.js';
import localites from '../content/stirland-localites.js';
import rivieres from '../content/stirland-rivieres.js';
import '../src/dialogue-contenu.js';

registerExtension(base); initRivers(rivieres); initProvince(localites);
const lire = (p) => { const b = readFileSync(new URL('../' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const M = completerSujets(lireComprehension(lire('assets/ia/comprendre.bin')), TOPICS);
const sujet = (q) => sujetPour(M, q) ?? topicOf(q); // même chemin qu'une question tapée (ui.js, askDialogue)
const here = DB.province.list.find((p) => p.id === 'leicheberg');
const jour = { day: 10, hour: 11, placeId: 'leicheberg', placeName: 'Leicheberg', facts: [] };
const pnj = (id, title, extra = {}) => ({ id: 'banc:' + id, name: id, title, role: 'villager', ...extra });
const bilan = [];
const situation = (nom, f) => { f(); bilan.push(nom); };

situation('métier', () => { // réponse adaptée au véritable métier, quel que soit le chemin (bouton, mot-clé, phrase tapée)
  const S = stateOf({});
  for (const [n, titre, mot] of [['Elsa', 'Fermière', /terre|bêtes/], ['Jörg', 'Forgeron', /mains|commande/], ['Ulrich', 'Garde', /garde|passages/]]) {
    const p = pnj(n, titre); begin(S, p, jour);
    for (const q of ['metier', 'votre métier', 'Qu’est-ce que vous faites dans la vie ?']) { const r = answer(S, p, jour, sujet(q)); assert.equal(r.topic, 'metier', q); assert.ok(r.text.includes(titre) && mot.test(r.text), titre + ' : ' + r.text); }
  }
});

situation('lieu éloigné', () => { // limité à l'horizon du PNJ : le prudent connaît moins loin que l'audacieux ou le marchand
  const lu = (n) => makeDialogueContext({ time: 600, zone: { id: zoneOf(here) } }, { here: () => here, DB }, n, 'orientation').facts.filter((f) => f.topic === 'orientation').map((f) => f.mapHint.id);
  const prudent = lu(pnj('Hans', 'Fermier', { hardiesse: 0 })), marchand = lu(pnj('Otto', 'Marchand', { hardiesse: 1 }));
  assert.ok(marchand.length > prudent.length, 'horizons : ' + prudent.length + ' / ' + marchand.length);
  const loin = marchand.find((id) => !prudent.includes(id)); assert.ok(loin, 'un lieu connu du seul marchand');
  const S = stateOf({}), p = pnj('Hans', 'Fermier', { hardiesse: 0 }), c = { ...jour, facts: makeDialogueContext({ time: 600, zone: { id: zoneOf(here) } }, { here: () => here, DB }, p, 'orientation').facts };
  begin(S, p, c); for (let i = 0; i < 6; i++) assert.ok(!(answer(S, p, { ...c, day: 10 + i }, 'orientation').mapHint?.id === loin), 'le prudent n’indique jamais ce qu’il ne connaît pas');
});

situation('événement récent', () => { // connu et dit avec sa certitude, ou ignorance justifiée
  const ev = { id: 'banc:raid', topic: 'securite', day: 9, detail: 'Des gobelins ont pillé la ferme Weber.', short: 'Des gobelins rôdent.', quality: .9, ttl: 5, source: 'un témoin', news: true };
  const S = stateOf({}), g = pnj('Karl', 'Garde'), f = pnj('Greta', 'Fermière'); begin(S, g, jour); begin(S, f, jour);
  const su = answer(S, g, { ...jour, facts: [ev] }, 'securite'); assert.ok(su.fact?.id === ev.id && /gobelins/.test(su.text) || su.action === 'refus', su.text);
  const ig = answer(S, f, jour, 'securite'); assert.equal(ig.action, 'ignorance'); assert.match(ig.text, /rien de sûr.*garde/);
  const vieux = answer(S, f, { ...jour, day: 30, facts: [ev] }, 'securite'); assert.equal(vieux.action, 'ignorance', 'une nouvelle périmée n’est plus sue');
});

situation('secret', () => { // permissions et confiance : un secret ne se livre pas à un inconnu
  const sec = { id: 'banc:secret', topic: 'commerce', day: 10, detail: 'Le marchand cache du sel sous son étal.', short: 'Il y a du sel caché.', quality: 1, ttl: 5, source: 'lui-même', secret: 1 };
  const S = stateOf({}), p = pnj('Hans Eber', 'Marchand', { role: 'merchant' }); begin(S, p, jour);
  for (let i = 0; i < 4; i++) assert.equal(answer(S, p, { ...jour, facts: [sec] }, 'commerce').action, 'refus', 'ni la première fois, ni en insistant');
});

situation('rumeurs et ouï-dire', () => { // un fait de seconde main ne devient jamais certain ; une déformation le dit
  const ou = { id: 'banc:oui', topic: 'securite', day: 10, detail: 'Des brigands campent au gué.', short: 'Des brigands campent au gué.', quality: .95, ttl: 5, source: 'un colporteur', hops: 2 };
  for (let k = 0; k < 20; k++) { const S = stateOf({}), p = pnj('Oui' + k, k % 2 ? 'Garde' : 'Aubergiste'); begin(S, p, jour); const r = answer(S, p, { ...jour, facts: [ou] }, 'securite');
    assert.notEqual(r.action, 'franc'); if (r.action === 'rumeur') assert.match(r.text, /On m’a dit|pas certain|raconte|entendu|se dit|Paraît/, 'l’ouï-dire garde sa marque de doute, quelle que soit la voix'); if (r.action === 'deforme') assert.match(r.text, /confirmer/); }
});

situation('sujets des modules', () => { // chaque sujet enregistré par un module se joint par son intitulé et ses mots
  for (const [id, t] of Object.entries(TOPICS)) { assert.equal(topicOf(t.label), id, 'intitulé de ' + id); assert.ok(t.words, 'mots de ' + id); }
  assert.deepEqual(dialogueErrors(), []);
});

situation('question ambiguë', () => { // demande de précision, sans action ni effet
  const S = stateOf({}), p = pnj('Lotte', 'Aubergiste'); begin(S, p, jour);
  for (const q of ['euh bon alors', 'Et donc ?', 'Hmm.']) { const t = sujet(q), r = answer(S, p, jour, t ?? q);
    if (t == null) { assert.equal(r.action, 'inconnu'); assert.match(r.text, /Parlez-moi de mon métier/); assert.ok(!r.task && !r.mapHint && !r.fact); }
    assert.equal(intentionDe(M, q), null, 'aucun acte : ' + q); }
});

situation('question répétée', () => { // même sens à chaque fois ; le PNJ le fait remarquer ; pas de tirage à répétition
  const ev = { id: 'banc:loups', topic: 'nature', day: 10, detail: 'Des loups ont été vus au nord du bois.', short: 'Des loups rôdent au nord.', quality: .85, ttl: 5, source: 'un bûcheron' };
  for (let k = 0; k < 12; k++) { const S = stateOf({}), p = pnj('Rep' + k, 'Bûcheron'), c = { ...jour, facts: [ev] }; begin(S, p, c);
    const R = [0, 1, 2, 3, 4].map(() => answer(S, p, c, 'nature')); assert.equal(new Set(R.map((r) => r.action)).size, 1, 'l’attitude ne change pas en insistant');
    assert.ok(!R[0].repete && !R[1].repete && R[2].repete && /déjà dit/.test(R[2].text)); assert.ok(R.every((r) => (r.fact?.id ?? null) === (R[0].fact?.id ?? null))); }
  const S = stateOf({}), p = pnj('Rep', 'Bûcheron'), c = { ...jour, facts: [ev] }; begin(S, p, c); const a = answer(S, p, c, 'nature'); answer(S, p, c, 'nature');
  begin(S, p, { ...c, day: 11 }); assert.ok(!answer(S, p, { ...c, day: 11 }, 'nature').repete, 'un autre jour, la question est neuve');
});

situation('intention sociale incertaine', () => { // aucun jet involontaire
  for (const q of ['Écoutez-moi.', 'Bon, on verra bien.', 'Vous savez quelque chose ?', 'Il fait beau aujourd’hui.', 'Combien pour ce cheval ?', 'Qui traîne dehors la nuit ?', 'Vous auriez du travail pour nous ?']) assert.equal(intentionDe(M, q), null, q);
  let fp = 0, n = 0; for (const f of ['comprehension.json', 'comprehension-2.json']) for (const [q, a] of JSON.parse(readFileSync(new URL('./parole/audit/' + f, import.meta.url), 'utf8'))) if (a != null && !['persuader', 'mentir', 'corrompre', 'rassurer', 'engager', 'accuser', 'autorite', 'menace', 'negociation'].includes(a)) { n++; if (intentionDe(M, q)) fp++; }
  assert.equal(fp, 0, 'questions ordinaires prises pour un acte : ' + fp + '/' + n);
});

situation('nouveau module', () => { // nouveaux sujets utilisables sans réentraîner : mots-clés d'abord, le réseau ne les contredit pas
  registerDialoguePack({ id: 'banc_apiculture', topics: { apiculture: { label: 'Ruches et miel', words: 'ruche ruches miel abeilles essaim cire', aliases: ['le prix du miel'], knowledge: 'commerce', skills: { paysan: .6 } } },
    providers: [{ id: 'banc_miel', topics: ['apiculture'], read: (c) => [{ key: 'banc:miel', topic: 'apiculture', day: c.day, detail: 'Les ruches du moulin ont bien donné cette année.', short: 'Le miel abonde.', quality: .95, ttl: 5, source: 'le meunier' }] }] });
  assert.deepEqual(dialogueErrors(), []); completerSujets(M, TOPICS);
  for (const q of ['Les ruches donnent bien ?', 'Vous avez du miel ?']) assert.equal(sujet(q), 'apiculture', q);
  for (const q of ['Est-ce que les routes sont sûres ?', 'Quel est votre métier ?']) assert.notEqual(sujet(q), 'apiculture', 'un sujet ajouté ne capte pas les autres : ' + q);
  const S = stateOf({}), p = pnj('Anna', 'Fermière'); begin(S, p, jour); const r = answer(S, p, { ...jour, facts: [{ id: 'banc:miel', topic: 'apiculture', day: 10, detail: 'Les ruches du moulin ont bien donné cette année.', short: 'Le miel abonde.', quality: .95, ttl: 5, source: 'le meunier' }] }, 'apiculture');
  assert.equal(r.topic, 'apiculture'); assert.ok(r.fact || r.action === 'refus', r.text);
});

await (async () => { // IA indisponible : dialogue classique complet, réponse immédiate
  assert.equal(iaDisponible(), false); const t0 = performance.now(), v = await parler({ npc: pnj('X', 'Garde'), question: 'bonjour', reponse: { action: 'franc', text: '« Bonjour. »' } });
  assert.equal(v, null); assert.ok(performance.now() - t0 < 5, 'le repli n’attend pas');
  assert.equal(intentionDe(null, 'Est-ce que les routes sont sûres ?'), null); assert.equal(intentionDe(null, 'Je vous le jure sur mon honneur.')?.acte, 'engager', 'sans réseau, les indices sûrs seuls');
  const S = stateOf({}), p = pnj('Sans IA', 'Garde'); begin(S, p, jour); for (const t of ['metier', 'securite', 'commerce', 'orientation', 'famille', 'relation', 'quotidien']) assert.ok(answer(S, p, jour, t).text, t);
  bilan.push('IA indisponible');
})();

// Critères d'architecture
{ // un seul moteur décisionnel : seul ui.js appelle answer(), et aucune réponse n'est décidée ailleurs
  const src = new URL('../src/', import.meta.url), appel = readdirSync(src).filter((f) => f.endsWith('.js') && f !== 'dialogues.js' && /\banswer\s+as\b|\banswer\(/.test(readFileSync(new URL(f, src), 'utf8')));
  assert.deepEqual(appel, ['ui.js'], 'appels du moteur : ' + appel);
  assert.ok(!/text\s*:/.test(readFileSync(new URL('parole-worker.js', src), 'utf8')), 'le modèle de parole ne fabrique pas de réponse');
}
{ // choix contextuels prioritaires : 3 à 5 par PNJ
  const S = stateOf({}); assert.ok(MAX_CHOIX >= 3 && MAX_CHOIX <= 5);
  for (const t of ['Fermière', 'Garde', 'Marchand', 'Aubergiste', 'Prêtre', 'Forgeron']) { const p = pnj('C' + t, t); begin(S, p, jour); const n = choixDialogue(p, getMemory(S, p, jour).m, jour).suggested.length;
    assert.ok(n >= 3 && n <= 5, t + ' : ' + n + ' choix'); }
}
{ // aucun fait inventé : ce que le modèle ajouterait est refusé, la phrase du moteur reste
  const rep = { action: 'franc', text: '« Des loups ont été vus au nord du bois. »' }, d = { npc: { name: 'Karl', title: 'Garde' }, ctx: { placeName: 'Leicheberg' }, question: 'Des dangers ?', reponse: rep };
  for (const faux of ['Des loups ont été vus au nord du bois, sept ou huit.', 'Des loups ont été vus au nord du bois, près de Wolfsbach.', 'Des orques ont été vus au nord du bois.', 'Des loups ont été vus au sud du bois.', 'Aucun loup n’a été vu au nord du bois.', 'Des loups ont été vus au nord du bois. Trois fermes ont brûlé.'])
    assert.equal(validerReplique(faux, d), null, faux);
  assert.ok(validerReplique('Oui, des loups ont été vus au nord du bois.', d), 'une reformulation fidèle passe'); // le contrôle est strict : au moindre doute, la phrase du moteur
}
{ // poids des modèles de dialogue : moins de 40 Mo
  const Mo = ['assets/ia/parole.bin', 'assets/ia/comprendre.bin', 'src/dialogue-poids.js'].reduce((s, p) => s + statSync(new URL('../' + p, import.meta.url)).size, 0) / 1e6;
  assert.ok(Mo < 40, Mo + ' Mo'); bilan.push('modèles ' + Mo.toFixed(1) + ' Mo');
}
console.log('Banc des dialogues : ' + bilan.join(', ') + ' ; un seul moteur, choix prioritaires, aucun fait inventé OK.');

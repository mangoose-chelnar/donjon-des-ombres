// B07 : 3 à 5 choix contextuels, relances comprises ; mots-clés et texte libre facultatifs. L'écran principal est assemblé
// par `ecranDialogue` (dialogue-choix.js), que l'interface affiche tel quel : ce test compte les mêmes boutons.
// (Le comptage sur l'écran réel du jeu est fait par l'essai en jeu, voir docs/b07-choix-contextuels.md.)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/dialogue-province.js'; // tous les packs de dialogue, dont B06
import { CONTREBANDE } from '../src/enquetes-camps.js';
import { collectDialogueFacts, TOPICS } from '../src/dialogue-registre.js';
import { METIERS } from '../src/metiers.js';
import { stateOf, getMemory, begin, answer, relance, topicOf, topicsFor } from '../src/dialogues.js';
import { choixDialogue, relancesProposees, ecranDialogue, pageDialogue, MAX_CHOIX, MAX_ECRAN, MAX_RELANCES } from '../src/dialogue-choix.js';
import { solliciter, acteMission, mondeMissions, choixMission } from '../src/dialogue-missions.js';
import { etatMissions } from '../src/missions.js';
import { choixSociaux, jouer, retenue } from '../src/dialogue-influence.js';
import { etatSocial } from '../src/social.js';
import { HEROES, ITEMS } from '../src/data.js';
import contenu from '../content/base.js';

const conversation = (b) => b.filter((x) => x.type === 'relance' || x.type === 'sujet');
// L'écran tel que l'interface l'assemble (ui.js : dialoguePanel), pour un PNJ, sa mémoire et la dernière réponse
const ecran = (npc, m, ctx, { res = null, options = [], missions = [], page = 0, lastTopic = null } = {}) => ecranDialogue({ options, missions, page,
  tache: res?.task ? { id: res.task, label: res.task === 'accept' ? 'Accepter le service' : 'Donner une ration' } : null,
  relances: (k) => (res ? relancesProposees(m, ctx.day, k) : []),
  sujets: (k) => choixDialogue(npc, m, ctx, { limit: k, lastTopic, lastAction: res?.action, exclude: res?.task ? ['aide'] : [] }).suggested });
const fait = (topic, i) => ({ id: topic + ':b:' + i, topic, day: 10, detail: 'Un détail précis : ' + topic + ' du côté du moulin.', short: 'Quelque chose sur ' + topic + '.', quality: .9, ttl: 7, source: 'observation locale', hops: 0, news: true, secret: .1, lieu: 'Dornfeld' });
const secret = { id: 'securite:b:secret', topic: 'securite', day: 10, detail: 'Le bailli paie les brigands.', short: 'Il se passe des choses.', quality: .9, ttl: 7, source: 'ce que j’ai vu', hops: 0, secret: .9 };
const ctxDe = (extra = {}) => ({ day: 10, hour: 11, placeId: 'b', placeName: 'Bourg', facts: ['securite', 'commerce', 'routes', 'rumeurs', 'nature', 'metier'].map(fait), roster: [], ...extra });
const bilan = {};

// 1. Les 81 métiers, adulte et enfant, dans chaque situation : 4 choix pour un adulte, 3 pour un enfant
{
  let n = 0;
  for (const [fn, M] of Object.entries(METIERS)) for (const enfant of [false, true]) for (const sit of ['accueil', 'franc', 'prudent', 'rumeur', 'refus', 'ignorance', 'disette']) {
    const npc = { id: fn + (enfant ? ':e' : ''), name: fn, title: M.nom?.[0] || fn, fonction: fn, role: 'villager', ...(enfant ? { age: 'enfant' } : {}) };
    const S = stateOf({}), ctx = ctxDe({ shortage: sit === 'disette', facts: sit === 'refus' ? [secret] : ctxDe().facts }); begin(S, npc, ctx);
    const m = getMemory(S, npc, ctx).m; let res = null, last = null;
    if (!['accueil', 'disette'].includes(sit)) for (const t of ['securite', 'commerce', 'routes', 'nature', 'metier']) { res = answer(S, npc, ctx, t); last = t; if (res.action === sit) break; }
    if (sit === 'disette') { res = answer(S, npc, ctx, 'aide'); last = 'aide'; }
    const E = ecran(npc, m, ctx, { res, lastTopic: last }), b = E.boutons, rel = b.filter((x) => x.type === 'relance');
    assert.ok(b.length >= 3 && b.length <= 5, fn + ' ' + sit + ' : ' + b.length);
    assert.equal(b.length, enfant ? 3 : 4, fn + (enfant ? ' (enfant)' : '') + ' ' + sit + ' : quatre choix pour un habitant, trois pour un enfant');
    assert.ok(rel.length <= MAX_RELANCES);
    if (res?.action === 'refus') assert.equal(rel.length, 0, 'pas de relance après un refus');
    assert.equal(new Set(b.map((x) => x.a + x.v)).size, b.length, 'aucun doublon');
    assert.ok(conversation(b).length >= 1);
    n++;
  }
  bilan.metiers = Object.keys(METIERS).length + ' métiers, ' + n + ' écrans';
}
// 2. Aubergiste, marchand et relais scénarisés : tous les services, et la cinquième place pour la conversation
const stub = new Proxy({}, { get: (_, k) => (k === 'here' ? () => ({ id: 'b', name: 'Bourg' }) : k === 'province' ? { nearest: () => [] } : k === 'coach' ? { lines: () => [1, 2, 3, 4].map((i) => ({ to: { name: 'Lieu ' + i }, km: 10 * i, minutes: 300, price: 5, departs: [8] })) } : k === 'commerce' ? () => ({ dit: '« Bienvenue. »', stock: 'general', vivres: 4 }) : k === 'foodOffer' ? (n) => 'Acheter une ration (' + n + ' co)' : () => null) });
{
  for (const role of ['innkeeper', 'merchant', 'smith', 'groom', 'steward', 'miller', 'farmer']) {
    const node = contenu.roles[role].talk(stub, { name: 'X', trade: 'general' }), O = node.options, npc = { id: role, name: 'X', title: { innkeeper: 'Aubergiste', merchant: 'Marchand', groom: 'Palefrenier' }[role] || 'Artisan', role: 'villager' };
    const S = stateOf({}), ctx = ctxDe(); begin(S, npc, ctx); const m = getMemory(S, npc, ctx).m;
    const vus = new Set(); let pages = 1;
    for (let p = 0; p < pages; p++) { const E = ecran(npc, m, ctx, { options: O, page: p }); pages = E.pages; const b = E.boutons;
      assert.ok(b.length >= 3 && b.length <= MAX_ECRAN, role + ' : ' + b.length + ' choix'); assert.ok(conversation(b).length >= 1, role + ' : la conversation reste à l’écran');
      for (const x of b.filter((x) => x.type === 'service')) vus.add(+x.v); }
    assert.equal(vus.size, O.length, role + ' : chaque service reste accessible');
    if (O.length >= 4) assert.equal(ecran(npc, m, ctx, { options: O }).boutons.length, 5, role + ' : quatre services et une place de conversation');
  }
  const aub = ecran({ id: 'a', name: 'Otto', title: 'Aubergiste', fonction: 'aubergiste', role: 'villager' }, { knowledge: [], asked: {} }, ctxDe(), { options: contenu.roles.innkeeper.talk(stub, {}).options }).boutons;
  assert.equal(conversation(aub)[0].v, 'rumeurs', 'l’aubergiste garde sa spécialité : les rumeurs');
  bilan.scenarises = 'aubergiste, marchand, relais et autres : services complets, conversation gardée';
}
// 3. Cumul : services, mission, service personnel et relances ; rien n'est supprimé, les relances cèdent aux missions
{
  const npc = { id: 'p', name: 'Paul', title: 'Paysan', fonction: 'fermier', role: 'villager' }, m = { knowledge: [], asked: {} }, ctx = ctxDe();
  const services = [1, 2, 3, 4, 5, 6, 7].map((i) => ({ label: 'Acte ' + i })), missions = [{ a: 'dialogueMission', id: 'accepter', label: 'Accepter' }, { a: 'dialogueMission', id: 'nego', label: 'Négocier' }];
  const res = { task: 'accept', action: 'franc' };
  for (const cas of [{ services }, { services, missions }, { services, missions, res }, { missions, res }, { res }]) {
    const L = cas.services || [], vus = new Set(); let pages = 1;
    for (let p = 0; p < pages; p++) { const E = ecran(npc, m, ctx, { options: L, missions: cas.missions || [], res: cas.res, page: p }); pages = E.pages; const b = E.boutons;
      assert.ok(b.length >= 3 && b.length <= MAX_ECRAN, JSON.stringify(Object.keys(cas)) + ' : ' + b.length);
      for (const x of cas.missions || []) assert.ok(b.some((y) => y.v === x.id), 'la mission reste');
      if (cas.res) assert.ok(b.some((y) => y.type === 'tache'), 'le service personnel reste');
      if (cas.missions) assert.ok(!b.some((y) => y.type === 'relance'), 'les relances cèdent aux missions');
      for (const x of b.filter((x) => x.type === 'service')) vus.add(+x.v); }
    assert.equal(vus.size, L.length, 'toute la liste est accessible par pages');
  }
}
// 4. Les soins : plus de coupure à six actes, la liste se pagine
{
  assert.ok(!/options: O\.slice\(0, 6\)/.test(readFileSync(new URL('../src/game.js', import.meta.url), 'utf8')), 'le menu des soins n’est plus tronqué');
  const soins = [...Array(9).keys()].map((i) => ({ label: 'Faire opérer ' + i })), npc = { id: 'c', name: 'Chirurgien', fonction: 'chirurgien', role: 'villager' }, m = { knowledge: [], asked: {} };
  const E0 = ecran(npc, m, ctxDe(), { options: soins }), vus = new Set();
  for (let p = 0; p < E0.pages; p++) for (const x of ecran(npc, m, ctxDe(), { options: soins, page: p }).boutons.filter((x) => x.type === 'service')) vus.add(+x.v);
  assert.equal(vus.size, 9, 'chaque acte de soins reste accessible'); assert.equal(E0.pages, 3);
  bilan.soins = '9 actes sur 3 pages';
}
// 5. Une conversation après un refus (B06) : ni relance ni contournement, mais Convaincre et l'Intuition restent
const SIM = { day: 50, day0: 0, spots: [{ id: 'C1', kind: 'camp', faction: 'brigands', pop: 30, sector: 0, status: 'actif', depuis: 10 }], sites: { C1: [3000, 2000] }, sectors: [{ id: 0, neighbors: [], intel: { brigands: 8 }, lastReport: 45 }], events: [] };
const ICI = { id: 'bourg', gx: 0, gz: 0, name: 'Bourg' };
const ctxCamp = (npc) => { const c = { day: 50, hour: 11, placeId: 'bourg', placeName: 'Bourg', here: ICI, sim: SIM, sector: SIM.sectors[0], npc, roster: [] }; return { ...c, facts: collectDialogueFacts(c, 'securite') }; };
const P = HEROES.map((h) => structuredClone(h)), equipement = { arme: (ch) => ITEMS[ch.equip?.weapon] || null, armure: (ch) => ITEMS[ch.equip?.armor] || null };
{
  const c = [...Array(40).keys()].map((i) => ({ id: 'contrebandier:' + i, name: 'Lothar ' + i, title: 'Contrebandier', fonction: 'contrebandier', role: 'villager' })).find((n) => ctxCamp(n).facts.some((f) => f.ref?.type === 'enquete'));
  assert.ok(CONTREBANDE.km && c, 'un contrebandier qui sait');
  const flags = {}; stateOf(flags); const S = flags.dialogues, ctx = ctxCamp(c); begin(S, c, ctx);
  const res = answer(S, c, ctx, 'securite'), m = getMemory(S, c, ctx).m;
  assert.equal(res.action, 'refus');
  const E = ecran(c, m, ctx, { res, lastTopic: 'securite' }); assert.equal(E.boutons.length, 4); assert.ok(!E.boutons.some((x) => x.type === 'relance'), 'aucune relance ne contourne un refus');
  assert.equal(relance(S, c, ctx, 'lieu').action, 'inconnu', 'une relance demandée quand même ne rend rien');
  const soc = choixSociaux(flags, c, ctx, mondeMissions({ jour: 50, sim: SIM, econ: null, flags }), P, { equipement });
  assert.ok(soc.length >= 1 && soc.length <= 4, 'Convaincre… propose les actes de B02');
  const r = retenue(flags, c, ctx, P); assert.ok(r === null || r.retient, 'l’Intuition, si la compagnie en a, dit qu’il retient'); bilan.intuition = r ? 'Intuition : ' + r.qui : 'Intuition : aucun œil exercé';
  bilan.refus = 'refus : 0 relance, ' + soc.length + ' acte(s) par Convaincre…';
}
// 6. Une mission avec parole donnée en cours : les choix de la mission restent, le total aussi
{
  const brandt = { id: 'leicheberg:brandt', name: 'Konrad Brandt', title: 'Capitaine de la garde', role: 'villager', hardiesse: .7 };
  const flags = {}; stateOf(flags); const S = { spots: [{ id: 'C7', kind: 'camp', faction: 'brigands', pop: 14, status: 'actif', sector: 3 }] }, econ = { settlements: [{ id: 'leicheberg', nom: 'Leicheberg', x: 100, z: 100, shortageDays: 0, foodCoverage: 1, stock: { grain: 80 }, prix: { pain: 6 } }] };
  const pillage = { id: 'securite:leicheberg:defense:pillee:9', topic: 'securite', day: 10, detail: 'Le bourg a subi un pillage récent.', short: 'Le bourg a subi un pillage récent.', quality: .94, ttl: 2, hops: 0, temoin: true, urgency: .85, source: 'observation locale', ref: { type: 'defense', etat: 'pillee', localite: 'leicheberg', secteur: 3, faction: 'brigands', spot: 'C7', jour: 9 } };
  const ctx = { day: 10, hour: 11, placeId: 'leicheberg', placeName: 'Leicheberg', facts: [pillage], roster: [brandt] }, M = () => mondeMissions({ jour: 10, sim: S, econ, flags, x: 100, z: 100 }), jeu = { or: () => {}, econ, lieuXZ: () => ({ x: 100, z: 100 }), securite: () => {} };
  begin(flags.dialogues, brandt, ctx); const sb = solliciter(flags, brandt, ctx, M(), { jeu }), o = etatMissions(flags).offres[sb.mission];
  const eng = choixSociaux(flags, brandt, ctx, M(), P, { mission: o.id, equipement }).find((c) => c.acte === 'engager'); jouer(flags, brandt, ctx, M(), eng, { party: P, d100: 5, jeu, equipement });
  assert.equal(etatSocial(flags).promesses.length, 1, 'parole donnée');
  const mis = choixMission(flags, o.id, 'main').map((c) => ({ ...c, a: 'dialogueMission' })), m = getMemory(flags.dialogues, brandt, ctx).m;
  const E = ecran(brandt, m, ctx, { missions: mis, res: { action: 'franc' } });
  assert.ok(E.boutons.length >= 3 && E.boutons.length <= 5); for (const x of mis) assert.ok(E.boutons.some((b) => b.v === x.id), 'chaque choix de mission reste');
  acteMission(flags, brandt, ctx, M(), o.id, 'accepter', jeu);
  const mis2 = choixMission(flags, o.id, 'main').map((c) => ({ ...c, a: 'dialogueMission' })), E2 = ecran(brandt, m, ctx, { missions: mis2 });
  assert.ok(E2.boutons.length >= 3 && E2.boutons.length <= 5, 'promesse en cours : ' + E2.boutons.length + ' choix');
  bilan.promesse = 'mission et parole : ' + E.boutons.length + ' puis ' + E2.boutons.length + ' choix';
}
// 7. Enquête B06 : une confidence, puis les relances (au plus deux), jamais plus précises que le savoir
{
  const b = [...Array(40).keys()].map((i) => ({ id: 'bucheron:' + i, name: 'Bûcheron ' + i, title: 'Bûcheron', fonction: 'bucheron', role: 'villager' })).find((n) => ctxCamp(n).facts.some((f) => f.ref?.type === 'enquete'));
  const flags = {}; stateOf(flags); const S = flags.dialogues, ctx = ctxCamp(b); begin(S, b, ctx); const m = getMemory(S, b, ctx).m; m.affinity = 1; m.visits = 10;
  let res = answer(S, b, ctx, 'securite'); assert.ok(['franc', 'prudent', 'rumeur'].includes(res.action) && res.piste, 'une confidence notée');
  const E = ecran(b, m, ctx, { res, lastTopic: 'securite' }), rel = E.boutons.filter((x) => x.type === 'relance');
  assert.ok(rel.length >= 1 && rel.length <= 2 && E.boutons.length === 4, 'relances comprises dans les quatre choix');
  for (const x of rel) { const r = relance(S, b, ctx, x.v); assert.ok(!r.piste || r.piste.rayon >= res.piste.rayon || r.piste.rayon >= 1500, 'jamais plus précis'); }
  bilan.enquete = 'B06 : ' + res.action + ', relances ' + rel.map((x) => x.v).join('+');
}
// 8. Une partie aux boutons seuls : tout sujet qu'un mot-clé atteint est aussi dans les boutons, avec la même réponse
{
  for (const fn of ['aubergiste', 'garde', 'bucheron', 'marchand', 'pretre', 'fermier']) {
    const npc = { id: fn, name: fn, title: METIERS[fn]?.nom?.[0] || fn, fonction: fn, role: 'villager' }, S = stateOf({}), ctx = ctxDe(); begin(S, npc, ctx); const m = getMemory(S, npc, ctx).m;
    const G = choixDialogue(npc, m, ctx).groups, parBoutons = new Set(G.flatMap((g) => { const out = []; for (let p = 0, n = 1; p < n; p++) { const x = pageDialogue(g, p); n = x.pages; out.push(...x.topics.map((t) => t.id)); } return out; }));
    for (const [id] of topicsFor(npc, m)) { assert.ok(parBoutons.has(id), fn + ' : le sujet ' + id + ' a un bouton');
      const mot = TOPICS[id]?.aliases?.[0] || TOPICS[id]?.label; if (!mot || topicOf(mot) !== id) continue;
      const S1 = stateOf({}), S2 = stateOf({}); begin(S1, npc, ctx); begin(S2, npc, ctx);
      const a = answer(S1, npc, ctx, id), k = answer(S2, npc, ctx, mot); assert.equal(k.text, a.text, fn + ' : mot-clé « ' + mot + ' » = bouton'); assert.equal(k.action, a.action); }
  }
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(/data-v="social">Convaincre…/.test(ui) && /data-v="categories">Autres sujets…/.test(ui), 'actes et sujets par boutons');
  assert.ok(/const L=socialIci\(\)\.filter\(c=>c\.acte===acte\)/.test(ui), 'une intention tapée ne joue qu’un acte déjà proposé en bouton');
  bilan.boutons = 'six métiers aux boutons seuls, mots-clés identiques';
}
// 9. Stabilité : mêmes choix à la réouverture le même jour, et après sauvegarde relue à contexte identique
{
  for (const fn of ['aubergiste', 'garde', 'bucheron', 'forgeron']) {
    const npc = { id: fn, name: fn, title: fn, fonction: fn, role: 'villager' }, flags = {}; stateOf(flags); const S = flags.dialogues, ctx = ctxDe(); begin(S, npc, ctx);
    const res = answer(S, npc, ctx, 'commerce'), m = getMemory(S, npc, ctx).m, avant = ecran(npc, m, ctx, { res, lastTopic: 'commerce' }).boutons;
    begin(S, npc, ctx); assert.deepEqual(ecran(npc, getMemory(S, npc, ctx).m, ctx, { res, lastTopic: 'commerce' }).boutons, avant, 'réouverture : mêmes choix');
    const R = JSON.parse(JSON.stringify(flags)), m2 = getMemory(R.dialogues, npc, ctx).m;
    assert.deepEqual(ecran(npc, m2, ctx, { res, lastTopic: 'commerce' }).boutons, avant, fn + ' : mêmes choix après relecture');
  }
}
assert.ok(MAX_CHOIX === 4 && MAX_ECRAN === 5 && MAX_RELANCES === 2);
console.log('Choix contextuels (B07) : ' + Object.values(bilan).join(' ; ') + ' ; stabilité OK.');

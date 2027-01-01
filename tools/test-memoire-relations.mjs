// B03 : mémoire, engagements et relations. Les vérifications obligatoires (B03.11) sur les scènes de Leicheberg,
// avec la compagnie du jeu (HEROES) et les vrais gestionnaires (missions, social, politique, dialogues).
import assert from 'node:assert/strict';
import { HEROES, ITEMS } from '../src/data.js';
import { solliciter, acteMission, mondeMissions } from '../src/dialogue-missions.js';
import { etatMissions, avancer } from '../src/missions.js';
import { choixSociaux, jouer, suites } from '../src/dialogue-influence.js';
import { etatSocial, noterPromesse, ETATS_ENGAGEMENT, rappelSocial } from '../src/social.js';
import { getMemory, stateOf, begin } from '../src/dialogues.js';
import { EVENEMENTS, NIVEAUX, DIMENSIONS, TYPES_FAVEUR, niveauDe, relation, relationLue, dimensions, lecture, reconnaissance, retenir, vieillir, faveursDues, remiseDe, enSuspens, borner } from '../src/memoire.js';

const brandt = { id: 'leicheberg:brandt', name: 'Konrad Brandt', title: 'Capitaine de la garde', role: 'villager', hardiesse: .7, foyer: { id: 'F-brandt' }, x: 0, z: 0 };
const hilde = { id: 'leicheberg:hilde', name: 'Hilde Brandt', title: 'Lavandière', role: 'villager', hardiesse: .4, foyer: { id: 'F-brandt' }, x: 1, z: 0 };
const greta = { id: 'leicheberg:greta', name: 'Greta Hollmann', title: 'Marchande', role: 'merchant', hardiesse: .5, x: 60, z: 60 };
const otto = { id: 'leicheberg:otto', name: 'Otto Brenner', title: 'Aubergiste', role: 'villager', hardiesse: .4, x: 90, z: 0 };
const pillage = { id: 'securite:leicheberg:defense:pillee:9', topic: 'securite', day: 10, detail: 'Le bourg a subi un pillage récent.', short: 'Le bourg a subi un pillage récent.', quality: .94, ttl: 2, hops: 0, temoin: true, urgency: .85, source: 'observation locale', ref: { type: 'defense', etat: 'pillee', localite: 'leicheberg', secteur: 3, faction: 'brigands', spot: 'C7', jour: 9 } };
const roster = [brandt, hilde, greta, otto];
const ctx = (day = 10, place = 'leicheberg') => ({ day, hour: 11, placeId: place, placeName: 'Leicheberg', facts: [pillage], roster });
const econ = { settlements: [{ id: 'leicheberg', nom: 'Leicheberg', x: 100, z: 100, shortageDays: 0, foodCoverage: 1, stock: { grain: 80 }, prix: { pain: 6 } }] };
let flags, S, or, morts = new Set();
const M = (j = 10) => ({ ...mondeMissions({ jour: j, sim: S, econ, flags, x: 100, z: 100 }), mort: (id) => morts.has(id) });
const jeu = { or: (n) => { or += n; }, econ, lieuXZ: () => ({ x: 100, z: 100 }), securite: () => {} };
const P = HEROES.map((h) => structuredClone(h));
const equipement = { arme: (ch) => ITEMS[ch.equip?.weapon] || null, armure: (ch) => ITEMS[ch.equip?.armor] || null };
const neuf = () => { flags = {}; stateOf(flags); S = { spots: [{ id: 'C7', kind: 'camp', faction: 'brigands', pop: 14, status: 'actif', sector: 3 }] }; or = 0; morts = new Set(); };
const parle = (npc, j = 10, place) => begin(flags.dialogues, npc, ctx(j, place));
const choix = (npc, j = 10, mission = null) => choixSociaux(flags, npc, ctx(j), M(j), P, { mission, equipement });
const joue = (npc, e, d100, j = 10) => jouer(flags, npc, ctx(j), M(j), e, { party: P, d100, jeu, bourse: 200, equipement });
const R = (npc) => relationLue(flags.dialogues, npc.id);
const types = (npc) => (R(npc)?.souvenirs || []).map((s) => s.type);
// Une mission de traque acceptée avec la parole donnée (dé fixé)
function parole(npc = brandt, j = 10) { parle(npc, j); const s = solliciter(flags, npc, ctx(j), M(j), { jeu }); const o = etatMissions(flags).offres[s.mission];
  joue(npc, choix(npc, j, o.id).find((c) => c.acte === 'engager'), 5, j); acteMission(flags, npc, ctx(j), M(j), o.id, 'accepter', jeu); return o; }

// 0. Référentiel : quatre niveaux, six dimensions, six types de faveurs, des événements complets
assert.deepEqual(Object.keys(NIVEAUX), ['immediate', 'courte', 'moyenne', 'durable']);
assert.equal(DIMENSIONS.length, 6); assert.deepEqual(TYPES_FAVEUR, ['argent', 'service', 'reconnaissance', 'moral', 'politique', 'faveur']);
for (const [k, E] of Object.entries(EVENEMENTS)) { assert.ok(E.poids > 0 && E.poids <= 1 && E.dit, k); if (E.su) assert.ok(EVENEMENTS[E.su]?.ouiDire, k + ' : version par ouï-dire'); }
assert.ok(ETATS_ENGAGEMENT.length === 9 && ['propose', 'accepte', 'en_cours', 'respecte', 'partiel', 'rompu', 'renegocie', 'annule', 'impossible'].every((x) => ETATS_ENGAGEMENT.includes(x)));
assert.equal(niveauDe({ type: 'rencontre', poids: EVENEMENTS.rencontre.poids }, brandt.id), 'courte', 'une simple visite est un souvenir court');
assert.equal(niveauDe({ type: 'mensonge_decouvert', poids: EVENEMENTS.mensonge_decouvert.poids }, brandt.id), 'durable', 'un mensonge découvert ne s’oublie pas');

// 1. Promesse tenue, puis retour après 30 jours : mémoire de conversation effacée, le capitaine se souvient
neuf(); let o = parole(); assert.equal(etatSocial(flags).promesses[0].etat, 'accepte');
suites(flags, M(10), ctx(10), brandt, jeu); assert.equal(etatSocial(flags).promesses[0].etat, 'en_cours', 'mission acceptée : engagement en cours');
S.spots[0].pop = 0; S.spots[0].status = 'detruit'; flags.coupsContre = { C7: 5 }; avancer(etatMissions(flags), M(11)); acteMission(flags, brandt, ctx(11), M(11), o.id, 'compte', jeu);
suites(flags, M(11), ctx(11), brandt, jeu); assert.equal(etatSocial(flags).promesses[0].etat, 'respecte');
assert.ok(types(brandt).includes('promesse_tenue') && types(brandt).includes('mission_accomplie'));
const aff = getMemory(flags.dialogues, brandt, ctx(11)).m.affinity; assert.ok(aff > 0);
for (const k of Object.keys(flags.dialogues.npcs)) delete flags.dialogues.npcs[k]; // éviction de la mémoire de conversation
parle(greta, 11); // une simple rencontre
suites(flags, M(41), ctx(41), brandt, jeu); const s41 = parle(brandt, 41);
assert.match(s41.text, /^Je me souviens de vous : /, 'retour après 30 jours : il se souvient');
assert.equal(getMemory(flags.dialogues, brandt, ctx(41)).m.affinity, aff, 'l’affinité revient avec la personne');
assert.ok(lecture(R(brandt), 41, brandt.id).includes('se fie à votre parole'));
assert.equal(reconnaissance(R(greta), 41, greta.id), null, 'une simple visite d’il y a 30 jours est oubliée');
// Faveur de reconnaissance : le lendemain, le capitaine (garde) peut parler en votre faveur, une fois
assert.ok(faveursDues(flags.dialogues, brandt.id).some((f) => f.type === 'reconnaissance'), 'il vous doit une reconnaissance');
const sv = choix(brandt, 41).find((c) => c.acte === 'service'); assert.ok(sv && sv.cible === 'intervenir', 'un service réel : le garde intervient');
const nf = faveursDues(flags.dialogues, brandt.id).length; joue(brandt, sv, 50, 41); assert.equal(faveursDues(flags.dialogues, brandt.id).length, nf - 1, 'une faveur rendue ne se redemande pas');

// 2. Promesse rompue : rappel, rancune, réparation demandée puis accordée ; délai renégocié
neuf(); o = parole(); const ech = etatSocial(flags).promesses[0].echeance;
assert.match(rappelSocial(etatSocial(flags), brandt.id, ech - 1), /il vous reste 1 jour/, 'le PNJ rappelle la promesse');
suites(flags, M(ech + 1), ctx(ech + 1), brandt, jeu); assert.equal(etatSocial(flags).promesses[0].etat, 'rompu');
assert.ok(dimensions(R(brandt), ech + 1, brandt.id).rancune > 0 && lecture(R(brandt), ech + 1, brandt.id).includes('vous en veut'));
assert.match(rappelSocial(etatSocial(flags), brandt.id, ech + 1), /réparation/);
const rp = choix(brandt, ech + 1).find((c) => c.acte === 'reparer'); assert.ok(rp, 'réparer est proposé');
const rc0 = dimensions(R(brandt), ech + 1, brandt.id).rancune; or = 0; joue(brandt, rp, 50, ech + 1);
const dr = dimensions(R(brandt), ech + 1, brandt.id); assert.ok(etatSocial(flags).promesses[0].repare != null && dr.rancune < rc0, 'dédommagé : moins de rancune');
assert.ok(dr.rancune > 0 && dr.confiance < 0 && types(brandt).includes('promesse_rompue'), 'le dédommagement n’efface ni la rancune ni la méfiance');
vieillir(flags, brandt.id, ech + 30); assert.ok(types(brandt).includes('promesse_rompue') && dimensions(R(brandt), ech + 30, brandt.id).confiance < 0, 'un mois plus tard, il s’en méfie encore');
assert.equal(or, -rp.montant); assert.equal(rappelSocial(etatSocial(flags), brandt.id, ech + 2), null);
neuf(); o = parole(); const p2 = etatSocial(flags).promesses[0], e0 = p2.echeance;
const dl = choix(brandt, e0 - 1).find((c) => c.acte === 'compromis' && c.cible === 'delai'); assert.ok(dl, 'proche de l’échéance : renégocier le délai');
joue(brandt, dl, 3, e0 - 1); assert.ok(p2.echeance > e0 && p2.etat === 'renegocie'); assert.ok(types(brandt).includes('delai_accorde'));
assert.ok(!choix(brandt, e0 - 1).some((c) => c.cible === 'delai'), 'une seule renégociation');
// Bénéficiaire mort : l'engagement devient impossible ; la relation est close, rien ne passe à l'héritière
morts.add(brandt.id); suites(flags, M(e0), ctx(e0), brandt, jeu); assert.equal(p2.etat, 'impossible'); assert.ok(R(brandt).mort != null);
assert.ok(!types(hilde).includes('delai_accorde') && !types(hilde).includes('promesse_tenue'), 'pas d’héritage des souvenirs');

// 3. Mensonge découvert (faux compte rendu payé) : déclaration, pas un fait ; rupture ; dette ; transmis à la famille le lendemain
neuf(); o = parole(); const fx = choix(brandt, 10, o.id).find((c) => c.acte === 'mentir' && c.cible === 'faux_compte'); joue(brandt, fx, 3);
assert.ok(or > 0 && etatSocial(flags).mensonges.length === 1); assert.ok(!getMemory(flags.dialogues, brandt, ctx()).m.knowledge.some((f) => /détruit|bande/.test(f.detail) && f.source === 'compagnie'), 'le mensonge n’entre pas au contrat de faits');
let j = 11; while (!etatSocial(flags).mensonges[0].decouvert && j < 60) suites(flags, M(j), ctx(j), brandt, jeu), j++;
const jd = etatSocial(flags).mensonges[0].decouvert; assert.ok(jd, 'la bande court toujours : la vérité revient');
assert.ok(types(brandt).includes('mensonge_decouvert') && R(brandt).rupture, 'mensonge grave : rupture');
assert.deepEqual(choix(brandt, jd).map((c) => c.acte), ['rembourser', 'reparer'], 'rupture : seulement rembourser et réparer la parole trahie');
assert.ok(R(hilde).souvenirs.some((s) => s.type === 'mensonge_su' && s.jour === jd + 1), 'sa femme l’apprend le lendemain');
assert.ok(dimensions(R(hilde), jd + 1, hilde.id).confiance < dimensions(R(hilde), jd, hilde.id).confiance, 'pas instantané : le lendemain seulement');
assert.ok(!R(greta)?.souvenirs.some((s) => s.type === 'mensonge_su'), 'pas toute la ville d’un coup');
// Un ouï-dire daté du lendemain n'existe pas pour elle avant ce jour, même après sauvegarde et rechargement
{ const relu = JSON.parse(JSON.stringify(flags)), Rh = relu.dialogues.relations.pnj[hilde.id], su = (f, jour) => f.dialogues.relations.pnj[hilde.id].souvenirs.filter((s) => s.type === 'mensonge_su');
  for (const F of [flags, relu]) { const r = F.dialogues.relations.pnj[hilde.id], avant = reconnaissance(r, jd, hilde.id) || '';
    const sans = { ...r, souvenirs: r.souvenirs.filter((x) => x.type !== 'mensonge_su') }; assert.deepEqual(dimensions(r, jd, hilde.id), dimensions(sans, jd, hilde.id), 'rien du mensonge ne pèse avant le jour prévu');
    assert.doesNotMatch(avant, /menti/, 'elle ne le dit pas avant le lendemain'); }
  vieillir(relu, hilde.id, jd); assert.equal(su(relu).length, 1, 'le ménage de l’oubli ne supprime pas un souvenir à venir');
  assert.match(reconnaissance(Rh, jd + 1, hilde.id) || '', /menti|parole/, 'le lendemain, elle le sait'); }
// 4. Dette remboursée : la rupture est levée, il s'en souvient
const du = etatSocial(flags).dettes[brandt.id]; assert.ok(du > 0); const rb = choix(brandt, jd)[0]; or = 0; joue(brandt, rb, 50, jd);
assert.equal(or, -du); assert.equal(etatSocial(flags).dettes[brandt.id], 0); assert.ok(!R(brandt).rupture && types(brandt).includes('dette_remboursee'));
assert.ok(choix(brandt, jd + 1).length >= 0 && !enSuspens(flags, brandt.id).has('dette:' + brandt.id));

// 5. Aveu avant découverte ; menteur récidiviste ; information confidentielle (pot-de-vin) non transmise ; changement d'orateur
neuf(); parle(brandt); const mem = getMemory(flags.dialogues, brandt, ctx()).m; mem.knowledge.push({ id: 'secret:garnison', topic: 'securite', day: 10, learned: 10, ttl: 30, detail: 'La garnison part demain vers Wurtbad.', short: 'La garnison va partir.', quality: .9, secret: .8, hops: 0, source: 'le capitaine' });
mem.dernier = { day: 10, action: 'refus', fact: 'secret:garnison', topic: 'securite' };
// Le cinquième enjeu (au plus quatre sont montrés) : se dire envoyé par le bailli
const mt = { acte: 'mentir', cible: 'fait', fait: 'secret:garnison', orateur: 0 }; joue(brandt, mt, 3);
const av = choix(brandt).find((c) => c.acte === 'avouer'); assert.ok(av, 'un mensonge non découvert peut s’avouer');
const a0 = getMemory(flags.dialogues, brandt, ctx()).m.affinity; joue(brandt, av, 50);
assert.ok(etatSocial(flags).mensonges[0].avoue && etatSocial(flags).parjures === 0 && getMemory(flags.dialogues, brandt, ctx()).m.affinity > a0 - .2, 'avouer coûte moins que d’être découvert');
flags.social.parjures = 3; parle(otto); const so = solliciter(flags, otto, ctx(), M(), { jeu });
assert.ok(so?.mission, 'l’aubergiste propose une affaire'); assert.ok(!choix(otto, 10, so.mission).some((c) => c.acte === 'engager'), 'menteur récidiviste : sa parole ne vaut plus rien');
neuf(); parle(brandt); const m2 = getMemory(flags.dialogues, brandt, ctx()).m; m2.knowledge.push({ id: 'secret:garnison', topic: 'securite', day: 10, learned: 10, ttl: 30, detail: 'La garnison part demain.', short: 'La garnison va partir.', quality: .9, secret: .8, hops: 0, source: 'le capitaine' }); m2.dernier = { day: 10, action: 'refus', fact: 'secret:garnison', topic: 'securite' };
joue(brandt, choix(brandt).find((c) => c.acte === 'corrompre'), 3); assert.ok(types(brandt).includes('pot_de_vin'));
assert.ok(!(R(hilde)?.souvenirs || []).length, 'le pot-de-vin reste entre eux : rien ne circule');
m2.knowledge.push({ id: 'secret:caisse', topic: 'securite', day: 12, learned: 12, ttl: 30, detail: 'La caisse de la garnison est au moulin.', short: 'La caisse est en lieu sûr.', quality: .9, secret: .8, hops: 0, source: 'le capitaine' });
jouer(flags, brandt, ctx(12), M(12), { acte: 'intimider', cible: 'fait', fait: 'secret:caisse', orateur: 1 }, { party: P, d100: 3, jeu, bourse: 200, equipement });
assert.ok(types(brandt).includes('menace'), 'Borin menace : le capitaine s’en souvient'); assert.ok(lecture(R(brandt), 13, brandt.id).includes('vous craint'), 'la relation est celle de la compagnie, quel que soit l’orateur');
assert.ok(lecture(R(brandt), 13, brandt.id).every((x) => !/\d/.test(x)), 'aucune valeur chiffrée');

// 6. Migration et changement de métier : même identifiant permanent, même relation
const demenage = { ...brandt, title: 'Sergent recruteur', fonction: 'sergent', foyer: { id: 'F-neuf' } };
const s2 = begin(flags.dialogues, demenage, { ...ctx(30, 'wurtbad'), placeName: 'Wurtbad' }); assert.match(s2.text, /Je me souviens de vous/);
assert.equal(R(brandt).foyer, 'F-neuf'); assert.ok(types(brandt).includes('menace'));

// 7. Remise d'un marchand qui vous doit une faveur : à ses prix réels, dans son bourg, sept jours
neuf(); parle(greta); retenir(flags.dialogues, greta, 'mission_accomplie', { jour: 10, ref: 'm:x' });
assert.ok(!choix(greta).some((c) => c.acte === 'service'), 'pas le jour même');
const rm = choix(greta, 11).find((c) => c.acte === 'service'); assert.equal(rm?.cible, 'remise'); joue(greta, rm, 50, 11);
assert.equal(remiseDe(flags.dialogues, greta.id, 12), .1, 'chez elle'); assert.equal(remiseDe(flags.dialogues, greta.id, 19), 0, 'sept jours'); assert.equal(remiseDe(flags.dialogues, otto.id, 12), 0, 'pas chez un autre vendeur du bourg'); assert.equal(remiseDe(flags.dialogues, null, 12), 0);

// 8. Ancienne sauvegarde : ni registre ni nouveaux états ; l'affinité et les promesses se relisent
flags = { dialogues: { v: 1, npcs: { ['p:' + otto.id]: { name: 'Otto Brenner', role: 'aubergiste', first: 2, last: 5, visits: 3, affinity: .5, asked: {}, knowledge: [], personality: { social: .5, honesty: .6, caution: .4 } } }, heard: [], serial: 4 },
  social: { v: 1, mensonges: [], promesses: [{ id: 'a', npc: otto.id, etat: 'tenue', echeance: 3, jour: 1 }, { id: 'b', npc: otto.id, etat: 'trahie', echeance: 3, jour: 1 }, { id: 'c', npc: otto.id, etat: 'en_cours', echeance: 99, jour: 1, mission: 'zz' }], parjures: 1 } };
assert.deepEqual(etatSocial(flags).promesses.map((p) => p.etat), ['respecte', 'rompu', 'en_cours']);
begin(flags.dialogues, otto, ctx(20)); assert.equal(R(otto).affinite, .5); assert.equal(getMemory(flags.dialogues, otto, ctx(20)).m.affinity, .5);
assert.ok(enSuspens(flags, otto.id).has('c'), 'la promesse en cours reste en suspens');

// 9. Grande mémoire : 1500 personnes rencontrées, la conversation s'évince, aucun engagement actif ne se perd
neuf(); noterPromesse(etatSocial(flags), { id: 'p:vieille', npc: brandt.id, nom: 'Konrad', lieu: 'leicheberg', mission: 'x', echeance: 999, jour: 1 }); parle(brandt, 1);
retenir(flags.dialogues, brandt, 'delai_accorde', { jour: 1, ref: 'p:vieille' });
for (let k = 0; k < 1500; k++) begin(flags.dialogues, { id: 'gens:' + k, name: 'Habitant ' + k, title: 'Paysan', role: 'villager' }, ctx(2 + (k % 50)));
assert.ok(Object.keys(flags.dialogues.npcs).length <= 1200, 'la mémoire de conversation reste bornée');
assert.ok(R(brandt) && etatSocial(flags).promesses.some((p) => p.id === 'p:vieille'));
for (let k = 0; k < 3000; k++) relation(flags.dialogues, 'vu:' + k, 1);
vieillir(flags, brandt.id, 400); assert.ok(types(brandt).includes('delai_accorde'), 'un souvenir lié à un engagement actif ne s’oublie pas');
assert.ok(!types(brandt).includes('rencontre'), 'la visite anodine, elle, est oubliée');
// Registre saturé : une personne vue une fois, il y a longtemps, sans souvenir, mais à qui la compagnie a promis quelque chose
const oublie = { id: 'gens:promis', name: 'Veuve Lang', title: 'Paysanne', role: 'villager' }; relation(flags.dialogues, oublie, 0).souvenirs.length = 0;
noterPromesse(etatSocial(flags), { id: 'p:lang', npc: oublie.id, nom: 'Veuve Lang', lieu: 'leicheberg', mission: 'y', echeance: 999, jour: 0 });
S.dettes = {}; etatSocial(flags).dettes['vu:0'] = 12; // une dette d'argent envers un inconnu du registre
for (let k = 3000; k < 6000; k++) relation(flags.dialogues, 'vu:' + k, 2);
borner(flags, 400); const nb = Object.keys(flags.dialogues.relations.pnj).length;
assert.ok(nb <= 4000 && R(brandt) && R(oublie) && relationLue(flags.dialogues, 'vu:0'), 'registre saturé (' + nb + ') : aucune relation en suspens perdue (promesse, dette)');
assert.ok(etatSocial(flags).promesses.some((p) => p.id === 'p:lang') && etatSocial(flags).promesses.some((p) => p.id === 'p:vieille'));

console.log('Mémoire, engagements et relations (B03) : conformes.');

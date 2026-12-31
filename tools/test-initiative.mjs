// Lot 3 : caractère, initiative, actes sans quête, quête à étapes avec rival, nouvelles portées par de vrais porteurs.
// Scénarios complets à Leicheberg (Stirland). Rien n'est simulé pour toute la population : seuls les PNJ présents.
import assert from 'node:assert/strict';
import { solliciter, acteMission, mondeMissions, choixTiers, acteDeTiers, acteSpontane, appliquer } from '../src/dialogue-missions.js';
import { etatMissions, avancer } from '../src/missions.js';
import { caractere, initiativeDe, choisirInitiative, effetsInitiative } from '../src/pnj-initiative.js';
import { getMemory, stateOf, begin, profession, skillFor } from '../src/dialogues.js';
import { advanceNews, localNews } from '../src/dialogue-nouvelles.js';
import { reputationConnue, nouvelleDActe, etatPolitique } from '../src/politique.js';

const brandt = { id: 'leicheberg:brandt', name: 'Konrad Brandt', title: 'Capitaine de la garde', role: 'villager', hardiesse: .7 };
const greta = { id: 'leicheberg:greta', name: 'Greta Hollmann', title: 'Marchande', role: 'merchant', hardiesse: .5 };
const otto = { id: 'leicheberg:otto', name: 'Otto Brenner', title: 'Aubergiste', role: 'villager', hardiesse: .4 };
const elsa = { id: 'leicheberg:elsa', name: 'Elsa Kramer', title: 'Fermière', role: 'villager', aisance: 0, hardiesse: .3 };
const bertram = { id: 'leicheberg:bertram', name: 'Bertram Hesse', title: 'Bourgmestre', fonction: 'bourgmestre', role: 'villager', hardiesse: .5 };
const pillage = { id: 'securite:leicheberg:defense:pillee:9', topic: 'securite', day: 10, detail: 'Le bourg a subi un pillage récent.', short: 'Le bourg a subi un pillage récent.', quality: .94, ttl: 2, hops: 0, temoin: true, urgency: .85, source: 'observation locale', ref: { type: 'defense', etat: 'pillee', localite: 'leicheberg', secteur: 3, faction: 'brigands', spot: 'C7', jour: 9 } };
const ctx = (day = 10, facts = [pillage]) => ({ day, hour: 11, placeId: 'leicheberg', placeName: 'Leicheberg', facts, roster: [brandt, greta, otto, elsa, bertram] });
const econ = { settlements: [{ id: 'leicheberg', nom: 'Leicheberg', x: 100, z: 100, shortageDays: 0, foodCoverage: 1, stock: { grain: 80 }, prix: { pain: 6 } }] };
let flags, S, or;
const M = (j = 10) => mondeMissions({ jour: j, sim: S, econ, flags, x: 100, z: 100 });
const jeu = { or: (n) => { or += n; }, econ, lieuXZ: () => ({ x: 100, z: 100 }) };
const C = (npc, j = 10, facts) => { begin(flags.dialogues, npc, ctx(j, facts)); return { npc, role: profession(npc), m: getMemory(flags.dialogues, npc, ctx(j, facts)).m, ctx: ctx(j, facts), monde: M(j), skill: (t) => skillFor(npc, t), bourse: 200 }; };
const neuf = () => { flags = {}; stateOf(flags); S = { spots: [{ id: 'C7', kind: 'camp', faction: 'brigands', pop: 14, status: 'actif', sector: 3 }] }; or = 0; };

// 1. Caractère : objectifs tirés de la situation réelle
neuf();
assert.equal(caractere(brandt, C(brandt).m, C(brandt)).objectifs[0].id, 'proteger_le_bourg');
assert.ok(caractere(greta, C(greta).m, C(greta)).objectifs.some((o) => o.id === 'faire_affaire'));
assert.ok(!caractere(elsa, C(elsa).m, { ...C(elsa), ctx: ctx(10, []) }).objectifs.some((o) => o.id === 'proteger_le_bourg'), 'sans danger connu, pas de souci inventé');

// 2. Initiative : le capitaine vient demander de l'aide (mission réelle et urgente) ; la fermière, sans le sou, avertit
const ib = initiativeDe(flags, brandt, C(brandt)); assert.equal(ib.type, 'demande_aide'); assert.equal(Object.keys(etatMissions(flags).offres).length, 0, 'aborder ne crée pas de mission');
const ce = C(elsa); ce.m.personality.social = .8; const ie = initiativeDe(flags, elsa, ce); assert.equal(ie.type, 'avertissement'); assert.match(ie.text, /pillage/);
// Une seule initiative par lieu et par jour ; le même avertissement ne revient pas
const ch = choisirInitiative(flags, [elsa, brandt], (n) => C(n)); assert.equal(ch.pnj.id, brandt.id);
assert.equal(choisirInitiative(flags, [elsa, brandt], (n) => C(n)), null, 'pas deux PNJ le même jour au même endroit');
const e2 = C(elsa, 11); e2.m.initiatives['avert:' + pillage.id] = 10; assert.notEqual(initiativeDe(flags, elsa, e2)?.type, 'avertissement');
// Sans raison, personne ne vient
assert.equal(initiativeDe(flags, otto, { ...C(otto, 10, []), ctx: ctx(10, []), bourse: 0 }), null);

// 3. Quête à étapes, rival et intérêts contraires : la garde veut la bande détruite, la marchande veut son stock
const sb = solliciter(flags, brandt, ctx(), M(), { jeu }); acteMission(flags, brandt, ctx(), M(), sb.mission, 'accepter', jeu);
const sg = solliciter(flags, greta, ctx(), M(), { jeu }); const og = etatMissions(flags).offres[sg.mission];
assert.equal(og.modele, 'butin_vole'); assert.match(sg.text, /Je ne sais pas où/, 'information incomplète');
assert.deepEqual(og.rivales, [sb.mission], 'même bande : missions rivales'); acteMission(flags, greta, ctx(), M(), sg.mission, 'accepter', jeu);
assert.deepEqual(choixTiers(flags, greta, ctx(), M()), [], 'la commanditaire ne s’indique pas elle-même');
let t = choixTiers(flags, otto, ctx(), M(), 200); assert.equal(t.length, 1); assert.match(t[0].label, /revend le butin/);
assert.match(acteDeTiers(flags, otto, ctx(), M(), t[0].id, jeu, 200).text, /receleur passe/);
t = choixTiers(flags, otto, ctx(), M(), 200); assert.match(t[0].label, /Racheter/);
assert.match(acteDeTiers(flags, otto, ctx(), M(), t[0].id, jeu, 5).text, /ne les avez pas/, 'pas d’argent, pas de rachat');
const affB = getMemory(flags.dialogues, brandt, ctx()).m.affinity;
acteDeTiers(flags, otto, ctx(), M(), t[0].id, jeu, 200); const cout = Math.round(og.prix * .6); assert.equal(or, -cout);
assert.ok(getMemory(flags.dialogues, brandt, ctx()).m.affinity < affB, 'le capitaine n’aime pas qu’on traite avec les brigands');
assert.ok(acteMission(flags, greta, ctx(11), M(11), sg.mission, 'compte', jeu).fini); assert.equal(or, -cout + og.prix);
assert.equal(etatMissions(flags).offres[sb.mission].statut, 'acceptee', 'la bande court toujours : la mission de la garde reste ouverte');

// 4. Agir sans accord : la compagnie détruit la bande sans avoir accepté ; le commanditaire paie en partie, une fois
neuf(); const p = solliciter(flags, brandt, ctx(), M(), { jeu }); const op = etatMissions(flags).offres[p.mission];
S.spots[0].pop = 0; S.spots[0].status = 'detruit'; flags.coupsContre = { C7: 6 };
acteSpontane(flags, { type: 'bande_detruite', spot: 'C7', faction: 'brigands', jour: 11, lieu: 'leicheberg' }, jeu);
appliquer(flags, avancer(etatMissions(flags), M(11)), jeu, ctx(11), brandt); assert.equal(op.statut, 'accomplie'); assert.ok(op.sansAccord);
const paye = solliciter(flags, brandt, ctx(11, []), M(11), { jeu }); assert.match(paye.text, /sans même que je vous le demande/); assert.equal(or, op.du);
solliciter(flags, brandt, ctx(12, []), M(12), { jeu }); assert.equal(or, op.du, 'payé une fois');
// … et le bourgmestre, qui l'a appris, remercie et verse une prime, une seule fois
const ir = initiativeDe(flags, bertram, C(bertram, 11, [])); assert.equal(ir.type, 'reconnaissance'); assert.ok(ir.prime);
appliquer(flags, effetsInitiative(flags, ir), jeu, ctx(11), bertram); appliquer(flags, effetsInitiative(flags, ir), jeu, ctx(11), bertram); assert.equal(or, op.du + ir.prime.montant);

// 5. Menace : mission manquée chez un commanditaire rancunier et hardi
neuf(); const mb = solliciter(flags, brandt, ctx(), M(), { jeu }).mission; acteMission(flags, brandt, ctx(), M(), mb, 'accepter', jeu);
appliquer(flags, avancer(etatMissions(flags), M(30)), jeu, ctx(30, []), brandt);
const cm = C(brandt, 30, []); cm.m.personality.caution = .3; cm.m.affinity = -.3; assert.equal(initiativeDe(flags, brandt, cm)?.type, 'menace');

// 6. Nouvelles : portées par de vrais porteurs, à leur allure ; sans porteur, elles attendent
const places = [{ id: 'a', name: 'A', pop: 20 }, { id: 'b', name: 'B', pop: 20 }, { id: 'c', name: 'C', pop: 20, relay: true }, { id: 'd', name: 'D', pop: 20, relay: true }];
const sim = (convoys = [], patrols = []) => ({ day: 0, day0: 0, sectors: [{ settlements: [{ nom: 'A' }] }], events: [], patrols, economie: { day: 0, events: [], convoys, edges: [{ id: 'ab', a: 'a', b: 'b', length: 20000, risk: 0 }, { id: 'cd', a: 'c', b: 'd', length: 40000, risk: 0 }] } });
const acte = { id: 'x1', entite: 'village:a', delta: .1, jour: 0, lieu: 'a', raison: 'a chassé des loups' };
const avec = sim([{ status: 'route', path: [{ id: 'ab' }] }]); for (let d = 0; d <= 2; d++) { avec.day = d; advanceNews(avec, d, places, d === 0 ? [nouvelleDActe(acte)] : []); }
const nb = localNews(avec, 'b', 2, places); assert.equal(nb.length, 1); assert.match(nb[0].source, /marchands/); assert.equal(nb[0].porteur, 'marchands');
const sans = sim(); let jours = 0; for (let d = 0; d <= 30 && !localNews(sans, 'b', d, places).length; d++) { sans.day = d; advanceNews(sans, d, places, d === 0 ? [nouvelleDActe(acte)] : []); jours = d; }
assert.ok(jours >= 1, 'un petit chemin sans convoi : la nouvelle attend les voyageurs');
assert.ok(reputationConnue(etatPolitique({ politique: { v: 1, actes: [acte] } }), { jour: 2, lieu: 'b', nouvelles: avec.dialogueNews }, 'village:a').actes === 1, 'la réputation suit le réseau des nouvelles');
assert.equal(reputationConnue({ actes: [acte] }, { jour: 2, lieu: 'd', nouvelles: avec.dialogueNews }, 'village:a').actes, 0, 'pas là où personne ne l’a portée');
const urgent = { ...nouvelleDActe({ ...acte, id: 'x2', lieu: 'c' }) }; urgent.fact.urgency = .9;
const rel = sim(); for (let d = 0; d <= 1; d++) { rel.day = d; advanceNews(rel, d, places, d === 0 ? [urgent] : []); }
assert.match(localNews(rel, 'd', 1, places)[0]?.source || '', /messager/, 'd’un relais à l’autre, le messager porte vite les nouvelles urgentes');
console.log('Initiative : caractère, avertissement, demande d’aide, reconnaissance et prime, menace ; butin volé à étapes et rival ; actes sans accord ; nouvelles par porteurs OK.');

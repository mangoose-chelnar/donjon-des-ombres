// Lot 4 : interactions sociales et résolutions sans combat, scénarios complets à Leicheberg (Stirland).
// La compagnie est celle du jeu (HEROES) : caractéristiques, carrières, équipement. Le dé est fixé pour chaque scène.
import assert from 'node:assert/strict';
import { HEROES, ITEMS } from '../src/data.js';
import { solliciter, acteMission, mondeMissions, acteDeTiers, choixTiers } from '../src/dialogue-missions.js';
import { etatMissions, avancer } from '../src/missions.js';
import { enjeux, choixSociaux, jouer, suites } from '../src/dialogue-influence.js';
import { chance, orateurs, choixCompte, issue, etatSocial, rangDe } from '../src/social.js';
import { initiativeDe } from '../src/pnj-initiative.js';
import { getMemory, stateOf, begin, profession, skillFor } from '../src/dialogues.js';
import { etatPolitique } from '../src/politique.js';

const brandt = { id: 'leicheberg:brandt', name: 'Konrad Brandt', title: 'Capitaine de la garde', role: 'villager', hardiesse: .7 };
const greta = { id: 'leicheberg:greta', name: 'Greta Hollmann', title: 'Marchande', role: 'merchant', hardiesse: .5 };
const otto = { id: 'leicheberg:otto', name: 'Otto Brenner', title: 'Aubergiste', role: 'villager', hardiesse: .4 };
const bertram = { id: 'leicheberg:bertram', name: 'Bertram Hesse', title: 'Bourgmestre', fonction: 'bourgmestre', role: 'villager', hardiesse: .5 };
const pillage = { id: 'securite:leicheberg:defense:pillee:9', topic: 'securite', day: 10, detail: 'Le bourg a subi un pillage récent.', short: 'Le bourg a subi un pillage récent.', quality: .94, ttl: 2, hops: 0, temoin: true, urgency: .85, source: 'observation locale', ref: { type: 'defense', etat: 'pillee', localite: 'leicheberg', secteur: 3, faction: 'brigands', spot: 'C7', jour: 9 } };
const ctx = (day = 10, facts = [pillage]) => ({ day, hour: 11, placeId: 'leicheberg', placeName: 'Leicheberg', facts, roster: [brandt, greta, otto, bertram] });
const econ = { settlements: [{ id: 'leicheberg', nom: 'Leicheberg', x: 100, z: 100, shortageDays: 0, foodCoverage: 1, stock: { grain: 80 }, prix: { pain: 6 } }] };
let flags, S, or, patrouilles;
const M = (j = 10) => mondeMissions({ jour: j, sim: S, econ, flags, x: 100, z: 100 });
const jeu = { or: (n) => { or += n; }, econ, lieuXZ: () => ({ x: 100, z: 100 }), securite: (e) => { patrouilles.push(e); const b = S.spots.find((q) => q.id === e.spot); if (b) { b.pop = 0; b.status = 'detruit'; } } };
const party = () => HEROES.map((h) => structuredClone(h));
const equipement = { arme: (ch) => ITEMS[ch.equip?.weapon] || null, armure: (ch) => ITEMS[ch.equip?.armor] || null };
const neuf = () => { flags = {}; stateOf(flags); S = { spots: [{ id: 'C7', kind: 'camp', faction: 'brigands', pop: 14, status: 'actif', sector: 3 }] }; or = 0; patrouilles = []; };
const parle = (npc, j = 10) => begin(flags.dialogues, npc, ctx(j));
const mem = (npc, j = 10) => getMemory(flags.dialogues, npc, ctx(j)).m;
const C = (npc, j = 10) => ({ npc, role: profession(npc), m: mem(npc, j), ctx: ctx(j), monde: M(j), flags, skill: (t) => skillFor(npc, t) });
const joue = (npc, e, d100, j = 10, extra = {}) => jouer(flags, npc, ctx(j), M(j), e, { party: P, d100, jeu, bourse: 200, equipement, ...extra });
let P = party();

// 1. Qui parle : la prêtresse persuade, le nain brise-fer intimide (carrure et mailles) ; le joueur peut choisir
neuf(); parle(greta);
const Lp = orateurs(P, 'persuader', C(greta), equipement), Li = orateurs(P, 'intimider', C(greta), equipement);
assert.notEqual(Lp[0].nom, Li[0].nom, 'pas le même meilleur orateur pour persuader et intimider');
assert.equal(Li[0].nom, 'Borin', 'le brise-fer en mailles intimide le mieux');
assert.ok(choixCompte(Li), 'l’écart compte : le joueur choisit qui parle');
assert.equal(rangDe(P[0]), 'peuple'); assert.ok(chance(P[1], 'intimider', C(greta), { armure: ITEMS.mailles }) > chance(P[1], 'intimider', C(greta)), 'l’armure pèse');
assert.ok(chance(P[1], 'intimider', C(brandt)) < chance(P[1], 'intimider', C(greta)), 'on n’intimide pas un capitaine de la garde comme une marchande');
assert.deepEqual(['nette', 'reussite', 'partielle', 'echec'].map((_, i) => issue(50, [5, 40, 58, 80][i])), ['nette', 'reussite', 'partielle', 'echec']);

// 2. Une offre réelle : marchander le prix, puis donner sa parole (3 à 5 choix, jamais plus de quatre actes)
neuf(); parle(brandt); const sb = solliciter(flags, brandt, ctx(), M(), { jeu }); const o = etatMissions(flags).offres[sb.mission];
let ch = choixSociaux(flags, brandt, ctx(), M(), P, { mission: o.id, equipement });
assert.ok(ch.length >= 2 && ch.length <= 4); assert.ok(ch.every((c) => / — .+ \(\d+ %\)$/.test(c.label)), 'chaque acte montre son orateur et sa chance');
const prix0 = o.prix; const r1 = jouer(flags, brandt, ctx(), M(), ch.find((c) => c.acte === 'marchander'), { party: P, d100: 3, jeu, equipement });
assert.equal(r1.issue, 'nette'); assert.ok(o.prix > prix0 && o.prix <= o.moyens, 'le prix monte sans dépasser ses moyens'); assert.match(r1.text, new RegExp(String(o.prix)));
ch = choixSociaux(flags, brandt, ctx(), M(), P, { mission: o.id, equipement });
assert.deepEqual(ch.map((c) => c.acte), ['engager'], 'une seule tentative sur le prix');
const r2 = joue(brandt, ch[0], 5); assert.match(r2.text, /parole/); assert.equal(etatSocial(flags).promesses.length, 1);
acteMission(flags, brandt, ctx(), M(), o.id, 'accepter', jeu);
// Promesse trahie : l'échéance passe, la bande court toujours
const ech = etatSocial(flags).promesses[0].echeance, aff0 = mem(brandt).affinity;
const eff = suites(flags, M(ech + 1), ctx(ech + 1), brandt, jeu);
assert.ok(eff.some((e) => e.type === 'reputation' && e.delta < 0), 'parole trahie : la réputation baisse');
assert.equal(etatSocial(flags).promesses[0].etat, 'trahie'); assert.ok(mem(brandt, ech + 1).affinity < aff0);
assert.equal(suites(flags, M(ech + 2), ctx(ech + 2), brandt, jeu).length, 0, 'une seule fois');
assert.ok(etatSocial(flags).parjures >= 1 && chance(P[2], 'engager', C(brandt, ech + 2)) < chance(P[2], 'engager', C(brandt)), 'un parjure pèse sur les promesses suivantes');

// 3. Promesse tenue : la compagnie détruit la bande à temps
neuf(); parle(brandt); const s3 = solliciter(flags, brandt, ctx(), M(), { jeu }); const o3 = etatMissions(flags).offres[s3.mission];
joue(brandt, choixSociaux(flags, brandt, ctx(), M(), P, { mission: o3.id }).find((c) => c.acte === 'engager'), 5);
acteMission(flags, brandt, ctx(), M(), o3.id, 'accepter', jeu); S.spots[0].pop = 0; S.spots[0].status = 'detruit'; flags.coupsContre = { C7: 5 };
avancer(etatMissions(flags), M(11)); acteMission(flags, brandt, ctx(11), M(11), o3.id, 'compte', jeu);
assert.equal(etatMissions(flags).offres[o3.id].statut, 'accomplie');
assert.ok(suites(flags, M(11), ctx(11), brandt, jeu).some((e) => e.type === 'reputation' && e.delta > 0)); assert.equal(etatSocial(flags).promesses[0].etat, 'tenue');

// 4. Intimidation ratée : la marchande refuse tout, le bourg le sait, elle s'en souvient
neuf(); parle(greta); const sg = solliciter(flags, greta, ctx(), M(), { jeu }); const og = etatMissions(flags).offres[sg.mission];
const ri = joue(greta, choixSociaux(flags, greta, ctx(), M(), P, { mission: og.id }).find((c) => c.acte === 'intimider'), 99);
assert.equal(ri.issue, 'echec'); assert.equal(og.statut, 'refusee'); assert.ok(etatPolitique(flags).actes.some((a) => a.delta < 0 && /menacé/.test(a.raison)));
assert.equal(mem(greta).social.intimide, 10, 'la mémoire du PNJ garde la menace');

// 5. Un fait refusé : on l'obtient en rassurant, ou on se fait éconduire en tentant d'acheter un garde honnête
neuf(); parle(otto); const mo = mem(otto); mo.knowledge.push({ ...pillage, learned: 10, detail: 'Les pillards sont repartis vers le bois de Reiksweg, avec deux charrettes.' }); mo.dernier = { topic: 'securite', fact: pillage.id, action: 'refus', day: 10 };
ch = choixSociaux(flags, otto, ctx(), M(), P); assert.ok(ch.length <= 4 && ch.some((c) => c.acte === 'rassurer'));
const rr = joue(otto, ch.find((c) => c.acte === 'rassurer'), 8); assert.match(rr.text, /Reiksweg/, 'le fait est bien celui qu’il connaît');
assert.equal(choixSociaux(flags, otto, ctx(), M(), P).filter((c) => c.cible === 'fait').length, 0, 'une fois obtenu, on n’insiste plus');
parle(brandt); const mb = mem(brandt); mb.knowledge.push({ ...pillage, learned: 10 }); mb.dernier = { topic: 'securite', fact: pillage.id, action: 'prudent', day: 10 };
const pot = choixSociaux(flags, brandt, ctx(), M(), P).find((c) => c.acte === 'corrompre'); const rc = joue(brandt, pot, 99);
assert.match(rc.text, /Gardez votre argent/); assert.equal(or, 0, 'pot refusé : rien n’est payé');
assert.ok(etatPolitique(flags).actes.some((a) => /acheter/.test(a.raison)), 'tenter d’acheter la garde se sait');

// 6. Recours à l'autorité : la garde envoie une patrouille ; la mission compte, payée à moitié
neuf(); parle(brandt); const st = solliciter(flags, brandt, ctx(), M(), { jeu }); acteMission(flags, brandt, ctx(), M(), st.mission, 'accepter', jeu);
parle(bertram, 11); const au = choixSociaux(flags, bertram, ctx(11), M(11), P).find((c) => c.acte === 'autorite'); assert.ok(au, 'le bourgmestre peut envoyer la garde');
assert.ok(['nette', 'reussite'].includes(joue(bertram, au, Math.min(20, au.chance), 11).issue)); assert.equal(patrouilles.length, 1); assert.equal(patrouilles[0].spot, 'C7');
const ot = etatMissions(flags).offres[st.mission]; avancer(etatMissions(flags), M(12)); const rt = acteMission(flags, brandt, ctx(12), M(12), st.mission, 'compte', jeu);
assert.ok(rt.fini, 'la bande est tombée sous la patrouille demandée : la mission compte'); assert.equal(or, Math.round(ot.prix * .5) - ot.avance);
assert.ok(!choixSociaux(flags, bertram, ctx(12), M(12), P).some((c) => c.acte === 'autorite'), 'une seule demande');

// 7. Accusation étayée et intérêts contraires : la marchande veut son butin, la garde veut le receleur
neuf(); parle(brandt); const s7 = solliciter(flags, brandt, ctx(), M(), { jeu }); acteMission(flags, brandt, ctx(), M(), s7.mission, 'accepter', jeu);
parle(greta); const g7 = solliciter(flags, greta, ctx(), M(), { jeu }); acteMission(flags, greta, ctx(), M(), g7.mission, 'accepter', jeu);
parle(otto); let t = choixTiers(flags, otto, ctx(), M(), 200); acteDeTiers(flags, otto, ctx(), M(), t[0].id, jeu, 200); // le receleur est trouvé
let e7 = choixSociaux(flags, brandt, ctx(), M(), P); assert.ok(e7.some((c) => c.acte === 'accuser') && e7.some((c) => c.acte === 'compromis'), 'preuve en main : accuser, ou négocier un compromis');
const affG = mem(greta).affinity; const ra = joue(brandt, e7.find((c) => c.acte === 'accuser'), 10);
assert.match(ra.text, /receleur/); assert.ok(mem(greta).affinity > affG, 'la marchande retrouve son bien');
assert.ok(etatPolitique(flags).actes.some((a) => a.entite === 'faction:brigands' && a.delta < 0), 'les brigands savent qui les a dénoncés');
t = choixTiers(flags, otto, ctx(), M(), 200); assert.ok(!t.some((x) => /Racheter/.test(x.label)), 'plus de rachat : le butin est saisi');
assert.ok(acteMission(flags, greta, ctx(11), M(11), g7.mission, 'compte', jeu).fini);
// Ou le compromis : la garde tolère le rachat, la rivalité tombe
neuf(); parle(brandt); const s7b = solliciter(flags, brandt, ctx(), M(), { jeu }); acteMission(flags, brandt, ctx(), M(), s7b.mission, 'accepter', jeu);
parle(greta); const g7b = solliciter(flags, greta, ctx(), M(), { jeu }); acteMission(flags, greta, ctx(), M(), g7b.mission, 'accepter', jeu);
parle(otto); acteDeTiers(flags, otto, ctx(), M(), choixTiers(flags, otto, ctx(), M(), 200)[0].id, jeu, 200);
joue(brandt, choixSociaux(flags, brandt, ctx(), M(), P).find((c) => c.acte === 'compromis'), 10);
assert.deepEqual(etatMissions(flags).offres[g7b.mission].rivales, []); const affB = mem(brandt).affinity;
acteDeTiers(flags, otto, ctx(), M(), choixTiers(flags, otto, ctx(), M(), 200).find((x) => /Racheter/.test(x.label)).id, jeu, 200);
assert.ok(mem(brandt).affinity >= affB, 'compromis passé : la garde ne s’offusque plus du rachat');

// 8. Le mensonge « c'est fait » : payé, puis démenti par le monde tant que la bande court ; dette et rancune
neuf(); parle(brandt); const s8 = solliciter(flags, brandt, ctx(), M(), { jeu }); acteMission(flags, brandt, ctx(), M(), s8.mission, 'accepter', jeu);
const o8 = etatMissions(flags).offres[s8.mission], du = o8.prix - o8.avance; or = 0;
const fm = joue(brandt, choixSociaux(flags, brandt, ctx(), M(), P, { mission: etatMissions(flags).offres['mission:traque_bande:C7'].id }).find((c) => c.cible === 'faux_compte'), 4);
assert.equal(fm.issue, 'nette'); assert.equal(or, du); assert.equal(o8.statut, 'accomplie');
let j = 11; while (!etatSocial(flags).mensonges[0].decouvert && j < 40) suites(flags, M(j), ctx(j), brandt, jeu), j++;
assert.ok(j < 40, 'la vérité finit par revenir'); assert.equal(etatSocial(flags).dettes[brandt.id], du);
assert.ok(etatPolitique(flags).actes.some((a) => /menti/.test(a.raison)));
const cm = C(brandt, j); cm.bourse = 200; const men = initiativeDe(flags, brandt, cm); assert.equal(men?.type, 'menace'); assert.match(men.text, /Menteurs/);
// Si la bande tombe avant d'être démentie, le mensonge reste couvert
neuf(); parle(brandt); const s9 = solliciter(flags, brandt, ctx(), M(), { jeu }); acteMission(flags, brandt, ctx(), M(), s9.mission, 'accepter', jeu);
joue(brandt, choixSociaux(flags, brandt, ctx(), M(), P, { mission: etatMissions(flags).offres['mission:traque_bande:C7'].id }).find((c) => c.cible === 'faux_compte'), 4); S.spots[0].pop = 0; S.spots[0].status = 'detruit';
for (let k = 11; k < 40; k++) suites(flags, M(k), ctx(k), brandt, jeu);
assert.ok(!etatSocial(flags).mensonges[0].decouvert, 'rien ne dément ce qui est devenu vrai');

// 9. Sauvegarde : tout l'état social tient en JSON
assert.deepEqual(JSON.parse(JSON.stringify(flags.social)), flags.social);
console.log('Social : orateurs, marchandage, parole tenue et trahie, intimidation, fait obtenu, pot refusé, patrouille demandée, accusation, compromis, mensonge démenti OK.');

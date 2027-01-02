// Lot 4 : interactions sociales et résolutions sans combat, scénarios complets à Leicheberg (Stirland).
// La compagnie est celle du jeu (HEROES) : caractéristiques, carrières, équipement. Le dé est fixé pour chaque scène.
import assert from 'node:assert/strict';
import { HEROES, ITEMS } from '../src/data.js';
import { solliciter, acteMission, mondeMissions, acteDeTiers, choixTiers } from '../src/dialogue-missions.js';
import { etatMissions, avancer } from '../src/missions.js';
import { enjeux, choixSociaux, jouer, suites, detailMods, REPRISE } from '../src/dialogue-influence.js';
import { chance, orateurs, choixCompte, issue, etatSocial, rangDe, noterPromesse, estimation } from '../src/social.js';
import { progressionDe } from '../src/carrieres/jeu.js';
import { acheterStat, recompenser, valeur } from '../src/carrieres/moteur.js';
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
assert.ok(ch.length >= 2 && ch.length <= 4); assert.ok(ch.every((c) => / — .+ \((très difficile|difficile|possible|favorable|très favorable)\)$/.test(c.label)), 'par défaut : orateur et estimation qualitative');
assert.ok(choixSociaux(flags, brandt, ctx(), M(), P, { mission: o.id, detail: true }).every((c) => / \(\d+ %\)$/.test(c.label) && c.mods.length >= 2), 'mode détaillé : pourcentage et modificateurs');
assert.match(detailMods(ch[0].mods), /[+−]\d/);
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
assert.equal(etatSocial(flags).promesses[0].etat, 'rompu'); assert.ok(mem(brandt, ech + 1).affinity < aff0);
assert.equal(suites(flags, M(ech + 2), ctx(ech + 2), brandt, jeu).length, 0, 'une seule fois');
assert.ok(etatSocial(flags).parjures >= 1 && chance(P[2], 'engager', C(brandt, ech + 2)) < chance(P[2], 'engager', C(brandt)), 'un parjure pèse sur les promesses suivantes');

// 3. Promesse tenue : la compagnie détruit la bande à temps
neuf(); parle(brandt); const s3 = solliciter(flags, brandt, ctx(), M(), { jeu }); const o3 = etatMissions(flags).offres[s3.mission];
joue(brandt, choixSociaux(flags, brandt, ctx(), M(), P, { mission: o3.id }).find((c) => c.acte === 'engager'), 5);
acteMission(flags, brandt, ctx(), M(), o3.id, 'accepter', jeu); S.spots[0].pop = 0; S.spots[0].status = 'detruit'; flags.coupsContre = { C7: 5 };
avancer(etatMissions(flags), M(11)); acteMission(flags, brandt, ctx(11), M(11), o3.id, 'compte', jeu);
assert.equal(etatMissions(flags).offres[o3.id].statut, 'accomplie');
assert.ok(suites(flags, M(11), ctx(11), brandt, jeu).some((e) => e.type === 'reputation' && e.delta > 0)); assert.equal(etatSocial(flags).promesses[0].etat, 'respecte');

// 4. Intimidation ratée : la marchande refuse tout, le bourg le sait, elle s'en souvient
neuf(); parle(greta); const sg = solliciter(flags, greta, ctx(), M(), { jeu }); const og = etatMissions(flags).offres[sg.mission];
const ri = joue(greta, choixSociaux(flags, greta, ctx(), M(), P, { mission: og.id }).find((c) => c.acte === 'intimider'), 99);
assert.equal(ri.issue, 'echec'); assert.equal(og.statut, 'refusee'); assert.ok(etatPolitique(flags).actes.some((a) => a.delta < 0 && /menacé/.test(a.raison)));
assert.equal(etatSocial(flags).menaces[greta.id], 10, 'la menace est retenue');

// 5. Un fait refusé : on l'obtient en rassurant, ou on se fait éconduire en tentant d'acheter un garde honnête
neuf(); parle(otto); const mo = mem(otto); mo.knowledge.push({ ...pillage, learned: 10, detail: 'Les pillards sont repartis vers le bois de Reiksweg, avec deux charrettes.' }); mo.dernier = { topic: 'securite', fact: pillage.id, action: 'refus', day: 10 };
ch = choixSociaux(flags, otto, ctx(), M(), P); assert.ok(ch.length <= 4 && ch.some((c) => c.acte === 'rassurer'));
const rr = joue(otto, ch.find((c) => c.acte === 'rassurer'), 8); assert.match(rr.text, /Reiksweg/, 'le fait est bien celui qu’il connaît');
assert.equal(choixSociaux(flags, otto, ctx(), M(), P).filter((c) => c.cible === 'fait').length, 0, 'une fois obtenu, on n’insiste plus');
assert.ok(rr.fact?.source === pillage.source && ['franc', 'rumeur'].includes(rr.action), 'le fait obtenu passe par le contrat : provenance et certitude');
{ const mo2 = mem(brandt); mo2.knowledge.push({ ...pillage, id: 'secret:repaire', secret: .9, news: true, learned: 10, short: 'Ils ont un repaire dans le bois.', detail: 'Leur repaire est la vieille scierie du bois de Reiksweg.' }); mo2.dernier = { topic: 'securite', fact: 'secret:repaire', action: 'refus', day: 10 };
  const rs = joue(brandt, choixSociaux(flags, brandt, ctx(), M(), P).find((c) => c.acte === 'rassurer'), Math.max(1, choixSociaux(flags, brandt, ctx(), M(), P).find((c) => c.acte === 'rassurer').chance - 5));
  assert.equal(rs.issue, 'reussite'); assert.doesNotMatch(rs.text, /scierie/, 'un secret ne sort en entier que sur une réussite nette'); assert.match(rs.text, /repaire dans le bois/);
  assert.ok(flags.dialogues.heard.some((h) => h.id === 'secret:repaire' && h.from === brandt.name && h.action === 'prudent'), 'la nouvelle entre au journal avec sa certitude'); }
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

// 10. Caractéristiques acquises seulement ; savoir-faire de toutes les carrières suivies
{ neuf(); parle(greta); const a = structuredClone(HEROES[0]), b = structuredClone(HEROES[0]); const pa = progressionDe(a), pb = progressionDe(b);
  const avant = chance(a, 'persuader', C(greta)); assert.equal(avant, chance(b, 'persuader', C(greta)));
  pb.knowHowIds.push('NEGOCIATION_BASE'); assert.equal(chance(b, 'marchander', C(greta)), chance(a, 'marchander', C(greta)) + 10, 'savoir-faire d’une carrière passée');
  const e = structuredClone(HEROES[2]); const pe = progressionDe(e); assert.ok(pe.currentCareerId === 'L-NOV' && (pe.advancementByStat.SOC || 0) === 0);
  assert.equal(chance(e, 'persuader', C(greta)), chance(a, 'persuader', C(greta)), 'le plan de la novice (SOC +10) ne compte pas tant qu’il n’est pas acheté');
  recompenser(pe, null, 2000, 0); assert.ok(acheterStat(pe, 'SOC', 't1').ok); assert.ok(valeur(pe, 'SOC') > 30 && chance(e, 'persuader', C(greta)) > chance(a, 'persuader', C(greta)), 'acheté, il compte'); }

// 11. Pas de répétition abusive : une tentative par enjeu, ni le changement d'orateur ni le lendemain ne la renouvellent
{ neuf(); parle(brandt); const s11 = solliciter(flags, brandt, ctx(), M(), { jeu }); const o11 = etatMissions(flags).offres[s11.mission];
  const per = choixSociaux(flags, brandt, ctx(), M(), P, { mission: o11.id }).find((c) => c.acte === 'persuader'); joue(brandt, per, 99);
  assert.ok(!choixSociaux(flags, brandt, ctx(11), M(11), P, { mission: o11.id, orateur: 3 }).some((c) => ['persuader', 'marchander', 'intimider'].includes(c.acte)), 'le prix ne se retente pas');
  assert.equal(joue(brandt, { ...per, orateur: 3 }, 1, 11).bloque, true, 'même en forçant un autre orateur');
  parle(otto); const mo = mem(otto); mo.knowledge.push({ ...pillage, learned: 10 }); mo.dernier = { topic: 'securite', fact: pillage.id, action: 'refus', day: 10 };
  const ras = choixSociaux(flags, otto, ctx(), M(), P).find((c) => c.acte === 'rassurer'); joue(otto, ras, 99);
  assert.ok(!choixSociaux(flags, otto, ctx(), M(), P).some((c) => c.cible === 'fait' && c.acte !== 'mentir'), 'un échec sur ce fait ferme les autres pressions');
  const j2 = 10 + REPRISE; mem(otto, j2).dernier = { topic: 'securite', fact: pillage.id, action: 'refus', day: j2 }; mem(otto, j2).knowledge.find((k) => k.id === pillage.id) || mem(otto, j2).knowledge.push({ ...pillage, learned: j2, day: j2 });
  const again = choixSociaux(flags, otto, ctx(j2, [{ ...pillage, day: j2 }]), M(j2), P, { detail: true }).find((c) => c.acte === 'rassurer');
  assert.ok(again && again.mods.some((x) => x.lib === 'déjà tenté'), 'retentable après ' + REPRISE + ' jours, plus difficilement'); }

// 12. Les affaires non réglées survivent aux bornes : promesses en cours, dettes, même si la mémoire du PNJ est effacée
{ neuf(); const S = etatSocial(flags); noterPromesse(S, { id: 'p:vieille', npc: brandt.id, nom: 'Konrad', lieu: 'leicheberg', mission: 'x', echeance: 99, jour: 1 });
  for (let k = 0; k < 60; k++) { noterPromesse(S, { id: 'p:' + k, npc: otto.id, nom: 'Otto', lieu: 'leicheberg', mission: 'y', echeance: 2, jour: 1 }); S.promesses.at(-1).etat = 'respecte'; }
  noterPromesse(S, { id: 'p:fin', npc: otto.id, nom: 'Otto', lieu: 'leicheberg', mission: 'y', echeance: 2, jour: 1 });
  assert.ok(S.promesses.some((p) => p.id === 'p:vieille'), 'la promesse en cours la plus ancienne reste'); assert.ok(S.promesses.filter((p) => !['accepte', 'en_cours', 'renegocie'].includes(p.etat)).length <= 40);
  S.dettes[brandt.id] = 25; delete flags.dialogues.npcs[brandt.id]; parle(brandt); or = 0;
  const rb = choixSociaux(flags, brandt, ctx(), M(), P).find((c) => c.acte === 'rembourser'); assert.ok(rb, 'la dette survit à l’oubli du PNJ');
  joue(brandt, rb, 50, 10); assert.equal(or, -25); assert.equal(S.dettes[brandt.id], 0); assert.ok(!choixSociaux(flags, brandt, ctx(), M(), P).some((c) => c.acte === 'rembourser')); }
assert.deepEqual(['très difficile', 'difficile', 'possible', 'favorable', 'très favorable'], [10, 30, 50, 70, 90].map(estimation));

// 9. Sauvegarde : tout l'état social tient en JSON
assert.deepEqual(JSON.parse(JSON.stringify(flags.social)), flags.social);
console.log('Social : orateurs, acquis seul et savoir-faire passés, estimation et détail, marchandage, parole tenue et trahie, intimidation, fait obtenu par le contrat (secret, certitude), une tentative par enjeu, pot refusé, patrouille demandée, accusation, compromis, mensonge démenti, dettes et promesses conservées OK.');

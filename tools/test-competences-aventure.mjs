// Compétences et aventure V1 : ce qu'un lieu révèle selon la compagnie, découvertes partielles et fausses, carnet, carte,
// contrat de faits, signalement et quête, bivouac, marche et discrétion, confidence ou ignorance d'un PNJ.
import assert from 'node:assert/strict';
import { HEROES } from '../src/data.js';
import { progressionDe } from '../src/carrieres/jeu.js';
import { lectureLieu, lectureTraces, rayonDecouverte, RAYON_DECOUVERTE, facteurDetection, allegementMarche, profilBivouac, enqueteur, direction, reperer, effectif } from '../src/competences-terrain.js';
import { noterDecouverte, decouvertes, signaler, faitsSignales, reperesCarte } from '../src/decouvertes.js';
import { collectDialogueFacts } from '../src/dialogue-registre.js';
import { deckDe, nuit, creerBivouac } from '../src/bivouac.js';
import { choixSociaux, jouer, retenue } from '../src/dialogue-influence.js';
import { solliciter, acteMission, mondeMissions } from '../src/dialogue-missions.js';
import { etatMissions } from '../src/missions.js';
import { stateOf, begin, getMemory, relance } from '../src/dialogues.js';

const perso = (i, { talents = [], savoirs = [], adv = {} } = {}) => { const ch = structuredClone(HEROES[i]), p = progressionDe(ch); p.learnedTalentIds.push(...talents); p.knowHowIds.push(...savoirs); Object.assign(p.advancementByStat, adv); return ch; };
const site = { id: 'lr-tour-1', type: 'tour', name: 'Tour du Guet · Leicheberg', gx: 100000, gz: -200000 };
const camp = { id: 'C7', kind: 'camp', faction: 'brigands', pop: 12, gx: 101200, gz: -200000 }, cerfs = { id: 'F3', kind: 'faune', pop: 6, gx: 100000, gz: -199300 };
const X = (jour, plus = {}) => ({ site, info: { nom: 'Tour abandonnée', cat: 'ruines' }, patine: { ancien: .9 }, souterrain: { nom: 'Crypte · Tour du Guet', niveaux: 2 }, nain: null, habitants: ['squelettes', 'goules'], groupes: [camp, cerfs].map((g) => ({ ...g, d: Math.hypot(g.gx - site.gx, g.gz - site.gz) })), jour, ...plus });
const de = (v) => () => v; // dé imposé

// 1. Le même lieu ne dit pas la même chose à deux compagnies
const lettres = [perso(3, { talents: ['L-ERU-02', 'L-ERU-08'], savoirs: ['LECTURE_BASE'] })], forestiers = [perso(0, { talents: ['F-PIS-04', 'F-PIS-01'], savoirs: ['PISTAGE_BASE'] })];
const A = lectureLieu(lettres, X(10, { de: de(5) })), B = lectureLieu(forestiers, X(10, { de: de(5) }));
assert.ok(A.some((r) => r.id === 'age') && !A.some((r) => r.id === 'traces'), 'le lettré lit l’âge, pas les traces');
assert.ok(B.some((r) => r.id === 'traces') && /au sud.*bêtes/.test(B.find((r) => r.id === 'traces').texte), 'le pisteur lit les traces les plus proches, avec leur direction réelle');
assert.match(A.find((r) => r.id === 'age').texte, /très ancien/); assert.ok(A.find((r) => r.id === 'habitants')?.texte.includes('squelettes'), 'l’érudit reconnaît les habitants du souterrain (après l’avoir trouvé)');
assert.ok(!B.some((r) => r.id === 'habitants'), 'sans érudition, on ne sait pas qui hante le lieu');
assert.equal(direction(1, 0), 'à l’est'); assert.equal(direction(0, -1), 'au nord');
const Hz = B.find((r) => r.id === 'horizon'); assert.ok(Hz && /fumées à l’est/.test(Hz.texte), 'de la tour, on voit les fumées du camp');

// 2. Demi-succès : lecture incomplète ou fausse, notée incertaine ; l'erreur ne se voit pas, mais le carnet la garde
const ct = B.find((r) => r.id === 'traces').chance, P = lectureLieu(forestiers, X(10, { de: (id) => (id === 'traces' ? ct + 5 : 5) })), t = P.find((r) => r.id === 'traces');
assert.equal(t.issue, 'partielle'); assert.equal(t.decouverte.certitude, 'incertain');
const lu = t.decouverte; assert.equal(lu.exact, false, 'des traces mal lues'); assert.match(t.texte, /semble-t-il/);
// 3. Un échec ne bloque pas : pas de nouvel essai le jour même, mais le lendemain, ou par un autre compagnon
const E = lectureLieu(forestiers, X(10, { de: de(99) })), deja = Object.fromEntries(E.map((r) => [r.id, { issue: r.issue, jour: 10 }]));
assert.ok(E.every((r) => r.issue === 'echec' && !r.texte));
assert.equal(lectureLieu(forestiers, X(10, { de: de(5) }), deja).length, 0, 'pas deux fois le même jour');
assert.ok(lectureLieu(forestiers, X(11, { de: de(5) }), deja).some((r) => r.id === 'traces'), 'le lendemain, on retente');
assert.ok(lectureLieu(lettres, X(10, { de: de(5) }), {}).some((r) => r.id === 'age'));
{ // les traces réussies se relisent un autre jour (les groupes bougent), l'âge réussi ne se relit pas ; l'effectif suit le groupe réel
  const ok = Object.fromEntries(B.map((r) => [r.id, { issue: r.issue, jour: 10 }])), T = lectureLieu(forestiers, X(12, { de: de(5) }), ok);
  assert.ok(T.some((r) => r.id === 'traces' && !r.premiere) && !T.some((r) => r.id === 'age'), 'traces relues, sans nouvelle expérience');
  assert.equal(effectif(2), 'quelques-uns'); assert.equal(effectif(10), 'une dizaine'); assert.equal(effectif(40), 'plusieurs dizaines'); assert.equal(effectif(0), ''); }

// 4. Passage secondaire : seulement pour qui sait s'infiltrer ou grimper, et après avoir trouvé le dessous
const R = lectureLieu([perso(0, { talents: ['R-FUR-05'] })], X(10, { de: de(5) }));
assert.ok(R.find((r) => r.id === 'passage')?.passage, 'un second accès repéré');
assert.ok(!lectureLieu(lettres, X(10, { de: de(5) })).some((r) => r.id === 'passage'));

// 5. Carnet : une meilleure lecture corrige une erreur ; carte ; contrat de faits après signalement seulement
let flags = {}; stateOf(flags);
noterDecouverte(flags, { ...lu, jour: 10, par: 'Markus' }); const bon = B.find((r) => r.id === 'traces').decouverte;
const camp1 = noterDecouverte(flags, { ...B.find((r) => r.id === 'horizon').decouverte, jour: 10, par: 'Markus' });
assert.equal(decouvertes(flags, 'camp').length, 2, 'les cerfs pris pour des hommes, et le vrai camp'); noterDecouverte(flags, { ...bon, jour: 11, par: 'Markus' });
assert.equal(decouvertes(flags, 'camp').length, 1); assert.equal(decouvertes(flags).find((d) => d.cle === 'faune:F3').corrige, 11, 'la bonne lecture corrige l’erreur');
assert.ok(reperesCarte(flags).length >= 2 && reperesCarte(flags).every((r) => !('exact' in r)), 'la carte ne dit pas ce qui est faux');
const ctxF = (day) => ({ day, placeId: 'leicheberg', here: { id: 'leicheberg' }, decouvertes: flags.decouvertes });
assert.equal(faitsSignales(ctxF(12)).length, 0, 'rien n’est connu des habitants avant qu’on le leur dise');
assert.ok(signaler(flags, camp1.cle, 'leicheberg', 12)); assert.ok(!signaler(flags, camp1.cle, 'leicheberg', 12), 'une fois par lieu');
const F = collectDialogueFacts(ctxF(12), 'securite').filter((f) => f.source === 'la compagnie (conversation)' && f.topic === 'securite');
assert.equal(F.length, 1); assert.equal(F[0].hops, 1); assert.equal(F[0].ref.spot, 'C7'); assert.ok(F[0].news, 'un camp signalé voyage comme une nouvelle');

// 6. Signaler un repaire à la garde : la traque en profite (en appeler à l'autorité devient plus facile) ; une quête naît
const brandt = { id: 'leicheberg:brandt', name: 'Konrad Brandt', title: 'Capitaine de la garde', role: 'villager', hardiesse: .7 };
const ctx = (day, facts = []) => ({ day, hour: 11, placeId: 'leicheberg', placeName: 'Leicheberg', facts, roster: [brandt] });
const S = { spots: [{ id: 'C7', kind: 'camp', faction: 'brigands', pop: 12, status: 'actif', sector: 3 }] };
const M = (j) => mondeMissions({ jour: j, sim: S, econ: { settlements: [] }, flags, x: 100, z: -200 });
flags = {}; stateOf(flags); noterDecouverte(flags, { ...bon, cle: 'groupe:C7', type: 'camp', topic: 'securite', court: 'un camp de brigands', texte: 'des brigands à l’est.', ref: { type: 'bande', spot: 'C7', faction: 'brigands' }, exact: true, certitude: 'sûr', gx: 101200, gz: -200000, jour: 10 });
begin(flags.dialogues, brandt, ctx(10)); const party = HEROES.map((h) => structuredClone(h));
const sig = choixSociaux(flags, brandt, ctx(10), M(10), party).find((c) => c.acte === 'signaler'); assert.ok(sig && /camp de brigands/.test(sig.label));
assert.match(jouer(flags, brandt, ctx(10), M(10), sig, { party }).text, /sur nos gardes/);
const fait = collectDialogueFacts({ ...ctx(11), here: { id: 'leicheberg' }, decouvertes: flags.decouvertes }, 'securite').filter((f) => f.ref?.type === 'bande');
const s1 = solliciter(flags, brandt, ctx(11, fait), M(11), {}); assert.ok(s1?.mission, 'la garde propose de traquer le camp signalé'); assert.match(s1.text, /Un camp de brigands, si près/);
acteMission(flags, brandt, ctx(11, fait), M(11), s1.mission, 'accepter', {});
noterDecouverte(flags, { cle: 'groupe:C7:b', type: 'camp', topic: 'securite', court: 'le repaire', texte: 'le repaire.', ref: { type: 'bande', spot: 'C7', faction: 'brigands' }, exact: true, certitude: 'sûr', gx: 101200, gz: -200000, jour: 11 });
const bertram = { id: 'leicheberg:bertram', name: 'Bertram Hesse', title: 'Bourgmestre', fonction: 'bourgmestre', role: 'villager', hardiesse: .5 };
begin(flags.dialogues, bertram, ctx(12)); const avant = choixSociaux(flags, bertram, ctx(12), M(12), party, { detail: true }).find((c) => c.acte === 'autorite');
jouer(flags, bertram, ctx(12), M(12), choixSociaux(flags, bertram, ctx(12), M(12), party).find((c) => c.acte === 'signaler'), { party });
assert.ok(etatMissions(flags).offres[s1.mission].repaire, 'le repaire est connu de la traque');
const apres = choixSociaux(flags, bertram, ctx(12), M(12), party, { detail: true }).find((c) => c.acte === 'autorite');
assert.ok(apres.chance > avant.chance && apres.mods.some((m) => m.lib === 'repaire localisé'));

// 7. Bivouac : un savoir-faire acquis ouvre une carte de classe ; cueillette, guet et abri
const B0 = creerBivouac(), cieS = [{ name: 'Markus', cls: 'soldat' }], cieP = [{ name: 'Markus', cls: 'soldat', ...profilBivouac(perso(0, { savoirs: ['PISTAGE_BASE', 'RECOLTE_BASE'], talents: ['F-PIS-06', 'F-SUR-07'] })) }];
assert.ok(!deckDe(B0, cieS).includes('pistes') && deckDe(B0, cieP).includes('pistes'), 'le pistage acquis ouvre « Pistes relevées » à un soldat');
const nuitDe = (cie) => nuit(creerBivouac(), null, { compagnie: cie, terrain: { bois: true }, menace: .8, rations: 2, graine: 'n1' });
assert.ok(nuitDe(cieP).risque < nuitDe(cieS).risque || cieP[0].danger && true); const n1 = nuitDe(cieP), n0 = nuitDe(cieS); assert.ok(n1.soin >= n0.soin, 'abri amélioré'); assert.ok(n1.site.note >= n0.site.note);
// 8. Marche et discrétion : effets continus, sans test
const marcheur = perso(0, { talents: ['F-MOB-01', 'F-MOB-08', 'F-SUR-06'] }), discret = perso(1, { talents: ['R-FUR-03', 'F-MOB-06'] });
assert.equal(allegementMarche(marcheur), .25); assert.equal(allegementMarche(marcheur, { pluie: true }), .45);
assert.equal(facteurDetection([discret]), .65); assert.equal(facteurDetection([discret, perso(2)]), 1, 'la compagnie se repère à son membre le plus bruyant');
assert.equal(rayonDecouverte([perso(0, { talents: ['F-PIS-03'] })]), Math.round(RAYON_DECOUVERTE * 1.15));
assert.equal(reperer([perso(0)], site, 500, 10), null, 'hors de portée, on ne repère rien');
const traces = lectureTraces(forestiers, { id: 4, gx: 100000, gz: -200000 }, [camp, cerfs], 10); assert.ok(traces.length <= 1);

// 9. Confidence ou ignorance : un compagnon attentif sent la différence
flags = {}; stateOf(flags); const otto = { id: 'leicheberg:otto', name: 'Otto Brenner', title: 'Aubergiste', role: 'villager' };
begin(flags.dialogues, otto, ctx(10)); const mo = getMemory(flags.dialogues, otto, ctx(10)).m; mo.knowledge.push({ id: 'f1', topic: 'securite', day: 10, learned: 10, quality: .9, ttl: 5, detail: 'x', short: 'x' });
const vif = [perso(0, { talents: ['F-PIS-01', 'F-PIS-05'] })];
mo.dernier = { topic: 'securite', fact: 'f1', action: 'refus', day: 10 }; assert.match(retenue(flags, otto, ctx(10), vif).texte, /en sait plus/);
mo.dernier = { topic: 'magie', fact: null, action: 'ignorance', day: 10 }; assert.match(retenue(flags, otto, ctx(10), vif).texte, /rien/);
assert.equal(retenue(flags, otto, ctx(10), [perso(3)]), null, 'sans œil exercé, rien n’est deviné');
assert.equal(enqueteur([perso(0, { savoirs: ['ENQUETE_BASE'] })]), 'Markus'); assert.equal(enqueteur([perso(2)]), null);
console.log('Compétences et aventure : lectures selon la compagnie, demi-succès et erreurs, échec non bloquant, second accès, carnet et carte, faits signalés, quête née d’un camp repéré, repaire et autorité, bivouac, marche, discrétion, confidence ou ignorance OK.');

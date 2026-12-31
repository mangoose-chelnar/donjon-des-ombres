// Missions et politique : situations complètes dans le Stirland, autour de Leicheberg.
// Le dialogue ne fait que relayer le gestionnaire : pas de mission sans raison connue ni moyens, pas de doublon,
// une récompense payée une seule fois, des issues lues dans le monde, une politique filtrée par l'horizon.
import assert from 'node:assert/strict';
import { solliciter, choixMission, acteMission, mondeMissions, appliquer } from '../src/dialogue-missions.js';
import { etatMissions, registerMissionModel, avancer, modelesMission } from '../src/missions.js';
import { etatPolitique, inscrire, reputationConnue, relationsConnues, registerSourcePolitique, entite, loyaute, entitesDe, NIVEAUX } from '../src/politique.js';
import { contextePolitique } from '../src/politique-sources.js';
import { collectDialogueFacts } from '../src/dialogue-registre.js';
import { getMemory, stateOf, begin } from '../src/dialogues.js';

const brandt = { id: 'leicheberg:brandt', name: 'Konrad Brandt', title: 'Capitaine de la garde', role: 'villager' };
const greta = { id: 'leicheberg:greta', name: 'Greta Hollmann', title: 'Marchande', role: 'merchant' };
const elsa = { id: 'leicheberg:elsa', name: 'Elsa Kramer', title: 'Fermière', role: 'villager', aisance: 0 };
const hans = { id: 'leicheberg:hans', name: 'Hans Vogt', title: 'Habitant', role: 'villager' };
const pillage = { id: 'securite:leicheberg:defense:pillee:9', topic: 'securite', day: 10, detail: 'Le bourg a subi un pillage récent.', short: 'Le bourg a subi un pillage récent.', quality: .94, ttl: 2, hops: 0, temoin: true, source: 'observation locale', ref: { type: 'defense', etat: 'pillee', localite: 'leicheberg', secteur: 3, faction: 'brigands', spot: 'C7', jour: 9 } };
const disette = { id: 'commerce:leicheberg:marché:10', topic: 'commerce', day: 10, detail: 'Le pain se négocie autour de 9.5 couronnes le lot. Les vivres manquent aux foyers.', short: 'Les vivres deviennent difficiles à trouver.', quality: .94, ttl: 3, hops: 0, source: 'observation locale', ref: { type: 'marche', localite: 'leicheberg', penurie: true, prix: 9.5 } };
const ctx = (day = 10, facts = [pillage, disette]) => ({ day, hour: 11, placeId: 'leicheberg', placeName: 'Leicheberg', facts, roster: [brandt, greta, elsa, hans] });
const econ = () => ({ day: 10, settlements: [
  { id: 'leicheberg', nom: 'Leicheberg', x: 100000, z: 100000, shortageDays: 3, foodCoverage: .6, stock: { grain: 10 }, prix: { pain: 9.5 } },
  { id: 'hirschfeld', nom: 'Hirschfeld', x: 108000, z: 104000, shortageDays: 0, foodCoverage: 1.4, stock: { grain: 300 }, prix: { pain: 6 } },
  { id: 'wurtbad', nom: 'Wurtbad', x: 160000, z: 100000, shortageDays: 0, foodCoverage: 1.6, stock: { grain: 900 }, prix: { pain: 5 } }] });
const sim = () => ({ spots: [{ id: 'C7', kind: 'camp', faction: 'brigands', pop: 14, status: 'actif', sector: 3 }] });
let or = 0; const jeu = (E) => ({ or: (n) => { or += n; }, econ: E, lieuXZ: (id) => { const t = E.settlements.find((q) => q.id === id); return t && { x: t.x / 1000, z: t.z / 1000 }; } });

// 1. Leicheberg pillé : le capitaine propose de traquer la bande, une seule fois, avec ses moyens
let flags = {}, E = econ(), S = sim(), M = () => mondeMissions({ jour: flags._jour ?? 10, sim: S, econ: E, flags, x: 100, z: 100 });
stateOf(flags); begin(flags.dialogues, brandt, ctx());
let r = solliciter(flags, brandt, ctx(), M(), { jeu: jeu(E) });
assert.ok(r?.mission, 'le capitaine a une mission'); const id = r.mission, o = etatMissions(flags).offres[id];
assert.equal(o.modele, 'traque_bande'); assert.equal(o.objectif.spot, 'C7'); assert.ok(o.prix > 0 && o.prix <= o.moyens, 'il ne promet que ce qu’il peut payer');
assert.match(r.text, /pillés/); assert.match(r.text, new RegExp(o.prix + ' couronnes')); assert.ok(o.urgente);
assert.deepEqual(choixMission(flags, id).map((c) => c.id), ['accepter', 'negocier', 'refuser']);
assert.equal(solliciter(flags, brandt, ctx(), M()).mission, id, 'redemander rappelle la même offre');
// Un autre commanditaire possible ne double pas la même bande ; la fermière sans le sou ne propose rien ; un habitant oriente
const s2 = solliciter(flags, greta, ctx(), M(), { jeu: jeu(E) }); assert.ok(!s2?.mission || etatMissions(flags).offres[s2.mission].modele !== 'traque_bande', 'pas deux traques de la même bande (une mission rivale, si : lot 3)');
assert.equal(solliciter(flags, elsa, ctx(), M())?.mission ?? null, null, 'pas de moyens : pas d’offre');
const ref = solliciter(flags, hans, ctx(), M(), { contacts: [{ id: brandt.id, name: brandt.name, kind: 'voisin', strength: .6 }] });
assert.equal(ref.mission, null); assert.match(ref.text, /Konrad Brandt/);
assert.equal(solliciter(flags, hans, ctx(), M()), null, 'sans connaître le capitaine, rien à dire : le dialogue garde sa réponse');

// 2. Négociation : chaque point une seule fois ; l'urgence interdit le délai ; l'avance demande de la confiance
const prix0 = o.prix;
const n1 = acteMission(flags, brandt, ctx(), M(), id, 'prix', jeu(E)); assert.ok(['accord', 'contre', 'refus'].includes(n1.issue)); assert.ok(o.prix >= prix0 && o.prix <= o.moyens);
assert.equal(acteMission(flags, brandt, ctx(), M(), id, 'prix', jeu(E)).issue, 'deja');
assert.equal(acteMission(flags, brandt, ctx(), M(), id, 'delai', jeu(E)).issue, 'refus'); assert.match(acteMission(flags, brandt, ctx(), M(), id, 'delai', jeu(E)).text, /vite/);
assert.equal(acteMission(flags, brandt, ctx(), M(), id, 'avance', jeu(E)).issue, 'refus', 'un inconnu n’a pas d’avance');
assert.ok(!choixMission(flags, id, 'nego').some((c) => ['prix', 'delai', 'avance'].includes(c.id)));
getMemory(flags.dialogues, brandt, ctx()).m.affinity = .6; // avec de la confiance, l'avance devient possible (autre mission plus bas)

// 3. Accepter ; rendre compte avant que la bande soit vaincue : rien ; bande détruite par la compagnie : payé une fois
acteMission(flags, brandt, ctx(), M(), id, 'accepter', jeu(E)); assert.equal(o.statut, 'acceptee'); assert.equal(or, 0);
assert.deepEqual(choixMission(flags, id).map((c) => c.id), ['compte', 'renoncer']);
assert.match(acteMission(flags, brandt, ctx(), M(), id, 'compte', jeu(E)).text, /pas encore fait/);
S.spots[0].pop = 0; S.spots[0].status = 'detruit'; flags.coupsContre = { C7: 9 };
const fin = acteMission(flags, brandt, ctx(11), M(), id, 'compte', jeu(E)); assert.ok(fin.fini); assert.equal(or, o.prix); assert.equal(o.statut, 'accomplie');
acteMission(flags, brandt, ctx(11), M(), id, 'compte', jeu(E)); assert.equal(or, o.prix, 'jamais payé deux fois');
assert.ok(etatPolitique(flags).actes.some((a) => a.entite === 'village:leicheberg' && a.delta > 0), 'la réputation à Leicheberg monte');
assert.ok(getMemory(flags.dialogues, brandt, ctx()).m.affinity > .6, 'le capitaine vous en sait gré');
assert.equal(solliciter(flags, brandt, ctx(12, [pillage]), M())?.mission ?? null, null, 'la bande détruite ne redonne pas de mission');

// 4. Concurrence : la bande disparaît sans la compagnie (patrouille) → prise par d'autres, dit une fois
flags = {}; E = econ(); S = sim(); or = 0; stateOf(flags); begin(flags.dialogues, brandt, ctx());
const id2 = solliciter(flags, brandt, ctx(), M(), { jeu: jeu(E) }).mission; acteMission(flags, brandt, ctx(), M(), id2, 'accepter', jeu(E));
S.spots[0].pop = 0; S.spots[0].status = 'detruit';
assert.match(solliciter(flags, brandt, ctx(12), M(), { jeu: jeu(E) }).text, /d’autres s’en sont chargés/); assert.equal(etatMissions(flags).offres[id2].statut, 'prise_par_autres'); assert.equal(or, 0);

// 5. Échéance dépassée : échec, réputation en baisse
flags = {}; E = econ(); S = sim(); stateOf(flags); begin(flags.dialogues, brandt, ctx());
const id3 = solliciter(flags, brandt, ctx(), M(), { jeu: jeu(E) }).mission; acteMission(flags, brandt, ctx(), M(), id3, 'accepter', jeu(E));
flags._jour = 30; assert.match(solliciter(flags, brandt, ctx(30, []), M(), { jeu: jeu(E) }).text, /délai est passé/);
assert.equal(etatMissions(flags).offres[id3].statut, 'echouee'); assert.ok(etatPolitique(flags).actes.some((a) => a.delta < 0));

// 6. Disette à Leicheberg, grain à Hirschfeld : la marchande envoie négocier ; la visite conclut ; le grain arrive
flags = {}; E = econ(); S = { spots: [] }; or = 0; stateOf(flags); begin(flags.dialogues, greta, ctx());
getMemory(flags.dialogues, greta, ctx()).m.affinity = .7;
const g = solliciter(flags, greta, ctx(), M(), { jeu: jeu(E) }); const og = etatMissions(flags).offres[g.mission];
assert.equal(og.modele, 'commande_vivres'); assert.equal(og.objectif.lieu, 'hirschfeld', 'le voisin le plus proche qui a du grain'); assert.match(g.text, /Hirschfeld/);
const av = acteMission(flags, greta, ctx(), M(), g.mission, 'avance', jeu(E));
if (av.issue === 'accord') assert.ok(og.avance > 0 && og.avance < og.prix);
acteMission(flags, greta, ctx(), M(), g.mission, 'accepter', jeu(E)); assert.equal(or, og.avance, 'l’avance versée à l’accord, une fois');
assert.match(acteMission(flags, greta, ctx(), M(), g.mission, 'compte', jeu(E)).text, /pas encore/);
flags.arrivees = { hirschfeld: 11 }; const avant = E.settlements[0].stock.grain;
assert.ok(acteMission(flags, greta, ctx(12), M(), g.mission, 'compte', jeu(E)).fini); assert.equal(or, og.prix);
assert.ok(E.settlements[0].stock.grain > avant, 'la livraison passe par l’économie'); assert.ok(E.settlements[1].stock.grain < 300);
// Sans objet : la disette cesse avant que la compagnie accepte
flags = {}; E = econ(); stateOf(flags); begin(flags.dialogues, greta, ctx());
const g2 = solliciter(flags, greta, ctx(), M(), { jeu: jeu(E) }).mission; E.settlements[0].shortageDays = 0; E.settlements[0].foodCoverage = 1;
assert.match(solliciter(flags, greta, ctx(11, []), M(), { jeu: jeu(E) }).text, /arrangées/); assert.equal(etatMissions(flags).offres[g2].statut, 'sans_objet');

// 7. Politique : niveaux, loyauté, relations selon l'horizon, secrets, réputation qui voyage à sa vitesse
assert.deepEqual(NIVEAUX, ['individu', 'famille', 'guilde', 'village', 'ville', 'faction', 'province', 'empire']);
assert.ok(entitesDe(brandt, { id: 'leicheberg' }).includes('village:leicheberg'));
assert.ok(loyaute(brandt, 'village:leicheberg', 'garde', { id: 'leicheberg' }) > loyaute(hans, 'village:leicheberg', 'habitant', { id: 'leicheberg' }), 'le devoir du garde');
const monde = { econ: econ(), x: 100, z: 100, factionsProches: ['brigands'] };
const paysanIci = relationsConnues(monde, elsa, { role: 'paysan', x: 100, z: 100, horizonKm: 8, ou: { id: 'leicheberg' } });
assert.ok(paysanIci.some((x) => x.objet === 'grain'), 'la querelle du grain se sait au village');
assert.ok(!relationsConnues(monde, elsa, { role: 'paysan', x: 140, z: 100, horizonKm: 8 }).some((x) => x.objet === 'grain'), 'à 40 km, un paysan n’en sait rien');
assert.ok(relationsConnues(monde, greta, { role: 'marchand', x: 140, z: 100, horizonKm: 60 }).some((x) => x.objet === 'grain'), 'une marchande qui voyage, si');
registerSourcePolitique({ id: 'essai_secret', read: () => [{ id: 'pacte', type: 'alliance', niveau: 'village', a: 'village:leicheberg', b: 'village:hirschfeld', x: 100, z: 100, secret: .8, detail: 'Les deux conseils se sont promis le grain du moulin.', membres: ['individu:leicheberg:brandt'] }] });
assert.ok(!relationsConnues(monde, hans, { role: 'habitant', x: 100, z: 100, horizonKm: 8 }).some((x) => x.type === 'alliance'), 'un secret n’est pas public');
assert.ok(relationsConnues(monde, brandt, { role: 'garde', x: 100, z: 100, horizonKm: 20, ou: { id: 'leicheberg' } }).some((x) => x.type === 'alliance'), 'mais un membre le sait');
const pol = etatPolitique({}); assert.ok(inscrire(pol, { id: 'a1', entite: entite('village', 'leicheberg'), delta: .2, jour: 10, x: 100, z: 100, raison: 'a détruit une bande de pillards' })); assert.ok(!inscrire(pol, { id: 'a1', entite: 'village:leicheberg', delta: .2, jour: 10 }), 'pas deux fois');
assert.equal(reputationConnue(pol, { x: 140, z: 100, jour: 11, horizonKm: 60 }, 'village:leicheberg').actes, 0, 'la nouvelle n’est pas encore arrivée à 40 km');
assert.equal(reputationConnue(pol, { x: 140, z: 100, jour: 12, horizonKm: 60 }, 'village:leicheberg').actes, 1);
// Dans le dialogue : sujet « politique » et réputation, par le contrat de faits (confidentialité comprise)
const cp = contextePolitique({ politique: pol }, monde, elsa, { role: 'paysan', jour: 12, horizonKm: 8, ou: { id: 'leicheberg' } });
const faits = collectDialogueFacts({ day: 12, placeId: 'leicheberg', politique: cp }, 'politique'); assert.ok(faits.some((f) => /grain/.test(f.detail)) && faits.every((f) => !/moulin/.test(f.detail)));
assert.ok(collectDialogueFacts({ day: 12, placeId: 'leicheberg', politique: cp }, 'reputation_locale').some((f) => /bande de pillards/.test(f.detail)));

// 8. Extensible, et sauvegardes anciennes
assert.throws(() => registerMissionModel({ id: 'traque_bande', approches: ['combat'], depuis: () => null }), /double/);
assert.throws(() => registerMissionModel({ id: 'essai', approches: ['magie_noire'], depuis: () => null }), /Approches/);
registerMissionModel({ id: 'essai_pack', nom: 'Essai', approches: ['diplomatie'], commanditaires: ['notable'], depuis: () => null }); assert.ok(modelesMission().includes('essai_pack'));
const vieux = { dialogues: { v: 1, npcs: {}, heard: [], serial: 0 } }; assert.deepEqual(avancer(etatMissions(vieux), M()), []); assert.ok(etatPolitique(vieux).actes);
assert.equal(appliquer(vieux, [{ type: 'or', montant: 5, id: 'x' }, { type: 'or', montant: 5, id: 'x' }], { or: () => {} }, ctx(), brandt), 1);
console.log('Missions : Leicheberg pillé, disette et grain de Hirschfeld, négociation, concurrence, échec, politique et réputation OK.');

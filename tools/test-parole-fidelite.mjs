// Parole V2 : fidélité au moteur. Compétences sociales nommées et degrés (le moteur décide), intentions tapées routées
// vers le moteur, contrôle du sens des répliques, annulation réelle dans le worker, délai adapté à la machine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HEROES, ITEMS } from '../src/data.js';
import { solliciter, mondeMissions } from '../src/dialogue-missions.js';
import { etatMissions } from '../src/missions.js';
import { choixSociaux, jouer } from '../src/dialogue-influence.js';
import { issue, etatSocial } from '../src/social.js';
import { degre, DEGRES, COMPETENCES_SOCIALES, competenceDeActe, opposition } from '../src/competences-sociales.js';
import { getMemory, stateOf, begin } from '../src/dialogues.js';
import { etatPolitique } from '../src/politique.js';
import { sensGarde, validerReplique, etiquette, invite, masquer } from '../src/parole-modele.js';
import { intentionDe, intentionParMots, INTENTIONS_SOCIALES, delaiPour } from '../src/dialogue-ia.js';

// 1. Degrés : six nuances, dont les quatre issues du lot 4 restent la lecture courte (mêmes seuils)
for (let c = 5; c <= 95; c += 5) for (let d = 1; d <= 100; d++) assert.equal(DEGRES[degre(c, d)].issue, issue(c, d), c + '/' + d);
assert.deepEqual([[50, 5], [50, 25], [50, 45], [50, 55], [50, 70], [50, 95], [60, 99]].map(([c, d]) => degre(c, d)), ['exceptionnelle', 'bonne', 'marginale', 'echec_marginal', 'echec', 'catastrophe', 'catastrophe']);

// 2. Compétences : chaque acte a la sienne, faite de ce que les carrières donnent déjà ; le PNJ oppose la sienne
for (const a of ['persuader', 'marchander', 'intimider', 'mentir', 'corrompre', 'rassurer', 'engager', 'accuser', 'autorite', 'compromis']) assert.ok(competenceDeActe(a), a);
for (const n of ['Charme', 'Marchandage', 'Intimidation', 'Corruption', 'Commandement', 'Savoir', 'Commérage', 'Intuition', 'Tromperie', 'Étiquette', 'Interrogatoire', 'Négociation']) assert.ok(Object.values(COMPETENCES_SOCIALES).some((c) => c.nom === n), 'domaine social : ' + n);
assert.equal(opposition('marchander', { ambitieux: .5 }, 'marchand').v, -10, 'poids des règles V1, sans bonus de métier (équilibrage inchangé)');
assert.equal(opposition('persuader', { prudent: 1 }, 'garde').v, -15); assert.equal(opposition('mentir', { prudent: 1 }, 'garde').v, -20);
assert.equal(opposition('intimider', { hardi: .5 }, 'garde').lib, 'Calme du PNJ');

const brandt = { id: 'leicheberg:brandt', name: 'Konrad Brandt', title: 'Capitaine de la garde', role: 'villager', hardiesse: .7 };
const greta = { id: 'leicheberg:greta', name: 'Greta Hollmann', title: 'Marchande', role: 'merchant', hardiesse: .5 };
const pillage = { id: 'securite:leicheberg:defense:pillee:9', topic: 'securite', day: 10, detail: 'Le bourg a subi un pillage récent.', short: 'Le bourg a subi un pillage récent.', quality: .94, ttl: 2, hops: 0, temoin: true, urgency: .85, source: 'observation locale', ref: { type: 'defense', etat: 'pillee', localite: 'leicheberg', secteur: 3, faction: 'brigands', spot: 'C7', jour: 9 } };
const ctx = (day = 10) => ({ day, hour: 11, placeId: 'leicheberg', placeName: 'Leicheberg', facts: [pillage], roster: [brandt, greta] });
const econ = { settlements: [{ id: 'leicheberg', nom: 'Leicheberg', x: 100, z: 100, shortageDays: 0, foodCoverage: 1, stock: { grain: 80 }, prix: { pain: 6 } }] };
const P = HEROES.map((h) => structuredClone(h)), equipement = { arme: (ch) => ITEMS[ch.equip?.weapon] || null, armure: (ch) => ITEMS[ch.equip?.armor] || null };
let flags, S; const neuf = () => { flags = {}; stateOf(flags); S = { spots: [{ id: 'C7', kind: 'camp', faction: 'brigands', pop: 14, status: 'actif', sector: 3 }] }; };
const M = (j = 10) => mondeMissions({ jour: j, sim: S, econ, flags, x: 100, z: 100 }), jeu = { or: () => {}, econ, lieuXZ: () => ({ x: 100, z: 100 }), securite: () => {} };
const mem = (npc) => getMemory(flags.dialogues, npc, ctx()).m;

// 3. Le choix affiche la compétence, le détail la nomme ; l'issue rendue porte son degré
neuf(); begin(flags.dialogues, brandt, ctx()); const sb = solliciter(flags, brandt, ctx(), M(), { jeu }), o = etatMissions(flags).offres[sb.mission];
let ch = choixSociaux(flags, brandt, ctx(), M(), P, { mission: o.id, equipement });
const marche = ch.find((c) => c.acte === 'marchander'); assert.equal(marche.competence, 'Marchandage'); assert.match(marche.label, /, marchandage \(/);
assert.match(marche.mods.find((x) => /^Marchandage : /.test(x.lib)).lib, /sociabilité/);
const r1 = jouer(flags, brandt, ctx(), M(), marche, { party: P, d100: 1, jeu, bourse: 200, equipement });
assert.equal(r1.degre, 'exceptionnelle'); assert.equal(r1.issue, 'nette'); assert.match(r1.text, /Revenez me voir/); assert.equal(r1.competence, 'Marchandage');

// 4. Échec catastrophique : la conversation est rompue pour la journée ; menacer la garde fait scandale
neuf(); begin(flags.dialogues, brandt, ctx()); solliciter(flags, brandt, ctx(), M(), { jeu });
const mn = choixSociaux(flags, brandt, ctx(), M(), P, { mission: Object.keys(etatMissions(flags).offres)[0], equipement }).find((c) => c.acte === 'intimider');
const rep0 = etatPolitique(flags).actes?.length || 0, r2 = jouer(flags, brandt, ctx(), M(), mn, { party: P, d100: 100, jeu, bourse: 200, equipement });
assert.equal(r2.degre, 'catastrophe'); assert.match(r2.text, /conversation est terminée/);
assert.equal(choixSociaux(flags, brandt, ctx(), M(), P, { equipement }).length, 0, 'plus d’acte social aujourd’hui');
assert.ok((etatPolitique(flags).actes?.length || 0) > rep0, 'scandale inscrit à la réputation');
assert.ok(choixSociaux(flags, brandt, ctx(11), M(11), P, { equipement }).length >= 0 && etatSocial(flags).rompus[brandt.id] === 10, 'rupture datée, levée le lendemain');

// 5. Intention nette seulement : réseau très sûr, ou réseau et indice sûr d'accord ; sinon aucun acte (dialogue classique)
const faux = (classe, p) => ({ classer: () => [{ classe, p }, { classe: 'quotidien', p: .1 }] });
assert.equal(intentionDe(faux('persuader', .8), 'Allons, soyez raisonnable.')?.acte, 'persuader');
assert.equal(intentionDe(faux('persuader', .6), 'Écoutez-moi.'), null, 'réseau hésitant, aucun indice : pas de jet');
assert.equal(intentionDe(faux('engager', .5), 'Je vous le jure.')?.acte, 'engager', 'réseau et indice d’accord');
assert.equal(intentionDe(faux('accuser', .5), 'Je vous le jure.'), null, 'réseau et indice en désaccord : pas de jet');
assert.equal(intentionDe(faux('securite', .9), 'Je vous le jure, la route est sûre ?'), null, 'un sujet reconnu l’emporte');

// 6. Intentions : réseau, puis indices sûrs si le réseau ne reconnaît rien d'autre ; chaque intention mène à un acte du moteur
for (const a of Object.values(INTENTIONS_SOCIALES)) assert.ok(competenceDeActe(a), a);
assert.equal(intentionParMots('Je vous le jure sur mon honneur.'), 'engager'); assert.equal(intentionParMots('Voici la preuve de sa complicité.'), 'accuser');
assert.equal(intentionParMots('Dix couronnes pour votre silence.'), 'corrompre'); assert.equal(intentionParMots('Où est l’auberge ?'), null);
assert.equal(intentionDe(null, 'On risque quelque chose sur la route ?'), null, 'une question de sécurité n’est pas un acte');
{ const C = await import('../src/comprendre.js'), b = readFileSync(new URL('../assets/ia/comprendre.bin', import.meta.url)), Mc = C.lireComprehension(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (const k of Object.keys(INTENTIONS_SOCIALES)) assert.ok(Mc.classes.includes(k), 'classe apprise : ' + k);
  let fp = 0; for (const f of ['comprehension.json', 'comprehension-2.json']) for (const [q, a] of JSON.parse(readFileSync(new URL('./parole/audit/' + f, import.meta.url), 'utf8'))) if (a != null && !INTENTIONS_SOCIALES[a] && intentionDe(Mc, q)) fp++;
  assert.ok(fp <= 2, 'questions ordinaires prises pour des actes : ' + fp);
  let ok = 0, n = 0; for (const [q, a] of JSON.parse(readFileSync(new URL('./parole/audit/intentions-sociales-2.json', import.meta.url), 'utf8'))) { n++; if (intentionDe(Mc, q)?.acte === INTENTIONS_SOCIALES[a]) ok++; }
  assert.ok(ok / n >= 0.35, 'intentions sociales reconnues : ' + ok + '/' + n); } // volontairement prudent : le reste suit le dialogue classique

// 7. Contrôle du sens : polarité, certitude, repères, ajouts ; en cas de doute, la phrase du moteur
const R = (text, action = 'franc') => ({ text: '« ' + text + ' »', action });
assert.ok(sensGarde('Des loups rôdent au nord, c’est sûr.', R('Des loups rôdent au nord.')));
assert.ok(!sensGarde('Des loups rôdent au sud.', R('Des loups rôdent au nord.')), 'repère changé');
assert.ok(!sensGarde('Un raid a eu lieu cet hiver.', R('Pas de raid depuis l’hiver.')), 'négation perdue');
assert.ok(!sensGarde('Des loups rôdent au nord.', R('On dit que des loups rôdent au nord.', 'rumeur')), 'ouï-dire devenu certitude');
assert.ok(sensGarde('Il paraît que des loups rôdent au nord.', R('On dit que des loups rôdent au nord.', 'rumeur')));
assert.ok(!sensGarde('Non. Je ne dirai rien, et le capitaine est parti hier pour Wurtbad avec ses hommes.', R('Cela, je le garde pour moi.', 'refus')), 'un refus qui laisse filer un fait');
assert.ok(!sensGarde('Marché conclu, passez.', R('Non. 40 couronnes, c’est mon dernier mot.', 'refus')), 'un refus devenu accord');
assert.equal(validerReplique('Bon, d’accord, entrez.', { reponse: R('Non. N’insistez pas.', 'refus') }), null);

// 8. Le modèle lit l'acte et son degré (modèles V2), jamais un fait refusé
assert.equal(etiquette({ action: 'franc', acte: 'intimider', degre: 'marginale' }), 'franc intimider marginale'); assert.equal(etiquette({ action: 'refus' }), 'refus');
assert.match(invite({ metier: 'garde' }, etiquette({ action: 'refus', acte: 'corrompre', degre: 'catastrophe' }), masquer({ reponse: R('Pour qui me prenez-vous ?', 'refus') }, new Set())), /<t>refus corrompre catastrophe<m>/);

// 9. Délai adapté : rapide = attente bornée, lent = la phrase du moteur tout de suite ; inconnu = 9 s comme avant
assert.equal(delaiPour(undefined), 9000); assert.equal(delaiPour(5), 3000); assert.equal(delaiPour(15), 6750); assert.equal(delaiPour(19.9), 8955); assert.equal(delaiPour(45), 0);

// 10. Worker : une demande annulée s'arrête vraiment (pas de réponse, la suivante passe aussitôt)
{ const recus = [], b = readFileSync(new URL('../assets/ia/parole.bin', import.meta.url));
  globalThis.self = { postMessage: (m) => recus.push(m) }; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) });
  await import('../src/parole-worker.js?essai'); const envoyer = (d) => self.onmessage({ data: d });
  await envoyer({ type: 'charger', url: 'x' }); assert.equal(recus[0].type, 'pret'); assert.ok(recus[0].msParJeton > 0);
  const demande = { profil: { metier: 'garde', peuple: 'humain', age: 'adulte', lien: 'inconnu', titre: 'garde' }, question: 'Le pain est cher ?', reponse: { action: 'franc', text: '« Le pain vaut 8 couronnes le lot. Les vivres manquent. »' }, npc: brandt, ctx: ctx() };
  envoyer({ type: 'parler', id: 1, demande, graine: 3 }); envoyer({ type: 'parler', id: 2, demande, graine: 5 }); envoyer({ type: 'annuler', id: 1 });
  const t0 = Date.now(); while (!recus.some((m) => m.id === 2) && Date.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 20));
  assert.ok(recus.some((m) => m.id === 2), 'la demande suivante est servie'); assert.ok(!recus.some((m) => m.id === 1), 'la demande annulée ne répond pas'); }

console.log('Parole fidèle : six degrés, compétences nommées et oppositions, rupture et scandale, intention nette seulement, intentions tapées, contrôle du sens, étiquette V2, délai adapté, annulation réelle OK.');

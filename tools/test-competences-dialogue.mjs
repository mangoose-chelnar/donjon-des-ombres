// B02 : les compétences réellement acquises par la compagnie décident de ce qu'elle peut faire en conversation.
// Domaines sociaux raccordés aux talents existants, qui prend la parole, assistance, interprète, état physique,
// spécialités (questions de connaisseur), carrières : savoir-faire conservés. Aucun référentiel parallèle, aucun bonus
// d'une amélioration non acquise, aucune résolution par un réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HEROES } from '../src/data.js';
import { COMPETENCES_SOCIALES, SPECIALITES, specialisteDe, competenceDeActe } from '../src/competences-sociales.js';
import { orateurs, detailChance, aideDe, interpreteDe, langues, LIBELLES_SOCIAUX } from '../src/social.js';
import { progressionDe, effet, EFFETS } from '../src/carrieres/jeu.js';
import { SAVOIR_FAIRE, TALENTS } from '../src/carrieres/catalogue.js';
import * as Mo from '../src/carrieres/moteur.js';
import { stateOf, begin, answer, relance, relancesPossibles, getMemory, profession, skillFor } from '../src/dialogues.js';
import { relancesProposees } from '../src/dialogue-choix.js';

const party = () => HEROES.map((h) => structuredClone(h));
const greta = { id: 'b02:greta', name: 'Greta Hollmann', title: 'Marchande', role: 'merchant', hardiesse: .5 };
const jour = { day: 10, hour: 11, placeId: 'leicheberg', placeName: 'Leicheberg', facts: [] };
const C = (npc, flags = {}) => { const S = stateOf(flags); begin(S, npc, jour); return { npc, role: profession(npc), m: getMemory(S, npc, jour).m, ctx: jour, monde: null, flags, skill: (t) => skillFor(npc, t) }; };
const mods = (ch, acte, c, o) => detailChance(ch, acte, c, o).mods.map((x) => x.lib);

// B02.2 Domaines : les douze, chaque acte dans un seul, aucun stockage ni achat (que des noms et des actes)
const noms = Object.values(COMPETENCES_SOCIALES).map((c) => c.nom);
for (const n of ['Charme', 'Marchandage', 'Intimidation', 'Corruption', 'Commandement', 'Savoir', 'Commérage', 'Intuition', 'Tromperie', 'Étiquette', 'Interrogatoire', 'Négociation']) assert.ok(noms.includes(n), n);
for (const a of Object.keys(LIBELLES_SOCIAUX)) assert.equal(Object.values(COMPETENCES_SOCIALES).filter((c) => c.actes.includes(a)).length, 1, 'un domaine par acte : ' + a);
assert.equal(competenceDeActe('mentir'), 'tromperie'); assert.equal(competenceDeActe('compromis'), 'negociation'); assert.equal(competenceDeActe('accuser'), 'interrogatoire');
for (const c of Object.values(COMPETENCES_SOCIALES)) assert.deepEqual(Object.keys(c).sort(), ['actes', 'nom', 'usage'], 'aucune valeur stockée : ' + c.nom);
// Spécialités : uniquement des savoir-faire et talents du catalogue
for (const S of Object.values(SPECIALITES)) { for (const k of S.savoirs || []) assert.ok(SAVOIR_FAIRE[k], k); for (const t of S.talents || []) assert.ok(TALENTS.some((x) => x.id === t), t); for (const a of S.ancrages || []) assert.ok(Object.values(EFFETS).flat().some((e) => e.ancrage === a), a); }

// B02.04 Acquis réels seulement : un talent du plan non appris ne compte pas
{ const P = party(), ch = P[0], p = progressionDe(ch); assert.equal(effet(ch, 'marchandage'), 0); p.learnedTalentIds = [...p.learnedTalentIds, 'R-RES-10']; assert.equal(effet(ch, 'marchandage'), 5, 'appris, il compte'); }

// B02.07 Qui prend la parole : chaque compagnon, avec l'estimation du moteur
{ const P = party(), Lo = orateurs(P, 'marchander', C(greta)); assert.equal(Lo.length, 4); assert.deepEqual(Lo.map((x) => x.nom).sort(), ['Aldric', 'Borin', 'Elsbeth', 'Markus']);
  assert.ok(Lo.every((x) => x.chance >= 5 && x.chance <= 95)); assert.match(readFileSync(new URL('../src/dialogue-influence.js', import.meta.url), 'utf8'), /parole: L\.map/, 'la liste passe à l’interface'); }

// B02.08 Assistance : un compagnon qualifié pour l'acte (talent relié ou savoir-faire) appuie l'orateur, +10, un seul
{ const P = party(); assert.equal(aideDe(P, 0, 'marchander'), null, 'personne ne sait marchander');
  progressionDe(P[3]).knowHowIds.push('NEGOCIATION_BASE'); assert.equal(aideDe(P, 0, 'marchander'), 'Aldric'); assert.equal(aideDe(P, 3, 'marchander'), null, 'on ne s’aide pas soi-même');
  const c = C(greta), sans = detailChance(P[0], 'marchander', c).chance, avec = detailChance(P[0], 'marchander', c, { aide: aideDe(P, 0, 'marchander') }).chance;
  assert.equal(avec - sans, 10); assert.ok(mods(P[0], 'marchander', c, { aide: 'Aldric' }).includes('aide de Aldric'));
  assert.equal(aideDe(P, 0, 'rassurer'), 'Elsbeth', 'la formation religieuse aide à rassurer'); }

// B02.10 Langues et peuples : la langue se sait (peuple d'origine, talent Linguistique), la culture tient à qui parle
{ const P = party(), nain = { ...greta, id: 'b02:nain', race: 'nain' }, c = C(nain);
  assert.ok(interpreteDe(P, nain), 'Borin sait le khazalid'); assert.ok(!interpreteDe(P.filter((h) => h.name !== 'Borin'), nain));
  assert.ok(langues(P[1]).has('khazalid') && langues(P[0]).has('reikspiel') && !langues(P[0]).has('khazalid'));
  assert.ok(mods(P[0], 'persuader', c, { interprete: true }).includes('différence culturelle'), 'traduire n’efface pas la culture');
  assert.ok(!mods(P[1], 'persuader', c, {}).includes('différence culturelle'), 'un nain parle à un nain');
  const lin = P[0], pl = progressionDe(lin); pl.learnedTalentIds = [...pl.learnedTalentIds, 'L-ERU-03']; pl.choicesByTalent = { ...pl.choicesByTalent, 'L-ERU-03': 'Khazalid' };
  assert.ok(langues(lin).has('khazalid')); assert.ok(mods(lin, 'persuader', c, {}).includes('parle sa langue'), 'Linguistique : la langue apprise compte');
  const sourd = { ...nain, id: 'b02:nain2', reikspiel: false }, cs = C(sourd), P2 = party();
  assert.ok(mods(P2[0], 'persuader', cs, {}).includes('ne se comprennent pas')); assert.ok(mods(P2[0], 'persuader', cs, { interprete: true }).includes('par un interprète')); }

// B02.08 bis : assistance réservée à un compagnon conscient et présent
{ const P = party(); progressionDe(P[3]).knowHowIds.push('NEGOCIATION_BASE'); P[3].hp = 0; assert.equal(aideDe(P, 0, 'marchander'), null, 'inconscient'); P[3].hp = 5; P[3].absent = true; assert.equal(aideDe(P, 0, 'marchander'), null, 'absent'); }

// B02.5 État physique : un orateur mal en point convainc moins bien
{ const P = party(), c = C(greta), a = detailChance(P[2], 'persuader', c).chance; P[2].hp = 1; assert.ok(mods(P[2], 'persuader', c, {}).includes('état physique : blessé')); assert.equal(a - detailChance(P[2], 'persuader', c).chance, 10); }

// B02.09, B02.3 Spécialités : la prêtresse pose une question de connaisseur sur la religion ; le lettré sur la magie
{ const P = party(); assert.equal(specialisteDe(P, 'religion')?.nom, 'Elsbeth'); assert.equal(specialisteDe(P, 'magie')?.nom, 'Aldric'); assert.equal(specialisteDe(P, 'montures'), null, 'personne ne s’y connaît en bêtes');
  assert.equal(specialisteDe(P, 'garnison')?.nom, 'Markus', 'contrats militaires'); assert.equal(specialisteDe(P, 'lieux')?.nom, 'Elsbeth', 'lecture : l’histoire');
  const fait = { id: 'b02:rite', topic: 'religion', day: 10, detail: 'Le prêtre a béni le puits après la fièvre de l’hiver.', short: 'On a béni le puits.', quality: .9, ttl: 5, source: 'le sacristain', distorted: 'On dit que le puits est maudit.' };
  let vu = 0; for (let k = 0; k < 40 && vu < 2; k++) { const flags = {}, S = stateOf(flags), npc = { id: 'b02:pretre' + k, name: 'Pretre' + k, title: 'Sacristain', role: 'villager' }, c = { ...jour, facts: [fait] }; begin(S, npc, c);
    const r = answer(S, npc, c, 'religion'); const m = getMemory(S, npc, c).m; if (!['prudent', 'rumeur', 'deforme'].includes(r.action)) continue; vu++;
    assert.ok(!relancesPossibles(m, 10).includes('expert'), 'sans connaisseur, pas de question de connaisseur');
    assert.ok(relancesProposees(m, 10, 2, specialisteDe(P, 'religion'))[0].label.startsWith('Elsbeth (théologie)'));
    const e = relance(S, npc, c, 'expert', [], { specialiste: specialisteDe(P, 'religion') }); assert.match(e.text, /béni le puits/, 'le fait tel qu’il le sait'); assert.equal(e.specialiste.nom, 'Elsbeth');
    assert.equal(relance(S, npc, c, 'expert', [], { specialiste: specialisteDe(P, 'religion') }).action, 'inconnu', 'une seule fois'); }
  assert.ok(vu >= 1, 'au moins une réponse réservée à relancer');
  const sec = { ...fait, id: 'b02:secret', secret: 1 }; for (let k = 0; k < 20; k++) { const S = stateOf({}), npc = { id: 'b02:s' + k, name: 'S' + k, title: 'Sacristain', role: 'villager' }, c = { ...jour, facts: [sec] }; begin(S, npc, c); const r = answer(S, npc, c, 'religion');
    if (r.action === 'refus') assert.equal(relance(S, npc, c, 'expert', [], { specialiste: specialisteDe(P, 'religion') }).action, 'inconnu', 'un refus ne se relance pas'); } }

// B02.4 Carrières : changer de profession ne fait perdre aucun savoir-faire
{ let t = 0; const id = () => 'b02' + (++t); const p = Mo.creer('x', 'G-MER').progression; Mo.recompenser(p, null, 5000, 5000); Mo.acheterStat(p, 'CC', id()); const avant = [...p.knowHowIds], r = Mo.changerProfession(p, 'G-GAR', id());
  assert.ok(r.ok, 'reconversion admise'); assert.ok(p.knowHowIds.includes('PATROUILLE'), 'le nouveau savoir-faire s’ajoute'); for (const k of avant) assert.ok(p.knowHowIds.includes(k), 'savoir-faire gardé : ' + k); }

// Résolution par le moteur de règles seulement : aucun module de résolution n'importe un réseau
for (const f of ['social.js', 'dialogue-influence.js', 'competences-sociales.js']) assert.ok(!/comprendre|parole-modele|dialogue-ia/.test(readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')), f);
console.log('Compétences en dialogue : douze domaines raccordés, acquis réels, qui prend la parole, assistance, interprète, état physique, questions de connaisseur, carrières conservées, résolution par les règles OK.');

// B06 : ce que chaque PNJ sait d'un camp réel, comment il le sait, avec quelle précision, et ce qu'il accepte d'en dire.
// Aucun niveau sans raison réelle ; une compétence ne dépasse jamais le savoir ; ni la répétition ni l'insistance n'ajoutent
// rien ; seule la rumeur circule ; le savoir suit le camp réel, daté, sans jamais être actualisé à la position réelle.
import assert from 'node:assert/strict';
import '../src/enquetes-camps.js';
import { CONTREBANDE } from '../src/enquetes-camps.js';
import { rangPossible, closDe, pisteDe } from '../src/enquetes.js';
import { collectDialogueFacts } from '../src/dialogue-registre.js';
import { stateOf, getMemory, answer, availableFact, certitude, revelerFait, relance, relancesPossibles } from '../src/dialogues.js';
import { noterDecouverte, decouvertes, faitsSignales } from '../src/decouvertes.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const SIM0 = { day: 50, day0: 0, spots: [{ id: 'C1', kind: 'camp', faction: 'brigands', pop: 30, sector: 0, status: 'actif', depuis: 10 }], sites: { C1: [3000, 2000] },
  sectors: [{ id: 0, neighbors: [1], intel: { brigands: 8 }, lastReport: 45 }, { id: 1, neighbors: [0, 2], intel: {} }, { id: 2, neighbors: [1], intel: {} }],
  events: [{ jour: 44, type: 'alerte_imperiale', secteur: 0, faction: 'brigands', intensite: 12 }] };
const ICI = { id: 'bourg', gx: 0, gz: 0, name: 'Bourg' };
const pnj = (f, i, extra = {}) => ({ id: f + ':' + i, name: f + ' ' + i, title: f, fonction: f, role: 'villager', ...extra });
const gens = (f, n = 40) => [...Array(n).keys()].map((i) => pnj(f, i));
const ctxDe = (npc, { sim = SIM0, day = sim.day0 + sim.day, here = ICI, secteur = 0, facts } = {}) => {
  const c = { day, hour: 11, placeId: here.id, placeName: here.name, here, sim, sector: sim.sectors[secteur], npc, roster: [] };
  return { ...c, facts: facts ?? collectDialogueFacts(c, 'securite') };
};
const faits = (npc, o) => ctxDe(npc, o).facts.filter((f) => f.ref?.type === 'enquete');
const niveaux = (npc, o) => [...new Set(faits(npc, o).map((f) => f.ref.niveau))];
const confiant = (S, npc, c) => { const { m } = getMemory(S, npc, c); m.affinity = 1; m.visits = 10; return m; };
const menace = { id: 'securite:bourg:menace:50', topic: 'securite', day: 50, detail: 'Des signes de présence de brigands ont été relevés dans le canton.', short: 'La garde signale des mouvements inquiétants.', quality: .7, ttl: 4, source: 'signalements locaux', hops: 0, news: true, urgency: .6, secret: .1 };

// 1. L'exemple du cadrage, autour d'un même camp réel
{
  const par = (f) => gens(f).map((n) => niveaux(n));
  for (const L of par('paysan').concat(par('boulanger'), par('forgeron'), par('aubergiste'))) assert.deepEqual(L, [], 'paysan, boulanger, artisan, aubergiste : aucun savoir d’enquête');
  const bois = par('bucheron'), garde = par('garde'), sergent = par('sergent'), notable = par('bourgmestre'), contre = par('contrebandier');
  assert.ok(bois.every((L) => L.every((n) => n === 'traces')) && bois.some((L) => L.length), 'forestier : des traces au plus, et pas tous');
  assert.ok(bois.some((L) => !L.length), 'travailler dans le secteur ne garantit pas la découverte');
  assert.ok(garde.every((L) => L.every((n) => n === 'secteur')) && garde.some((L) => L.length) && garde.some((L) => !L.length), 'garde : le secteur, s’il a été mis dans la confidence');
  assert.ok(sergent.every((L) => L.join() === 'secteur'), 'sergent : le secteur, toujours (chef de la garnison)');
  assert.ok(notable.every((L) => L.join() === 'rapport'), 'notable du secteur : le rapport qu’il a réellement reçu');
  assert.ok(contre.every((L) => L.every((n) => n === 'emplacement')) && contre.some((L) => L.length) && contre.some((L) => !L.length), 'contrebandier : l’emplacement, pour certains seulement');
  // Le paysan n'a que la rumeur du canton (fait « menace » existant), jamais plus
  const S = {}; stateOf(S); const p = pnj('paysan', 1), r = answer(S.dialogues, p, ctxDe(p, { facts: [menace] }), 'securite');
  assert.ok(!r.piste && (r.action === 'ignorance' || r.fact?.id === menace.id), 'paysan : la rumeur ou rien');
  const b = pnj('boulanger', 1), rb = answer(S.dialogues, b, ctxDe(b, { facts: [] }), 'securite');
  assert.equal(rb.action, 'ignorance', 'boulanger : « je n’en sais rien »');
}
// 2. Condition d'éligibilité, pas acquisition : distance, ancienneté, lieu de travail, rapport reçu
{
  const loin = clone(SIM0); loin.sites.C1 = [CONTREBANDE.km * 1000 + 800, 0]; // à plus de 6 km
  assert.ok(gens('contrebandier').every((n) => !niveaux(n, { sim: loin }).includes('emplacement')), 'au-delà de 6 km, aucun contrebandier ne sait');
  const neuf = clone(SIM0); neuf.spots[0].depuis = 45; // installé depuis 5 jours
  assert.ok(gens('contrebandier').every((n) => !niveaux(n, { sim: neuf }).length), 'un camp de moins de 7 jours : personne ne sait encore');
  const ailleurs = clone(SIM0); ailleurs.spots[0].sector = 2; ailleurs.sites.C1 = [9000, 0];
  assert.ok(gens('bucheron').every((n) => !niveaux(n, { sim: ailleurs }).length), 'un forestier ne sait rien d’un camp hors de son secteur de travail');
  assert.ok(gens('bourgmestre').every((n) => !niveaux(n, { sim: ailleurs }).length), 'un notable ne reçoit pas le rapport d’un autre secteur');
  assert.ok(gens('garde').every((n) => !niveaux(n, { sim: ailleurs }).length), 'la garde ne cherche pas dans un secteur non voisin');
  const sans = clone(SIM0); sans.events = [];
  assert.ok(gens('bourgmestre').every((n) => !niveaux(n, { sim: sans }).length), 'sans rapport réellement fait, le notable n’en sait rien');
  const avant = clone(SIM0); avant.events[0].jour = 5; // rapport d'avant l'installation du camp
  assert.ok(gens('bourgmestre').every((n) => !niveaux(n, { sim: avant }).length), 'un rapport antérieur au camp ne dit rien de ce camp');
  const enfant = pnj('bucheron', 3, { age: 'enfant' }), voyageur = pnj('contrebandier', 3, { role: 'traveller' });
  assert.deepEqual([niveaux(enfant), niveaux(voyageur)], [[], []], 'ni enfant ni voyageur de passage');
}
// 3. Déterministe, justifiable, persistant ; deux contrebandiers ou deux forestiers ne savent pas la même chose
{
  for (const n of [...gens('bucheron', 10), ...gens('contrebandier', 10)]) assert.deepEqual(faits(n), faits(n), 'même PNJ, même monde : même savoir');
  const contre = gens('contrebandier').map((n) => niveaux(n).length);
  assert.ok(contre.includes(0) && contre.includes(1), 'deux contrebandiers proches du même camp ne savent pas forcément la même chose');
  const indices = gens('bucheron').map((n) => faits(n).map((f) => f.id.split(':').pop()).sort().join()).filter(Boolean);
  assert.ok(new Set(indices).size > 1, 'deux forestiers du même secteur peuvent avoir trouvé des indices différents');
  for (const n of gens('bucheron')) for (const f of faits(n)) { assert.ok(f.source && f.ref.raison, 'chaque savoir a sa provenance et sa raison'); assert.ok(f.day >= 10 + 3 && f.day <= 50, 'daté du jour de la découverte'); }
}
// 4. Sept dimensions séparées ; la précision annoncée contient le camp ; seul l'emplacement est exact
{
  const tous = [...gens('bucheron'), ...gens('garde'), ...gens('bourgmestre'), ...gens('contrebandier')].flatMap((n) => faits(n));
  const [cx, cz] = SIM0.sites.C1;
  for (const f of tous) {
    const R = f.ref, d = Math.hypot(R.gx - cx, R.gz - cz);
    assert.ok(R.id === 'C1' && R.niveau && Number.isFinite(R.rayon) && f.source && Number.isInteger(f.day) && Number.isFinite(f.secret) && f.news === false, 'fait, précision, provenance, date, confidentialité');
    if (R.niveau === 'emplacement') assert.equal(d, 0, 'l’emplacement est le point réel du camp, à ce jour');
    else assert.ok(d > 0 && d < R.rayon, 'la zone connue contient le camp sans être centrée dessus');
  }
  const sec = Object.fromEntries(tous.map((f) => [f.ref.niveau, f.secret]));
  assert.deepEqual(sec, { traces: .3, secteur: .5, rapport: .8, emplacement: .85 }, 'coefficients de confidentialité validés');
  const frais = {}; for (const f of tous) if (!frais[f.ref.niveau] || f.day > frais[f.ref.niveau].day) frais[f.ref.niveau] = f;
  const cert = Object.fromEntries(Object.entries(frais).map(([k, f]) => [k, certitude(f, 50, 'franc')]));
  assert.ok(tous.some((f) => f.ref.niveau === 'traces' && certitude(f, 50, 'franc') === 'périmé'), 'des traces trouvées il y a longtemps sont anciennes');
  assert.equal(cert.traces, 'observé'); assert.equal(cert.emplacement, 'observé'); assert.equal(cert.secteur, 'rapporté'); assert.equal(cert.rapport, 'rapporté');
}
// 5. Un PNJ qui connaît un secret mais refuse ; une compétence le fait dire, jamais plus que ce qu'il sait
{
  const c = gens('contrebandier').find((n) => niveaux(n).length), S = {}; stateOf(S);
  const r = answer(S.dialogues, c, ctxDe(c), 'securite');
  assert.equal(r.action, 'refus', 'le contrebandier refuse devant un inconnu'); assert.ok(!r.piste, 'rien noté sur un refus');
  const id = getMemory(S.dialogues, c, ctxDe(c)).m.knowledge.find((k) => k.ref?.niveau === 'emplacement').id;
  const net = revelerFait(S.dialogues, c, ctxDe(c), id, 'nette', 'charmer');
  assert.equal(net.action, 'franc'); assert.equal(net.piste.rayon, 150, 'réussite nette : la précision qu’il connaît (le camp à 150 m près)');
  assert.deepEqual([net.piste.gx, net.piste.gz], SIM0.sites.C1);
  const moyen = revelerFait(S.dialogues, c, ctxDe(c), id, 'reussite', 'corrompre'); assert.equal(moyen.action, 'prudent'); assert.ok(moyen.piste.rayon >= 1500, 'réussite simple : un secret ne sort qu’à demi');
  const peur = revelerFait(S.dialogues, c, ctxDe(c), id, 'partielle', 'intimider'); assert.equal(peur.action, 'deforme'); assert.ok(!peur.piste, 'sous la menace, une version déformée qui ne mène nulle part');
  assert.equal(revelerFait(S.dialogues, c, ctxDe(c), id, 'partielle', 'charmer').action, 'refus');
  // Réussite exceptionnelle face à un ignorant : rien
  const b = pnj('boulanger', 2); answer(S.dialogues, b, ctxDe(b), 'securite');
  for (const issue of ['nette', 'reussite']) for (const acte of ['charmer', 'corrompre', 'intimider', 'autorite']) assert.equal(revelerFait(S.dialogues, b, ctxDe(b), id, issue, acte), null, 'une compétence ne révèle jamais ce que le PNJ ignore');
}
// 6. Ni la répétition ni l'insistance : une rumeur répétée reste une rumeur ; plusieurs témoignages d'une même source comptent pour un
{
  const S = {}; stateOf(S); const p = pnj('paysan', 7), m = getMemory(S.dialogues, p, ctxDe(p, { facts: [] })).m;
  const rumeur = { id: 'evt:48:0:horde_formee:h1', topic: 'securite', day: 48, news: true, hops: 2, quality: .55, ttl: 18, source: 'marché', detail: 'Une bande s’est rassemblée.', short: 'Une bande s’est rassemblée.', secret: .1 };
  for (let i = 0; i < 10; i++) availableFact(m, p, { day: 50, facts: [{ ...rumeur, source: 'voisin ' + i, socialRelay: true }] }, 'securite');
  assert.equal(m.knowledge.filter((k) => k.id === rumeur.id).length, 1, 'dix témoignages de la même nouvelle : un seul savoir');
  assert.equal(certitude(m.knowledge.find((k) => k.id === rumeur.id), 50, 'franc'), 'rumeur', 'dix répétitions ne font pas une vérité');
  // Insister : la même réponse le même jour, « Où exactement ? » jamais plus précis que ce qu'il sait
  const g = gens('sergent')[0], S2 = {}; stateOf(S2); confiant(S2.dialogues, g, ctxDe(g));
  const a = [1, 2, 3].map(() => answer(S2.dialogues, g, ctxDe(g), 'securite'));
  assert.ok(a.every((x) => x.action === a[0].action && x.fact?.id === a[0].fact?.id), 'redemander ne change ni le fait ni l’action');
  assert.ok(a.every((x) => !x.piste || x.piste.rayon >= 1500), 'jamais plus précis que le secteur');
  const S3 = {}; stateOf(S3); confiant(S3.dialogues, g, ctxDe(g)); const r0 = answer(S3.dialogues, g, ctxDe(g), 'securite');
  if (relancesPossibles(getMemory(S3.dialogues, g, ctxDe(g)).m, 50).includes('lieu')) { const l = relance(S3.dialogues, g, ctxDe(g), 'lieu'); assert.ok(!l.piste || l.piste.rayon >= 1500, 'où exactement : au mieux la zone qu’il connaît'); }
  assert.ok(r0);
  const c = gens('contrebandier').find((n) => niveaux(n).length), S4 = {}; stateOf(S4); const m4 = getMemory(S4.dialogues, c, ctxDe(c)).m; m4.visits = 1;
  availableFact(m4, c, ctxDe(c), 'securite'); m4.dernier = { topic: 'securite', fact: m4.knowledge[0].id, action: 'prudent', day: 50 };
  assert.equal(relance(S4.dialogues, c, ctxDe(c), 'lieu').action, 'refus', 'un secret ne se montre pas sur la carte devant un inconnu');
}
// 7. Seule la rumeur circule : aucun niveau précis dans les nouvelles ni le bouche-à-oreille
{
  const c = gens('contrebandier').find((n) => niveaux(n).length), S = {}; stateOf(S); confiant(S.dialogues, c, ctxDe(c));
  for (const d of [50, 51, 52]) answer(S.dialogues, c, ctxDe(c, { day: d }), 'securite');
  const g = gens('sergent')[1]; confiant(S.dialogues, g, ctxDe(g)); answer(S.dialogues, g, ctxDe(g), 'securite');
  assert.ok(!S.dialogues.heard.some((h) => /camp:C1/.test(h.id)), 'rien dans le journal des nouvelles');
  assert.ok(!JSON.stringify(S.dialogues.social || {}).includes('camp:C1'), 'rien dans les conversations entre habitants');
  const r = ctxDe(c); assert.ok(!collectDialogueFacts(r, 'rumeurs').some((f) => f.ref?.type === 'enquete'), 'ni dans les rumeurs');
}
// 8. Camp détruit : les niveaux sont clos quand la nouvelle arrive, pas avant ; le PNJ éloigné garde son savoir daté
{
  const c = gens('contrebandier').find((n) => niveaux(n).length), S = {}; stateOf(S);
  const m = getMemory(S.dialogues, c, ctxDe(c)).m; availableFact(m, c, ctxDe(c), 'securite'); const su = m.knowledge.find((k) => k.ref?.niveau === 'emplacement');
  const detruit = clone(SIM0); detruit.day = 55; detruit.spots[0].status = 'detruit'; detruit.spots[0].pop = 0;
  assert.ok(!faits(c, { sim: detruit }).length, 'le camp détruit ne produit plus rien');
  assert.equal(availableFact(m, c, ctxDe(c, { sim: detruit, facts: [] }), 'securite')?.id, su.id, 'sans la nouvelle, il croit toujours le camp là, à sa date');
  const fin = { id: 'evt:53:0:camp_detruit:C1', topic: 'securite', day: 53, news: true, hops: 0, quality: .94, ttl: 18, source: 'signalement du canton', detail: 'Un campement hostile a été détruit.', short: 'Un campement hostile a été détruit.', ref: { type: 'militaire', evt: 'camp_detruit', bande: 'C1', origine: null } };
  m.knowledge.push({ ...fin, learned: 55 });
  const apres = availableFact(m, c, ctxDe(c, { sim: detruit, facts: [] }), 'securite');
  assert.equal(apres?.id, fin.id, 'la nouvelle reçue clôt ce qu’il savait du camp');
  assert.equal(revelerFait(S.dialogues, c, ctxDe(c, { sim: detruit, facts: [] }), su.id, 'nette', 'corrompre'), null, 'un savoir clos ne se monnaye plus');
  assert.ok(closDe(m.knowledge)(su) && !closDe([])(su));
}
// 9. Camp déplacé : l'ancienne position reste, datée ; elle ne révèle jamais la nouvelle ; traces anciennes et rapport dépassé
{
  const n = gens('eclaireur').find((x) => faits(x).length), S = {}; stateOf(S);
  const m = getMemory(S.dialogues, n, ctxDe(n)).m; availableFact(m, n, ctxDe(n), 'securite'); const vieux = clone(m.knowledge.filter((k) => k.ref?.type === 'enquete'));
  const bouge = clone(SIM0); bouge.day = 62; bouge.sites.C1 = [-4000, 1500]; bouge.spots[0].depuis = 61;
  const apres = availableFact(m, n, ctxDe(n, { sim: bouge }), 'securite');
  for (const v of vieux) { const k = m.knowledge.find((x) => x.id === v.id); assert.ok(k, 'l’ancien savoir reste'); assert.deepEqual([k.ref.gx, k.ref.gz, k.day], [v.ref.gx, v.ref.gz, v.day], 'jamais actualisé avec la position réelle'); }
  assert.ok(!m.knowledge.some((k) => k.ref?.type === 'enquete' && Math.hypot(k.ref.gx + 4000, k.ref.gz - 1500) < 1600), 'l’ancienne position ne révèle pas la nouvelle');
  assert.ok(apres && vieux.some((v) => v.id === apres.id), 'il parle de ce qu’il a vu');
  assert.equal(certitude(apres, 62, 'franc'), 'périmé', 'des traces anciennes : « ça a pu changer depuis »');
  const p = pisteDe(apres, 'franc', n); assert.deepEqual([p.gx, p.gz], [apres.ref.gx, apres.ref.gz], 'noté à l’ancienne position');
  // Rapport dépassé : même rapport, même date, jamais rafraîchi tant qu'un nouveau rapport n'est pas fait
  const b = gens('bourgmestre')[0], S2 = {}; stateOf(S2); const m2 = getMemory(S2.dialogues, b, ctxDe(b)).m; availableFact(m2, b, ctxDe(b), 'securite');
  const tard = clone(SIM0); tard.day = 62; const r = availableFact(m2, b, ctxDe(b, { sim: tard }), 'securite');
  assert.equal(r.day, 44); assert.equal(certitude(r, 62, 'franc'), 'périmé', 'un rapport militaire dépassé le reste');
}
// 10. Une confidence autorisée : au journal et sur la carte, avec la précision du PNJ, jamais la position réelle
{
  const flags = {}, n = gens('bucheron').find((x) => faits(x).length), f = faits(n)[0];
  const prudent = pisteDe(f, 'prudent', n), franc = pisteDe(f, 'franc', n);
  assert.ok(noterDecouverte(flags, { ...prudent, jour: 50, par: n.name })); assert.equal(decouvertes(flags)[0].rayon, 6000, 'prudent : noté largement');
  assert.ok(noterDecouverte(flags, { ...franc, jour: 50, par: n.name })); assert.equal(decouvertes(flags)[0].rayon, 3000, 'franc : la précision réelle des traces, pas davantage');
  assert.equal(decouvertes(flags).length, 1); assert.equal(decouvertes(flags)[0].exact, false, 'un ouï-dire n’est jamais tenu pour exact');
  assert.notDeepEqual([decouvertes(flags)[0].gx, decouvertes(flags)[0].gz], SIM0.sites.C1, 'la carte montre la zone des traces, pas le camp');
  assert.equal(pisteDe(f, 'deforme', n), null); assert.equal(pisteDe(f, 'refus', n), null);
  // Redite par la compagnie : un ouï-dire de seconde main, qui ne court pas le pays
  decouvertes(flags)[0].signale = { bourg: 50 }; const s = faitsSignales({ here: ICI, day: 50, decouvertes: flags.decouvertes })[0];
  assert.equal(s.news, false); assert.equal(s.hops, 2); assert.ok(/tiennent de quelqu’un/.test(s.detail));
}
// 11. Enquête : « Qui d'autre pourrait savoir ? » oriente vers un métier mieux placé, jamais vers le contrebandier
{
  assert.equal(rangPossible('camp', pnj('bucheron', 0)), 1); assert.equal(rangPossible('camp', pnj('garde', 0)), 2); assert.equal(rangPossible('camp', pnj('contrebandier', 0)), 0, 'l’emplacement ne se devine pas au métier');
  const p = pnj('paysan', 9), S = {}; stateOf(S); const c = ctxDe(p, { facts: [] });
  c.roster = [pnj('contrebandier', 0), pnj('bucheron', 0)];
  answer(S.dialogues, p, c, 'securite');
  const r = relance(S.dialogues, p, c, 'enqueter', [{ id: 'contrebandier:0', name: 'contrebandier 0', title: 'Contrebandier', strength: .9 }, { id: 'bucheron:0', name: 'bucheron 0', title: 'Bûcheron', strength: .2 }]);
  assert.equal(r.contact, 'bucheron:0', 'vers l’homme des bois'); assert.ok(/ne vous promets rien/.test(r.text), 'une supposition, pas une garantie');
}
// 12. Sauvegarde et rechargement : mêmes savoirs, mêmes refus, mêmes précisions
{
  const c = gens('contrebandier').find((n) => niveaux(n).length), b = gens('bucheron').find((n) => faits(n).length), S = {}; stateOf(S);
  const avant = [answer(S.dialogues, c, ctxDe(c), 'securite'), answer(S.dialogues, b, ctxDe(b), 'securite')];
  const R = clone(S), apres = [answer(R.dialogues, c, ctxDe(c, { sim: clone(SIM0) }), 'securite'), answer(R.dialogues, b, ctxDe(b, { sim: clone(SIM0) }), 'securite')];
  for (let i = 0; i < 2; i++) { assert.equal(apres[i].action, avant[i].action); assert.equal(apres[i].fact?.id, avant[i].fact?.id); assert.deepEqual(apres[i].piste ?? null, avant[i].piste ?? null); }
  const km = clone(getMemory(S.dialogues, b, ctxDe(b)).m.knowledge), kr = getMemory(R.dialogues, b, ctxDe(b)).m.knowledge;
  assert.deepEqual(kr.map((k) => k.id), km.map((k) => k.id), 'le savoir relu est le même');
  // Une ancienne sauvegarde : camps sans jour d'installation (installés de longue date), aucun savoir d'enquête en mémoire
  const vieille = clone(SIM0); delete vieille.spots[0].depuis; assert.ok(gens('sergent').every((n) => niveaux(n, { sim: vieille }).join() === 'secteur'), 'une ancienne sauvegarde se lit');
}
// 13. Un savoir d'enquête ne cède pas sa place aux nouvelles de passage
{
  const c = gens('contrebandier').find((n) => niveaux(n).length), S = {}; stateOf(S); const m = getMemory(S.dialogues, c, ctxDe(c)).m;
  availableFact(m, c, ctxDe(c), 'securite');
  for (let i = 0; i < 20; i++) m.knowledge.push({ id: 'n' + i, topic: 'routes', day: 50, learned: 50, ttl: 5, quality: .9 }) && m.knowledge.length > 12 && availableFact(m, c, { day: 50, facts: [{ id: 'x' + i, topic: 'routes', day: 50, ttl: 5, quality: .9, hops: 0, socialRelay: true }] }, 'routes');
  assert.ok(m.knowledge.some((k) => k.ref?.niveau === 'emplacement'));
}
console.log('savoir des PNJ (B06) : OK');

// B05 : réactions des PNJ aux événements du monde. Une réaction n'est jamais un fait, garde l'incertitude, ne change
// rien au monde ; les événements viennent des gestionnaires existants, leur fin voyage comme une nouvelle.
import assert from 'node:assert/strict';
import '../src/dialogue-contenu.js'; // sujets « convois », « commerce »…
import { reactionDe, enjeuDe, concerne, appreciationPrix, SEUILS_PRIX, ENJEUX, PHRASES, PROPRES, INDIFFERENCE } from '../src/dialogue-reactions.js';
import { identiteVoix, VOIX } from '../src/dialogue-voix.js';
import { stateOf, getMemory, profession, answer, availableFact } from '../src/dialogues.js';
import { retenir, ajuster } from '../src/memoire.js';
import { advanceNews, localNews, EVENT } from '../src/dialogue-nouvelles.js';
import { prixEquilibre, GOODS } from '../src/economie.js';

const ctx = (day, facts = []) => ({ day, hour: 11, placeId: 'bourg', placeName: 'Bourg', facts, roster: [] });
const mem = (caution = .4) => ({ personality: { social: .5, honesty: .6, caution } });
const V = (npc, m = mem()) => identiteVoix(npc, profession(npc), m);
const pnj = (role, i, extra = {}) => ({ id: role + ':' + i, name: role + ' ' + i, title: role, fonction: role === 'notable' ? 'bourgmestre' : role, role: 'villager', ...extra });
const FONCTION = { marchand: 'marchand', garde: 'garde', paysan: 'paysan', notable: 'bourgmestre', pretre: 'pretre', artisan: 'forgeron' };
const gens = (role, n = 60) => [...Array(n).keys()].map((i) => ({ id: role + ':' + i, name: role + i, title: role, fonction: FONCTION[role] || role, role: 'villager', ...(role === 'notable' ? { foyer: { id: 'N' + i, rang: 'noble' } } : {}) }));
const pille = { id: 'eco:12:convoi_pille:C7', topic: 'convois', day: 12, news: true, hops: 0, quality: .9, ttl: 10, secret: .08, source: 'convoyeurs rentrés à pied', detail: 'Un convoi de céréales en route vers Wurtbad a été pillé.', short: 'Un convoi a été pillé en chemin.', ref: { type: 'economie', evt: 'convoi_pille', localite: 'wurtbad', convoi: 'C7' } };
const ind = (t) => Object.values(INDIFFERENCE).includes(t);
const reactions = (role, f, action = 'franc', jour = 12) => gens(role).map((n) => { const m = mem(); return reactionDe({ npc: n, m, fact: f, action, ctx: ctx(jour), V: V(n, m) }); }).filter(Boolean);

// 0. Prix d'équilibre : lu dans l'économie (même formule), seuils 80 % et 125 % inclus, rien sans équilibre exploitable
const eq = prixEquilibre('pain'); assert.ok(Math.abs(eq - GOODS.pain.base * 1.13) < 1e-9, 'équilibre = prix quand le stock égale le besoin');
assert.equal(appreciationPrix('pain', eq * .79), 'bas'); assert.equal(appreciationPrix('pain', eq * SEUILS_PRIX.bas), null); assert.equal(appreciationPrix('pain', eq * SEUILS_PRIX.haut), null); assert.equal(appreciationPrix('pain', eq * 1.26), 'haut');
assert.equal(appreciationPrix('licorne', 3), null); assert.equal(appreciationPrix('pain', NaN), null); assert.equal(enjeuDe({ id: 'commerce:b:marché:3', ref: { type: 'marche', penurie: false, prix: eq } }), null, 'prix habituel : aucune réaction de prix');
assert.equal(Object.keys(ENJEUX).sort().join(), Object.keys(VOIX).sort().join(), 'les treize profils ont leurs enjeux');

// 1. Un même événement, plusieurs profils : même fait, même source ; réactions différentes selon l'enjeu
const R = Object.fromEntries(['marchand', 'garde', 'paysan', 'notable', 'batelier'].map((r) => [r, reactions(r, pille)]));
assert.ok(R.marchand.length > 15 && R.batelier.length > 15, 'marchand et batelier sont touchés par un convoi pillé');
assert.ok(R.marchand.some((t) => /affaires/.test(t)), 'le marchand pense à ses affaires');
assert.ok(R.garde.every((t) => ind(t)) && R.paysan.every((t) => ind(t)), 'garde et paysan : un convoi ne touche pas leurs enjeux');
const raid = { id: 'evt:12:3:raid_reussi:b1', topic: 'securite', day: 12, news: true, hops: 0, quality: .94, source: 'signalement du canton', ttl: 18, detail: 'Un raid a ravagé les environs à Kemperbad.', short: 'Un raid a ravagé les environs à Kemperbad.', ref: { type: 'militaire', evt: 'raid_reussi', bande: 'b1' } };
const Rr = Object.fromEntries(['marchand', 'garde', 'paysan', 'notable', 'pretre'].map((r) => [r, new Set(reactions(r, raid))]));
assert.ok([...Rr.garde].some((t) => /surveiller/.test(t)) && [...Rr.notable].some((t) => /autorités/.test(t)) && [...Rr.pretre].some((t) => /Sigmar/.test(t)), 'garde, notable et prêtre réagissent chacun à leur manière');
assert.ok(![...Rr.garde].some((t) => Rr.pretre.has(t) && /Sigmar/.test(t)), 'pas la même réaction propre');
{ // par le moteur : même fait, même source, quelle que soit la réaction
  const par = ['marchand', 'batelier', 'garde'].map((r) => { const S = {}; stateOf(S); const n = gens(r, 1)[0]; getMemory(S.dialogues, n, ctx(12)).m.knowledge.push({ ...pille, learned: 12 }); return answer(S.dialogues, n, ctx(12, [pille]), 'convois'); });
  for (const r of par) if (r.fact) { assert.equal(r.fact.id, pille.id); assert.equal(r.fact.source, pille.source); }
}

// 2. Un PNJ indifférent : rien qui ne touche ses enjeux, au plus (rarement) « Ça ne me regarde guère »
const etals = { id: 'artisanat:b:stocks:4', topic: 'artisanat', day: 4, quality: .94, hops: 0, source: 'étals et ateliers', ttl: 2, detail: 'Chez les marchands : bois…', short: 'Les stocks varient.', ref: { type: 'etals', prix: { bois: prixEquilibre('bois') * 1.6, outils: prixEquilibre('outils') * 1.5 } } };
const garde = reactions('garde', etals, 'franc', 4), artisan = reactions('artisan', etals, 'franc', 4);
assert.ok(garde.every((t) => ind(t)) && garde.length < 12, 'le garde reste indifférent au prix des outils');
assert.ok(artisan.some((t) => /matériaux sont chers|matériaux se paient/.test(t)), 'l’artisan les trouve chers');
const guerre = { id: 'guerre:orques', topic: 'politique', day: 4, quality: .9, hops: 0, source: 'relations personnelles', ttl: 6, detail: 'La garde et les patrouilles de l’Empire font la chasse aux orques dans la contrée.', short: 'L’Empire est en guerre avec les orques.' };
assert.ok(reactions('paysan', guerre, 'franc', 4).every((t) => ind(t)), 'un paysan ne réagit pas à la guerre de l’Empire');
// Les enjeux personnels complètent le profil : un paysan pauvre en disette pense à nourrir les siens (caractere())
assert.ok(concerne({ domaine: 'vivres', sens: 'mauvais' }, ENJEUX.paysan) && !concerne({ domaine: 'convois', sens: 'mauvais' }, ENJEUX.paysan));

// 3 et 4. Une information ancienne reste connue jusqu'à son actualisation ; la fin d'un événement se propage
{
  const places = [{ id: 'a', name: 'Adelsdorf', pop: 1200, relay: true }, { id: 'b', name: 'Bergheim', pop: 1200, relay: true }, { id: 'c', name: 'Casselbach', pop: 1200, relay: true }];
  const disette = { id: 'a', nom: 'Adelsdorf', shortageDays: 1, foodCoverage: .6 };
  const sim = { day: 0, day0: 0, sectors: [], events: [], patrols: [], economie: { day: 0, settlements: [disette, { id: 'b', shortageDays: 0, foodCoverage: 1 }, { id: 'c', shortageDays: 0, foodCoverage: 1 }], convoys: [{ status: 'route', path: [{ id: 'ab' }, { id: 'bc' }] }], events: [{ jour: 0, type: 'penurie', localite: 'a', couverture: .6 }], edges: [{ id: 'ab', a: 'a', b: 'b', length: 20000, risk: 0, closedUntil: 0 }, { id: 'bc', a: 'b', b: 'c', length: 20000, risk: 0, closedUntil: 0 }] } };
  const avant = JSON.stringify({ ...sim, dialogueNews: undefined });
  const tick = (d) => { sim.day = sim.economie.day = d; advanceNews(sim, d, places); };
  let d = 0; tick(0); while (!localNews(sim, 'c', d, places).some((f) => f.id.startsWith('eco:')) && d < 8) tick(++d);
  const recue = localNews(sim, 'c', d, places).find((f) => f.id === 'eco:0:penurie:a'); assert.ok(recue, 'la pénurie arrive à Casselbach par la route');
  assert.equal(recue.day, 0, 'sa date d’origine reste'); assert.ok(recue.hops >= 1 && /venus de/.test(recue.source), 'de seconde main, avec sa provenance');
  // La disette finit à Adelsdorf : la fin part de là, Casselbach ne le sait pas encore
  disette.shortageDays = 0; disette.foodCoverage = 1; tick(++d);
  assert.ok(localNews(sim, 'a', d, places).some((f) => f.id.startsWith('fin:disette:a:')), 'la fin est constatée sur place');
  assert.ok(!localNews(sim, 'c', d, places).some((f) => f.id.startsWith('fin:')), 'au loin, pas encore');
  // Un habitant de Casselbach qui a appris la pénurie la garde, datée, jusqu'à la nouvelle de la fin
  const S = {}; stateOf(S); const hab = { id: 'c:hab', name: 'Hans', title: 'Paysan', fonction: 'paysan', role: 'villager' }, m = getMemory(S.dialogues, hab, ctx(d)).m;
  m.knowledge.push({ ...recue, learned: d });
  assert.equal(availableFact(m, hab, ctx(d + 20, []), 'commerce')?.id, recue.id, 'sans nouvelle, l’ancienne information reste (l’absence de nouvelle n’est pas une fin)');
  const d0 = d; while (!localNews(sim, 'c', d, places).some((f) => f.id.startsWith('fin:')) && d < d0 + 8) tick(++d);
  const fin = localNews(sim, 'c', d, places).find((f) => f.id.startsWith('fin:disette:a:')); assert.ok(fin && d > d0, 'la fin arrive à son tour, par la route');
  m.knowledge.push({ ...fin, learned: d }); assert.equal(availableFact(m, hab, ctx(d, []), 'commerce')?.id, fin.id, 'la fin reçue clôt l’ancienne nouvelle');
  // 7. Aucune conséquence en double : le réseau des nouvelles ne touche ni stocks, ni convois, ni effectifs
  assert.equal(JSON.stringify({ ...sim, dialogueNews: undefined, day: 0, economie: { ...sim.economie, day: 0, settlements: sim.economie.settlements.map((t) => t.id === 'a' ? { ...t, shortageDays: 1, foodCoverage: .6 } : t) } }), avant, 'seul sim.dialogueNews change');
  // 8. Sauvegarde et rechargement : le réseau reprend à l'identique
  const copie = JSON.parse(JSON.stringify(sim)); sim.dialogueNews = JSON.parse(JSON.stringify(sim.dialogueNews)); tick(d + 1); advanceNews(copie, d + 1, places);
  assert.equal(JSON.stringify(copie.dialogueNews), JSON.stringify(sim.dialogueNews), 'mêmes nouvelles après rechargement');
}
{ // Un camp détruit clôt la bande qui en venait ; un convoi dégagé clôt ce qu'on disait de lui
  const places = [{ id: 'a', name: 'Adelsdorf', pop: 1200 }, { id: 'b', name: 'Bergheim', pop: 1200 }];
  const sim = { day: 0, day0: 0, sectors: [{ id: 0, settlements: [{ nom: 'Adelsdorf' }] }], patrols: [], events: [{ jour: 0, secteur: 0, type: 'horde_formee', id: 'h1', origine: 'camp1', faction: 'orques' }],
    economie: { day: 0, settlements: [], convoys: [], events: [{ jour: 0, type: 'convoi_bloque', convoi: 'K1', route: 'ab' }], edges: [{ id: 'ab', a: 'a', b: 'b', length: 20000, risk: 0, closedUntil: 0 }] } };
  const all = Object.fromEntries(places.map((p, i) => [p.id, { ...p, sector: 0 }])), P = Object.values(all);
  advanceNews(sim, 0, P); sim.day = sim.economie.day = 1; sim.events.push({ jour: 1, secteur: 0, type: 'camp_detruit', id: 'camp1', faction: 'orques' }); sim.economie.events.push({ jour: 1, type: 'convoi_secouru', convoi: 'K1', localite: 'b', bien: 'grain' }); advanceNews(sim, 1, P);
  const R = sim.dialogueNews.records, camp = Object.values(R).find((r) => r.fact.ref?.evt === 'camp_detruit'), sec = Object.values(R).find((r) => r.fact.ref?.evt === 'convoi_secouru');
  assert.deepEqual(camp.fact.fins, ['evt:0:0:horde_formee:h1'], 'le camp détruit clôt la bande'); assert.deepEqual(sec.fact.fins, ['eco:0:convoi_bloque:K1'], 'le convoi dégagé clôt le blocage');
  assert.deepEqual(sim.dialogueNews.suivis, {}, 'épisodes clos : plus rien à suivre');
  assert.ok(!/\d/.test(sec.fact.detail), 'pas de chiffre : la quantité reste dans l’économie');
}

// Régression : la fin part même quand la nouvelle du début a expiré du réseau (disette, route, convoi, bande),
// atteint le PNJ éloigné qui savait le début, et survit à une sauvegarde relue en plein épisode
{
  const places = [{ id: 'a', name: 'Adelsdorf', pop: 1200 }, { id: 'b', name: 'Bergheim', pop: 1200 }, { id: 'c', name: 'Casselbach', pop: 1200 }, { id: 'd', name: 'Dornfeld', pop: 1200 }];
  const mk = () => ({ day: 0, day0: 0, sectors: [{ id: 0, settlements: [{ nom: 'Adelsdorf' }] }], patrols: [], events: [{ jour: 0, secteur: 0, type: 'horde_formee', id: 'h9', origine: 'camp9', faction: 'orques' }],
    economie: { day: 0, settlements: [{ id: 'a', shortageDays: 1, foodCoverage: .6 }, { id: 'b', shortageDays: 0, foodCoverage: 1 }, { id: 'c', shortageDays: 0, foodCoverage: 1 }], convoys: [{ status: 'route', path: [{ id: 'ab' }, { id: 'bc' }] }],
      events: [{ jour: 0, type: 'penurie', localite: 'a' }, { jour: 0, type: 'route_modifiee', route: 'ad', fermeeJusqua: 40 }, { jour: 0, type: 'convoi_bloque', convoi: 'K2', route: 'bc' }],
      edges: [{ id: 'ab', a: 'a', b: 'b', length: 20000, risk: 0, closedUntil: 0 }, { id: 'bc', a: 'b', b: 'c', length: 20000, risk: 0, closedUntil: 0 }, { id: 'ad', a: 'a', b: 'd', length: 20000, risk: 0, closedUntil: 40 }] } });
  const P = places.map((p) => ({ ...p, sector: 0 }));
  const run = (sim, d0, d1, f) => { for (let d = d0; d <= d1; d++) { sim.day = sim.economie.day = d; f?.(sim, d); advanceNews(sim, d, P); } };
  const sim = mk(); run(sim, 0, 25);
  const R = sim.dialogueNews.records;
  assert.ok(!R['eco:0:penurie:a'] && !R['eco:0:route_fermee:ad'] && !R['eco:0:convoi_bloque:K2'] && !R['evt:0:0:horde_formee:h9'], 'les nouvelles du début ont expiré du réseau');
  assert.deepEqual(Object.keys(sim.dialogueNews.suivis).sort(), ['bande:camp9', 'bande:h9', 'convoi:K2', 'disette:a', 'route:ad'], 'les épisodes ouverts restent suivis, par leurs identifiants');
  assert.ok(JSON.stringify(sim.dialogueNews.suivis).length < 1500, 'le suivi reste léger (pas de copie des nouvelles)');
  // Un habitant de Casselbach avait appris la disette au début ; il la garde
  const S = {}; stateOf(S); const hab = { id: 'c:hab2', name: 'Otto', title: 'Paysan', fonction: 'paysan', role: 'villager' }, m = getMemory(S.dialogues, hab, ctx(3)).m;
  m.knowledge.push({ id: 'eco:0:penurie:a', topic: 'commerce', day: 0, news: true, hops: 2, quality: .7, ttl: 10, source: 'des voyageurs, venus de Bergheim', detail: 'Le marché d’Adelsdorf manque de vivres.', short: 'On signale une pénurie à Adelsdorf.', learned: 3 });
  assert.equal(availableFact(m, hab, ctx(25, []), 'commerce')?.id, 'eco:0:penurie:a', 'toujours connue, datée');
  // Sauvegarde et rechargement en plein épisode
  const copie = JSON.parse(JSON.stringify(sim));
  const fin = (x, d) => { const e = x.economie; if (d === 26) { e.settlements[0].shortageDays = 0; e.settlements[0].foodCoverage = 1; e.events.push({ jour: 26, type: 'convoi_secouru', convoi: 'K2', localite: 'c', bien: 'grain' }); x.events.push({ jour: 26, secteur: 0, type: 'camp_detruit', id: 'camp9', faction: 'orques' }); } if (d === 40) e.edges[2].closedUntil = 0; };
  run(sim, 26, 32, fin); run(copie, 26, 32, fin);
  assert.equal(JSON.stringify(copie.dialogueNews), JSON.stringify(sim.dialogueNews), 'identique après rechargement');
  const F = () => Object.values(sim.dialogueNews.records).map((r) => r.fact);
  const dis = F().find((f) => f.id.startsWith('fin:disette:a:')), conv = F().find((f) => f.ref?.evt === 'convoi_secouru'), camp = F().find((f) => f.ref?.evt === 'camp_detruit');
  assert.deepEqual(dis?.fins, ['eco:0:penurie:a'], 'la fin de la disette clôt la nouvelle expirée');
  assert.deepEqual(conv?.fins, ['eco:0:convoi_bloque:K2'], 'le convoi dégagé longtemps après son blocage');
  assert.deepEqual(camp?.fins, ['evt:0:0:horde_formee:h9'], 'le camp détruit longtemps après la bande');
  // La fin de la disette arrive à Casselbach par la route et clôt ce que savait l'habitant
  const at = sim.dialogueNews.records[dis.id].at.c; assert.ok(at && at.day > 26 && at.hops >= 1, 'la fin parvient au lieu éloigné, par la route');
  const recue = localNews(sim, 'c', 32, places).find((f) => f.id === dis.id); m.knowledge.push({ ...recue, learned: 32 });
  assert.equal(availableFact(m, hab, ctx(32, []), 'commerce')?.id, dis.id, 'la fin reçue clôt l’ancienne nouvelle');
  assert.deepEqual(Object.keys(sim.dialogueNews.suivis), ['route:ad'], 'la route, encore fermée, reste suivie');
  run(sim, 33, 44, fin); run(copie, 33, 44, fin);
  assert.equal(JSON.stringify(copie.dialogueNews), JSON.stringify(sim.dialogueNews), 'identique après rechargement (route)');
  assert.deepEqual(F().find((f) => f.id.startsWith('fin:route:ad:'))?.fins, ['eco:0:route_fermee:ad'], 'la route rouverte après une longue fermeture');
  assert.deepEqual(sim.dialogueNews.suivis, {}, 'plus rien à suivre');
  // Une partie antérieure au suivi : ce qui circule encore est repris
  const vieux = mk(); run(vieux, 0, 1); delete vieux.dialogueNews.suivis; run(vieux, 2, 3); assert.ok(vieux.dialogueNews.suivis['disette:a'], 'reprise d’une sauvegarde sans suivi');
}

// 5. Une information incertaine garde son incertitude ; une crainte ne devient pas une certitude
const inc = reactions('marchand', { ...pille, hops: 2, quality: .5 }, 'rumeur');
assert.ok(inc.length && inc.every((t) => t.startsWith('Si c’est vrai, ') || ind(t)), 'au conditionnel : ' + inc[0]);
const textes = [...Object.values(PHRASES).flatMap((L) => Object.values(L).flat()), ...Object.values(PROPRES).flatMap((L) => Object.values(L)), INDIFFERENCE].flatMap((x) => [x.c, x.s, x.f]);
for (const t of textes) assert.doesNotMatch(t, /\b(va|vont|sera|seront) (manquer|monter|baisser|revenir|attaquer|arriver)\b/i, 'une crainte, pas une prédiction : ' + t);

// 6. Une réaction n'ajoute aucun fait : ni chiffre, ni nom (sauf Sigmar, et l'Empire déjà dans le fait de guerre), ni lieu
for (const t of textes) { assert.doesNotMatch(t, /\d/, t); for (const w of t.slice(1).match(/\b[A-ZÉÈ][a-zéèêàâîôûç]+/g) || []) assert.ok(['Sigmar', 'Empire'].includes(w), 'nom ajouté : ' + w + ' dans ' + t); }
assert.ok(Object.values(PROPRES).every((L) => Object.keys(L).every((k) => !/Empire/.test(L[k].c) || k === 'guerre:mauvais')), 'l’Empire seulement pour un fait de guerre');
{ // Par le moteur : la réaction reste à part du texte, le fait et le savoir du PNJ sont inchangés
  let vu = 0;
  for (const n of gens('marchand', 40)) {
    const S = {}; stateOf(S); const M = getMemory(S.dialogues, n, ctx(12)).m; M.knowledge.push({ ...pille, learned: 12 }); const k0 = JSON.stringify(M.knowledge);
    const r = answer(S.dialogues, n, ctx(12, [pille]), 'convois');
    assert.equal(JSON.stringify(M.knowledge), k0, 'aucun fait ajouté au savoir du PNJ');
    if (!r.reaction) continue; vu++;
    assert.ok(!r.text.includes(r.reaction), 'la réaction reste à part du texte (le modèle de parole ne la voit pas)'); assert.equal(r.fact.id, pille.id); assert.equal(r.fact.source, pille.source);
    assert.ok(!(S.dialogues.heard || []).some((h) => h.text.includes(r.reaction)), 'rien dans les nouvelles entendues');
  }
  assert.ok(vu > 5, 'le moteur fait réagir des marchands : ' + vu);
}

// Jamais sur un refus, une ignorance, une déformation ; méfiant, il garde ses sentiments ; pas de répétition d'un jour à l'autre ;
// une nouvelle information authentique, le même jour, donne sa propre réaction (actualisation)
{
  const n = gens('marchand').find((x) => { const m = mem(); return reactionDe({ npc: x, m, fact: pille, action: 'franc', ctx: ctx(12), V: V(x, m) }); }), m = mem(), Vn = V(n, m);
  for (const a of ['refus', 'deforme', 'ignorance']) assert.equal(reactionDe({ npc: n, m: mem(), fact: pille, action: a, ctx: ctx(12), V: Vn }), null, a);
  assert.equal(reactionDe({ npc: n, m: mem(), fact: pille, action: 'franc', ctx: ctx(12), V: Vn, humeur: 'mefiant' }), null, 'méfiant : rien');
  const r1 = reactionDe({ npc: n, m, fact: pille, action: 'franc', ctx: ctx(12), V: Vn }); assert.ok(r1);
  assert.equal(reactionDe({ npc: n, m, fact: pille, action: 'franc', ctx: ctx(12), V: Vn }), r1, 'le même jour, la même réaction');
  // 8. après sauvegarde et rechargement aussi
  const m2 = JSON.parse(JSON.stringify(m)); assert.equal(reactionDe({ npc: n, m: m2, fact: pille, action: 'franc', ctx: ctx(12), V: Vn }), r1, 'identique après rechargement');
  assert.equal(reactionDe({ npc: n, m, fact: pille, action: 'franc', ctx: ctx(13), V: Vn }), null, 'le lendemain, il ne se répète pas');
  const secours = { ...pille, id: 'eco:12:convoi_secouru:C8', ref: { ...pille.ref, evt: 'convoi_secouru' } };
  const tous = gens('marchand').map((x) => { const mm = mem(); reactionDe({ npc: x, m: mm, fact: pille, action: 'franc', ctx: ctx(12), V: V(x, mm) }); return reactionDe({ npc: x, m: mm, fact: secours, action: 'franc', ctx: ctx(12), V: V(x, mm) }); }).filter(Boolean);
  assert.ok(tous.length > 10, 'une information nouvelle, le même jour, a sa propre réaction');
}
// Pas de réaction systématique : un PNJ concerné ne réagit pas à chaque fois
const part = gens('marchand', 200).filter((x) => { const m = mem(); return reactionDe({ npc: x, m, fact: pille, action: 'franc', ctx: ctx(12), V: V(x, m) }); }).length;
assert.ok(part > 60 && part < 170, 'environ une fois sur deux : ' + part + '/200');
// La relation (B03) : après un service, il réagit plus volontiers ; la voix (B04) fixe le registre
{
  const S = {}; stateOf(S); const L = gens('marchand', 120); let fam = 0, neu = 0;
  for (const x of L) { const m = mem(), Vx = V(x, m); if (reactionDe({ npc: x, m: mem(), fact: pille, action: 'franc', ctx: ctx(12), V: Vx, humeur: 'familier' })) fam++; if (reactionDe({ npc: x, m, fact: pille, action: 'franc', ctx: ctx(12), V: Vx })) neu++; }
  assert.ok(fam > neu, 'familier après un service : ' + fam + ' contre ' + neu);
  const noble = gens('notable', 80).map((x) => { const m = mem(); return reactionDe({ npc: x, m, fact: raid, action: 'franc', ctx: ctx(12), V: V(x, m) }); }).filter(Boolean);
  assert.ok(noble.length && noble.every((t) => !/\bpas\b.*\bpas\b|^Va |Faudrait/.test(t)), 'un noble ne parle pas familier');
}
// La table militaire n'a qu'une source
assert.ok(EVENT.camp_evacue && EVENT.raid_reussi);
console.log('Réactions aux événements du monde (B05) : conformes.');

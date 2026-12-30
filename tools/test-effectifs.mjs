// Effectifs : une source par population, aucun double compte. La province vit cent jours ; chaque jour le grand livre
// doit égaler ce qui existe, patrouilles comprises, et une patrouille qui part ou rentre ne change pas le total.
import assert from 'node:assert/strict';
import { DB, registerExtension } from '../src/registry.js';
import { initProvince } from '../src/province.js';
import { initRivers } from '../src/rivers.js';
import { initPopulations, advanceTo, savePopulations, resetPopulations } from '../src/populations.js';
import { actualiserEconomie } from '../src/economie-province.js';
import { validateWorld, detaches } from '../src/strategie/monde.js';
import { bilanEffectifs, verifierEffectifs, ecartEffectifs } from '../src/effectifs.js';
import base from '../content/base.js'; import places from '../content/stirland-localites.js'; import rivers from '../content/stirland-rivieres.js';
registerExtension(base); initRivers(rivers); initProvince(places);
let n = 0; const ok = (nom, f) => { f(); n++; console.log('ok  ' + nom); };
const wb = DB.province.list.find((p) => p.id === 'wurtbad') ?? DB.province.list[0], S = initPopulations(null, { learn: false }); actualiserEconomie();
const B0 = bilanEffectifs({ province: S, localites: DB.province.list }); let departs = 0, retours = 0, maxDehors = 0, pertesPatrouille = 0;
ok('E01 au départ : chaque population a sa source, et le grand livre est juste', () => { assert.deepEqual(verifierEffectifs({ province: S }), []); assert.ok(B0.habitants.reference > 0 && B0.faune.total > 0 && B0.militaire.garnisons > 0); assert.ok(Object.keys(B0.hordes).length + Object.keys(B0.camps).length > 0); assert.ok(Object.keys(B0.souterrains).length >= 4, 'factions souterraines : ' + Object.keys(B0.souterrains)); assert.equal(B0.militaire.total, B0.militaire.garnisons + B0.militaire.patrouilles + B0.militaire.armees); });
ok('E02 cent jours : aucun double compte, jamais ; une patrouille qui part ou rentre est un transfert', () => { let avant = new Map();
  for (let d = 1; d <= 100; d++) { const empAvant = B(S).militaire.total, livreAvant = S.ledger.empire.recrutes - S.ledger.empire.morts; advanceTo(d, wb.gx, wb.gz); actualiserEconomie();
    const err = [...validateWorld(S), ...verifierEffectifs({ province: S })]; assert.deepEqual(err, [], 'jour ' + d + ' : ' + err.slice(0, 3).join(' ; '));
    const emp = B(S).militaire, livre = S.ledger.empire.recrutes - S.ledger.empire.morts; assert.equal(emp.total - empAvant, livre - livreAvant, `jour ${d} : l'effectif de l'Empire ne varie que par recrues et morts`);
    const ids = new Map((S.patrols || []).map((p) => [p.id, p.n])); for (const id of ids.keys()) if (!avant.has(id)) departs++; for (const id of avant.keys()) if (!ids.has(id)) retours++; avant = ids; maxDehors = Math.max(maxDehors, detaches(S)); for (const p of S.patrols || []) assert.ok(p.detache, 'toute patrouille nouvelle est détachée de sa garnison'); }
  assert.ok(departs >= 3 && retours >= 2, `des patrouilles sont sorties et rentrées : ${departs} départs, ${retours} retours`); assert.ok(maxDehors >= 4); });
function B(s) { return bilanEffectifs({ province: s, localites: DB.province.list }); }
ok('E03 les effectifs se relisent tels quels après sauvegarde', () => { const avant = B(S), texte = savePopulations(); resetPopulations(); const R = initPopulations(texte, { learn: false }); assert.deepEqual(ecartEffectifs(avant, B(R)), {}); assert.deepEqual(verifierEffectifs({ province: R }), []); });
ok('E04 ancienne sauvegarde : une patrouille d’avant (comptée à sa garnison) reste juste, sans création ni perte d’hommes', () => { const texte = savePopulations(); const T = JSON.parse(texte); let q = T.sectors.find((x) => x.garrison >= 12); T.patrols = [...(T.patrols || []).filter((p) => p.home !== q.id), { id: 'Pvieille', home: q.id, n: 6, edge: 0, s: 0, s0: 0, etat: 'retour', sec: q.id }]; const rendus = (JSON.parse(texte).patrols || []).filter((p) => p.home === q.id && p.detache).reduce((a, p) => a + p.n, 0); q.garrison += rendus; /* la patrouille détachée de ce secteur rentre, pour laisser la place à l'ancienne */ resetPopulations(); const R = initPopulations(JSON.stringify(T), { learn: false }), total = B(R).militaire.total; assert.deepEqual(verifierEffectifs({ province: R }), []); assert.equal(B(R).militaire.patrouillesAnciennes, 6);
  for (let d = R.day + 1, fin = R.day + 6; d <= fin; d++) { const l0 = R.ledger.empire.recrutes - R.ledger.empire.morts, t0 = B(R).militaire.total; advanceTo(d, wb.gx, wb.gz); assert.equal(B(R).militaire.total - t0, R.ledger.empire.recrutes - R.ledger.empire.morts - l0); assert.deepEqual(validateWorld(R), []); } assert.ok(!(R.patrols || []).some((p) => p.id === 'Pvieille'), 'elle est rentrée'); });
ok('E05 personnes nommées : une personne comptée dans deux lieux est signalée', () => { const D = { lieux: { a: { foyers: [{ membres: [{ pid: 'h1' }, { pid: 'h2' }] }] }, b: { foyers: [{ membres: [{ pid: 'h3' }] }] } }, route: [] }; assert.deepEqual(verifierEffectifs({ dynasties: D }), []); assert.equal(bilanEffectifs({ dynasties: D }).nommes.personnes, 3); D.lieux.b.foyers[0].membres.push({ pid: 'h1' }); assert.equal(verifierEffectifs({ dynasties: D }).length, 1); });
const B1 = B(S.day ? S : S); console.log(`\nJour 0 → jour 100 : garnisons ${B0.militaire.garnisons} → ${bilanEffectifs({ province: S }).militaire.garnisons}, patrouilles dehors au plus ${maxDehors}, ${departs} départs, ${retours} retours`);
console.log(`${n} tests réussis`);

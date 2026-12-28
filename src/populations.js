// Populations persistantes de la province : campements, hordes, détachements impériaux et hardes ne « réapparaissent »
// pas. Ils vivent dans un simulateur stratégique (src/strategie/, Gestionnaire neuronal de province v1, CC0) qui
// avance d'un jour à chaque jour de jeu : naissances, recrutement, migrations, hordes en marche, alertes et
// mobilisations de l'Empire, affrontements. Ce module construit la province du simulateur à partir du vrai Stirland
// (terrain, localités, routes, faune), et fait le lien avec le jeu :
//   - threatAt()   : la menace autour d'un point (quelle faction, quelle force), pour les rencontres ;
//   - herdFactor() : ce qu'il reste d'une espèce dans le secteur par rapport à son effectif d'origine ;
//   - playerKill() : une bête ou un ennemi tué par le joueur est retiré de sa population ;
//   - advanceTo()  : fait vivre la province jusqu'au jour donné et rend les nouvelles des environs.
import { DB } from './registry.js';
import { biomeAt, height } from './terrain.js';
import { riverNear } from './rivers.js';
import { faunaFor, SPECIES } from './fauna.js';
import { createWorld, advanceDay, applyEvent, snapshot, saveState, loadState } from './strategie/monde.js';
import WEIGHTS from './strategie/poids.js';

const CELL = 4000, SECTOR = 16000;
// Espèces suivies par le simulateur : le gibier qu'on chasse et les fauves. Le petit peuple des champs (souris,
// hérissons, écureuils…) reste réglé par la seule écologie du lieu : le suivre coûterait cher pour rien.
const TRACKED = ['cerf', 'biche', 'chevreuil', 'daim', 'sanglier', 'lievre', 'lapin', 'bouquetin', 'chamois', 'loup', 'ours', 'lynx'];
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
let S = null, origin = null, base = null; // base : effectif d'origine de chaque harde (secteur:espèce)
const HAB = { deep: 'dense_forest', forest: 'forest', edge: 'forest', plain: 'plain', field: 'field', garden: 'field', hills: 'plain', mount: 'rock', alp: 'rock', rock: 'rock', marsh: 'marsh', water: 'marsh' };

function build(seed = 2522) {
  const L = DB.province.list, x0 = Math.min(...L.map((s) => s.gx)) - 6000, z0 = Math.min(...L.map((s) => s.gz)) - 6000, x1 = Math.max(...L.map((s) => s.gx)) + 6000, z1 = Math.max(...L.map((s) => s.gz)) + 6000;
  const w = Math.ceil((x1 - x0) / CELL), h = Math.ceil((z1 - z0) / CELL), terrain = new Array(w * h), elevation = new Array(w * h); origin = { x0, z0, w, h };
  // distance aux habitations, lue sur une trame de 4 km (le calcul exact par point serait trop long au démarrage)
  const near = new Map(); for (const s of L) { const ci = Math.floor((s.gx - x0) / CELL), cj = Math.floor((s.gz - z0) / CELL); for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const k = (ci + di) + ',' + (cj + dj); if (!near.has(k)) near.set(k, []); near.get(k).push(s); } }
  const distAt = (gx, gz) => { let d = 9999; for (const s of near.get(Math.floor((gx - x0) / CELL) + ',' + Math.floor((gz - z0) / CELL)) || []) d = Math.min(d, Math.hypot(s.gx - gx, s.gz - gz) - 150); return d; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const gx = x0 + (i + 0.5) * CELL, gz = z0 + (j + 0.5) * CELL, b = biomeAt(gx, gz);
    terrain[j * w + i] = b.mount > 0.5 ? 'rock' : b.marsh > 0.5 ? 'marsh' : b.forest > 0.8 ? 'dense_forest' : b.forest > 0.5 ? 'forest' : (near.get(i + ',' + j) || []).some((s) => Math.hypot(s.gx - gx, s.gz - gz) < 3000) ? 'field' : 'plain';
    elevation[j * w + i] = Math.round(height(gx, gz, [])); }
  const settlements = L.filter((s) => !s.type).map((s) => ({ id: s.id, name: s.name, rank: s.pop < 150 ? 1 : s.pop < 500 ? 2 : s.pop < 2000 ? 3 : 4, x: Math.floor((s.gx - x0) / CELL), y: Math.floor((s.gz - z0) / CELL) }));
  const troncons = DB.province.edges.map((e, k) => { const n = Math.max(1, Math.ceil(Math.hypot(e.b.gx - e.a.gx, e.b.gz - e.a.gz) / 3000)), points = []; for (let q = 0; q <= n; q++) points.push([e.a.gx + (e.b.gx - e.a.gx) * q / n - x0, 0, e.a.gz + (e.b.gz - e.a.gz) * q / n - z0]); return { id: 'r' + k, points }; });
  // les hardes connues : une lecture de l'écologie tous les 4 km
  const zones = [];
  for (let gx = x0 + 2000; gx < x1; gx += 5000) for (let gz = z0 + 2000; gz < z1; gz += 5000) { const b = biomeAt(gx, gz), alt = height(gx, gz, []), rv = riverNear(gx, gz), dist = distAt(gx, gz);
    for (let k = 0; k < 3; k++) { const fa = faunaFor({ forest: b.forest, marsh: b.marsh, hills: b.hills, mount: b.mount, land: null, water: rv && rv.d < rv.w + 60, dist, alt, slope: b.mount > 0.3 ? 20 : 3, season: 'ete' }, hash(gx * 1e-3 + k * 7, gz * 1e-3) * 0.45, hash(gz * 1e-3, gx * 1e-3 + k)); // (trois tirages favorables : le secteur porte plusieurs espèces)
      if (fa && TRACKED.includes(fa.sp)) zones.push({ id: 'f' + zones.length, espece: fa.sp, position: [gx - x0, alt, gz - z0], groupe: fa.n + 2 }); } }
  const especes = Object.entries(SPECIES).filter(([id]) => TRACKED.includes(id)).map(([id, sp]) => ({ id, nom: DB.monsters[id]?.name || id, habitats: [...new Set(Object.keys(sp.m).map((k) => HAB[k]))], groupe: sp.g, aquatique: !!sp.dens }));
  const s = createWorld({ nom: 'Stirland', width: w, height: h, cell_m: CELL, terrain, elevation, settlements }, { troncons }, { zones }, { especes }, { seed, camps: 12, cols: Math.max(2, Math.round((x1 - x0) / SECTOR)), rows: Math.max(2, Math.round((z1 - z0) / SECTOR)), weights: WEIGHTS, learn: true });
  s.origin = origin; s.base0 = {}; for (const p of s.spots) if (p.kind === 'faune') s.base0[p.sector + ':' + p.species] = (s.base0[p.sector + ':' + p.species] || 0) + p.pop; // effectif d'origine de chaque harde
  return s;
}
function index() { base = new Map(Object.entries(S.base0 || {})); }
export function initPopulations(saved) {
  if (S) return S;
  if (saved) { try { S = loadState(saved); origin = S.origin; } catch (e) { S = null; } }
  if (!S) S = build();
  index(); return S;
}
export const populationsReady = () => !!S;
export function resetPopulations() { S = null; origin = null; base = null; }
export const savePopulations = () => (S ? saveState(S) : null);
export function sectorAt(gx, gz) { if (!S) return null; const c = Math.min(S.cols - 1, Math.max(0, Math.floor((gx - origin.x0) / (origin.w * CELL) * S.cols))), r = Math.min(S.rows - 1, Math.max(0, Math.floor((gz - origin.z0) / (origin.h * CELL) * S.rows))); return S.sectors[r * S.cols + c]; }
const live = (p) => p.pop > 0 && p.status !== 'detruit';
// Menace hostile autour d'un point : la faction la plus forte du secteur et de ses voisins, et sa force de 0 à 1
export function threatAt(gx, gz) {
  const q = sectorAt(gx, gz); if (!q) return null; const by = {};
  for (const p of S.spots) { if (!live(p) || p.kind === 'faune' || p.faction === 'empire') continue; const w = p.sector === q.id ? 1 : q.neighbors.includes(p.sector) ? 0.35 : 0; if (w) by[p.faction] = (by[p.faction] || 0) + p.pop * w * (p.kind === 'horde' ? 1.4 : 1); }
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; if (!top) return { faction: null, level: 0, security: q.security ?? 0 };
  return { faction: top[0], level: Math.min(1, top[1] / 90), security: q.security ?? 0, garrison: q.garrison };
}
// Part restante d'une espèce dans le secteur (1 : intacte ; 0 : disparue, tant qu'elle n'a pas recolonisé)
export function herdFactor(gx, gz, sp) {
  const q = sectorAt(gx, gz); if (!q) return 1; const b = base.get(q.id + ':' + sp); if (!b) return 1; // espèce non suivie ici : on laisse l'écologie décider
  let pop = 0; for (const p of S.spots) if (p.kind === 'faune' && p.sector === q.id && p.species === sp) pop += p.pop; return Math.min(1.3, pop / b);
}
const FACTION_OF = { orque: 'orques', orque_pillard: 'orques', orque_eclaireur: 'orques', troll: 'orques', troll_pillard: 'orques', gobelin: 'gobelins', gobelin_pillard: 'gobelins', gobelin_archer: 'gobelins', snotling: 'gobelins', snotling_pillard: 'gobelins', hobgobelin: 'gobelins', hobgobelin_pillard: 'gobelins', hobgobelin_eclaireur: 'gobelins',
  brigand: 'brigands', brigand_tireur: 'brigands', pillard: 'brigands', ungor: 'hommes_betes', squelette: 'morts_vivants', squelette_archer: 'morts_vivants', goule: 'morts_vivants' };
export const factionOf = (type) => FACTION_OF[type] || null;
// Le joueur a tué une bête ou un ennemi : il est retiré de sa population (la plus proche de ce genre dans le secteur)
export function playerKill(type, gx, gz) {
  const q = sectorAt(gx, gz); if (!q) return null; const f = FACTION_OF[type], near = (p) => p.sector === q.id || q.neighbors.includes(p.sector);
  const p = f ? S.spots.filter((p) => live(p) && p.faction === f && p.kind !== 'faune' && near(p)).sort((a, b) => (a.sector === q.id ? 0 : 1) - (b.sector === q.id ? 0 : 1) || (a.kind === 'horde' ? 0 : 1) - (b.kind === 'horde' ? 0 : 1))[0]
    : S.spots.find((p) => live(p) && p.kind === 'faune' && p.species === type && p.sector === q.id);
  if (!p) return null;
  try { applyEvent(S, { type: f ? 'pertes' : 'chasse', id: p.id, count: 1 }); if (f && Math.random() < 0.25) applyEvent(S, { type: 'alerte', sector: q.id, amount: 12, faction: f }); } catch (e) { return null; }
  return { id: p.id, reste: p.pop, faction: f, espece: p.species };
}
// Fait vivre la province d'un jour vers le jour donné ; rend les nouvelles des environs du joueur. À rappeler tant que
// populationsLate(day) est vrai.
const LABEL = { orques: 'orques', gobelins: 'gobelins', morts_vivants: 'morts-vivants', brigands: 'brigands', hommes_betes: 'hommes-bêtes', empire: "l'Empire" };
export function advanceTo(day, gx, gz) {
  if (!S) return []; if (S.day0 === undefined) S.day0 = day - S.day; // day0 : jour du calendrier où la simulation a commencé
  const late = day - (S.day0 + S.day); if (late < 1) return [];
  const from = S.day; advanceDay(S, 1); if (late > 40) S.day0 = day - S.day; // un jour par appel : le jeu rappelle tant qu'il y a du retard (au-delà de 40 jours, on ne rattrape pas)
  const q = sectorAt(gx, gz), news = []; if (!q) return news;
  const place = (sec) => { const t = S.sectors[sec]; return t?.settlements?.[0]?.nom ? 'près de ' + t.settlements[0].nom : 'dans les terres sauvages'; }, close = (sec) => sec === q.id || q.neighbors.includes(sec) || S.sectors[sec]?.neighbors.some((k) => q.neighbors.includes(k));
  for (const e of S.events) { if (e.jour <= from || !close(e.secteur)) continue; const f = LABEL[e.faction] || e.faction;
    if (e.type === 'horde_formee') news.push(`Une horde de ${f} s'est formée ${place(e.secteur)}.`);
    else if (e.type === 'affrontement') news.push(`On s'est battu ${place(e.secteur)}.`);
    else if (e.type === 'mobilisation_empire') news.push(`L'Empire lève un détachement ${place(e.secteur)}.`);
    else if (e.type === 'camp_detruit') news.push(`Un campement de ${f} a été détruit ${place(e.secteur)}.`);
    else if (e.type === 'raid_reussi') news.push(`Des ${f || 'pillards'} ont pillé ${place(e.secteur)}.`);
    else if (e.type === 'raid_repousse') news.push(`Un raid a été repoussé ${place(e.secteur)}.`);
    else if (e.type === 'camp_evacue') news.push(`Des ${f} ont abandonné leur campement ${place(e.secteur)}.`); }
  return [...new Set(news)].slice(-4);
}
export const populationsLate = (day) => !!S && S.day0 !== undefined && day - (S.day0 + S.day) >= 1;
export function provinceReport(gx, gz) {
  if (!S) return null; const snap = snapshot(S), q = gx === undefined ? null : sectorAt(gx, gz);
  return { jour: S.day, populations: snap.populations, groupes: snap.groupes, garnison: snap.garnison, alerte: snap.alerte, ici: q ? { secteur: q.id, menace: threatAt(gx, gz), garnison: q.garrison, hardes: Object.fromEntries(S.spots.filter((p) => p.kind === 'faune' && p.sector === q.id && p.pop > 0).map((p) => [p.species, p.pop])) } : null };
}

import { partDeMarche, marcheA } from './nuit.js';
import {lieuRemarquable} from './lieux-remarquables.js';
import {assurerGuerre,avancerGuerre,surveillerSouterrains,incursionsSouterraines} from './guerre-souterraine.js';
import {cibleLocaleRaid} from './defense-localites.js';
import {SITES_RURAUX,siteRural} from './sites-ruraux.js';
import {lieuxProches} from './territoire.js';
import {choisirCibleRurale,visitePatrouille,ruralRecord,ruralLivestockTick} from './sites-ruraux-vie.js';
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
import { REGLES as REGLES_GARNISON, planifier, composition, chevauxInitiaux, signaler, repondre } from './garnisons.js';
import { meteoA } from './weather.js';
import { biomeAt, height } from './terrain.js';
import { riverNear, FORD } from './rivers.js';
import { placesNear, allRoads } from './province.js';
import { faunaFor, SPECIES } from './fauna.js';
import { createWorld, advanceDay, dayParts, regulate, patrolReport, patrolSkirmish, patrolLoss, patrolDeath, deplacerCamp, rattacherCamp, evacuerCamp, signalSouterrain, raidSouterrain, applyEvent, snapshot, saveState, loadState } from './strategie/monde.js';
import WEIGHTS from './strategie/poids.js';

const CELL = 4000, SECTOR = 16000;
// Espèces suivies par le simulateur : le gibier qu'on chasse et les fauves. Le petit peuple des champs (souris,
// hérissons, écureuils…) reste réglé par la seule écologie du lieu : le suivre coûterait cher pour rien.
const TRACKED = ['cerf', 'biche', 'chevreuil', 'daim', 'sanglier', 'lievre', 'lapin', 'bouquetin', 'chamois', 'loup', 'ours', 'lynx'];
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
let S = null, origin = null, base = null; // base : effectif d'origine de chaque harde (secteur:espèce)
const HAB = { deep: 'dense_forest', forest: 'forest', edge: 'forest', plain: 'plain', field: 'field', garden: 'field', hills: 'plain', mount: 'rock', alp: 'rock', rock: 'rock', marsh: 'marsh', water: 'marsh' };

function build({ seed = 2522, weights = WEIGHTS, learn = false } = {}) {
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
  const s = createWorld({ nom: 'Stirland', width: w, height: h, cell_m: CELL, terrain, elevation, settlements }, { troncons }, { zones }, { especes }, { seed, camps: 12, cols: Math.max(2, Math.round((x1 - x0) / SECTOR)), rows: Math.max(2, Math.round((z1 - z0) / SECTOR)), weights, learn }); // en jeu : réseaux validés, poids figés (l'apprentissage se fait hors jeu, tools/populations.mjs)
  s.origin = origin; s.base0 = {}; for (const p of s.spots) if (p.kind === 'faune') s.base0[p.sector + ':' + p.species] = (s.base0[p.sector + ':' + p.species] || 0) + p.pop; // effectif d'origine de chaque harde
  return s;
}
function index() { base = new Map(Object.entries(S.base0 || {})); }
// opts (pour les outils hors jeu) : { seed, weights, learn }. En jeu, rien : graine fixe, poids validés, apprentissage coupé.
export function initPopulations(saved, opts) {
  if (S) return S;
  if (saved) { try { S = loadState(saved); origin = S.origin; S.learn = !!opts?.learn; } catch (e) { S = null; } }
  if (!S) S = build(opts);
  index(); assurerGuerre(S); if (!S.pos) march(); assurerEmplacements(); /* aucun campement peuplé sans emplacement, anciennes sauvegardes comprises */ return S;
}
export const provinceLisible = (texte) => { try { return !!loadState(texte); } catch (e) { return false; } }; /* se lit, et ses comptes sont justes */
export const populationsReady = () => !!S;
export const populationsState = () => S;
export function resetPopulations() { S = null; origin = null; base = null; roadCache=null;patrolRoadCache.clear(); }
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
  const q = sectorAt(gx, gz); if (!q) return 1; const b = base.get(q.id + ':' + sp); if (!b) return 1 / (1 + 0.3 * localPressure(gx, gz, sp)); // espèce non suivie ici : l'écologie décide, moins la chasse locale
  let pop = 0; for (const p of S.spots) if (p.kind === 'faune' && p.sector === q.id && p.species === sp) pop += p.pop; return Math.min(1.3, pop / b) / (1 + 0.3 * localPressure(gx, gz, sp)); // (trois prises dans le même bois : moitié moins de rencontres)
}
const FACTION_OF = { skaven: 'hommes_rats', skaven_frondeur: 'hommes_rats', skaven_esclave: 'hommes_rats', skaven_vermine: 'hommes_rats', skaven_egoutier: 'hommes_rats', skaven_assassin: 'hommes_rats', skaven_moine: 'hommes_rats', skaven_encenseur: 'hommes_rats', skaven_maitre_meute: 'hommes_rats', skaven_technomage: 'hommes_rats', skaven_tireur: 'hommes_rats', skaven_mitrailleur: 'hommes_rats', skaven_seigneur: 'hommes_rats', skaven_prophete: 'hommes_rats', rat_ogre: 'hommes_rats', zombie: 'morts_vivants', zombie_noye: 'morts_vivants', zombie_soldat: 'morts_vivants', garde_cryptes: 'morts_vivants', spectre: 'morts_vivants', necromancien: 'morts_vivants', vampire: 'morts_vivants', loup_funeste: 'morts_vivants', goule_cryptes: 'morts_vivants', goule_du_bief: 'morts_vivants', orque: 'orques', orque_pillard: 'orques', orque_eclaireur: 'orques', orque_archer: 'orques', orque_brute: 'orques', orque_chaman: 'orques', orque_chef: 'orques', troll: 'orques', troll_pillard: 'orques', troll_marais: 'orques', ogre: 'orques', ogre_boucher: 'orques', gobelin: 'gobelins', gobelin_pillard: 'gobelins', gobelin_archer: 'gobelins', gobelin_eclaireur: 'gobelins', gobelin_chaman: 'gobelins', hobgobelin_archer: 'gobelins', snotling_eclaireur: 'gobelins', snotling: 'gobelins', snotling_pillard: 'gobelins', hobgobelin: 'gobelins', hobgobelin_pillard: 'gobelins', hobgobelin_eclaireur: 'gobelins',
  brigand: 'brigands', brigand_tireur: 'brigands', pillard: 'brigands', ungor: 'hommes_betes', ungor_pillard: 'hommes_betes', gor: 'hommes_betes', bestigor: 'hommes_betes', wargor: 'hommes_betes', seigneur_betes: 'hommes_betes', chaman_hardes: 'hommes_betes', minotaure: 'hommes_betes', doombull: 'hommes_betes', centigor: 'hommes_betes', chien_chaos: 'hommes_betes', tuskgor: 'hommes_betes', razorgor: 'hommes_betes', harpie: 'hommes_betes', cygor: 'hommes_betes', ghorgon: 'hommes_betes', squelette: 'morts_vivants', squelette_archer: 'morts_vivants', goule: 'morts_vivants' };
export const factionOf = (type) => FACTION_OF[type] || null;

// ---------------------------------------------------------------------------
// Matérialisation : chaque campement a un emplacement fixe dans son secteur, chaque horde et chaque détachement un
// bivouac qui change tous les trois jours. Le terrain les construit quand le joueur s'en approche (sitesIn).
// ---------------------------------------------------------------------------
const HABITAT = { orques: (b) => b.hills > 0.4 || b.forest > 0.5 || b.mount > 0.2, gobelins: (b) => b.forest > 0.5 || b.marsh > 0.4 || b.mount > 0.2, morts_vivants: (b) => b.marsh > 0.4 || b.forest > 0.7 || b.hills > 0.5, brigands: (b) => b.forest > 0.35, hommes_betes: (b) => b.forest > 0.6 };
// Un emplacement de campement : un replat, hors des cours d'eau et des hautes montagnes, à l'écart des lieux habités et
// de tout lieu du registre territorial. Parmi les emplacements possibles, le meilleur selon la faction : son milieu, de
// l'eau à portée, et la bonne distance aux routes (les brigands les guettent, les autres s'en tiennent loin).
// niveau 0 : strict ; niveau 1 : plus près des fermes et des hameaux, faute de mieux.
const ECART = [{ bourg: 1300, lieuDit: 650, site: 70 }, { bourg: 750, lieuDit: 380, site: 45 }];
function distRoute(gx, gz) { let best = 1e9; for (const e of DB.province.edges || []) { const dx = e.b.gx - e.a.gx, dz = e.b.gz - e.a.gz, t = Math.max(0, Math.min(1, ((gx - e.a.gx) * dx + (gz - e.a.gz) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(gx - e.a.gx - t * dx, gz - e.a.gz - t * dz); if (d < best) best = d; } return best; }
function findSite(sec, seed, faction, niveau = 0, essais = 60) {
  const W = origin.w * CELL / S.cols, Hh = origin.h * CELL / S.rows, sx = origin.x0 + sec.x - W / 2, sz = origin.z0 + sec.z - Hh / 2, E = ECART[niveau] || ECART[0]; let best = null, score = -1e9;
  for (let k = 0; k < essais; k++) { const gx = sx + (0.08 + 0.84 * hash(seed * 1.31 + k, sec.id * 0.77)) * W, gz = sz + (0.08 + 0.84 * hash(sec.id * 1.93, seed * 0.57 + k)) * Hh, b = biomeAt(gx, gz);
    if (b.mount > 0.55) continue; const rv = riverNear(gx, gz); if (rv && rv.d < rv.w + 60) continue;
    if (placesNear(gx, gz, E.bourg).some((p) => Math.hypot(p.gx - gx, p.gz - gz) < (p.type && p.type !== 'castle' && p.type !== 'monastery' ? E.lieuDit : E.bourg + 400))) continue; /* loin des bourgs ; un peu moins des fermes isolées */
    if (lieuxProches(gx, gz, 140, (r) => r.source !== 'localite').some((x) => x.d < (x.lieu.r || 20) + E.site)) continue; /* jamais sur un site rural ni sur un lieu remarquable */
    const h = height(gx, gz, []); if (Math.abs(height(gx + 12, gz, []) - h) + Math.abs(height(gx, gz + 12, []) - h) > 2.6) continue; // un replat
    const dr = distRoute(gx, gz), sc = (!faction || !HABITAT[faction] || HABITAT[faction](b) ? 3 : 0) + (rv && rv.d < 900 ? 1 : 0) + (faction === 'brigands' ? (dr > 150 && dr < 1500 ? 2 : 0) : dr > 800 ? 1 : 0) + hash(gx, gz) * 0.5;
    if (sc > score) { score = sc; best = [Math.round(gx), Math.round(gz)]; if (niveau === 0 && essais <= 60 && sc >= 3) break; /* comme avant : le premier emplacement qui convient au milieu */ } }
  return best;
}
// Chaque campement peuplé doit exister quelque part. Pour ceux qui n'ont pas d'emplacement : on cherche mieux dans leur
// secteur, puis dans les secteurs voisins (le campement s'y déplace), puis on rattache ses occupants à un autre campement
// de leur camp, et ce qui reste part en horde. Les effectifs sont conservés : ni création ni disparition.
export function assurerEmplacements() { if (!S) return null; S.sites = S.sites || {}; const bilan = { places: 0, assouplis: 0, deplaces: 0, rattaches: 0, hordes: 0, combattants: 0 };
  for (const p of S.spots) { if (p.kind !== 'camp' || !(p.pop > 0) || Array.isArray(S.sites[p.id])) continue; const seed = p.id.length * 31 + (+p.id.replace(/\D/g, '') || 0), f = p.faction === 'empire' ? null : p.faction, sec = S.sectors[p.sector], n = p.pop; let at = null;
    if ((at = findSite(sec, seed, f, 0, 240))) bilan.places++; else if ((at = findSite(sec, seed, f, 1, 240))) bilan.assouplis++;
    else { for (const niveau of [0, 1]) { for (const v of sec.neighbors) { at = findSite(S.sectors[v], seed, f, niveau, 240); if (at) { deplacerCamp(S, p.id, v); bilan.deplaces++; break; } } if (at) break; } }
    if (at) { S.sites[p.id] = at; p.depuis = S.day; /* B06 : jour d'installation à cet emplacement */ bilan.combattants += n; continue; }
    S.sites[p.id] = null; for (const c of S.spots.filter((q) => q !== p && q.kind === 'camp' && q.faction === p.faction && q.status !== 'detruit' && Array.isArray(S.sites[q.id]) && q.capacity > q.pop).sort((a, b) => (a.sector === p.sector ? 0 : 1) - (b.sector === p.sector ? 0 : 1) || (b.capacity - b.pop) - (a.capacity - a.pop))) { if (!(p.pop > 0)) break; if (rattacherCamp(S, p.id, c.id)) bilan.rattaches++; }
    if (p.pop > 0) { evacuerCamp(S, p.id); bilan.hordes++; } bilan.combattants += n; }
  if (bilan.combattants) siteDay = -1; /* l'index des emplacements est à refaire ; une horde née ici prend la route à la prochaine marche */ return bilan; }
let siteIndex = null, siteDay = -1;
function sites() {
  if (siteIndex && siteDay === S.day) return siteIndex; siteDay = S.day; siteIndex = new Map(); S.sites = S.sites || {};
  for (const p of S.spots) { if (p.kind !== 'camp') continue; const camp = true; // (hordes et détachements : voir march et groupsNear)
    const key = camp ? p.id : p.id + ':' + Math.floor(S.day / 3); let at = S.sites[key];
    if (at === undefined) { at = findSite(S.sectors[p.sector], camp ? p.id.length * 31 + (+p.id.replace(/\D/g, '') || 0) : (+p.id.replace(/\D/g, '') || 0) * 7 + Math.floor(S.day / 3), p.faction === 'empire' ? null : p.faction) || null; S.sites[key] = at; if (camp && at) p.depuis = S.day; /* B06 : jour d'installation (absent d'une ancienne sauvegarde : installé de longue date) */ if (!camp) for (const k of Object.keys(S.sites)) if (k.startsWith(p.id + ':') && k !== key) delete S.sites[k]; }
    if (!at) continue; const ck = Math.floor(at[0] / 96) + ',' + Math.floor(at[1] / 96);
    if (!siteIndex.has(ck)) siteIndex.set(ck, []); siteIndex.get(ck).push({ id: p.id, kind: p.kind, faction: p.faction, pop: p.pop, status: p.status, gx: at[0], gz: at[1], cap: p.capacity }); }
  return siteIndex;
}
// Campements, bivouacs de hordes et de détachements dont le centre tombe dans la parcelle [gx0, gx0 + 96[ × [gz0, gz0 + 96[
export function sitesIn(gx0, gz0) { return S ? sites().get(Math.floor(gx0 / 96) + ',' + Math.floor(gz0 / 96)) || [] : []; }
export const tousLesCamps = () => (S ? [...sites().values()].flat() : []); /* tous les campements (sites fixes) : pour le registre territorial */
export function sitesNear(gx, gz, r) { if (!S) return []; const out = []; for (const l of sites().values()) for (const s of l) if (Math.hypot(s.gx - gx, s.gz - gz) < r) out.push(s); return out; }
// Un défenseur tué au campement (ou un guerrier de la horde) est retiré de CE groupe
export function playerKillSpot(id) { const p = S && S.spots.find((q) => q.id === id); if (!p || !live(p)) return null; try { applyEvent(S, { type: 'pertes', id, count: 1 }); if (Math.random() < 0.3) applyEvent(S, { type: 'alerte', sector: p.sector, amount: 10, faction: p.faction }); } catch (e) { return null; } siteDay = -1; return { id, reste: p.pop, faction: p.faction }; }
// Le joueur incendie un campement vidé de ses défenseurs : il est détruit pour de bon
export function destroyCamp(id) { const p = S && S.spots.find((q) => q.id === id); if (!p || p.kind !== 'camp' || p.status === 'detruit') return false; try { applyEvent(S, { type: 'detruire_camp', id }); } catch (e) { return false; } siteDay = -1; return true; }

// ---------------------------------------------------------------------------
// Hordes et détachements en mouvement. Le simulateur dit dans quel secteur est un groupe ; ici il a une position, une
// destination et une allure. Chaque jour il avance vers sa destination : le bivouac qu'il s'est choisi dans son
// secteur ou, s'il vient de changer de secteur, un replat du nouveau (pour un détachement impérial : les abords de la
// localité principale). Arrivé, il bivouaque et change de place tous les trois jours. La marche est en ligne droite :
// rivières et montagnes ne la détournent pas encore.
// ---------------------------------------------------------------------------
// Itinéraires : chaque faction a ses terrains. Le trajet est cherché sur une trame de 500 m, au moindre effort pour
// la faction ; une rivière profonde ne se passe qu'à un pont (là où une route la franchit), une rivière guéable
// partout. Ponts, gués et cols deviennent ainsi les passages obligés. L'effort d'un pas : sa longueur × le facteur
// du terrain (0,7 excellent · 1 bon · 1,5 moyen · 2,6 mauvais).
const RC = 500, T_ROUTE = 0, T_PLAINE = 1, T_FORET = 2, T_MARAIS = 3, T_MONT = 4, T_EAU = 9;
export const MOVE = { empire: [0.7, 1, 1.5, 2.6, 2.6], orques: [1, 0.7, 1, 1.5, 1.5], gobelins: [1.5, 1.5, 0.7, 1, 1], hommes_betes: [1.5, 1.5, 0.7, 1.5, 1.5], brigands: [1, 1.5, 0.7, 2.6, 2.6], morts_vivants: [1, 1, 1, 0.7, 1.5] };
let roadCells = null; const cellT = new Map(), ckey = (i, j) => i * 100003 + j;
function terrainAt(i, j) { const k = ckey(i, j); let t = cellT.get(k); if (t !== undefined) return t;
  if (!roadCells) { roadCells = new Set(); for (const pts of allRoads()) for (const q of pts) roadCells.add(ckey(Math.floor(q[0] / RC), Math.floor(q[1] / RC))); }
  const cx = (i + 0.5) * RC, cz = (j + 0.5) * RC, road = roadCells.has(k); let deep = false;
  for (const [ox, oz] of [[0, 0], [-170, -170], [170, -170], [-170, 170], [170, 170]]) { const rv = riverNear(cx + ox, cz + oz); if (rv && rv.w > FORD && rv.d < rv.w + 90) { deep = true; break; } }
  if (deep && !road) t = T_EAU; else if (road) t = T_ROUTE; else { const b = biomeAt(cx, cz); t = b.mount > 0.4 ? T_MONT : b.marsh > 0.5 ? T_MARAIS : b.forest > 0.5 ? T_FORET : T_PLAINE; }
  cellT.set(k, t); return t; }
export const terrainName = (gx, gz) => ['route', 'plaine', 'forêt', 'marais', 'montagne'][terrainAt(Math.floor(gx / RC), Math.floor(gz / RC))] || 'rivière';
// Trajet de (x0, z0) à (x1, z1) pour une faction : suite de points, ou null s'il n'y a pas de passage (rivière sans pont)
export function routeFor(faction, x0, z0, x1, z1) {
  const W = MOVE[faction] || MOVE.orques, si = Math.floor(x0 / RC), sj = Math.floor(z0 / RC), gi = Math.floor(x1 / RC), gj = Math.floor(z1 / RC); if (si === gi && sj === gj) return [[x1, z1]];
  const mg = 16, i0 = Math.min(si, gi) - mg, j0 = Math.min(sj, gj) - mg, w = Math.abs(gi - si) + 2 * mg + 1, h = Math.abs(gj - sj) + 2 * mg + 1; if (w * h > 60000) return null;
  const g = new Float32Array(w * h).fill(1e9), prev = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h), idx = (i, j) => (j - j0) * w + (i - i0), start = idx(si, sj), goal = idx(gi, gj), heap = [[0, start]]; g[start] = 0;
  const push = (f, n) => { heap.push([f, n]); let q = heap.length - 1; while (q > 0) { const u = (q - 1) >> 1; if (heap[u][0] <= heap[q][0]) break; [heap[u], heap[q]] = [heap[q], heap[u]]; q = u; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let q = 0; for (;;) { let m = q; const l = 2 * q + 1, r2 = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r2 < heap.length && heap[r2][0] < heap[m][0]) m = r2; if (m === q) break; [heap[m], heap[q]] = [heap[q], heap[m]]; q = m; } } return top; };
  while (heap.length) { const [, n] = pop(); if (done[n]) continue; done[n] = 1; if (n === goal) break; const i = n % w + i0, j = Math.floor(n / w) + j0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < i0 || nj < j0 || ni >= i0 + w || nj >= j0 + h) continue; const m = idx(ni, nj); if (done[m]) continue;
      const t = terrainAt(ni, nj); if (t === T_EAU && m !== goal) continue; const c = g[n] + (di && dj ? 1.4142 : 1) * (t === T_EAU ? 1 : W[t]); if (c < g[m]) { g[m] = c; prev[m] = n; push(c + Math.hypot(ni - gi, nj - gj) * 0.7, m); } } }
  if (prev[goal] < 0) return null; const out = [[x1, z1]]; for (let n = prev[goal]; n >= 0 && n !== start; n = prev[n]) out.push([(n % w + i0 + 0.5) * RC, (Math.floor(n / w) + j0 + 0.5) * RC]); return out.reverse();
}
const PACE = { orques: 10000, gobelins: 8000, brigands: 11000, hommes_betes: 12000, morts_vivants: 6000, empire: 16000 }; // mètres par jour
const num = (id) => +String(id).replace(/\D/g, '') || 0;
function goal(p) { const q = S.sectors[p.sector];const local=DB.province.byId?.[p.localTarget];if(local&&sectorAt(local.gx,local.gz)?.id===p.sector)return [local.gx+260,local.gz+180];const rural=p.ruralTarget&&siteRural(p.ruralTarget);if(rural&&sectorAt(rural.gx,rural.gz)?.id===p.sector)return [rural.rx,rural.rz];
  if (p.faction === 'empire' && q.settlements[0]) { const s = DB.province.byId?.[q.settlements[0].id] || DB.province.list.find((x) => x.id === q.settlements[0].id); if (s) return [s.gx + 260, s.gz + 180]; }
  return findSite(q, num(p.id) * 7 + Math.floor(S.day / 3), p.faction === 'empire' ? null : p.faction) || [origin.x0 + q.x, origin.z0 + q.z]; }
const mobiles = () => S.spots.filter((p) => (p.kind === 'horde' || p.kind === 'armee') && live(p));
function march(list = mobiles(), now, last = true) { S.pos = S.pos || {};
  for (const p of list) { let m = S.pos[p.id]; if (m) { m.t0 = now; m.j = (S.day0 ?? 0) + S.day; } /* j : le jour du calendrier pour lequel ce pas est fait */
    if (!m) { const g = goal(p); m = S.pos[p.id] = { x: g[0], z: g[1], px: g[0], pz: g[1], tx: g[0], tz: g[1], sec: p.sector, since: S.day, t0: now, j: (S.day0 ?? 0) + S.day }; continue; }
    m.px = m.x; m.pz = m.z;
    const ordreChange=(m.ruralTarget||null)!==(p.ruralTarget||null)||(m.localTarget||null)!==(p.localTarget||null);m.ruralTarget=p.ruralTarget||null;m.localTarget=p.localTarget||null;
    if (ordreChange || m.sec !== p.sector || !m.path || (m.pi >= m.path.length && S.day - m.since >= 3)) { const g = goal(p); m.tx = g[0]; m.tz = g[1]; m.sec = p.sector; m.since = S.day; m.path = routeFor(p.faction, m.x, m.z, g[0], g[1]); m.pi = 0;
      if (!m.path) { m.path = []; m.bloque = true; } else m.bloque = false; } // pas de passage : le groupe reste sur sa rive jusqu'au prochain ordre
    let budget = PACE[p.faction] || 9000; const W = MOVE[p.faction] || MOVE.orques;
    while (budget > 0 && m.pi < m.path.length) { const q = m.path[m.pi], L = Math.hypot(q[0] - m.x, q[1] - m.z), t = terrainAt(Math.floor(q[0] / RC), Math.floor(q[1] / RC)), cost = L * (t === T_EAU ? 1 : W[t]);
      if (cost <= budget) { m.x = q[0]; m.z = q[1]; m.pi++; budget -= cost; } else { m.x += (q[0] - m.x) * budget / cost; m.z += (q[1] - m.z) * budget / cost; budget = 0; } } }
  if (last) { const alive = new Set(mobiles().map((q) => q.id)); for (const k of Object.keys(S.pos)) if (!alive.has(k)) delete S.pos[k]; } }
// ---------------------------------------------------------------------------
// Patrouilles. Une garnison d'au moins douze hommes envoie de temps en temps une patrouille de quatre à douze soldats
// (un huitième de son effectif) sur une route qui part de sa localité : elle va jusqu'à la localité voisine, y passe la
// nuit et revient. Les hommes restent comptés dans la garnison : ils en sortent et y rentrent. Elle part plus souvent
// quand le secteur est en alerte ou en crise, et de préférence vers le voisin le plus menacé.
// Ce qu'elle fait : la route qu'elle parcourt devient plus sûre ; elle signale au commandement les bandes qu'elle
// aperçoit ; elle accroche une bande plus faible qu'elle (un ou deux tués) et peut y laisser un homme.
// ---------------------------------------------------------------------------
const PATROL_PACE = 20000; let roadCache = null, patrolRoadCache=new Map();
function roadOf(i) { if (!roadCache) roadCache = new Map(); let c = roadCache.get(i); if (!c) { const pts = allRoads()[i] || [], cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); c = { pts, cum, len: cum[cum.length - 1] || 0 }; roadCache.set(i, c); } return c; }
const ruralByEdge=new Map();for(const s of SITES_RURAUX){const k=s.id.split(':')[1];if(!ruralByEdge.has(k))ruralByEdge.set(k,[]);ruralByEdge.get(k).push(s)}
function arretRural(i,day){const e=DB.province.edges[i],list=ruralByEdge.get(e.a.id+'>'+e.b.id)||[];if(!list.length)return null;
 const candidates=list.filter(s=>{const r=ruralRecord(S,s.id);return !r||day-(r.patrolDay??-100)>3});
 return candidates.sort((a,b)=>(ruralRecord(S,b.id)?.damage||0)-(ruralRecord(S,a.id)?.damage||0)||hash(day,b.gx)-hash(day,a.gx))[0]?.id||null}
export function detourPatrouille(road,site){if(!site||road.pts.length<2)return road;let k=0,dist=Infinity;for(let i=0;i<road.pts.length;i++){const p=road.pts[i],d=Math.hypot(p[0]-site.rx,p[1]-site.rz);if(d<dist){dist=d;k=i}}if(dist>60)return road;
 const d=Math.hypot(site.rx-site.gx,site.rz-site.gz)||1,at=[site.gx+(site.rx-site.gx)*16/d,site.gz+(site.rz-site.gz)*16/d],roadpt=road.pts[k],pts=[...road.pts.slice(0,k+1),at,roadpt,...road.pts.slice(k+1)],cum=[0];for(let j=1;j<pts.length;j++)cum.push(cum[j-1]+Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]));return {pts,cum,len:cum.at(-1),visit:cum[k+1]}}
function routePatrouille(pt){const road=roadOf(pt.edge);if(!pt.ruralStop)return road;const k=pt.edge+':'+pt.ruralStop;if(!patrolRoadCache.has(k)){if(patrolRoadCache.size>1000)patrolRoadCache.clear();patrolRoadCache.set(k,detourPatrouille(road,siteRural(pt.ruralStop)))}return patrolRoadCache.get(k)}
function along(i, s, pt=null) { const c = pt?routePatrouille(pt):roadOf(i); if (!c.pts.length) return null; s = Math.max(0, Math.min(c.len, s)); let k = 1; while (k < c.cum.length - 1 && c.cum[k] < s) k++; const a = c.pts[k - 1], b = c.pts[k], l = c.cum[k] - c.cum[k - 1] || 1, t = (s - c.cum[k - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, b[0] - a[0], b[1] - a[1]]; }
// --- Garnisons et patrouilles (A14). Chaque sortie vient d'une garnison réelle, a une mission, un chemin, une heure de départ
// et de retour ; ses hommes (et ses chevaux) quittent la garnison au départ et la réintègrent au retour, moins les pertes.
// Rien n'est créé : garnisons.js décide de ce que l'effectif du jour permet. Une garnison trop faible ne sort pas.
const classeVoie = (e) => e.tier || (e.cls === 'grande' ? 'grande' : e.cls === 'route' ? 'route' : 'chemin');
function montures(q) { if (q.chevaux === undefined) { const rang = Math.max(0, ...q.settlements.map((a) => a.rank || 0)); q.chevaux = chevauxInitiaux(rang, q.garrison); q.montes = q.chevaux; } return q; } /* anciennes sauvegardes : écurie déduite du lieu, une fois */
function rentrer(pt) { const q = S.sectors[pt.home]; if (pt.n > 0 && q && pt.detache) { /* une patrouille d'avant les détachements était restée comptée à sa garnison : rien à rendre */ q.garrison += pt.n; if (pt.monte) { q.chevaux = (q.chevaux || 0) + Math.min(pt.chevaux || 0, pt.n); } } pt.n = 0; pt.etat = 'rentree'; } /* un transfert, pas une création ; un cheval perdu ne revient pas */
function rencontres(pt, at) { const q = sectorAt(at[0], at[1]); pt.sec = q.id; q.security = Math.min(1, (q.security ?? 0.75) + 0.02);
  for (const g of S.spots) { if (g.sector !== q.id || g.kind === 'faune' || g.faction === 'empire' || !live(g)) continue; patrolReport(S, q.id, 10 + Math.min(20, g.pop / 3), g.faction); /* signalement : ce que la patrouille a vu, rien de plus */
    const m = S.pos?.[g.id]; if (g.kind === 'horde' && m && Math.hypot(m.x - at[0], m.z - at[1]) < 2500) { if (g.pop <= pt.n * 2) patrolSkirmish(S, g.id, 1 + (hash(S.day, pt.n) < 0.4 ? 1 : 0)); if (hash(S.day * 1.7, g.pop) < (g.pop > pt.n * 2 ? 0.5 : 0.2)) { const lost = patrolDeath(S, Math.min(pt.n, g.pop > pt.n * 3 ? pt.n : 1)); pt.n -= lost; pt.pertes = (pt.pertes || 0) + lost; if (pt.monte) { pt.chevaux = Math.max(0, (pt.chevaux || 0) - lost); const q0 = S.sectors[pt.home]; if (q0) q0.montes = Math.max(0, (q0.montes || 0) - lost); } } } } }
function alertes(jour) { const A = (S.alertes = S.alertes || { liste: [], vus: {} }), out = [];
  for (const e of S.events) { if (e.jour !== S.day || !/^raid_(reussi|repousse)$/.test(e.type)) continue; const cle = e.jour + ':' + e.type + ':' + (e.id ?? '') + ':' + (e.localite ?? e.rural ?? e.secteur); if (A.vus[cle]) continue; A.vus[cle] = 1;
    const qe = S.sectors[e.secteur]; if (!qe) continue; const cand = [qe, ...qe.neighbors.map((i) => S.sectors[i])].filter((q) => q && q.settlements.length && q.garrison >= 6).sort((a, b) => (a === qe ? -1 : b === qe ? 1 : Math.hypot(a.x - qe.x, a.z - qe.z) - Math.hypot(b.x - qe.x, b.z - qe.z)))[0];
    const temoin = e.type === 'raid_repousse' || hash(e.jour * 3.1 + e.secteur, (e.id ?? 1) * 1.7) < 0.7, dist = cand ? Math.max(1500, Math.hypot(cand.x - qe.x, cand.z - qe.z) * 1.3 + 2500) : 0; /* un pillage sans survivant reste inconnu ; sans garnison à portée, personne à prévenir */
    const f = signaler(A, { id: 'I' + cle, jour, minute: 120, lieu: e.localite ?? e.rural ?? null, secteur: e.secteur, gravite: e.localite ? 4 : 3, temoin: temoin && !!cand, moyen: 'messager', distance: dist, monte: false, terrain: 'route', duree: 240, civils: e.localite ? 0.9 : 0.5, strategie: 0.3 }); f.garnison = cand ? cand.id : null; f.horde = e.id ?? null; if (f.connu) out.push(f); }
  for (const f of out) { const q = montures(S.sectors[f.garnison]), dehors = S.patrols.filter((pt) => pt.home === q.id && pt.depart !== undefined && pt.n > 0 && !pt.detournee).map((pt) => ({ id: pt.id, n: pt.n, monte: pt.monte }));
    const R = repondre([f], { effectif: q.garrison, montes: Math.min(q.montes || 0, q.garrison), chevaux: q.chevaux || 0, patrouilles: dehors }), d = R.decisions[0]; if (!d || !d.envoyes) continue;
    for (const id of d.detournees) { const pt = S.patrols.find((x) => x.id === id); if (pt) { pt.detournee = f.id; pt.mission = 'détournée vers une alerte'; } } /* détournées : les mêmes hommes, pas de nouveaux */
    if (d.deLaReserve > 0) { q.garrison -= d.deLaReserve; if (d.monte) q.chevaux -= d.deLaReserve; S.patrols.push({ id: 'U' + S.day + '_' + q.id + '_' + S.patrols.length, home: q.id, detache: true, de: q.settlements[0].nom, vers: f.lieu || 'le lieu de l’alerte', n: d.deLaReserve, type: 'intervention', nom: 'intervention', monte: d.monte, chevaux: d.monte ? d.deLaReserve : 0, composition: composition({ type: d.deLaReserve >= 8 ? 'lourde' : 'pedestre', n: d.deLaReserve, monte: d.monte }), mission: 'secours', alerte: f.id, cible: [S.sectors[f.secteur].x, S.sectors[f.secteur].z], origine: [q.x, q.z], depart: jour * 1440 + d.depart, arrivee: jour * 1440 + d.arrivee, retour: jour * 1440 + d.arrivee + (d.arrivee - d.depart) + 60, j: jour, etat: 'service', sec: q.id }); }
    const qe = S.sectors[f.secteur]; if (d.tropTard) { f.etat = 'trop tard'; patrolReport(S, f.secteur, 12, null); } /* on constate : les pillards sont partis */ else { f.etat = 'secouru'; qe.security = Math.min(1, (qe.security ?? 0.5) + 0.04); const h = S.spots.find((g) => g.id === f.horde && live(g)); if (h) patrolSkirmish(S, h.id, 1 + Math.floor(d.envoyes / 6)); } }
  if (A.liste.length > 60) A.liste.splice(0, A.liste.length - 60); const ks = Object.keys(A.vus); if (ks.length > 400) for (const k of ks.slice(0, ks.length - 400)) delete A.vus[k]; }
function patrols(now) { const L = (S.patrols = S.patrols || []), E = DB.province.edges, byId = Object.fromEntries(DB.province.list.map((s) => [s.id, s])), jour = (S.day0 ?? 0) + S.day;
  /* 1. les sorties de la veille sont rentrées : ce qu'elles ont vu au bout de leur chemin, leurs pertes, puis retour des survivants */
  for (const pt of L) { if (pt.depart === undefined) { rentrer(pt); continue; } /* ancienne patrouille d'une sauvegarde : elle rentre */
    if (pt.etat !== 'service') continue; if (pt.edge !== undefined) { const route = routePatrouille(pt), at = along(pt.edge, pt.rev ? route.len - pt.rayon : pt.rayon, pt); if (at) rencontres(pt, at); const visit = pt.rev ? route.len - route.visit : route.visit; if (Number.isFinite(visit) && visit <= pt.rayon) visitePatrouille(S, pt.ruralStop, S.day, pt.id); const q0 = S.sectors[pt.home]; if (q0) (q0.passages ||= {})[pt.edge] = S.day; }
    rentrer(pt); }
  S.patrols = L.filter((pt) => pt.etat !== 'rentree');
  /* 2. le plan du jour de chaque garnison */
  for (const q of S.sectors) { if (!q.settlements.length || q.garrison <= 0) continue; montures(q); const place = byId[q.settlements[0].id]; if (!place) continue; const rang = Math.max(0, ...q.settlements.map((a) => a.rank || 0));
    const w = meteoA(jour * 1440 + 600, place.gx, place.gz, {}), chemins = [], siege = (q.alert || 0) >= 40 || !!q.siege;
    E.forEach((e, i) => { if (e.a !== place && e.b !== place) return; const o = e.a === place ? e.b : e.a, len = roadOf(i).len; if (len < 600) return; const oq = sectorAt(o.gx, o.gz); chemins.push({ id: i, classe: classeVoie(e), longueur: len, rev: e.b === place, vers: o.name, menace: Math.min(1, (oq?.alert || 0) / 20 + (oq?.crise || 0)), attente: S.day - (q.passages?.[i] ?? S.day - 7), sensible: (oq?.crise || 0) > 0.2 ? 1 : 0 }); });
    if (rang >= 3 && chemins.length) chemins.push({ ...chemins.slice().sort((a, b) => b.longueur - a.longueur)[0], id: 'ville', urbain: true, longueur: 800, ville: true });
    const P = planifier({ effectif: q.garrison, montes: Math.min(q.montes || 0, q.garrison), chevaux: q.chevaux || 0 }, chemins, { siege, tempete: w.vent.force > REGLES_GARNISON.suspension.tempete, pluie: w.precipitation > REGLES_GARNISON.suspension.pluie }); q.service = { jour: S.day, ...P.disponibilite, dehors: 0 };
    P.missions.forEach((m, k) => { const c = chemins.find((x) => x.id === m.chemin), edge = c.ville ? chemins.find((x) => !x.urbain && x.vers === c.vers).id : c.id; q.garrison -= m.n; if (m.monte) q.chevaux -= m.n; q.service.dehors += m.n; /* les hommes quittent la garnison : jamais comptés aux deux endroits */
      const depart = jour * 1440 + (8 + k) * 60; S.patrols.push({ id: 'P' + S.day + '_' + q.id + '_' + k, home: q.id, detache: true, de: place.name, vers: c.vers, n: m.n, edge, ruralStop: m.type === 'municipale' ? null : arretRural(edge, S.day), rev: c.rev, rayon: m.rayon, type: m.type, nom: m.nom, monte: m.monte, chevaux: m.monte ? m.n : 0, composition: m.composition, mission: m.type === 'municipale' ? 'ronde en ville' : 'surveillance de la route de ' + c.vers, priorite: m.priorite, depart, retour: depart + Math.round(m.duree * 60), j: jour, etat: 'service', sec: q.id }); }); }
  /* 3. les alertes reçues dans la journée et ce que les réserves permettent */
  alertes(jour); }
// Position d'une patrouille en service à l'instant now : elle va au bout de son rayon et revient ; hors de ses heures elle est en garnison
function ouEstLaPatrouille(pt, now) { const f = now === undefined ? 0.5 : (now - pt.depart) / ((pt.retour - pt.depart) || 1); if (f <= 0 || f >= 1) return null;
  if (pt.edge === undefined) { const fa = Math.min(1, (now - pt.depart) / ((pt.arrivee - pt.depart) || 1)), back = now > pt.arrivee + 60 ? Math.min(1, (now - pt.arrivee - 60) / ((pt.retour - pt.arrivee - 60) || 1)) : 0, t = fa * (1 - back), x = pt.origine[0] + (pt.cible[0] - pt.origine[0]) * t, z = pt.origine[1] + (pt.cible[1] - pt.origine[1]) * t; return { at: [x, z, (pt.cible[0] - pt.origine[0]) * (back ? -1 : 1), (pt.cible[1] - pt.origine[1]) * (back ? -1 : 1)], retour: back > 0, halte: fa >= 1 && !back }; } /* intervention : droit vers le lieu de l'alerte */
  const len = routePatrouille(pt).len, s = Math.min(len, pt.rayon) * (1 - Math.abs(2 * f - 1)), at = along(pt.edge, pt.rev ? len - s : s, pt); if (!at) return null; const sg = (f > 0.5 ? -1 : 1) * (pt.rev ? -1 : 1); return { at: [at[0], at[1], at[2] * sg, at[3] * sg], retour: f > 0.5, halte: Math.abs(f - 0.5) < 0.04 }; }
const STATE = { repli: 'repli', migrer: 'migration', objectif_hostile: 'raid', regroupement: 'regroupement' };
// Groupes mobiles à moins de r mètres ; frac : part de la journée écoulée (0 à 1), pour une position continue
// now : heure du jeu en minutes ; chaque groupe a parcouru sa journée de marche 24 h après son dernier calcul. Sans now : positions d'arrivée.
export function groupsNear(gx, gz, r, now) { if (!S || !S.pos) return []; const out = []; const jourCourant = (S.day0 ?? 0) + S.day; /* chaque groupe note le jour du calendrier pour lequel son pas a été fait (j) : il le parcourt ce jour-là, à ses heures de marche (nuit.js) ; tant que son pas du jour n'est pas calculé, il reste où la veille l'a laissé */
  for (const p of S.spots) { const m = S.pos[p.id]; if (!m || !live(p)) continue; const frac = now === undefined || m.t0 === undefined ? 1 : partDeMarche((m.j ?? jourCourant) * 1440, now, p.faction), x = m.px + (m.x - m.px) * frac, z = m.pz + (m.z - m.pz) * frac; if (Math.hypot(x - gx, z - gz) > r) continue;
    const enRoute = now === undefined || marcheA(now / 60, p.faction), moving = Math.hypot(m.x - m.px, m.z - m.pz) > 30 && enRoute && frac < 1, act = p.memoire?.derniere_action; /* hors de ses heures de marche, la bande est au repos là où elle est */
    out.push({ id: p.id, kind: p.kind, faction: p.faction, pop: p.pop, terrain: terrainName(x, z), bloque: !!m.bloque, gx: x, gz: z, dx: m.x - m.px, dz: m.z - m.pz, moving, cible:siteRural(p.ruralTarget)?.name||DB.province.byId?.[p.localTarget]?.name, etat: (p.ruralTarget||p.localTarget)?'raid':p.age < 2 ? 'formation' : moving ? (STATE[act] === 'repli' ? 'repli' : STATE[act] === 'migration' ? 'migration' : 'marche') : STATE[act] === 'raid' && S.sectors[p.sector].settlements.length ? 'raid' : 'bivouac', vers: S.sectors[m.sec]?.settlements?.[0]?.nom || null }); }
  for (const pt of S.patrols || []) { if (pt.depart !== undefined) { if (pt.n <= 0) continue; const P = ouEstLaPatrouille(pt, now); if (!P || Math.hypot(P.at[0] - gx, P.at[1] - gz) > r) continue; out.push({ id: pt.id, kind: 'patrouille', faction: 'empire', pop: pt.n, gx: P.at[0], gz: P.at[1], dx: P.at[2], dz: P.at[3], moving: !P.halte, etat: P.halte ? 'halte' : P.retour ? 'retour' : 'marche', de: pt.de, vers: pt.vers, visite: siteRural(pt.ruralStop)?.name, terrain: 'route', type: pt.nom, monte: !!pt.monte, composition: pt.composition, mission: pt.mission, retourPrevu: pt.retour }); continue; }
    const frac = now === undefined || pt.t0 === undefined ? 1 : partDeMarche((pt.j ?? jourCourant) * 1440, now, 'empire'), /* la patrouille marche de jour et bivouaque la nuit */ len = routePatrouille(pt).len, s = pt.s0 + Math.sign(pt.s - pt.s0) * Math.min(Math.abs(pt.s - pt.s0), PATROL_PACE * frac), at = along(pt.edge, pt.rev ? len - s : s,pt);
    if (!at || Math.hypot(at[0] - gx, at[1] - gz) > r) continue;
    const sg = (pt.etat === 'retour' ? -1 : 1) * (pt.rev ? -1 : 1); out.push({ id: pt.id, kind: 'patrouille', faction: 'empire', pop: pt.n, gx: at[0], gz: at[1], dx: at[2] * sg, dz: at[3] * sg, moving: Math.abs(pt.s - pt.s0) > PATROL_PACE * frac && (now === undefined || marcheA(now / 60, 'empire')), etat: pt.etat === 'halte' || (now !== undefined && !marcheA(now / 60, 'empire')) ? 'bivouac' : pt.etat === 'retour' ? 'retour' : 'marche', de: pt.de, vers: pt.vers, visite:siteRural(pt.ruralStop)?.name, terrain: 'route' }); }
  return out; }
// Une patrouille demandée par la compagnie à une autorité (lot 4) : la garde signale et accroche la bande ; la simulation décide des pertes.
export function demanderPatrouille(spot, force = 30, sector = null) { const p = S && S.spots.find((q) => q.id === spot); if (!p || !live(p)) return 0; const sec = sector ?? p.sector; patrolReport(S, sec, Math.min(60, force), p.faction); return patrolSkirmish(S, p.id, Math.max(1, Math.round(force / 6))); }
export const patrolCount = () => (S?.patrols || []).length;
// État militaire lisible par le jeu et les essais : garnisons (effectif, écurie, service du jour), patrouilles, alertes
export const etatMilitaire = () => (S ? { jour: S.day, garnisons: S.sectors.filter((q) => q.settlements.length).map((q) => ({ secteur: q.id, lieu: q.settlements[0].nom, rang: Math.max(0, ...q.settlements.map((a) => a.rank || 0)), effectif: q.garrison, chevaux: q.chevaux ?? null, montes: q.montes ?? null, service: q.service || null })), patrouilles: (S.patrols || []).map((pt) => ({ ...pt })), alertes: (S.alertes?.liste || []).map((f) => ({ ...f })) } : null);

// ---------------------------------------------------------------------------
// Échelle locale : la chasse pèse d'abord sur le bois où elle a lieu. Chaque case de 2 km garde le compte des prises
// par espèce ; il s'efface de 3 % par jour (le gibier revient des cases voisines tant que la harde du secteur vit).
// ---------------------------------------------------------------------------
const lkey = (gx, gz, sp) => Math.floor(gx / 2000) + ',' + Math.floor(gz / 2000) + ':' + sp;
function localPressure(gx, gz, sp) { const e = S.local?.[lkey(gx, gz, sp)]; return e ? e.k * Math.pow(0.97, S.day - e.day) : 0; }
function addPressure(gx, gz, sp) { S.local = S.local || {}; const k = lkey(gx, gz, sp); S.local[k] = { k: localPressure(gx, gz, sp) + 1, day: S.day }; }
// Le joueur a tué une bête ou un ennemi : il est retiré de sa population (la plus proche de ce genre dans le secteur)
export function playerKill(type, gx, gz) {
  const q = sectorAt(gx, gz); if (!q) return null; const f = FACTION_OF[type]; if (!f) addPressure(gx, gz, type); const near = (p) => p.sector === q.id || q.neighbors.includes(p.sector);
  const p = f ? S.spots.filter((p) => live(p) && p.faction === f && p.kind !== 'faune' && near(p)).sort((a, b) => (a.sector === q.id ? 0 : 1) - (b.sector === q.id ? 0 : 1) || (a.kind === 'horde' ? 0 : 1) - (b.kind === 'horde' ? 0 : 1))[0]
    : S.spots.find((p) => live(p) && p.kind === 'faune' && p.species === type && p.sector === q.id);
  if (!p) return null;
  try { applyEvent(S, { type: f ? 'pertes' : 'chasse', id: p.id, count: 1 }); if (f && Math.random() < 0.25) applyEvent(S, { type: 'alerte', sector: q.id, amount: 12, faction: f }); } catch (e) { return null; }
  return { id: p.id, reste: p.pop, faction: f, espece: p.species };
}
// Fait vivre la province d'un jour vers le jour donné ; rend les nouvelles des environs du joueur. À rappeler tant que
// populationsLate(day) est vrai.
const LABEL = { hommes_rats:'hommes-rats', orques: 'orques', gobelins: 'gobelins', morts_vivants: 'morts-vivants', brigands: 'brigands', hommes_betes: 'hommes-bêtes', empire: "l'Empire" };
// La journée de la province, en étapes. Faites d'une traite, elles coûtent près d'un dixième de seconde ; le jeu les
// étale donc sur la journée (une étape à la fois, à des heures différentes), et les outils les enchaînent.
//   1. le simulateur avance d'un jour   2. pressions démographiques   3. marche des groupes, par paquets de douze
//   4. influence territoriale           5. nouvelles des environs (la dernière étape rend la liste)
export function daySteps(day, gx, gz, now, actifSousSol=null) {
  if (!S) return []; if (S.day0 === undefined) S.day0 = day - S.day; // day0 : jour du calendrier où la simulation a commencé
  const late = day - (S.day0 + S.day); if (late < 1) return [];
  let from = 0, before; const parts = dayParts(S), steps = [() => { from = S.day; before = controlAt(gx, gz)?.dominant; parts[0](); if (late > 40) S.day0 = day - S.day; }, ...parts.slice(1), () => { regulate(S);assurerEmplacements();ruralLivestockTick(S,S.day);for(const p of mobiles()){p.ruralTarget=null;p.localTarget=null;}for(const evt of S.events)if(evt.jour===S.day&&['raid_reussi','raid_repousse'].includes(evt.type)){const site=choisirCibleRurale(S,evt,sectorAt),p=S.spots.find(p=>p.id===evt.id&&p.kind==='horde');if(site){if(p){p.ruralTarget=site.id;p.localTarget=null;}}else{const id=cibleLocaleRaid(S,evt,S.economie?.settlements?.filter(t=>sectorAt(t.x,t.z)?.id===evt.secteur));if(p){p.localTarget=id;p.ruralTarget=null;}}} }]; // (au-delà de 40 jours de retard, on ne rattrape pas)
  const n = Math.max(1, Math.ceil(mobiles().length / 12) + 1); for (let k = 0; k < n; k++) steps.push(() => { const l = mobiles(); march(l.slice(k * 12, k === n - 1 ? undefined : (k + 1) * 12), now, k === n - 1); });
  steps.push(() => { patrols(now); });
  steps.push(() => { influence(); });
  steps.push(() => {const w=assurerGuerre(S),active=typeof actifSousSol==='function'?actifSousSol():actifSousSol;if(avancerGuerre(w,S.day,undefined,active)){surveillerSouterrains(w,sectorAt,(sec,amount,f)=>signalSouterrain(S,sec,amount,f));if(S.economie)incursionsSouterraines(w,id=>{const loc=lieuRemarquable(id),p=DB.province.byId?.[loc?.proche];if(!loc||!p||!S.economie.settlements.some(t=>t.id===p.id))return null;const q=sectorAt(p.gx,p.gz);if(!q)return null;return {id:p.id,secteur:q.id,garrison:q.garrison,distance:Math.hypot(p.gx-loc.gx,p.gz-loc.gz)};},e=>raidSouterrain(S,e),undefined,active);}});
  steps.push(() => {
    const q = sectorAt(gx, gz), news = []; if (!q) return news;
    const place = (sec) => { const t = S.sectors[sec]; return t?.settlements?.[0]?.nom ? 'près de ' + t.settlements[0].nom : 'dans les terres sauvages'; }, close = (sec) => sec === q.id || q.neighbors.includes(sec) || S.sectors[sec]?.neighbors.some((k) => q.neighbors.includes(k));
    for (const e of S.events) { if (e.jour <= from || !close(e.secteur)) continue; const f = LABEL[e.faction] || e.faction;
      if (e.type === 'horde_formee') news.push(`Une horde de ${f} s'est formée ${place(e.secteur)}.`);
      else if (e.type === 'affrontement') news.push(`On s'est battu ${place(e.secteur)}.`);
      else if (e.type === 'mobilisation_empire') news.push(`L'Empire lève un détachement ${place(e.secteur)}.`);
      else if (e.type === 'escarmouche') news.push(`Une patrouille a accroché des ${f} ${place(e.secteur)}.`);
    else if (e.type === 'camp_detruit') news.push(`Un campement de ${f} a été détruit ${place(e.secteur)}.`);
      else if (e.type === 'raid_reussi') news.push(`Des ${f || 'pillards'} ont pillé ${siteRural(e.rural)?.name||DB.province.byId?.[e.localite]?.name||place(e.secteur)}.`);
      else if (e.type === 'raid_repousse') news.push(`Un raid a été repoussé ${siteRural(e.rural)?.name?"près de "+siteRural(e.rural).name:DB.province.byId?.[e.localite]?.name?"à "+DB.province.byId[e.localite].name:place(e.secteur)}.`);
      else if (e.type === 'camp_evacue') news.push(`Des ${f} ont abandonné leur campement ${place(e.secteur)}.`); }
    const now = controlAt(gx, gz); if (now && now.dominant !== before && before !== undefined && now.dominant) news.push(now.dominant === 'empire' ? "L'Empire reprend la main sur ce canton." : `Les ${LABEL[now.dominant] || now.dominant} pèsent désormais plus que l'Empire dans ce canton.`);
    return [...new Set(news)].slice(-4); });
  return steps;
}
// Fait vivre la province d'un jour vers le jour donné, d'une traite ; rend les nouvelles des environs du joueur. À rappeler
// tant que populationsLate(day) est vrai.
export function advanceTo(day, gx, gz, now) { let news = []; for (const s of daySteps(day, gx, gz, now)) { const r = s(); if (Array.isArray(r)) news = r; } return news; }

// ---------------------------------------------------------------------------
// Influence territoriale. Un secteur a un propriétaire officiel (l'Empire) et, pour chaque faction, une influence qui
// monte avec sa présence (campements, hordes, garnison, détachements ; un tiers chez les voisins) et s'efface de 3 % par
// jour. La faction dominante est celle qui pèse le plus ; elle « tient » le secteur si elle pèse la moitié du total.
// ---------------------------------------------------------------------------
function influence() { const I = (S.influence = S.influence || {}), add = (sec, f, v) => { const o = (I[sec] = I[sec] || {}); o[f] = (o[f] || 0) + v; };
  for (const o of Object.values(I)) for (const f in o) { o[f] *= 0.97; if (o[f] < 0.05) delete o[f]; }
  for (const q of S.sectors) if (q.garrison) { add(q.id, 'empire', q.garrison * 0.03); for (const n of q.neighbors) add(n, 'empire', q.garrison * 0.006); }
  for (const p of S.spots) { if (p.kind === 'faune' || !live(p)) continue; const v = p.pop * (p.kind === 'camp' ? 0.03 : 0.045); add(p.sector, p.faction, v); for (const n of S.sectors[p.sector].neighbors) add(n, p.faction, v / 3); } }
export function controlAt(gx, gz) { const q = sectorAt(gx, gz); if (!q) return null; const o = S.influence?.[q.id] || {}, tot = Object.values(o).reduce((a, b) => a + b, 0), top = Object.entries(o).sort((a, b) => b[1] - a[1])[0];
  return { secteur: q.id, officiel: 'empire', dominant: top ? top[0] : null, tenu: !!top && top[1] > tot * 0.5 && tot > 1, influence: Object.fromEntries(Object.entries(o).map(([f, v]) => [f, Math.round(v / (tot || 1) * 100)])), securite: +(q.security ?? 0).toFixed(2), economie: q.economy, vivres: +(q.food ?? 0).toFixed(2), crise: +(q.crise ?? 0).toFixed(2), garnison: q.garrison, routes: q.roadNeighbors.length }; }
export const populationsLate = (day) => !!S && S.day0 !== undefined && day - (S.day0 + S.day) >= 1;
export function provinceReport(gx, gz) {
  if (!S) return null; const snap = snapshot(S), q = gx === undefined ? null : sectorAt(gx, gz);
  return { jour: S.day, populations: snap.populations, groupes: snap.groupes, garnison: snap.garnison, alerte: snap.alerte, ici: q ? { secteur: q.id, territoire: controlAt(gx, gz), menace: threatAt(gx, gz), garnison: q.garrison, hardes: Object.fromEntries(S.spots.filter((p) => p.kind === 'faune' && p.sector === q.id && p.pop > 0).map((p) => [p.species, p.pop])) } : null };
}

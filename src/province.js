// La province entière : localités et lieux-dits, routes, diligences, et plan de chaque lieu.
//
// Échelle : tout est à 1/2. Les distances de l'Atlas (1 unité de carte = 83,5 milles) sont divisées
// par deux, les populations aussi. Un lieu n'existe en 3D que lorsqu'on s'en approche : son plan est
// alors tiré de son nom (toujours le même) et de sa population. Les zones écrites à la main
// (Leicheberg…) sont conservées comme cœur du bourg, et complétées jusqu'à la bonne taille.
import { DB } from './registry.js';
import { generateInteriors } from './interiors.js';
import { biomeName, biomeAt, height } from './terrain.js';
import { riverNear, toMeters, toLonLat, FORD, RIVERS } from './rivers.js';
import { SCALE } from './scale.js';
import { composition, milieuDe } from './habitat-rural.js';
import { jobsFor } from './people.js';
import { genererFoyers, appliquer, AN0 } from './foyers.js';
import ROUTES from '../content/stirland-routes.js'; // tracés des routes, calculés d'avance par tools/tracer-routes.mjs
export { SCALE };

const LOT = 11; // pas d'une parcelle bâtie, en mètres

export const settlement = (id) => DB.province.byId[id];
export const gamePop = (s) => Math.max(4, Math.round(s.pop * SCALE));
export function distKm(a, b) { return Math.hypot(a.gx - b.gx, a.gz - b.gz) / 1000; }
// Habitants par bâtiment : fermes au village, maisons à étages et à plusieurs foyers en ville
export const perBuilding = (pop) => (pop < 500 ? 5 : pop < 2000 ? 8 : pop < 5000 ? 15 : 20);
export const MAX_BUILDINGS = 700; // garde-fou : aucune ville du Stirland n'atteint ce nombre
export const buildingCount = (s) => Math.max(2, Math.min(MAX_BUILDINGS, Math.round(gamePop(s) / perBuilding(gamePop(s)))));
const TYPES = { farm: 'Ferme isolée', hamlet: 'Hameau', mill: 'Moulin', monastery: 'Monastère', castle: 'Château' };
// Catégorie d'une agglomération d'après son nombre de bâtiments
export const SIZES = [[15, 'Hameau'], [30, 'Petit village'], [60, 'Grand village'], [120, 'Bourg'], [250, 'Petite ville'], [500, 'Grande ville'], [1e9, 'Capitale']];
export const kindOf = (s) => TYPES[s.type] || SIZES.find(([max]) => buildingCount(s) <= max)[1];
export const isTown = (s) => !s.type && gamePop(s) >= 1000;
export const zoneOf = (s) => s.zone || 'bourg:' + s.id;

const rngOf = (str) => { let a = 2166136261; for (const c of str) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296; };
const pick = (R, l) => l[Math.floor(R() * l.length)];

import { TIRAGES } from './noms.js';
const FIRST = TIRAGES.province.prenom, LAST = TIRAGES.province.famille; /* les noms viennent de la source unique (noms.js) */
const INNS = ['Le Sanglier Noir', 'La Charrue', 'Le Cerf Blanc', 'Au Tonneau Percé', 'Le Corbeau', 'La Rose du Stir', 'Le Chariot', 'Le Marteau et la Chope', 'Les Trois Épis', 'Le Vieux Bac', 'La Lanterne', 'Le Loup Gris'];
const HAM_A = ['Brun', 'Eich', 'Stein', 'Wald', 'Hasel', 'Moor', 'Kalt', 'Roth', 'Linden', 'Erlen', 'Birken', 'Krähen', 'Wolfs', 'Dachs', 'Ober', 'Nieder', 'Alt', 'Neu'];
const HAM_B = ['dorf', 'bach', 'hof', 'feld', 'au', 'rode', 'weiler', 'brunn', 'hain', 'stedt'];
const SAINTS = ['saint Ottokar', 'sainte Elsbeth', 'saint Helmut', 'sainte Clothilde', 'saint Anselme', 'sainte Griselda', 'saint Werner'];

// --------------------------------------------------------------------------- Mise en place
const CELL = 2000, grid = new Map(), gkey = (gx, gz) => Math.floor(gx / CELL) + ',' + Math.floor(gz / CELL);
export function placesNear(gx, gz, r) {
  const out = [], n = Math.ceil(r / CELL);
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) for (const p of grid.get(gkey(gx + i * CELL, gz + j * CELL)) || []) if (Math.hypot(p.gx - gx, p.gz - gz) < r + 400) out.push(p);
  return out;
}
export function nearestPlace(gx, gz) {
  let best = null, bd = 1e12;
  for (const p of placesNear(gx, gz, 6000)) { const d = Math.hypot(p.gx - gx, p.gz - gz); if (d < bd) { bd = d; best = p; } }
  return best ? { s: best, d: bd } : null;
}

// Pays voisins du Stirland et direction de leur frontière (est, sud). Une extension de province ajoute les siens.
export const NEIGHBOURS = [
  { id: 'reikland', name: 'Reikland', article: 'du', dir: [-1, -0.25] }, { id: 'talabecland', name: 'Talabecland', article: 'du', dir: [-0.2, -1] },
  { id: 'ostermark', name: 'Ostermark', article: "de l'", dir: [0.7, -1] }, { id: 'sylvanie', name: 'Sylvanie', article: 'de', dir: [1, 0.15] },
  { id: 'moot', name: 'Moot', article: 'du', dir: [-0.15, 1] }, { id: 'averland', name: 'Averland', article: "de l'", dir: [-0.7, 1] }, { id: 'wissenland', name: 'Wissenland', article: 'du', dir: [-1, 0.8] },
];
export function initProvince(rows) {
  const list = rows.map(([id, name, lon, lat, pop]) => ({ id, name, lon, lat, pop }));
  const authored = new Set(Object.values(DB.zones).filter((z) => z.kind === 'outdoor').map((z) => z.settlement || z.place));
  // Un lieu ne se bâtit pas dans une rivière : on l'écarte sur la berge
  const ashore = (s, room) => { const r = riverNear(s.gx, s.gz); if (!r || r.d >= r.w + room) return; const d = r.d || 1, k = (r.w + room - r.d) / d; s.gx += (s.gx - r.px || 1) * k; s.gz += (s.gz - r.pz) * k; [s.lon, s.lat] = toLonLat(s.gx, s.gz); };
  for (const s of list) { [s.gx, s.gz] = toMeters(s.lon, s.lat); ashore(s, authored.has(s.id) ? 190 : 90); } // position absolue en mètres (est, sud)
  // Lieux-dits autour des localités : fermes isolées, hameaux, moulins, monastères
  const ids = new Set(list.map((s) => s.id)), all = [...list];
  let abbeys = 0;
  for (const s of list) {
    const R = rngOf('lieux:' + s.id), pop = gamePop(s), n = pop < 100 ? (R() < 0.45 ? 1 : 0) : pop < 500 ? 1 + (R() < 0.5 ? 1 : 0) : pop < 2500 ? 2 + Math.floor(R() * 2) : 4;
    for (let k = 0; k < n; k++) {
      const t = R(), type = k === 0 && pop >= 1000 ? 'castle' : t < 0.42 ? 'farm' : t < 0.7 ? 'hamlet' : t < 0.93 || abbeys >= 16 ? (t < 0.93 ? 'mill' : 'farm') : 'monastery';
      let gx, gz, ok = false;
      for (let tries = 0; tries < 5 && !ok; tries++) {
        const a = R() * Math.PI * 2, d = 1300 + R() * 4200;
        gx = s.gx + Math.cos(a) * d; gz = s.gz + Math.sin(a) * d;
        ok = !all.some((o) => Math.abs(o.gx - gx) < 1100 && Math.abs(o.gz - gz) < 1100);
      }
      if (!ok) continue;
      if (type === 'monastery') abbeys++;
      const last = pick(R, LAST);
      const name = type === 'castle' ? `Château de ${s.name}` : type === 'farm' ? `Ferme ${last}` : type === 'mill' ? `Moulin ${last}` : type === 'monastery' ? `Abbaye de ${pick(R, SAINTS)}` : pick(R, HAM_A) + pick(R, HAM_B);
      let id = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (ids.has(id)) id += '-' + s.id; if (ids.has(id)) continue;
      ids.add(id);
      const p = { id, name, type, parent: s.id, gx, gz, lon: 0, lat: 0, pop: 2 * (type === 'castle' ? 40 + Math.floor(R() * 30) : type === 'farm' ? 6 + Math.floor(R() * 8) : type === 'mill' ? 8 : type === 'monastery' ? 22 + Math.floor(R() * 20) : 14 + Math.floor(R() * 26)) };
      [p.lon, p.lat] = toLonLat(gx, gz); ashore(p, 70);
      all.push(p);
    }
  }
  // Portes de la province : au bout d'une grande route, vers chaque pays voisin, un poste-frontière. C'est le point
  // de raccord prévu pour les provinces à venir : une extension y branche ses propres routes (voir extensions/README.md).
  const gates = [];
  for (const nb of NEIGHBOURS) {
    const cand = list.filter((s) => gamePop(s) >= 250).sort((a, b) => (b.gx * nb.dir[0] + b.gz * nb.dir[1]) - (a.gx * nb.dir[0] + a.gz * nb.dir[1]))[0]; if (!cand) continue;
    const l = Math.hypot(nb.dir[0], nb.dir[1]), id = 'porte-' + nb.id; if (ids.has(id)) continue; ids.add(id);
    const p = { id, name: `Poste-frontière ${nb.article} ${nb.name}`, type: 'hamlet', parent: cand.id, gx: cand.gx + nb.dir[0] / l * 4200, gz: cand.gz + nb.dir[1] / l * 4200, lon: 0, lat: 0, pop: 2 * 14, gate: { to: nb.id, name: nb.name, article: nb.article, from: cand.id } };
    [p.lon, p.lat] = toLonLat(p.gx, p.gz); ashore(p, 90); all.push(p); gates.push(p);
  }
  DB.province = { list: all, byId: Object.fromEntries(all.map((s) => [s.id, s])), edges: [], adj: new Map(), coach: [], gates };
  grid.clear();
  for (const p of all) { const k = gkey(p.gx, p.gz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  for (const [zid, z] of Object.entries(DB.zones)) { // zones écrites à la main rattachées à une localité
    const s = DB.province.byId[z.settlement || z.place];
    if (s && z.kind === 'outdoor') { s.zone = zid; z.settlement = s.id; }
  }
  buildRoads(list, all); initPorts();
}

// --------------------------------------------------------------------------- Routes
// Chemins : chaque lieu-dit rejoint sa localité. Routes : arbre couvrant des localités, plus les
// deux voisines les plus proches. Grandes routes : les trajets entre villes, que suit la diligence.
export const LOOP = { ratio: 1.5, max: 40 }; // détour toléré entre bourgs importants, et nombre de liaisons directes ajoutées au plus
function buildRoads(towns, all) {
  const P = DB.province, edge = new Map();
  const add = (a, b, cls) => {
    const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id; if (edge.has(k)) return edge.get(k);
    const e = { a, b, km: distKm(a, b), cls }; edge.set(k, e); P.edges.push(e);
    for (const [u, v] of [[a, b], [b, a]]) { if (!P.adj.has(u.id)) P.adj.set(u.id, []); P.adj.get(u.id).push({ to: v, e }); }
    return e;
  };
  // Distance « ressentie » entre deux lieux : la ligne droite, alourdie par les milieux traversés et les rivières à
  // franchir. Choisir les liaisons d'après elle évite de relier deux bourgs à travers un marais ou trois rivières
  // quand un voisin est plus commode. (Les longueurs réelles viennent ensuite du tracé.)
  const feltCache = new Map();
  const felt = (a, b) => { const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id; let v = feltCache.get(k); if (v !== undefined) return v;
    const L = Math.hypot(b.gx - a.gx, b.gz - a.gz), n = Math.max(2, Math.ceil(L / 300)); let c = 0, wet = false, cross = 0;
    for (let i = 1; i < n; i++) { const x = a.gx + (b.gx - a.gx) * i / n, z = a.gz + (b.gz - a.gz) * i / n, bm = biomeAt(x, z), r = riverNear(x, z), w = !!(r && r.w > FORD && r.d < r.w + 150); if (w && !wet) cross++; wet = w;
      c += COST.plaine + bm.hills * (COST.collines - 1) + (bm.forest > 0.85 ? COST.foretDense - 1 : bm.forest * (COST.foret - 1)) + bm.marsh * (COST.marais - 1); }
    v = distKm(a, b) * (c / (n - 1)) + cross * 6; feltCache.set(k, v); return v; };
  const mst = (nodes, fn, dist = distKm) => { // Prim
    const inT = new Set([nodes[0]]), best = new Map(nodes.slice(1).map((n) => [n, { d: dist(n, nodes[0]), from: nodes[0] }]));
    while (best.size) {
      let pickN = null, bd = 1e9; for (const [n, v] of best) if (v.d < bd) { bd = v.d; pickN = n; }
      fn(best.get(pickN).from, pickN); best.delete(pickN); inT.add(pickN);
      for (const [n, v] of best) { const d = dist(n, pickN); if (d < v.d) { v.d = d; v.from = pickN; } }
    }
  };
  const knn = (nodes, k, max, fn, dist = distKm) => { for (const a of nodes) nodes.filter((b) => b !== a && distKm(a, b) < max).map((b) => ({ b, d: dist(a, b) })).sort((x, y) => x.d - y.d).slice(0, k).forEach((o) => fn(a, o.b)); };
  mst(towns, (a, b) => add(a, b, 'route'), felt);
  knn(towns, 2, 30, (a, b) => add(a, b, 'route'), felt);
  // Liaisons directes : entre deux bourgs importants et proches, si le réseau impose plus d'une fois et demie la
  // distance à vol d'oiseau, on ouvre une route. (Idée du générateur routier fourni : « boucles ».)
  { const major = towns.filter((s) => gamePop(s) >= 300), cand = [];
    for (const a of major) { const r = routes(a, 1e9); for (const b of major) { if (b.id <= a.id) continue; const d = distKm(a, b); if (d > (gamePop(a) >= 800 && gamePop(b) >= 800 ? 110 : 40) || d < 2) continue; const net = r.get(b.id)?.km ?? 1e9; if (net / d > LOOP.ratio) cand.push({ a, b, d, gain: net / d }); } }
    cand.sort((x, y) => y.gain - x.gain); let n = 0;
    for (const c of cand) { if (n >= LOOP.max) break; const now = routes(c.a, 1e9).get(c.b.id)?.km ?? 1e9; if (now / c.d > LOOP.ratio) { add(c.a, c.b, 'route'); n++; } } }
  for (const p of all) if (p.parent) add(p, P.byId[p.parent], p.gate ? 'route' : 'chemin');
  const big = towns.filter(isTown), lines = new Map();
  const link = (a, b) => { const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id; if (!lines.has(k)) lines.set(k, [a, b]); };
  mst(big, link); knn(big, 2, 120, link);
  for (const [a, b] of lines.values()) {
    const r = routes(a, 1e9, (e) => e.cls !== 'chemin').get(b.id); if (!r) continue;
    for (const e of r.edges) e.cls = 'grande';
    // Étapes de la ligne : les lieux traversés, et un relais tous les 18 km environ, dans le village le plus proche
    const places = [a]; for (const e of r.edges) places.push(e.a === places[places.length - 1] ? e.b : e.a);
    const cum = [0]; r.edges.forEach((e, i) => cum.push(cum[i] + e.km));
    const stops = []; for (let mark = 18; mark < r.km - 8; mark += 18) { let bi = -1, bd = 1e9; for (let i = 1; i < places.length - 1; i++) { const d = Math.abs(cum[i] - mark); if (d < bd && d < 8 && !stops.includes(i)) { bd = d; bi = i; } } if (bi > 0) { stops.push(bi); places[bi].relay = true; } }
    const h = rngOf('ligne:' + a.id + b.id)(), first = 5 + Math.floor(h * 3);
    P.coach.push({ id: a.id + '>' + b.id, a, b, km: r.km, edges: r.edges, places, stops: stops.sort((x, y) => x - y), departs: [first, first + 4, first + 8] }); // chaque ligne a ses heures
  }
  traffic();
}
// Plus courts chemins par la route depuis `from`, jusqu'à maxKm : id → { km, edges }
export function routes(from, maxKm = 1e9, allow = () => true) {
  const P = DB.province, out = new Map([[from.id, { km: 0, edges: [] }]]), todo = [from];
  while (todo.length) {
    todo.sort((a, b) => out.get(b.id).km - out.get(a.id).km);
    const u = todo.pop(), cu = out.get(u.id);
    for (const { to, e } of P.adj.get(u.id) || []) {
      if (!allow(e)) continue;
      const km = cu.km + e.km; if (km > maxKm) continue;
      const old = out.get(to.id);
      if (!old || km < old.km - 1e-9) { out.set(to.id, { km, edges: [...cu.edges, e] }); if (!todo.includes(to)) todo.push(to); }
    }
  }
  return out;
}
export const REACH_KM = 45; // portée d'une étape à pied
// Voyage à pied : 4 km/h, 10 h de marche par jour, une ration par jour entamé
export function journey(a, b) {
  const r = routes(a, 400).get(b.id); // distance réellement parcourue sur la route, et allure selon l'état des voies (5 km/h sur bonne route)
  const km = r ? r.edges.reduce((t, e) => t + roadKm(e), 0) : distKm(a, b) * 1.3, hours = r ? r.edges.reduce((t, e) => t + roadKm(e) / (5 * STATES[stateOf(e)] * (tierOf(e) === 'sentier' ? 0.85 : 1)), 0) : km / 4, days = Math.ceil(hours / 10);
  return { km, hours, days, minutes: Math.round((hours + Math.floor(hours / 10) * 14) * 60), rations: days };
}
// Diligences au départ d'une ville : 8 km/h, repas et relais compris dans le prix
export const COACH = { kmh: 10, perKm: 0.45, relayKm: 18, relayMin: 15, speed: 15 }; // allure et prix en jeu, relais ; speed : mètres par seconde réelle pendant le trajet (trois fois la marche)
// ---------------------------------------------------------------------------
// Réseau fluvial. Un bourg au bord d'une rivière navigable (demi-largeur de 6 m et plus) a un port : s.port.
// Les ports d'une même rivière sont reliés par bateau ; on descend le courant deux fois plus vite qu'on ne le remonte.
// ---------------------------------------------------------------------------
export const BOAT = { downKmh: 8, upKmh: 4, perKm: 0.3, speedDown: 16, speedUp: 9, reach: 4 }; // allures en jeu, prix, mètres par seconde réelle, nombre d'escales proposées
function initPorts() {
  const P = DB.province; P.ports = [];
  for (const s of P.list) {
    if (s.type) continue; const r = riverNear(s.gx, s.gz); if (!r || r.w < 6 || r.d > 320) continue;
    let best = null; RIVERS.forEach((rv, ri) => { if (rv.name !== r.name) return; rv.pts.forEach((q, i) => { const d = Math.hypot(q[0] - r.px, q[1] - r.pz); if (!best || d < best.d) best = { d, ri, i }; }); });
    if (!best) continue;
    s.port = { river: r.name, ri: best.ri, i: best.i }; P.ports.push(s);
  }
}
const riverKm = (ri, i, j) => { const p = RIVERS[ri].pts; let d = 0; for (let k = Math.min(i, j); k < Math.max(i, j); k++) d += Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]); return d / 1000; };
// Bateaux au départ d'un port : les escales voisines sur la même rivière, vers l'aval et vers l'amont
export function boatLines(s) {
  if (!s?.port) return [];
  const same = DB.province.ports.filter((o) => o !== s && o.port.ri === s.port.ri).sort((a, b) => a.port.i - b.port.i), out = [];
  const down = same.filter((o) => o.port.i > s.port.i).slice(0, BOAT.reach), up = same.filter((o) => o.port.i < s.port.i).slice(-BOAT.reach).reverse();
  for (const [list, dn] of [[down, true], [up, false]]) for (const o of list) { const km = riverKm(s.port.ri, s.port.i, o.port.i); out.push({ to: o, km, down: dn, river: s.port.river, price: Math.max(2, Math.round(km * BOAT.perKm * (dn ? 1 : 1.4))), minutes: Math.round(km / (dn ? BOAT.downKmh : BOAT.upKmh) * 60), from: s }); }
  return out;
}
// Trajet d'un bateau, au fil de la rivière, en mètres absolus
export function boatPath(line) { const p = RIVERS[line.from.port.ri].pts, a = line.from.port.i, b = line.to.port.i; return a < b ? p.slice(a, b + 1) : p.slice(b, a + 1).reverse(); }
// Ce qu'un lieu produit et envoie sur les routes, selon son pays
export function produceOf(s) { const b = biomeName(s.gx, s.gz); return isTown(s) ? 'des draps et des outils' : b === 'forest' ? 'du bois de charpente' : b === 'hills' ? (rngOf('eco:' + s.id)() < 0.5 ? 'de la pierre de taille' : 'du minerai de fer') : b === 'marsh' ? 'de la tourbe et du poisson fumé' : 'du blé et de la bière'; }

// Diligences qu'on peut prendre en ce lieu : aux deux bouts d'une ligne et à ses relais. Pour chaque destination
// (terminus ou relais), la distance réelle, le prix, la durée, les heures de passage ici, et le trajet à suivre.
export function coachLines(s) {
  const out = [];
  for (const l of DB.province.coach) {
    const i0 = l.places.indexOf(s); if (i0 < 0 || (i0 !== 0 && i0 !== l.places.length - 1 && !l.stops.includes(i0))) continue;
    const km = (i, j) => { let t = 0; for (let k = Math.min(i, j); k < Math.max(i, j); k++) t += roadKm(l.edges[k]); return t; };
    const mins = (d) => Math.round(d / COACH.kmh * 60 + Math.floor(d / COACH.relayKm) * COACH.relayMin);
    for (const j of [0, ...l.stops, l.places.length - 1]) {
      if (j === i0) continue;
      const d = km(i0, j), fwd = j > i0, fromEnd = fwd ? km(0, i0) : km(i0, l.places.length - 1), off = mins(fromEnd) / 60; // la voiture part du bout de ligne aux heures dites
      const between = l.stops.filter((k) => (fwd ? k > i0 && k < j : k < i0 && k > j)).map((k) => l.places[k]);
      out.push({ line: l, to: l.places[j], km: d, price: Math.max(3, Math.round(d * COACH.perKm)), minutes: mins(d), relays: between.length, relayPlaces: fwd ? between : between.reverse(), departs: l.departs.map((h) => +(h + off).toFixed(2)).filter((h) => h < 21),
        edges: fwd ? l.edges.slice(i0, j) : l.edges.slice(j, i0).reverse(), from: s });
    }
  }
  return out.filter((o, i) => out.findIndex((p) => p.to === o.to) === i);
}
// Tracé d'un trajet en diligence, en mètres absolus : la suite des routes, dans le sens de la marche
export function coachPath(line) {
  const pts = []; let at = line.from;
  for (const e of line.edges) { let p = roadPoints(e); if (e.a !== at) p = [...p].reverse(); for (const q of p) if (!pts.length || Math.hypot(q[0] - pts[pts.length - 1][0], q[1] - pts[pts.length - 1][1]) > 1) pts.push(q); at = e.a === at ? e.b : e.a; }
  return pts;
}
export function nearest(s, n = 8) { return DB.province.list.filter((o) => o !== s && !o.type).map((o) => ({ s: o, km: distKm(s, o) })).sort((a, b) => a.km - b.km).slice(0, n); }

// Tracé d'une route : elle serpente entre ses deux bouts (toujours le même tracé pour une route donnée)
const n1 = (x) => { const i = Math.floor(x), f = x - i, h = (k) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); }, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
// Coût de passage d'un terrain, par mètre parcouru (plaine = 1). Une route cherche le trajet le moins coûteux :
// elle contourne le marais et la forêt profonde, suit la plaine, et ne franchit l'eau que là où il le faut.
export const COST = { plaine: 1, collines: 2, foret: 2.2, foretDense: 4, marais: 11, pont: 45, gue: 3, bourg: 6, reuse: 0.4 }; // reuse : part du coût sur un tronçon déjà tracé
function terrainCost(gx, gz, S, others) {
  const b = biomeAt(gx, gz);
  let k = COST.plaine + b.hills * (COST.collines - 1) + (b.forest > 0.85 ? COST.foretDense - 1 : b.forest * (COST.foret - 1)) + b.marsh * (COST.marais - 1);
  if (b.mount > 0.02) { // en montagne la pente commande : une diligence ne monte pas au-delà de 15°, un cheval pas au-delà de 25°
    const e = Math.min(S / 2, 40), sl = Math.atan(Math.hypot(height(gx + e, gz, []) - height(gx - e, gz, []), height(gx, gz + e, []) - height(gx, gz - e, [])) / (2 * e)) * 57.3;
    k += sl < 5 ? 0 : sl < 10 ? 1.2 : sl < 15 ? 4 : sl < 25 ? 12 : 40;
  }
  const r = riverNear(gx, gz); if (r && r.d < r.w + S * 0.6) k += r.w > FORD ? COST.pont : COST.gue; // franchir une rivière se paie : on ne le fait qu'une fois
  for (const o of others) { const rr = o.type && o.type !== 'hamlet' ? 140 : o.type ? 220 : 300; if (Math.abs(o.gx - gx) < rr && Math.abs(o.gz - gz) < rr) { k += COST.bourg * 3; break; } } // on ne traverse ni le village ni la ferme d'à côté
  return k;
}
// Tracé au moindre coût entre les deux bouts d'une route (A* sur une grille), lissé. null pour un trajet très court.
function trace(e) {
  const ax = e.a.gx, az = e.a.gz, bx = e.b.gx, bz = e.b.gz, L = Math.hypot(bx - ax, bz - az);
  if (L < 450) return null;
  const S = L > 14000 ? 170 : L > 5000 ? 120 : 80, m = Math.min(2200, L * 0.3 + 350), x0 = Math.min(ax, bx) - m, z0 = Math.min(az, bz) - m;
  const W = Math.ceil((Math.abs(bx - ax) + 2 * m) / S) + 1, H = Math.ceil((Math.abs(bz - az) + 2 * m) / S) + 1, N = W * H;
  const others = DB.province.list.filter((o) => o !== e.a && o !== e.b && o.gx > x0 - 300 && o.gx < x0 + W * S + 300 && o.gz > z0 - 300 && o.gz < z0 + H * S + 300);
  const cost = new Float32Array(N), g = new Float32Array(N).fill(1e12), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const ci = (x, z) => Math.round((z - z0) / S) * W + Math.round((x - x0) / S), cOf = (i) => cost[i] || (cost[i] = terrainCost(x0 + (i % W) * S, z0 + Math.floor(i / W) * S, S, others));
  const start = ci(ax, az), goal = ci(bx, bz), gx2 = goal % W, gz2 = Math.floor(goal / W), heap = [[0, start]]; g[start] = 0;
  const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let mm = k; const l = 2 * k + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[mm][0]) mm = l; if (r < heap.length && heap[r][0] < heap[mm][0]) mm = r; if (mm === k) break; [heap[mm], heap[k]] = [heap[k], heap[mm]]; k = mm; } } return top; };
  while (heap.length) {
    const [, i] = pop(); if (done[i]) continue; done[i] = 1; if (i === goal) break;
    const x = i % W, z = Math.floor(i / W), c0 = cOf(i);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
      const j = nz * W + nx; if (done[j]) continue;
      const ng = g[i] + (dx && dz ? 1.4142 : 1) * (c0 + cOf(j)) / 2;
      if (ng < g[j]) { g[j] = ng; prev[j] = i; push(ng + Math.hypot(nx - gx2, nz - gz2), j); }
    }
  }
  if (prev[goal] < 0) return null;
  let pts = []; for (let i = goal; i >= 0; i = prev[i]) pts.push([x0 + (i % W) * S, z0 + Math.floor(i / W) * S]);
  pts.reverse(); pts[0] = [ax, az]; pts[pts.length - 1] = [bx, bz];
  for (let pass = 0; pass < 3; pass++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q2 = pts[i + 1]; o.push([p[0] * 0.75 + q2[0] * 0.25, p[1] * 0.75 + q2[1] * 0.25], [p[0] * 0.25 + q2[0] * 0.75, p[1] * 0.25 + q2[1] * 0.75]); } o.push(pts[pts.length - 1]); pts = o; } // lissage
  const out = [pts[0]]; let acc = 0; // points régulièrement espacés d'environ 35 m
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc += d; if (acc >= 35) { out.push(pts[i]); acc = 0; } }
  if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]);
  return out.length > 2 ? out : null;
}
// ---------------------------------------------------------------------------
// Tracé d'ensemble du réseau (idée reprise du générateur de routes d'Azgaar's Fantasy Map Generator, licence MIT) :
// toutes les routes sont tracées sur une même grille, les plus importantes d'abord, et emprunter un tronçon déjà
// tracé coûte moitié moins. Une route secondaire rejoint donc la grande route et la suit, au lieu de courir à côté :
// le réseau se ramifie, avec de vrais carrefours en rase campagne. Le calcul prend quelques secondes ; il est fait
// une fois par tools/tracer-routes.mjs, qui écrit content/stirland-routes.js (une suite de pas par route).
// ---------------------------------------------------------------------------
export const GRID = 120;
const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], ck = (x, z) => (x + 32768) * 65536 + (z + 32768);
export function traceAll() {
  const P = DB.province, S = GRID, cost = new Map(), conn = new Set(), near = new Map();
  for (const o of P.list) { const rr = o.type && o.type !== 'hamlet' ? 140 : o.type ? 220 : 300, cx = Math.round(o.gx / S), cz = Math.round(o.gz / S), m = Math.ceil(rr / S); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) near.set(ck(cx + i, cz + j), o); }
  const cOf = (x, z) => { const k = ck(x, z); let c = cost.get(k); if (c === undefined) { c = terrainCost(x * S, z * S, S, []); cost.set(k, c); } return c; };
  const order = [...P.edges].sort((a, b) => TIERS.indexOf(tierOf(b)) - TIERS.indexOf(tierOf(a)) || (b.flow || 0) - (a.flow || 0)), out = {};
  for (const e of order) {
    const sx = Math.round(e.a.gx / S), sz = Math.round(e.a.gz / S), gx = Math.round(e.b.gx / S), gz = Math.round(e.b.gz / S), L = Math.hypot(gx - sx, gz - sz);
    if (L < 4) continue; // très court : tracé simple
    const m = Math.min(18, Math.round(L * 0.3) + 3), x0 = Math.min(sx, gx) - m, z0 = Math.min(sz, gz) - m, W = Math.abs(gx - sx) + 2 * m + 1, H = Math.abs(gz - sz) + 2 * m + 1, N = W * H;
    const g = new Float32Array(N).fill(1e12), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [[0, (sz - z0) * W + (sx - x0)]]; g[heap[0][1]] = 0; const goal = (gz - z0) * W + (gx - x0);
    const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let mm = k; const l = 2 * k + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[mm][0]) mm = l; if (r < heap.length && heap[r][0] < heap[mm][0]) mm = r; if (mm === k) break; [heap[mm], heap[k]] = [heap[k], heap[mm]]; k = mm; } } return top; };
    const cc = (x, z) => { const o = near.get(ck(x, z)); return cOf(x, z) + (o && o !== e.a && o !== e.b ? COST.bourg * 3 : 0); };
    while (heap.length) {
      const [, i] = pop(); if (done[i]) continue; done[i] = 1; if (i === goal) break;
      const x = i % W + x0, z = Math.floor(i / W) + z0, c0 = cc(x, z);
      for (const [dx, dz] of DIRS) { const nx = x + dx, nz = z + dz; if (nx < x0 || nz < z0 || nx >= x0 + W || nz >= z0 + H) continue; const j = (nz - z0) * W + (nx - x0); if (done[j]) continue;
        const ng = g[i] + (dx && dz ? 1.4142 : 1) * (c0 + cc(nx, nz)) / 2 * (conn.has(ck(x, z) * 8 + DIRS.findIndex((d) => d[0] === dx && d[1] === dz)) ? COST.reuse : 1);
        if (ng < g[j]) { g[j] = ng; prev[j] = i; push(ng + Math.hypot(nx - gx, nz - gz) * COST.reuse, j); } }
    }
    if (prev[goal] < 0) continue;
    const cells = []; for (let i = goal; i >= 0; i = prev[i]) cells.push([i % W + x0, Math.floor(i / W) + z0]); cells.reverse();
    let s = cells[0][0] + ',' + cells[0][1] + ';';
    for (let k = 1; k < cells.length; k++) { const d = DIRS.findIndex((v) => v[0] === cells[k][0] - cells[k - 1][0] && v[1] === cells[k][1] - cells[k - 1][1]); s += d; conn.add(ck(cells[k - 1][0], cells[k - 1][1]) * 8 + d); conn.add(ck(cells[k][0], cells[k][1]) * 8 + (d + 4) % 8); }
    out[e.a.id + '>' + e.b.id] = s;
  }
  return out;
}
// ---------------------------------------------------------------------------
// Routes de montagne. Sur la grille commune (120 m), une route franchit un versant tout droit. Là où elle entre dans
// le massif, le parcours est donc refait sur une grille fine (30 m), avec un coût qui dépend de la pente DANS LE SENS
// DE LA MARCHE : monter de biais ne coûte presque rien, monter droit dans la pente est prohibitif. La route prend le
// versant en écharpe et tourne en épingle : ce sont les lacets. Elle cherche aussi les cols, évite les parois, et
// reprend une chaussée de montagne déjà tracée plutôt que d'en ouvrir une seconde à côté.
// Calcul fait par tools/tracer-routes.mjs ; le résultat (ROUTES.fine) donne, pour chaque route, ses passages refaits.
// ---------------------------------------------------------------------------
export const FINE = 30;
const FDIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1]];
const gradeCost = (deg) => (deg < 4 ? 0 : deg < 7 ? 0.5 : deg < 10 ? 1.6 : deg < 13 ? 5 : deg < 16 ? 16 : deg < 20 ? 60 : 250); // 10° : la limite d'une diligence chargée
export function traceMountains(routes) {
  const P = DB.province, S = FINE, hc = new Map(), sc = new Map(), used = new Set(), out = {};
  const hOf = (x, z) => { const k = ck(x, z); let h = hc.get(k); if (h === undefined) { h = height(x * S, z * S, []); hc.set(k, h); } return h; };
  const sideOf = (x, z) => { const k = ck(x, z); let s = sc.get(k); if (s === undefined) { const d = Math.atan(Math.hypot(hOf(x + 1, z) - hOf(x - 1, z), hOf(x, z + 1) - hOf(x, z - 1)) / (2 * S)) * 57.3; const r = riverNear(x * S, z * S); s = (d < 28 ? 0 : d < 38 ? 1.5 : d < 50 ? 6 : 30) + (r && r.d < r.w + S * 0.6 ? (r.w > FORD ? COST.pont : COST.gue) : 0); sc.set(k, s); } return s; }; // tailler une route dans une paroi coûte cher
  const order = [...P.edges].sort((a, b) => TIERS.indexOf(tierOf(b)) - TIERS.indexOf(tierOf(a)) || (b.flow || 0) - (a.flow || 0));
  for (const e of order) {
    const key = e.a.id + '>' + e.b.id, s = routes[key]; if (!s) continue;
    const [head, moves] = s.split(';'), c0 = head.split(',').map(Number), cells = [[c0[0], c0[1]]]; for (const ch of moves) { const d = DIRS[+ch], l = cells[cells.length - 1]; cells.push([l[0] + d[0], l[1] + d[1]]); }
    const mt = cells.map((c) => biomeAt(c[0] * GRID, c[1] * GRID).mount > 0.05), runs = [];
    for (let i = 0; i < cells.length; i++) if (mt[i]) { let j = i; while (j + 1 < cells.length && mt[j + 1]) j++; runs.push([Math.max(0, i - 1), Math.min(cells.length - 1, j + 1)]); i = j; }
    const list = [];
    for (const [i0, i1] of runs) {
      if (i1 - i0 < 2) continue;
      const k = GRID / S, sx = cells[i0][0] * k, sz = cells[i0][1] * k, gx = cells[i1][0] * k, gz = cells[i1][1] * k; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (let i = i0; i <= i1; i++) { x0 = Math.min(x0, cells[i][0] * k); x1 = Math.max(x1, cells[i][0] * k); z0 = Math.min(z0, cells[i][1] * k); z1 = Math.max(z1, cells[i][1] * k); }
      const m = 34; x0 -= m; z0 -= m; x1 += m; z1 += m; const W = x1 - x0 + 1, H = z1 - z0 + 1, N = W * H; if (N > 4e6) continue;
      const g = new Float32Array(N).fill(1e12), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), start = (sz - z0) * W + (sx - x0), goal = (gz - z0) * W + (gx - x0), heap = [[0, start]]; g[start] = 0;
      const push = (f, i) => { heap.push([f, i]); let q = heap.length - 1; while (q > 0) { const u = (q - 1) >> 1; if (heap[u][0] <= heap[q][0]) break; [heap[u], heap[q]] = [heap[q], heap[u]]; q = u; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let q = 0; for (;;) { let mm = q; const l = 2 * q + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[mm][0]) mm = l; if (r < heap.length && heap[r][0] < heap[mm][0]) mm = r; if (mm === q) break; [heap[mm], heap[q]] = [heap[q], heap[mm]]; q = mm; } } return top; };
      while (heap.length) {
        const [, i] = pop(); if (done[i]) continue; done[i] = 1; if (i === goal) break;
        const x = i % W + x0, z = Math.floor(i / W) + z0, h = hOf(x, z), on = used.has(ck(x, z));
        for (const [dx, dz] of FDIRS) { const nx = x + dx, nz = z + dz; if (nx < x0 || nz < z0 || nx > x1 || nz > z1) continue; const j = (nz - z0) * W + (nx - x0); if (done[j]) continue;
          const len = Math.hypot(dx, dz), deg = Math.atan(Math.abs(hOf(nx, nz) - h) / (len * S)) * 57.3;
          const ng = g[i] + len * (1 + gradeCost(deg) + (sideOf(x, z) + sideOf(nx, nz)) / 2) * (on && used.has(ck(nx, nz)) ? COST.reuse : 1);
          if (ng < g[j]) { g[j] = ng; prev[j] = i; push(ng + Math.hypot(nx - gx, nz - gz) * COST.reuse, j); } }
      }
      if (prev[goal] < 0) continue;
      const path = []; for (let i = goal; i >= 0; i = prev[i]) path.push([i % W + x0, Math.floor(i / W) + z0]); path.reverse();
      let str = path[0][0] + ',' + path[0][1] + ';';
      for (let q = 0; q < path.length; q++) { used.add(ck(path[q][0], path[q][1])); if (q) str += FDIRS.findIndex((v) => v[0] === path[q][0] - path[q - 1][0] && v[1] === path[q][1] - path[q - 1][1]).toString(16); }
      list.push([i0, i1, str]);
    }
    if (list.length) out[key] = list;
  }
  return out;
}
// Cases d'une route tracée d'avance : [[ix, iz]…], de e.a vers e.b ; null si elle n'y est pas (lieu ajouté par une extension)
function tracedCells(e) {
  const s = ROUTES.routes?.[e.a.id + '>' + e.b.id]; if (!s) return null;
  const [head, moves] = s.split(';'), c = head.split(',').map(Number), out = [[c[0], c[1]]];
  for (const ch of moves) { const d = DIRS[+ch], l = out[out.length - 1]; out.push([l[0] + d[0], l[1] + d[1]]); }
  return out;
}
// Lissage et rééchantillonnage d'un tracé en cases : une ligne souple, un point tous les 35 m environ
const chaikin = (pts, n) => { for (let pass = 0; pass < n; pass++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q2 = pts[i + 1]; o.push([p[0] * 0.75 + q2[0] * 0.25, p[1] * 0.75 + q2[1] * 0.25], [p[0] * 0.25 + q2[0] * 0.75, p[1] * 0.25 + q2[1] * 0.75]); } o.push(pts[pts.length - 1]); pts = o; } return pts; };
const resample = (pts, step) => { const out = [pts[0]]; let acc = 0; for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc >= step) { out.push(pts[i]); acc = 0; } } if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]); return out; };
// Avec des passages de montagne (fine : [[i0, i1, tracé]…]) : la plaine est lissée large, les lacets gardent leurs épingles
function finishPath(pts, a, b, fine) {
  pts = pts.map((p) => [p[0], p[1]]); pts[0] = [a.gx, a.gz]; pts[pts.length - 1] = [b.gx, b.gz];
  if (fine && fine.length) {
    const out = []; let at = 0;
    const plain = (i0, i1) => { if (i1 - i0 < 1) return; const seg = pts.slice(i0, i1 + 1); out.push(...(seg.length > 2 ? resample(chaikin(seg, 3), 35) : seg)); };
    for (const [i0, i1, str] of fine) {
      plain(at, i0);
      const [head, moves] = str.split(';'), c = head.split(',').map(Number), fp = [[c[0] * FINE, c[1] * FINE]]; for (const ch of moves) { const d = FDIRS[parseInt(ch, 16)], l = fp[fp.length - 1]; fp.push([l[0] + d[0] * FINE, l[1] + d[1] * FINE]); }
      if (i0 === 0) fp[0] = pts[0]; if (i1 === pts.length - 1) fp[fp.length - 1] = pts[pts.length - 1];
      out.push(...resample(chaikin(fp, 2), 11)); at = i1;
    }
    plain(at, pts.length - 1);
    const clean = [out[0]]; for (let i = 1; i < out.length; i++) if (Math.hypot(out[i][0] - clean[clean.length - 1][0], out[i][1] - clean[clean.length - 1][1]) > 1) clean.push(out[i]);
    return clean.length > 2 ? clean : null;
  }
  for (let pass = 0; pass < 3; pass++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q2 = pts[i + 1]; o.push([p[0] * 0.75 + q2[0] * 0.25, p[1] * 0.75 + q2[1] * 0.25], [p[0] * 0.25 + q2[0] * 0.75, p[1] * 0.25 + q2[1] * 0.75]); } o.push(pts[pts.length - 1]); pts = o; }
  const out = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc >= 35) { out.push(pts[i]); acc = 0; } }
  if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]);
  return out.length > 2 ? out : null;
}
// Carrefours en rase campagne : les cases où des routes se séparent. Pour chacun, les lieux qu'on atteint par chaque
// branche et la distance qui reste. crossroadsNear(lieu, rayon) donne ceux des environs, en coordonnées locales.
let XR = null;
function crossroads() {
  if (XR) return XR; XR = new Map();
  const at = new Map(); // case → [{ e, i, n }]
  for (const e of DB.province.edges) { const c = tracedCells(e); if (!c) continue; c.forEach((p, i) => { const k = ck(p[0], p[1]); if (!at.has(k)) at.set(k, []); at.get(k).push({ e, i, n: c.length, prev: i ? ck(c[i - 1][0], c[i - 1][1]) : -1, next: i < c.length - 1 ? ck(c[i + 1][0], c[i + 1][1]) : -1, p }); }); }
  for (const [k, list] of at) { if (list.length < 2) continue; const nb = new Set(); for (const u of list) { if (u.prev >= 0) nb.add(u.prev); if (u.next >= 0) nb.add(u.next); }
    if (nb.size < 3 || list.some((u) => u.i < 3 || u.i > u.n - 4)) continue; // un vrai embranchement, hors des bourgs
    const to = new Map(); for (const u of list) { to.set(u.e.b, Math.min(to.get(u.e.b) ?? 1e9, (u.n - 1 - u.i) * GRID * 1.08 / 1000)); to.set(u.e.a, Math.min(to.get(u.e.a) ?? 1e9, u.i * GRID * 1.08 / 1000)); }
    XR.set(k, { gx: list[0].p[0] * GRID, gz: list[0].p[1] * GRID, to: [...to].map(([s, km]) => ({ name: s.name, km })).sort((a, b) => a.km - b.km) }); }
  return XR;
}
export function crossroadsNear(place, radius = 1500) { const out = []; for (const x of crossroads().values()) if (Math.hypot(x.gx - place.gx, x.gz - place.gz) < radius) out.push({ x: x.gx - place.gx, z: x.gz - place.gz, to: x.to }); return out; }

// Longueur réelle d'une route, en kilomètres, le long de son tracé
export function roadKm(e) { if (e.len == null) { const p = roadPoints(e); let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); e.len = d / 1000; } return e.len; }
// État d'entretien d'une voie : les grandes sont entretenues, les petites se dégradent, s'embourbent au marais, et
// quelques sentiers écartés sont à l'abandon. Il règle l'aspect de la voie et la vitesse de marche.
export const STATES = { entretenue: 1, 'dégradée': 0.9, boueuse: 0.7, 'abandonnée': 0.6 };
export function stateOf(e) {
  if (e.state) return e.state;
  const t = tierOf(e), h = rngOf('etat:' + e.a.id + e.b.id)(), marsh = biomeName((e.a.gx + e.b.gx) / 2, (e.a.gz + e.b.gz) / 2) === 'marsh', east = (e.a.gx + e.b.gx) / 2000 > 395;
  return (e.state = t === 'chaussee' ? 'entretenue' : t === 'grande' ? (h < 0.8 ? 'entretenue' : 'dégradée') : t === 'route' ? (marsh ? 'boueuse' : h < 0.45 ? 'entretenue' : 'dégradée') : marsh ? 'boueuse' : t === 'sentier' && h < (east ? 0.3 : 0.12) ? 'abandonnée' : h < 0.55 ? 'dégradée' : h < 0.75 ? 'boueuse' : 'entretenue');
}
export function roadPoints(e) {
  if (e.pts) return e.pts;
  const pre = tracedCells(e), tr = pre ? finishPath(pre.map((c) => [c[0] * GRID, c[1] * GRID]), e.a, e.b, ROUTES.fine?.[e.a.id + '>' + e.b.id]) : trace(e); if (tr) e.pts = tr; else {
  const L = e.km * 1000, n = Math.max(2, Math.round(L / 35)), dx = (e.b.gx - e.a.gx) / L, dz = (e.b.gz - e.a.gz) / L, amp = Math.min(150, L * 0.1), seed = (e.a.gx * 0.013 + e.b.gz * 0.007) % 1000;
  e.pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = t * L, off = Math.sin(Math.PI * t) * amp * ((n1(seed + s / 700) * 2 - 1) + 0.45 * (n1(seed * 1.7 + s / 240) * 2 - 1));
    e.pts.push([e.a.gx + dx * s - dz * off, e.a.gz + dz * s + dx * off]);
  }
  }
  // Une route ne longe pas le lit d'une rivière : elle reste sur sa berge et franchit l'eau au plus court
  const pts = e.pts, wet = (q) => { const r = riverNear(q[0], q[1]); return r && r.d < r.w + 14 ? r : null; };
  const side = (q) => { const r = riverNear(q[0], q[1]); return r ? Math.sign((q[0] - r.px) * r.tz - (q[1] - r.pz) * r.tx) || 1 : 0; };
  for (let i = 1; i < pts.length - 1; i++) {
    if (!wet(pts[i])) continue;
    let j = i; while (j < pts.length - 1 && wet(pts[j])) j++;
    const sA = side(pts[i - 1]) || side(pts[i]), sB = side(pts[j]) || sA, mid = sA === sB ? j : Math.floor((i + j) / 2);
    for (let k = i; k < j; k++) { const r = riverNear(pts[k][0], pts[k][1]), sd = k < mid ? sA : sB; pts[k] = [r.px + r.tz * sd * (r.w + 18), r.pz - r.tx * sd * (r.w + 18)]; }
    i = j;
  }
  return e.pts;
}
// La partie d'une route hors des deux lieux qu'elle relie (elle s'arrête à l'entrée des bourgs)
// Toutes les routes de la province, en points (mètres du monde) : pour qui doit savoir où passe une chaussée
export const allRoads = () => DB.province.edges.map((e) => openRoad(e));
function openRoad(e) {
  const ra = layoutOf(e.a).built + 5, rb = layoutOf(e.b).built + 5;
  return roadPoints(e).filter((q) => Math.hypot(q[0] - e.a.gx, q[1] - e.a.gz) > ra && Math.hypot(q[0] - e.b.gx, q[1] - e.b.gz) > rb);
}
// Importance d'une voie, selon sa fréquentation (voir traffic) : sentier, chemin, route, grande route, chaussée
export const TIERS = ['sentier', 'chemin', 'route', 'grande', 'chaussee'];
const tierOf = (e) => e.tier || (e.cls === 'grande' ? 'grande' : e.cls === 'route' ? 'route' : 'chemin');
const widthOf = (e) => ({ sentier: 1.5, chemin: 2.4, route: 3.4, grande: 4.6, chaussee: 5.4 })[tierOf(e)];
// Revêtement d'un tronçon : pavé pour les chaussées, platelage sur pilotis pour les petits chemins du marais, terre sinon (avec ornières sur les routes)
// La voie d'un tronçon du réseau, pour qui doit juger si un véhicule y passe : palier, largeur, revêtement, état
export const voieDe = (e) => ({ tier: tierOf(e), w: widthOf(e), surf: tierOf(e) === 'chaussee' ? 'pave' : 'terre', state: stateOf(e) });
const surfOf = (e, gx, gz) => { const t = tierOf(e), marsh = biomeName(gx, gz) === 'marsh'; const st = stateOf(e), hv = rngOf('creux:' + e.a.id + e.b.id)(), sunk = !marsh && (t === 'chemin' || t === 'route' || t === 'sentier') && hv < 0.38 ? 1 + hv * 3.4 : 0; // chemin creux : une voie sur trois, hors marais, encaissée de 1 à 2,3 m
  const bench = biomeAt(gx, gz).mount > 0.05; // en montagne la chaussée est taillée dans le versant (pas de chemin creux)
  return { bench, sunk: bench ? 0 : sunk, surf: t === 'chaussee' ? 'pave' : marsh && (t === 'sentier' || t === 'chemin') ? 'pilotis' : 'terre', ruts: t === 'route' || t === 'grande' || st === 'dégradée' || st === 'boueuse', rank: TIERS.indexOf(t), state: st }; };
// Fréquentation de chaque route : les échanges entre bourgs (d'autant plus forts qu'ils sont peuplés et proches)
// empruntent le plus court chemin, et chaque tronçon additionne ce qui lui passe dessus. Les plus passants deviennent
// chaussées pavées et grandes routes, les moins passants de simples sentiers : le réseau se hiérarchise de lui-même.
function traffic() {
  const P = DB.province; for (const e of P.edges) e.flow = 0;
  const src = P.list.filter((s) => !s.type && gamePop(s) >= 250);
  for (const a of src) { const r = routes(a, 1e9); for (const b of src) { if (b.id <= a.id) continue; const p = r.get(b.id); if (!p) continue; const wgt = gamePop(a) * gamePop(b) / (p.km * p.km + 25); for (const e of p.edges) e.flow += wgt; } }
  const main = P.edges.filter((e) => !(e.a.type && e.a.type !== 'hamlet') && !(e.b.type && e.b.type !== 'hamlet')), sorted = main.map((e) => e.flow).sort((x, y) => x - y), qt = (f) => sorted[Math.floor(f * (sorted.length - 1))];
  const q94 = qt(0.94), q80 = qt(0.8), q45 = qt(0.45), q15 = qt(0.15);
  for (const e of P.edges) {
    const site = (e.a.type && e.a.type !== 'hamlet') || (e.b.type && e.b.type !== 'hamlet'); // ferme, moulin, monastère, château : un sentier ou un chemin
    e.tier = site ? ([e.a, e.b].some((s) => s.type === 'castle' || s.type === 'monastery') ? 'chemin' : 'sentier') : e.flow >= q94 && e.flow > 0 ? 'chaussee' : e.flow >= q80 && e.flow > 0 ? 'grande' : e.flow >= q45 && e.flow > 0 ? 'route' : e.flow >= q15 ? 'chemin' : 'sentier';
    if (e.cls === 'grande' && TIERS.indexOf(e.tier) < 3) e.tier = 'grande'; // la diligence ne roule pas sur un sentier
    if ((e.a.gate || e.b.gate) && TIERS.indexOf(e.tier) < 3) e.tier = 'grande'; // la route d'une province voisine
  }
}
// Tronçons de route autour d'une ancre, en coordonnées locales
export function localRoads(anchor, radius = 9000) {
  const out = [];
  for (const e of DB.province.edges) {
    if (Math.min(Math.hypot(e.a.gx - anchor.gx, e.a.gz - anchor.gz), Math.hypot(e.b.gx - anchor.gx, e.b.gz - anchor.gz)) > radius) continue;
    const pts = openRoad(e), w = widthOf(e);
    for (let i = 0; i < pts.length - 1; i++) out.push({ ax: pts[i][0] - anchor.gx, az: pts[i][1] - anchor.gz, bx: pts[i + 1][0] - anchor.gx, bz: pts[i + 1][1] - anchor.gz, w, e, ...surfOf(e, (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2) });
  }
  return out;
}
// Sorties d'un lieu : où chaque route le quitte (x, z), dans quelle direction (fx, fz), et vers où
export function roadExits(place) {
  const out = [];
  for (const { to, e } of DB.province.adj.get(place.id) || []) {
    let pts = openRoad(e); if (pts.length < 2) continue;
    if (e.b === place) pts = [...pts].reverse();
    const far = pts[Math.min(pts.length - 1, 9)];
    out.push({ x: pts[0][0] - place.gx, z: pts[0][1] - place.gz, fx: far[0] - place.gx, fz: far[1] - place.gz, to, km: roadKm(e), w: widthOf(e), tier: tierOf(e), state: stateOf(e) });
  }
  return out;
}

// Pays d'architecture d'un lieu, selon sa position et son milieu (voir ARCH dans buildings.js)
export function archOf(s) {
  const kx = s.gx / 1000, kz = s.gz / 1000, biome = biomeName(s.gx, s.gz);
  if (biome === 'marsh') return 'marais';
  if (kx > 405) return 'est';
  if (biome === 'hills') return 'collines';
  if (kx < 170) return 'ouest';
  if (kz < -3352) return 'stir';
  if (kz > -3245) return 'sud';
  return 'centre';
}

// --------------------------------------------------------------------------- Plan d'un lieu
// Rôles : quel bâtiment, quel occupant. Les dialogues sont dans DB.roles (contenu).
export const ROLES = {
  tavern: { role: 'innkeeper', title: 'Aubergiste', art: { kind: 'model', model: 'barbarian', hold: ['Mug'], hide: ['Barbarian_Hat', 'Barbarian_Cape'], tint: '#e0d4c0' } },
  shop: { role: 'merchant', title: 'Marchand', art: { kind: 'model', model: 'rogue_hooded', tint: '#c8a0b0' } },
  forge: { role: 'smith', title: 'Forgeron', art: { kind: 'model', model: 'barbarian', hide: ['Barbarian_Hat', 'Barbarian_Cape'], tint: '#c0a088' } },
  stable: { role: 'groom', title: 'Maître de relais', art: { kind: 'model', model: 'rogue_hooded', tint: '#b8a070' } },
  temple: { role: 'priest', title: 'Prêtre de Sigmar', art: { kind: 'model', model: 'mage', hold: ['2H_Staff'], tint: '#f0e8d8' } },
  mill: { role: 'miller', title: 'Meunier', art: { kind: 'model', model: 'barbarian', hide: ['Barbarian_Hat', 'Barbarian_Cape'], tint: '#f0ece0' } },
  farm: { role: 'farmer', title: 'Fermier', art: { kind: 'model', model: 'rogue_hooded', tint: '#a08a60' } },
  keep: { role: 'steward', title: 'Intendant', art: { kind: 'model', model: 'knight', hold: [], tint: '#c8c0b0' } },
  abbey: { role: 'abbot', title: 'Père abbé', art: { kind: 'model', model: 'mage', hold: ['2H_Staff'], tint: '#b0a898' } },
};
export const faceDe = (cle) => { let s = 7; for (const c of String(cle)) s = (s * 31 + c.charCodeAt(0)) % 2147483647; return face(() => (s = (s * 16807) % 2147483647) / 2147483647); }; // visage stable d'un habitant, d'après son identité
const face = (R) => ({ skin: pick(R, ['#e0b090', '#d8a888', '#ecc4a4']), hair: pick(R, ['#3a2a1a', '#8a4a20', '#b0b0b0', '#d8c070']), body: pick(R, ['#6a5a3a', '#7a3a3a', '#3a5a7a', '#5a6a40']) });

// Services d'un bourg selon sa population (à l'échelle du jeu)
// Commerces. Chacun paraît à partir d'une certaine population (min), puis un de plus par tranche (each) ; `lieu` dit où il
// s'installe : 'place' (au cœur, autour de la place), 'rue' (sur les rues, un peu plus loin), 'porte' (vers les sorties :
// ce qui fait du bruit, du feu, ou sert les voyageurs). `stock` : ce qu'il vend (DB.shops) ; `vivres` : il vend des rations.
export const COMMERCES = [
  { id: 'general', nom: 'Épicerie', min: 150, each: 2500, lieu: 'place', stock: 'general', dit: "« Tout ce qu'il faut pour la route, et le reste se commande à Wurtbad. »" },
  { id: 'boulanger', nom: 'Boulangerie', min: 300, each: 1500, lieu: 'place', vivres: 3, dit: '« Le pain sort du four avant le jour. Prenez-le tant qu\'il est chaud. »' },
  { id: 'boucher', nom: 'Boucherie', min: 600, each: 3000, lieu: 'rue', vivres: 4, dit: '« Lard, saucisses et viande salée : de quoi tenir la route. »' },
  { id: 'tailleur', nom: 'Tailleur', min: 900, each: 5000, lieu: 'rue', stock: 'tailleur', dit: '« Du drap solide et du cuir bien cousu. Je ne fais pas dans la dentelle. »' },
  { id: 'apothicaire', nom: 'Apothicaire', min: 1500, each: 6000, lieu: 'place', stock: 'apothicaire', dit: '« Simples, onguents et élixirs. Dites-moi où vous avez mal. »' },
  { id: 'armurier', nom: 'Armurerie', min: 2500, each: 7000, lieu: 'porte', stock: 'forge', dit: '« Des lames éprouvées et des mailles sans défaut. Le prix est celui du travail. »' },
  { id: 'libraire', nom: 'Librairie', min: 4000, each: 9000, lieu: 'place', stock: 'libraire', dit: '« Almanachs, traités, et quelques ouvrages que je ne montre pas à tout le monde. »' },
];
const LIEU = { tavern: 'place', temple: 'place', forge: 'porte', stable: 'porte', craft: 'rue' };
// Les commerces d'un lieu, dans l'ordre où ils s'ouvrent quand il grandit
function commerces(pop, n) { const out = []; for (let tour = 0; out.length < n && tour < 8; tour++) for (const c of COMMERCES) if (out.length < n && pop >= c.min + tour * c.each) out.push(c); while (out.length < n) out.push(COMMERCES[0]); return out; }
function services(pop) {
  const u = [], add = (use, n) => { for (let i = 0; i < n; i++) u.push(use); };
  add('tavern', pop >= 40 ? Math.max(1, Math.round(pop / 600)) : 0);
  add('temple', pop >= 120 ? Math.max(1, Math.round(pop / 2500)) : 0);
  add('shop', Math.round(pop / 400) || (pop >= 150 ? 1 : 0));
  add('forge', pop >= 100 ? Math.max(1, Math.round(pop / 1200)) : 0);
  add('stable', pop >= 200 ? Math.max(1, Math.round(pop / 1500)) : 0);
  return u;
}
// Parcelles classées de la plus proche du centre à la plus lointaine.
// Village : îlots de 2 × 2 maisons séparées. Ville : rangées de maisons mitoyennes le long des rues.
function lots(town, maxRing, ok) {
  const out = [], pz = town ? 7 : LOT, every = town ? 7 : 3;
  for (let j = -maxRing * (town ? 2 : 1); j <= maxRing * (town ? 2 : 1); j++) for (let i = -maxRing; i <= maxRing; i++) {
    const a = ((i % 3) + 3) % 3, b = ((j % every) + every) % every;
    if (!a || !b) continue; // rue
    const x = i * LOT, z = j * pz;
    if (ok(x, z)) out.push({ x, z, door: a === 1 ? 'w' : 'e', d: Math.hypot(x, z) });
  }
  return out.sort((p, q) => p.d - q.d);
}
// Ville : quatre quartiers autour des deux grandes rues, chacun avec sa condition. Quartier pauvre :
// ruelles de 3 m, façades étroites, maisons hautes en surplomb. Quartier riche : rues larges, grandes
// parcelles, jardins. Les maisons d'une rangée se touchent ; leur largeur varie de l'une à l'autre.
// (st : largeur de rue — venelle 2 à 3 m, rue secondaire 3 à 5 m, rue de beau quartier 5 à 8 m)
const QUARTER = { poor: { st: 2.6, dep: 6.5, gap: 0.8, f: [4.2, 5.8], block: 34 }, mid: { st: 4.2, dep: 8, gap: 2.2, f: [5.5, 8], block: 46 }, rich: { st: 6, dep: 10.5, gap: 5, f: [8, 12], block: 60 } };
function townPlan(R, ok) {
  const cls = ['poor', 'mid', 'mid', 'rich'].sort(() => R() - 0.5), out = [], strips = [], MAX = 230, H = 4.5;
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz], qi) => {
    const wealth = cls[qi], P = QUARTER[wealth], blocks = [];
    for (let z = H; z < MAX; z += P.block + P.st) blocks.push([z, z + P.block]);
    for (let x = H; x < MAX; x += 2 * P.dep + P.gap + P.st) {
      for (const [k, xc] of [[0, x + P.dep / 2], [1, x + P.dep + P.gap + P.dep / 2]]) { // deux rangées dos à dos entre deux rues
        const door = (k === 0) === (sx > 0) ? 'w' : 'e';
        for (const [z0, z1] of blocks) {
          let z = z0;
          while (z1 - z > P.f[0]) {
            let f = P.f[0] + R() * (P.f[1] - P.f[0]); if (z1 - z - f < P.f[0]) f = z1 - z;
            const X = sx * xc, Z = sz * (z + f / 2);
            if (ok(X, Z)) out.push({ x: X, z: Z, w: P.dep, d: f, door, wealth, dist: Math.hypot(X, Z) });
            z += f;
          }
        }
      }
      strips.push({ q: [sx, sz], x: x + 2 * P.dep + P.gap + P.st / 2, w: P.st });
    }
    for (const [, z1] of blocks) strips.push({ q: [sx, sz], z: z1 + P.st / 2, w: P.st });
  });
  out.sort((a, b) => a.dist - b.dist);
  return { lots: out, streets(ext, main) {
    const st = main ? [{ a: [-ext, 0], b: [ext, 0], w: 8 }, { a: [0, -ext], b: [0, ext], w: 8 }] : [];
    for (const s of strips) { const [sx, sz] = s.q; if (s.x != null && s.x < ext) st.push({ a: [sx * s.x, sz * H], b: [sx * s.x, sz * ext], w: s.w }); if (s.z != null && s.z < ext) st.push({ a: [sx * H, sz * s.z], b: [sx * ext, sz * s.z], w: s.w }); }
    return st;
  } };
}
// --------------------------------------------------------------------------- Plan organique
// Bourg venu tout seul : les grandes rues sont les routes de la province qui se prolongent jusqu'à la
// place, d'autres rayonnent entre elles ; en ville s'y ajoutent des rues de ceinture et des venelles
// tortueuses. Les maisons suivent la rue, tournées vers elle, sans alignement ni angle droit.
const sub = (pts, step) => { // rééchantillonne une ligne brisée : points régulièrement espacés, avec la tangente
  const out = [];
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(len / step)); for (let k = 0; k < n; k++) out.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, tx: (b[0] - a[0]) / len, tz: (b[1] - a[1]) / len }); }
  return out;
};
const cornersOf = (l) => { const c = Math.cos(l.rot), s = Math.sin(l.rot); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [l.x + i * l.hw * c + j * l.hd * s, l.z - i * l.hw * s + j * l.hd * c]); };
function overlap(a, b) { // deux rectangles orientés se chevauchent-ils ? (axes séparateurs, avec 12 cm de tolérance pour les mitoyens)
  const A = cornersOf(a), B = cornersOf(b);
  for (const l of [a, b]) for (const [ux, uz] of [[Math.cos(l.rot), -Math.sin(l.rot)], [Math.sin(l.rot), Math.cos(l.rot)]]) {
    const pa = A.map((q) => q[0] * ux + q[1] * uz), pb = B.map((q) => q[0] * ux + q[1] * uz);
    if (Math.max(...pa) < Math.min(...pb) + 0.12 || Math.max(...pb) < Math.min(...pa) + 0.12) return false;
  }
  return true;
}
// Rôle économique d'un lieu, d'après son site : carrefour de routes, rivière navigable, ressource du pays.
// Il oriente ce qu'on y trouve (marché, relais, entrepôts, ateliers, granges), sans changer le nombre de maisons.
export const ROLES_ECO = { capitale: 'capitale', carrefour: 'carrefour marchand', fluvial: 'port fluvial', artisan: "bourg d'artisans", agricole: 'bourg agricole' };
const CRAFTS = { bois: ['Scierie', 'Charron', 'Tonnelier', 'Charbonnier', 'Menuisier'], pierre: ['Tailleur de pierre', 'Chaufournier', 'Maçon', 'Potier'], minerai: ['Fonderie', 'Cloutier', 'Chaudronnier', 'Armurier'], grain: ['Boulanger', 'Brasseur', 'Bourrelier'], tourbe: ['Vannier', 'Saunier', 'Poissonnier'] };
export function roleOf(s, n, biome) {
  const adj = DB.province.adj.get(s.id) || [], river = riverNear(s.gx, s.gz), h = rngOf('eco:' + s.id)();
  const res = biome === 'forest' ? 'bois' : biome === 'hills' ? (h < 0.5 ? 'pierre' : 'minerai') : biome === 'marsh' ? 'tourbe' : 'grain';
  const role = n >= 500 ? 'capitale' : adj.length >= 6 || (adj.length >= 4 && adj.some(({ e }) => e.cls === 'grande')) ? 'carrefour' : river && river.d < 240 && river.w > FORD && n >= 8 ? 'fluvial' : (biome === 'forest' || biome === 'hills') && n >= 15 ? 'artisan' : 'agricole';
  return { role, res };
}
// Emprise relative d'une forme, à nombre de maisons égal : un village dispersé s'étale plus qu'un village groupé
export const COEF = { groupee: 0.8, organique: 1, circulaire: 1, concentrique: 1.1, quadrillee: 1.1, radiale: 1.2, etoile: 1.3, polycentrique: 1.4, fluviale: 1.5, lineaire: 1.6, dispersee: 2.5 };
function organicPlan(s, R, ok, o) {
  const F = o.forme || 'organique', K = COEF[F] || 1, capital = F === 'polycentrique';
  const Rt = Math.max(34, Math.min(320, (Math.sqrt(o.need * (o.town ? 360 : 330) / Math.PI) + (o.town ? 22 : 14)) * Math.sqrt(K) + o.core * 0.6));
  const Rmax = Math.max(Rt * 1.45 + 20, F === 'lineaire' || F === 'etoile' ? o.need * 3.2 + 50 : F === 'fluviale' ? o.need * 6 + 140 : 0, F === 'dispersee' ? Rt * 1.9 : 0);
  const cls = ['poor', 'mid', 'mid', 'rich'].sort(() => R() - 0.5), ph = R() * 4, seed = R() * 500;
  const wealthAt = (x, z) => { const w = cls[Math.floor((Math.atan2(z, x) + Math.PI) / (2 * Math.PI) * 4 + ph) % 4]; return w === 'poor' && Math.hypot(x, z) < Rt * 0.22 ? 'mid' : w; };
  const laneW = (x, z) => (o.town ? { poor: 2.6, mid: 4, rich: 5 }[wealthAt(x, z)] : 3); // venelles et rues secondaires
  const sts = [];
  for (const { e } of DB.province.adj.get(s.id) || []) { // les routes de la province entrent en ville et deviennent ses grandes rues
    let pts = roadPoints(e); if (e.b === s) pts = [...pts].reverse();
    const loc = []; for (const q of pts) { loc.push([q[0] - s.gx, q[1] - s.gz]); if (Math.hypot(q[0] - s.gx, q[1] - s.gz) > Rmax + 160) break; } // au-delà des dernières maisons : jardins et pâtures évitent aussi la route
    if (loc.length > 1) sts.push({ pts: loc, w: capital ? 10 : o.town ? Math.max(5, Math.min(8, widthOf(e) + 2)) : Math.max(3.5, Math.min(6, widthOf(e) + 1.4)), main: true, road: true, ...(o.town ? {} : surfOf(e, s.gx, s.gz)) }); /* rue principale 5 à 8 m, avenue de capitale 8 à 12 m */
  }
  const angs = sts.map((a) => Math.atan2(a.pts[1][1], a.pts[1][0]));
  const fill = { lineaire: 0, fluviale: 0, circulaire: 0, groupee: 0, dispersee: 0, etoile: 3, radiale: 6, concentrique: 4, polycentrique: 6 }[F] ?? (o.town ? 5 : o.need > 12 ? 3 : 2);
  if (F === 'lineaire') { // village-rue : une seule rue bâtie, la route qui le traverse ; les autres chemins restent nus
    const a0 = angs[0] ?? R() * 6.28, opp = angs.findIndex((a, i) => i && Math.abs(Math.abs(((a - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI)) > 2.3);
    sts.forEach((st, i) => { if (i && i !== opp) st.noLots = true; });
    if (!sts.length || opp < 0) angs.push(...(sts.length ? [] : [a0]), a0 + Math.PI);
    for (const a of sts.length && opp >= 0 ? [] : sts.length ? [a0 + Math.PI] : [a0, a0 + Math.PI]) { let h = a, x = 0, z = 0; const pts = [[0, 0]]; while (Math.hypot(x, z) < Rmax) { h += (R() - 0.5) * 0.3; x += Math.cos(h) * 13; z += Math.sin(h) * 13; pts.push([x, z]); } sts.push({ pts, w: 4.6, main: true }); }
  }
  if (['circulaire', 'groupee', 'dispersee', 'fluviale'].includes(F)) for (const st of sts) st.noLots = true; // les routes ne font que desservir
  for (let guard = 0; sts.length < fill && guard < 8; guard++) { // d'autres rues rayonnantes dans les plus grands vides
    const so = [...angs].sort((a, b) => a - b); let best = R() * 6.28, gap = 0;
    so.forEach((a, i) => { const b = i + 1 < so.length ? so[i + 1] : so[0] + 2 * Math.PI; if (b - a > gap) { gap = b - a; best = a + (b - a) / 2; } });
    let h = best + (R() - 0.5) * 0.3, x = 0, z = 0; const pts = [[0, 0]];
    while (Math.hypot(x, z) < Rt * 1.1) { h += (R() - 0.5) * 0.5; x += Math.cos(h) * 13; z += Math.sin(h) * 13; pts.push([x, z]); }
    sts.push({ pts, w: capital ? 9 : o.town ? 5.5 : 4, main: true }); angs.push(best);
  }
  if (o.town) { const pts = []; for (let z = 0; z >= -(Rmax + 90); z -= 12) pts.push([0, z]); sts.push({ pts, w: capital ? 10 : 7, main: true, palace: true }); } // la rue du Palais, droit au nord
  const loop = (fr) => { const pts = []; for (let a = 0; a <= 360; a += 9) { const t = a * Math.PI / 180, r = Rt * fr * (1 + 0.22 * (n1(seed + fr * 40 + 2.2 * Math.cos(t)) + n1(seed * 1.3 + 2.2 * Math.sin(t)) - 1)); pts.push([Math.cos(t) * r, Math.sin(t) * r]); } return pts; };
  const ring = o.inner ? loop(0.42) : null; // tracé de la vieille enceinte, si la ville en a une
  const circle = (r, wig) => { const pts = []; for (let a = 0; a <= 360; a += 12) { const t = a * Math.PI / 180, rr = r * (1 + wig * (n1(seed + 2.2 * Math.cos(t)) + n1(seed * 1.3 + 2.2 * Math.sin(t)) - 1)); pts.push([Math.cos(t) * rr, Math.sin(t) * rr]); } return pts; };
  const plazas = [];
  if (F === 'organique' && (o.town || o.walled)) for (const fr of o.town ? [0.3, 0.5, 0.72, 0.92] : [0.45, 0.8]) sts.push({ pts: loop(fr), w: o.town ? (fr === 0.5 ? 5 : 3.6) : 3.6 }); /* rues en anneau : la ville se remplit entre ses rayons */ // un bourg clos se remplit en rond, derrière son mur
  if (F === 'radiale' && o.town) for (const fr of [0.4, 0.7]) sts.push({ pts: loop(fr), w: 3.6 }); // deux traverses relient les rayons
  if (F === 'concentrique') for (const fr of [0.28, 0.52, 0.78]) sts.push({ pts: loop(fr), w: 5 }); // anneaux successifs
  if (F === 'polycentrique') { // plusieurs quartiers, chacun autour de sa place
    for (const fr of [0.3, 0.62, 0.88]) sts.push({ pts: loop(fr), w: 5 });
    for (let k = 0, a0 = R() * 6.28; k < 4; k++) {
      const a = a0 + k * Math.PI / 2 + (R() - 0.5) * 0.5, cx = Math.cos(a) * Rt * 0.62, cz = Math.sin(a) * Rt * 0.62; plazas.push({ x: cx, z: cz, r: 8 });
      for (let j = 0; j < 5; j++) { let h = j * 1.257 + R() * 0.5, x = cx, z = cz; const pts = [[x, z]]; for (let d = 0, len = 45 + R() * 40; d < len; d += 10) { h += (R() - 0.5) * 0.5; x += Math.cos(h) * 10; z += Math.sin(h) * 10; pts.push([x, z]); } sts.push({ pts, w: laneW(cx, cz) + 1 }); }
    }
  }
  if (F === 'circulaire') { // maisons en rond autour du pré commun, tournées vers lui
    const rg = Math.max(o.core + 8, Math.min(48, o.need * 13.5 / (2 * Math.PI) + 3));
    sts.push({ pts: circle(rg, 0.06), w: 4, sides: [-1] });
    for (let r = rg + 24, room = 2 * Math.PI * rg / 13.5; room < o.need * 1.2; r += 24) { sts.push({ pts: circle(r, 0.1), w: 3.6 }); room += 4 * Math.PI * r / 13.5; } // d'autres rangs si le pré ne suffit pas
  }
  if (F === 'groupee') { // serrées autour de l'édifice central
    sts.push({ pts: circle(o.core + 5, 0.05), w: 4, sides: [-1] });
    for (let r = o.core + 27, room = 2 * Math.PI * (o.core + 5) / 13.5; room < o.need * 1.2; r += 23) { sts.push({ pts: circle(r, 0.12), w: 3.6 }); room += 4 * Math.PI * r / 13.5; }
  }
  if (F === 'fluviale') { // une rue de quai qui suit la berge, reliée à la place
    const r0 = riverNear(s.gx, s.gz), half = [[], []];
    const bank = (r) => { const sd = Math.sign((s.gx - r.px) * r.tz - (s.gz - r.pz) * r.tx) || 1; return [r.px + r.tz * sd * (r.w + 26) - s.gx, r.pz - r.tx * sd * (r.w + 26) - s.gz]; };
    for (const dir of [0, 1]) { let gx = r0.px, gz = r0.pz, r = r0; for (let d = 0; d < o.need * 4 + 40 && r; d += 12) { half[dir].push(bank(r)); gx += r.tx * 12 * (dir ? 1 : -1); gz += r.tz * 12 * (dir ? 1 : -1); r = riverNear(gx, gz); } }
    const quay = [...half[0].reverse(), ...half[1].slice(1)], mid = half[1][0] || [0, 0];
    sts.push({ pts: quay, w: 5, main: true }, { pts: [[0, 0], [mid[0] * 0.5, mid[1] * 0.5], mid], w: 4.2, main: true });
  }
  for (let k = 0, n = F === 'organique' ? (o.town ? Math.round(o.need / 8) : o.walled ? Math.round(o.need / 20) : o.need > 18 ? 1 : 0) : F === 'polycentrique' ? Math.round(o.need / 16) : F === 'radiale' ? Math.round(o.need / 14) : 0; k < n; k++) { // venelles
    const a = R() * 6.28, r0 = Rt * (0.15 + R() * 0.75); let x = Math.cos(a) * r0, z = Math.sin(a) * r0, h = a + (R() < 0.5 ? 1 : -1) * (Math.PI / 2 + (R() - 0.5) * 0.9);
    const pts = [[x, z]], w = laneW(x, z);
    for (let d = 0, len = 40 + R() * 70; d < len; d += 10) { h += (R() - 0.5) * 0.55; x += Math.cos(h) * 10; z += Math.sin(h) * 10; pts.push([x, z]); }
    sts.push({ pts, w });
  }
  const segs = sts.flatMap((st) => st.pts.slice(1).map((b, i) => ({ a: st.pts[i], b, w: st.w })));
  // Distance au centre mesurée le long des rues (Dijkstra), et non à vol d'oiseau : le bourg s'étire le long de
  // ses routes. On en tire une « pression » d'occupation, forte au centre, faible en lisière.
  const nodes = [], nh = new Map(), nk = (x, z) => Math.floor(x / 6) + ',' + Math.floor(z / 6);
  sts.forEach((st, si) => { let prev = -1; for (const q of sub(st.pts, 3)) { const i = nodes.length, k = nk(q.x, q.z); nodes.push({ x: q.x, z: q.z, si, c: Infinity, e: prev >= 0 ? [[prev, 3 * (st.main ? 1 : 1.15)]] : [] }); if (prev >= 0) nodes[prev].e.push([i, 3 * (st.main ? 1 : 1.15)]); if (!nh.has(k)) nh.set(k, []); nh.get(k).push(i); prev = i; } });
  const around = (x, z, fn) => { const cx = Math.floor(x / 6), cz = Math.floor(z / 6); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of nh.get((cx + i) + ',' + (cz + j)) || []) fn(n); };
  nodes.forEach((a, i) => around(a.x, a.z, (j) => { const b = nodes[j], d = Math.hypot(a.x - b.x, a.z - b.z); if (j !== i && b.si !== a.si && d < 4.5) a.e.push([j, d]); })); // carrefours
  { const heap = [], push = (c, i) => { heap.push([c, i]); let k = heap.length - 1; while (k > 0) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let m = k; const a = 2 * k + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    nodes.forEach((n, i) => { const d = Math.hypot(n.x, n.z); if (d < o.core + 8) { n.c = d; push(d, i); } });
    const run = () => { while (heap.length) { const [c, i] = pop(); if (c > nodes[i].c) continue; for (const [j, w] of nodes[i].e) if (c + w < nodes[j].c) { nodes[j].c = c + w; push(c + w, j); } } };
    run();
    for (let pass = 0; pass < 3; pass++) { // une rue qui ne touche aucune autre est rattachée au réseau par son point le plus proche
      const done = nodes.filter((n) => n.c < Infinity); let any = false;
      sts.forEach((st, si) => { const mine = nodes.map((n, i) => [n, i]).filter(([n]) => n.si === si); if (!mine.length || mine.some(([n]) => n.c < Infinity) || !done.length) return;
        let best = null; for (const [n, i] of [mine[0], mine[mine.length - 1], mine[mine.length >> 1]]) for (const m of done) { const c = m.c + Math.hypot(m.x - n.x, m.z - n.z) * 1.3; if (!best || c < best[0]) best = [c, i]; }
        nodes[best[1]].c = best[0]; push(best[0], best[1]); any = true; });
      if (!any) break; run();
    } }
  const netAt = (x, z) => { let best = Infinity; around(x, z, (i) => { const n = nodes[i], c = n.c + Math.hypot(n.x - x, n.z - z); if (c < best) best = c; }); return best < Infinity ? best : Math.hypot(x, z) * 1.6 + 20; };
  const pressure = (net) => 0.12 + 0.88 * Math.exp(-net / Math.max(60, Rt));
  const lots = [], cells = new Map(), key = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16);
  // Rues rangées par cases, pour tester vite une emprise ; l'emprise est sondée sur toute sa surface (grille de
  // points), pas seulement à ses coins : une venelle ne peut plus passer entre deux coins d'une grande parcelle.
  const sg = new Map(), sk = (x, z) => Math.floor(x / 14) + ',' + Math.floor(z / 14);
  for (const g of segs) { const m = g.w / 2 + 1.5; for (let x = Math.floor((Math.min(g.a[0], g.b[0]) - m) / 14); x <= Math.floor((Math.max(g.a[0], g.b[0]) + m) / 14); x++) for (let z = Math.floor((Math.min(g.a[1], g.b[1]) - m) / 14); z <= Math.floor((Math.max(g.a[1], g.b[1]) + m) / 14); z++) { const k = x + ',' + z; if (!sg.has(k)) sg.set(k, []); sg.get(k).push(g); } }
  const onStreet = (x, z, pad) => { for (const g of sg.get(sk(x, z)) || []) if (segDist(x, z, g.a, g.b) < g.w / 2 + pad) return true; return false; };
  const probe = (l) => { const c = Math.cos(l.rot), s = Math.sin(l.rot), nu = Math.max(2, Math.ceil(l.hw * 2 / 1.6)), nv = Math.max(2, Math.ceil(l.hd * 2 / 1.6)), out = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = (i / nu * 2 - 1) * l.hw, v = (j / nv * 2 - 1) * l.hd; out.push([l.x + u * c + v * s, l.z - u * s + v * c]); } return out; };
  const fits = (l) => {
    for (const q of probe(l)) { if (onStreet(q[0], q[1], 0.1)) return false; if (ring) for (let i = 1; i < ring.length; i++) if (segDist(q[0], q[1], ring[i - 1], ring[i]) < 4) return false; }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const m of cells.get(key(l.x + i * 16, l.z + j * 16)) || []) if (overlap(l, m)) return false;
    return true;
  };
  const walk = (st, big) => {
    if (st.noLots) return;
    const P = sub(st.pts, 2);
    // Rythme des façades : chaque rue a son module, et la largeur d'une maison dépend de celle de sa voisine
    // (suite corrélée), au lieu d'un tirage indépendant. Les parcelles s'élargissent vers la lisière.
    const mod = 0.94 + R() * 0.12;
    for (const side of st.sides || [1, -1]) for (let i = 2 + Math.floor(R() * 3), r = 1; i < P.length - 2;) {
      const cl = o.town ? wealthAt(P[i].x, P[i].z) : null, Q = cl ? QUARTER[cl] : null;
      const net = netAt(P[i].x, P[i].z), pr = pressure(net), wide = 1.3 - 0.42 * pr;
      r = 0.75 * r + 0.25 * (0.85 + R() * 0.3);
      const f = big ? 11 : Q ? Math.min(Q.f[1] * 1.3, Math.max(Q.f[0], (Q.f[0] + Q.f[1]) / 2 * mod * r * wide)) : Math.min(11, Math.max(6.5, 8.2 * mod * r * (1.15 - 0.2 * pr))), dep = big ? 13 : Q ? Q.dep : 6 + R() * 2;
      const j = Math.min(P.length - 1, i + Math.round(f / 2)), m = P[Math.round((i + j) / 2)], nx = -m.tz * side, nz = m.tx * side, off = st.w / 2 + (o.town ? 0.25 : (0.6 + R() * 2.4) * K) + dep / 2;
      const l = { x: m.x + nx * off, z: m.z + nz * off, f, dep, hw: f / 2, hd: dep / 2, rot: Math.atan2(-nx, -nz), nx: -nx, nz: -nz, wealth: cl, big, main: !!st.main, net, p: pr };
      l.dist = Math.hypot(l.x, l.z);
      if (Math.hypot(m.x, m.z) > o.core && l.dist < Rmax && ok(l.x, l.z) && !plazas.some((c) => Math.hypot(l.x - c.x, l.z - c.z) < c.r + Math.hypot(l.hw, l.hd)) && fits(l)) { lots.push(l); const k = key(l.x, l.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(l); i = j + (big ? 6 : o.town ? (R() < 0.07 * K ? 2 : 0) : Math.max(1, Math.round((2 + R() * 3) * K / 2))); /* maisons indépendantes : 2 à 5 m d'écart, selon la densité de la forme */ if (big) return; }
      else i += 1;
    }
  };
  for (const st of sts.filter((x) => x.main).slice(0, 3)) walk({ ...st, pts: st.pts.slice(1) }, true); // quelques grandes parcelles près du centre : chapelle, moulin
  for (const st of sts) walk(st, false);
  if (F === 'dispersee') for (let k = 0; k < o.need * 60 && lots.length < o.need + 4; k++) { // maisons semées dans la campagne, chacune à sa guise
    const a = R() * 6.28, r = o.core + 6 + Math.sqrt(R()) * Rt * 1.1, rot = R() * 6.28, f = 7.5 + R() * 2, dep = 6 + R() * 2;
    const l = { x: Math.cos(a) * r, z: Math.sin(a) * r, f, dep, hw: f / 2, hd: dep / 2, rot, nx: Math.sin(rot), nz: Math.cos(rot), wealth: null };
    l.dist = Math.hypot(l.x, l.z); l.net = l.dist * 1.3; l.p = pressure(l.net);
    if (ok(l.x, l.z) && !lots.some((m) => Math.hypot(m.x - l.x, m.z - l.z) < 15 + R() * 25 + l.hw + m.hw) && fits(l)) { lots.push(l); const kk = key(l.x, l.z); if (!cells.has(kk)) cells.set(kk, []); cells.get(kk).push(l); }
  }
  // Le bourg grandit de proche en proche : surtout en rond autour de sa place, un peu plus loin le long de ses rues.
  // (Classer par la seule distance le long des rues l'étirait en étoile, avec de grands vides entre les branches.)
  for (const l of lots) l.grow = 0.72 * l.dist + 0.28 * l.net;
  lots.sort((a, b) => a.grow - b.grow);
  // Un rectangle orienté est-il libre ? (ni sur une rue, ni sur une autre emprise)
  const clear = (rect, others) => { for (const q of probe(rect)) if (onStreet(q[0], q[1], 0.3)) return false; return ok(rect.x, rect.z) && !others.some((m) => Math.abs(m.x - rect.x) < 60 && Math.abs(m.z - rect.z) < 60 && overlap(rect, m)); };
  return { lots, ring, plazas, clear, onStreet, mains: sts.filter((x) => x.main && !x.palace), streets(reach, keep, palaceReach = 0) { // tronçons de rue jusqu'au bord du bourg ; les routes vont un point plus loin pour se raccorder
    const out = [];
    for (const st of sts) for (let i = 1; i < st.pts.length; i++) {
      const a = st.pts[i - 1], b = st.pts[i], ra = Math.hypot(a[0], a[1]), mid = Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      if (st.palace ? Math.max(ra, Math.hypot(b[0], b[1])) > palaceReach : st.road ? ra > reach + 5 : st.main ? ra > reach : !keep((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue; /* les grandes rues sortent des murs et traversent les faubourgs */
      const cut = F === 'groupee' ? o.core + 2 : o.core - 4, rb = Math.hypot(b[0], b[1]); // autour de la chapelle centrale, les rues s'arrêtent au parvis
      if (ra < cut && rb < cut) continue;
      const clip = (u, v) => { const ru = Math.hypot(u[0], u[1]), rv = Math.hypot(v[0], v[1]), t = (cut - ru) / (rv - ru || 1); return [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; }; // tronçon rogné au bord du cœur
      out.push({ a: ra < cut ? clip(a, b) : a, b: rb < cut ? clip(b, a) : b, w: st.w, main: !!st.main, surf: st.surf, ruts: st.ruts, rank: st.rank });
    }
    return out;
  } };
}
// Garde seulement les parcelles dont la porte est reliée à la place par un chemin praticable : pas de
// maison enclavée derrière ses voisines. `solids` : les autres emprises (bâtiments écrits à la main).
function reachable(lots, solids, from, radius) {
  const st = 1.5, N = Math.ceil(radius * 2 / st) + 2, grid = new Uint8Array(N * N), ix = (v) => Math.floor((v + radius) / st);
  for (const l of [...lots, ...solids]) { // 1 = occupé (emprise élargie de la carrure d'un marcheur)
    const c = Math.cos(l.rot || 0), s = Math.sin(l.rot || 0), r = Math.hypot(l.hw, l.hd) + 1;
    for (let i = Math.max(0, ix(l.x - r)); i <= Math.min(N - 1, ix(l.x + r)); i++) for (let j = Math.max(0, ix(l.z - r)); j <= Math.min(N - 1, ix(l.z + r)); j++) {
      const dx = (i + 0.5) * st - radius - l.x, dz = (j + 0.5) * st - radius - l.z;
      if (Math.abs(dx * c - dz * s) < l.hw + 0.75 && Math.abs(dx * s + dz * c) < l.hd + 0.75) grid[j * N + i] = 1;
    }
  }
  const todo = [[ix(from.x), ix(from.z)]]; grid[todo[0][1] * N + todo[0][0]] = 2;
  while (todo.length) { const [i, j] = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < N && z < N && !grid[z * N + x]) { grid[z * N + x] = 2; todo.push([x, z]); } } }
  return lots.filter((l) => { const x = ix(l.x + l.nx * (l.hd + 1.6)), z = ix(l.z + l.nz * (l.hd + 1.6)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (grid[(z + b) * N + x + a] === 2) return true; return false; });
}

// Enceinte : contour irrégulier qui enveloppe les maisons, secteur par secteur
function ringAround(lots, core, keepOut) {
  const B = 40, r = new Array(B).fill(0);
  for (const l of lots) { const k = Math.floor((Math.atan2(l.z, l.x) + Math.PI) / (2 * Math.PI) * B) % B; r[k] = Math.max(r[k], l.dist + Math.hypot(l.hw || 5, l.hd || 5)); }
  for (let pass = 0; pass < 3; pass++) for (let k = 0; k < B; k++) r[k] = Math.max(r[k], core + 6, 0.9 * r[(k + 1) % B], 0.9 * r[(k + B - 1) % B]);
  const at = (t) => { const u = ((t + Math.PI) / (2 * Math.PI) * B - 0.5 + B) % B, i = Math.floor(u), f = u - i; return r[i] * (1 - f) + r[(i + 1) % B] * f + 8; };
  const pts = [];
  for (let k = 0; k < 72; k++) {
    const t = -Math.PI + k / 72 * 2 * Math.PI; let rr = at(t);
    while (rr > core + 8 && keepOut.some((d) => Math.hypot(Math.cos(t) * rr - d[0], Math.sin(t) * rr - d[1]) < d[2])) rr -= 4; // l'enceinte contourne les terrains réservés
    pts.push([Math.cos(t) * rr, Math.sin(t) * rr]);
  }
  pts.push(pts[0]);
  return { pts, at };
}
// Forme d'un bourg, selon sa taille, son pays, son milieu, et la présence d'une rivière.
// (Formes prévues pour d'autres peuples ou d'autres reliefs, non construites ici : littorale, insulaire,
// en terrasses, en éperon, troglodytique, suspendue, souterraine.)
export const FORMES = { lineaire: 'linéaire', circulaire: 'circulaire', concentrique: 'concentrique', radiale: 'radiale', quadrillee: 'quadrillée', organique: 'organique', dispersee: 'dispersée', groupee: 'groupée', etoile: 'en étoile', fluviale: 'fluviale', polycentrique: 'polycentrique' };
export function formOf(s, n, arch, biome, wl) {
  const r = rngOf('forme:' + s.id)(), river = riverNear(s.gx, s.gz), damier = ['ouest', 'stir', 'sud'].includes(arch) && !wl;
  if (s.type === 'hamlet') return biome === 'hills' || biome === 'forest' ? (r < 0.55 ? 'dispersee' : 'lineaire') : r < 0.4 ? 'circulaire' : r < 0.75 ? 'lineaire' : 'dispersee';
  if (n > 500) return 'polycentrique';
  if (river && river.d < 240 && n >= 8 && n <= 80 && r < 0.8) return 'fluviale';
  if (n <= 15) return biome === 'hills' || biome === 'forest' ? (r < 0.5 ? 'dispersee' : 'lineaire') : r < 0.4 ? 'circulaire' : r < 0.8 ? 'lineaire' : 'dispersee';
  if (n <= 60) {
    if (damier && r < 0.3) return 'quadrillee';
    if (arch === 'est' || arch === 'centre') return n <= 36 && r < 0.45 ? 'circulaire' : r < 0.72 ? 'lineaire' : n >= 26 ? 'groupee' : 'etoile';
    if (biome === 'forest' || biome === 'marsh') return r < 0.6 ? 'lineaire' : 'etoile';
    return r < 0.35 && n >= 26 ? 'groupee' : r < 0.7 ? 'etoile' : 'lineaire';
  }
  if (n <= 250) return damier && r < 0.4 ? 'quadrillee' : r < 0.3 ? 'etoile' : r < 0.55 ? 'radiale' : r < 0.8 ? 'organique' : 'concentrique';
  return r < 0.5 ? 'concentrique' : 'organique';
}

// Niveau de défense d'un bourg : 0 rien, 0,5 palissade, 1 mur de pierre, 2 double enceinte, 3 triple
export function wallLevel(s) {
  if (s.type) return 0;
  const pop = gamePop(s), r = rngOf('mur:' + s.id)(), east = s.gx / 1000 > 395; // on se fortifie davantage près de la Sylvanie
  return pop >= 8000 ? 3 : pop >= 4000 ? 2 : pop >= 1500 ? 1 : pop >= 600 ? (r < (east ? 0.75 : 0.4) ? 1 : 0.5) : pop >= 250 ? (r < (east ? 0.7 : 0.3) ? 0.5 : 0) : pop >= 100 && east && r < 0.3 ? 0.5 : 0;
}

function streets(town, extent) {
  const p = [], pz = town ? 7 : LOT, every = town ? 7 : 3;
  for (let k = -Math.ceil(extent / LOT / 3) * 3; k * LOT <= extent; k += 3) p.push([[k * LOT, -extent], [k * LOT, extent]]);
  for (let k = -Math.ceil(extent / pz / every) * every; k * pz <= extent; k += every) p.push([[-extent, k * pz], [extent, k * pz]]);
  return p;
}
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}
const keeperOf = (cfg, zid, k, use, R) => { const id = `${zid}:k${k}`; cfg.npcs.push({ id, name: `${pick(R, FIRST)} ${pick(R, LAST)}`, title: ROLES[use].title, role: ROLES[use].role, x: 0, z: 0, art: ROLES[use].art, face: face(R) }); return id; };

// Complète une zone (vide ou écrite à la main) : bâtiments, habitants, champs, selon le type de lieu.
function populate(zid, cfg, s) {
  const R = rngOf(s.id), pop = gamePop(s), biome = biomeName(s.gx, s.gz), town = isTown(s);
  cfg.buildings = cfg.buildings || []; cfg.npcs = cfg.npcs || []; cfg.paths = cfg.paths || [];
  cfg.biome = biome; cfg.arch = cfg.arch || archOf(s); // architecture du pays, sauf si la zone impose la sienne
  const authored = cfg.buildings.filter((b) => b.kind === 'house' || b.kind === 'temple');
  cfg.keepOut = cfg.keepOut || [];
  const keep = cfg.keepOut || []; // disques interdits : [x, z, rayon]
  const allowed = (x, z) => { const r = riverNear(s.gx + x, s.gz + z); return !(r && r.d < r.w + 16) && !keep.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2]) && (!cfg.sector || cfg.sector(x, z)); };
  let extent = 20;
  if (s.type === 'farm' || s.type === 'mill') { // ferme et moulin : la composition commune aux lieux-dits et aux sites ruraux (habitat-rural.js)
    const C = composition(s.type === 'farm' ? 'ferme' : 'moulin', { implantation: 'lieu-dit', cle: s.id, milieu: milieuDe(biomeAt(s.gx, s.gz)) }), last = s.name.replace('Ferme ', ''), MODELE = { meule: 'hay_pile', champ: 'hay_bale', puits: 'hay_bale', cloture: 'trough', charrette: 'wheelbarrow', tas_de_bois: 'tas_de_bois', billes: 't_woodpile', sechoir: 'q_farmcrate_empty', souche: 't_barrel', muret: 'rubble_large', enclos: 'trough', abreuvoir: 'trough', pierres: 'rubble_half', tourbe: 't_crate_stack', barque: 't_barrel_tub' };
    for (const e of C.elements) { if (e.batiment) { const tenu = e.index === 0, b = { kind: 'house', id: e.id, x: e.x, z: e.z, w: e.w, d: e.d, h: e.h, door: e.porte, use: e.usage, sign: tenu ? s.name : e.enseigne || `Grange ${last}`, floors: 1 }; if (e.role === 'moulin') b.mill = true; if (tenu) b.keeper = keeperOf(cfg, zid, 0, s.type, R); if (e.cave) b.cellar = R() < e.cave; cfg.buildings.push(b); }
      else if (e.role === 'puits' && e.fixe) cfg.buildings.push({ kind: 'well', x: e.x, z: e.z });
      else if (e.amenagement && MODELE[e.role]) cfg.props = (cfg.props || []).concat([{ model: MODELE[e.role], x: e.x, z: e.z, s: 1, ry: e.angle }]); } /* aménagements du milieu : posés hors des portes, sans collision */
    extent = C.extent;
  } else if (s.type === 'castle') { // enceinte à tours rondes, donjon, logis, écuries, forge
    cfg.enclosure = { x: 0, z: -6, w: 78, d: 72, gate: 's', towers: true };
    cfg.buildings.push({ kind: 'keep', id: 'g0', x: 0, z: -22, w: 14, d: 14, door: 's', use: 'keep', sign: 'Donjon', floors: 3, cellar: { name: 'Cachots', label: 'Descendre aux cachots' }, keeper: keeperOf(cfg, zid, 0, 'keep', R) },
      { kind: 'house', id: 'g1', x: -24, z: 2, w: 12, d: 10, door: 'e', use: 'house', shape: 'l', wall: 'pierre', roof: 'ardoise', sign: 'Logis seigneurial', floors: 1, cellar: true, wealth: 'rich' },
      { kind: 'house', id: 'g2', x: 24, z: 6, w: 10, d: 8, door: 'w', use: 'stable', sign: 'Écuries', floors: 1 },
      { kind: 'house', id: 'g3', x: 24, z: -16, w: 8, d: 7, door: 'w', use: 'forge', sign: 'Forge du château', keeper: keeperOf(cfg, zid, 3, 'forge', R) }, { kind: 'well', x: 4, z: 4 });
    for (let k = 0; k < 4; k++) cfg.npcs.push({ id: `${zid}:v${k}`, name: `${pick(R, FIRST)} ${pick(R, LAST)}`, title: 'Garde du château', role: 'villager', x: [-4, 4, -14, 14][k], z: [26, 26, -4, 10][k], art: { kind: 'model', model: 'knight', hold: ['1H_Sword', 'Rectangle_Shield'], tint: '#b8c0b0' }, face: face(R) });
    extent = 48;
  } else if (s.type === 'monastery') {
    cfg.enclosure = { x: 0, z: -4, w: 62, d: 58, gate: 's' };
    cfg.buildings.push({ kind: 'temple', id: 'g0', x: 14, z: -14, w: 10, d: 14, h: 7, door: 'w', use: 'temple', sign: 'Abbatiale', keeper: keeperOf(cfg, zid, 0, 'abbey', R), cellar: { name: 'Crypte de l\'abbaye', label: 'Descendre à la crypte' } },
      { kind: 'house', id: 'g1', x: -15, z: -16, w: 12, d: 8, h: 5, door: 'e', use: 'dormitory', sign: 'Dortoir des moines', floors: 1, cellar: true },
      { kind: 'house', id: 'g2', x: -16, z: 6, w: 10, d: 7, h: 4.5, door: 'e', use: 'stable', sign: 'Grange de l\'abbaye', floors: 1 }, { kind: 'well', x: 0, z: -2 });
    for (let k = 0; k < 3; k++) cfg.npcs.push({ id: `${zid}:v${k}`, name: `Frère ${pick(R, FIRST)}`, title: 'Moine', role: 'villager', x: -4 + k * 5, z: 4 + k * 3, art: { kind: 'model', model: 'mage', hide: ['Mage_Hat'], tint: '#8a7a68' }, face: face(R) });
    extent = 38;
  } else {
    const want = s.type === 'hamlet' ? Math.max(3, Math.round(pop / 5)) : buildingCount(s);
    // Place centrale à la mesure du lieu : 15 à 30 m de côté au village, 25 à 50 m au bourg, 50 à 100 m dans la capitale
    const eco = s.type ? { role: 'agricole', res: 'grain' } : roleOf(s, want, biome); cfg.role = eco.role; cfg.resource = eco.res;
    const cls = SIZES.findIndex(([max]) => want <= max); let plazaR = Math.round([6, 8, 11, 15, 19, 25, 34][cls] * (eco.role === 'carrefour' ? 1.3 : 1)); // un carrefour a un plus grand marché
    let core = authored.length ? 46 : plazaR + 5; // rayon réservé au cœur écrit à la main, ou à la place
    const pathNear = (x, z) => cfg.paths.some((p) => p.some((q, i) => i && segDist(x, z, p[i - 1], q) < 8));
    const okLot = (x, z) => Math.hypot(x, z) > core && allowed(x, z) && (!authored.length || !pathNear(x, z));
    const need = Math.max(0, want - authored.length), wl = cfg.walls ?? wallLevel(s);
    // Forme du bourg (voir formOf) ; fortifié ou non, c'est une affaire à part (wl)
    let forme = cfg.forme || (authored.length ? 'organique' : formOf(s, want, cfg.arch, biome, wl));
    const hasTemple = !s.type && pop >= 120 && !authored.length;
    if (forme === 'groupee' && !hasTemple) forme = 'etoile';
    if (forme === 'fluviale' && !riverNear(s.gx, s.gz)) forme = 'lineaire';
    cfg.forme = forme; cfg.pave = town ? (want >= 500 ? 2 : 1) : 0; // grandes rues pavées en ville, toutes les rues dans la capitale
    if (forme === 'lineaire' && !authored.length) { plazaR = 5; core = 9; } // un village-rue n'a pas de grande place : les maisons se suivent sans trou au milieu
    if (forme === 'groupee') { // l'édifice autour duquel on se serre : la chapelle, au centre
      cfg.buildings.push({ kind: 'temple', id: 'centre', x: 0, z: 0, w: 10, d: 13, h: 6.5, door: 's', use: 'temple', sign: 'Chapelle de Sigmar', floors: 0, keeper: keeperOf(cfg, zid, 'c', 'temple', R) });
      core = 12; cfg.plaza = { x: 0, z: 14, r: 5 }; cfg.start = { x: 0, z: 17, yaw: 0 };
    }
    if (forme === 'circulaire') cfg.plaza = { x: 0, z: 0, r: 4 };
    const tp = forme === 'quadrillee' && town ? townPlan(R, okLot) : null, op = forme !== 'quadrillee' ? organicPlan(s, R, okLot, { town, need, core, inner: wl >= 2, walled: wl > 0, forme }) : null;
    if (op?.plazas.length) cfg.plazas = op.plazas;
    const free = op ? op.lots.filter((l) => !l.big) : tp ? tp.lots : lots(false, 14, okLot), bigLots = op ? op.lots.filter((l) => l.big) : [];
    // En ville, on ne remplit pas les rangées bout à bout : des parcelles restent en cours et en jardins, d'autant plus
    // que le quartier est aisé. Le quartier pauvre, lui, reste serré. (`spread` règle l'étalement ; 0 = au plus compact)
    if (op && town) {
      const spread = cfg.spread ?? 1, h = (l) => { const v = Math.sin(l.x * 12.9898 + l.z * 78.233) * 43758.5453; return v - Math.floor(v); };
      // Occupation : presque continue au centre, de plus en plus trouée de jardins vers la lisière (pression faible)
      for (const l of free) { const cov = 1 - spread * (l.wealth === 'poor' ? 0.03 : 0.05 + 0.3 * (1 - l.p)); l.rank = h(l) < cov ? l.grow : l.grow + 1e4; }
      free.sort((a, b) => a.rank - b.rank);
    }
    // Ville close de pierre : un cinquième des maisons reste hors les murs, en faubourgs le long des routes
    const faub = op && wl >= 1 && need >= 60 ? Math.round(need * 0.2) : 0, inner = need - faub;
    let chosen = free.slice(0, inner);
    if (op) { // on écarte les maisons enclavées, et on les remplace par les parcelles suivantes
      const solids = authored.map((b) => ({ x: b.x, z: b.z, hw: b.w / 2, hd: b.d / 2 })), from = cfg.start || { x: 0, z: 9 };
      for (let pass = 0, next = inner; pass < 3; pass++) {
        const okL = reachable(chosen, solids, from, Math.max(...chosen.map((l) => l.dist), 40) + 40);
        const miss = chosen.length - okL.length; chosen = okL;
        if (!miss) break;
        chosen.push(...free.slice(next, next + miss)); next += miss;
      }
    }
    const asLot = (l) => (l.rot != null ? l : { ...l, dist: Math.hypot(l.x, l.z), hw: (l.w || LOT) / 2, hd: (l.d || LOT) / 2 });
    const outer = wl > 0 ? ringAround(chosen.map(asLot), core, keep) : null, nInside = chosen.length;
    // Emplacement de la demeure du seigneur, réservé d'avance juste derrière le rempart nord (ou les dernières maisons) :
    // ni faubourg, ni grange, ni jardin ne s'y installe.
    const palBig = pop >= 5000, palW = pop >= 10000 ? 72 : palBig ? 60 : 32, palD = pop >= 10000 ? 38 : palBig ? 32 : 20, palM = wl >= 3 ? 14 : 5;
    const palNorth = Math.max(core + 6, ...(outer ? outer.pts.filter((q) => q[1] < 0 && Math.abs(q[0]) < palW / 2 + palM + 6).map((q) => -q[1] + 6) : chosen.map(asLot).filter((l) => l.z < 0 && Math.abs(l.x) < palW / 2 + palM + 6).map((l) => -l.z + Math.hypot(l.hw, l.hd) + 2)));
    const pal = town ? { x: 0, z: -(palNorth + palD / 2 + palM), hw: palW / 2 + palM + 2, hd: palD / 2 + palM + 2, rot: 0 } : null;
    const offPal = (o) => !pal || !overlap(pal, o.rot != null ? o : { ...asLot(o), rot: 0 });
    if (faub) { // faubourgs : parcelles des grandes rues, au-delà du rempart
      const taken = new Set(chosen);
      chosen.push(...free.filter((l) => !taken.has(l) && offPal(l) && l.main && l.dist > outer.at(Math.atan2(l.z, l.x)) + 9).slice(0, need - chosen.length).map((l) => Object.assign(l, { faub: true, wealth: R() < 0.6 ? 'poor' : 'mid' })));
      // s'il manque de place le long des grandes rues : d'abord les autres rues hors les murs, puis l'intérieur
      for (const pred of [(l) => l.dist > outer.at(Math.atan2(l.z, l.x)) + 9, (l) => l.dist + Math.hypot(l.hw || 5, l.hd || 5) < outer.at(Math.atan2(l.z, l.x)) - 9]) {
        if (chosen.length >= need) break;
        const got = new Set(chosen), out2 = pred === undefined;
        chosen.push(...free.filter((l) => !got.has(l) && offPal(l) && pred(l)).slice(0, need - chosen.length).map((l, i, arr) => (pred(l) && l.dist > outer.at(Math.atan2(l.z, l.x)) ? Object.assign(l, { faub: true, wealth: 'poor' }) : l)));
      }
    }
    if (op && faub) { // les faubourgs ajoutés passent le même contrôle : pas de maison enclavée derrière ses voisines
      const solidsF = authored.map((b) => ({ x: b.x, z: b.z, hw: b.w / 2, hd: b.d / 2 })), fromF = cfg.start || { x: 0, z: 9 };
      for (let pass = 0; pass < 3; pass++) {
        const okF = reachable(chosen, solidsF, fromF, Math.max(...chosen.map((l) => l.dist), 40) + 40); if (okF.length === chosen.length) break;
        const got = new Set(okF), lost = chosen.filter((l) => !got.has(l)), used = new Set(chosen);
        chosen = [...okF, ...free.filter((l) => !used.has(l) && offPal(l) && l.dist > outer.at(Math.atan2(l.z, l.x)) + 9).slice(0, lost.length).map((l) => Object.assign(l, { faub: true, wealth: 'poor' }))];
      }
    }
    const have = new Set(authored.map((b) => b.use || (b.kind === 'temple' ? 'temple' : 'house')));
    if (cfg.forme === 'groupee') have.add('temple');
    const extra = s.type || authored.length ? [] : eco.role === 'carrefour' ? (pop >= 60 ? ['tavern', 'stable'] : ['tavern']) : eco.role === 'artisan' ? [...Array(1 + Math.round(want / 25)).fill('craft'), ...(eco.res === 'minerai' ? ['forge'] : [])] : eco.role === 'agricole' && want >= 15 ? ['craft'] : [];
    if (s.relay && !s.type) { const sv = services(pop); if (!sv.includes('tavern')) extra.push('tavern'); if (!sv.includes('stable')) extra.push('stable'); } // relais de diligence : de quoi dormir, et une écurie pour changer les chevaux
    const uses0 = (s.type ? [] : [...services(pop), ...extra]).filter((u) => { if (have.has(u)) { have.delete(u); return false; } return true; }); // les services écrits à la main comptent
    // Répartition : la taverne, la chapelle et les commerces de bouche sur la place ; les autres boutiques et les artisans
    // sur les rues ; la forge, l'écurie et l'armurier vers les sorties (le feu, le bruit et les chevaux loin du cœur).
    const shopList = commerces(pop, uses0.filter((u) => u === 'shop').length), uses = [], trades = [], N = chosen.length; let si = 0;
    const items = uses0.map((u) => { const c = u === 'shop' ? shopList[si++] : null; return { u, c, lieu: c ? c.lieu : LIEU[u] || 'place' }; });
    const put = (it, k) => { uses[k] = it.u; trades[k] = it.c; };
    { let k = 0; for (const it of items.filter((q) => q.lieu === 'place')) { while (uses[k]) k++; if (k < N) put(it, k); }
      if (s.relay) { const st = items.find((q) => q.u === 'stable' && !q.done); if (st) { let j = 0; while (uses[j]) j++; if (j < N) { put(st, j); st.done = true; } } } // l'écurie du relais tient à l'auberge
      const rue = items.filter((q) => q.lieu === 'rue'), porte = items.filter((q) => q.lieu === 'porte' && !q.done);
      rue.forEach((it, i) => { let j = Math.min(N - 1, Math.round(N * (0.2 + 0.3 * (i + 0.5) / rue.length))); while (j < N && uses[j]) j++; if (j >= N) { j = 0; while (uses[j]) j++; } if (j < N) put(it, j); });
      porte.forEach((it, i) => { let j = Math.min(N - 1, Math.round(N * (0.6 + 0.35 * (i + 0.5) / porte.length))); while (j < N && uses[j]) j++; if (j >= N) { j = N - 1; while (j >= 0 && uses[j]) j--; } if (j >= 0 && j < N) put(it, j); }); }
    const innNames = [...INNS].sort(() => R() - 0.5);
    const millAt = !s.type && !town && pop >= 80 && chosen.length > 6 ? chosen.length - 1 : -1; // le moulin à l'écart, en bout de village
    const jobList = jobsFor(town, eco.role, eco.res); let relayNamed = false; // les métiers du lieu
    if (s.relay || town) jobList.push('Palefrenier', 'Postillon'); if (s.relay) jobList.push('Palefrenier', 'Postillon', 'Palefrenier', 'Servante');
    chosen.forEach((l0, k) => {
      let l = l0;
      const craft = uses[k] === 'craft', use = k === millAt ? 'mill' : craft ? 'shop' : uses[k] || 'house', big = use !== 'house';
      if ((use === 'temple' || use === 'mill') && bigLots.length) { // la chapelle et le moulin prennent une grande parcelle, sans masquer la porte d'une voisine
        const bi = bigLots.findIndex((g) => offPal(g) && !chosen.some((m) => m !== l0 && overlap(g,asLot(m))) && !chosen.some((m) => m !== l0 && m.nx != null && Math.hypot(m.x + m.nx * (m.hd + 1.5) - g.x, m.z + m.nz * (m.hd + 1.5) - g.z) < Math.hypot(g.hw, g.hd) + 3));
        if (bi >= 0) l = chosen[k] = bigLots.splice(bi, 1)[0];
      }
      // L'auberge se déploie vers l'arrière : la porte conserve son point sur la rue.
      // Aucun déplacement des voisins, aucune extension forcée sur un rempart ou une rue.
      if (use === 'tavern' && op && l.rot != null) {
        const others = [...chosen.filter((m) => m !== l).map(asLot), ...authored.filter((b) => b.w).map((b) => ({ ...b, hw: b.w / 2, hd: b.d / 2, rot: b.rot || 0 }))];
        const from = cfg.start || { x: 0, z: 9 };
        const solids=authored.filter((b)=>b.w).map((b)=>({x:b.x,z:b.z,hw:b.w/2,hd:b.d/2,rot:b.rot||0}));
        let auparavant=null;
        const target = s.relay ? [16, 20] : town ? [14, 17] : [11, 13];
        const fitsInn = (g) => {
          if (!offPal(g) || !op.clear(g, others) || bigLots.some(q=>q!==g&&overlap(g,q)) || !cornersOf(g).every(([x,z]) => allowed(x,z))) return false;
          if (outer && !cornersOf(g).every(([x,z]) => Math.hypot(x,z) < outer.at(Math.atan2(z,x)) - 4)) return false;
          if (op.ring && cornersOf(g).some(([x,z]) => op.ring.some((b,i) => i && segDist(x,z,op.ring[i-1],b)<4))) return false;
          const trial = [...chosen]; trial[k] = g;
          const radius=Math.max(...trial.map(q=>q.dist),...chosen.map(q=>q.dist),40)+40;
          auparavant ??= new Set(reachable(chosen,solids,from,radius));
          const apres=new Set(reachable(trial,solids,from,radius));
          return apres.has(g)&&[...auparavant].every(q=>q===l||apres.has(q));
        };
        // D'abord l'emplacement déjà réservé ; sinon une grande parcelle libre, avec le même identifiant.
        for (const [w,d] of [target,[11,13],[9,11]]) {
          const f = Math.max(l.f,w), dep = Math.max(l.dep,d), shift = (dep-l.dep)/2;
          const g = { ...l, x:l.x-l.nx*shift, z:l.z-l.nz*shift, f, dep, hw:f/2, hd:dep/2 };
          g.dist=Math.hypot(g.x,g.z);
          if (fitsInn(g)) { l=chosen[k]=g; break; }
        }
        if (l.f*l.dep < 95) {
          const bi=bigLots.findIndex((g)=>fitsInn(g));
          if(bi>=0) l=chosen[k]=bigLots.splice(bi,1)[0];
        }
      }
      const b = { kind: use === 'temple' ? 'temple' : 'house', id: 'g' + k, x: l.x, z: l.z, door: l.door, use,
        w: town ? 9 : big ? 9 : 7 + Math.floor(R() * 2), d: town ? 7 : big ? 8 : 6 + Math.floor(R() * 2), h: use === 'temple' ? 6.5 : use === 'mill' ? 9 : town ? 5.4 + Math.floor(R() * 3) * 0.6 : 4 + R(),
        floors: use === 'temple' ? 0 : town ? 2 : pop >= 500 || big ? 1 : R() < 0.4 ? 1 : 0, cellar: use === 'tavern' || (use === 'house' && R() < (town ? 0.45 : 0.12)) };
      if (use === 'mill') { b.mill = true; b.w = b.d = 7; }
      if (l.rot != null) { b.rot = l.rot; b.w = use === 'mill' ? Math.min(7, l.f) : l.f; b.d = use === 'mill' ? Math.min(7, l.dep) : l.dep; b.door = Math.abs(l.nx) > Math.abs(l.nz) ? (l.nx > 0 ? 'e' : 'w') : l.nz > 0 ? 's' : 'n'; } // tournée vers sa rue
      if (l.wealth) { // maison de ville : mitoyenne, à la mesure de sa parcelle et de son quartier
        if (l.rot == null) { b.w = l.w; b.d = l.d; }
        b.wealth = l.wealth; b.row = b.kind === 'house';
        b.floors = use === 'temple' ? 0 : l.wealth === 'poor' ? 2 + (R() < 0.5 ? 1 : 0) : l.wealth === 'mid' ? 1 + (R() < 0.5 ? 1 : 0) : 2;
      } else { b.wealth = R() < 0.3 ? 'poor' : 'mid'; if (use === 'house' && ['ouest', 'est'].includes(cfg.arch) && R() < 0.5) b.floors = Math.max(b.floors, 1); } // maisons hautes à l'ouest et à l'est
      if (use === 'tavern') { b.shape = 'simple'; b.floors = Math.max(1,b.floors); b.wealth = b.wealth === 'poor' ? 'mid' : b.wealth; }
      if (use === 'house' && b.wealth === 'poor' && !b.row) { b.shape = 'simple'; if (!['collines','marais'].includes(cfg.arch)) b.wall = 'sale'; b.floors = Math.min(1,b.floors); b.cellar = false; }
      if (big) {
        b.sign = use === 'tavern' ? (s.relay && !relayNamed ? (relayNamed = true, `Relais de poste « ${innNames[k % innNames.length]} »`) : innNames[k % innNames.length]) : use === 'temple' ? 'Chapelle de Sigmar' : use === 'shop' ? `${craft ? pick(R, CRAFTS[eco.res]) : trades[k]?.nom || 'Échoppe'} ${pick(R, LAST)}` : use === 'forge' ? `Forge ${pick(R, LAST)}` : use === 'mill' ? `Moulin ${pick(R, LAST)}` : town ? 'Relais de diligence' : 'Écurie';
        b.keeper = keeperOf(cfg, zid, k, use, R);
        if (use === 'shop' && !craft && trades[k]) { b.trade = trades[k].id; const kn = cfg.npcs[cfg.npcs.length - 1]; kn.trade = trades[k].id; kn.title = trades[k].nom === 'Tailleur' ? 'Tailleur' : trades[k].nom.replace(/erie$/, 'er').replace('Épicer', 'Épicier').replace(/^Librairie$/, 'Libraire').replace('Armurer', 'Armurier'); }
      }
      cfg.buildings.push(b);
    });
    // Passants : un échantillon de la population, pas chaque habitant
    const quota = Math.min(140, Math.max(2, Math.round(pop / 30))), FY = genererFoyers({ zid, quota, lots: chosen, metiers: jobList, ville: town, temple: cfg.buildings.some((b) => b.use === 'temple' || b.kind === 'temple') }), parId = Object.fromEntries(FY.foyers.map((f) => [f.id, f])); // les foyers d'abord, les individus ensuite
    for (let k = 0; k < quota; k++) { // environ un habitant sur trente est dans les rues
      const mb = FY.presents[k], Fo = mb && parId[mb.fid], l = (R(), Fo && chosen[Fo.lot]) || chosen[0] || { x: 0, z: 6, door: 'e' }, sx = (l.door === 'e' ? 1 : -1) * (l.w ? (l.w / 2 + 1.6) / 7.2 : 1);
      cfg.npcs.push({ id: `${zid}:v${k}`, name: `${pick(R, FIRST)} ${pick(R, LAST)}`, title: pick(R, jobList), role: 'villager', home: true, x: l.nx != null ? l.x + l.nx * (l.dep / 2 + 1.6) : l.x + sx * 7.2, z: l.nx != null ? l.z + l.nz * (l.dep / 2 + 1.6) : l.z + (R() - 0.5) * 4, art: null, face: face(R) });
      { const v = cfg.npcs[cfg.npcs.length - 1], t = pick(R, ['#a08a60', '#8a9a80', '#b09080', '#9080a0', '#7c6a58', '#a89878', '#6f8070']), q = R(); // l'habit selon le métier
        v.art = ['Garde', 'Milicien'].includes(v.title) ? { kind: 'model', model: 'knight', hold: ['1H_Sword', 'Rectangle_Shield'], tint: '#b8c0b0' } : q < 0.5 ? { kind: 'model', model: 'rogue_hooded', tint: t } : q < 0.8 ? { kind: 'model', model: 'mage', hide: ['Mage_Hat'], tint: t } : { kind: 'model', model: 'barbarian', tint: t };
        // Qui il est : un membre d'un foyer ; son nom, son âge, son titre, sa taille et sa tenue en découlent (et changent avec les années)
        if (mb) { const d = (Fo.membres.indexOf(mb) - (Fo.membres.length - 1) / 2) * 1.1; if (l.nx != null) { v.x += -l.nz * d; v.z += l.nx * d; } Object.assign(v, { membre: mb, foyer: Fo, artSecours: v.art }); appliquer(v, AN0); } }
    }
    FY.avenir.forEach((mb, k) => { const Fo = parId[mb.fid], l = chosen[Fo.lot] || { x: 0, z: 6 }; // enfants trop jeunes ou à naître : ils paraîtront avec les années
      cfg.npcs.push(appliquer({ id: `${zid}:n${k}`, role: 'villager', home: true, x: l.nx != null ? l.x + l.nx * (l.dep / 2 + 1.6) : l.x + 7.2, z: l.nx != null ? l.z + l.nz * (l.dep / 2 + 1.6) : l.z, face: face(((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(k * 131 + 77)), membre: mb, foyer: Fo }, AN0)); });
    extent = Math.max(core + 10, ...chosen.map((l) => (l.rot != null ? l.dist + Math.hypot(l.hw, l.hd) + 4 : Math.max(Math.abs(l.x) + (l.w || LOT) / 2, Math.abs(l.z) + (l.d || LOT) / 2) + 5)));
    // Défenses : palissade, mur de pierre, double enceinte (vieille ville et faubourgs), triple (avec la citadelle du palais)
    let inside = () => true;
    if (wl > 0) {
      cfg.ramparts = [{ kind: wl < 1 ? 'palissade' : 'pierre', pts: outer.pts }];
      if (wl >= 2 && op?.ring) cfg.ramparts.push({ kind: 'pierre', pts: op.ring, old: true });
      inside = (x, z) => Math.hypot(x, z) < outer.at(Math.atan2(z, x)) - 3;
      extent = Math.max(extent, ...outer.pts.map((q) => Math.hypot(q[0], q[1]))) + 4;
    }
    const okStreet = (x, z) => Math.hypot(x, z) < extent && inside(x, z), townExtent = extent;
    if (authored.length && (op || tp)) cfg.streetFree = [[0, 0, core + 4]];
    if (tp) cfg.streets = tp.streets(extent, !authored.length).map((st, i) => ({ ...st, main: i < 2 && !authored.length }));
    // village en damier seulement
    if (!tp && !op) for (const st of streets(town, extent)) { const k = st[0][0] === st[1][0] ? st[0][0] : st[0][1]; if (!authored.length || Math.abs(k) > core) { st.generated = true; cfg.paths.push(st); } } // les rues neuves contournent le cœur écrit à la main
    // Dépendances : ce qui entoure les maisons et donne son étendue au lieu sans y mettre de vide
    cfg.yards = [];
    if (op) {
      const used = () => [...chosen, ...cfg.yards], rect = (x, z, hw, hd, rot, kind) => ({ x, z, hw, hd, rot, kind, dist: Math.hypot(x, z) });
      const tryYard = (y) => { if (offPal(y) && Math.hypot(y.x, y.z) - Math.hypot(y.hw, y.hd) > core + 1 && op.clear(y, used()) && (!outer || y.faub || Math.hypot(y.x, y.z) + Math.hypot(y.hw, y.hd) < outer.at(Math.atan2(y.z, y.x)) - 9 || Math.hypot(y.x, y.z) - Math.hypot(y.hw, y.hd) > outer.at(Math.atan2(y.z, y.x)) + 4)) { cfg.yards.push(y); return true; } return false; };
      const farm = forme === 'dispersee' || s.type === 'hamlet';
      // granges, remises et ateliers : sur les parcelles libres suivantes, en bois, sans intérieur — jamais sur une parcelle
      // qu'une maison agrandie occupe déjà (une grande auberge s'étend vers l'arrière, sur la parcelle voisine)
      if (!town || faub) free.filter((l) => !chosen.includes(l) && !chosen.some((m) => overlap(l, asLot(m))) && offPal(l) && (!outer || l.dist > outer.at(Math.atan2(l.z, l.x)) + 9)).slice(0, Math.round(chosen.length / (eco.role === 'agricole' ? 5 : 7))).forEach((l, k) => {
        cfg.buildings.push({ kind: 'house', id: 'd' + k, x: l.x, z: l.z, w: Math.min(l.f, 8), d: Math.min(l.dep, 7), rot: l.rot, door: 's', use: 'stable', wall: 'bois', shape: 'simple', floors: 0, dep: true, sign: null, wealth: 'poor' });
        chosen.push(Object.assign(l, { depB: true }));
        cfg.props = (cfg.props || []).concat([{ model: R() < 0.5 ? 'tas_de_bois' : 'hay_bale', x: l.x + l.nx * (l.hd + 1.6) + l.nz * 2, z: l.z + l.nz * (l.hd + 1.6) - l.nx * 2, ry: l.rot, s: 1.2, solid: 0.7 }]); /* bois et récoltes en réserve */
      });
      if (eco.role === 'fluvial') { // port fluvial : entrepôts au plus près de l'eau, tonneaux et caisses sur la berge
        const rv = riverNear(s.gx, s.gz), wx = rv.px - s.gx, wz = rv.pz - s.gz;
        free.filter((l) => !chosen.includes(l) && !chosen.some((m) => overlap(l, asLot(m))) && offPal(l) && (!outer || l.dist > outer.at(Math.atan2(l.z, l.x)) + 9 || l.dist + 12 < outer.at(Math.atan2(l.z, l.x)) - 9)).sort((a, b) => Math.hypot(a.x - wx, a.z - wz) - Math.hypot(b.x - wx, b.z - wz)).slice(0, 1 + Math.round(want / 40)).forEach((l, k) => {
          cfg.buildings.push({ kind: 'house', id: 'e' + k, x: l.x, z: l.z, w: l.f, d: l.dep, rot: l.rot, door: 's', use: 'stable', wall: 'bois', shape: 'simple', floors: 1, dep: true, sign: k ? null : 'Entrepôt du port', wealth: 'mid' });
          chosen.push(Object.assign(l, { depB: true }));
          cfg.props = (cfg.props || []).concat([{ model: 'barrel', x: l.x + l.nx * (l.hd + 1.4) + l.nz * 1.5, z: l.z + l.nz * (l.hd + 1.4) - l.nx * 1.5, s: 1.2, solid: 0.6 }, { model: 'crate_A_big', x: l.x + l.nx * (l.hd + 1.4) - l.nz * 1.8, z: l.z + l.nz * (l.hd + 1.4) + l.nx * 1.8, s: 1.2, solid: 0.6 }]);
        });
      }
      for (const l of chosen) { // derrière chaque maison indépendante : potager, verger, enclos ou cour (30 à 150 m² ; 200 à 600 m² pour une cour de ferme)
        if (l.rot == null || l.depB || (l.wealth === 'poor' && !l.faub) || R() > (l.wealth ? 0.7 : 0.85)) continue; // en ville : cours et jardins au cœur des îlots, sauf chez les pauvres
        const big = farm && R() < 0.7, hd = big ? 7 + R() * 3 : 2.5 + R() * 3.5, hw = big ? 8 + R() * 3 : l.hw * (0.8 + R() * 0.3), t = R();
        tryYard({ ...rect(l.x - l.nx * (l.hd + hd + 0.5), l.z - l.nz * (l.hd + hd + 0.5), hw, hd, l.rot, big ? 'cour' : t < 0.5 ? 'potager' : t < 0.68 ? 'verger' : t < 0.85 ? 'enclos' : 'cour'), faub: l.faub });
      }
      if (town) { // les parcelles laissées libres entre les maisons : cours intérieures, jardins, vergers
        const reach = (l) => (outer ? outer.at(Math.atan2(l.z, l.x)) - 10 : edgeIn);
        const edgeIn = Math.max(...chosen.filter((l) => !l.faub).map((l) => l.dist || 0));
        for (const l of free) { if (chosen.includes(l) || l.dist > reach(l) || R() > 0.6) continue; const t = R(); tryYard(rect(l.x, l.z, l.hw * 0.92, l.hd * 0.92, l.rot, l.wealth === 'poor' ? 'cour' : t < 0.45 ? 'potager' : t < 0.7 ? 'verger' : 'cour')); }
      }
      const tb = cfg.buildings.find((b) => b.kind === 'temple' && b.id !== undefined); // cimetière clos contre la chapelle
      if (tb) { const c = Math.cos(tb.rot || 0), sn = Math.sin(tb.rot || 0), w2 = (tb.rot != null ? tb.w : tb.w) / 2, d2 = tb.d / 2; for (const [lx, lz] of [[w2 + 8, 0], [-w2 - 8, 0], [0, -d2 - 7]]) if (tryYard(rect(tb.x + lx * c + lz * sn, tb.z - lx * sn + lz * c, 6.5, 5.5, tb.rot || 0, 'cimetiere'))) break; }
      const along = (st, r, side, hw, hd, kind) => { const q = st && st.pts.find((u) => Math.hypot(u[0], u[1]) > r); if (!q) return; const a = Math.atan2(q[1], q[0]); tryYard({ ...rect(q[0] - Math.sin(a) * side * (hd + 8), q[1] + Math.cos(a) * side * (hd + 8), hw, hd, Math.atan2(Math.sin(a) * side, -Math.cos(a) * side), kind), faub: true }); };
      const edgeR = Math.max(...chosen.map((l) => l.dist || 0)) + 14;
      for (let k = 0, n = Math.ceil(want / (town ? 9 : 4)); k < n; k++) { // enclos à bétail, petites pâtures et vergers en lisière
        const a = R() * 6.28, r = (outer ? outer.at(a) + 12 : edgeR - 8) + R() * 26, t = R();
        tryYard({ ...rect(Math.cos(a) * r, Math.sin(a) * r, 9 + R() * 6, 7 + R() * 5, a + Math.PI / 2 + (R() - 0.5) * 0.5, t < 0.55 ? 'enclos' : t < 0.8 ? 'verger' : 'potager'), faub: true });
      }
      if (want >= 60) along(op.mains[0], edgeR, 1, 14, 11, 'foire');   // marché aux bestiaux, aux portes du bourg
      if (want >= 30 || wl > 0) along(op.mains[1] || op.mains[0], edgeR, -1, 9, 7, 'milice'); // terrain d'exercice de la milice
      // Dernier contrôle : aucune clôture ne doit fermer l'accès à une porte ; on retire celles qui gênent
      const solidsB = authored.map((b) => ({ x: b.x, z: b.z, hw: b.w / 2, hd: b.d / 2 })), from = cfg.start || { x: 0, z: 4.5 }, homes = chosen.filter((l) => l.rot != null);
      for (let pass = 0; pass < 4 && cfg.yards.length; pass++) {
        const okL = new Set(reachable(homes, [...solidsB, ...cfg.yards], from, Math.max(...homes.map((l) => l.dist), ...cfg.yards.map((y) => y.dist), 40) + 40)), shut = homes.filter((l) => !okL.has(l));
        if (!shut.length) break;
        cfg.yards = pass === 3 ? [] : cfg.yards.filter((y) => !shut.some((l) => Math.hypot(l.x - y.x, l.z - y.z) < 18 + Math.hypot(y.hw, y.hd)));
      }
      if (cfg.yards.length) extent = Math.max(extent, ...cfg.yards.map((y) => y.dist + Math.hypot(y.hw, y.hd) + 3));
      if (want >= 60 && !authored.length) for (let k = 0, n = 3 + Math.floor(want / 120); k < n; k++) { const a = k / n * 6.28 + 0.4; cfg.props = (cfg.props || []).concat([{ model: k % 3 === 2 ? 'q_stall_cart_empty' : 'q_stall_empty', x: Math.cos(a) * plazaR * 0.62, z: Math.sin(a) * plazaR * 0.62, ry: Math.PI / 2 - a, s: 1.25, solid: 1.5 }, { model: k % 2 ? 'q_farmcrate_apple' : 'q_farmcrate_carrot', x: Math.cos(a) * (plazaR * 0.62 - 1.5), z: Math.sin(a) * (plazaR * 0.62 - 1.5), ry: -a, s: 1.3 }, { model: k % 2 ? 'barrel' : 'crate_A_big', x: Math.cos(a + 0.35) * plazaR * 0.62, z: Math.sin(a + 0.35) * plazaR * 0.62, s: 1.2, solid: 0.6 }]); } /* étals du marché */
    }
    // Surfaces : le noyau bâti, puis l'agglomération avec ses faubourgs et ses dépendances
    const areaOf = (pts) => { let a = 0; for (let i = 1; i < pts.length; i++) a += pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1]; return Math.abs(a) / 2e6; };
    const dwell = chosen.filter((l) => !l.depB).map(asLot);
    cfg.area = { noyau: areaOf((outer || ringAround(dwell.slice(0, nInside), core, []).pts ? (outer ? outer.pts : ringAround(dwell.slice(0, nInside), core, []).pts) : [])), total: areaOf(ringAround([...chosen.map(asLot), ...cfg.yards], core, []).pts) };
    if (cfg.spawns) cfg.spawns = cfg.spawns.filter((sp) => !chosen.some((l) => Math.hypot(l.x - sp[1], l.z - sp[2]) < 16)); // pas de créatures en pleine rue
    if (town) { // la demeure du seigneur, au bout de la grande rue du nord : manoir, ou palais dans une cité
      // Au plus près de la ville : juste derrière le rempart nord (ou les dernières maisons), là où rien ne gêne
      const big = palBig, pw = palW, pd = palD, far = -(extent + pd / 2 + 10), mg = wl >= 3 ? 14 : 5;
      const others = [...cfg.buildings.filter((b) => b.w).map((b) => ({ x: b.x, z: b.z, hw: b.w / 2, hd: b.d / 2, rot: b.rot || 0 })), ...(cfg.yards || [])];
      const north = Math.max(core + 6, ...(outer ? outer.pts.filter((q) => q[1] < 0 && Math.abs(q[0]) < pw / 2 + mg + 6).map((q) => -q[1] + 6) : []));
      let pz = pal ? pal.z : -(north + pd / 2 + mg);
      const onRoad = (z0) => { if (!op) return false; for (let x = -pw / 2 - 2; x <= pw / 2 + 2; x += 2) for (let z = z0 - pd / 2 - 2; z <= z0 + pd / 2 + 2; z += 2) if (Math.abs(x) > 6 && op.onStreet(x, z, 1)) return true; return false; }; // une route qui file au nord ne traverse pas le manoir
      while (pz > far && (others.some((o) => Math.abs(o.x) < 90 && overlap({ x: 0, z: pz, hw: pw / 2 + mg, hd: pd / 2 + mg, rot: 0 }, o)) || onRoad(pz))) pz -= 4;
      cfg.buildings.push({ kind: 'palace', id: 'palais', x: 0, z: pz, w: pw, d: pd, door: 's', use: big ? 'palace' : 'manor', sign: big ? `Palais de ${s.name}` : `Manoir de ${s.name}`, floors: big ? 2 : 1, cellar: true, wealth: 'rich', keeper: keeperOf(cfg, zid, 'p', 'keep', R) });
      if (wl >= 3) cfg.enclosure = { x: 0, z: pz + 2, w: pw + 18, d: pd + 22, gate: 's', towers: true }; // la citadelle : troisième enceinte
      keep.push([0, pz, pw * 0.75 + (wl >= 3 ? 12 : 0)]); extent = Math.max(extent, -pz + pd / 2 + (wl >= 3 ? 16 : 4));
      if (op) { cfg.streets = op.streets(townExtent, okStreet, -(pz + pd / 2) - 2); cfg.streetReach = townExtent; } // les rues, dont celle qui monte au palais
    } else if (op) {
      cfg.streets = op.streets(townExtent, okStreet); cfg.streetReach = townExtent;
    }
    if (op && outer && wl >= 1 && cfg.streets) { // rue du rempart : une venelle court au pied du mur, côté ville
      const q = outer.pts.map(([x, z]) => { const l = Math.hypot(x, z) || 1; return [x - x / l * 4.6, z - z / l * 4.6]; });
      const solidsW = [...cfg.buildings.filter((b) => b.w).map((b) => ({ x: b.x, z: b.z, hw: b.w / 2 + 1.6, hd: b.d / 2 + 1.6, rot: b.rot || 0 })), ...(cfg.yards || []).map((y) => ({ ...y, hw: y.hw + 1.6, hd: y.hd + 1.6 }))];
      const inRect = (x, z, o) => { const c = Math.cos(o.rot), s = Math.sin(o.rot), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * s) < o.hw && Math.abs(dx * s + dz * c) < o.hd; };
      for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i]; if (![0, 0.25, 0.5, 0.75, 1].some((t) => solidsW.some((o) => inRect(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, o)))) cfg.streets.push({ a, b, w: 2.8, main: false, wall: true }); }
    }
    if (op && town && cfg.streets) { // passages voûtés : là où une venelle file entre deux maisons, un étage l'enjambe
      const homes = chosen.filter((l) => l.rot != null && !l.depB), inLot = (x, z) => homes.some((l) => { const c = Math.cos(l.rot), sn = Math.sin(l.rot), dx = x - l.x, dz = z - l.z; return Math.abs(dx * c - dz * sn) < l.hw + 0.6 && Math.abs(dx * sn + dz * c) < l.hd + 0.6; });
      cfg.arches = [];
      for (const st of cfg.streets) {
        if (st.main || st.wall || cfg.arches.length >= Math.round(want / 18)) continue;
        const mx = (st.a[0] + st.b[0]) / 2, mz = (st.a[1] + st.b[1]) / 2, len = Math.hypot(st.b[0] - st.a[0], st.b[1] - st.a[1]) || 1, dx = (st.b[0] - st.a[0]) / len, dz = (st.b[1] - st.a[1]) / len, off = st.w / 2 + 1.6;
        if (inLot(mx - dz * off, mz + dx * off) && inLot(mx + dz * off, mz - dx * off) && !inLot(mx, mz) && !cfg.arches.some((a) => Math.hypot(a.x - mx, a.z - mz) < 28)) cfg.arches.push({ x: mx, z: mz, rot: Math.atan2(dx, dz), w: st.w });
      }
    }
    if (want >= 250 && cfg.streets && !cfg.sewer) { // égouts des grandes villes : un réseau de galeries sous les rues, où l'on descend par des regards
      const N = 27, mid = 13, g = Array.from({ length: N }, () => Array(N).fill('#')), carve = (c, r) => { if (c > 0 && r > 0 && c < N - 1 && r < N - 1 && g[r][c] === '#') g[r][c] = '.'; };
      for (let i = 5; i <= 21; i++) { carve(i, mid); carve(mid, i); carve(i, 5); carve(i, 21); carve(5, i); carve(21, i); } // collecteurs en croix et galerie de ceinture
      for (let k = 0; k < 16; k++) { // galeries secondaires
        let c = 1 + 2 * Math.floor(R() * 13), r = 1 + 2 * Math.floor(R() * 13), dir = Math.floor(R() * 4);
        for (let n = 0, len = 5 + Math.floor(R() * 9); n < len; n++) { if (R() < 0.3) dir = Math.floor(R() * 4); const [u, v] = [[1, 0], [-1, 0], [0, 1], [0, -1]][dir]; for (let q = 0; q < 2; q++) { c = Math.max(1, Math.min(N - 2, c + u)); r = Math.max(1, Math.min(N - 2, r + v)); carve(c, r); } }
      }
      const rooms = [[3, 3], [23, 3], [3, 23], [23, 23]].sort(() => R() - 0.5).slice(0, 3); // salles : déversoirs, repaires
      for (const [c0, r0] of rooms) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) carve(c0 + i, r0 + j); const sx = c0 < mid ? 1 : -1, sy = r0 < mid ? 1 : -1; for (let c = c0; c !== 5 + (sx < 0 ? 16 : 0); c += sx) carve(c, r0); for (let r = r0; r !== 5 + (sy < 0 ? 16 : 0); r += sy) carve(sx > 0 ? 5 : 21, r); }
      // on ne garde que les galeries reliées au collecteur central
      const seen = new Set([mid + ',' + mid]), todo = [[mid, mid]]; while (todo.length) { const [c, r] = todo.pop(); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (c + u) + ',' + (r + v); if (g[r + v]?.[c + u] === '.' && !seen.has(k)) { seen.add(k); todo.push([c + u, r + v]); } } }
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (g[r][c] === '.' && !seen.has(c + ',' + r)) g[r][c] = '#';
      const sid = zid + '~egouts', wallR = outer ? Math.min(...outer.pts.map((q) => Math.hypot(q[0], q[1]))) : extent, S = wallR * 0.8 / 9, links = {}; cfg.grates = []; cfg.linkAt = {};
      [[mid + 1, mid + 1], [mid, 4], [mid, 22], [4, mid], [22, mid]].forEach(([c, r], k) => { // regards : un près de la place, quatre vers les portes
        const ch = String(k + 1); g[r][c] = ch;
        let tx = (c - mid) * S, tz = (r - mid) * S, best = 1e9; const t0 = [tx, tz];
        for (const st of cfg.streets) { const x = (st.a[0] + st.b[0]) / 2, z = (st.a[1] + st.b[1]) / 2, d = Math.hypot(x - t0[0], z - t0[1]); if (d < best && Math.hypot(x, z) > core + 2) { best = d; tx = x; tz = z; } }
        links[ch] = { to: zid, link: ch, label: 'Remonter à la surface' };
        cfg.grates.push({ x: tx, z: tz, link: ch, to: sid }); cfg.linkAt[ch] = { x: tx + 1.6, z: tz + 1.6, yaw: 0 };
      });
      const cells = []; for (let r = 1; r < N - 1; r++) for (let c = 1; c < N - 1; c++) if (g[r][c] === '.' && ![[mid + 1, mid + 1], [mid, 4], [mid, 22], [4, mid], [22, mid]].some(([a, b]) => Math.abs(a - c) + Math.abs(b - r) < 4)) cells.push([c, r]);
      const drop = (ch, n) => { for (let k = 0; k < n && cells.length; k++) { const [c, r] = cells.splice(Math.floor(R() * cells.length), 1)[0]; g[r][c] = ch; } };
      const lair = rooms[0]; g[lair[1]][lair[0]] = 'O'; g[lair[1] - 1][lair[0] - 1] = 'C'; g[rooms[1][1]][rooms[1][0]] = 'C';
      drop('r', 9 + Math.floor(want / 90)); drop('s', 4 + Math.floor(want / 150)); drop('f', 2 + Math.floor(want / 250));
      cfg.sewer = sid;
      DB.zones[sid] = { kind: 'dungeon', sewer: true, name: `Égouts de ${s.name}`, sub: 'Sous les rues de la ville', place: s.id, map: g.map((row) => row.join('')), ambient: 0.22,
        letters: { r: 'rat', s: 'skaven', f: 'skaven_frondeur', O: 'rat_ogre' }, links, decor: ['rubble_half', 'rubble_large', 'skull', 'ribcage', 'barrel_large', 'crates_stacked'],
        chests: [{ gold: 60 + Math.floor(R() * 60), items: ['potion_soin', 'potion_magie'] }, { gold: 30 + Math.floor(R() * 40), items: ['potion_soin'] }] };
    }
    if (s.port && !authored.length) { // port fluvial : un quai sur la berge, côté bourg, des barques, et le batelier
      const rv = riverNear(s.gx, s.gz), sd = Math.sign((s.gx - rv.px) * rv.tz - (s.gz - rv.pz) * rv.tx) || 1, nx = rv.tz * sd, nz = -rv.tx * sd; // (nx, nz) : de l'eau vers le bourg
      const qx = rv.px + nx * (rv.w + 5) - s.gx, qz = rv.pz + nz * (rv.w + 5) - s.gz;
      cfg.quay = { x: qx, z: qz, nx, nz, w: rv.w, river: rv.name };
      cfg.npcs.push({ id: `${zid}:batelier`, name: `${pick(R, FIRST)} ${pick(R, LAST)}`, title: 'Batelier', role: 'boatman', x: qx + nx * 2, z: qz + nz * 2, art: { kind: 'model', model: 'rogue_hooded', tint: '#7a94a8' }, face: face(R) });
      extent = Math.max(extent, Math.hypot(qx, qz) + 12);
    }
    if (!cfg.plaza && !authored.length) cfg.plaza = { x: 0, z: 0, r: plazaR };
    if (!authored.length && !cfg.buildings.some((b) => b.kind === 'well')) cfg.buildings.push(cfg.forme === 'groupee' ? { kind: 'well', x: 0, z: 14 } : { kind: 'well', x: 0, z: 0 });
  }
  // Champs autour du lieu : clos de haies (bocage), de murets (collines), ou ouverts (plaine) ; rares au marais
  const edge = biome === 'hills' ? 'wall' : biome === 'forest' ? 'hedge' : biome === 'marsh' ? 'none' : R() < 0.5 ? 'hedge' : 'none';
  const depth = biome === 'marsh' ? 30 : Math.min(110, 46 + Math.sqrt(pop) * 3), fields = [];
  const out = (cfg.ramparts || cfg.streets ? extent : Math.hypot(extent, extent) * 0.82) + 8;
  for (let j = -9; j <= 9 && fields.length < 70; j++) for (let i = -9; i <= 9; i++) {
    const w = 26, d = 20, x = i * (w + 5), z = j * (d + 5), r = Math.hypot(x, z);
    if (r < out + 14 || r > out + depth || !allowed(x, z) || R() < (biome === 'marsh' ? 0.6 : biome === 'forest' ? 0.35 : 0.12)) continue;
    fields.push({ x, z, w, d, crop: pick(R, ['ble', 'ble', 'vert', 'vert', 'jachere', 'choux']), edge });
  }
  cfg.fields = fields;
  if (s.gate) { // poste-frontière : barrière, gardes, et le panneau de la route du pays voisin
    cfg.sub = `Frontière du Stirland · route ${s.gate.article} ${s.gate.name}`; cfg.gate = s.gate;
    (cfg.signs = cfg.signs || []).push({ x: 5, z: -9, text: `Frontière du Stirland. Au-delà : ${s.gate.article === 'de' ? 'la' : 'le'} ${s.gate.name}. Le passage n'est pas encore ouvert aux voyageurs.` });
    for (let k = 0; k < 2; k++) cfg.npcs.push({ id: `${zid}:douane${k}`, name: `${pick(R, FIRST)} ${pick(R, LAST)}`, title: 'Garde-frontière', role: 'villager', x: -3 + k * 6, z: -6, art: { kind: 'model', model: 'knight', hold: ['1H_Sword', 'Rectangle_Shield'], tint: '#b8c0b0' }, face: face(R) });
  }
  // Raccord des routes : les rues-routes s'arrêtent au bord des maisons, les routes de la province reprennent au
  // bord de l'agglomération (jardins et pâtures compris). On comble l'entre-deux, ponts compris.
  if (cfg.streets && cfg.streetReach != null) for (const { e } of DB.province.adj.get(s.id) || []) {
    let pts = roadPoints(e); if (e.b === s) pts = [...pts].reverse();
    const loc = pts.map((q) => [q[0] - s.gx, q[1] - s.gz]), k = loc.findIndex((q) => Math.hypot(q[0], q[1]) > extent + 5);
    for (let i = 1; i <= (k < 0 ? loc.length - 1 : k); i++) if (Math.hypot(loc[i - 1][0], loc[i - 1][1]) > cfg.streetReach + 5) cfg.streets.push({ a: loc[i - 1], b: loc[i], w: widthOf(e), main: true, bridge: true, ...surfOf(e, s.gx + loc[i][0], s.gz + loc[i][1]) });
  }
  cfg.built = extent; cfg.flat = Math.max(40, out + depth + 10);
  cfg.builtFor = { pop, buildings: cfg.buildings.filter((b) => ['house', 'temple', 'palace', 'keep'].includes(b.kind) && !b.dep).length, want: s.type ? null : Math.round(pop / perBuilding(pop)) };
}

// Plan d'un lieu (bâtiments, emprise), calculé une fois. Ne crée pas les intérieurs.
export function layoutOf(s) {
  const zid = zoneOf(s);
  let z = DB.zones[zid];
  if (!z) {
    const pop = gamePop(s);
    z = DB.zones[zid] = { kind: 'outdoor', generated: true, name: s.name, sub: `${kindOf(s)} du Stirland · ${pop} habitants`, place: s.id, settlement: s.id, start: { x: 0, z: s.type && s.type !== 'hamlet' ? 16 : 4.5, yaw: 0 }, buildings: [], npcs: [], spawns: [], paths: [] }; // on arrive sur la place, près du puits
  }
  if (!z.builtFor) populate(zid, z, s);
  return z;
}
// Donne la fiche d'une zone, en la créant si c'est un lieu de la province ou un de ses intérieurs.
export function resolveZone(id) {
  if (!id) return null;
  const outer = id.split('~')[0];
  if (outer !== id) { resolveZone(outer); return DB.zones[id] || null; } // intérieur : on prépare d'abord le lieu
  let z = DB.zones[id];
  const s = z ? (z.kind === 'outdoor' && z.settlement ? settlement(z.settlement) : null) : id.startsWith('bourg:') ? settlement(id.slice(6)) : null;
  if (!z && !s) return null;
  if (s) { z = layoutOf(s); if (!z.interiorsDone) { z.interiorsDone = true; generateInteriors(zoneOf(s)); } }
  return z;
}

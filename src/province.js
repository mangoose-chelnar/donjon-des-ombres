// La province entière : localités et lieux-dits, routes, diligences, et plan de chaque lieu.
//
// Échelle : tout est à 1/2. Les distances de l'Atlas (1 unité de carte = 83,5 milles) sont divisées
// par deux, les populations aussi. Un lieu n'existe en 3D que lorsqu'on s'en approche : son plan est
// alors tiré de son nom (toujours le même) et de sa population. Les zones écrites à la main
// (Leicheberg…) sont conservées comme cœur du bourg, et complétées jusqu'à la bonne taille.
import { DB } from './registry.js';
import { generateInteriors } from './interiors.js';
import { biomeName } from './terrain.js';
import { riverNear, toMeters, toLonLat } from './rivers.js';
import { SCALE } from './scale.js';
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
export const kindOf = (s) => TYPES[s.type] || (gamePop(s) >= 5000 ? 'Cité' : gamePop(s) >= 1000 ? 'Ville' : gamePop(s) >= 250 ? 'Bourg' : gamePop(s) >= 60 ? 'Village' : 'Hameau');
export const isTown = (s) => !s.type && gamePop(s) >= 1000;
export const zoneOf = (s) => s.zone || 'bourg:' + s.id;

const rngOf = (str) => { let a = 2166136261; for (const c of str) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296; };
const pick = (R, l) => l[Math.floor(R() * l.length)];
const FIRST = ['Albrecht', 'Bruno', 'Dieter', 'Emil', 'Fritz', 'Gerhard', 'Hans', 'Jorg', 'Karl', 'Lothar', 'Manfred', 'Oskar', 'Rolf', 'Udo', 'Werner', 'Anna', 'Berta', 'Clara', 'Elsa', 'Frieda', 'Gisela', 'Hilda', 'Ilse', 'Katrin', 'Marta', 'Ottilie', 'Sigrid', 'Ulrike'];
const LAST = ['Baumann', 'Brauer', 'Fischer', 'Hoffmann', 'Kessler', 'Krüger', 'Lang', 'Müller', 'Richter', 'Schäfer', 'Schmied', 'Vogel', 'Weber', 'Zimmermann', 'Holzer', 'Steiner', 'Wirth', 'Kohl'];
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
  DB.province = { list: all, byId: Object.fromEntries(all.map((s) => [s.id, s])), edges: [], adj: new Map(), coach: [] };
  grid.clear();
  for (const p of all) { const k = gkey(p.gx, p.gz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  for (const [zid, z] of Object.entries(DB.zones)) { // zones écrites à la main rattachées à une localité
    const s = DB.province.byId[z.settlement || z.place];
    if (s && z.kind === 'outdoor') { s.zone = zid; z.settlement = s.id; }
  }
  buildRoads(list, all);
}

// --------------------------------------------------------------------------- Routes
// Chemins : chaque lieu-dit rejoint sa localité. Routes : arbre couvrant des localités, plus les
// deux voisines les plus proches. Grandes routes : les trajets entre villes, que suit la diligence.
function buildRoads(towns, all) {
  const P = DB.province, edge = new Map();
  const add = (a, b, cls) => {
    const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id; if (edge.has(k)) return edge.get(k);
    const e = { a, b, km: distKm(a, b), cls }; edge.set(k, e); P.edges.push(e);
    for (const [u, v] of [[a, b], [b, a]]) { if (!P.adj.has(u.id)) P.adj.set(u.id, []); P.adj.get(u.id).push({ to: v, e }); }
    return e;
  };
  const mst = (nodes, fn) => { // Prim
    const inT = new Set([nodes[0]]), best = new Map(nodes.slice(1).map((n) => [n, { d: distKm(n, nodes[0]), from: nodes[0] }]));
    while (best.size) {
      let pickN = null, bd = 1e9; for (const [n, v] of best) if (v.d < bd) { bd = v.d; pickN = n; }
      fn(best.get(pickN).from, pickN); best.delete(pickN); inT.add(pickN);
      for (const [n, v] of best) { const d = distKm(n, pickN); if (d < v.d) { v.d = d; v.from = pickN; } }
    }
  };
  const knn = (nodes, k, max, fn) => { for (const a of nodes) nodes.filter((b) => b !== a).map((b) => ({ b, d: distKm(a, b) })).sort((x, y) => x.d - y.d).slice(0, k).forEach((o) => { if (o.d < max) fn(a, o.b); }); };
  mst(towns, (a, b) => add(a, b, 'route'));
  knn(towns, 2, 30, (a, b) => add(a, b, 'route'));
  for (const p of all) if (p.parent) add(p, P.byId[p.parent], 'chemin');
  const big = towns.filter(isTown), lines = new Map();
  const link = (a, b) => { const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id; if (!lines.has(k)) lines.set(k, [a, b]); };
  mst(big, link); knn(big, 2, 120, link);
  for (const [a, b] of lines.values()) {
    const r = routes(a, 1e9, (e) => e.cls !== 'chemin').get(b.id); if (!r) continue;
    for (const e of r.edges) e.cls = 'grande';
    P.coach.push({ a, b, km: r.km });
  }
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
  const km = routes(a, 400).get(b.id)?.km ?? distKm(a, b) * 1.2, hours = km / 4, days = Math.ceil(hours / 10);
  return { km, hours, days, minutes: Math.round((hours + Math.floor(hours / 10) * 14) * 60), rations: days };
}
// Diligences au départ d'une ville : 8 km/h, repas et relais compris dans le prix
export function coachLines(s) {
  return DB.province.coach.filter((l) => l.a === s || l.b === s).map((l) => ({ to: l.a === s ? l.b : l.a, km: l.km, price: Math.max(4, Math.round(l.km * 0.45)), minutes: Math.round(l.km / 8 * 60 + Math.floor(l.km / 80) * 14 * 60) })).sort((a, b) => a.km - b.km);
}
export function nearest(s, n = 8) { return DB.province.list.filter((o) => o !== s && !o.type).map((o) => ({ s: o, km: distKm(s, o) })).sort((a, b) => a.km - b.km).slice(0, n); }

// Tracé d'une route : elle serpente entre ses deux bouts (toujours le même tracé pour une route donnée)
const n1 = (x) => { const i = Math.floor(x), f = x - i, h = (k) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); }, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
function roadPoints(e) {
  if (e.pts) return e.pts;
  const L = e.km * 1000, n = Math.max(2, Math.round(L / 35)), dx = (e.b.gx - e.a.gx) / L, dz = (e.b.gz - e.a.gz) / L, amp = Math.min(150, L * 0.1), seed = (e.a.gx * 0.013 + e.b.gz * 0.007) % 1000;
  e.pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = t * L, off = Math.sin(Math.PI * t) * amp * ((n1(seed + s / 700) * 2 - 1) + 0.45 * (n1(seed * 1.7 + s / 240) * 2 - 1));
    e.pts.push([e.a.gx + dx * s - dz * off, e.a.gz + dz * s + dx * off]);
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
function openRoad(e) {
  const ra = layoutOf(e.a).built + 5, rb = layoutOf(e.b).built + 5;
  return roadPoints(e).filter((q) => Math.hypot(q[0] - e.a.gx, q[1] - e.a.gz) > ra && Math.hypot(q[0] - e.b.gx, q[1] - e.b.gz) > rb);
}
const widthOf = (e) => (e.cls === 'grande' ? 5 : e.cls === 'route' ? 3.4 : 2.2);
// Tronçons de route autour d'une ancre, en coordonnées locales
export function localRoads(anchor, radius = 9000) {
  const out = [];
  for (const e of DB.province.edges) {
    if (Math.min(Math.hypot(e.a.gx - anchor.gx, e.a.gz - anchor.gz), Math.hypot(e.b.gx - anchor.gx, e.b.gz - anchor.gz)) > radius) continue;
    const pts = openRoad(e), w = widthOf(e);
    for (let i = 0; i < pts.length - 1; i++) out.push({ ax: pts[i][0] - anchor.gx, az: pts[i][1] - anchor.gz, bx: pts[i + 1][0] - anchor.gx, bz: pts[i + 1][1] - anchor.gz, w, e });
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
    out.push({ x: pts[0][0] - place.gx, z: pts[0][1] - place.gz, fx: far[0] - place.gx, fz: far[1] - place.gz, to, km: e.km, w: widthOf(e) });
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
const face = (R) => ({ skin: pick(R, ['#e0b090', '#d8a888', '#ecc4a4']), hair: pick(R, ['#3a2a1a', '#8a4a20', '#b0b0b0', '#d8c070']), body: pick(R, ['#6a5a3a', '#7a3a3a', '#3a5a7a', '#5a6a40']) });

// Services d'un bourg selon sa population (à l'échelle du jeu)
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
const QUARTER = { poor: { st: 3.2, dep: 6.5, gap: 0.8, f: [4.2, 5.8], block: 34 }, mid: { st: 6, dep: 8, gap: 2.2, f: [5.5, 8], block: 46 }, rich: { st: 8.5, dep: 10.5, gap: 5, f: [8, 12], block: 60 } };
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
  if (s.type === 'farm') {
    const last = s.name.replace('Ferme ', '');
    cfg.buildings.push({ kind: 'house', id: 'g0', x: -7, z: -4, w: 9, d: 7, h: 4.2, door: 'e', use: 'house', sign: s.name, keeper: keeperOf(cfg, zid, 0, 'farm', R), floors: 1, cellar: R() < 0.4 },
      { kind: 'house', id: 'g1', x: 9, z: -3, w: 9, d: 8, h: 4.6, door: 'w', use: 'stable', sign: `Grange ${last}`, floors: 1 }, { kind: 'well', x: 1, z: 6 });
    extent = 22;
  } else if (s.type === 'mill') {
    cfg.buildings.push({ kind: 'house', id: 'g0', x: 0, z: -9, w: 7, d: 7, h: 9, door: 's', use: 'mill', mill: true, sign: s.name, keeper: keeperOf(cfg, zid, 0, 'mill', R), floors: 1 },
      { kind: 'house', id: 'g1', x: -12, z: 4, w: 8, d: 7, h: 4.2, door: 'e', use: 'house', sign: 'Maison du meunier', floors: 1 });
    extent = 24;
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
    const core = authored.length ? 46 : 16; // rayon réservé au cœur écrit à la main, ou à la place
    const pathNear = (x, z) => cfg.paths.some((p) => p.some((q, i) => i && segDist(x, z, p[i - 1], q) < 8));
    const okLot = (x, z) => Math.hypot(x, z) > core && allowed(x, z) && (!authored.length || !pathNear(x, z));
    const tp = town ? townPlan(R, okLot) : null, free = tp ? tp.lots : lots(false, 14, okLot);
    const chosen = free.slice(0, Math.max(0, want - authored.length));
    const have = new Set(authored.map((b) => b.use || (b.kind === 'temple' ? 'temple' : 'house')));
    const uses = (s.type ? [] : services(pop)).filter((u) => { if (have.has(u)) { have.delete(u); return false; } return true; }); // les services écrits à la main comptent
    const innNames = [...INNS].sort(() => R() - 0.5);
    const millAt = !s.type && !town && pop >= 80 && chosen.length > 6 ? chosen.length - 1 : -1; // le moulin à l'écart, en bout de village
    chosen.forEach((l, k) => {
      const use = k === millAt ? 'mill' : uses[k] || 'house', big = use !== 'house';
      const b = { kind: use === 'temple' ? 'temple' : 'house', id: 'g' + k, x: l.x, z: l.z, door: l.door, use,
        w: town ? 9 : big ? 9 : 7 + Math.floor(R() * 2), d: town ? 7 : big ? 8 : 6 + Math.floor(R() * 2), h: use === 'temple' ? 6.5 : use === 'mill' ? 9 : town ? 5.4 + Math.floor(R() * 3) * 0.6 : 4 + R(),
        floors: use === 'temple' ? 0 : town ? 2 : pop >= 500 || big ? 1 : R() < 0.4 ? 1 : 0, cellar: use === 'tavern' || (use === 'house' && R() < 0.12) };
      if (use === 'mill') { b.mill = true; b.w = b.d = 7; }
      if (l.wealth) { // maison de ville : mitoyenne, à la mesure de sa parcelle et de son quartier
        b.w = l.w; b.d = l.d; b.wealth = l.wealth; b.row = b.kind === 'house';
        b.floors = use === 'temple' ? 0 : l.wealth === 'poor' ? 2 + (R() < 0.5 ? 1 : 0) : l.wealth === 'mid' ? 1 + (R() < 0.5 ? 1 : 0) : 2;
      } else { b.wealth = R() < 0.3 ? 'poor' : 'mid'; if (use === 'house' && ['ouest', 'est'].includes(cfg.arch) && R() < 0.5) b.floors = Math.max(b.floors, 1); } // maisons hautes à l'ouest et à l'est
      if (big) {
        b.sign = use === 'tavern' ? innNames[k % innNames.length] : use === 'temple' ? 'Chapelle de Sigmar' : use === 'shop' ? `Échoppe ${pick(R, LAST)}` : use === 'forge' ? `Forge ${pick(R, LAST)}` : use === 'mill' ? `Moulin ${pick(R, LAST)}` : town ? 'Relais de diligence' : 'Écurie';
        b.keeper = keeperOf(cfg, zid, k, use, R);
      }
      cfg.buildings.push(b);
    });
    // Passants : un échantillon de la population, pas chaque habitant
    for (let k = 0; k < Math.min(10, Math.max(1, Math.round(pop / 80))); k++) {
      const l = chosen[Math.floor(R() * Math.max(1, chosen.length))] || { x: 0, z: 6, door: 'e' }, sx = (l.door === 'e' ? 1 : -1) * (l.w ? (l.w / 2 + 1.6) / 7.2 : 1);
      cfg.npcs.push({ id: `${zid}:v${k}`, name: `${pick(R, FIRST)} ${pick(R, LAST)}`, title: pick(R, ['Fermier', 'Bergère', 'Bûcheron', 'Lavandière', 'Charretier', 'Tisserande', 'Journalier']), role: 'villager', x: l.x + sx * 7.2, z: l.z + (R() - 0.5) * 4, art: { kind: 'model', model: 'rogue_hooded', tint: pick(R, ['#a08a60', '#8a9a80', '#b09080', '#9080a0']) }, face: face(R) });
    }
    extent = Math.max(core + 10, ...chosen.map((l) => Math.max(Math.abs(l.x) + (l.w || LOT) / 2, Math.abs(l.z) + (l.d || LOT) / 2) + 5));
    if (tp) { cfg.streets = tp.streets(extent, !authored.length); if (authored.length) cfg.streetFree = [[0, 0, core + 4]]; }
    else for (const st of streets(town, extent)) { const k = st[0][0] === st[1][0] ? st[0][0] : st[0][1]; if (!authored.length || Math.abs(k) > core) { st.generated = true; cfg.paths.push(st); } } // les rues neuves contournent le cœur écrit à la main
    if (cfg.spawns) cfg.spawns = cfg.spawns.filter((sp) => !chosen.some((l) => Math.hypot(l.x - sp[1], l.z - sp[2]) < 16)); // pas de créatures en pleine rue
    if (town) { // la demeure du seigneur, au bout de la grande rue du nord : manoir, ou palais dans une cité
      const big = pop >= 5000, pw = big ? 46 : 26, pd = big ? 24 : 16, pz = -(extent + pd / 2 + 10);
      cfg.buildings.push({ kind: 'palace', id: 'palais', x: 0, z: pz, w: pw, d: pd, door: 's', use: big ? 'palace' : 'manor', sign: big ? `Palais de ${s.name}` : `Manoir de ${s.name}`, floors: big ? 2 : 1, cellar: true, wealth: 'rich', keeper: keeperOf(cfg, zid, 'p', 'keep', R) });
      keep.push([0, pz, pw * 0.75]); extent = Math.max(extent, -pz + pd / 2 + 4);
    }
    if (!cfg.plaza && !authored.length) cfg.plaza = { x: 0, z: 0, r: 9 };
    if (!authored.length && !cfg.buildings.some((b) => b.kind === 'well')) cfg.buildings.push({ kind: 'well', x: 0, z: 0 });
  }
  // Champs autour du lieu : clos de haies (bocage), de murets (collines), ou ouverts (plaine) ; rares au marais
  const edge = biome === 'hills' ? 'wall' : biome === 'forest' ? 'hedge' : biome === 'marsh' ? 'none' : R() < 0.5 ? 'hedge' : 'none';
  const depth = biome === 'marsh' ? 30 : Math.min(110, 46 + Math.sqrt(pop) * 3), fields = [];
  const out = Math.hypot(extent, extent) * 0.82 + 8;
  for (let j = -9; j <= 9 && fields.length < 70; j++) for (let i = -9; i <= 9; i++) {
    const w = 26, d = 20, x = i * (w + 5), z = j * (d + 5), r = Math.hypot(x, z);
    if (r < out + 14 || r > out + depth || !allowed(x, z) || R() < (biome === 'marsh' ? 0.6 : biome === 'forest' ? 0.35 : 0.12)) continue;
    fields.push({ x, z, w, d, crop: pick(R, ['ble', 'ble', 'vert', 'vert', 'jachere', 'choux']), edge });
  }
  cfg.fields = fields;
  cfg.built = extent; cfg.flat = Math.max(40, out + depth + 10);
  cfg.builtFor = { pop, buildings: cfg.buildings.filter((b) => ['house', 'temple', 'palace', 'keep'].includes(b.kind)).length, want: s.type ? null : Math.round(pop / perBuilding(pop)) };
}

// Plan d'un lieu (bâtiments, emprise), calculé une fois. Ne crée pas les intérieurs.
export function layoutOf(s) {
  const zid = zoneOf(s);
  let z = DB.zones[zid];
  if (!z) {
    const pop = gamePop(s);
    z = DB.zones[zid] = { kind: 'outdoor', generated: true, name: s.name, sub: `${kindOf(s)} du Stirland · ${pop} habitants`, place: s.id, settlement: s.id, start: { x: 0, z: s.type ? 16 : 9, yaw: 0 }, buildings: [], npcs: [], spawns: [], paths: [] };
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

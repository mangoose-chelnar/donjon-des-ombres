// La province entière : localités, échelle, voyages, et génération des bourgs à la demande.
//
// Échelle : tout est à 1/2. Les distances de l'Atlas (1 unité de carte = 83,5 milles) sont divisées
// par deux, les populations aussi. Une localité n'existe en 3D que lorsqu'on y entre : son plan est
// alors tiré de son nom (toujours le même) et de sa population. Les zones écrites à la main
// (Leicheberg…) sont conservées comme cœur du bourg, et complétées jusqu'à la bonne taille.
import { DB } from './registry.js';
import { generateInteriors } from './interiors.js';

export const SCALE = 0.5;
const KM_PER_UNIT = 83.5 * 1.60934, LAT0 = 48.5 * Math.PI / 180;
const LOT = 11; // pas d'une parcelle, en mètres

export const settlement = (id) => DB.province.byId[id];
export const gamePop = (s) => Math.max(8, Math.round(s.pop * SCALE));
// Position en km sur la carte du jeu (est, sud), à l'échelle 1/2
export const posKm = (s) => ({ x: s.lon * Math.cos(LAT0) * KM_PER_UNIT * SCALE, y: -s.lat * KM_PER_UNIT * SCALE });
export function distKm(a, b) { const p = posKm(a), q = posKm(b); return Math.hypot(p.x - q.x, p.y - q.y); }
// Habitants par bâtiment : fermes au village, maisons à étages et à plusieurs foyers en ville
export const perBuilding = (pop) => (pop < 500 ? 5 : pop < 2000 ? 8 : pop < 5000 ? 15 : 20);
export const MAX_BUILDINGS = 260; // au-delà, il faudra découper la ville en quartiers
export const buildingCount = (s) => Math.max(2, Math.min(MAX_BUILDINGS, Math.round(gamePop(s) / perBuilding(gamePop(s)))));
export const kindOf = (pop) => (pop >= 5000 ? 'Cité' : pop >= 1000 ? 'Ville' : pop >= 250 ? 'Bourg' : pop >= 60 ? 'Village' : 'Hameau');

export function initProvince(rows) {
  const list = rows.map(([id, name, lon, lat, pop]) => ({ id, name, lon, lat, pop }));
  DB.province = { list, byId: Object.fromEntries(list.map((s) => [s.id, s])) };
  for (const [zid, z] of Object.entries(DB.zones)) { // zones écrites à la main rattachées à une localité
    const s = DB.province.byId[z.settlement || z.place];
    if (s && z.kind === 'outdoor') { s.zone = zid; z.settlement = s.id; }
  }
}
export const zoneOf = (s) => s.zone || 'bourg:' + s.id;
export function nearest(s, n = 8) { return DB.province.list.filter((o) => o !== s).map((o) => ({ s: o, km: distKm(s, o) })).sort((a, b) => a.km - b.km).slice(0, n); }

// Voyage à pied : 4 km/h, 10 h de marche par jour, une ration par jour entamé
export function journey(a, b) {
  const km = distKm(a, b), hours = km / 4, days = Math.ceil(hours / 10);
  return { km, hours, days, minutes: Math.round((hours + Math.floor(hours / 10) * 14) * 60), rations: days };
}
export const REACH_KM = 45; // portée d'une étape

// --------------------------------------------------------------------------- Génération
const rngOf = (str) => { let a = 2166136261; for (const c of str) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296; };
const pick = (R, l) => l[Math.floor(R() * l.length)];
const FIRST = ['Albrecht', 'Bruno', 'Dieter', 'Emil', 'Fritz', 'Gerhard', 'Hans', 'Jorg', 'Karl', 'Lothar', 'Manfred', 'Oskar', 'Rolf', 'Udo', 'Werner', 'Anna', 'Berta', 'Clara', 'Elsa', 'Frieda', 'Gisela', 'Hilda', 'Ilse', 'Katrin', 'Marta', 'Ottilie', 'Sigrid', 'Ulrike'];
const LAST = ['Baumann', 'Brauer', 'Fischer', 'Hoffmann', 'Kessler', 'Krüger', 'Lang', 'Müller', 'Richter', 'Schäfer', 'Schmied', 'Vogel', 'Weber', 'Zimmermann', 'Holzer', 'Steiner', 'Wirth', 'Kohl'];
const INNS = ['Le Sanglier Noir', 'La Charrue', 'Le Cerf Blanc', 'Au Tonneau Percé', 'Le Corbeau', 'La Rose du Stir', 'Le Chariot', 'Le Marteau et la Chope', 'Les Trois Épis', 'Le Vieux Bac', 'La Lanterne', 'Le Loup Gris'];

// Rôles : quel bâtiment, quel occupant. Les dialogues sont dans DB.roles (contenu).
export const ROLES = {
  tavern: { role: 'innkeeper', title: 'Aubergiste', art: { kind: 'model', model: 'barbarian', hold: ['Mug'], hide: ['Barbarian_Hat', 'Barbarian_Cape'], tint: '#e0d4c0' } },
  shop: { role: 'merchant', title: 'Marchand', art: { kind: 'model', model: 'rogue_hooded', tint: '#c8a0b0' } },
  forge: { role: 'smith', title: 'Forgeron', art: { kind: 'model', model: 'barbarian', hide: ['Barbarian_Hat', 'Barbarian_Cape'], tint: '#c0a088' } },
  stable: { role: 'groom', title: 'Palefrenier', art: { kind: 'model', model: 'rogue_hooded', tint: '#b8a070' } },
  temple: { role: 'priest', title: 'Prêtre de Sigmar', art: { kind: 'model', model: 'mage', hold: ['2H_Staff'], tint: '#f0e8d8' } },
};
const VILLAGER = { role: 'villager', art: { kind: 'model', model: 'rogue_hooded' } };
const face = (R) => ({ skin: pick(R, ['#e0b090', '#d8a888', '#ecc4a4']), hair: pick(R, ['#3a2a1a', '#8a4a20', '#b0b0b0', '#d8c070']), body: pick(R, ['#6a5a3a', '#7a3a3a', '#3a5a7a', '#5a6a40']) });

// Services d'un bourg selon sa population (à l'échelle du jeu)
function services(pop) {
  const u = [];
  const add = (use, n) => { for (let i = 0; i < n; i++) u.push(use); };
  add('tavern', pop >= 40 ? Math.max(1, Math.round(pop / 600)) : 0);
  add('temple', pop >= 120 ? Math.max(1, Math.round(pop / 2500)) : 0);
  add('shop', Math.round(pop / 400) || (pop >= 150 ? 1 : 0));
  add('forge', pop >= 100 ? Math.max(1, Math.round(pop / 1200)) : 0);
  add('stable', pop >= 200 ? Math.max(1, Math.round(pop / 1500)) : 0);
  return u;
}

// Parcelles : îlots de 2 × 2 maisons séparés par des rues, classées de la plus proche du centre à la plus lointaine
function lots(maxRing, ok) {
  const out = [];
  for (let j = -maxRing; j <= maxRing; j++) for (let i = -maxRing; i <= maxRing; i++) {
    const a = ((i % 3) + 3) % 3, b = ((j % 3) + 3) % 3;
    if (!a || !b) continue; // rue
    const x = i * LOT, z = j * LOT;
    if (ok(x, z)) out.push({ x, z, door: a === 1 ? 'w' : 'e', d: Math.hypot(x, z) });
  }
  return out.sort((p, q) => p.d - q.d);
}
function streets(extent) {
  const p = [], n = Math.ceil(extent / LOT / 3) * 3;
  for (let k = -n; k <= n; k += 3) { p.push([[k * LOT, -extent], [k * LOT, extent]]); p.push([[-extent, k * LOT], [extent, k * LOT]]); }
  return p;
}

// Complète une zone (vide ou écrite à la main) jusqu'au nombre de bâtiments voulu.
function populate(zid, cfg, s) {
  const R = rngOf(s.id), pop = gamePop(s), want = buildingCount(s);
  cfg.buildings = cfg.buildings || []; cfg.npcs = cfg.npcs || []; cfg.paths = cfg.paths || [];
  const authored = cfg.buildings.filter((b) => b.kind === 'house' || b.kind === 'temple');
  const core = authored.length ? 46 : 16; // rayon réservé au cœur écrit à la main, ou à la place
  const keep = cfg.keepOut || []; // disques interdits : [x, z, rayon]
  const pathNear = (x, z) => cfg.paths.some((p) => p.some((q, i) => i && segDist(x, z, p[i - 1], q) < 8));
  const free = lots(14, (x, z) => Math.hypot(x, z) > core && !keep.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2]) && (!cfg.sector || cfg.sector(x, z)) && (!authored.length || !pathNear(x, z)));
  const need = Math.max(0, want - authored.length);
  const chosen = free.slice(0, need);
  const have = new Set(authored.map((b) => b.use || (b.kind === 'temple' ? 'temple' : 'house')));
  const uses = services(pop).filter((u) => { if (have.has(u)) { have.delete(u); return false; } return true; }); // les services écrits à la main comptent
  const innNames = [...INNS].sort(() => R() - 0.5);
  chosen.forEach((l, k) => {
    const use = uses[k] || 'house', big = use !== 'house';
    const b = { kind: use === 'temple' ? 'temple' : 'house', id: 'g' + k, x: l.x, z: l.z, w: big ? 9 : 7 + Math.floor(R() * 2), d: big ? 8 : 6 + Math.floor(R() * 2), h: use === 'temple' ? 6.5 : pop >= 2000 ? 5.5 : 4 + R(), door: l.door, use,
      floors: use === 'temple' ? 0 : pop >= 2000 ? 2 : pop >= 500 || big ? 1 : R() < 0.4 ? 1 : 0, cellar: use === 'tavern' || (use === 'house' && R() < 0.12) };
    if (big) {
      const first = pick(R, FIRST), id = `${zid}:k${k}`;
      b.sign = use === 'tavern' ? innNames[k % innNames.length] : use === 'temple' ? 'Chapelle de Sigmar' : use === 'shop' ? `Échoppe ${pick(R, LAST)}` : use === 'forge' ? `Forge ${pick(R, LAST)}` : 'Écurie';
      b.keeper = id;
      cfg.npcs.push({ id, name: `${first} ${pick(R, LAST)}`, title: ROLES[use].title, role: ROLES[use].role, x: l.x, z: l.z, art: ROLES[use].art, face: face(R) });
    }
    cfg.buildings.push(b);
  });
  // Passants : un échantillon de la population, pas chaque habitant
  const walkers = Math.min(10, Math.max(1, Math.round(pop / 80)));
  for (let k = 0; k < walkers; k++) {
    const l = chosen[Math.floor(R() * Math.max(1, chosen.length))] || { x: 0, z: 6, door: 'e' };
    const sx = l.door === 'e' ? 1 : -1;
    cfg.npcs.push({ id: `${zid}:v${k}`, name: `${pick(R, FIRST)} ${pick(R, LAST)}`, title: pick(R, ['Fermier', 'Bergère', 'Bûcheron', 'Lavandière', 'Charretier', 'Tisserande', 'Journalier']), role: 'villager', x: l.x + sx * 7.2, z: l.z + (R() - 0.5) * 4, art: { ...VILLAGER.art, tint: pick(R, ['#a08a60', '#8a9a80', '#b09080', '#9080a0']) }, face: face(R) });
  }
  const extent = Math.max(core + 10, ...chosen.map((l) => Math.max(Math.abs(l.x), Math.abs(l.z)) + LOT));
  for (const st of streets(extent)) { const k = st[0][0] === st[1][0] ? st[0][0] : st[0][1]; if (!authored.length || Math.abs(k) > core) cfg.paths.push(st); } // les rues neuves contournent le cœur écrit à la main
  // Les créatures écrites à la main qui se retrouveraient en pleine rue sont retirées
  if (cfg.spawns) cfg.spawns = cfg.spawns.filter((sp) => !chosen.some((l) => Math.hypot(l.x - sp[1], l.z - sp[2]) < 16));
  cfg.size = Math.max(cfg.size || 0, Math.ceil(extent + 50));
  cfg.flat = Math.max(34, extent + 8);
  cfg.builtFor = { pop, buildings: cfg.buildings.filter((b) => b.kind === 'house' || b.kind === 'temple').length, want: Math.round(pop / perBuilding(pop)) };
}
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}

// Donne la fiche d'une zone, en la créant si c'est un bourg de la province ou un de ses intérieurs.
export function resolveZone(id) {
  if (!id) return null;
  const z = DB.zones[id];
  if (z) { if (z.kind === 'outdoor' && z.settlement && !z.builtFor) { populate(id, z, settlement(z.settlement)); generateInteriors(id); } return DB.zones[id]; }
  const outer = id.split('~')[0];
  if (outer !== id) { resolveZone(outer); return DB.zones[id] || null; } // intérieur : on génère d'abord le bourg
  if (id.startsWith('bourg:')) {
    const s = settlement(id.slice(6)); if (!s) return null;
    const pop = gamePop(s);
    DB.zones[id] = { kind: 'outdoor', generated: true, name: s.name, sub: `${kindOf(pop)} du Stirland · ${pop} habitants`, place: s.id, settlement: s.id, start: { x: 0, z: 9, yaw: 0 }, plaza: { x: 0, z: 0, r: 9 }, buildings: [{ kind: 'well', x: 0, z: 0 }], npcs: [], spawns: [], paths: [] };
    return resolveZone(id);
  }
  return null;
}

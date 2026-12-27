// Générateur d'intérieurs. Chaque maison ou chapelle d'une zone extérieure reçoit une instance
// par niveau (rez-de-chaussée, étages, cave), 20 % plus grande que le bâtiment vu de dehors.
// La répartition des pièces vient d'une « recette » choisie par l'usage du bâtiment (`use`) :
// une recette décrit, pour chaque niveau, la pièce de devant et les pièces du fond, leur mobilier
// et leurs portes. Les recettes vivent dans DB.interiors : une extension peut en ajouter.
import { DB } from './registry.js';

export const INSIDE = 1.2, CELL = 2; // facteur d'agrandissement ; taille d'une case en mètres

// wall : meubles posés le long des murs · center : meubles au milieu · altar : pièce maîtresse au fond
// back : pièces du fond (w = largeur relative, door = porte fermée) · backDepth : part de la profondeur
export const RECIPES = {
  house: {
    ground: {
      front: { name: 'Pièce de vie', wall: ['shelf_small', 'chair', 'barrel', 'trunk_large_A', 'stool', 'box_large'], center: ['table_medium'] },
      back: [{ name: 'Cellier', wall: ['sack', 'barrel', 'keg', 'shelves', 'box_large'] }], backDepth: 0.35,
    },
    upper: {
      front: { name: 'Palier', wall: ['trunk_large_A', 'box_large'], density: 0.3 },
      back: [{ name: 'Chambre', door: true, wall: ['bed_decorated', 'trunk_large_A', 'chair', 'shelf_small'] }, { name: 'Chambre', door: true, wall: ['bed_decorated', 'stool', 'trunk_large_A'] }], backDepth: 0.6,
    },
    cellar: { front: { name: 'Cave', wall: ['barrel_large', 'keg', 'crates_stacked', 'sack', 'box_large'] } },
  },
  tavern: {
    ground: {
      front: { name: 'Salle commune', wall: ['keg', 'stool', 'chair', 'barrel', 'stool'], center: ['table_medium'], counter: 'table_long_decorated_A', density: 0.45 },
      back: [{ name: 'Cuisine', w: 2, wall: ['shelves', 'barrel', 'sack', 'shelf_small', 'box_large'] }, { name: 'Réserve', w: 1, door: true, wall: ['keg', 'crates_stacked', 'barrel_large', 'sack'], density: 0.8 }], backDepth: 0.35,
    },
    upper: {
      front: { name: 'Couloir', wall: ['candle_triple', 'stool'], density: 0.2 },
      back: [{ name: 'Chambre', door: true, wall: ['bed_decorated', 'trunk_large_A', 'stool'] }, { name: 'Chambre', door: true, wall: ['bed_decorated', 'chair', 'trunk_large_A'] }, { name: 'Chambre', door: true, wall: ['bed_decorated', 'shelf_small', 'stool'] }], backDepth: 0.6,
    },
    cellar: { front: { name: 'Cave à bière', wall: ['keg', 'barrel_large', 'keg', 'crates_stacked', 'barrel'], density: 0.8 } },
  },
  shop: {
    ground: {
      front: { name: 'Boutique', wall: ['shelves', 'shelf_small', 'box_large', 'shelves', 'barrel'], counter: 'table_medium', density: 0.7 },
      back: [{ name: 'Arrière-boutique', door: true, wall: ['crates_stacked', 'sack', 'trunk_large_A', 'box_large', 'barrel'], density: 0.8 }], backDepth: 0.35,
    },
    upper: {
      front: { name: 'Pièce de vie', wall: ['shelf_small', 'chair', 'trunk_large_A'], center: ['table_medium'] },
      back: [{ name: 'Chambre', door: true, wall: ['bed_decorated', 'trunk_large_A', 'chair'] }], backDepth: 0.45,
    },
    cellar: { front: { name: 'Remise', wall: ['crates_stacked', 'box_large', 'barrel', 'sack'], density: 0.8 } },
  },
  forge: {
    ground: {
      front: { name: 'Atelier', wall: ['weaponrack', 'workbench', 'barrel', 'sword_shield', 'weaponrack', 'box_large'], center: ['anvil'], altar: 'forge_hearth', counter: 'workbench', density: 0.65 },
      back: [{ name: 'Réserve de charbon', door: true, wall: ['sack', 'crates_stacked', 'barrel', 'sack'], density: 0.8 }], backDepth: 0.3,
    },
    upper: {
      front: { name: 'Logis', wall: ['shelf_small', 'chair', 'trunk_large_A'], center: ['table_medium'] },
      back: [{ name: 'Chambre', door: true, wall: ['bed_decorated', 'trunk_large_A', 'stool'] }], backDepth: 0.45,
    },
    cellar: { front: { name: 'Cave', wall: ['barrel_large', 'crates_stacked', 'sack', 'box_large'] } },
  },
  stable: {
    ground: {
      front: { name: 'Écurie', wall: ['stall', 'stall', 'trough', 'stall', 'hay_bale'], center: ['hay_pile'], density: 0.85 },
      back: [{ name: 'Sellerie', door: true, wall: ['shelves', 'trunk_large_A', 'sack', 'barrel', 'stool'] }], backDepth: 0.3,
    },
    upper: { front: { name: 'Fenil', wall: ['hay_bale', 'hay_bale', 'sack', 'hay_bale'], center: ['hay_pile'], density: 0.75 } },
  },
  mill: {
    ground: {
      front: { name: 'Salle des meules', wall: ['sack', 'sack', 'barrel', 'box_large', 'sack'], center: ['millstone'], counter: 'workbench', density: 0.7 },
      back: [{ name: 'Réserve à grain', door: true, wall: ['sack', 'crates_stacked', 'sack', 'barrel'], density: 0.85 }], backDepth: 0.35,
    },
    upper: { front: { name: 'Étage des engrenages', wall: ['box_large', 'sack', 'trunk_large_A'], center: ['millstone'], density: 0.4 } },
  },
  dormitory: {
    ground: {
      front: { name: 'Réfectoire', wall: ['shelf_small', 'stool', 'candle_triple', 'barrel'], center: ['table_medium'], density: 0.4 },
      back: [{ name: 'Cuisine', w: 1, wall: ['shelves', 'barrel', 'sack'] }, { name: 'Scriptorium', w: 1, door: true, wall: ['shelves', 'table_medium', 'chair', 'candle_triple'] }], backDepth: 0.4,
    },
    upper: {
      front: { name: 'Couloir des cellules', wall: ['candle_triple'], density: 0.2 },
      back: [{ name: 'Cellule', door: true, wall: ['bed_decorated', 'stool'] }, { name: 'Cellule', door: true, wall: ['bed_decorated', 'stool'] }, { name: 'Cellule', door: true, wall: ['bed_decorated', 'trunk_large_A'] }], backDepth: 0.6,
    },
    cellar: { front: { name: 'Cellier de l\'abbaye', wall: ['keg', 'barrel_large', 'keg', 'sack'], density: 0.8 } },
  },
  // plan: 'corridor' : un couloir central dessert des pièces des deux côtés (grands bâtiments).
  // upper peut être une liste : un plan par étage.
  manor: {
    ground: { plan: 'corridor', hall: 'Vestibule', roomW: 3, rooms: [
      { name: 'Grande salle', wall: ['chair', 'shelf_small', 'candle_triple'], center: ['table_medium'] }, { name: 'Cuisine', wall: ['shelves', 'barrel', 'sack', 'keg'] },
      { name: 'Office', wall: ['shelves', 'box_large', 'trunk_large_A'] }, { name: 'Salon', wall: ['chair', 'chair', 'shelf_small', 'candle_triple'], center: ['table_medium'] }, { name: 'Bureau', wall: ['shelves', 'chair', 'trunk_large_A'], center: ['table_medium'] }] },
    upper: { plan: 'corridor', roomW: 3, rooms: [{ name: 'Chambre du maître', wall: ['bed_decorated', 'trunk_large_A', 'chair', 'shelf_small'] }, { name: 'Chambre', wall: ['bed_decorated', 'trunk_large_A', 'stool'] }, { name: 'Garde-robe', wall: ['trunk_large_A', 'shelves', 'box_large'] }, { name: 'Chambre d\'hôte', wall: ['bed_decorated', 'chair'] }] },
    cellar: { plan: 'corridor', roomW: 3, rooms: [{ name: 'Cave à vin', wall: ['keg', 'barrel_large', 'keg'], density: 0.8 }, { name: 'Garde-manger', wall: ['sack', 'barrel', 'shelves'], density: 0.8 }, { name: 'Resserre', wall: ['crates_stacked', 'box_large'], density: 0.7 }] },
  },
  palace: {
    ground: { plan: 'corridor', hall: 'Vestibule d\'honneur', roomW: 4, rooms: [
      { name: 'Salle d\'audience', wall: ['candle_triple', 'chair', 'candle_triple'], center: ['column'], density: 0.3 }, { name: 'Salle des gardes', wall: ['weaponrack', 'sword_shield', 'stool', 'weaponrack'], center: ['table_medium'] },
      { name: 'Salle à manger', wall: ['shelf_small', 'chair', 'candle_triple'], center: ['table_medium'] }, { name: 'Cuisines', wall: ['shelves', 'barrel', 'keg', 'sack', 'shelves'], center: ['table_medium'] }, { name: 'Chancellerie', wall: ['shelves', 'shelves', 'chair', 'trunk_large_A'], center: ['table_medium'] },
      { name: 'Antichambre', wall: ['chair', 'chair', 'candle_triple'] }, { name: 'Salle du trésor', door: true, wall: ['trunk_large_A', 'trunk_large_A', 'box_large'], density: 0.8 }, { name: 'Bibliothèque', wall: ['shelves', 'shelves', 'shelves', 'chair'], center: ['table_medium'], density: 0.8 }] },
    upper: [
      { plan: 'corridor', roomW: 4, rooms: [{ name: 'Appartements du comte', wall: ['bed_decorated', 'trunk_large_A', 'chair', 'shelf_small', 'candle_triple'] }, { name: 'Cabinet', wall: ['shelves', 'chair', 'trunk_large_A'], center: ['table_medium'] }, { name: 'Appartements de la comtesse', wall: ['bed_decorated', 'trunk_large_A', 'chair', 'candle_triple'] }, { name: 'Salon de musique', wall: ['chair', 'chair', 'stool', 'candle_triple'] }, { name: 'Chambre d\'apparat', wall: ['bed_decorated', 'chair', 'trunk_large_A'] }, { name: 'Galerie', wall: ['candle_triple', 'sword_shield', 'candle_triple'], density: 0.4 }] },
      { plan: 'corridor', roomW: 3, rooms: [{ name: 'Chambre de courtisan', wall: ['bed_decorated', 'trunk_large_A', 'stool'] }, { name: 'Chambre de domestique', wall: ['bed_decorated', 'stool'] }, { name: 'Lingerie', wall: ['trunk_large_A', 'shelves', 'box_large'] }, { name: 'Chambre de page', wall: ['bed_decorated', 'trunk_large_A'] }] },
    ],
    cellar: { plan: 'corridor', roomW: 4, rooms: [{ name: 'Cave à vin', wall: ['keg', 'barrel_large', 'keg', 'keg'], density: 0.85 }, { name: 'Garde-manger', wall: ['sack', 'barrel', 'shelves', 'sack'], density: 0.8 }, { name: 'Cachot', door: true, wall: ['skull', 'stool'], density: 0.3 }, { name: 'Resserre', wall: ['crates_stacked', 'box_large', 'barrel'], density: 0.7 }] },
  },
  keep: {
    ground: { front: { name: 'Salle des gardes', wall: ['weaponrack', 'sword_shield', 'stool', 'barrel'], center: ['table_medium'], counter: 'table_medium' }, back: [{ name: 'Armurerie', door: true, wall: ['weaponrack', 'weaponrack', 'sword_shield', 'box_large'], density: 0.85 }], backDepth: 0.35 },
    upper: [
      { front: { name: 'Grande salle', wall: ['candle_triple', 'chair', 'shelf_small'], center: ['table_medium'], altar: 'chair' }, back: [{ name: 'Chapelle', door: true, wall: ['candle_triple', 'stool'] }], backDepth: 0.3 },
      { front: { name: 'Antichambre', wall: ['chair', 'trunk_large_A'], density: 0.4 }, back: [{ name: 'Chambre du seigneur', door: true, wall: ['bed_decorated', 'trunk_large_A', 'chair', 'shelf_small'] }, { name: 'Trésor', door: true, wall: ['trunk_large_A', 'box_large'] }], backDepth: 0.55 },
      { front: { name: 'Chemin de ronde couvert', wall: ['weaponrack', 'stool', 'barrel'], density: 0.4 } },
    ],
    cellar: { front: { name: 'Cachots', wall: ['skull', 'ribcage', 'stool', 'barrel'], center: ['pillar'], density: 0.5 } },
  },
  temple: {
    ground: {
      front: { name: 'Nef', wall: ['candle_triple', 'stool', 'stool'], center: ['column'], altar: 'shrine_candles', density: 0.35 },
      back: [{ name: 'Sacristie', door: true, wall: ['shelves', 'trunk_large_A', 'chair', 'candle_triple'] }], backDepth: 0.25,
    },
    upper: { front: { name: 'Tribune', wall: ['stool', 'candle_triple'], density: 0.3 } },
    cellar: { front: { name: 'Crypte', wall: ['coffin', 'coffin', 'skull', 'candle_triple', 'ribcage'], center: ['pillar'], density: 0.6 } },
  },
};

const SIDES = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296; };

// Plan d'un niveau en orientation canonique : porte du bâtiment au milieu du bord sud.
// W, D : largeur et profondeur intérieures en cases. Coordonnées en cases, bord compris.
function genLevel(spec, W, D, o, R) {
  const g = Array.from({ length: D + 2 }, (_, r) => Array.from({ length: W + 2 }, (_, c) => (r === 0 || c === 0 || r === D + 1 || c === W + 1 ? '#' : '.')));
  const mx = Math.ceil(W / 2), walls = [], doors = [], furn = [], rooms = [], npcs = [], avoid = new Set(), K = (c, r) => c + ',' + r;
  const block = (c, r) => avoid.add(K(c, r));
  const free = (c, r) => g[r]?.[c] === '.' && !avoid.has(K(c, r));
  const put = (ch, c, r) => { g[r][c] = ch; block(c, r); for (const [i, j] of N4) block(c + i, r + j); };

  if (spec.plan === 'corridor') return corridorLevel(spec, W, D, o, R);
  // 1. Découpage : une pièce de devant sur toute la largeur, des pièces du fond côte à côte
  let backs = (spec.back || []).slice(0, Math.max(1, Math.floor(W / 2))), br = 0;
  if (backs.length && D >= 4) br = Math.max(2, Math.min(D - 2, Math.round(D * (spec.backDepth || 0.4)))); else backs = [];
  const front = { ...spec.front, c0: 1, c1: W, r0: br + 1, r1: D };
  rooms.push(front);
  if (br) {
    const tw = backs.reduce((s, b) => s + (b.w || 1), 0), zp = br + 1, gaps = [];
    let c = 1;
    backs.forEach((b, i) => {
      const rest = backs.length - 1 - i;
      const n = rest ? Math.max(2, Math.min(W - c + 1 - 2 * rest, Math.round(W * (b.w || 1) / tw))) : W - c + 1;
      const room = { ...b, c0: c, c1: c + n - 1, r0: 1, r1: br };
      rooms.push(room);
      if (i) walls.push([c, 1, c, zp]);
      let dc = Math.floor((room.c0 + room.c1) / 2); if (dc === 1 && room.c1 > 1) dc = 2; // la colonne 1 porte l'escalier
      gaps.push(dc); block(dc, br); block(dc, br + 1);
      if (b.door) doors.push([dc, zp, dc + 1, zp]);
      c += n;
    });
    gaps.sort((a, b) => a - b);
    let x = 1;
    for (const gc of gaps) { if (gc > x) walls.push([x, zp, gc, zp]); x = gc + 1; }
    if (x < W + 1) walls.push([x, zp, W + 1, zp]);
  }

  // 2. Circulations : sortie, escaliers
  const spot = { frontL: [1, br + 1], frontR: [W, br + 1], backR: [W, 1] };
  if (o.exit) put('<', mx, D);
  if (o.up) put('+', ...spot[o.up]);
  if (o.down) put('-', ...spot[o.down]);

  // 3. Occupant et comptoir, autel, coffre, créatures
  if (o.keeper) {
    const kc = [mx, mx + 1, mx - 1, mx + 2, mx - 2].find((c) => free(c, front.r0)) ?? mx;
    npcs.push({ ...o.keeper, x: kc + 0.5, z: front.r0 + 0.45, yaw: 0 });
    block(kc, front.r0);
    if (front.counter && front.r1 - front.r0 >= 2 && g[front.r0 + 1][kc] === '.') { furn.push({ model: front.counter, x: kc + 0.5, z: front.r0 + 1.3, ry: 0, solid: 0.32 }); block(kc, front.r0 + 1); }
  }
  if (front.altar) {
    const ac = [mx, mx - 1, mx + 1].find((c) => free(c, front.r0));
    if (ac) { furn.push({ model: front.altar, x: ac + 0.5, z: front.r0 + 0.3, ry: 0, solid: 0.3 }); block(ac, front.r0); }
  }
  if (o.chest) { const cc = [mx, mx - 1, mx + 1, mx - 2, mx + 2].find((c) => free(c, 1)); if (cc) put('C', cc, 1); }
  (o.spawns || []).forEach((ch, k) => {
    for (let r = front.r0 + 1; r <= front.r1; r++) for (const c of [mx + k, mx - k - 1, mx + k + 1]) if (free(c, r)) { g[r][c] = ch; block(c, r); return; }
  });

  furnish(rooms, furn, free, R);
  return { g, walls, doors, furn, npcs, rooms: rooms.map((r) => ({ name: r.name, box: [r.c0, r.r0, r.c1 + 1, r.r1 + 1] })) };
}

// Mobilier : contre les murs, face à la pièce ; au centre dans les grandes pièces
function furnish(rooms, furn, free, R) {
  for (const rm of rooms) {
    const list = rm.wall || [];
    let wi = Math.floor(R() * (list.length || 1));
    for (let r = rm.r0; r <= rm.r1; r++) for (let c = rm.c0; c <= rm.c1; c++) {
      if (!free(c, r)) continue;
      const n = c === rm.c0 ? [-1, 0] : c === rm.c1 ? [1, 0] : r === rm.r0 ? [0, -1] : r === rm.r1 ? [0, 1] : null;
      if (n) {
        if (!list.length || R() > (rm.density ?? 0.55)) continue;
        furn.push({ model: list[wi++ % list.length], x: c + 0.5 + n[0] * 0.24, z: r + 0.5 + n[1] * 0.24, ry: Math.atan2(-n[0], -n[1]), solid: 0.2 });
      } else if (rm.center && (c - rm.c0) % 2 === 1 && (r - rm.r0) % 2 === 1) {
        furn.push({ model: rm.center[Math.floor(R() * rm.center.length)], x: c + 0.5, z: r + 0.5, ry: R() < 0.5 ? 0 : Math.PI / 2, solid: 0.3 });
      }
    }
  }
}

// Grand bâtiment : un couloir central sur toute la largeur, des pièces de part et d'autre, chacune avec sa porte.
function corridorLevel(spec, W, D, o, R) {
  const g = Array.from({ length: D + 2 }, (_, r) => Array.from({ length: W + 2 }, (_, c) => (r === 0 || c === 0 || r === D + 1 || c === W + 1 ? '#' : '.')));
  const mx = Math.ceil(W / 2), rc = Math.ceil(D / 2), walls = [], doors = [], furn = [], rooms = [], npcs = [], avoid = new Set(), K = (c, r) => c + ',' + r;
  const block = (c, r) => avoid.add(K(c, r)), free = (c, r) => g[r]?.[c] === '.' && !avoid.has(K(c, r));
  const put = (ch, c, r) => { g[r][c] = ch; block(c, r); for (const [i, j] of N4) block(c + i, r + j); };
  rooms.push({ name: 'Couloir', c0: 1, c1: W, r0: rc, r1: rc }); // nu : large de 2 m, un meuble le barrerait
  const rw = spec.roomW || 3, list = spec.rooms || [{ name: 'Pièce' }];
  let k = Math.floor(R() * list.length);
  for (const [r0, r1, zw] of [[1, rc - 1, rc], [rc + 1, D, rc + 1]]) { // rangée du fond, puis rangée de devant
    if (r1 < r0) continue;
    const south = r0 > rc, gaps = [];
    for (let c = 1; c <= W;) {
      let n = Math.min(W - c + 1, rw + (R() < 0.35 ? 1 : 0)); if (W - c + 1 - n < 2) n = W - c + 1;
      const hall = south && o.exit && mx >= c && mx < c + n; // la pièce où donne l'entrée : un vestibule ouvert sur le couloir
      const room = hall ? { name: spec.hall || 'Vestibule', wall: ['chair', 'candle_triple'], density: 0.3 } : { ...list[k++ % list.length] };
      Object.assign(room, { c0: c, c1: c + n - 1, r0, r1 });
      rooms.push(room);
      if (c > 1) walls.push([c, south ? zw : 1, c, south ? D + 1 : zw]);
      if (hall) for (let x = c; x < c + n; x++) gaps.push(x);
      else { const dc = Math.min(c + n - 1, Math.max(c, Math.floor((c + c + n - 1) / 2))); gaps.push(dc); block(dc, south ? r0 : r1); block(dc, rc); doors.push([dc, zw, dc + 1, zw]); }
      c += n;
    }
    gaps.sort((a, b) => a - b);
    let x = 1; for (const gc of gaps) { if (gc > x) walls.push([x, zw, gc, zw]); x = Math.max(x, gc + 1); }
    if (x < W + 1) walls.push([x, zw, W + 1, zw]);
  }
  if (o.exit) put('<', mx, D);
  if (o.up) put('+', 1, rc);
  if (o.down) put('-', W, rc);
  const hallRoom = rooms.find((r) => r.name === (spec.hall || 'Vestibule')) || rooms[0];
  if (o.keeper) { const kc = [mx, mx + 1, mx - 1].find((c) => free(c, hallRoom.r0)) ?? mx; npcs.push({ ...o.keeper, x: kc + 0.5, z: hallRoom.r0 + 0.5, yaw: 0 }); block(kc, hallRoom.r0); }
  if (o.chest) { const rm = rooms[rooms.length - 1], cc = [rm.c0, rm.c1].find((c) => free(c, rm.r0)); if (cc) put('C', cc, rm.r0); }
  (o.spawns || []).forEach((ch, i) => { const c = [mx + 2 + i * 3, mx - 3 - i * 3].find((x) => free(x, rc)); if (c) { g[rc][c] = ch; block(c, rc); } });
  furnish(rooms, furn, free, R);
  return { g, walls, doors, furn, npcs, rooms: rooms.map((r) => ({ name: r.name, box: [r.c0, r.r0, r.c1 + 1, r.r1 + 1] })) };
}

// Tourne un plan canonique pour que sa porte donne du bon côté, et le met en forme pour le moteur.
function orient(L, W, D, side) {
  const T = { s: (x, z) => [x, z], n: (x, z) => [W + 2 - x, D + 2 - z], e: (x, z) => [z, W + 2 - x], w: (x, z) => [D + 2 - z, x] }[side];
  const turn = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side];
  const cols = side === 's' || side === 'n' ? W + 2 : D + 2, rows = side === 's' || side === 'n' ? D + 2 : W + 2;
  const grid = Array.from({ length: rows }, () => Array(cols).fill('#'));
  L.g.forEach((row, r) => row.forEach((ch, c) => { const [x, z] = T(c + 0.5, r + 0.5); grid[Math.floor(z)][Math.floor(x)] = ch; }));
  const seg = (s) => { const a = T(s[0], s[1]), b = T(s[2], s[3]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
  const pt = (o) => { const [x, z] = T(o.x, o.z); return { ...o, x, z }; };
  return {
    map: grid.map((r) => r.join('')),
    walls: L.walls.map(seg), thinDoors: L.doors.map(seg),
    furniture: L.furn.map((f) => ({ ...pt(f), ry: f.ry + turn })),
    npcs: L.npcs.map((n) => ({ ...pt(n), yaw: n.yaw + turn })),
    rooms: L.rooms.map((r) => ({ name: r.name, box: seg(r.box) })),
  };
}

export function generateInteriors(only) {
  for (const [zid, z] of Object.entries(DB.zones)) {
    if (z.kind !== 'outdoor' || (only && zid !== only)) continue;
    (z.buildings || []).forEach((b, i) => {
      if (!['house', 'temple', 'palace', 'keep'].includes(b.kind) || b.interior === false || b.interiorId) return;
      // Bâtiment orienté librement (b.rot) : w est la façade, d la profondeur ; le plan intérieur prend le point cardinal le plus proche
      const free = b.rot != null, fx = free ? Math.sin(b.rot) : 0, fz = free ? Math.cos(b.rot) : 0;
      const side = free ? (Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 'e' : 'w') : fz > 0 ? 's' : 'n') : b.door || 's', [sx, sz] = SIDES[side], along = side === 's' || side === 'n';
      const W = Math.max(3, Math.round((free || along ? b.w : b.d) * INSIDE / CELL)), D = Math.max(3, Math.round((free || along ? b.d : b.w) * INSIDE / CELL));
      const recipe = DB.interiors[b.use] || DB.interiors[b.kind === 'temple' ? 'temple' : 'house'];
      const floors = recipe.upper ? (b.floors ?? (b.kind === 'house' ? 1 : 0)) : 0, upperOf = (f) => (Array.isArray(recipe.upper) ? recipe.upper[Math.min(f, recipe.upper.length) - 1] : recipe.upper);
      const cellar = b.cellar && recipe.cellar ? (b.cellar === true ? {} : b.cellar) : null;
      const name = b.sign || (b.kind === 'temple' ? 'Chapelle de Sigmar' : b.kind === 'palace' ? 'Palais' : b.kind === 'keep' ? 'Donjon' : 'Maison'), lid = (n) => `${zid}~${b.id || 'b' + i}~${n}`; // `id` sur le bâtiment : identifiant stable
      const R = rng(i * 97 + zid.length * 13 + 7);
      const common = { kind: 'dungeon', generated: true, place: z.place, cell: CELL, wallH: 3, sub: z.name };
      let keeper = null; // l'occupant quitte la rue pour son comptoir
      if (b.keeper) { const k = (z.npcs || []).findIndex((n) => n.id === b.keeper); if (k >= 0) keeper = z.npcs.splice(k, 1)[0]; }

      const links = {};
      if (floors) links['+'] = { to: lid(1), link: '-', label: "Monter à l'étage" };
      if (cellar) links['-'] = { to: lid('cave'), link: '+', label: cellar.label || 'Descendre à la cave' };
      DB.zones[lid(0)] = {
        ...common, name, skin: 'house', ambient: 0.95, links, letters: {},
        ...orient(genLevel(recipe.ground, W, D, { exit: true, up: floors ? 'frontL' : null, down: cellar ? 'backR' : null, keeper }, R), W, D, side),
        exitTo: zid, exitPos: free ? { x: b.x + fx * (b.d / 2 + 1.8), z: b.z + fz * (b.d / 2 + 1.8), yaw: Math.atan2(-fx, -fz) } : { x: b.x + sx * (b.w / 2 + 1.8), z: b.z + sz * (b.d / 2 + 1.8), yaw: Math.atan2(-sx, -sz) }, exitSide: [sx, sz], exitLabel: 'Sortir', startYaw: Math.atan2(sx, sz),
      };
      for (let f = 1; f <= floors; f++) {
        const lk = { '-': { to: lid(f - 1), link: '+', label: f === 1 ? 'Descendre au rez-de-chaussée' : "Descendre d'un étage" } };
        if (f < floors) lk['+'] = { to: lid(f + 1), link: '-', label: "Monter à l'étage" };
        DB.zones[lid(f)] = { ...common, name: `${name}, ${f === 1 ? 'étage' : f + 'e étage'}`, skin: 'house', ambient: 0.85, links: lk, letters: {},
          ...orient(genLevel(upperOf(f), W, D, { down: 'frontL', up: f < floors ? 'frontR' : null }, R), W, D, side) };
      }
      if (cellar) {
        const letters = {};
        (cellar.spawns || []).slice(0, 3).forEach((t, k) => { letters['mno'[k]] = t; });
        DB.zones[lid('cave')] = { ...common, name: cellar.name || `${name}, cave`, ambient: 0.3, links: { '+': { to: lid(0), link: '-', label: 'Remonter au rez-de-chaussée' } }, letters, chests: cellar.chest ? [cellar.chest] : [],
          ...orient(genLevel(recipe.cellar, W, D, { up: 'backR', chest: !!cellar.chest, spawns: Object.keys(letters) }, R), W, D, side) };
      }
      b.interiorId = lid(0);
    });
  }
}

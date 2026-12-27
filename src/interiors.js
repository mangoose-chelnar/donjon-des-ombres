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
  // plan: 'cloison' : programme de pièces réparti par découpe récursive du plan (voir planLevel).
  //   w : part de surface · depth : 0 = sur rue, 1 = au fond · min : surface minimale en cases · prio : les plus
  //   grands numéros sautent d'abord si la place manque · entry : pièce d'entrée · hub : pièce de passage
  //   door : porte fermée · single : seulement dans une maison sans étage · each : une pièce par tranche de n cases
  //   name peut être une liste (tirage) · chance : pièce facultative
  house: {
    ground: { plan: 'cloison', rooms: [
      { name: 'Pièce de vie', w: 5, depth: 0.3, min: 4, prio: 0, entry: true, hub: true, wall: ['cabinet_small', 'chair_A_wood', 'barrel', 'trunk_large_A', 'chair_stool_wood', 'shelf_A_big'], center: ['table_medium'], top: ['plate', 'bowl', 'food_stew', 'jar_c_small', 'cuttingboard', 'food_ingredient_cheese'] },
      { name: 'Cuisine', w: 3, depth: 0.85, min: 2, prio: 1, wall: ['shelves', 'pot_large', 'crate_potatoes', 'jar_A_large', 'chair_stool_wood', 'crate_onions'] },
      { name: 'Chambre', w: 3, depth: 0.9, min: 2, prio: 2, single: true, door: true, wall: ['bed_single_A', 'trunk_large_A', 'cabinet_small'] },
      { name: 'Cellier', w: 1.2, depth: 1, min: 1, prio: 3, door: true, wall: ['sack', 'barrel', 'keg', 'box_large'], density: 0.8 },
      { name: 'Garde-manger', w: 0.9, depth: 1, min: 1, prio: 5, door: true, wall: ['crate_cheese', 'jar_B_medium', 'crate_ham', 'sack', 'crate_carrots'], density: 0.8 },
    ] },
    upper: { plan: 'cloison', rooms: [
      { name: 'Palier', w: 1.6, depth: 0.5, min: 2, prio: 0, hub: true, wall: ['trunk_large_A', 'box_large'], density: 0.3 },
      { name: 'Chambre', w: 3, depth: 0.2, min: 2, prio: 1, door: true, wall: ['bed_double_A', 'trunk_large_A', 'chair_A_wood', 'cabinet_medium'], rug: ['rug_rectangle_A', 'rug_oval_A', 'rug_rectangle_stripes_A'] },
      { name: 'Chambre', w: 2.5, depth: 0.9, min: 2, prio: 2, door: true, wall: ['bed_single_B', 'chair_stool_wood', 'trunk_large_A'] },
      { name: 'Débarras', w: 1, depth: 1, min: 1, prio: 3, door: true, wall: ['box_large', 'sack', 'crates_stacked'], density: 0.8 },
    ] },
    cellar: { plan: 'cloison', rooms: [{ name: 'Cave', w: 1, each: 9, max: 3, hub: true, wall: ['barrel_large', 'keg', 'crates_stacked', 'sack', 'box_large'] }] },
  },
  // Maison de ville, mitoyenne : boutique ou atelier sur rue, cuisine au fond, logis à l'étage, chambres au-dessus
  townhouse: {
    ground: { plan: 'cloison', rooms: [
      { name: ['Ouvroir', 'Atelier', 'Pièce sur rue'], w: 4, depth: 0, min: 3, prio: 0, entry: true, hub: true, wall: ['workbench', 'shelves', 'box_large', 'stool', 'barrel'] },
      { name: 'Cuisine', w: 3, depth: 1, min: 2, prio: 1, wall: ['shelves', 'pot_large', 'crate_potatoes', 'jar_A_large', 'chair_stool_wood'], center: ['table_medium'], top: ['plate', 'bowl', 'food_stew', 'jar_c_small', 'cuttingboard', 'food_ingredient_cheese'] },
      { name: 'Chambre', w: 2.8, depth: 0.8, min: 2, prio: 2, single: true, door: true, wall: ['bed_decorated', 'trunk_large_A'] },
      { name: ['Garde-manger', 'Resserre'], w: 0.9, depth: 1, min: 1, prio: 4, door: true, wall: ['sack', 'barrel', 'shelves'], density: 0.8 },
    ] },
    upper: [
      { plan: 'cloison', rooms: [
        { name: 'Palier', w: 1.5, depth: 0.5, min: 1, prio: 0, hub: true, wall: ['box_large'], density: 0.3 },
        { name: 'Pièce de vie', w: 4, depth: 0, min: 3, prio: 1, wall: ['cabinet_medium', 'chair_B_wood', 'trunk_large_A', 'armchair'], center: ['table_medium'], top: ['plate', 'bowl', 'food_stew', 'jar_c_small', 'cuttingboard', 'food_ingredient_cheese'], rug: ['rug_rectangle_A', 'rug_oval_A', 'rug_rectangle_stripes_A'] },
        { name: 'Chambre', w: 3, depth: 1, min: 2, prio: 2, door: true, wall: ['bed_double_A', 'trunk_large_A', 'cabinet_small'] },
        { name: ['Cabinet', 'Chambre'], w: 1.8, depth: 0.5, min: 2, prio: 4, door: true, wall: ['shelves', 'chair', 'bed_decorated'] },
      ] },
      { plan: 'cloison', rooms: [
        { name: 'Palier', w: 1.5, depth: 0.5, min: 1, prio: 0, hub: true, wall: ['box_large'], density: 0.3 },
        { name: 'Chambre', w: 3, depth: 0, min: 2, prio: 1, door: true, wall: ['bed_single_A', 'trunk_large_A', 'chair_A_wood'] },
        { name: 'Chambre', w: 3, depth: 1, min: 2, prio: 2, door: true, wall: ['bed_single_B', 'chair_stool_wood', 'trunk_large_A'] },
        { name: ['Chambre des enfants', 'Galetas'], w: 1.6, depth: 0.5, min: 1, prio: 4, door: true, wall: ['bed_decorated', 'box_large', 'sack'] },
      ] },
    ],
    cellar: { plan: 'cloison', rooms: [{ name: 'Cave', w: 1, each: 9, max: 3, hub: true, wall: ['barrel_large', 'keg', 'crates_stacked', 'sack', 'box_large'] }] },
  },
  tavern: {
    ground: { plan: 'cloison', rooms: [
      { name: 'Salle commune', w: 7, depth: 0, min: 6, prio: 0, entry: true, hub: true, wall: ['keg', 'chair_stool_wood', 'chair_A_wood', 'barrel', 'chair_stool_wood'], center: ['table_medium', 'table_round_A'], top: ['plate', 'bowl', 'food_stew', 'stew_pot', 'jar_c_small'], counter: 'table_long_decorated_A', density: 0.45 },
      { name: 'Cuisine', w: 3, depth: 1, min: 2, prio: 1, wall: ['shelves', 'pot_large', 'crate_potatoes', 'jar_A_large', 'crate_onions', 'pot_A_stew'], center: ['table_medium'], top: ['cuttingboard', 'food_ingredient_ham', 'food_ingredient_cheese', 'pan_A'] },
      { name: 'Réserve', w: 1.5, depth: 1, min: 1, prio: 3, door: true, wall: ['keg', 'crates_stacked', 'barrel_large', 'sack'], density: 0.8 },
      { name: 'Garde-manger', w: 1, depth: 1, min: 1, prio: 2, door: true, wall: ['crate_cheese', 'crate_ham', 'jar_B_medium', 'sack', 'crate_carrots'], density: 0.8 },
    ] },
    upper: { plan: 'cloison', rooms: [
      { name: 'Couloir', w: 2, depth: 0.5, min: 2, prio: 0, hub: true, wall: ['candle_triple', 'stool'], density: 0.2 },
      { name: 'Chambre', w: 2.5, each: 5, max: 8, alt: true, min: 2, prio: 1, door: true, wall: ['bed_single_A', 'trunk_large_A', 'chair_stool_wood', 'cabinet_small'] },
    ] },
    cellar: { plan: 'cloison', rooms: [{ name: 'Cave à bière', w: 1, each: 10, max: 3, hub: true, wall: ['keg', 'barrel_large', 'keg', 'crates_stacked', 'barrel'], density: 0.8 }] },
  },
  shop: {
    ground: { plan: 'cloison', rooms: [
      { name: 'Boutique', w: 4, depth: 0, min: 3, prio: 0, entry: true, hub: true, wall: ['shelves', 'shelf_small', 'box_large', 'shelves', 'barrel'], counter: 'table_medium', density: 0.7 },
      { name: 'Atelier', w: 3, depth: 0.7, min: 2, prio: 1, wall: ['workbench', 'shelves', 'box_large', 'stool'] },
      { name: 'Arrière-boutique', w: 1.5, depth: 1, min: 1, prio: 2, door: true, wall: ['crates_stacked', 'sack', 'trunk_large_A', 'box_large', 'barrel'], density: 0.8 },
    ] },
    upper: { plan: 'cloison', rooms: [
      { name: 'Pièce de vie', w: 3, depth: 0, min: 3, prio: 0, hub: true, wall: ['shelf_small', 'chair', 'trunk_large_A'], center: ['table_medium'] },
      { name: 'Cuisine', w: 2.5, depth: 1, min: 2, prio: 1, wall: ['shelves', 'barrel', 'sack'] },
      { name: 'Chambre', w: 2.6, depth: 0.6, min: 2, prio: 2, door: true, wall: ['bed_decorated', 'trunk_large_A', 'chair'] },
    ] },
    cellar: { plan: 'cloison', rooms: [{ name: 'Remise', w: 1, each: 9, max: 2, hub: true, wall: ['crates_stacked', 'box_large', 'barrel', 'sack'], density: 0.8 }] },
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
    ground: { plan: 'cloison', rooms: [
      { name: 'Grande salle', w: 6, depth: 0.4, min: 6, prio: 0, entry: true, hub: true, wall: ['armchair', 'cabinet_medium', 'candle_triple', 'chair_B_wood'], center: ['table_medium_long'], top: ['plate', 'bowl', 'food_stew', 'jar_c_small', 'cuttingboard', 'food_ingredient_cheese'], rug: ['rug_rectangle_A', 'rug_oval_A', 'rug_rectangle_stripes_A'], density: 0.4 },
      { name: 'Salle à manger', w: 3.5, depth: 0.6, min: 4, prio: 1, wall: ['shelf_small', 'chair', 'candle_triple'], center: ['table_medium'] },
      { name: 'Cuisine', w: 3, depth: 0.9, min: 3, prio: 1, wall: ['shelves', 'barrel', 'sack', 'keg'], center: ['table_medium'] },
      { name: ['Bibliothèque', 'Bureau'], w: 2.5, depth: 0.4, min: 3, prio: 2, door: true, wall: ['shelf_A_big', 'shelves', 'armchair', 'candle_triple', 'cabinet_medium'], center: ['table_small'], top: ['book_set', 'book_single'], rug: ['rug_rectangle_A', 'rug_oval_A', 'rug_rectangle_stripes_A'] },
      { name: 'Office', w: 1, depth: 1, min: 1, prio: 3, door: true, wall: ['shelves', 'box_large', 'sack'], density: 0.8 },
      { name: 'Communs', w: 2, depth: 1, min: 2, prio: 4, door: true, wall: ['bed_decorated', 'stool', 'trunk_large_A'] },
      { name: 'Chapelle', w: 2.5, depth: 0.5, min: 3, prio: 5, chance: 0.5, door: true, wall: ['candle_triple', 'stool'], altar: 'shrine_candles', density: 0.3 },
    ] },
    upper: { plan: 'cloison', rooms: [
      { name: 'Galerie', w: 2.2, depth: 0.5, min: 3, prio: 0, hub: true, wall: ['candle_triple', 'chair'], density: 0.25 },
      { name: 'Chambre du maître', w: 3, depth: 0.2, min: 4, prio: 1, door: true, wall: ['bed_double_A', 'trunk_large_A', 'armchair', 'cabinet_medium'], rug: ['rug_rectangle_A', 'rug_oval_A', 'rug_rectangle_stripes_A'] },
      { name: 'Chambre', w: 3, depth: 0.8, min: 3, prio: 2, door: true, wall: ['bed_decorated', 'trunk_large_A', 'stool'] },
      { name: 'Bains', w: 1.2, depth: 1, min: 1, prio: 3, door: true, wall: ['barrel_large', 'stool'], density: 0.5 },
      { name: 'Chambre', w: 2.8, depth: 0.4, min: 3, prio: 4, door: true, wall: ['bed_decorated', 'trunk_large_A', 'chair'] },
      { name: ['Cabinet', 'Bibliothèque'], w: 2.4, depth: 0.5, min: 2, prio: 5, door: true, wall: ['shelves', 'chair', 'trunk_large_A'] },
      { name: 'Chambre des enfants', w: 2, depth: 0.7, min: 2, prio: 6, door: true, wall: ['bed_decorated', 'bed_decorated', 'box_large'] },
    ] },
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
  if (spec.plan === 'cloison') return planLevel(spec, W, D, o, R);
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

// Réglages par modèle : s = échelle, off = recul vers le mur (en cases). Les lits sont posés sans recul.
const LAY = { bed_single_a: { s: 0.62, off: 0.02 }, bed_single_b: { s: 0.62, off: 0.02 }, bed_double_a: { s: 0.62, off: 0.02 }, bed_decorated: { off: 0.1 }, armchair: { s: 0.7 }, cabinet_medium: { s: 0.8 }, cabinet_small: { s: 0.9 },
  shelf_a_big: { s: 0.9 }, chair_a_wood: { s: 0.85 }, chair_b_wood: { s: 0.85 }, chair_stool_wood: { s: 0.9 }, crate_cheese: { s: 0.42 }, crate_ham: { s: 0.42 }, crate_carrots: { s: 0.42 }, crate_potatoes: { s: 0.42 }, crate_onions: { s: 0.42 },
  pot_large: { s: 0.5 }, jar_a_large: { s: 1.1 }, jar_b_medium: { s: 1.1 }, jar_c_small: { s: 1 }, table_small: { s: 0.9 }, table_round_a: { s: 0.6 }, table_round_b: { s: 0.6 }, table_medium_long: { s: 0.62 }, table_low: { s: 0.7 } };
const TOP = { table_medium: 1, table_round_a: 0.6, table_round_b: 0.6, table_medium_long: 0.62, table_small: 0.9, table_long_decorated_a: 1 }; // hauteur du plateau
// Plan par programme de pièces. La méthode suit celle du générateur de logis `mde_dwelling` de silveray
// (Town Medieval Generator, licence MIT, https://github.com/silveray/Town-Medieval-Generator) : l'emprise est
// une grille de cases (rectangle, ou en L), le programme de l'étage est réparti par découpe récursive selon les
// parts de surface et la préférence rue/fond, puis un arbre de portes part de la pièce d'entrée, les pièces de
// passage d'abord, les pièces privées en bout. Réécrit pour ce moteur ; aucun code n'en est repris.
function planLevel(spec, W, D, o, R) {
  const inside = (c, r) => c >= 1 && c <= W && r >= 1 && r <= D && !(o.mask && o.mask(c, r));
  const g = Array.from({ length: D + 2 }, (_, r) => Array.from({ length: W + 2 }, (_, c) => (inside(c, r) ? '.' : '#')));
  const mx = Math.ceil(W / 2), walls = [], doors = [], furn = [], npcs = [], avoid = new Set(), K = (c, r) => c + ',' + r;
  const block = (c, r) => avoid.add(K(c, r)), free = (c, r) => g[r]?.[c] === '.' && !avoid.has(K(c, r));
  const put = (ch, c, r) => { g[r][c] = ch; block(c, r); for (const [i, j] of N4) block(c + i, r + j); };
  const all = []; for (let r = 1; r <= D; r++) for (let c = 1; c <= W; c++) if (inside(c, r)) all.push([c, r]);
  // 1. Programme : pièces tirées, répétées, puis réduites à ce que la surface permet
  let prog = [];
  for (const s of spec.rooms) {
    if (s.single && o.storeys) continue;
    if (s.chance != null && R() > s.chance) continue;
    const n = s.each ? Math.max(1, Math.min(s.max || 8, Math.floor(all.length / s.each))) : 1;
    for (let k = 0; k < n; k++) prog.push({ ...s, name: Array.isArray(s.name) ? s.name[Math.floor(R() * s.name.length)] : s.name, depth: s.alt ? (k % 2 ? 0.9 : 0.1) : s.each ? k / Math.max(1, n - 1) : s.depth ?? 0.5, prio: (s.prio || 0) + k * 0.1, min: s.min || 2 });
  }
  prog.sort((a, b) => a.prio - b.prio);
  while (prog.length > 1 && (prog.reduce((t, x) => t + x.min, 0) > all.length || prog.length > Math.max(1, Math.floor(all.length / 3)))) prog.pop();
  // 2. Découpe récursive
  const connected = (cells) => { if (!cells.length) return false; const set = new Set(cells.map(([c, r]) => K(c, r))), seen = new Set([K(...cells[0])]), q = [cells[0]]; while (q.length) { const [c, r] = q.pop(); for (const [i, j] of N4) { const k = K(c + i, r + j); if (set.has(k) && !seen.has(k)) { seen.add(k); q.push([c + i, r + j]); } } } return seen.size === cells.length; };
  const parts = [];
  const bsp = (cells, rooms) => {
    if (rooms.length === 1) { parts.push({ cells, spec: rooms[0] }); return; }
    const cs = cells.map((x) => x[0]), rs = cells.map((x) => x[1]), c0 = Math.min(...cs), c1 = Math.max(...cs), r0 = Math.min(...rs), r1 = Math.max(...rs);
    const spread = Math.max(...rooms.map((x) => x.depth)) - Math.min(...rooms.map((x) => x.depth));
    const axes = (spread > 0.3 && r1 > r0) || r1 - r0 > c1 - c0 ? ['r', 'c'] : ['c', 'r'];
    let best = null;
    for (const [ai, ax] of axes.entries()) {
      const order = ax === 'r' ? [...rooms].sort((a, b) => a.depth - b.depth) : [...rooms].sort((a, b) => a.prio - b.prio).map((x, i, arr) => arr[i % 2 ? arr.length - 1 - (i >> 1) : i >> 1]), flip = ax === 'c' && R() < 0.5;
      const total = order.reduce((t, x) => t + x.w, 0);
      for (let s = 1; s < order.length; s++) {
        const A = order.slice(0, s), B = order.slice(s), share = A.reduce((t, x) => t + x.w, 0) / total, minA = A.reduce((t, x) => t + x.min, 0), minB = B.reduce((t, x) => t + x.min, 0);
        for (let k = (ax === 'r' ? r0 : c0); k < (ax === 'r' ? r1 : c1); k++) {
          // sur l'axe des rangs, le groupe A (côté rue) prend les rangs du bas du plan : r > k
          const inA = ax === 'r' ? ([, r]) => r > k : flip ? ([c]) => c > k : ([c]) => c <= k;
          const ca = cells.filter(inA), cb = cells.filter((x) => !inA(x));
          if (ca.length < minA || cb.length < minB || !connected(ca) || !connected(cb)) continue;
          const score = Math.abs(ca.length / cells.length - share) + ai * 0.15 + Math.abs(s - order.length / 2) * 0.02;
          if (!best || score < best.score) best = { score, ca, cb, A, B };
        }
      }
    }
    if (!best) { parts.push({ cells, spec: [...rooms].sort((a, b) => (b.entry ? 1 : 0) - (a.entry ? 1 : 0) || a.prio - b.prio)[0] }); return; }
    bsp(best.ca, best.A); bsp(best.cb, best.B);
  };
  bsp(all, prog);
  const id = new Map(); parts.forEach((p, i) => p.cells.forEach(([c, r]) => id.set(K(c, r), i)));
  const at = (c, r) => id.get(K(c, r));
  // 3. Pièce d'entrée : celle où s'ouvre la porte de la rue ; aux autres niveaux, la pièce de passage
  let root = 0;
  if (o.exit) { root = at(mx, D) ?? 0; const e = parts.findIndex((p) => p.spec.entry); if (e >= 0 && e !== root) [parts[e].spec, parts[root].spec] = [parts[root].spec, parts[e].spec]; }
  else { const h = parts.findIndex((p) => p.spec.hub); if (h >= 0) root = h; }
  // 4. Cloisons sur chaque arête entre deux pièces, puis arbre de portes depuis l'entrée
  const pair = new Map(), edge = (a, b, seg, cells) => { const k = a < b ? a + ':' + b : b + ':' + a; if (!pair.has(k)) pair.set(k, []); pair.get(k).push({ seg, cells }); };
  for (const [c, r] of all) {
    const a = at(c, r), e = at(c + 1, r), s = at(c, r + 1);
    if (e != null && e !== a) edge(a, e, [c + 1, r, c + 1, r + 1], [[c, r], [c + 1, r]]);
    if (s != null && s !== a) edge(a, s, [c, r + 1, c + 1, r + 1], [[c, r], [c, r + 1]]);
  }
  const seen = new Set([root]), queue = [root], open = new Set();
  while (queue.length) {
    const a = queue.shift();
    for (const [k, list] of pair) {
      const [x, y] = k.split(':').map(Number), b = x === a ? y : y === a ? x : null;
      if (b == null || seen.has(b)) continue;
      const d = list[Math.floor(list.length / 2)]; open.add(d);
      d.cells.forEach(([c, r]) => block(c, r));
      if (parts[a].spec.door || parts[b].spec.door) doors.push(d.seg);
      seen.add(b); if (parts[b].spec.hub) queue.unshift(b); else queue.push(b);
    }
  }
  for (const list of pair.values()) for (const d of list) if (!open.has(d)) walls.push(d.seg);
  // 5. Circulations : sortie, escaliers dans un coin de la pièce d'entrée
  if (o.exit && inside(mx, D)) put('<', mx, D);
  const corner = (c, r) => N4.filter(([i, j]) => at(c + i, r + j) !== root).length;
  const spots = parts[root].cells.filter(([c, r]) => free(c, r)).sort((a, b) => corner(...b) - corner(...a) || a[0] - b[0]);
  const stair = (ch, pick) => { const list = parts[root].cells.filter(([c, r]) => free(c, r)).sort((a, b) => corner(...b) - corner(...a) || pick * (a[0] - b[0])); const s = list[0] || all.find(([c, r]) => free(c, r)) || all.find(([c, r]) => g[r][c] === '.'); if (s) put(ch, ...s); };
  if (o.up) stair('+', 1);
  if (o.down) stair('-', -1);
  // 6. Occupant et comptoir, autel, coffre, créatures
  const E = parts[root];
  if (o.keeper) {
    const kc = E.cells.filter(([c, r]) => free(c, r)).sort((a, b) => a[1] - b[1] || Math.abs(a[0] - mx) - Math.abs(b[0] - mx))[0] || [mx, D - 1];
    npcs.push({ ...o.keeper, x: kc[0] + 0.5, z: kc[1] + 0.45, yaw: 0 }); block(...kc);
    if (E.spec.counter && at(kc[0], kc[1] + 1) === root && free(kc[0], kc[1] + 1)) { furn.push({ model: E.spec.counter, x: kc[0] + 0.5, z: kc[1] + 1.3, ry: 0, solid: 0.32 }); block(kc[0], kc[1] + 1); }
  }
  for (const p of parts) if (p.spec.altar) { const a = p.cells.filter(([c, r]) => free(c, r)).sort((x, y) => x[1] - y[1])[0]; if (a) { furn.push({ model: p.spec.altar, x: a[0] + 0.5, z: a[1] + 0.3, ry: 0, solid: 0.3 }); block(...a); } }
  if (o.chest) { const cc = [...all].sort((a, b) => a[1] - b[1] || Math.abs(a[0] - mx) - Math.abs(b[0] - mx)).find(([c, r]) => free(c, r)); if (cc) put('C', ...cc); }
  (o.spawns || []).forEach((ch) => { const s = [...all].sort((a, b) => a[1] - b[1]).find(([c, r]) => free(c, r) && !N4.some(([i, j]) => '<+-'.includes(g[r + j]?.[c + i]))); if (s) { g[s[1]][s[0]] = ch; block(...s); } });
  // 7. Mobilier : contre les murs de chaque pièce, face à la pièce ; au centre dans les grandes
  parts.forEach((p, i) => {
    const list = p.spec.wall || []; let wi = Math.floor(R() * (list.length || 1));
    for (const [c, r] of p.cells) {
      if (!free(c, r)) continue;
      const n = N4.find(([a, b]) => at(c + a, r + b) !== i);
      if (n) { if (!list.length || R() > (p.spec.density ?? 0.55)) continue; const m = list[wi++ % list.length], L = LAY[m.toLowerCase()] || {}, off = L.off ?? 0.24; furn.push({ model: m, x: c + 0.5 + n[0] * off, z: r + 0.5 + n[1] * off, ry: Math.atan2(-n[0], -n[1]), solid: 0.2, s: L.s }); }
      else if (p.spec.center && (c + r) % 2 === 0) {
        const m = p.spec.center[Math.floor(R() * p.spec.center.length)], L = LAY[m.toLowerCase()] || {}, h = TOP[m.toLowerCase()];
        furn.push({ model: m, x: c + 0.5, z: r + 0.5, ry: R() < 0.5 ? 0 : Math.PI / 2, solid: 0.3, s: L.s });
        if (h && p.spec.top) for (let k = 0, nb = 1 + Math.floor(R() * 2); k < nb; k++) furn.push({ model: p.spec.top[Math.floor(R() * p.spec.top.length)], x: c + 0.5 + (k ? 0.14 : -0.1) + (R() - 0.5) * 0.06, z: r + 0.5 + (R() - 0.5) * 0.16, y: h, ry: R() * 6.28, s: 0.42 }); // vaisselle et vivres sur la table
      }
    }
    if (p.spec.rug && p.cells.length >= 4 && R() < 0.8) { const cx = p.cells.reduce((t, x) => t + x[0], 0) / p.cells.length, cz = p.cells.reduce((t, x) => t + x[1], 0) / p.cells.length, q = [...p.cells].sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz))[0]; furn.push({ model: p.spec.rug[Math.floor(R() * p.spec.rug.length)], x: q[0] + 0.5, z: q[1] + 0.5, y: 0.02, ry: R() < 0.5 ? 0 : Math.PI / 2, s: 0.9 }); }
  });
  return { g, walls, doors, furn, npcs, rooms: parts.map((p) => { const cs = p.cells.map((x) => x[0]), rs = p.cells.map((x) => x[1]); return { name: p.spec.name, box: [Math.min(...cs), Math.min(...rs), Math.max(...cs) + 1, Math.max(...rs) + 1] }; }) };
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
      const recipe = (b.row && (b.use || 'house') === 'house' && DB.interiors.townhouse) || DB.interiors[b.use] || DB.interiors[b.kind === 'temple' ? 'temple' : 'house'];
      const floors = recipe.upper ? (b.floors ?? (b.kind === 'house' ? 1 : 0)) : 0, upperOf = (f) => (Array.isArray(recipe.upper) ? recipe.upper[Math.min(f, recipe.upper.length) - 1] : recipe.upper);
      const cellar = b.cellar && recipe.cellar ? (b.cellar === true ? {} : b.cellar) : null;
      const name = b.sign || (b.kind === 'temple' ? 'Chapelle de Sigmar' : b.kind === 'palace' ? 'Palais' : b.kind === 'keep' ? 'Donjon' : 'Maison'), lid = (n) => `${zid}~${b.id || 'b' + i}~${n}`; // `id` sur le bâtiment : identifiant stable
      const R = rng(i * 97 + zid.length * 13 + 7);
      // Plan en L pour les grandes maisons (auberges, manoirs, une maison sur trois) : un angle du fond est retranché
      let mask = null;
      if ((b.kind === 'house' || b.use === 'manor') && W >= 5 && D >= 5 && (b.shape === 'l' || b.use === 'tavern' || b.use === 'manor' || R() < 0.35)) { const cw = Math.round(W * 0.4), cd = Math.round(D * 0.45), left = R() < 0.5; mask = (c, r) => r <= cd && (left ? c <= cw : c > W - cw); }
      const common = { kind: 'dungeon', generated: true, place: z.place, cell: CELL, wallH: 3, sub: z.name };
      let keeper = null; // l'occupant quitte la rue pour son comptoir
      if (b.keeper) { const k = (z.npcs || []).findIndex((n) => n.id === b.keeper); if (k >= 0) keeper = z.npcs.splice(k, 1)[0]; }

      const links = {};
      if (floors) links['+'] = { to: lid(1), link: '-', label: "Monter à l'étage" };
      if (cellar) links['-'] = { to: lid('cave'), link: '+', label: cellar.label || 'Descendre à la cave' };
      DB.zones[lid(0)] = {
        ...common, name, skin: 'house', ambient: 0.95, links, letters: {},
        ...orient(genLevel(recipe.ground, W, D, { exit: true, up: floors ? 'frontL' : null, down: cellar ? 'backR' : null, keeper, mask, storeys: floors }, R), W, D, side),
        exitTo: zid, exitPos: free ? { x: b.x + fx * (b.d / 2 + 1.8), z: b.z + fz * (b.d / 2 + 1.8), yaw: Math.atan2(-fx, -fz) } : { x: b.x + sx * (b.w / 2 + 1.8), z: b.z + sz * (b.d / 2 + 1.8), yaw: Math.atan2(-sx, -sz) }, exitSide: [sx, sz], exitLabel: 'Sortir', startYaw: Math.atan2(sx, sz),
      };
      for (let f = 1; f <= floors; f++) {
        const lk = { '-': { to: lid(f - 1), link: '+', label: f === 1 ? 'Descendre au rez-de-chaussée' : "Descendre d'un étage" } };
        if (f < floors) lk['+'] = { to: lid(f + 1), link: '-', label: "Monter à l'étage" };
        DB.zones[lid(f)] = { ...common, name: `${name}, ${f === 1 ? 'étage' : f + 'e étage'}`, skin: 'house', ambient: 0.85, links: lk, letters: {},
          ...orient(genLevel(upperOf(f), W, D, { down: 'frontL', up: f < floors ? 'frontR' : null, mask, storeys: floors }, R), W, D, side) };
      }
      if (cellar) {
        const letters = {};
        (cellar.spawns || []).slice(0, 3).forEach((t, k) => { letters['mno'[k]] = t; });
        DB.zones[lid('cave')] = { ...common, name: cellar.name || `${name}, cave`, ambient: 0.3, links: { '+': { to: lid(0), link: '-', label: 'Remonter au rez-de-chaussée' } }, letters, chests: cellar.chest ? [cellar.chest] : [],
          ...orient(genLevel(recipe.cellar, W, D, { up: 'backR', chest: !!cellar.chest, spawns: Object.keys(letters), mask }, R), W, D, side) };
      }
      b.interiorId = lid(0);
    });
  }
}

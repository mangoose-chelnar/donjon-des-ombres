// Importe une sélection de modèles KayKit (CC0, https://github.com/KayKit-Game-Assets) dans assets/models/.
// Usage : node tools/import-kaykit.mjs <dossier contenant les dépôts KayKit clonés> <assets/models>
// Dépendances : npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions
// Les personnages embarquent ~90 animations : on ne garde que celles que le jeu utilise.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, resample, quantize } from '@gltf-transform/functions';
import { readdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';

const [src, out] = process.argv.slice(2);
const KEEP = ['Idle', 'Walking_A', 'Running_A', '1H_Melee_Attack_Chop', '2H_Melee_Attack_Chop', '2H_Ranged_Shoot', 'Spellcast_Shoot', 'Hit_A', 'Death_A', 'Interact'];
const CHARS = ['Knight', 'Barbarian', 'Mage', 'Rogue_Hooded', 'Skeleton_Warrior', 'Skeleton_Minion', 'Skeleton_Mage', 'Skeleton_Rogue'];
const PROPS = ['Skeleton_Blade', 'Skeleton_Axe', 'Skeleton_Shield_Large_A', 'Skeleton_Staff', 'Skeleton_Crossbow',
  'chest', 'chest_gold', 'torch_lit', 'barrel_large', 'pillar', 'rubble_large', 'rubble_half', 'crates_stacked', 'column', 'table_medium_broken', 'trunk_large_A', 'sword_shield', 'stairs',
  'grave_A', 'grave_B', 'gravestone', 'gravemarker_A', 'tree_dead_large', 'tree_dead_medium', 'crypt', 'fence', 'fence_broken', 'post_lantern', 'post_skull', 'skull', 'ribcage', 'coffin', 'shrine_candles', 'arch',
  'bed_decorated', 'table_medium', 'table_long_decorated_A', 'chair', 'stool', 'shelf_small', 'shelves', 'keg', 'box_large', 'candle_triple',
  'tree_single_A', 'tree_single_B', 'rock_single_A', 'rock_single_C', 'tent', 'weaponrack', 'wheelbarrow', 'sack', 'crate_A_big', 'barrel',
  // KayKit Furniture Bits et Restaurant Bits (CC0) : mobilier de logis, vaisselle, vivres
  'armchair', 'bed_double_A', 'bed_single_A', 'bed_single_B', 'book_set', 'book_single', 'cabinet_medium', 'cabinet_small', 'chair_A_wood', 'chair_B_wood', 'chair_stool_wood',
  'rug_oval_A', 'rug_rectangle_A', 'rug_rectangle_stripes_A', 'shelf_A_big', 'table_low', 'table_medium_long', 'table_small', 'pictureframe_large_A', 'pictureframe_medium',
  'bowl', 'plate', 'crate_cheese', 'crate_ham', 'crate_carrots', 'crate_potatoes', 'crate_onions', 'cuttingboard', 'food_stew', 'jar_A_large', 'jar_B_medium', 'jar_C_small', 'pot_A_stew', 'pot_large', 'pan_A', 'stew_pot',
  'table_round_A', 'table_round_B', 'food_ingredient_cheese', 'food_ingredient_ham'];

const files = {};
(function walk(d) {
  for (const f of readdirSync(d)) {
    if (f === '.git') continue;
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(glb|gltf)$/.test(f)) { const n = basename(f).replace(/(\.gltf)?\.(glb|gltf)$/, ''); if (!files[n] || /\/gltf\//.test(p)) files[n] = p; }
  }
})(src);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const name of [...CHARS, ...PROPS]) {
  if (!files[name]) { console.log('absent :', name); continue; }
  const doc = await io.read(files[name]);
  if (CHARS.includes(name)) for (const a of doc.getRoot().listAnimations()) if (!KEEP.includes(a.getName())) { a.listChannels().forEach((c) => c.dispose()); a.listSamplers().forEach((x) => x.dispose()); a.dispose(); }
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; // encombrement, pour régler l'échelle et la pose sur les tables
  for (const m of doc.getRoot().listMeshes()) for (const pr of m.listPrimitives()) { const pa = pr.getAttribute('POSITION'), mn = pa.getMin([]), mxx = pa.getMax([]); lo = lo.map((v, i) => Math.min(v, mn[i])); hi = hi.map((v, i) => Math.max(v, mxx[i])); }
  await doc.transform(resample({ tolerance: 0.001 }), prune(), dedup(), quantize());
  const dst = join(out, name.toLowerCase() + '.glb');
  await io.write(dst, doc);
  console.log(name, Math.round(statSync(dst).size / 1024) + ' Ko', 'taille', hi.map((v, i) => (v - lo[i]).toFixed(2)).join(' × '));
}

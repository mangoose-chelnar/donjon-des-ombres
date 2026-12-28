// Importe des modèles du « Fantasy Props MegaKit » de Quaternius (CC0) dans assets/models/, sous le préfixe q_.
// Usage : node tools/import-quaternius.mjs <dossier des .gltf, .bin et textures T_Trim_*> <assets/models>
// Dépendances : npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer ; ImageMagick (convert)
// Les textures 2048 px (couleur, relief, ORM) sont ramenées à une seule image de couleur en 512 px JPEG par
// modèle ; le jeu regroupe ensuite les textures identiques au chargement (voir models.js).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, quantize, weld, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const [src, out] = process.argv.slice(2);
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), sizes = {}, small = new Map();
const jpg = (name) => { if (!small.has(name)) { execFileSync('convert', [join(src, name), '-resize', '512x512', '-quality', '82', join(src, name + '.512.jpg')]); small.set(name, readFileSync(join(src, name + '.512.jpg'))); } return small.get(name); };
let total = 0;
// Laissés de côté : doublons et menus objets que le jeu n'emploie pas
const SKIP = /^(Book_5|Book_7|Book_Simplified_Single|BookGroup_Small_[23]|BookGroup_Medium_[23]|Coin|Coin_Pile_2|Key_|Table_(Fork|Knife|Spoon)|Potion_[14]|Rope_[13]|Scroll_2|SmallBottle|Candle_1|Carrot|Pot_1_Lid|Banner_._Cloth|Vase_Rubble|Workbench_Drawers|Barrel$|Bucket_Wooden|Crate_Wooden|Stool|Mug|Bottle_1|Pouch|Bag|Cauldron|Chair_1)/;
for (const f of readdirSync(src).filter((x) => x.endsWith('.gltf') && !SKIP.test(x)).sort()) {
  const doc = await io.read(join(src, f)), name = 'q_' + f.replace(/\.gltf$/, '').toLowerCase(), root = doc.getRoot();
  for (const m of root.listMaterials()) { m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setMetallicFactor(0).setRoughnessFactor(0.85); }
  for (const t of root.listTextures()) { if (!t.listParents().some((p) => p.propertyType === 'Material')) continue; const uri = t.getURI(); if (/\.png$/.test(uri)) { t.setImage(jpg(uri)).setMimeType('image/jpeg').setURI(uri.replace('.png', '.jpg')).setName(uri.replace(/\.png$/, '')); } }
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], tris = 0;
  for (const m of root.listMeshes()) for (const pr of m.listPrimitives()) { const pa = pr.getAttribute('POSITION'), mn = pa.getMin([]), mx = pa.getMax([]); lo = lo.map((v, i) => Math.min(v, mn[i])); hi = hi.map((v, i) => Math.max(v, mx[i])); tris += (pr.getIndices() ? pr.getIndices().getCount() : pa.getCount()) / 3; }
  sizes[name] = [+(hi[0] - lo[0]).toFixed(2), +(hi[2] - lo[2]).toFixed(2), +(hi[1] - lo[1]).toFixed(2), Math.round(tris)];
  if (tris > 2500) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 2500 / tris, error: 0.01 }));
  await doc.transform(prune(), dedup(), quantize());
  const dst = join(out, name + '.glb'); await io.write(dst, doc); total += statSync(dst).size;
}
console.log(Object.keys(sizes).length + ' modèles, ' + Math.round(total / 1024) + ' Ko');
console.log(JSON.stringify(sizes));

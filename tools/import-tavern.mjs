// Importe le mobilier du « Medieval Tavern Kit » (The Fool's Foundry, CC0) dans assets/models/, sous le préfixe t_.
// Usage : node tools/import-tavern.mjs <dossier FF_Tavern_Kit_1.0> <assets/models>
// Dépendances : npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
// Les pièces de construction (murs, toits, planchers) ne sont pas reprises : le jeu bâtit les siens.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, quantize, weld, simplify, textureCompress } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const [src, out] = process.argv.slice(2);
const SKIP = /^(Wall_|Roof_|Floor_|Corner_|Foundation|Beam|Balcony|Railing|Shutters|Steps_Outside|Stairs|Chimney|Door$|Lamp_Wall|Torch_Wall|Sign_Hanging|Chair_Broken|Barrel_Broken|Bottle_Potion)/;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), sizes = {};
let total = 0;
for (const f of readdirSync(join(src, 'glTF')).filter((x) => x.endsWith('.gltf')).sort()) {
  const base = f.replace(/^FF_Tavern_/, '').replace(/\.gltf$/, '');
  if (SKIP.test(base)) continue;
  const doc = await io.read(join(src, 'glTF', f)), name = 't_' + base.toLowerCase();
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], tris = 0;
  for (const m of doc.getRoot().listMeshes()) for (const pr of m.listPrimitives()) { const pa = pr.getAttribute('POSITION'), mn = pa.getMin([]), mx = pa.getMax([]); lo = lo.map((v, i) => Math.min(v, mn[i])); hi = hi.map((v, i) => Math.max(v, mx[i])); tris += (pr.getIndices() ? pr.getIndices().getCount() : pa.getCount()) / 3; }
  sizes[name] = [+(hi[0] - lo[0]).toFixed(2), +(hi[2] - lo[2]).toFixed(2), +(hi[1] - lo[1]).toFixed(2)]; // largeur, profondeur, hauteur
  if (tris > 2500) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 2500 / tris, error: 0.01 }));
  await doc.transform(prune(), dedup(), quantize());
  const dst = join(out, name + '.glb'); await io.write(dst, doc); total += statSync(dst).size;
}
console.log(Object.keys(sizes).length + ' modèles, ' + Math.round(total / 1024) + ' Ko');
console.log(JSON.stringify(sizes));

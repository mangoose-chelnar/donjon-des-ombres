// Aucune maison ne chevauche une autre : deux murs dans le même volume se voient au travers l'un de l'autre et scintillent.
import assert from 'node:assert/strict';
import { DB, registerExtension } from '../src/registry.js';
import { initProvince, layoutOf } from '../src/province.js';
import { initRivers } from '../src/rivers.js';
import base from '../content/base.js';
import places from '../content/stirland-localites.js';
import rivers from '../content/stirland-rivieres.js';
registerExtension(base); initRivers(rivers); initProvince(places);
const coins = (b) => { const side = b.door || 's', along = side === 's' || side === 'n', free = b.rot != null, F = free || along ? b.w : b.d, D = free || along ? b.d : b.w, t = free ? b.rot : { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side], c = Math.cos(t), s = Math.sin(t); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [b.x + c * u * F / 2 + s * v * D / 2, b.z - s * u * F / 2 + c * v * D / 2]); };
// se chevauchent de plus de `marge` mètres sur tous les axes (les mitoyens se touchent : ce n'est pas un chevauchement)
const chevauche = (A, B, marge) => { for (const poly of [A, B]) for (let i = 0; i < 4; i++) { const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % 4], nx = z2 - z1, nz = x1 - x2, L = Math.hypot(nx, nz), pa = A.map(([x, z]) => (x * nx + z * nz) / L), pb = B.map(([x, z]) => (x * nx + z * nz) / L); if (Math.min(Math.max(...pa) - Math.min(...pb), Math.max(...pb) - Math.min(...pa)) < marge) return false; } return true; };
let lieux = 0, batiments = 0; const defauts = [];
for (const s of DB.province.list) { if (s.type) continue; const bs = (layoutOf(s).buildings || []).filter((b) => ['house', 'temple', 'palace', 'keep'].includes(b.kind)); lieux++; batiments += bs.length;
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { if (Math.hypot(bs[i].x - bs[j].x, bs[i].z - bs[j].z) > 70) continue; if (chevauche(coins(bs[i]), coins(bs[j]), 0.6)) defauts.push(`${s.id} : ${bs[i].sign || bs[i].use || bs[i].kind} ${Math.round(bs[i].w)}x${Math.round(bs[i].d)} / ${bs[j].sign || bs[j].use || bs[j].kind} ${Math.round(bs[j].w)}x${Math.round(bs[j].d)}`); } }
assert.ok(lieux > 350 && batiments > 14000);
assert.deepEqual(defauts.slice(0, 8), [], defauts.length + ' chevauchements');
console.log(`ok  E01 ${lieux} localités, ${batiments} bâtiments : aucune emprise n’en chevauche une autre`);

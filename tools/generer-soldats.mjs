// Fabrique les soldats de l'Empire : huit types, un squelette commun de onze os, neuf animations, couleurs par sommet
// à la livrée du Stirland (vert et jaune). Modèles originaux, faits de volumes simples à facettes ; aucune dépendance.
//   node tools/generer-soldats.mjs        écrit assets/models/sd_<type>.glb et src/soldats.js
// Repère : mètres, Y vers le haut, +Z vers l'avant (la main droite est du côté des X négatifs), pivot au sol.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const C = { peau: [0.86, 0.68, 0.55], acier: [0.62, 0.65, 0.7], fer: [0.34, 0.36, 0.4], cuir: [0.36, 0.25, 0.16], vert: [0.2, 0.5, 0.24], jaune: [0.92, 0.76, 0.2], bois: [0.45, 0.32, 0.2], drap: [0.5, 0.44, 0.36], noir: [0.12, 0.11, 0.1], rouge: [0.6, 0.14, 0.12], blanc: [0.88, 0.86, 0.8], bure: [0.42, 0.36, 0.28] };
// Os : nom, parent, position de repos (monde)
const BONES = [['bassin', -1, [0, 0.95, 0]], ['torse', 0, [0, 1.05, 0]], ['tete', 1, [0, 1.5, 0]], ['brasG', 1, [0.27, 1.42, 0]], ['avantG', 3, [0.27, 1.12, 0]], ['brasD', 1, [-0.27, 1.42, 0]], ['avantD', 5, [-0.27, 1.12, 0]],
  ['cuisseG', 0, [0.1, 0.92, 0]], ['jambeG', 7, [0.1, 0.5, 0]], ['cuisseD', 0, [-0.1, 0.92, 0]], ['jambeD', 9, [-0.1, 0.5, 0]]];
const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

// --- géométrie : des boîtes (éventuellement effilées), liées chacune à un os ---
function builder() { const pos = [], nor = [], col = [], jnt = [];
  // boîte centrée en (cx, cy, cz), demi-tailles (hx, hy, hz) ; top : rétrécissement du haut (1 = droit) ; rot : rotation autour de Z puis X (radians)
  const box = (bone, c, cx, cy, cz, hx, hy, hz, top = 1, rz = 0, rx = 0) => { const v = (sx, sy, sz) => { let x = sx * hx * (sy > 0 ? top : 1), y = sy * hy, z = sz * hz * (sy > 0 ? top : 1);
      if (rz) { const a = Math.cos(rz), b = Math.sin(rz); [x, y] = [x * a - y * b, x * b + y * a]; } if (rx) { const a = Math.cos(rx), b = Math.sin(rx); [y, z] = [y * a - z * b, y * b + z * a]; } return [cx + x, cy + y, cz + z]; };
    const F = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
    for (const f of F) { const p = f.map((q) => v(...q)), u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], w = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
      const sh = 0.9 + 0.1 * n[1], lin = (v) => Math.pow(v * sh, 2.2); for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); nor.push(...n); col.push(lin(c[0]), lin(c[1]), lin(c[2])); /* glTF attend des couleurs linéaires */ jnt.push(B[bone]); } } };
  return { box, pos, nor, col, jnt }; }

function corps(g, o) { const t1 = o.tunique || C.vert, t2 = o.tunique2 || C.jaune, jb = o.jambes || C.drap;
  g.box('bassin', C.cuir, 0, 0.95, 0, 0.19, 0.09, 0.12);
  g.box('torse', t1, 0.105, 1.24, 0, 0.105, 0.24, 0.125, 1.08); g.box('torse', t2, -0.105, 1.24, 0, 0.105, 0.24, 0.125, 1.08); // tunique mi-partie
  g.box('torse', C.cuir, 0, 1.02, 0, 0.215, 0.035, 0.135); // ceinture
  g.box('tete', C.peau, 0, 1.52, 0, 0.045, 0.04, 0.045); g.box('tete', C.peau, 0, 1.66, 0.005, 0.095, 0.11, 0.1); g.box('tete', C.peau, 0, 1.64, 0.105, 0.02, 0.03, 0.02); // cou, tête, nez
  for (const [s, br, av] of [[1, 'brasG', 'avantG'], [-1, 'brasD', 'avantD']]) { g.box(br, s > 0 ? t1 : t2, s * 0.27, 1.27, 0, 0.06, 0.16, 0.065); g.box(av, o.manches || C.drap, s * 0.27, 0.99, 0, 0.052, 0.13, 0.055); g.box(av, C.peau, s * 0.27, 0.83, 0, 0.045, 0.05, 0.05); }
  for (const [s, cu, ja] of [[1, 'cuisseG', 'jambeG'], [-1, 'cuisseD', 'jambeD']]) { g.box(cu, s > 0 ? jb : (o.jambes2 || jb), s * 0.1, 0.71, 0, 0.082, 0.215, 0.09); g.box(ja, s > 0 ? jb : (o.jambes2 || jb), s * 0.1, 0.33, 0, 0.068, 0.17, 0.075); g.box(ja, C.cuir, s * 0.1, 0.09, 0.03, 0.075, 0.09, 0.12); } }
const PIECES = {
  plastron: (g) => { g.box('torse', C.acier, 0, 1.27, 0.01, 0.225, 0.2, 0.14, 1.05); g.box('torse', C.fer, 0, 1.08, 0.01, 0.23, 0.03, 0.145); },
  cuirasse: (g) => { PIECES.plastron(g); for (const s of [1, -1]) { g.box(s > 0 ? 'brasG' : 'brasD', C.acier, s * 0.285, 1.41, 0, 0.085, 0.06, 0.09); g.box(s > 0 ? 'cuisseG' : 'cuisseD', C.acier, s * 0.1, 0.83, 0.02, 0.095, 0.09, 0.1); } },
  armure: (g) => { PIECES.cuirasse(g); for (const s of [1, -1]) { g.box(s > 0 ? 'avantG' : 'avantD', C.acier, s * 0.27, 0.99, 0, 0.06, 0.12, 0.062); g.box(s > 0 ? 'jambeG' : 'jambeD', C.acier, s * 0.1, 0.36, 0.01, 0.075, 0.14, 0.08); } },
  gilet: (g) => { g.box('torse', C.cuir, 0, 1.27, 0.005, 0.22, 0.19, 0.135, 1.04); },
  cape: (g, c = C.vert) => { g.box('torse', c, 0, 1.12, -0.15, 0.23, 0.36, 0.02, 0.8, 0, 0.08); },
  echarpe: (g) => { g.box('torse', C.jaune, 0, 1.27, 0.14, 0.05, 0.25, 0.012, 1, 0.75); },
  morion: (g) => { g.box('tete', C.acier, 0, 1.79, 0.005, 0.105, 0.06, 0.11, 0.7); g.box('tete', C.acier, 0, 1.74, 0.005, 0.15, 0.012, 0.17); g.box('tete', C.fer, 0, 1.85, 0.005, 0.012, 0.035, 0.1); },
  chapel: (g) => { g.box('tete', C.fer, 0, 1.79, 0.005, 0.1, 0.045, 0.105, 0.75); g.box('tete', C.fer, 0, 1.755, 0.005, 0.17, 0.012, 0.18); },
  salade: (g) => { g.box('tete', C.acier, 0, 1.73, 0, 0.108, 0.11, 0.115, 0.85); g.box('tete', C.noir, 0, 1.69, 0.116, 0.07, 0.012, 0.004); g.box('tete', C.acier, 0, 1.67, -0.13, 0.09, 0.05, 0.03); },
  bonnet: (g, c = C.bure) => { g.box('tete', c, 0, 1.79, -0.005, 0.1, 0.04, 0.105, 0.8); },
  beret: (g) => { g.box('tete', C.vert, 0.01, 1.79, 0, 0.13, 0.03, 0.13, 0.9); g.box('tete', C.jaune, 0.09, 1.86, -0.04, 0.012, 0.07, 0.03, 1, -0.4); },
  plumet: (g) => { g.box('tete', C.rouge, 0, 1.92, -0.03, 0.018, 0.06, 0.05, 0.6); },
  // armes : tenues dans la main droite, au port d'armes (verticales, le long du corps)
  epee: (g) => { g.box('avantD', C.acier, -0.27, 1.22, 0.07, 0.008, 0.36, 0.025, 0.5); g.box('avantD', C.fer, -0.27, 0.86, 0.07, 0.012, 0.012, 0.075); g.box('avantD', C.cuir, -0.27, 0.8, 0.07, 0.014, 0.05, 0.016); },
  hallebarde: (g) => { g.box('avantD', C.bois, -0.27, 1.15, 0.075, 0.016, 1.1, 0.016); g.box('avantD', C.acier, -0.27, 2.14, 0.13, 0.008, 0.12, 0.07, 0.4); g.box('avantD', C.acier, -0.27, 2.36, 0.075, 0.01, 0.12, 0.014, 0.2); g.box('avantD', C.acier, -0.27, 2.12, 0.03, 0.008, 0.03, 0.04); },
  pique: (g) => { g.box('avantD', C.bois, -0.27, 1.3, 0.075, 0.015, 1.25, 0.015); g.box('avantD', C.acier, -0.27, 2.62, 0.075, 0.012, 0.09, 0.02, 0.15); },
  gourdin: (g) => { g.box('avantD', C.bois, -0.27, 1.05, 0.075, 0.022, 0.26, 0.022, 1.7); },
  baton: (g) => { g.box('avantD', C.bois, -0.27, 1.05, 0.075, 0.013, 0.75, 0.013); g.box('avantD', C.jaune, -0.27, 1.82, 0.075, 0.025, 0.03, 0.025); },
  arbalete: (g) => { g.box('avantD', C.bois, -0.27, 0.86, 0.2, 0.02, 0.02, 0.3); g.box('avantD', C.fer, -0.27, 0.87, 0.47, 0.26, 0.012, 0.016); g.box('avantD', C.noir, -0.27, 0.875, 0.3, 0.003, 0.003, 0.17); },
  banniere: (g) => { g.box('avantD', C.bois, -0.27, 1.5, 0.075, 0.016, 1.45, 0.016); g.box('avantD', C.vert, -0.27, 2.62, -0.2, 0.006, 0.3, 0.26); g.box('avantD', C.jaune, -0.27, 2.47, -0.2, 0.008, 0.15, 0.26); g.box('avantD', C.jaune, -0.27, 2.97, 0.075, 0.03, 0.03, 0.03); },
  bouclier: (g) => { g.box('avantG', C.vert, 0.345, 1.0, 0.03, 0.016, 0.24, 0.09, 0.9); g.box('avantG', C.jaune, 0.345, 1.0, -0.09, 0.016, 0.24, 0.09, 0.9); g.box('avantG', C.fer, 0.366, 1.0, -0.03, 0.01, 0.04, 0.04); },
  pavois: (g) => { g.box('avantG', C.bois, 0.345, 0.95, -0.03, 0.018, 0.42, 0.2); g.box('avantG', C.vert, 0.366, 1.1, -0.03, 0.004, 0.2, 0.17); g.box('avantG', C.jaune, 0.366, 0.75, -0.03, 0.004, 0.12, 0.17); },
};
const TYPES = {
  milicien: { nom: 'Milicien', corps: { tunique: C.bure, tunique2: C.bure, manches: C.drap }, pieces: ['gilet', 'bonnet', 'pique'] },
  garde: { nom: 'Garde de porte', corps: {}, pieces: ['plastron', 'morion', 'hallebarde'] },
  patrouilleur: { nom: 'Patrouilleur', corps: {}, pieces: ['gilet', 'chapel', 'cape', 'epee', 'bouclier'] },
  hallebardier: { nom: 'Hallebardier', corps: {}, pieces: ['cuirasse', 'morion', 'hallebarde'] },
  arbaletrier: { nom: 'Arbalétrier', corps: {}, pieces: ['gilet', 'chapel', 'arbalete', 'pavois'] },
  sergent: { nom: 'Sergent', corps: {}, pieces: ['plastron', 'beret', 'echarpe', 'baton', 'epee'] },
  officier: { nom: 'Officier', corps: { jambes: C.fer }, pieces: ['armure', 'salade', 'plumet', 'echarpe', 'cape', 'epee'] },
  banniere: { nom: 'Porte-bannière', corps: {}, pieces: ['cuirasse', 'morion', 'banniere'] },
};

// --- animations : rotations d'os (degrés, ordre X puis Y puis Z), par images clés ---
const quat = (x = 0, y = 0, z = 0) => { const [a, b, c] = [x, y, z].map((v) => v * Math.PI / 360), cx = Math.cos(a), sx = Math.sin(a), cy = Math.cos(b), sy = Math.sin(b), cz = Math.cos(c), sz = Math.sin(c);
  return [sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz]; };
const cycle = (dur, n, f) => { const t = [], k = {}; for (let i = 0; i <= n; i++) { t.push(dur * i / n); const fr = f(i / n); for (const b in fr) (k[b] = k[b] || []).push(fr[b]); } return { dur, t, k }; };
const S = (p) => Math.sin(p * 2 * Math.PI);
const marche = (amp, bras, dur, lean) => cycle(dur, 8, (p) => ({ torse: [lean, S(p) * 4, 0], cuisseG: [-S(p) * amp, 0, 0], cuisseD: [S(p) * amp, 0, 0], jambeG: [Math.max(0, S(p + 0.25)) * amp * 1.3, 0, 0], jambeD: [Math.max(0, S(p + 0.75)) * amp * 1.3, 0, 0], brasG: [S(p) * bras, 0, 0], brasD: [-S(p) * bras * 0.35, 0, 0], avantG: [-bras * 0.5, 0, 0], tete: [0, -S(p) * 3, 0] }));
const CLIPS = {
  repos: cycle(2.4, 4, (p) => ({ torse: [S(p) * 1.5, 0, 0], tete: [S(p) * -1.5, 0, 0], brasG: [0, 0, S(p) * 1.5], brasD: [0, 0, -S(p) * 1] })),
  marche: marche(26, 20, 1.0, 2),
  course: marche(42, 38, 0.62, 9),
  faction: cycle(4, 8, (p) => ({ tete: [0, S(p) * 22, 0], torse: [0, S(p) * 3, 0] })),
  salut: { dur: 1.4, t: [0, 0.35, 0.95, 1.4], k: { brasG: [[0, 0, 0], [-95, 0, 35], [-95, 0, 35], [0, 0, 0]], avantG: [[0, 0, 0], [-110, 0, 0], [-110, 0, 0], [0, 0, 0]], torse: [[0, 0, 0], [-3, 0, 0], [-3, 0, 0], [0, 0, 0]] } },
  alerte: { dur: 1.0, t: [0, 0.3, 0.8, 1.0], k: { torse: [[0, 0, 0], [14, -12, 0], [14, -12, 0], [10, -8, 0]], brasD: [[0, 0, 0], [-55, 0, 0], [-55, 0, 0], [-50, 0, 0]], avantD: [[0, 0, 0], [-30, 0, 0], [-30, 0, 0], [-30, 0, 0]], cuisseG: [[0, 0, 0], [-22, 0, 0], [-22, 0, 0], [-20, 0, 0]], cuisseD: [[0, 0, 0], [14, 0, 0], [14, 0, 0], [12, 0, 0]], jambeD: [[0, 0, 0], [18, 0, 0], [18, 0, 0], [16, 0, 0]] } },
  attaque: { dur: 0.9, t: [0, 0.3, 0.5, 0.9], k: { torse: [[0, 0, 0], [-8, 22, 0], [16, -24, 0], [0, 0, 0]], brasD: [[0, 0, 0], [-150, 0, -15], [-35, 0, 10], [0, 0, 0]], avantD: [[0, 0, 0], [-50, 0, 0], [-5, 0, 0], [0, 0, 0]], cuisseG: [[0, 0, 0], [8, 0, 0], [-24, 0, 0], [0, 0, 0]], brasG: [[0, 0, 0], [-25, 0, 0], [-40, 0, 0], [0, 0, 0]] } },
  blessure: { dur: 0.5, t: [0, 0.15, 0.5], k: { torse: [[0, 0, 0], [-18, 10, 0], [0, 0, 0]], tete: [[0, 0, 0], [-14, 0, 8], [0, 0, 0]], brasG: [[0, 0, 0], [-20, 0, 25], [0, 0, 0]] } },
  mort: { dur: 1.3, t: [0, 0.35, 0.8, 1.3], once: true, k: { bassin: [[0, 0, 0], [-12, 0, 0], [50, 0, 6], [86, 0, 8]], torse: [[0, 0, 0], [-10, 0, 0], [8, 0, 0], [0, 0, 0]], tete: [[0, 0, 0], [-15, 0, 0], [10, 20, 0], [0, 30, 0]], cuisseG: [[0, 0, 0], [10, 0, 0], [-20, 0, 0], [-8, 0, 0]], brasG: [[0, 0, 0], [-30, 0, 30], [-60, 0, 40], [-70, 0, 50]], brasD: [[0, 0, 0], [-20, 0, -20], [-40, 0, -30], [-50, 0, -40]] },
    move: { bassin: [[0, 0.95, 0], [0, 0.9, 0], [0, 0.45, 0.25], [0, 0.16, 0.5]] } },
};

// --- écriture du GLB ---
function glb(type) { const g = builder(); corps(g, type.corps); for (const p of type.pieces) PIECES[p](g);
  const n = g.pos.length / 3, chunks = [], views = [], acc = []; let off = 0;
  const add = (arr, comp, kind, count, extra = {}) => { const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - buf.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: buf.length }); chunks.push(buf, Buffer.alloc(pad)); off += buf.length + pad; acc.push({ bufferView: views.length - 1, componentType: comp, count, type: kind, ...extra }); return acc.length - 1; };
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], g.pos[i * 3 + k]); mx[k] = Math.max(mx[k], g.pos[i * 3 + k]); }
  const aPos = add(new Float32Array(g.pos), 5126, 'VEC3', n, { min: mn, max: mx }), aNor = add(new Float32Array(g.nor), 5126, 'VEC3', n), aCol = add(new Float32Array(g.col), 5126, 'VEC3', n);
  const J = new Uint8Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { J[i * 4] = g.jnt[i]; W[i * 4] = 1; }
  const aJ = add(J, 5121, 'VEC4', n), aW = add(W, 5126, 'VEC4', n);
  const ibm = new Float32Array(BONES.length * 16); BONES.forEach((b, i) => { ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b[2][0], -b[2][1], -b[2][2], 1], i * 16); }); const aIbm = add(ibm, 5126, 'MAT4', BONES.length);
  const nodes = BONES.map((b, i) => ({ name: b[0], translation: b[1] < 0 ? b[2] : b[2].map((v, k) => v - BONES[b[1]][2][k]), children: BONES.map((c, j) => (c[1] === i ? j : -1)).filter((j) => j >= 0) })); for (const nd of nodes) if (!nd.children.length) delete nd.children;
  nodes.push({ name: 'soldat', mesh: 0, skin: 0 });
  const animations = Object.entries(CLIPS).map(([name, c]) => { const samplers = [], channels = [], aT = add(new Float32Array(c.t), 5126, 'SCALAR', c.t.length, { min: [0], max: [c.dur] });
    for (const [bone, keys] of Object.entries(c.k)) { const q = new Float32Array(keys.length * 4); keys.forEach((e, i) => q.set(quat(...e), i * 4)); samplers.push({ input: aT, output: add(q, 5126, 'VEC4', keys.length), interpolation: 'LINEAR' }); channels.push({ sampler: samplers.length - 1, target: { node: B[bone], path: 'rotation' } }); }
    for (const [bone, keys] of Object.entries(c.move || {})) { samplers.push({ input: aT, output: add(new Float32Array(keys.flat()), 5126, 'VEC3', keys.length), interpolation: 'LINEAR' }); channels.push({ sampler: samplers.length - 1, target: { node: B[bone], path: 'translation' } }); }
    return { name, samplers, channels }; });
  const json = { asset: { version: '2.0', generator: 'Donjon des Ombres — tools/generer-soldats.mjs', copyright: 'CC0 1.0' }, scene: 0, scenes: [{ nodes: [0, BONES.length] }], nodes,
    meshes: [{ name: type.nom, primitives: [{ attributes: { POSITION: aPos, NORMAL: aNor, COLOR_0: aCol, JOINTS_0: aJ, WEIGHTS_0: aW }, material: 0 }] }], materials: [{ name: 'drap et acier', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.9 } }],
    skins: [{ joints: BONES.map((_, i) => i), skeleton: 0, inverseBindMatrices: aIbm }], animations, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
  let jb = Buffer.from(JSON.stringify(json)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 0x20)]); const bin = Buffer.concat(chunks), head = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jb.length + 8 + bin.length, 8); h1.writeUInt32LE(jb.length, 0); h1.writeUInt32LE(0x4e4f534a, 4); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004e4942, 4);
  return { data: Buffer.concat([head, h1, jb, h2, bin]), triangles: n / 3, haut: +mx[1].toFixed(2) }; }

const out = {}; for (const [id, t] of Object.entries(TYPES)) { const r = glb(t); writeFileSync(root + 'assets/models/sd_' + id + '.glb', r.data); out[id] = { nom: t.nom, triangles: r.triangles, octets: r.data.length, haut: r.haut }; }
writeFileSync(root + 'src/soldats.js', `// Soldats de l'Empire, fabriqués par tools/generer-soldats.mjs (modèles originaux, CC0) : assets/models/sd_<type>.glb
// Onze os communs, neuf animations : repos, marche, course, faction, salut, alerte, attaque, blessure, mort.
export const SOLDATS = ${JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.nom])))};
// Hauteur de chaque modèle, arme comprise (le jeu met un modèle à l'échelle d'après sa hauteur totale)
export const HAUTEUR = ${JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.haut])))};
export const SOLDAT_MODELS = Object.keys(SOLDATS).map((id) => 'sd_' + id);
const CLIPS = { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' };
// Apparence d'un soldat pour createActor ; garde : true pour la pose de faction au repos
export const soldat = (type, garde) => ({ kind: 'model', model: 'sd_' + (SOLDATS[type] ? type : 'patrouilleur'), clips: garde ? { ...CLIPS, idle: 'faction' } : CLIPS });
`);
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.triangles} triangles, ${Math.round(v.octets / 1024)} Ko`).join('\n'));

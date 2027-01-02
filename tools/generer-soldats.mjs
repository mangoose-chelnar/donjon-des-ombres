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

// Uniformes provinciaux : deux couleurs, que portent tuniques, écharpes, capes, boucliers et bannières. Stirland par défaut.
const PROVINCES = { stirland: ['vert et jaune', [0.2, 0.5, 0.24], [0.92, 0.76, 0.2]], reikland: ['blanc et écru', [0.88, 0.86, 0.8], [0.74, 0.68, 0.54]], middenland: ['bleu et blanc', [0.16, 0.26, 0.6], [0.88, 0.86, 0.8]], nordland: ['bleu et jaune', [0.16, 0.26, 0.6], [0.92, 0.76, 0.2]], talabecland: ['rouge et jaune', [0.6, 0.14, 0.12], [0.92, 0.76, 0.2]], ostland: ['noir et blanc', [0.12, 0.11, 0.1], [0.88, 0.86, 0.8]], ostermark: ['violet et jaune', [0.4, 0.18, 0.5], [0.92, 0.76, 0.2]], averland: ['jaune et noir', [0.92, 0.76, 0.2], [0.12, 0.11, 0.1]], hochland: ['vert et rouge', [0.2, 0.5, 0.24], [0.6, 0.14, 0.12]], wissenland: ['gris et blanc', [0.5, 0.5, 0.52], [0.88, 0.86, 0.8]] };
const U = { a: PROVINCES.stirland[1], b: PROVINCES.stirland[2] };
function corps(g, o) { const t1 = o.tunique || U.a, t2 = o.tunique2 || U.b, jb = o.jambes || C.drap;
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
  cape: (g, c = U.a) => { g.box('torse', c, 0, 1.12, -0.15, 0.23, 0.36, 0.02, 0.8, 0, 0.08); },
  echarpe: (g) => { g.box('torse', U.b, 0, 1.27, 0.14, 0.05, 0.25, 0.012, 1, 0.75); },
  morion: (g) => { g.box('tete', C.acier, 0, 1.79, 0.005, 0.105, 0.06, 0.11, 0.7); g.box('tete', C.acier, 0, 1.74, 0.005, 0.15, 0.012, 0.17); g.box('tete', C.fer, 0, 1.85, 0.005, 0.012, 0.035, 0.1); },
  chapel: (g) => { g.box('tete', C.fer, 0, 1.79, 0.005, 0.1, 0.045, 0.105, 0.75); g.box('tete', C.fer, 0, 1.755, 0.005, 0.17, 0.012, 0.18); },
  salade: (g) => { g.box('tete', C.acier, 0, 1.73, 0, 0.108, 0.11, 0.115, 0.85); g.box('tete', C.noir, 0, 1.69, 0.116, 0.07, 0.012, 0.004); g.box('tete', C.acier, 0, 1.67, -0.13, 0.09, 0.05, 0.03); },
  bonnet: (g, c = C.bure) => { g.box('tete', c, 0, 1.79, -0.005, 0.1, 0.04, 0.105, 0.8); },
  beret: (g) => { g.box('tete', U.a, 0.01, 1.79, 0, 0.13, 0.03, 0.13, 0.9); g.box('tete', U.b, 0.09, 1.86, -0.04, 0.012, 0.07, 0.03, 1, -0.4); },
  plumet: (g) => { g.box('tete', C.rouge, 0, 1.92, -0.03, 0.018, 0.06, 0.05, 0.6); },
  // armes : tenues dans la main droite, au port d'armes (verticales, le long du corps)
  epee: (g) => { g.box('avantD', C.acier, -0.27, 1.22, 0.07, 0.008, 0.36, 0.025, 0.5); g.box('avantD', C.fer, -0.27, 0.86, 0.07, 0.012, 0.012, 0.075); g.box('avantD', C.cuir, -0.27, 0.8, 0.07, 0.014, 0.05, 0.016); },
  hallebarde: (g) => { g.box('avantD', C.bois, -0.27, 1.15, 0.075, 0.016, 1.1, 0.016); g.box('avantD', C.acier, -0.27, 2.14, 0.13, 0.008, 0.12, 0.07, 0.4); g.box('avantD', C.acier, -0.27, 2.36, 0.075, 0.01, 0.12, 0.014, 0.2); g.box('avantD', C.acier, -0.27, 2.12, 0.03, 0.008, 0.03, 0.04); },
  pique: (g) => { g.box('avantD', C.bois, -0.27, 1.3, 0.075, 0.015, 1.25, 0.015); g.box('avantD', C.acier, -0.27, 2.62, 0.075, 0.012, 0.09, 0.02, 0.15); },
  gourdin: (g) => { g.box('avantD', C.bois, -0.27, 1.05, 0.075, 0.022, 0.26, 0.022, 1.7); },
  baton: (g) => { g.box('avantD', C.bois, -0.27, 1.05, 0.075, 0.013, 0.75, 0.013); g.box('avantD', U.b, -0.27, 1.82, 0.075, 0.025, 0.03, 0.025); },
  arbalete: (g) => { g.box('avantD', C.bois, -0.27, 0.86, 0.2, 0.02, 0.02, 0.3); g.box('avantD', C.fer, -0.27, 0.87, 0.47, 0.26, 0.012, 0.016); g.box('avantD', C.noir, -0.27, 0.875, 0.3, 0.003, 0.003, 0.17); },
  banniere: (g) => { g.box('avantD', C.bois, -0.27, 1.5, 0.075, 0.016, 1.45, 0.016); g.box('avantD', U.a, -0.27, 2.62, -0.2, 0.006, 0.3, 0.26); g.box('avantD', U.b, -0.27, 2.47, -0.2, 0.008, 0.15, 0.26); g.box('avantD', U.b, -0.27, 2.97, 0.075, 0.03, 0.03, 0.03); },
  bouclier: (g) => { g.box('avantG', U.a, 0.345, 1.0, 0.03, 0.016, 0.24, 0.09, 0.9); g.box('avantG', U.b, 0.345, 1.0, -0.09, 0.016, 0.24, 0.09, 0.9); g.box('avantG', C.fer, 0.366, 1.0, -0.03, 0.01, 0.04, 0.04); },
  pavois: (g) => { g.box('avantG', C.bois, 0.345, 0.95, -0.03, 0.018, 0.42, 0.2); g.box('avantG', U.a, 0.366, 1.1, -0.03, 0.004, 0.2, 0.17); g.box('avantG', U.b, 0.366, 0.75, -0.03, 0.004, 0.12, 0.17); },
  robe_bleue: (g) => PIECES.robe(g, [0.2, 0.3, 0.6], [0.85, 0.7, 0.25]), chapeau_mage: (g) => PIECES.chapeau_pointu(g, [0.2, 0.3, 0.6]), manteau_rouge: (g) => PIECES.manteau(g, C.rouge), manteau_blanc: (g) => PIECES.manteau(g, C.blanc),
  // --- pièces du pack soldats impériaux (A14) ---
  lance: (g) => { g.box('avantD', C.bois, -0.27, 1.25, 0.075, 0.014, 1.2, 0.014); g.box('avantD', C.acier, -0.27, 2.52, 0.075, 0.016, 0.1, 0.022, 0.15); g.box('avantD', U.b, -0.27, 2.3, -0.02, 0.004, 0.06, 0.09); },
  lance_joute: (g) => { g.box('avantD', C.bois, -0.27, 1.45, 0.075, 0.02, 1.45, 0.02, 0.6); g.box('avantD', C.acier, -0.27, 2.95, 0.075, 0.012, 0.07, 0.014, 0.15); g.box('avantD', C.bois, -0.27, 0.95, 0.075, 0.045, 0.06, 0.045, 0.5); g.box('avantD', U.a, -0.27, 2.62, -0.03, 0.004, 0.07, 0.1); },
  grande_epee: (g) => { g.box('avantD', C.acier, -0.27, 1.45, 0.075, 0.009, 0.62, 0.034, 0.4); g.box('avantD', C.fer, -0.27, 0.86, 0.075, 0.014, 0.014, 0.14); g.box('avantD', C.cuir, -0.27, 0.74, 0.075, 0.016, 0.11, 0.018); },
  arc: (g) => { g.box('avantG', C.bois, 0.3, 1.1, 0.1, 0.012, 0.32, 0.014, 1, 0, 0.12); g.box('avantG', C.bois, 0.3, 0.72, 0.13, 0.01, 0.1, 0.012, 0.5, 0, -0.5); g.box('avantG', C.bois, 0.3, 1.46, 0.13, 0.01, 0.1, 0.012, 0.5, 0, 0.5); g.box('avantG', C.blanc, 0.3, 1.09, 0.2, 0.002, 0.42, 0.002); },
  carquois: (g) => { g.box('torse', C.cuir, -0.12, 1.24, -0.16, 0.045, 0.2, 0.04, 1, 0.3); for (let k = 0; k < 3; k++) g.box('torse', C.blanc, -0.2 + k * 0.02, 1.47, -0.16, 0.01, 0.04, 0.008, 1, 0.3); },
  arquebuse: (g) => { g.box('avantD', C.bois, -0.27, 0.9, 0.12, 0.022, 0.03, 0.22); g.box('avantD', C.fer, -0.27, 0.92, 0.5, 0.012, 0.012, 0.36); g.box('avantD', C.bois, -0.27, 0.86, -0.12, 0.024, 0.045, 0.1, 1, 0, 0.3); g.box('torse', C.cuir, 0, 1.27, 0.14, 0.03, 0.26, 0.01, 1, -0.75); for (let k = 0; k < 4; k++) g.box('torse', C.bois, 0.12 - k * 0.07, 1.18 + k * 0.065, 0.155, 0.014, 0.03, 0.014); },
  pistolets: (g) => { g.box('avantD', C.bois, -0.27, 0.86, 0.1, 0.016, 0.022, 0.07); g.box('avantD', C.fer, -0.27, 0.88, 0.24, 0.01, 0.01, 0.12); g.box('torse', C.bois, 0.12, 1.02, 0.15, 0.014, 0.05, 0.02, 1, 0.3); g.box('torse', C.fer, 0.1, 1.09, 0.15, 0.009, 0.05, 0.01, 1, 0.3); },
  tambour: (g) => { g.box('torse', C.bois, 0.12, 1.02, 0.2, 0.12, 0.09, 0.12); g.box('torse', C.blanc, 0.12, 1.115, 0.2, 0.115, 0.006, 0.115); g.box('torse', U.a, 0.12, 1.02, 0.2, 0.124, 0.03, 0.124); g.box('avantD', C.bois, -0.27, 0.86, 0.1, 0.008, 0.008, 0.11); g.box('torse', C.cuir, 0, 1.3, 0.14, 0.025, 0.22, 0.008, 1, 0.6); g.box('torse', C.fer, -0.2, 1.0, 0.1, 0.02, 0.02, 0.1, 1.8); },
  heaume: (g) => { g.box('tete', C.acier, 0, 1.69, 0.003, 0.112, 0.15, 0.118, 0.9); g.box('tete', C.noir, 0, 1.7, 0.122, 0.075, 0.01, 0.004); g.box('tete', C.fer, 0, 1.62, 0.122, 0.012, 0.06, 0.004); },
  panache: (g, c = C.rouge) => { g.box('tete', c, 0, 1.93, -0.02, 0.03, 0.1, 0.08, 0.5); g.box('tete', C.blanc, 0, 1.9, -0.09, 0.02, 0.07, 0.04, 0.5); },
  harnois: (g) => { PIECES.armure(g); for (const s of [1, -1]) { g.box(s > 0 ? 'brasG' : 'brasD', C.acier, s * 0.3, 1.45, 0, 0.1, 0.05, 0.11, 0.7); g.box(s > 0 ? 'cuisseG' : 'cuisseD', C.acier, s * 0.1, 0.62, 0.02, 0.09, 0.1, 0.1); g.box(s > 0 ? 'jambeG' : 'jambeD', C.acier, s * 0.1, 0.09, 0.035, 0.08, 0.09, 0.125); } g.box('torse', C.acier, 0, 1.47, 0.0, 0.12, 0.04, 0.12); },
  ecu: (g) => { g.box('avantG', U.a, 0.35, 1.05, 0.0, 0.016, 0.2, 0.15, 0.55, 0, 0); g.box('avantG', U.b, 0.362, 1.09, 0.0, 0.006, 0.09, 0.07); g.box('avantG', C.fer, 0.35, 1.25, 0.0, 0.018, 0.012, 0.15); },
  peau_loup: (g) => { g.box('torse', [0.7, 0.7, 0.72], 0, 1.16, -0.16, 0.25, 0.34, 0.03, 0.8, 0, 0.08); g.box('torse', [0.78, 0.78, 0.8], 0, 1.47, -0.02, 0.27, 0.05, 0.16); g.box('tete', [0.74, 0.74, 0.76], 0, 1.82, -0.02, 0.1, 0.05, 0.12, 0.8); for (const s of [1, -1]) g.box('tete', [0.74, 0.74, 0.76], s * 0.07, 1.89, -0.04, 0.018, 0.035, 0.018, 0.3); },
  marteau: (g) => { g.box('avantD', C.bois, -0.27, 1.1, 0.075, 0.016, 0.42, 0.016); g.box('avantD', C.fer, -0.27, 1.5, 0.075, 0.045, 0.055, 0.1); g.box('avantD', C.acier, -0.27, 1.5, 0.185, 0.04, 0.045, 0.012); },
  robe: (g, c = C.rouge, c2 = C.blanc) => { for (const s of [1, -1]) { g.box(s > 0 ? 'cuisseG' : 'cuisseD', c, s * 0.1, 0.66, 0, 0.11, 0.27, 0.13, 0.85); g.box(s > 0 ? 'jambeG' : 'jambeD', c, s * 0.1, 0.3, 0, 0.115, 0.14, 0.135); } g.box('torse', c, 0, 1.25, 0.002, 0.225, 0.245, 0.14, 1.06); g.box('torse', c2, 0, 1.2, 0.145, 0.045, 0.28, 0.006); },
  capuchon: (g, c = C.bure) => { g.box('tete', c, 0, 1.7, -0.025, 0.112, 0.13, 0.11, 0.85); g.box('tete', c, 0, 1.52, -0.09, 0.1, 0.07, 0.05); },
  tonsure: (g) => { g.box('tete', [0.3, 0.2, 0.12], 0, 1.74, -0.01, 0.1, 0.025, 0.105); g.box('tete', C.peau, 0, 1.775, -0.01, 0.06, 0.008, 0.065); },
  livre: (g) => { g.box('avantG', C.cuir, 0.29, 0.86, 0.09, 0.02, 0.07, 0.055); g.box('avantG', C.blanc, 0.29, 0.86, 0.1, 0.015, 0.06, 0.048); },
  chapeau_large: (g) => { g.box('tete', C.noir, 0, 1.765, 0.005, 0.2, 0.012, 0.2); g.box('tete', C.noir, 0, 1.86, 0.005, 0.09, 0.085, 0.09, 0.7); g.box('tete', C.fer, 0, 1.79, 0.1, 0.03, 0.02, 0.006); },
  manteau: (g, c = C.noir) => { g.box('torse', c, 0, 1.0, -0.14, 0.24, 0.5, 0.025, 0.85, 0, 0.06); for (const s of [1, -1]) g.box('torse', c, s * 0.2, 1.0, 0.0, 0.04, 0.48, 0.13, 0.9); g.box('torse', c, 0, 1.46, -0.04, 0.26, 0.04, 0.15); },
  chapeau_pointu: (g, c) => { g.box('tete', c, 0, 1.77, 0.005, 0.17, 0.012, 0.17); g.box('tete', c, 0, 1.93, -0.01, 0.085, 0.16, 0.085, 0.15, 0, -0.12); },
  baton_mage: (g, c = [0.3, 0.6, 0.9]) => { g.box('avantD', C.bois, -0.27, 1.2, 0.075, 0.015, 1.0, 0.015); g.box('avantD', c, -0.27, 2.27, 0.075, 0.05, 0.05, 0.05, 0.6); g.box('avantD', C.fer, -0.27, 2.19, 0.075, 0.03, 0.02, 0.03); },
  barbe: (g) => { g.box('tete', [0.75, 0.75, 0.72], 0, 1.55, 0.09, 0.07, 0.08, 0.03, 0.5, 3.1416); },
  haillons: (g) => { g.box('torse', C.peau, 0, 1.25, 0.002, 0.215, 0.245, 0.13, 1.06); g.box('bassin', C.bure, 0, 0.86, 0, 0.2, 0.14, 0.13, 0.9, 3.1416); for (let k = 0; k < 3; k++) g.box('torse', C.rouge, -0.12 + k * 0.12, 1.3 - k * 0.05, 0.134, 0.006, 0.07, 0.003, 1, 0.5); g.box('torse', C.fer, 0, 1.43, 0.1, 0.12, 0.012, 0.012); g.box('torse', C.bois, 0, 1.28, 0.145, 0.03, 0.05, 0.008); },
  fleau: (g) => { g.box('avantD', C.bois, -0.27, 1.05, 0.075, 0.016, 0.34, 0.016); for (let k = 0; k < 4; k++) g.box('avantD', C.fer, -0.27, 1.42 + k * 0.045, 0.1 + k * 0.03, 0.01, 0.022, 0.01); g.box('avantD', C.fer, -0.27, 1.62, 0.22, 0.05, 0.05, 0.05); for (const [a, b] of [[0.06, 0], [-0.06, 0], [0, 0.06]]) g.box('avantD', C.acier, -0.27 + a, 1.62 + b, 0.22, 0.012, 0.012, 0.012); },
  tablier: (g, c = C.cuir) => { g.box('torse', c, 0, 1.1, 0.14, 0.17, 0.3, 0.008); g.box('bassin', c, 0, 0.8, 0.125, 0.16, 0.16, 0.008); },
  lunettes: (g) => { g.box('tete', C.fer, 0, 1.69, 0.108, 0.085, 0.022, 0.006); for (const s of [1, -1]) g.box('tete', [0.5, 0.75, 0.8], s * 0.042, 1.69, 0.113, 0.026, 0.02, 0.004); },
  outils: (g) => { g.box('avantD', C.bois, -0.27, 0.95, 0.075, 0.013, 0.16, 0.013); g.box('avantD', C.fer, -0.27, 1.13, 0.075, 0.03, 0.03, 0.06); g.box('torse', C.cuir, 0.2, 0.98, 0.06, 0.05, 0.08, 0.07); g.box('avantG', C.fer, 0.29, 0.88, 0.1, 0.008, 0.008, 0.12); },
  longue_vue: (g) => { g.box('avantG', [0.7, 0.55, 0.2], 0.29, 0.9, 0.16, 0.018, 0.018, 0.16, 0.7, 0, 1.5708); g.box('torse', C.bois, -0.18, 1.0, 0.06, 0.016, 0.1, 0.016); g.box('torse', C.fer, -0.18, 1.12, 0.06, 0.008, 0.06, 0.008); },
  ecouvillon: (g) => { g.box('avantD', C.bois, -0.27, 1.15, 0.075, 0.014, 0.95, 0.014); g.box('avantD', C.bure, -0.27, 2.14, 0.075, 0.04, 0.09, 0.04); g.box('avantG', C.fer, 0.29, 0.8, 0.08, 0.06, 0.06, 0.06); },
  trousse: (g) => { g.box('avantG', C.cuir, 0.3, 0.8, 0.06, 0.03, 0.09, 0.11); g.box('avantG', C.blanc, 0.332, 0.8, 0.06, 0.003, 0.03, 0.03); g.box('avantD', C.acier, -0.27, 0.9, 0.12, 0.004, 0.02, 0.1); g.box('avantD', C.bois, -0.27, 0.86, 0.04, 0.008, 0.03, 0.03); },
  baton_commandement: (g) => { g.box('avantD', C.bois, -0.27, 0.95, 0.09, 0.015, 0.2, 0.015); g.box('avantD', U.b, -0.27, 1.17, 0.09, 0.024, 0.03, 0.024); g.box('avantD', U.b, -0.27, 0.74, 0.09, 0.024, 0.03, 0.024); },
  collier_ordre: (g) => { g.box('torse', [0.85, 0.7, 0.25], 0, 1.4, 0.135, 0.13, 0.014, 0.008); g.box('torse', [0.85, 0.7, 0.25], 0, 1.3, 0.15, 0.035, 0.045, 0.008); },
  couronne_laurier: (g) => { g.box('tete', [0.85, 0.7, 0.25], 0, 1.86, 0.0, 0.115, 0.012, 0.12); for (const s of [1, -1]) g.box('tete', [0.85, 0.7, 0.25], s * 0.11, 1.92, -0.02, 0.01, 0.06, 0.03, 0.3); },
  torche: (g) => { g.box('avantG', C.bois, 0.29, 1.0, 0.09, 0.014, 0.24, 0.014); g.box('avantG', [1, 0.6, 0.15], 0.29, 1.3, 0.09, 0.035, 0.07, 0.035, 0.3); },
  capeline: (g) => { g.box('tete', U.a, 0, 1.79, -0.005, 0.1, 0.04, 0.105, 0.8); g.box('tete', U.b, 0.1, 1.84, -0.03, 0.01, 0.06, 0.03, 1, -0.5); },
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
  /* pack soldats impériaux (A14) : les huit ci-dessus sont inchangés ; vingt-quatre nouveaux */
  eclaireur: { nom: 'Éclaireur impérial', corps: { tunique: C.bure, tunique2: U.a, jambes: C.cuir }, pieces: ['gilet', 'capuchon', 'cape', 'arc', 'carquois'] },
  archer: { nom: 'Archer chasseur', corps: { tunique: U.a, tunique2: C.bure, manches: C.cuir }, pieces: ['bonnet', 'arc', 'carquois', 'gourdin'] },
  sergent_garde: { nom: 'Sergent de la garde', corps: {}, pieces: ['plastron', 'chapel', 'echarpe', 'gourdin', 'bouclier'] },
  lancier: { nom: 'Lancier', corps: {}, pieces: ['gilet', 'chapel', 'lance', 'bouclier'] },
  epeiste: { nom: 'Épéiste', corps: {}, pieces: ['plastron', 'capeline', 'epee', 'bouclier'] },
  joueur_epee: { nom: 'Joueur d’épée', corps: { jambes: C.fer }, pieces: ['harnois', 'salade', 'panache', 'grande_epee'] },
  arquebusier: { nom: 'Arquebusier', corps: {}, pieces: ['capeline', 'arquebuse'] },
  musicien: { nom: 'Musicien militaire', corps: {}, pieces: ['capeline', 'tambour'] },
  pistolier: { nom: 'Pistolier', corps: { jambes: C.cuir }, pieces: ['plastron', 'chapel', 'pistolets', 'cape'] },
  escorteur: { nom: 'Escorteur', corps: { jambes: C.cuir }, pieces: ['cuirasse', 'morion', 'arquebuse'] },
  chevalier: { nom: 'Chevalier impérial', corps: { jambes: C.fer }, pieces: ['harnois', 'heaume', 'panache', 'lance_joute', 'ecu'] },
  reiksguard: { nom: 'Chevalier de la Reiksguard', corps: { jambes: C.acier, tunique: C.blanc, tunique2: C.rouge }, pieces: ['harnois', 'heaume', 'couronne_laurier', 'lance_joute', 'ecu', 'cape'] },
  loup_blanc: { nom: 'Chevalier du Loup Blanc', corps: { jambes: C.fer, tunique: C.rouge, tunique2: C.rouge }, pieces: ['harnois', 'peau_loup', 'barbe', 'marteau'] },
  demigriffon: { nom: 'Chevalier sur demi-griffon', corps: { jambes: C.fer }, pieces: ['harnois', 'heaume', 'plumet', 'lance_joute', 'ecu'] },
  ingenieur: { nom: 'Ingénieur impérial', corps: { tunique: C.cuir, tunique2: C.cuir, manches: C.blanc }, pieces: ['tablier', 'lunettes', 'bonnet', 'outils', 'pistolets'] },
  maitre_ingenieur: { nom: 'Maître ingénieur', corps: { tunique: C.noir, tunique2: C.noir, manches: C.blanc }, pieces: ['tablier', 'lunettes', 'chapeau_large', 'longue_vue', 'pistolets', 'echarpe'] },
  servant: { nom: 'Servant d’artillerie', corps: { manches: C.peau }, pieces: ['tablier', 'bonnet', 'ecouvillon'] },
  chirurgien: { nom: 'Chirurgien militaire', corps: { tunique: C.blanc, tunique2: C.blanc, manches: C.blanc }, pieces: ['tablier', 'bonnet', 'trousse'] },
  pretre_sigmar: { nom: 'Prêtre guerrier de Sigmar', corps: { tunique: C.rouge, tunique2: C.rouge }, pieces: ['robe', 'plastron', 'tonsure', 'marteau', 'livre'] },
  repurgateur: { nom: 'Répurgateur', corps: { tunique: C.noir, tunique2: C.noir, jambes: C.noir, manches: C.noir }, pieces: ['manteau', 'chapeau_large', 'pistolets', 'epee', 'torche'] },
  sorcier: { nom: 'Sorcier de bataille', corps: { tunique: [0.2, 0.3, 0.6], tunique2: [0.2, 0.3, 0.6] }, pieces: ['robe_bleue', 'chapeau_mage', 'barbe', 'baton_mage'] },
  flagellant: { nom: 'Flagellant', corps: { tunique: C.peau, tunique2: C.peau, manches: C.peau, jambes: C.bure }, pieces: ['haillons', 'tonsure', 'fleau'] },
  general: { nom: 'Général impérial', corps: { jambes: C.acier }, pieces: ['harnois', 'couronne_laurier', 'manteau_rouge', 'echarpe', 'baton_commandement', 'epee'] },
  grand_maitre: { nom: 'Grand maître d’ordre', corps: { jambes: C.acier, tunique: C.blanc, tunique2: C.blanc }, pieces: ['harnois', 'heaume', 'panache', 'collier_ordre', 'manteau_blanc', 'grande_epee'] },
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
/* uniformes provinciaux : le même hallebardier aux couleurs des neuf autres provinces (preuve du système ; Stirland est le modèle courant) */
const UNIFORMES = { stirland: 'sd_hallebardier' }; for (const [prov, [, a, b]] of Object.entries(PROVINCES)) { if (prov === 'stirland') continue; U.a = a; U.b = b; writeFileSync(root + 'assets/models/sd_hallebardier_' + prov + '.glb', glb(TYPES.hallebardier).data); UNIFORMES[prov] = 'sd_hallebardier_' + prov; } U.a = PROVINCES.stirland[1]; U.b = PROVINCES.stirland[2];
writeFileSync(root + 'src/soldats.js', `// Soldats de l'Empire, fabriqués par tools/generer-soldats.mjs (modèles originaux, CC0) : assets/models/sd_<type>.glb
// Onze os communs, neuf animations : repos, marche, course, faction, salut, alerte, attaque, blessure, mort.
export const SOLDATS = ${JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.nom])))};
// Hauteur de chaque modèle, arme comprise (le jeu met un modèle à l'échelle d'après sa hauteur totale)
export const HAUTEUR = ${JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.haut])))};
export const SOLDAT_MODELS = Object.keys(SOLDATS).map((id) => 'sd_' + id);
// Uniformes provinciaux : nom des couleurs, les deux couleurs (sRGB), et le hallebardier de chaque province
export const PROVINCES = ${JSON.stringify(Object.fromEntries(Object.entries(PROVINCES).map(([k, [nom, a, b]]) => [k, { couleurs: nom, a, b, modele: UNIFORMES[k] }])))};
const CLIPS = { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' };
// Apparence d'un soldat pour createActor ; garde : true pour la pose de faction au repos
export const soldat = (type, garde) => ({ kind: 'model', model: 'sd_' + (SOLDATS[type] ? type : 'patrouilleur'), clips: garde ? { ...CLIPS, idle: 'faction' } : CLIPS });
`);
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.triangles} triangles, ${Math.round(v.octets / 1024)} Ko`).join('\n'));

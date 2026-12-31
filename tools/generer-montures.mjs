// Générateur procédural du pack « Montures et Transport V1 » (ressources originales, CC0).
// Sans dépendance : écrit des GLB 2.0 (Y vertical, +Z vers l'avant, mètres). Usage :
//   node tools/generer-montures.mjs <dossier des modèles> [<dossier du pack>]
// Animaux : maillage de boîtes, chaque boîte liée à un seul os ; un squelette commun par famille (équidés, bovins) ;
// cinq animations ; points d'attache normalisés (nœuds att_*) portant l'échelle de l'espèce, pour que les harnachements,
// modelés une seule fois à la taille de référence, s'adaptent à toutes les bêtes. Deux niveaux de détail par animal.
import fs from 'node:fs';
import path from 'node:path';

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), couleur = (hex) => [lin(((hex >> 16) & 255) / 255), lin(((hex >> 8) & 255) / 255), lin((hex & 255) / 255)];
const qx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], qz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];

// --- Maillage : des boîtes (centre, taille, inclinaison autour de X, couleur, os)
function boite(M, { c, t, rx = 0, col, os = 0 }) {
  const [w, h, d] = t.map((v) => v / 2), cs = Math.cos(rx), sn = Math.sin(rx), base = M.pos.length / 3;
  const F = [[[0, 0, 1], [[-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]]], [[0, 0, -1], [[w, -h, -d], [-w, -h, -d], [-w, h, -d], [w, h, -d]]], [[1, 0, 0], [[w, -h, d], [w, -h, -d], [w, h, -d], [w, h, d]]], [[-1, 0, 0], [[-w, -h, -d], [-w, -h, d], [-w, h, d], [-w, h, -d]]], [[0, 1, 0], [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]]], [[0, -1, 0], [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d]]]];
  const tour = ([x, y, z]) => [x, y * cs - z * sn, y * sn + z * cs];
  F.forEach(([n, vs], f) => { const nn = tour(n), o = base + f * 4; for (const v of vs) { const p = tour(v); M.pos.push(p[0] + c[0], p[1] + c[1], p[2] + c[2]); M.nor.push(...nn); M.col.push(...col); M.os.push(os, 0, 0, 0); M.poids.push(1, 0, 0, 0); } M.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); });
}
// Roue : prisme à huit pans, d'axe X
function roue(M, c, r, e, col) { const n = 8, base = M.pos.length / 3; for (const s of [-1, 1]) { M.pos.push(c[0] + s * e / 2, c[1], c[2]); M.nor.push(s, 0, 0); M.col.push(...col); M.os.push(0, 0, 0, 0); M.poids.push(1, 0, 0, 0); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; M.pos.push(c[0] + s * e / 2, c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r); M.nor.push(s, 0, 0); M.col.push(...col); M.os.push(0, 0, 0, 0); M.poids.push(1, 0, 0, 0); } }
  for (let k = 0; k < 2; k++) { const o = base + k * (n + 1); for (let i = 0; i < n; i++) { const a = o + 1 + i, b = o + 1 + (i + 1) % n; if (k) M.idx.push(o, a, b); else M.idx.push(o, b, a); } }
  for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, am = (a0 + a1) / 2, o = M.pos.length / 3; for (const [s, a] of [[-1, a0], [1, a0], [1, a1], [-1, a1]]) { M.pos.push(c[0] + s * e / 2, c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r); M.nor.push(0, Math.cos(am), Math.sin(am)); M.col.push(...col); M.os.push(0, 0, 0, 0); M.poids.push(1, 0, 0, 0); } M.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
const maillage = () => ({ pos: [], nor: [], col: [], os: [], poids: [], idx: [] });

// --- Écriture GLB
function ecrireGLB(fichier, { M, os = null, attaches = [], anims = [], nom }) {
  const tampons = [], vues = [], acc = []; let taille = 0;
  const vue = (arr, cible) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (b.length % 4)) % 4; vues.push({ buffer: 0, byteOffset: taille, byteLength: b.length, ...(cible ? { target: cible } : {}) }); tampons.push(b, Buffer.alloc(pad)); taille += b.length + pad; return vues.length - 1; };
  const accesseur = (arr, type, comp, n, plus = {}, cible) => { acc.push({ bufferView: vue(arr, cible), componentType: comp, count: n, type, ...plus }); return acc.length - 1; };
  const P = new Float32Array(M.pos), n = P.length / 3, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i * 3 + k]); mx[k] = Math.max(mx[k], P[i * 3 + k]); }
  const attributs = { POSITION: accesseur(P, 'VEC3', 5126, n, { min: mn, max: mx }, 34962), NORMAL: accesseur(new Float32Array(M.nor), 'VEC3', 5126, n, {}, 34962), COLOR_0: accesseur(new Float32Array(M.col), 'VEC3', 5126, n, {}, 34962) };
  if (os) { attributs.JOINTS_0 = accesseur(new Uint8Array(M.os), 'VEC4', 5121, n, {}, 34962); attributs.WEIGHTS_0 = accesseur(new Float32Array(M.poids), 'VEC4', 5126, n, {}, 34962); }
  const indices = accesseur(new Uint16Array(M.idx), 'SCALAR', 5123, M.idx.length, {}, 34963);
  const noeuds = [], json = { asset: { version: '2.0', generator: 'Donjon des Ombres — générateur de montures (CC0)' }, scene: 0, scenes: [{ nodes: [] }], nodes: noeuds, materials: [{ name: 'couleurs_sommets', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.92 } }], meshes: [{ name: nom, primitives: [{ attributes: attributs, indices, material: 0 }] }], buffers: [], bufferViews: vues, accessors: acc };
  if (os) { // os : [{ nom, parent, p: position monde au repos }]
    const idx = new Map(os.map((o, i) => [o.nom, i])); for (const o of os) { const par = o.parent != null ? os[idx.get(o.parent)].p : [0, 0, 0]; noeuds.push({ name: o.nom, translation: o.p.map((v, k) => v - par[k]) }); }
    os.forEach((o, i) => { if (o.parent != null) (noeuds[idx.get(o.parent)].children ||= []).push(i); });
    for (const a of attaches) { noeuds.push({ name: a.nom, translation: a.p.map((v, k) => v - os[idx.get(a.os)].p[k]), scale: [a.e, a.e, a.e] }); (noeuds[idx.get(a.os)].children ||= []).push(noeuds.length - 1); }
    const inv = new Float32Array(os.length * 16); os.forEach((o, i) => inv.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -o.p[0], -o.p[1], -o.p[2], 1], i * 16));
    json.skins = [{ joints: os.map((_, i) => i), inverseBindMatrices: accesseur(inv, 'MAT4', 5126, os.length), skeleton: 0 }];
    noeuds.push({ name: nom, mesh: 0, skin: 0 }); json.scenes[0].nodes = [0, noeuds.length - 1];
    json.animations = anims.map((A) => { const temps = new Float32Array(A.temps), it = accesseur(temps, 'SCALAR', 5126, temps.length, { min: [0], max: [temps[temps.length - 1]] }), samplers = [], channels = []; for (const [cible, prop, valeurs] of A.pistes) { samplers.push({ input: it, output: accesseur(new Float32Array(valeurs.flat()), prop === 'rotation' ? 'VEC4' : 'VEC3', 5126, valeurs.length), interpolation: 'LINEAR' }); channels.push({ sampler: samplers.length - 1, target: { node: idx.get(cible), path: prop } }); } return { name: A.nom, samplers, channels }; });
  } else { noeuds.push({ name: nom, mesh: 0 }); for (const a of attaches) noeuds.push({ name: a.nom, translation: a.p }); json.scenes[0].nodes = noeuds.map((_, i) => i); }
  json.buffers = [{ byteLength: taille }];
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 0x20)]); const bin = Buffer.concat(tampons), tete = Buffer.alloc(12); tete.writeUInt32LE(0x46546c67, 0); tete.writeUInt32LE(2, 4); tete.writeUInt32LE(12 + 8 + j.length + 8 + bin.length, 8);
  const ej = Buffer.alloc(8); ej.writeUInt32LE(j.length, 0); ej.writeUInt32LE(0x4e4f534a, 4); const eb = Buffer.alloc(8); eb.writeUInt32LE(bin.length, 0); eb.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(fichier, Buffer.concat([tete, ej, j, eb, bin])); return { triangles: M.idx.length / 3, sommets: n, octets: 28 + j.length + bin.length };
}

// --- Espèces. garrot : hauteur du dos ; long : longueur du corps ; e : échelle des attaches (1 = cheval de selle)
export const ESPECES = {
  cheval_selle: { famille: 'equide', garrot: 1.55, long: 1.55, large: 0.5, cou: 0.75, tete: 0.55, patte: 0.13, oreille: 0.14, robe: 0x7a4a2c, crin: 0x241a14, e: 1 },
  cheval_voyage: { famille: 'equide', garrot: 1.5, long: 1.6, large: 0.54, cou: 0.7, tete: 0.56, patte: 0.14, oreille: 0.14, robe: 0x8c6a48, crin: 0x3a2a1c, e: 0.98 },
  destrier: { famille: 'equide', garrot: 1.68, long: 1.7, large: 0.62, cou: 0.8, tete: 0.6, patte: 0.17, oreille: 0.14, robe: 0x2e2a2a, crin: 0x121010, e: 1.1 },
  cheval_trait: { famille: 'equide', garrot: 1.65, long: 1.75, large: 0.7, cou: 0.7, tete: 0.62, patte: 0.2, oreille: 0.14, robe: 0x9a8468, crin: 0xd8c8a8, e: 1.14, fanons: true },
  poney: { famille: 'equide', garrot: 1.15, long: 1.2, large: 0.46, cou: 0.5, tete: 0.46, patte: 0.12, oreille: 0.12, robe: 0xb08a5a, crin: 0x5a4028, e: 0.76 },
  mule: { famille: 'equide', garrot: 1.4, long: 1.45, large: 0.5, cou: 0.62, tete: 0.56, patte: 0.12, oreille: 0.26, robe: 0x5c4a3c, crin: 0x2a2018, e: 0.92 },
  ane: { famille: 'equide', garrot: 1.1, long: 1.15, large: 0.42, cou: 0.48, tete: 0.48, patte: 0.1, oreille: 0.28, robe: 0x8a8278, crin: 0x3c3630, e: 0.72 },
  boeuf: { famille: 'bovin', garrot: 1.45, long: 1.9, large: 0.74, cou: 0.5, tete: 0.56, patte: 0.17, oreille: 0.12, robe: 0xa87a52, crin: 0x6a4a30, e: 1.1, cornes: true },
};
export const OS = ['racine', 'corps', 'cou', 'tete', 'queue', 'jambe_avg', 'canon_avg', 'jambe_avd', 'canon_avd', 'jambe_arg', 'canon_arg', 'jambe_ard', 'canon_ard'];
export const ATTACHES = ['att_selle', 'att_cavalier', 'att_bat', 'att_sacoche_g', 'att_sacoche_d', 'att_couverture', 'att_harnais', 'att_barde', 'att_bride'];
export const ANIMATIONS = { idle: 2.4, walk: 1.0, run: 0.6, graze: 3.2, rest: 3.2 };

function animal(id, lod) {
  const S = ESPECES[id], bovin = S.famille === 'bovin', M = maillage(), robe = couleur(S.robe), crin = couleur(S.crin), sabot = couleur(0x1c1814), clair = robe.map((v) => Math.min(1, v * 1.25)), sombre = robe.map((v) => v * 0.72);
  const H = S.garrot, L = S.long, W = S.large, hc = H * 0.3 /* épaisseur du corps */, yc = H - hc / 2, zf = L / 2 - 0.12, zr = -L / 2 + 0.14, xp = W / 2 - S.patte / 2, hj = (H - hc) * 0.52, hk = H - hc - hj;
  const os = [{ nom: 'racine', parent: null, p: [0, 0, 0] }, { nom: 'corps', parent: 'racine', p: [0, yc, 0] }, { nom: 'cou', parent: 'corps', p: [0, H - 0.05, L / 2 - 0.08] }, { nom: 'tete', parent: 'cou', p: [0, H + S.cou * (bovin ? 0.15 : 0.62), L / 2 + S.cou * (bovin ? 0.85 : 0.5)] }, { nom: 'queue', parent: 'corps', p: [0, H - 0.06, -L / 2] }];
  for (const [n, x, z] of [['avg', xp, zf], ['avd', -xp, zf], ['arg', xp, zr], ['ard', -xp, zr]]) { os.push({ nom: 'jambe_' + n, parent: 'corps', p: [x, H - hc, z] }, { nom: 'canon_' + n, parent: 'jambe_' + n, p: [x, hk, z] }); }
  const I = Object.fromEntries(os.map((o, i) => [o.nom, i])), B = (c, t, col, o, rx = 0) => boite(M, { c, t, col, os: I[o], rx });
  B([0, yc, 0], [W, hc, L], robe, 'corps'); B([0, yc + 0.02, zf - 0.1], [W * 1.06, hc * 1.08, L * 0.3], bovin ? clair : robe, 'corps'); B([0, yc + 0.03, zr + 0.12], [W * 1.08, hc * 1.1, L * 0.32], sombre, 'corps');
  const pc = os[I.cou].p, pt = os[I.tete].p, incl = Math.atan2(pt[2] - pc[2], pt[1] - pc[1]), lc = Math.hypot(pt[1] - pc[1], pt[2] - pc[2]);
  B([(pc[0] + pt[0]) / 2, (pc[1] + pt[1]) / 2 - 0.05, (pc[2] + pt[2]) / 2], [W * (bovin ? 0.7 : 0.42), lc + 0.22, hc * (bovin ? 0.9 : 0.7)], robe, 'cou', incl);
  const lt = S.tete, ht = lt * 0.42; B([0, pt[1] - 0.04, pt[2] + lt * 0.3], [W * (bovin ? 0.6 : 0.36), ht, lt * 0.72], robe, 'tete', 0.5); if (!lod) B([0, pt[1] - 0.2, pt[2] + lt * 0.62], [W * (bovin ? 0.5 : 0.28), ht * 0.72, lt * 0.36], bovin ? clair : sombre, 'tete', 0.5);
  if (!lod) for (const s of [-1, 1]) B([s * W * 0.14, pt[1] + ht * 0.55 + S.oreille / 2, pt[2] + 0.02], [0.06, S.oreille, 0.05], sombre, 'tete', -0.15);
  if (S.cornes) for (const s of [-1, 1]) { B([s * (W * 0.3 + 0.12), pt[1] + ht * 0.5, pt[2] + 0.06], [0.3, 0.07, 0.07], couleur(0xd8cdb4), 'tete'); if (!lod) B([s * (W * 0.3 + 0.27), pt[1] + ht * 0.5 + 0.1, pt[2] + 0.1], [0.07, 0.2, 0.07], couleur(0xd8cdb4), 'tete'); }
  if (!lod && !bovin) B([0, (pc[1] + pt[1]) / 2 + 0.1, (pc[2] + pt[2]) / 2 - 0.16], [0.07, lc + 0.1, 0.16], crin, 'cou', incl);
  const pq = os[I.queue].p; B([0, pq[1] - (bovin ? 0.4 : 0.36), pq[2] - 0.07], [bovin ? 0.06 : 0.13, bovin ? 0.8 : 0.72, bovin ? 0.06 : 0.12], crin, 'queue', -0.12);
  for (const n of ['avg', 'avd', 'arg', 'ard']) { const j = os[I['jambe_' + n]].p, k = os[I['canon_' + n]].p, ep = S.patte, ar = n.startsWith('ar'); B([j[0], (j[1] + k[1]) / 2, j[2]], [ep * (ar ? 1.35 : 1.2), hj + 0.04, ep * (ar ? 1.7 : 1.3)], robe, 'jambe_' + n);
    B([k[0], k[1] / 2 + (lod ? 0 : 0.04), k[2]], [ep * (S.fanons ? 1.2 : 0.82), k[1] - (lod ? 0 : 0.08), ep * (S.fanons ? 1.2 : 0.86)], S.fanons ? clair : sombre, 'canon_' + n); if (!lod) B([k[0], 0.045, k[2] + 0.015], [ep * 1.05, 0.09, ep * 1.2], sabot, 'canon_' + n); }
  const e = S.e, dos = H + 0.01, attaches = [{ nom: 'att_selle', os: 'corps', p: [0, dos, 0.05 * L], e }, { nom: 'att_cavalier', os: 'corps', p: [0, dos + 0.12 * e, 0.02 * L], e }, { nom: 'att_bat', os: 'corps', p: [0, dos, -0.02 * L], e }, { nom: 'att_sacoche_g', os: 'corps', p: [W / 2, dos - 0.16, -0.22 * L], e }, { nom: 'att_sacoche_d', os: 'corps', p: [-W / 2, dos - 0.16, -0.22 * L], e }, { nom: 'att_couverture', os: 'corps', p: [0, dos, -0.02 * L], e: e * (L / 1.55) }, { nom: 'att_harnais', os: 'corps', p: [0, yc + 0.02, L / 2 - 0.05], e: e * (W / 0.5) }, { nom: 'att_barde', os: 'corps', p: [0, yc, 0], e: e * (L / 1.55) }, { nom: 'att_bride', os: 'tete', p: [0, pt[1] - 0.06, pt[2] + lt * 0.34], e: (W * (bovin ? 0.6 : 0.36)) / 0.18 }];
  // Animations : rotations autour de X (pattes, encolure), de Z (queue) ; le corps monte et descend
  const anims = [], N = 12, cyc = (duree, f) => { const temps = [], P = {}; for (let i = 0; i <= N; i++) { const u = i / N; temps.push(+(u * duree).toFixed(4)); for (const [cible, prop, val] of f(u)) { (P[cible + '|' + prop] ||= []).push(val); } } return { temps, pistes: Object.entries(P).map(([k, v]) => [k.split('|')[0], k.split('|')[1], v]) }; }, s = (u, ph = 0) => Math.sin((u + ph) * 6.2832);
  const allure = (nom, duree, amp, flex, saut, diag) => anims.push({ nom, ...cyc(duree, (u) => { const out = [['corps', 'translation', [0, Math.abs(s(u * 2)) * saut, 0]], ['cou', 'rotation', qx(0.06 * s(u * 2) * (amp / 0.4))], ['queue', 'rotation', qz(0.12 * s(u))]]; for (const [n, ph] of [['avg', 0], ['avd', 0.5], ['arg', diag ? 0.5 : 0.25], ['ard', diag ? 0 : 0.75]]) { out.push(['jambe_' + n, 'rotation', qx(amp * s(u, ph))], ['canon_' + n, 'rotation', qx(flex * Math.max(0, s(u, ph + 0.25)))]); } return out; }) });
  anims.push({ nom: 'idle', ...cyc(ANIMATIONS.idle, (u) => [['cou', 'rotation', qx(0.04 * s(u))], ['tete', 'rotation', qx(0.05 * s(u, 0.2))], ['queue', 'rotation', qz(0.22 * s(u * 2))], ['corps', 'translation', [0, 0, 0]]]) });
  allure('walk', ANIMATIONS.walk, 0.38, 0.45, 0.018, false); allure('run', ANIMATIONS.run, 0.72, 0.85, 0.06, true);
  anims.push({ nom: 'graze', ...cyc(ANIMATIONS.graze, (u) => [['cou', 'rotation', qx((bovin ? 0.75 : 1.25) + 0.05 * s(u * 2))], ['tete', 'rotation', qx(0.25 + 0.08 * s(u * 3))], ['queue', 'rotation', qz(0.2 * s(u * 2))], ['corps', 'translation', [0, 0, 0]]]) });
  anims.push({ nom: 'rest', ...cyc(ANIMATIONS.rest, (u) => [['cou', 'rotation', qx(0.35 + 0.03 * s(u))], ['tete', 'rotation', qx(0.12)], ['queue', 'rotation', qz(0.08 * s(u))], ['jambe_arg', 'rotation', qx(0.18)], ['canon_arg', 'rotation', qx(0.5)], ['corps', 'translation', [0, -0.012, 0]]]) });
  for (const A of anims) for (const piste of A.pistes) if (piste[1] === 'translation') piste[2] = piste[2].map((v) => [v[0], v[1] + yc, v[2]]); /* une translation animée remplace celle du repos : on y remet la hauteur du corps */
  return { M, os, attaches, anims, nom: 'mt_' + id + (lod ? '_lod1' : ''), hauteur: +(pt[1] + ht * 0.55 + (lod ? 0 : S.oreille)).toFixed(3) };
}

// --- Harnachements : modelés à la taille de référence, l'origine au point d'attache
const cuir = couleur(0x5a3c26), cuirClair = couleur(0x8a6240), toile = couleur(0xb9a882), fer = couleur(0x6a6c70), bois = couleur(0x6a4a30), laine = couleur(0x7a2e2a), bleu = couleur(0x2e4660);
export const HARNAIS = {
  selle: (M) => { boite(M, { c: [0, 0.07, 0], t: [0.44, 0.1, 0.52], col: cuir }); boite(M, { c: [0, 0.17, 0.22], t: [0.3, 0.12, 0.08], col: cuirClair }); boite(M, { c: [0, 0.2, -0.24], t: [0.36, 0.16, 0.08], col: cuirClair }); for (const s of [-1, 1]) { boite(M, { c: [s * 0.3, -0.18, 0.04], t: [0.03, 0.5, 0.05], col: cuir }); boite(M, { c: [s * 0.31, -0.45, 0.04], t: [0.06, 0.05, 0.14], col: fer }); boite(M, { c: [s * 0.27, -0.06, 0], t: [0.04, 0.3, 0.4], col: cuir }); } boite(M, { c: [0, -0.3, 0.08], t: [0.56, 0.04, 0.07], col: cuir }); },
  bride: (M) => { boite(M, { c: [0, 0.02, 0.1], t: [0.2, 0.025, 0.03], col: cuir }); boite(M, { c: [0, 0.05, -0.1], t: [0.2, 0.025, 0.03], col: cuir }); for (const s of [-1, 1]) { boite(M, { c: [s * 0.095, 0.03, 0], t: [0.02, 0.03, 0.26], col: cuir }); boite(M, { c: [s * 0.1, -0.06, 0.12], t: [0.03, 0.05, 0.03], col: fer }); boite(M, { c: [s * 0.14, -0.14, -0.2], t: [0.02, 0.02, 0.66], col: cuir, rx: 0.35 }); } },
  sacoches: (M) => { boite(M, { c: [0.1, -0.12, 0], t: [0.2, 0.32, 0.36], col: cuirClair }); boite(M, { c: [0.1, 0.06, 0], t: [0.22, 0.06, 0.38], col: cuir }); boite(M, { c: [0.21, -0.1, 0], t: [0.02, 0.1, 0.06], col: fer }); },
  bat: (M) => { boite(M, { c: [0, 0.06, 0], t: [0.5, 0.08, 0.62], col: toile }); for (const z of [-0.24, 0.24]) { boite(M, { c: [0, 0.2, z], t: [0.62, 0.06, 0.06], col: bois }); for (const s of [-1, 1]) boite(M, { c: [s * 0.2, 0.14, z], t: [0.06, 0.2, 0.06], col: bois }); } for (const s of [-1, 1]) { boite(M, { c: [s * 0.42, -0.08, 0], t: [0.3, 0.42, 0.56], col: toile }); boite(M, { c: [s * 0.42, -0.08, 0.1], t: [0.32, 0.44, 0.04], col: cuir }); boite(M, { c: [s * 0.42, -0.08, -0.14], t: [0.32, 0.44, 0.04], col: cuir }); } boite(M, { c: [0, 0.32, 0], t: [0.4, 0.2, 0.5], col: cuirClair }); },
  couverture: (M) => { boite(M, { c: [0, 0.015, 0], t: [0.56, 0.03, 0.9], col: laine }); for (const s of [-1, 1]) { boite(M, { c: [s * 0.28, -0.17, 0], t: [0.03, 0.36, 0.9], col: laine }); boite(M, { c: [s * 0.285, -0.33, 0], t: [0.035, 0.04, 0.9], col: bleu }); } },
  harnais: (M) => { for (const s of [-1, 1]) boite(M, { c: [s * 0.2, 0.04, 0], t: [0.09, 0.56, 0.1], col: cuir, rx: 0.2 }); boite(M, { c: [0, 0.34, -0.03], t: [0.34, 0.1, 0.1], col: cuir }); boite(M, { c: [0, -0.24, 0.05], t: [0.34, 0.09, 0.1], col: cuir }); for (const s of [-1, 1]) { boite(M, { c: [s * 0.27, 0.02, -0.6], t: [0.03, 0.05, 1.2], col: cuir }); boite(M, { c: [s * 0.27, 0.3, 0.02], t: [0.04, 0.08, 0.04], col: fer }); } },
  barde: (M) => { boite(M, { c: [0, 0.02, 0.84], t: [0.66, 0.5, 0.06], col: cuir }); for (const s of [-1, 1]) { boite(M, { c: [s * 0.3, 0.0, 0.3], t: [0.04, 0.46, 0.9], col: cuir }); boite(M, { c: [s * 0.31, 0.05, -0.5], t: [0.04, 0.4, 0.5], col: cuirClair }); for (const z of [0.0, 0.3, 0.6]) boite(M, { c: [s * 0.325, 0.1, z], t: [0.02, 0.06, 0.06], col: fer }); } boite(M, { c: [0, 0.28, -0.55], t: [0.62, 0.04, 0.5], col: cuirClair }); },
};
// --- Véhicules : origine au sol, timon vers +Z (point d'attelage att_timon)
export const VEHICULES_3D = {
  charrette: (M) => { boite(M, { c: [0, 0.78, -0.2], t: [1.2, 0.1, 2.0], col: bois }); for (const s of [-1, 1]) { boite(M, { c: [s * 0.6, 1.02, -0.2], t: [0.06, 0.4, 2.0], col: bois }); roue(M, [s * 0.72, 0.55, -0.3], 0.55, 0.09, cuir); boite(M, { c: [s * 0.36, 0.72, 1.6], t: [0.07, 0.07, 1.8], col: bois }); } boite(M, { c: [0, 1.02, -1.2], t: [1.2, 0.4, 0.06], col: bois }); boite(M, { c: [0, 0.55, -0.3], t: [1.5, 0.08, 0.08], col: fer }); boite(M, { c: [0, 1.0, -0.4], t: [0.9, 0.36, 1.2], col: toile }); },
  chariot: (M) => { boite(M, { c: [0, 0.95, -0.9], t: [1.5, 0.12, 3.4], col: bois }); for (const s of [-1, 1]) { boite(M, { c: [s * 0.75, 1.25, -0.9], t: [0.07, 0.5, 3.4], col: bois }); for (const z of [0.35, -2.1]) roue(M, [s * 0.9, 0.62, z], z > 0 ? 0.5 : 0.62, 0.1, cuir); } for (const z of [0.35, -2.1]) boite(M, { c: [0, z > 0 ? 0.5 : 0.62, z], t: [1.9, 0.09, 0.09], col: fer }); for (const z of [0.5, -0.4, -1.3, -2.2]) { boite(M, { c: [0, 2.15, z], t: [1.5, 0.06, 0.06], col: bois }); for (const s of [-1, 1]) boite(M, { c: [s * 0.74, 1.8, z], t: [0.05, 0.7, 0.06], col: bois }); } boite(M, { c: [0, 2.2, -0.85], t: [1.56, 0.04, 2.9], col: toile }); for (const s of [-1, 1]) boite(M, { c: [s * 0.78, 1.85, -0.85], t: [0.03, 0.66, 2.9], col: toile }); boite(M, { c: [0, 0.8, 1.9], t: [0.09, 0.09, 2.4], col: bois }); boite(M, { c: [0, 1.5, 0.75], t: [1.3, 0.08, 0.4], col: bois }); },
  diligence: (M) => { boite(M, { c: [0, 1.5, -0.9], t: [1.5, 1.3, 2.4], col: couleur(0x3a2a22) }); boite(M, { c: [0, 2.2, -0.9], t: [1.62, 0.1, 2.56], col: cuir }); for (const s of [-1, 1]) { boite(M, { c: [s * 0.76, 1.7, -0.9], t: [0.03, 0.5, 0.8], col: couleur(0x20272e) }); for (const z of [0.3, -2.0]) roue(M, [s * 0.92, z > 0 ? 0.5 : 0.66, z], z > 0 ? 0.5 : 0.66, 0.1, cuir); } for (const z of [0.3, -2.0]) boite(M, { c: [0, z > 0 ? 0.5 : 0.66, z], t: [1.94, 0.09, 0.09], col: fer }); boite(M, { c: [0, 1.75, 0.55], t: [1.3, 0.1, 0.5], col: bois }); boite(M, { c: [0, 2.4, -1.2], t: [1.2, 0.3, 1.4], col: toile }); boite(M, { c: [0, 0.85, 1.9], t: [0.09, 0.09, 2.6], col: bois }); },
};
// --- Cavaliers : où et comment s'assoit chaque peuple (pour le moteur des personnages existant ; aucun modèle de cavalier
// n'est dupliqué). echelle : taille relative du personnage ; assise : hauteur du bassin au-dessus de att_cavalier.
export const CAVALIERS = { humain: { echelle: 1, assise: 0.02, cuisses: 0.95, genoux: -1.25, bras: -0.45 }, nain: { echelle: 0.78, assise: 0, cuisses: 1.05, genoux: -1.1, bras: -0.5 }, halfelin: { echelle: 0.63, assise: 0, cuisses: 1.05, genoux: -1.1, bras: -0.5 }, elfe: { echelle: 1.04, assise: 0.02, cuisses: 0.9, genoux: -1.25, bras: -0.42 } };

function generer(sortie, pack) {
  fs.mkdirSync(sortie, { recursive: true }); const catalogue = { version: 1, licence: 'CC0-1.0', unites: 'm', haut: 'Y', avant: '+Z', squelette: { equide: OS, bovin: OS }, attaches: ATTACHES, animations: ANIMATIONS, animaux: [], harnachements: [], vehicules: [], cavaliers: CAVALIERS };
  for (const id of Object.keys(ESPECES)) for (const lod of [0, 1]) { const A = animal(id, lod), r = ecrireGLB(path.join(sortie, A.nom + '.glb'), A); if (!lod) catalogue.animaux.push({ id, modele: A.nom, lod1: A.nom + '_lod1', famille: ESPECES[id].famille, garrot_m: ESPECES[id].garrot, hauteur_m: A.hauteur, echelle_attaches: ESPECES[id].e, triangles: r.triangles, os: OS.length }); else catalogue.animaux[catalogue.animaux.length - 1].triangles_lod1 = r.triangles; }
  for (const [k, f] of Object.entries(HARNAIS)) { const M = maillage(); f(M); const r = ecrireGLB(path.join(sortie, 'mt_' + k + '.glb'), { M, nom: 'mt_' + k }); catalogue.harnachements.push({ id: k, modele: 'mt_' + k, attache: { selle: 'att_selle', bride: 'att_bride', sacoches: 'att_sacoche_g (et att_sacoche_d, retourné)', bat: 'att_bat', couverture: 'att_couverture', harnais: 'att_harnais', barde: 'att_barde' }[k], triangles: r.triangles }); }
  for (const [k, f] of Object.entries(VEHICULES_3D)) { const M = maillage(); f(M); const r = ecrireGLB(path.join(sortie, 'mt_' + k + '.glb'), { M, nom: 'mt_' + k, attaches: [{ nom: 'att_timon', p: [0, 0.8, k === 'charrette' ? 2.5 : 3.1] }] }); catalogue.vehicules.push({ id: k, modele: 'mt_' + k, attache: 'att_timon', triangles: r.triangles }); }
  if (pack) { fs.mkdirSync(path.join(pack, 'models'), { recursive: true }); fs.mkdirSync(path.join(pack, 'data'), { recursive: true }); for (const f of fs.readdirSync(sortie)) if (/^mt_.*\.glb$/.test(f)) fs.copyFileSync(path.join(sortie, f), path.join(pack, 'models', f)); fs.writeFileSync(path.join(pack, 'data', 'catalogue.json'), JSON.stringify(catalogue, null, 1)); }
  return catalogue;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) { const [sortie, pack] = process.argv.slice(2); if (!sortie) { console.error('usage : node tools/generer-montures.mjs <dossier des modèles> [<dossier du pack>]'); process.exit(1); } const c = generer(sortie, pack); console.log(`${c.animaux.length} animaux (deux niveaux de détail), ${c.harnachements.length} harnachements, ${c.vehicules.length} véhicules`); }
export { generer };

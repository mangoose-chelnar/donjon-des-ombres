// Bâtiments vus de dehors, assemblés par modules : volumes rectangulaires ou ronds, étages (en
// encorbellement ou non), toits à deux pans, en pavillon, en appentis, coniques ou plats crénelés,
// cheminées, lucarnes, colombages, fenêtres et volets placés au hasard, portes, enseignes.
// La forme est tirée de l'identité du bâtiment : elle est toujours la même pour un bâtiment donné,
// et deux maisons voisines ne se ressemblent pas. Une fiche peut imposer `wall`, `roof`, `shape`.
//
// Repère local : centre de l'emprise au sol, la façade (porte) regarde vers +z.
import { fenetresEclairees } from './nuit.js';
import * as THREE from '../vendor/three.module.min.js';
import {marquerDetails,celluleArchitecture} from './rendu-architecture.js';
import { enrichirPlan, pansCroupes } from './architecture.js';

const rngOf = (str) => { let a = 2166136261; for (const c of str) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296; };
const pick = (R, l) => l[Math.floor(R() * l.length)];
const L = (o) => new THREE.MeshLambertMaterial(o);
const M = {}; let tex = null;
const mat = (key, make) => { if (!M[key]) { M[key] = make(); M[key].name = key; } return M[key]; }; /* le nom dit le rôle : r: toit, w: mur */
const PLASTER = { creme: 0xe8dcc0, ocre: 0xd9b877, rose: 0xdcbfae, blanc: 0xeeeae0, gris: 0xb9b2a4, sale: 0x8f8573 };
function wallMat(k) {
  if (k === 'pierre') return mat('w:pierre', () => L({ map: tex('stone', 2) }));
  if (k === 'brique') return mat('w:brique', () => L({ map: tex('cobble', 3), color: 0xb86a50 }));
  if (k === 'bois') return mat('w:bois', () => L({ map: tex('planks', 2), color: 0x9a7a58 }));
  return mat('w:' + k, () => L({ map: tex('plaster', 2), color: PLASTER[k] || PLASTER.creme }));
}
const roofMat = (k) => mat('r:' + k, () => L({ map: tex(k === 'chaume' ? 'path' : 'roof', 3), color: k === 'ardoise' ? 0x5c6672 : k === 'chaume' ? 0xc8ac62 : k === 'tuile_sombre' ? 0x9a7a70 : 0xffffff, side: THREE.DoubleSide }));
const T = () => mat('timber', () => L({ map: tex('planks', 1), color: 0x4c3a2c }));
const DOOR = () => mat('door', () => L({ map: tex('planks', 1), color: 0x5a4030 }));
const GLASS = () => mat('glass', () => L({ color: 0x20272e }));
// Fenêtres qui s'éclairent le soir. Quatre familles partagent chacune un matériau, dont la couleur suit l'heure
// (nuit.js : fenetresEclairees) : les couche-tôt, les veilleurs, l'auberge, et la lampe du corps de garde.
const FAMILLES_LUMIERE = { tot: 'ferme', tard: 'maison', auberge: 'tavern', veille: 'caserne' }, SOMBRE = new THREE.Color(0x20272e), CHAUD = new THREE.Color(0xf0b84e);
const LIT = (f) => mat('lit:' + f, () => new THREE.MeshBasicMaterial({ color: 0x20272e }));
// Lanterne de rue : un poteau et sa lampe, qui brûle du soir au matin (famille « veille »). Un seul maillage par pièce.
export function lanterneDeRue() { const g = new THREE.Group(), poteau = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), mat('lanterne:bois', () => L({ color: 0x4a3a2a }))), bras = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), mat('lanterne:bois', () => L({ color: 0x4a3a2a }))), lampe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), LIT('veille')); poteau.position.y = 1.3; bras.position.set(0.25, 2.5, 0); lampe.position.set(0.45, 2.3, 0); g.add(poteau, bras, lampe); return g; }
let usageLumiere = 'maison'; /* l'usage du bâtiment en cours de construction */
export function eclairerFenetres(heure, jour = 1) { for (const [f, usage] of Object.entries(FAMILLES_LUMIERE)) { const m = M['lit:' + f]; if (!m) continue; const e = fenetresEclairees(heure, usage), k = e > 0.3 ? 1 : e < 0.1 ? 0 : e / 0.3; /* une fenêtre est allumée ou éteinte : pas de lueur résiduelle sur toute une famille */ m.color.copy(SOMBRE).multiplyScalar(0.25 + 0.75 * jour).lerp(CHAUD, k); } }
const GOLD = () => mat('gold', () => new THREE.MeshBasicMaterial({ color: 0xe0b030 }));
const SHUT = [0x5a2a22, 0x2f4a3a, 0x3a4660, 0x6a5a30, 0x4a3a2a];
const shutter = (i) => mat('sh' + i, () => L({ color: SHUT[i] }));

function box(g, m, w, h, d, x, y, z, rz = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (rz) o.rotation.z = rz; g.add(o); return o; }
// Prisme de toit : faîtage le long de z, sommet décalé de `apex` (0 = deux pans égaux, ±w/2 = appentis)
function prism(w, d, h, apex = 0) {
  const a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [apex, h, -d / 2], dd = [-w / 2, 0, d / 2], e = [w / 2, 0, d / 2], f = [apex, h, d / 2], v = [], uv = [];
  const quad = (p, q, r, s) => { v.push(...p, ...q, ...r, ...p, ...r, ...s); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
  quad(a, dd, f, c); quad(e, b, c, f);
  v.push(...a, ...c, ...b, ...dd, ...e, ...f); uv.push(0, 0, 0.5, 1, 1, 0, 0, 0, 1, 0, 0.5, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
// Les quatre croupes se rejoignent sur un vrai faîtage (un point pour un pavillon carré).
function hipGeometry(w, d, h) {
  const v = [], uv = [];
  for (const f of pansCroupes(w,d,h)) for (let i=1;i<f.length-1;i++) {
    for (const p of [f[0], f[i+1], f[i]]) { v.push(...p); uv.push(p[0]/w+.5,p[2]/d+.5); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); geo.computeVertexNormals();
  return geo;
}
// Une matière par maillage : le moteur regroupe ensuite les géométries statiques par matériau.
function splitGable(geo, start, end) {
  const part = new THREE.BufferGeometry();
  for (const [name,attr] of Object.entries(geo.attributes))
    part.setAttribute(name,new THREE.BufferAttribute(attr.array.slice(start*attr.itemSize,end*attr.itemSize),attr.itemSize));
  return part;
}
function roof(g, v, x, y, z, W, D, R) {
  const rm = roofMat(v.roofMat), rh = v.rh || Math.min(W, D) * (0.42 + R() * 0.16) * (v.rhMul || 1);
  let o;
  if (v.roof === 'hip') { o = new THREE.Mesh(hipGeometry(W,D,rh), rm); o.position.set(x, y, z); }
  else if (v.roof === 'flat') { // terrasse crénelée
    box(g, wallMat(v.wall), W - 0.5, 0.3, D - 0.5, x, y + 0.15, z);
    for (let i = -W / 2 + 0.6; i <= W / 2 - 0.5; i += 1.7) for (const s of [-1, 1]) box(g, wallMat(v.wall), 0.9, 0.9, 0.5, x + i, y + 0.75, z + s * (D / 2 - 0.5));
    for (let i = -D / 2 + 0.6; i <= D / 2 - 0.5; i += 1.7) for (const s of [-1, 1]) box(g, wallMat(v.wall), 0.5, 0.9, 0.9, x + s * (W / 2 - 0.5), y + 0.75, z + i);
    return rh;
  } else {
    const across = v.ridge === 'x', w = across ? D : W, d = across ? W : D;
    const geo = prism(w,d,rh,v.roof === 'lean' ? (v.lean || 1)*w/2 : 0);
    if(across) geo.rotateY(Math.PI/2);
    o = new THREE.Mesh(splitGable(geo,0,12),rm); o.position.set(x,y,z);
    const end = new THREE.Mesh(splitGable(geo,12,18),wallMat(v.wall)); end.position.set(x,y,z); g.add(end);
    geo.dispose();
  }
  g.add(o);
  box(g, T(), W - 0.04, 0.1, D - 0.04, x, y - 0.03, z); /* sous-face de planches : ferme le raccord entre le haut du mur et le toit (on y voyait un liseré clair) */
  return rh;
}

// Fenêtres d'une façade : nombre, place et taille varient ; jamais deux façades pareilles
function windows(g, v, side, lo, hi, plane, y, R, ground) {
  const len = hi - lo, n = Math.max(1, Math.round(len / (v.wealth === 'poor' ? 3 : 2.3)));
  for (let i = 0; i < n; i++) {
    if (R() < (v.wealth === 'poor' ? 0.4 : 0.14)) continue;
    const p = lo + (i + 0.5) * len / n + (R() - 0.5) * 0.5;
    if (ground && side === 'f' && v.doorX != null && Math.abs(p - v.doorX) < (v.doorW || 1.3) / 2 + 0.7) continue;
    const shop = ground && side === 'f' && v.shop, ww = shop ? 1.5 : v.tall ? 0.8 : (0.65 + R() * 0.5) * (v.winW || 1), wh = v.tall ? v.sh * 0.5 : shop ? 1.2 : 0.85 + R() * 0.5, wy = y + v.sh * (v.tall ? 0.5 : 0.54) + (R() - 0.5) * 0.14;
    const zAxis = side === 'l' || side === 'r', out = side === 'f' || side === 'r' ? 1 : -1;
    const put = (m, w, h, t, off, along = 0) => (zAxis ? box(g, m, t, h, w, plane + out * off, wy, p + along) : box(g, m, w, h, t, p + along, wy, plane + out * off));
    put(T(), ww + 0.18, wh + 0.18, 0.08, 0.02);
    { const r = R(), u = usageLumiere; put(u === 'aucun' ? GLASS() : u === 'tavern' ? (r < 0.8 ? LIT('auberge') : GLASS()) : u === 'caserne' ? (r < 0.25 ? LIT('veille') : GLASS()) : r < 0.3 ? LIT('tot') : r < 0.5 ? LIT('tard') : GLASS(), ww, wh, 0.1, 0.03); } /* une maison sur deux a une fenêtre éclairée le soir ; l'auberge, presque toutes */
    if (v.shutters && R() < 0.6) { const sm = shutter(v.shutters - 1); put(sm, ww * 0.5, wh, 0.06, 0.04, ww * 0.78); put(sm, ww * 0.5, wh, 0.06, 0.04, -ww * 0.78); }
  }
}
// Colombage d'un étage : poteaux, sablières, potelets, et des croix de saint André dans certains pans
function frame(g, v, w, d, cz, y, R) {
  const t = 0.22, h = v.sh, f = cz + d / 2, bk = cz - d / 2, m = T();
  for (const sx of [-1, 1]) { box(g, m, t, h, t, v.x + sx * w / 2, y + h / 2, f); box(g, m, t, h, t, v.x + sx * w / 2, y + h / 2, bk); }
  for (const z of [f, bk]) { box(g, m, w + t, t, t * 0.8, v.x, y + h - t / 2, z); box(g, m, w + t, t * 0.7, t * 0.8, v.x, y + t / 2, z); }
  const bays = Math.max(1, Math.round(w / (v.pattern === 'serre' ? 1.1 : 1.9))), bw = w / bays;
  for (let i = 1; i < bays; i++) box(g, m, t * 0.7, h, d + 0.06, v.x - w / 2 + i * bw, y + h / 2, cz);
  if (v.pattern === 'croix') for (let i = 0; i < bays; i++) if (R() < 0.45) { const a = Math.atan2(h * 0.9, bw * 0.9) * (R() < 0.5 ? 1 : -1); box(g, m, Math.hypot(bw, h) * 0.86, t * 0.6, 0.05, v.x - w / 2 + (i + 0.5) * bw, y + h / 2, f + 0.03, a); }
  if (v.win.l || v.win.r) { for (const sx of [-1, 1]) box(g, m, t * 0.8, t, d + t, v.x + sx * w / 2, y + h - t / 2, cz); const sb = Math.max(1, Math.round(d / 2.2)); for (let i = 1; i < sb; i++) box(g, m, w + 0.06, h, t * 0.7, v.x, y + h / 2, cz - d / 2 + i * d / sb); }
}

function volume(g, v, R) {
  let d = v.d, cz = v.z;
  for (let s = 0; s < v.storeys; s++) {
    const ext = (v.jetty || 0) * s, y = s * v.sh, wall = s === 0 && v.base ? v.base : v.wall, timbered = v.timber && !(s === 0 && v.base);
    d = v.d + ext; cz = v.z + ext / 2;
    box(g, wallMat(wall), v.w, v.sh, d, v.x, y + v.sh / 2, cz);
    if (timbered) marquerDetails(g,()=>frame(g, v, v.w, d, cz, y, R));
    if (s && v.jetty) marquerDetails(g,()=>box(g, T(), v.w + 0.12, 0.24, 0.34, v.x, y, cz + d / 2 - 0.12)); // sablière saillante de l'encorbellement
    const x0 = v.x - v.w / 2 + 0.45, x1 = v.x + v.w / 2 - 0.45, z0 = cz - d / 2 + 0.45, z1 = cz + d / 2 - 0.45;
    if (v.win.f) marquerDetails(g,()=>windows(g, v, 'f', x0, x1, cz + d / 2, y, R, s === 0));
    if (v.win.b) marquerDetails(g,()=>windows(g, v, 'b', x0, x1, cz - d / 2, y, R, s === 0));
    if (v.win.l) marquerDetails(g,()=>windows(g, v, 'l', z0, z1, v.x - v.w / 2, y, R, s === 0));
    if (v.win.r) marquerDetails(g,()=>windows(g, v, 'r', z0, z1, v.x + v.w / 2, y, R, s === 0));
  }
  const top = v.storeys * v.sh, W = v.w + (v.roof === 'flat' ? 0 : 0.7), D = d + (v.roof === 'flat' ? 0 : 0.7);
  const rh = roof(g, v, v.x, top, cz, W, D, R);
  if (v.chimney) box(g, wallMat(v.chimney === true ? 'brique' : v.chimney), 0.75, rh * 0.75 + 1.2, 0.75, v.x + (R() < 0.5 ? -1 : 1) * v.w * 0.28, top + (rh * 0.75 + 1.2) / 2, cz - d * 0.15);
  if (v.dormers && v.ridge === 'x' && v.roof === 'gable') for (let i = 0, n = Math.max(1, Math.floor(v.w / 3.4)); i < n; i++) { // lucarnes sur le pan côté rue
    const x = v.x - v.w / 2 + (i + 0.5) * v.w / n, z = cz + D * 0.27, y = top + rh * 0.28;
    box(g, wallMat(v.wall), 1.1, 1, 1.1, x, y + 0.5, z); const p = new THREE.Mesh(prism(1.35, 1.3, 0.6), roofMat(v.roofMat)); p.position.set(x, y + 1, z); g.add(p);
    marquerDetails(g,()=>box(g, GLASS(), 0.6, 0.6, 0.06, x, y + 0.5, z + 0.56));
  }
  if (v.decor) {
    // Ventilation de la récolte ou claire-voie de stockage, impostes et traverses.
    const zf = v.z+v.d/2+0.395, yf = top+rh*.23, ww = Math.min(1.45,v.w*.22);
    box(g,T(),ww+.18,.78,.08,v.x,yf,zf);
    box(g,GLASS(),ww,.60,.10,v.x,yf,zf+.025);
    for(let i=1;i<=3;i++) box(g,T(),.08,.60,.12,v.x+ww*(i/4-.5),yf,zf+.03);
  }
  if (v.posts) for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, T(), 0.22, v.sh, 0.22, v.x + sx * (v.w / 2 - 0.15), v.sh / 2, v.z + sz * (v.d / 2 - 0.15)); // auvent sur poteaux
}
function round(g, v, R) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(v.r, v.r * 1.04, v.h, 14), wallMat(v.wall)); o.position.set(v.x, v.h / 2, v.z); g.add(o);
  if (v.roof === 'flat') { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; const m = box(g, wallMat(v.wall), 0.8, 0.9, 0.5, v.x + Math.sin(a) * (v.r - 0.2), v.h + 0.45, v.z + Math.cos(a) * (v.r - 0.2)); m.rotation.y = a; } }
  else { const c = new THREE.Mesh(new THREE.ConeGeometry(v.r + 0.45, v.rh || v.r * 1.5, 14), roofMat(v.roofMat)); c.position.set(v.x, v.h + (v.rh || v.r * 1.5) / 2, v.z); g.add(c); }
  for (let y = 2; y < v.h - 0.8; y += 2.9) { const a = R() * 6.28; const w = box(g, GLASS(), 0.3, 0.8, 0.12, v.x + Math.sin(a) * v.r, y, v.z + Math.cos(a) * v.r); w.rotation.y = a; w.userData.archDetail=true; } // meurtrières
}

// --------------------------------------------------------------------------- Architectures régionales
// Chaque pays du Stirland bâtit à sa façon : matériaux des murs, couleur des enduits, couverture,
// pente des toits, formes préférées, colombage, volets. Une extension peut ajouter une entrée ici
// (export ARCH) ; un lieu ou un bâtiment peut imposer la sienne par `arch`.
//   plaster : enduits possibles · stone, brick, wood : part des murs de pierre, de brique, de planches
//   roofs : couvertures · shapes : formes des maisons isolées · rh : pente des toits (1 = normale)
//   jetty : part des maisons de village à étage en saillie · hip : part des toits à quatre pans
//   shut : part des maisons à volets · shutCols : couleurs de volets · win : largeur des fenêtres
//   stilts : maisons sur pilotis
export const ARCH = {
  centre: { composed: 0.65, label: 'Stirland central', plaster: ['creme', 'ocre', 'rose', 'blanc', 'gris'], stone: 0.14, wood: 0.1, roofs: ['chaume', 'tuile', 'tuile', 'chaume'], shapes: ['simple', 'simple', 'l', 'l', 'annexe', 'tourelle', 'longere'], rh: 1, patterns: ['grille', 'croix', 'croix', 'serre'], shut: 0.6 },
  ouest: { composed: 0.65, label: 'Grande Forêt, marches du Reikland', plaster: ['blanc', 'creme', 'blanc'], stone: 0.05, wood: 0.05, roofs: ['tuile', 'tuile', 'tuile_sombre'], shapes: ['simple', 'l', 'l', 'annexe', 'simple'], rh: 1.4, jetty: 0.65, patterns: ['serre', 'croix', 'serre'], shut: 0.7 },
  stir: { composed: 0.72, label: 'Vallée du Stir, pays de vigne', plaster: ['blanc', 'blanc', 'blanc', 'creme'], stone: 0.1, wood: 0.03, roofs: ['tuile', 'tuile'], shapes: ['simple', 'l', 'annexe', 'simple', 'tourelle'], rh: 1, patterns: ['grille', 'croix'], shut: 0.9, shutCols: [1, 1, 0] },
  collines: { composed: 0.42, label: 'Stirhügel et Collines Hantées', plaster: ['gris', 'creme'], stone: 0.78, wood: 0.04, roofs: ['ardoise', 'ardoise', 'chaume'], shapes: ['longere', 'simple', 'longere', 'l', 'tourelle'], rh: 0.75, patterns: ['grille'], shut: 0.3, win: 0.75 },
  sud: { composed: 0.62, label: "Plaines de l'Aver, lisière du Moot", plaster: ['ocre', 'ocre', 'rose', 'creme'], stone: 0.04, brick: 0.3, wood: 0.05, roofs: ['chaume', 'chaume', 'tuile'], shapes: ['longere', 'simple', 'l', 'tourelle', 'tourelle', 'annexe'], rh: 1.1, hip: 0.55, patterns: ['grille', 'croix'], shut: 0.5 },
  est: { composed: 0.48, label: 'Marches de Sylvanie', plaster: ['sale', 'gris', 'sale'], stone: 0.15, wood: 0.4, roofs: ['tuile_sombre', 'ardoise', 'tuile_sombre'], shapes: ['simple', 'simple', 'l', 'annexe'], rh: 1.6, jetty: 0.35, patterns: ['serre', 'grille'], shut: 0.12, win: 0.65 },
  marais: { composed: 0, label: 'Marais', plaster: ['sale', 'gris'], stone: 0, wood: 0.82, roofs: ['chaume', 'chaume', 'tuile_sombre'], shapes: ['simple', 'longere', 'annexe', 'simple'], rh: 1.25, patterns: ['grille'], shut: 0.08, stilts: true },
};

// --------------------------------------------------------------------------- Formes
function plan(b, F, Dp, R, A) {
  const use = b.use || (b.kind === 'temple' ? 'temple' : 'house'), wealth = b.wealth || 'mid', storeys = Math.max(1, (b.floors ?? 0) + 1), sgn = R() < 0.5 ? 1 : -1;
  const plaster = wealth === 'poor' && R() < 0.6 ? pick(R, ['sale', 'gris']) : pick(R, A.plaster);
  const t = R(), wall = b.wall || (use === 'forge' ? 'pierre' : use === 'stable' ? 'bois' : wealth === 'rich' ? pick(R, ['pierre', A.brick ? 'brique' : 'pierre', 'brique', plaster, plaster]) : t < (b.stone ?? A.stone) ? 'pierre' : t < (b.stone ?? A.stone) + (A.brick || 0) ? 'brique' : t < (b.stone ?? A.stone) + (A.brick || 0) + (A.wood || 0) ? 'bois' : plaster);
  const town = (list) => { const l = list.filter((r) => r !== 'chaume' || wealth === 'poor'); return l.length ? l : ['tuile']; }; // pas de chaume en ville, sauf chez les pauvres
  const base = { x: 0, z: 0, w: F, d: Dp, storeys, sh: b.sh ?? (wealth === 'poor' ? 2.5 : wealth === 'rich' ? 3 : 2.75), wall, timber: !!PLASTER[wall], pattern: pick(R, A.patterns), wealth, winW: A.win || 1, rhMul: A.rh || 1,
    roof: 'gable', ridge: F >= Dp ? 'x' : 'z', roofMat: b.roof || (b.row ? (wealth === 'rich' && R() < 0.5 ? 'ardoise' : pick(R, town(A.roofs))) : pick(R, A.roofs)),
    win: { f: true, b: true, l: !b.row, r: !b.row }, shutters: wealth !== 'poor' && R() < A.shut ? 1 + (A.shutCols ? pick(R, A.shutCols) : Math.floor(R() * SHUT.length)) : 0, chimney: R() < 0.7, doorX: 0, shop: use === 'shop' };
  const V = [], Rd = [];
  let door = { x: 0, z: Dp / 2, w: use === 'stable' ? 2.5 : 1.3, h: use === 'stable' ? 2.6 : 2.2 };
  const shape = b.shape || (b.kind === 'palace' ? 'u' : b.kind === 'keep' ? 'keep' : use === 'temple' ? 'temple' : b.row ? 'row' : use === 'forge' ? 'forge' : use === 'tavern' ? 'l' : pick(R, A.shapes));
  if (!b.row && storeys >= 2 && R() < (A.jetty || 0)) base.jetty = 0.34; // étage en saillie, à la mode du pays
  if (!b.row && R() < (A.hip || 0)) base.roof = 'hip';
  if (shape === 'row') { // maison de ville, mitoyenne : pignon ou gouttereau sur rue, étages en saillie
    const yard = wealth === 'rich' ? 0 : R() < 0.45 ? 1 + R() : 0, dx = (R() - 0.5) * Math.max(0, F - 2.4);
    V.push({ ...base, z: yard / 2, d: Dp - yard, doorX: dx, ridge: R() < 0.55 ? 'z' : 'x', dormers: R() < 0.6, jetty: wealth === 'poor' ? 0.42 + R() * 0.12 : wealth === 'mid' ? (R() < 0.45 + (A.jetty || 0) * 0.5 ? 0.32 : 0) : 0, base: wealth === 'rich' && PLASTER[wall] && R() < 0.6 ? 'pierre' : null, rh: (0.5 + R() * 0.35) * Math.min(F, 6) * (A.rh || 1) });
    door.x = dx;
  } else if (shape === 'l') { // corps sur rue et aile en retour
    V.push({ ...base, z: Dp * 0.15, d: Dp * 0.7 }, { ...base, x: sgn * F * 0.22, z: -Dp * 0.32, w: F * 0.55, d: Dp * 0.36, storeys: Math.max(1, storeys - (R() < 0.5 ? 1 : 0)), ridge: 'z', win: { f: false, b: true, l: true, r: true }, chimney: false, doorX: null });
  } else if (shape === 'annexe') { // maison et appentis de planches
    V.push({ ...base, x: -sgn * F * 0.12, w: F * 0.76, doorX: -sgn * F * 0.12 }, { ...base, x: sgn * F * 0.38, z: -Dp * 0.1, w: F * 0.24, d: Dp * 0.7, storeys: 1, sh: 2.2, wall: 'bois', timber: false, roof: 'lean', ridge: 'z', lean: -sgn, rh: 1.1, chimney: false, shutters: 0, doorX: null, win: { f: R() < 0.5, b: false, l: false, r: false } });
    door.x = -sgn * F * 0.12;
  } else if (shape === 'tourelle') { // maison flanquée d'une tourelle ronde
    V.push({ ...base });
    Rd.push({ x: sgn * (F / 2 - 1.3), z: -Dp / 2 + 1.3, r: 1.5, h: storeys * base.sh + 1.6, wall: 'pierre', roofMat: base.roofMat === 'chaume' ? 'tuile' : base.roofMat });
  } else if (shape === 'longere') { // longue maison basse, toit de chaume à quatre pans
    V.push({ ...base, storeys: 1, sh: b.sh ?? 2.6, roof: 'hip', roofMat: b.roof || 'chaume', rh: Math.min(F, Dp) * 0.6 });
  } else if (shape === 'forge') { // atelier de pierre, grosse cheminée, auvent ouvert
    V.push({ ...base, x: -sgn * F * 0.14, w: F * 0.72, wall: 'pierre', timber: false, chimney: 'pierre', doorX: -sgn * F * 0.14 }, { ...base, x: sgn * F * 0.36, z: Dp * 0.1, w: F * 0.28, d: Dp * 0.6, storeys: 1, sh: 2.6, wall: 'bois', timber: false, roof: 'lean', ridge: 'z', lean: -sgn, rh: 1, chimney: false, posts: true, open: true, doorX: null, win: { f: false, b: false, l: false, r: false } });
    door.x = -sgn * F * 0.14;
  } else if (shape === 'temple') { // nef, clocher carré en façade, abside ronde au chevet
    const r = Math.min((F - 4.6) / 2 - 0.2, 3.2), nx = sgn * 2.2;
    V.push({ ...base, x: nx, z: r / 2, w: F - 4.6, d: Dp - r, storeys: 1, sh: b.h || 6, wall: 'pierre', timber: false, ridge: 'z', roofMat: b.roof || 'tuile', tall: true, shutters: 0, chimney: false, doorX: nx, rh: 3.6 },
      { ...base, x: -sgn * (F / 2 - 2.1), z: Dp / 2 - 2.1, w: 4, d: 4, storeys: 4, sh: 3.3, wall: 'pierre', timber: false, roof: 'hip', rh: 5, roofMat: b.roof || 'tuile', shutters: 0, chimney: false, doorX: null, win: { f: true, b: false, l: true, r: true } });
    Rd.push({ x: nx, z: -Dp / 2 + r, r, h: (b.h || 6) * 0.8, wall: 'pierre', roofMat: b.roof || 'tuile', rh: r * 0.9 });
    door = { x: nx, z: Dp / 2, w: 1.7, h: 2.8, emblem: true };
  } else if (shape === 'u') { // palais ou manoir : corps de logis au fond, deux ailes, cour d'honneur, tours d'angle
    const ww = Math.min(9, F * 0.22), cd = Dp * 0.5, w2 = b.wall || pick(R, ['pierre', 'brique', 'pierre']), st = Math.max(2, storeys), tw = Math.min(2.6, ww * 0.34);
    const p = { ...base, wall: w2, timber: false, sh: 3.3, roofMat: b.roof || 'ardoise', shutters: 0, chimney: true, wealth: 'rich' };
    V.push({ ...p, z: -Dp / 2 + cd / 2, d: cd, storeys: st, roof: 'hip', rh: 4.5 });
    for (const s of [-1, 1]) V.push({ ...p, x: s * (F / 2 - ww / 2), z: cd / 2, w: ww, d: Dp - cd, storeys: Math.max(1, st - 1), ridge: 'z', doorX: null, win: { f: true, b: false, l: true, r: true } });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) Rd.push({ x: sx * (F / 2 - tw * 0.4), z: sz * (Dp / 2 - tw * 0.4), r: tw, h: st * 3.3 + 2.2, wall: w2, roofMat: p.roofMat, rh: tw * 2 });
    door = { x: 0, z: -Dp / 2 + cd, w: 2.2, h: 3, emblem: true };
  } else if (shape === 'keep') { // donjon : tour carrée crénelée, tourelle d'escalier
    V.push({ ...base, storeys: Math.max(3, storeys), sh: 3.5, wall: 'pierre', timber: false, roof: 'flat', shutters: 0, chimney: false, wealth: 'poor' });
    Rd.push({ x: sgn * (F / 2 - 0.6), z: -Dp / 2 + 0.6, r: 1.9, h: Math.max(3, storeys) * 3.5 + 3, wall: 'pierre', roof: 'flat' });
    door = { x: 0, z: Dp / 2, w: 1.6, h: 2.6 };
  } else V.push({ ...base });
  for (const v of V) if (v.doorX != null) v.doorW = door.w;
  if (b.etat === 'delabre' || b.etat === 'abandonne') for (const v of V) { if (PLASTER[v.wall]) v.wall = 'sale'; v.shutters = 0; if (b.etat === 'abandonne') v.chimney = false; } /* maison mal tenue : enduit sali, plus de volets ; abandonnée : plus de feu */
  return { V, Rd, door, use };
}

// --------------------------------------------------------------------------- Enseignes
const ICONS = {
  tavern(c) { c.fillRect(34, 30, 44, 46); c.clearRect(40, 36, 32, 34); c.fillRect(40, 44, 32, 26); c.lineWidth = 7; c.beginPath(); c.arc(82, 52, 13, -1.3, 1.3); c.stroke(); c.fillStyle = '#f4ecd0'; c.fillRect(38, 22, 36, 12); },
  shop(c) { c.lineWidth = 5; c.beginPath(); c.moveTo(64, 18); c.lineTo(64, 78); c.moveTo(28, 30); c.lineTo(100, 30); c.stroke(); for (const x of [28, 100]) { c.beginPath(); c.moveTo(x, 30); c.lineTo(x - 14, 58); c.lineTo(x + 14, 58); c.closePath(); c.stroke(); c.beginPath(); c.arc(x, 58, 14, 0, Math.PI); c.fill(); } },
  forge(c) { c.fillRect(30, 50, 62, 12); c.fillRect(48, 62, 26, 10); c.fillRect(38, 72, 46, 8); c.beginPath(); c.moveTo(92, 50); c.lineTo(112, 54); c.lineTo(92, 62); c.fill(); c.save(); c.translate(60, 30); c.rotate(-0.6); c.fillRect(-4, -6, 8, 34); c.fillRect(-14, -16, 28, 13); c.restore(); },
  stable(c) { c.lineWidth = 11; c.beginPath(); c.arc(64, 46, 26, Math.PI * 0.85, Math.PI * 2.15); c.stroke(); },
  mill(c) { c.lineWidth = 4; for (let k = 0; k < 3; k++) { const x = 44 + k * 20; c.beginPath(); c.moveTo(x, 82); c.lineTo(x, 26); c.stroke(); for (let y = 30; y < 62; y += 9) { c.beginPath(); c.ellipse(x - 6, y, 6, 3, 0.6, 0, 7); c.ellipse(x + 6, y, 6, 3, -0.6, 0, 7); c.fill(); } } },
};
function canvasMat(key, w, h, draw) {
  return mat(key, () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return L({ map: t, side: THREE.DoubleSide }); });
}
function sign(g, use, name, door, R) {
  const z = door.z;
  if (typeof document === 'undefined') return; /* hors du jeu (contrôles, export) : pas d'enseigne peinte */
  if (ICONS[use]) { // enseigne pendue à une potence, perpendiculaire à la rue
    const sx = door.x + (R() < 0.5 ? -1 : 1) * (door.w / 2 + 0.7), col = pick(R, ['#7a2a20', '#274a36', '#2c3e5c', '#5a4a1c']);
    box(g, T(), 0.1, 0.1, 1.2, sx, 3.25, z + 0.6); box(g, T(), 0.08, 0.5, 0.08, sx, 3.0, z + 0.25, 0);
    const m = canvasMat('sign:' + use + col, 128, 96, (c) => { c.fillStyle = '#d8c79a'; c.fillRect(0, 0, 128, 96); c.strokeStyle = col; c.lineWidth = 8; c.strokeRect(4, 4, 120, 88); c.fillStyle = col; c.strokeStyle = col; ICONS[use](c); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.72), m); p.rotation.y = Math.PI / 2; p.position.set(sx, 2.78, z + 0.72); g.add(p);
  }
  if (name && use !== 'house') { // nom peint au-dessus de la porte
    const w = Math.min(3.2, Math.max(1.6, name.length * 0.16));
    const m = canvasMat('name:' + name, 512, 64, (c) => { c.fillStyle = '#3a2a1c'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#e8d8a8'; c.font = 'bold 34px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 256, 34, 490); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 8), m); p.position.set(door.x, door.h + 0.42, z + 0.09); g.add(p);
  }
}

// Construit le bâtiment dans `group`. Renvoie la porte, le point d'entrée devant elle, et les emprises au sol.
function prepareBuilding(env, b, legacy = false) {
  const R = rngOf(b.graine ?? `${b.id || ''}:${Math.round(b.x)}:${Math.round(b.z)}:${b.use || b.kind}`), /* b.graine : pour un bâtiment dont les coordonnées locales changent (sites isolés) */ side = b.door || 's', along = side === 's' || side === 'n';
  // b.rot : orientation libre (la façade regarde vers (sin rot, cos rot)) ; alors w est la façade et d la profondeur
  const free = b.rot != null, F = free || along ? b.w : b.d, Dp = free || along ? b.d : b.w, turn = free ? b.rot : { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side];
  const A = ARCH[b.arch] || ARCH[env.arch] || ARCH.centre;
  const old = plan(b,F,Dp,R,A);
  return { ...(!legacy ? enrichirPlan(b,F,Dp,A,old) : old), R, turn, A, F, Dp };
}
// Plan sans WebGL ni textures : utile à un catalogue, à l'export et aux validations.
export function describeBuilding(b, arch, { legacy = false } = {}) {
  const {R,A,...p}=prepareBuilding({arch},b,legacy);
  return p;
}
export function buildBuilding(env, b) {
  tex = env.tex;
  const { V, Rd, door, use, R, turn, A } = prepareBuilding(env,b), g = new THREE.Group();
  usageLumiere = b.etat === 'abandonne' || b.etat === 'delabre' ? 'aucun' : use === 'tavern' || b.use === 'tavern' ? 'tavern' : b.kind === 'keep' || use === 'keep' || use === 'guard' || use === 'barracks' ? 'caserne' : 'maison';
  const lift = A.stilts && !b.row && !['palace', 'keep', 'temple'].includes(b.kind) ? 1.1 : 0; // marais : maison sur pilotis
  for (const v of V) volume(g, v, R);
  for (const r of Rd) round(g, r, R);
  box(g, DOOR(), door.w, door.h, 0.16, door.x, door.h / 2, door.z + 0.05);
  box(g, T(), door.w + 0.3, 0.2, 0.2, door.x, door.h + 0.1, door.z + 0.06);
  if (V[0]?.decor) {
    const zf=door.z+.15;
    for(const dy of [.4,door.h-.4]) box(g,T(),door.w-.07,.13,.09,door.x,dy,zf);
    box(g,T(),.10,door.h,.09,door.x,door.h/2,zf);
    for(const sx of [-1,1]) box(g,T(),.13,door.h,.09,door.x+sx*(door.w*.5-.08),door.h/2,zf);
  }
  box(g, wallMat('pierre'), door.w + 0.6, 1.36, 0.7, door.x, -0.52, door.z + 0.4); // seuil : il descend dans le sol, pour ne jamais flotter quand le terrain baisse devant la porte
  if (b.etat === 'abandonne') for (const [dy, rz] of [[0.75, 0.32], [1.45, -0.28]]) box(g, T(), door.w + 0.5, 0.16, 0.07, door.x, dy, door.z + 0.2, rz); // maison abandonnée : deux planches clouées en travers de la porte
  if (door.emblem) { box(g, GOLD(), 0.26, 1.9, 0.12, door.x, door.h + 2, door.z + 0.1); box(g, GOLD(), 1.1, 0.5, 0.14, door.x, door.h + 2.9, door.z + 0.1); } // marteau de Sigmar, ou armes du seigneur
  // Coursive : galerie de bois à l'étage, sur l'arrière, avec son escalier (auberges, maisons de ville aisées)
  const v0 = V[0], surfs = []; let stairAt = null;
  if (v0 && v0.storeys >= 2 && !v0.open && b.kind === 'house' && (b.coursive ?? (use === 'tavern' || (b.row && b.wealth !== 'poor' && R() < 0.3)))) {
    const gw = v0.w * 0.94, z0 = v0.z - v0.d / 2, y = v0.sh, zc = z0 - 0.8; // galerie de 1,6 m : on y circule
    box(g, T(), gw, 0.12, 1.6, v0.x, y, zc);                                         // plancher
    box(g, T(), gw, 0.09, 0.09, v0.x, y + 0.95, zc - 0.75);                          // main courante
    for (let x = -gw / 2 + 0.06; x <= gw / 2; x += 0.55) box(g, T(), 0.06, 0.9, 0.06, v0.x + x, y + 0.5, zc - 0.75);
    for (const fx of [-0.5, 0, 0.5]) { box(g, T(), 0.16, y + 2.3, 0.16, v0.x + fx * (gw - 0.2), (y + 2.3) / 2, zc - 0.72); }  // poteaux, jusqu'à l'auvent
    box(g, T(), gw + 0.3, 0.1, 1.9, v0.x, y + 2.35, zc - 0.05, 0);                    // auvent
    // escalier extérieur, le long du bout de la galerie : il monte vers le mur et débouche sur le plancher
    const n = Math.ceil(y / 0.28), sx = v0.x - gw / 2 - 0.5, zTop = zc - 0.2;
    for (let k = 0; k < n; k++) box(g, T(), 1.0, 0.1, 0.3, sx, (k + 1) * y / n - 0.05, zTop - (n - 1 - k) * 0.3);
    box(g, T(), 1.0, 0.12, 1.0, sx, y, zc + 0.3);                                     // palier, de plain-pied avec la galerie
    { const zLow = zTop - (n - 1) * 0.3 - 0.3; // surfaces où l'on marche : la volée de marches, puis le palier et la galerie
      surfs.push({ x: sx, z: (zLow + zTop) / 2, hw: 0.55, hd: (zTop - zLow) / 2, y0: 0, y1: y + 0.06 }, { x: v0.x - 0.5, z: zc, hw: gw / 2 + 0.55, hd: 0.82, y0: y + 0.06, y1: y + 0.06 });
      stairAt = { x: v0.x, z: zc, y: y + 0.06 }; } // la porte de l'étage s'ouvre sur la galerie
  }
  marquerDetails(g,()=>sign(g, b.dep ? 'house' : use, b.sign, door, R)); // une remise n'a pas d'enseigne
  if (lift) { // pilotis sous chaque angle, et quelques marches devant la porte
    for (const v of V) for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, T(), 0.26, lift + 0.1, 0.26, v.x + sx * (v.w / 2 - 0.25), -lift / 2, v.z + sz * (v.d / 2 - 0.25));
    for (let k = 0; k < 4; k++) box(g, T(), door.w + 0.5, 0.14, 0.42, door.x, -lift + 0.14 + k * 0.27, door.z + 1.95 - k * 0.42);
  }
  g.position.set(b.x, env.y + lift, b.z); g.rotation.y = turn; g.updateMatrix();
  for (const o of [...g.children]) { o.applyMatrix4(g.matrix);o.userData.archOwner=true;o.userData.archCell=celluleArchitecture(b.x,b.z); env.group.add(o); }
  const c = Math.cos(turn), s = Math.sin(turn), W = (x, z) => ({ x: b.x + x * c + z * s, z: b.z - x * s + z * c });
  // emprises au sol, orientées comme le bâtiment : { x, z, hw, hd, rot }
  const boxes = [...V.filter((v) => !v.open).map((v) => ({ x: v.x, z: v.z, w: v.w, d: v.d })), ...Rd.map((r) => ({ x: r.x, z: r.z, w: r.r * 2, d: r.r * 2 }))].map((v) => { const p = W(v.x, v.z); return { x: p.x, z: p.z, hw: v.w / 2 + 0.2, hd: v.d / 2 + 0.2, rot: turn }; });
  return { door: W(door.x, door.z), out: W(door.x, door.z + 1.4), boxes, stair: stairAt ? { ...W(stairAt.x, stairAt.z), y: env.y + lift + stairAt.y } : null,
    surfaces: surfs.map((q) => ({ ...W(q.x, q.z), hw: q.hw, hd: q.hd, rot: turn, y0: env.y + lift + q.y0, y1: env.y + lift + q.y1 })) }; // y0 au bord arrière (local −z), y1 au bord avant
}

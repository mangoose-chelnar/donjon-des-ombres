// Modèles 3D (glTF) et « acteurs » : un acteur est un monstre ou un PNJ affiché soit par un
// modèle animé (art.kind === 'model'), soit par un sprite dessiné (art.kind 'humanoid' ou 'beast').
// Le jeu ne manipule que l'interface commune : obj, pose(), face(), update(), die().
import * as THREE from '../vendor/three.module.min.js';
import { textureImposteur } from './rendu-vegetation.js';
import { creerPersonnage } from './personnages.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { clone as cloneSkinned } from '../vendor/SkeletonUtils.js';
import { monsterFrames } from './art.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const cache = {};
const low = (n) => String(n).toLowerCase(); // les fichiers sont en minuscules, les noms dans les données sont libres
const loader = new GLTFLoader();

// Certains hébergeurs ne servent pas les fichiers .glb. S'il existe, assets/models/pack.json
// (produit par tools/pack-models.mjs : { nom: glb en base64 }) est utilisé à leur place.
let pack;
async function getPack() {
  if (pack === undefined && globalThis.__DDO_ASSETS?.pack) pack = Promise.resolve(globalThis.__DDO_ASSETS.pack);
  if (pack === undefined) { const get = (f) => fetch('assets/models/' + f).then((r) => (r.ok ? r.json() : null)).catch(() => null); pack = Promise.all([get('pack.json'), get('pack-veg.json'), get('pack-veg2.json'), get('pack-pv.json'), get('pack-pnj.json'), get('pack-creatures.json'), get('pack-creatures2.json')]).then((ps) => (ps.some(Boolean) ? Object.assign({}, ...ps.filter(Boolean)) : null)); } // deux fichiers : modèles et végétation
  return pack;
}

// Charge les modèles nommés (assets/models/<nom>.glb). Un modèle absent est signalé puis ignoré.
export async function preloadModels(names, onProgress) {
  const list = [...new Set(names.filter(Boolean).map(low))].filter((n) => !cache[n] && !BUILTIN[n]);
  let done = 0;
  for (const n of list) { // un par un : moins de mémoire en pointe que tout en parallèle
    try {
      const p = await getPack(), packed = p?.[n];
      const g = packed ? await loader.parseAsync(decode(packed), '') : await loader.loadAsync(`assets/models/${n}.glb`);
      if (packed) delete p[n];
      const box = new THREE.Box3().setFromObject(g.scene);
      g.scene.traverse((o) => { if (o.isMesh) o.frustumCulled = !o.isSkinnedMesh; });
      // Les modèles d'un même kit embarquent chacun leur copie de la même texture : on n'en garde qu'une en mémoire
      g.scene.traverse((o) => { for (const mt of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) { const t = mt.map; if (!t?.name || !/^T_Trim|ff_tavern/i.test(t.name)) continue; const k = t.name + ':' + (t.image?.width || 0); if (shared[k] && shared[k] !== t) { mt.map = shared[k]; t.dispose(); } else shared[k] = t; } });
      cache[n] = { scene: g.scene, clips: g.animations, height: box.max.y - Math.min(0, box.min.y) || 1, box };
    } catch (e) { console.warn('Modèle introuvable :', n, e.message); }
    onProgress?.(++done, list.length);
  }
}
function decode(b64) {
  const bin = atob(b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
const shared = {};
// Géométrie d'un modèle statique, toutes pièces fondues en une seule (pour l'instancier par milliers : arbres, buissons)
const geoCache = {};
export function modelGeometry(name) {
  const n = low(name); if (geoCache[n] !== undefined) return geoCache[n];
  const c = cache[n]; if (!c) return (geoCache[n] = null);
  const parts = []; c.scene.updateMatrixWorld(true);
  c.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); parts.push(g.index ? g.toNonIndexed() : g); });
  return (geoCache[n] = parts.length ? mergeGeometries(parts) : null);
}
// Image d'un modèle vu de face, pour le montrer au loin sur deux plans croisés (4 triangles au lieu de plusieurs
// centaines). Elle est dessinée à partir de la géométrie elle-même, triangle par triangle : même silhouette, mêmes
// couleurs que le modèle. Renvoie { tex, w, h } en mètres, ou null.
const impCache = {};
// Accorde le modèle simplifié d'un arbre à son modèle détaillé : même hauteur, même largeur, même pied, même axe, mêmes
// teintes en moyenne. Sans cela, le passage de l'un à l'autre se voit quel que soit le réglage des distances (sur 80
// paires, 43 différaient en hauteur de plus de 6 %). Fait une seule fois, avant que l'image lointaine en soit tirée.
const accordes = new Set();
export function accorderModeles(nomSimple, nomDetaille) { const ns = low(nomSimple); if (accordes.has(ns)) return; accordes.add(ns); const lo = modelGeometry(nomSimple), hi = modelGeometry(nomDetaille); if (!lo || !hi) return;
  const mesure = (g) => { g.computeBoundingBox(); const b = g.boundingBox, C = g.attributes.color; let r = 0, v = 0, bl = 0; if (C) for (let i = 0; i < C.count; i++) { r += C.getX(i); v += C.getY(i); bl += C.getZ(i); } return { h: b.max.y - b.min.y, base: b.min.y, l: Math.max(b.max.x - b.min.x, b.max.z - b.min.z), cx: (b.max.x + b.min.x) / 2, cz: (b.max.z + b.min.z) / 2, col: C ? [r / C.count, v / C.count, bl / C.count] : null }; };
  const A = mesure(hi), B = mesure(lo), borne = (k) => Math.max(0.75, Math.min(1.33, k)), sy = borne(A.h / (B.h || 1)), sl = borne(A.l / (B.l || 1));
  lo.translate(-B.cx, -B.base, -B.cz); lo.scale(sl, sy, sl); lo.translate(A.cx, A.base, A.cz); lo.computeBoundingBox(); lo.computeBoundingSphere();
  if (A.col && B.col) { const C = lo.attributes.color, k = A.col.map((c, i) => borne(c / (B.col[i] || 1))); for (let i = 0; i < C.count; i++) C.setXYZ(i, Math.min(1, C.getX(i) * k[0]), Math.min(1, C.getY(i) * k[1]), Math.min(1, C.getZ(i) * k[2])); C.needsUpdate = true; } }
export function impostor(name) {
  const n = low(name); if (impCache[n] !== undefined) return impCache[n];
  const g = modelGeometry(n); if (!g) return (impCache[n] = null);
  g.computeBoundingBox(); const bb = g.boundingBox, w = Math.max(0.4, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z)) * 1.10, h = Math.max(0.4, bb.max.y) * 1.04, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2;
  const W = 96, H = Math.max(32, Math.min(256, Math.round(W * h / w))), cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H;
  const ctx = cv.getContext('2d'), P = g.attributes.position, C = g.attributes.color, N = g.attributes.normal;
  // deux vues, une par plan : de face (moitié gauche de l'image) et de côté (moitié droite). Vu de n'importe où,
  // l'arbre garde ainsi la silhouette de son modèle.
  for (const side of [0, 1]) { const tris = [];
    for (let i = 0; i < P.count; i += 3) { let z = 0, r = 0, gg = 0, b = 0, sh = 0; const q = [];
      for (let k = 0; k < 3; k++) { const j = i + k, hx = side ? -(P.getZ(j) - cz) : P.getX(j) - cx; q.push([side * W + hx / w * W + W / 2, H - P.getY(j) / h * H]); z += side ? P.getX(j) : P.getZ(j); if (C) { r += C.getX(j); gg += C.getY(j); b += C.getZ(j); } sh += N ? N.getY(j) * 0.55 + 0.45 : 0.5; }
      const k = 0.6 + 0.28 * Math.max(0, sh / 3), /* un peu d'ombre propre, comme le modèle éclairé : l'image ne paraît pas plus vive que lui */ s = (v) => Math.round(255 * Math.pow(Math.min(1, Math.max(0, (C ? v / 3 : 0.5) * k)), 1 / 2.2));
      tris.push({ z, q, c: `rgb(${s(r)},${s(gg)},${s(b)})` }); }
    tris.sort((a, b) => a.z - b.z); // du fond vers l'avant
    ctx.save(); ctx.beginPath(); ctx.rect(side * W, 0, W, H); ctx.clip();
    for (const t of tris) { ctx.fillStyle = t.c; ctx.strokeStyle = t.c; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(t.q[0][0], t.q[0][1]); ctx.lineTo(t.q[1][0], t.q[1][1]); ctx.lineTo(t.q[2][0], t.q[2][1]); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore(); }
  const tex = textureImposteur(cv); // couleurs dilatées sous l'alpha, mipmaps et filtre linéaire
  return (impCache[n] = { tex, w, h });
}
export const hasModel = (n) => !!cache[low(n)];

// Meubles construits par programme, pour ce qui manque aux packs libres. Même usage qu'un modèle
// chargé : prop('anvil'). L'avant du meuble regarde vers +z ; l'origine est au sol.
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
function build(parts) {
  const g = new THREE.Group();
  for (const [m, w, h, d, x, y, z, ry] of parts) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (ry) b.rotation.y = ry; g.add(b); }
  return g;
}
const BUILTIN = {
  anvil() { const i = mat(0x3a3d44, { metalness: 0.7, roughness: 0.45 }), w = mat(0x5a4030); return build([[w, 0.6, 0.5, 0.6, 0, 0.25, 0], [i, 0.3, 0.2, 0.3, 0, 0.6, 0], [i, 0.75, 0.2, 0.3, 0.05, 0.8, 0], [i, 0.25, 0.12, 0.18, 0.5, 0.82, 0]]); },
  forge_hearth() {
    const st = mat(0x6a6660), em = new THREE.MeshStandardMaterial({ color: 0xff7a20, emissive: 0xff5a10, emissiveIntensity: 2 });
    const g = build([[st, 1.6, 0.9, 1.1, 0, 0.45, 0], [st, 1.6, 1.5, 0.25, 0, 1.65, -0.42], [st, 0.25, 1.5, 0.9, -0.68, 1.65, 0], [st, 0.25, 1.5, 0.9, 0.68, 1.65, 0], [st, 1.2, 0.7, 0.8, 0, 2.75, -0.1], [em, 1.0, 0.12, 0.7, 0, 0.94, 0.05]]);
    const l = new THREE.PointLight(0xff7a30, 9, 9, 1.5); l.position.set(0, 1.5, 0.5); g.add(l);
    return g;
  },
  hay_bale() { const h = mat(0xc8a848), r = mat(0x8a6a30); return build([[h, 1.1, 0.6, 0.7, 0, 0.3, 0], [r, 1.12, 0.05, 0.72, 0, 0.3, 0], [h, 0.9, 0.5, 0.6, 0.1, 0.85, 0.02, 0.3]]); },
  hay_pile() { const h = mat(0xc8a848); return build([[h, 1.4, 0.35, 1.4, 0, 0.17, 0, 0.4], [h, 1.0, 0.35, 1.0, 0, 0.5, 0, 0.9], [h, 0.6, 0.3, 0.6, 0, 0.8, 0, 0.2]]); },
  stall() { const w = mat(0x6a4a30); return build([[w, 0.14, 1.5, 0.14, 0, 0.75, -0.3], [w, 0.14, 1.5, 0.14, 0, 0.75, 1.3], [w, 0.08, 0.16, 1.6, 0, 1.25, 0.5], [w, 0.08, 0.16, 1.6, 0, 0.8, 0.5], [w, 0.08, 0.16, 1.6, 0, 0.35, 0.5]]); },
  trough() { const w = mat(0x5a4030), wa = mat(0x3a5a78, { roughness: 0.2 }); return build([[w, 1.4, 0.5, 0.55, 0, 0.35, 0], [wa, 1.25, 0.04, 0.42, 0, 0.61, 0], [w, 0.12, 0.2, 0.5, -0.5, 0.1, 0], [w, 0.12, 0.2, 0.5, 0.5, 0.1, 0]]); },
  millstone() { const st = mat(0x8a8680), w = mat(0x5a4030); const g = build([[w, 1.5, 0.5, 1.5, 0, 0.25, 0], [w, 0.16, 1.3, 0.16, 0, 1.4, 0]]); for (const y of [0.68, 1.0]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.28, 14), st); c.position.y = y; g.add(c); } return g; },
  cible() { const w = mat(0x6a4a30), st = mat(0xd8c890), g = build([[w, 0.12, 1.5, 0.12, -0.4, 0.75, 0.25, 0], [w, 0.12, 1.5, 0.12, 0.4, 0.75, 0.25, 0]]); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.18, 14), st); c.rotation.x = Math.PI / 2; c.position.set(0, 1.25, 0.15); g.add(c); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 10), mat(0xa02c20)); r.rotation.x = Math.PI / 2; r.position.set(0, 1.25, 0.17); g.add(r); return g; },
  tas_de_bois() { const w = mat(0x7a5a38), e = mat(0xb89a68), p = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) p.push([w, 0.34, 0.34, 1.7, (i - (3 - j) / 2) * 0.38, 0.19 + j * 0.33, 0], [e, 0.3, 0.3, 0.02, (i - (3 - j) / 2) * 0.38, 0.19 + j * 0.33, 0.86]); return build(p); },
  workbench() { const w = mat(0x6a4a30), i = mat(0x3a3d44, { metalness: 0.7 }); return build([[w, 1.6, 0.1, 0.7, 0, 0.85, 0], [w, 0.1, 0.8, 0.1, -0.7, 0.4, -0.25], [w, 0.1, 0.8, 0.1, 0.7, 0.4, -0.25], [w, 0.1, 0.8, 0.1, -0.7, 0.4, 0.25], [w, 0.1, 0.8, 0.1, 0.7, 0.4, 0.25], [i, 0.5, 0.06, 0.1, -0.2, 0.93, 0, 0.5], [i, 0.12, 0.12, 0.3, 0.4, 0.96, 0.05]]); },
};

// Décor statique : copie d'un modèle, mise à l'échelle. Renvoie null si le modèle manque.
export function prop(name, scale = 1) {
  const n = low(name);
  if (!cache[n] && BUILTIN[n]) cache[n] = { scene: BUILTIN[n]() };
  const c = cache[n]; if (!c) return null;
  const o = c.scene.clone(true);
  o.scale.setScalar(scale);
  return o;
}

// Noms de modèles dont un art a besoin (pour le préchargement).
export function modelsOf(art) {
  if (!art || art.kind !== 'model') return [];
  return [art.model, ...Object.values(art.attach || {})];
}

const CLIPS = { idle: 'Idle', walk: 'Walking_A', run: 'Running_A', attack: '1H_Melee_Attack_Chop', hit: 'Hit_A', death: 'Death_A' };
const HAND = /^handslot[lr]$/;

function canvasTex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}
const spriteFrames = {};

export function createActor(art, h, key = JSON.stringify(art)) {
  if (art.kind === 'perso') return creerPersonnage(art.spec, h, prop); /* personnage articulé du pack V3 : construit, pas chargé */
  return art.kind === 'model' && cache[low(art.model)] ? modelActor(art, h) : spriteActor(art, h, key);
}

const facons = new Map(), FACON = { torse: [0.74, 1], bras_g: [0.7, 0.92], bras_d: [0.7, 0.92], jambe_g: [0.74, 0.96], jambe_d: [0.74, 0.96] }; // [largeur en bas, largeur en haut]
function modelActor(art, h) {
  const src = cache[low(art.model)];
  const body = cloneSkinned(src.scene);
  const obj = new THREE.Group();
  obj.add(body); body.scale.setScalar(h / (art.taille || src.height)); /* taille : hauteur du corps du modèle, quand une lance ou un étendard dépasse (pack orques) */
  const mats = [], tint = art.tint ? new THREE.Color(art.tint) : null;
  const pnj = /^pn_/.test(low(art.model));
  const dress = (o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    if (pnj && FACON[o.name] && o.parent && o.geometry.attributes.position.count <= 24) { // silhouette : les boîtes des membres et du torse sont effilées (une fois par modèle et par pièce)
      const k = low(art.model) + ':' + o.name; let g = facons.get(k);
      if (!g) { g = o.geometry.clone(); const P = g.attributes.position = g.attributes.position.clone(), [bas, haut] = FACON[o.name], fem = /_femme_/.test(art.model) && o.name === 'torse'; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, dy = g.boundingBox.max.y - y0 || 1;
        for (let i = 0; i < P.count; i++) { const t = (P.getY(i) - y0) / dy, s = (fem ? 0.9 : bas) + ((fem ? 0.86 : haut) - (fem ? 0.9 : bas)) * t; P.setX(i, P.getX(i) * s); P.setZ(i, P.getZ(i) * (0.85 + 0.15 * s)); } P.needsUpdate = true; facons.set(k, g); }
      o.geometry = g; }
    if (pnj) { o.material.metalness = 0; o.material.roughness = 0.92; // modèles sans matériau : le matériau par défaut de glTF est métallique, donc presque noir sans reflets
      const c = o.geometry.attributes.color; if (c && !c.__lin) { c.__lin = true; /* un même attribut de couleur peut servir à plusieurs pièces */ for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.pow(c.getX(i), 2.2), Math.pow(c.getY(i), 2.2), Math.pow(c.getZ(i), 2.2)); c.needsUpdate = true; } } // couleurs écrites en sRGB, lues en linéaire
    if (tint) o.material.color.multiply(tint);
    if (art.glow) { o.material.emissive = new THREE.Color(art.glow); o.material.emissiveIntensity = 0.35; }
    o.userData.em = o.material.emissive.clone(); o.userData.ei = o.material.emissiveIntensity;
    mats.push(o);
  };
  const hold = art.hold || [], hide = art.hide || [];
  body.traverse((o) => {
    if (o.isMesh && ((o.parent && HAND.test(o.parent.name) && !hold.includes(o.name)) || hide.includes(o.name))) o.visible = false;
    dress(o);
  });
  for (const [slot, name] of Object.entries(art.attach || {})) { // objets tenus : { handslotr: 'skeleton_blade' }
    const bone = body.getObjectByName(slot), p = prop(name);
    if (bone && p) { p.traverse(dress); bone.add(p); }
  }
  // Modèle sans squelette ni animation, mais aux membres séparés (pack PNJ) : un pantin. On articule jambes et bras
  // autour de la hanche et de l'épaule, et on les balance en marchant.
  let pantin = null;
  if (!src.clips?.length && body.getObjectByName('jambe_g')) { body.updateMatrixWorld(true); const bb = new THREE.Box3(), mk = (noms) => { const parts = noms.map((n) => body.getObjectByName(n)).filter(Boolean); if (!parts.length) return null; bb.setFromObject(parts[0]);
      const par = parts[0].parent, piv = new THREE.Group(); piv.position.copy(par.worldToLocal(new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y, (bb.min.z + bb.max.z) / 2))); par.add(piv); for (const q of parts) piv.attach(q); return piv; };
    const boite = (nom) => { const o = body.getObjectByName(nom); return o ? new THREE.Box3().setFromObject(o) : null; }, pose = (nom, x, y, z, parent) => { const q = nom && prop(nom); if (!q) return null; q.traverse(dress); parent.add(q); q.position.copy(parent.worldToLocal(new THREE.Vector3(x, y, z))); q.scale.setScalar(1); return q; };
    const torse = boite('torse'), tete = boite('tete'), main = boite('main_d'); // pièces de tenue (tablier, coiffe, cape) et accessoire de métier, posés avant d'articuler les bras
    for (const pc of art.pieces || []) { const haut = /coiffe/.test(pc); const bx = haut ? tete : torse; if (bx) pose(pc, (bx.min.x + bx.max.x) / 2, haut ? bx.max.y - (bx.max.y - bx.min.y) * 0.3 : bx.max.y, (bx.min.z + bx.max.z) / 2, body); }
    pantin = { jg: mk(['jambe_g', 'botte_g']), jd: mk(['jambe_d', 'botte_d']), bg: mk(['bras_g', 'main_g', 'bouclier']), bd: mk(['bras_d', 'main_d', 'outil', 'hampe', 'pointe']), t: Math.random() * 6, mode: 'idle', coup: 0 };
    if (main && pantin.bd && !body.getObjectByName('outil') && !body.getObjectByName('hampe')) pose(art.accessoire, (main.min.x + main.max.x) / 2, main.min.y + 0.02, (main.min.z + main.max.z) / 2, pantin.bd); }
  const mixer = new THREE.AnimationMixer(body), actions = {};
  const names = { ...CLIPS, ...(art.clips || {}) };
  for (const k in names) { const c = src.clips.find((x) => x.name === names[k]); if (c) actions[k] = mixer.clipAction(c); }
  let base = null, once = null, dead = false, flash = 0, fall = false;
  const loop = (k) => {
    if (dead || base === k || !actions[k]) return;
    const a = actions[k]; a.reset().setLoop(THREE.LoopRepeat).fadeIn(0.2).play();
    if (base && actions[base]) actions[base].fadeOut(0.2);
    base = k;
  };
  const shot = (k, hold) => {
    if (dead || !actions[k]) return;
    if (once) once.stop();
    once = actions[k]; once.reset().setLoop(THREE.LoopOnce, 1); once.clampWhenFinished = !!hold; once.timeScale = art.speed?.[k] || 1.25; once.play();
  };
  mixer.addEventListener('finished', (e) => { if (e.action === once && !dead) { once.fadeOut(0.15); once = null; } });
  loop('idle');
  return {
    obj, isModel: true, aspect: 0.55, deathTime: 2.2,
    pose(k) { if (pantin) { if (k === 'attack') pantin.coup = 0.35; else if (k !== 'hit') pantin.mode = k; return; } k === 'attack' || k === 'hit' ? shot(k) : loop(k); },
    face(yaw) { obj.rotation.y = yaw; },
    die() { if (base && actions[base] && actions.death) actions[base].fadeOut(0.1); if (actions.death) shot('death', true); else { fall = true; mixer.timeScale = 0; } dead = true; }, // sans animation de mort : la créature bascule
    update(dt, light, hurt, dying) {
      mixer.update(dt);
      if (pantin && !dead) { const marche = pantin.mode === 'walk' || pantin.mode === 'run', v = pantin.mode === 'run' ? 11 : 7.5, amp = marche ? (pantin.mode === 'run' ? 0.75 : 0.5) : 0; pantin.t += dt * (marche ? v : 1.4); const a = Math.sin(pantin.t) * amp, k = Math.min(1, dt * 10);
        const vers = (o, r) => { if (o) o.rotation.x += (r - o.rotation.x) * k; }; vers(pantin.jg, a); vers(pantin.jd, -a); vers(pantin.bg, -a * 0.8); pantin.coup = Math.max(0, pantin.coup - dt); vers(pantin.bd, pantin.coup > 0 ? -1.9 * Math.sin(pantin.coup / 0.35 * Math.PI) : a * 0.8); body.position.y = marche ? Math.abs(Math.sin(pantin.t)) * 0.02 : 0; }
      if (fall) { body.rotation.x = Math.max(-1.45, body.rotation.x - dt * 3.5); body.position.y = Math.min(0.25, body.position.y + dt * 0.6); }
      const f = hurt ? 1 : 0;
      if (f !== flash) { flash = f; for (const m of mats) { if (f) { m.material.emissive.set(0xff2010); m.material.emissiveIntensity = 0.8; } else { m.material.emissive.copy(m.userData.em); m.material.emissiveIntensity = m.userData.ei; } } }
      if (dying !== undefined && dying < 0.6) obj.position.y -= dt * 1.5; // le corps s'enfonce avant de disparaître
    },
  };
}

function spriteActor(art, h, key) {
  const fr = (spriteFrames[key] = spriteFrames[key] || monsterFrames(art).map((c) => ({ t: canvasTex(c), a: c.width / c.height })));
  const obj = new THREE.Sprite(new THREE.SpriteMaterial({ map: fr[0].t, alphaTest: 0.5 }));
  obj.center.set(0.5, 0); obj.scale.set(h * fr[0].a, h, 1);
  let anim = 0;
  return {
    obj, isModel: false, aspect: fr[0].a, deathTime: 0.45,
    pose(k) { if (k === 'attack') anim = 0.3; },
    face() {},
    die() {},
    update(dt, light, hurt, dying) {
      anim -= dt;
      const want = fr[anim > 0 ? 1 : 0].t;
      if (obj.material.map !== want) obj.material.map = want;
      if (dying !== undefined) { const k = Math.max(0, dying / 0.45); obj.scale.y = h * (0.15 + 0.85 * k); obj.material.color.setRGB(k, k * 0.3, k * 0.3); }
      else obj.material.color.setRGB(light, hurt ? light * 0.25 : light, hurt ? light * 0.25 : light);
    },
  };
}

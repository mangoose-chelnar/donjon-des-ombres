import {creerRenduArchitecture} from './rendu-architecture.js';
import { modeleSouterrain } from './souterrains-modeles.js';
import { MODULES, STATIONS, MOBILIER } from './atelier-metiers-recettes.js';
import { modeleAtelier } from './atelier-metiers-modeles.js';
import { materiauCalcine } from './construction.js';
import { MODELES_BRIGANDS } from './camp-brigands.js';
import { MODELES_MONTURES, beteALAttache } from './montures-rendu.js';
import { mouvementsDuMarche } from './transport.js';
import { equipageConvoi } from './convois.js';
import { economieState } from './economie-province.js';
import { ANIMAUX } from './montures.js';
import { METIERS } from './metiers.js';
import {RURAL_RECIPES} from './sites-ruraux-interieurs.js';
// Monde : registre des zones (extensible) et construction 3D des zones extérieures et des donjons.
import * as THREE from '../vendor/three.module.min.js';
import { glow } from './art.js';
import { createActor, hasModel, prop, modelsOf, modelGeometry, accorderModeles } from './models.js';
import { DB } from './registry.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { SOLDAT_MODELS } from './soldats.js';
import { PNJ_MODELS } from './people.js';
import { appliquer } from './foyers.js';
import { habiller, apparenceMetier, FONCTION_DU_METIER } from './metiers.js';
import { BIENS, composerMarche, nombreEtals } from './marches.js';
import { moulinEn } from './moulins.js';
import { normaliser } from './pnj.js';
/* Un personnage particulier (ni habitant d'un foyer, ni compagnon à recruter, ni créature) prend l'allure de sa fonction ; son ancien modèle est gardé en secours */
function vetir(n) { if (n.membre || n.recrue || n.vetu || n.role === 'traveller' || n.art?.kind === 'perso') return; const v = habiller(n, { peuples: /^bourg:/.test(String(n.id)) }); n.vetu = true; if (!v) return; n.artAncien = n.art; n.art = v.art; n.face = v.face; n.h = v.h; n.geste = v.geste; n.fonction = v.fonction; if (v.nom) { n.race = v.race; n.name = v.nom; n.title = v.titre; } } /* dans les lieux générés, certains tenanciers sont d'un autre peuple : ils en portent le nom */
const sentinelle = (cle, fonction) => ({ kind: 'perso', spec: apparenceMetier(cle, fonction, { sexe: 'homme' }) });
/* Les figurants (sentinelles, réfugiés) n'ont pas de nom propre, mais ils sont au référentiel commun des PNJ comme les autres */
const figurant = (cle, fonction, acteur, plus = {}) => normaliser({ id: cle, name: METIERS[fonction]?.nom[plus.sexe === 'femme' ? 1 : 0] || fonction, title: METIERS[fonction]?.nom[plus.sexe === 'femme' ? 1 : 0] || fonction, fonction, sexe: plus.sexe || 'homme', figurant: true, art: { kind: 'perso', spec: acteur?.spec || null }, ...plus });
import { ROLES, settlement, localRoads, roadExits, roadKm, crossroadsNear } from './province.js';
import { createStreamer, FLORA_ALL, ROCK_MODELS, HYDRO_MODELS } from './terrain.js';
import { buildBuilding, lanterneDeRue } from './buildings.js';
import { etatLocalite, sortDuBatiment, tirage, etatSiteRural } from './consequences.js';
import { soldat } from './soldats.js';

// ---------------------------------------------------------------------------
const loader = new THREE.TextureLoader();
const texCache = {};
export function tex(name, rx = 1, ry = rx, color = true) {
  const key = `${name}:${rx}:${ry}`;
  if (texCache[key]) return texCache[key];
  const t = loader.load(globalThis.__DDO_ASSETS?.tex?.[name] || `assets/tex/${name}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; t.name = name; // le nom sert à la météo (neige sur l'herbe, les toits…)
  return (texCache[key] = t);
}
export function canvasTex(canvas, pixel = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  if (pixel) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  return t;
}
export function makeSprite(canvas, height) {
  const mat = new THREE.SpriteMaterial({ map: canvasTex(canvas), alphaTest: 0.5, transparent: false });
  const s = new THREE.Sprite(mat);
  s.center.set(0.5, 0);
  s.scale.set(height * canvas.width / canvas.height, height, 1);
  return s;
}

const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
function distSeg(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}

export function buildZone(id, flags) {
  const cfg = DB.zones[id];
  const zone = cfg.kind === 'outdoor' ? buildOutdoor(id, cfg, flags) : buildDungeon(id, cfg, flags);
  zone.id = id; zone.cfg = cfg;
  return zone;
}

const TIER_NAME = { sentier: 'le sentier', chemin: 'le chemin', route: 'la route', grande: 'la grande route', chaussee: 'la chaussée' };
// Modèle détaillé d'un arbre, aux arêtes adoucies : les sommets confondus partagent leur normale, le feuillage
// paraît arrondi au lieu de taillé à facettes
const smoothCache = {};
function smoothed(name) {
  if (smoothCache[name] !== undefined) return smoothCache[name];
  const g0 = modelGeometry(name); if (!g0) return (smoothCache[name] = null);
  const g = g0.clone(), P = g.attributes.position, N = g.attributes.normal, acc = new Map(), key = (i) => Math.round(P.getX(i) * 50) + ',' + Math.round(P.getY(i) * 50) + ',' + Math.round(P.getZ(i) * 50);
  for (let i = 0; i < P.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); acc.set(k, a); }
  for (let i = 0; i < P.count; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; N.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  return (smoothCache[name] = g);
}
// Rues d'un lieu, découpées en tronçons courts ; celles qui traverseraient un terrain réservé
// (cfg.keepOut : un tumulus, un cimetière…) sont interrompues.
function streetSegs(cfg) {
  const out = [], keep = [...(cfg.keepOut || []), ...(cfg.streetFree || [])];
  const add = (a, b, w, cut, o = {}) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / 12));
    for (let i = 0; i < n; i++) {
      const p = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], q = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      if (cut && keep.some((k) => Math.hypot(mx - k[0], mz - k[1]) < k[2] - 6)) continue;
      out.push({ ax: p[0], az: p[1], bx: q[0], bz: q[1], w, street: true, surf: o.surf || 'terre', ruts: !!o.ruts, rank: o.rank || 1 });
    }
  };
  for (const q of cfg.paths || []) for (let i = 1; i < q.length; i++) add(q[i - 1], q[i], 3.4, q.generated); // les chemins écrits à la main restent entiers
  // Revêtement des rues : en ville, les grandes rues sont pavées (toutes dans la capitale) ; ailleurs, terre battue
  for (const st of cfg.streets || []) { const n0 = out.length; add(st.a, st.b, st.w, true, { surf: st.surf || (cfg.pave && (st.main || cfg.pave > 1) && !st.wall ? 'pave' : 'terre'), ruts: st.ruts, rank: st.rank ?? (st.main ? 3 : 1) }); if (st.bridge) for (let i = n0; i < out.length; i++) out[i].street = false; } // un raccord de route peut porter un pont
  return out;
}

// ---------------------------------------------------------------------------
// Extérieur
// ---------------------------------------------------------------------------
function buildOutdoor(id, cfg, flags) {
  const group = new THREE.Group();
  const B = cfg.size;
  const aabbs = [], circles = [], interactables = [], npcs = [];
  const cell = 8, grid = new Map();
  const addCircle = (x, z, r) => {
    const c = { x, z, r }; circles.push(c);
    for (let gx = Math.floor((x - r) / cell); gx <= Math.floor((x + r) / cell); gx++)
      for (let gz = Math.floor((z - r) / cell); gz <= Math.floor((z + r) / cell); gz++) {
        const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c);
      }
  };
  // Obstacles rectangulaires orientés (bâtiments, remparts), rangés dans la même grille que les ronds
  const obbs = [], surfaces = []; // surfaces : planchers au-dessus du sol (escaliers, galeries), voir floorAt dans game.js
  const addBox = (o) => {
    o.c = Math.cos(o.rot || 0); o.s = Math.sin(o.rot || 0); obbs.push(o);
    const r = Math.hypot(o.hw, o.hd);
    for (let gx = Math.floor((o.x - r) / cell); gx <= Math.floor((o.x + r) / cell); gx++)
      for (let gz = Math.floor((o.z - r) / cell); gz <= Math.floor((o.z + r) / cell); gz++) { const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); }
  };
  const pathDist = (x, z) => { let d = 1e9; for (const p of cfg.paths) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, distSeg(x, z, p[i], p[i + 1])); return d; };
  const hill = cfg.hill;
  const flat = cfg.flat || 34; // rayon aplani autour du centre du bourg
  // Lieu de la province : le sol vient du terrain continu, construit par parcelles autour du joueur
  const place = cfg.settlement ? settlement(cfg.settlement) : null;
  const architectureLOD=creerRenduArchitecture();
  const stream = place ? createStreamer(place, group, {
    ground: new THREE.MeshLambertMaterial({ map: tex('grass', 1), vertexColors: true }),
    rock: new THREE.MeshLambertMaterial({ map: tex('rock', 1), vertexColors: true }),
    rockProp: new THREE.MeshLambertMaterial({ vertexColors: true }), torrent: new THREE.MeshLambertMaterial({ color: 0x9cc3cc, transparent: true, opacity: 0.82 }), // roches du pack ; eau vive des torrents
    road: new THREE.MeshLambertMaterial({ map: tex('path', 1), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    pave: new THREE.MeshLambertMaterial({ map: tex('cobble', 1), color: 0xd6cdbf, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    planks: new THREE.MeshLambertMaterial({ map: tex('planks', 1), color: 0xf0dcb8, vertexColors: true, side: THREE.DoubleSide }),
    veg: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x20301a, emissiveIntensity: 1 }), // un peu de lumière propre : les dessous de feuillage ne virent pas au noir // arbres et buissons du pack, colorés par sommet
    bark: new THREE.MeshLambertMaterial({ map: tex('bark', 1, 2) }), leaf: new THREE.MeshLambertMaterial({ color: 0xffffff }),
    river: new THREE.MeshLambertMaterial({ color: 0x35586a, transparent: true, opacity: 0.86 }), stone: new THREE.MeshLambertMaterial({ map: tex('stone', 1) }),
    water: new THREE.MeshLambertMaterial({ color: 0x26342c, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  }, [...localRoads(place), ...streetSegs(cfg)], (h, x, z) => (hill ? lerp(h, hill.h, Math.exp(-((x - hill.x) ** 2 + (z - hill.z) ** 2) / hill.s)) : h),
    { season: flags?.vegSeason || 'ete', disposeMaterials: true, architectureLOD, tex, prop, etatSite: etatSiteRural, geo: (sp, s) => { accorderModeles(`v_${sp}_${s}`, `vh_${sp}_${s}`); return smoothed(`v_${sp}_${s}`); }, geoHi: (sp, s) => smoothed(`vh_${sp}_${s}`), rock: (sp) => modelGeometry(sp) }) : null; // routes de la province + rues du lieu
  const heightAt = stream ? (x, z) => stream.heightAt(x, z) : (x, z) => {
    const k = sstep(flat, flat + 46, Math.hypot(x, z));
    let h = (noise2(x * 0.028 + 5, z * 0.028 + 9) * 10 + noise2(x * 0.09, z * 0.09) * 2.2 - 3.5) * k * (0.6 + 0.4 * sstep(-40, 60, x));
    if (hill) { const d2 = (x - hill.x) ** 2 + (z - hill.z) ** 2; h = lerp(h, hill.h, Math.exp(-d2 / hill.s)); }
    return h;
  };

  // Terrain d'un seul tenant (zones hors province)
  if (!stream) {
  const N = 180, geo = new THREE.PlaneGeometry(B * 2 + 60, B * 2 + 60, N, N);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightAt(x, z));
    const n = 0.72 + 0.4 * noise2(x * 0.06 + 40, z * 0.06 + 17), dry = sstep(20, 90, x) * 0.25;
    col[i * 3] = n * (0.95 + dry); col[i * 3 + 1] = n * (1 - dry * 0.3); col[i * 3 + 2] = n * (0.85 - dry);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex('grass', 70), vertexColors: true })));
  }

  // Chemins (rubans plaqués sur le terrain)
  const pmat = new THREE.MeshLambertMaterial({ map: tex('path', 1), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const p of stream ? [] : cfg.paths) { // (en province, le terrain continu trace lui-même rues et routes)
    const pts = [];
    for (let i = 0; i < p.length - 1; i++) {
      const len = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = Math.ceil(len / 1.5);
      for (let j = 0; j < n; j++) pts.push([lerp(p[i][0], p[i + 1][0], j / n), lerp(p[i][1], p[i + 1][1], j / n)]);
    }
    pts.push(p[p.length - 1]);
    const v = [], uv = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      for (const s of [-1, 1]) {
        const x = pts[i][0] - dz * s * 1.7, z = pts[i][1] + dx * s * 1.7;
        v.push(x, heightAt(x, z) + 0.12, z); uv.push(s > 0 ? 1 : 0, i * 0.4);
      }
      if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, pmat); m.material.side = THREE.DoubleSide; group.add(m);
  }
  for (const pz of [cfg.plaza, ...(cfg.plazas || [])].filter(Boolean)) { // place principale et places de quartier
    const pl = new THREE.Mesh(new THREE.CircleGeometry(pz.r, 28), new THREE.MeshLambertMaterial({ map: tex('cobble', 7), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    pl.rotation.x = -Math.PI / 2; pl.position.set(pz.x, 0.16, pz.z); group.add(pl);
  }

  // Conséquences visibles de la simulation (raids, pénuries, voisins sinistrés) : voir consequences.js
  let lanternes = null; /* lanternes de rue du lieu : la plus proche du joueur éclaire vraiment (game.js) */
  const etat = cfg.settlement ? etatLocalite(cfg.settlement) : null, conseq = { brulees: 0, chantiers: 0 }, conseqActors = [], depDoors = [], Mchar = materiauCalcine() /* le même calciné que pour les sites isolés (construction.js) */;
  // Bâtiments
  const M = {
    plaster: new THREE.MeshLambertMaterial({ map: tex('plaster', 2), color: 0xe8dcc0 }),
    timber: new THREE.MeshLambertMaterial({ map: tex('planks', 1), color: 0x6a5040 }),
    roof: new THREE.MeshLambertMaterial({ map: tex('roof', 3), side: THREE.DoubleSide }),
    stone: new THREE.MeshLambertMaterial({ map: tex('stone', 3) }),
    rock: new THREE.MeshLambertMaterial({ map: tex('rock', 2) }),
    door: new THREE.MeshLambertMaterial({ map: tex('planks', 1), color: 0x503828 }),
    win: new THREE.MeshBasicMaterial({ color: 0xe8b850 }),
    gold: new THREE.MeshBasicMaterial({ color: 0xe0b030 }),
    dark: new THREE.MeshBasicMaterial({ color: 0x050505 }),
  };
  const box = (mat, w, h, d, x, y, z, parent = group) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; };
  const roofGeo = (w, d, rh) => {
    const a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [0, rh, -d / 2], dd = [-w / 2, 0, d / 2], e = [w / 2, 0, d / 2], f = [0, rh, d / 2];
    const v = [], uv = [];
    const quad = (p, q, r, s) => { v.push(...p, ...q, ...r, ...p, ...r, ...s); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
    quad(a, dd, f, c); quad(e, b, c, f);
    v.push(...a, ...c, ...b, ...dd, ...e, ...f); uv.push(0, 0, .5, 1, 1, 0, 0, 0, 1, 0, .5, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); return g;
  };
  const doorAt = (b, off = 0.08) => {
    const s = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.door || 's'];
    return { x: b.x + s[0] * (b.w / 2 + off), z: b.z + s[1] * (b.d / 2 + off), ax: s[0] !== 0 };
  };
  const spinners = [];
  for (const b of cfg.buildings) {
    const y0 = heightAt(b.x, b.z);
    const ds = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.door || 's'];
    const eauDuMoulin = b.mill && place ? moulinEn(place.gx + b.x, place.gz + b.z) : null, eauBief = eauDuMoulin ? new THREE.MeshLambertMaterial({ color: 0x35586a, transparent: true, opacity: 0.9 }) : null;
    if (b.mill && eauDuMoulin?.nature === 'eau') { // moulin à eau : bâtisse de pierre et de bois, roue à aubes du côté de l'eau, bief jusqu'à la rivière
      const vx = eauDuMoulin.vers[0] - place.gx - b.x, vz = eauDuMoulin.vers[1] - place.gz - b.z, L = Math.hypot(vx, vz) || 1, ux = vx / L, uz = vz / L, ang = Math.atan2(ux, uz);
      box(M.stone, b.w, 3.4, b.d, b.x, y0 + 1.7, b.z); box(M.plaster, b.w + 0.3, 2.4, b.d + 0.3, b.x, y0 + 4.6, b.z); box(M.timber, b.w + 0.5, 0.25, b.d + 0.5, b.x, y0 + 3.45, b.z); /* pierre en bas, torchis en encorbellement au-dessus */ const toit = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.78, 3, 4), M.roof); toit.position.set(b.x, y0 + 7.3, b.z); toit.rotation.y = Math.PI / 4; group.add(toit);
      const d = doorAt(b, -0.15); box(M.door, d.ax ? 0.3 : 1.5, 2.5, d.ax ? 1.5 : 0.3, d.x, y0 + 1.25, d.z);
      const cote = Math.abs(ux) > Math.abs(uz) ? [Math.sign(ux), 0] : [0, Math.sign(uz)], rx = b.x + cote[0] * (b.w / 2 + 0.55), rz = b.z + cote[1] * (b.d / 2 + 0.55), axe = new THREE.Group(), roue = new THREE.Group(); /* la roue contre le mur qui regarde l'eau */
      axe.position.set(rx, y0 + 1.5, rz); axe.rotation.y = Math.atan2(cote[0], cote[1]); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, aube = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 0.9), M.timber); aube.position.set(Math.sin(a) * 1.15, Math.cos(a) * 1.15, 0); aube.rotation.z = -a; roue.add(aube); const pale = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.95), M.timber); pale.position.set(Math.sin(a) * 2.25, Math.cos(a) * 2.25, 0); pale.rotation.z = -a; roue.add(pale); }
      roue.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.3), M.timber)); axe.add(roue); group.add(axe); spinners.push(roue);
      for (let t = 0; t < L - 1; t += 3) { const px = rx + ux * (t + 1.5), pz = rz + uz * (t + 1.5), py = heightAt(px, pz); if (py > y0 + 1.2) continue; /* le bief ne monte pas : là où le sol s'élève, il passe couvert */ const q = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 3.3), eauBief); q.position.set(px, Math.min(py, y0) + 0.06, pz); q.rotation.y = ang; group.add(q); }
      if (b.interiorId) { const e = doorAt(b, 1.3); interactables.push({ kind: 'enter', to: b.interiorId, x: e.x, z: e.z, r: 2.8, label: `Entrer : ${b.sign || 'le moulin'}` }); }
      aabbs.push({ x0: b.x - b.w / 2 - 0.2, x1: b.x + b.w / 2 + 0.2, z0: b.z - b.d / 2 - 0.2, z1: b.z + b.d / 2 + 0.2 }); aabbs.push({ x0: rx - 1.4, x1: rx + 1.4, z0: rz - 1.4, z1: rz + 1.4 });
    } else if (b.mill) { // moulin à vent : tour de pierre, toit conique, ailes qui tournent
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.5, b.h, 12), M.stone); tw.position.set(b.x, y0 + b.h / 2, b.z); group.add(tw);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.1, 2.6, 12), M.roof); cap.position.set(b.x, y0 + b.h + 1.3, b.z); group.add(cap);
      const d = doorAt(b, -0.15); box(M.door, d.ax ? 0.3 : 1.5, 2.5, d.ax ? 1.5 : 0.3, d.x, y0 + 1.25, d.z);
      const head = new THREE.Group(), wheel = new THREE.Group();
      head.position.set(b.x + ds[0] * 3.2, y0 + b.h - 1.2, b.z + ds[1] * 3.2); head.rotation.y = Math.atan2(ds[0], ds[1]);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, arm = new THREE.Mesh(new THREE.BoxGeometry(1, 6.4, 0.12), M.timber); arm.position.set(Math.sin(a) * 3.5, Math.cos(a) * 3.5, 0); arm.rotation.z = -a; wheel.add(arm); }
      wheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.9), M.timber));
      head.add(wheel); group.add(head); spinners.push(wheel);
      if (b.interiorId) { const e = doorAt(b, 1.3); interactables.push({ kind: 'enter', to: b.interiorId, x: e.x, z: e.z, r: 2.8, label: `Entrer : ${b.sign || 'le moulin'}` }); }
      aabbs.push({ x0: b.x - b.w / 2 - 0.2, x1: b.x + b.w / 2 + 0.2, z0: b.z - b.d / 2 - 0.2, z1: b.z + b.d / 2 + 0.2 });
    } else if (['house', 'temple', 'palace', 'keep'].includes(b.kind)) {
      const n0 = group.children.length, sort = sortDuBatiment(etat, b);
      const built = buildBuilding({ group, tex, y: y0, arch: cfg.arch }, sort === 'delabre' || sort === 'abandonne' ? { ...b, etat: sort } : b);
      for (const q of built.boxes) { const c = Math.cos(q.rot), s = Math.sin(q.rot), bas = Math.min(...[[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => heightAt(q.x + c * u * q.hw + s * v * q.hd, q.z - s * u * q.hw + c * v * q.hd))); if (y0 - bas > 0.05) { const m = box(M.stone, q.hw * 2 - 0.2, y0 - bas + 0.5, q.hd * 2 - 0.2, q.x, (y0 + bas - 0.5) / 2 - 0.02, q.z); m.rotation.y = q.rot; } } /* soubassement de pierre : le bâtiment ne flotte pas quand le terrain baisse sous lui */ // forme, murs, toit, fenêtres, enseigne : voir buildings.js ; une maison délabrée ou abandonnée garde sa forme, sa porte et son intérieur
      if ((b.use === 'tavern' || b.kind === 'keep' || b.kind === 'temple') && sort !== 'brule' && sort !== 'abandonne' && built.out && built.door) { /* une lanterne à la porte des lieux où l'on veille : auberge, donjon, temple */
        const dx = built.out.x - built.door.x, dz = built.out.z - built.door.z, L = Math.hypot(dx, dz) || 1, x = built.door.x + dx / L * 0.5 - dz / L * 1.5, z = built.door.z + dz / L * 0.5 + dx / L * 1.5, l = lanterneDeRue(); l.position.set(x, heightAt(x, z), z); l.rotation.y = Math.atan2(dz / L, -dx / L); group.add(l); (lanternes ||= []).push({ x, z, fort: b.use === 'tavern' }); }
      if (b.use === 'stable' && !b.dep && sort !== 'brule' && hasModel('mt_mule')) { /* écurie ou relais : des bêtes à l'attache devant la porte, une charrette dételée — pris au tirage du lieu, rien de simulé */
        const dansBati = (x, z) => aabbs.some((q) => x > q.x0 - 0.6 && x < q.x1 + 0.6 && z > q.z0 - 0.6 && z < q.z1 + 0.6), u = (k) => tirage(id, `ecurie${k}:${Math.round(b.x)},${Math.round(b.z)}`), dx = built.out.x - built.door.x, dz = built.out.z - built.door.z, L = Math.hypot(dx, dz) || 1, nx = dx / L, nz = dz / L, n = 1 + Math.floor(u(0) * 2.6);
        for (let k = 0; k < n; k++) { const t = ['cheval_voyage', 'mule', 'cheval_trait', 'ane', 'poney', 'cheval_selle'][Math.floor(u(k + 1) * 6)], cote = (k % 2 ? 1 : -1) * (2.6 + Math.floor(k / 2) * 1.9), x = built.out.x + nx * 1.6 - nz * cote, z = built.out.z + nz * 1.6 + nx * cote; if (dansBati(x, z)) continue; const a = beteALAttache(t, u(k + 7) < 0.5 ? ['bride'] : ['bride', 'couverture'], id + ':e' + k, u(k + 4) < 0.4 ? 'graze' : 'rest'); if (!a) continue; a.obj.position.set(x, heightAt(x, z), z); a.obj.rotation.y = Math.atan2(-nx, -nz) + (u(k + 9) - 0.5) * 0.5; group.add(a.obj); conseqActors.push(a); }
        if (u(20) < 0.6) { const x = built.out.x + nx * 5.5 + nz * 3.2, z = built.out.z + nz * 5.5 - nx * 3.2, p = !dansBati(x, z) && prop('mt_charrette'); if (p) { const w = new THREE.Group(); w.add(p); w.position.set(x, heightAt(x, z), z); w.rotation.y = Math.atan2(nz, -nx); group.add(w); aabbs.push({ x0: x - 1.4, x1: x + 1.4, z0: z - 1.4, z1: z + 1.4 }); } } }
      if (sort === 'brule') { // incendiée lors d'un raid : la carcasse noircie, le toit effondré, des poutres en travers ; on n'y entre plus
        for (const o of group.children.slice(n0)) { o.traverse((q) => { if (q.isMesh) q.material = Mchar; }); o.scale.y = 0.62; o.position.y = y0 + (o.position.y - y0) * 0.62; }
        for (let k = 0; k < 4; k++) { const u = tirage(etat.id, `p${k}:${Math.round(b.x)},${Math.round(b.z)}`), m = box(Mchar, 0.22, 0.22, Math.max(b.w, b.d) * (0.5 + u * 0.4), b.x + (u - 0.5) * b.w * 0.6, y0 + 1.2 + k * 0.5, b.z + (k % 2 - 0.5) * b.d * 0.4); m.rotation.set(0.5 - u, u * 3, 0.3); }
        conseq.brulees++;
        interactables.push({ kind: 'abri', type: 'ruine', key: Math.round(b.x) + ':' + Math.round(b.z), w: b.w / 2.4 * 0.8, d: b.d / 2.4 * 0.8, x: built.out.x, z: built.out.z, r: 2.6, label: `Entrer dans les ruines${b.sign ? ' : ' + b.sign : ''}` }); // on entre aussi dans une maison incendiée
        for (const o of built.boxes) addBox(o); continue; }
      if (sort === 'chantier') { // en réparation : un échafaudage sur la façade, des madriers au pied
        const fx = Math.sign(built.out.x - b.x) * (Math.abs(built.out.x - b.x) > Math.abs(built.out.z - b.z) ? 1 : 0), fz = fx ? 0 : Math.sign(built.out.z - b.z) || 1, L = (fx ? b.d : b.w) * 0.9, off = (fx ? b.w : b.d) / 2 + 0.7, cx = b.x + fx * off, cz = b.z + fz * off, hh = Math.min(6.5, (b.h || 6) * 0.8);
        for (const s of [-0.5, 0, 0.5]) box(M.timber, 0.14, hh, 0.14, cx + (fx ? 0 : s * L), y0 + hh / 2, cz + (fx ? s * L : 0));
        for (const yy of [hh * 0.45, hh * 0.9]) box(M.timber, fx ? 0.9 : L + 0.3, 0.08, fx ? L + 0.3 : 0.9, cx, y0 + yy, cz);
        box(M.timber, fx ? 0.5 : 2.4, 0.3, fx ? 2.4 : 0.5, cx + fx * 1.2 + (fx ? 0 : L * 0.3), y0 + 0.15, cz + fz * 1.2 + (fx ? L * 0.3 : 0)); conseq.chantiers++; }
      if (b.interiorId) { interactables.push({ kind: 'enter', to: b.interiorId, x: built.out.x, z: built.out.z, r: 2.8, label: `Entrer : ${b.sign || (b.kind === 'temple' ? 'la chapelle' : b.dep ? 'la remise' : 'la maison')}` }); if (b.dep) depDoors.push({ it: interactables[interactables.length - 1], b, y0 }); }
      // L'escalier de la coursive mène droit à l'étage
      for (const q of built.surfaces || []) surfaces.push({ ...q, c: Math.cos(q.rot), s: Math.sin(q.rot) });
      if (b.interiorId && built.stair && DB.zones[b.interiorId.replace(/~0$/, '~1')]) interactables.push({ kind: 'enter', to: b.interiorId.replace(/~0$/, '~1'), at: { link: '-' }, x: built.stair.x, z: built.stair.z, r: 2.6, minY: built.stair.y - 0.6, label: `Entrer à l'étage par la galerie${b.sign ? ' : ' + b.sign : ''}` }); // il faut être monté sur la galerie
      for (const o of built.boxes) addBox(o);
    } else if (b.kind === 'well') {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 1.1, 12), M.stone); w.position.set(b.x, y0 + 0.55, b.z); group.add(w);
      box(M.timber, 0.18, 2.4, 0.18, b.x - 1.1, y0 + 1.6, b.z); box(M.timber, 0.18, 2.4, 0.18, b.x + 1.1, y0 + 1.6, b.z);
      const r = new THREE.Mesh(roofGeo(2, 3, 0.9), M.roof); r.position.set(b.x, y0 + 2.8, b.z); r.rotation.y = Math.PI / 2; group.add(r);
      addCircle(b.x, b.z, 1.5);
    } else if (b.kind === 'barrow') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex('grass', 6), color: 0x9a9a70 }));
      dome.scale.y = 0.6; dome.position.set(b.x, y0 - 0.6, b.z); group.add(dome);
      const fz = b.z + 8.2, fy = heightAt(b.x, fz + 1);
      box(M.rock, 1.2, 4, 1.6, b.x - 1.9, fy + 1.8, fz); box(M.rock, 1.2, 4, 1.6, b.x + 1.9, fy + 1.8, fz); box(M.rock, 6, 1.1, 2, b.x, fy + 4.2, fz);
      box(M.dark, 2.7, 3.7, 0.6, b.x, fy + 1.8, fz - 0.3);
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2 + 0.3, sx = b.x + Math.cos(a) * 14, sz = b.z + Math.sin(a) * 14;
        if (Math.abs(sx - b.x) < 4 && sz > b.z) continue;
        const st = box(M.rock, 1, 2.6 + hash(i, 3) * 1.6, 0.7, sx, heightAt(sx, sz) + 1.2, sz); st.rotation.y = a; st.rotation.z = (hash(i, 7) - 0.5) * 0.3;
        addCircle(sx, sz, 0.7);
      }
      addCircle(b.x, b.z, 7.6);
      interactables.push({ kind: 'enter', to: b.to, x: b.x, z: fz + 1.6, r: 3.6, label: 'Entrer dans le tumulus' });
    }
  }
  // Enceinte (monastère) : murs de pierre, porte au sud
  // Portes de ville et de forteresse. Une porte a ses vantaux : ouverts et rabattus le jour, fermés la nuit et sous alerte
  // (updateGates dans game.js). Une grande porte a ses deux gardes en faction. nx, nz : vers l'extérieur.
  const townGates = [], gardes = [], Mgate = new THREE.MeshLambertMaterial({ map: tex('planks', 2), color: 0x6a5238 }), Mbar = new THREE.MeshLambertMaterial({ color: 0x2c2c30 });
  const porte = (gx, gz, ang, dw, dh, grand, old, guet = grand) => { const y = heightAt(gx, gz), ux = Math.cos(ang), uz = -Math.sin(ang); let nx = -uz, nz = ux; if (nx * gx + nz * gz < 0) { nx = -nx; nz = -nz; } // u : le long du mur ; n : vers le dehors
    const leaf = new THREE.Group(); leaf.position.set(gx, y, gz); leaf.rotation.y = ang; leaf.visible = false; group.add(leaf);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.35), Mgate); pl.position.y = dh / 2; leaf.add(pl);
    for (const yy of [0.6, dh * 0.5, dh - 0.6]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(dw, 0.22, 0.5), M.iron || Mbar); bar.position.y = yy; leaf.add(bar); }
    const ouverts = new THREE.Group(); ouverts.position.set(gx, y, gz); ouverts.rotation.y = ang; group.add(ouverts); // les deux vantaux rabattus vers l'intérieur, contre les jambages
    const dedans = Math.sign(-(nx * -uz + nz * ux)) || 1; // côté intérieur, dans le repère de la porte (axe z local)
    for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.3, dh, dw / 2), Mgate); v.position.set(s * (dw / 2 - 0.15), dh / 2, dedans * dw / 4); ouverts.add(v); for (const yy of [0.6, dh - 0.6]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, dw / 2), M.iron || Mbar); bar.position.set(s * (dw / 2 - 0.15), yy, dedans * dw / 4); ouverts.add(bar); } }
    const solid = { x: gx, z: gz, hw: dw / 2 + 0.2, hd: 0.5, rot: ang, wall: true, off: true }; addBox(solid);
    const gate = { x: gx, z: gz, nx, nz, w: dw, main: grand, old: !!old, leaf, ouverts, solid, openUntil: 0 }; townGates.push(gate);
    if (grand) interactables.push({ kind: 'gate', gate, x: gx, z: gz, r: 5.5, label: 'Frapper à la porte', hidden: true });
    if (guet) for (const s of [-1, 1]) { const px = gx + ux * s * (dw / 2 - 0.45) - nx * 2.6, pz = gz + uz * s * (dw / 2 - 0.45) - nz * 2.6; // deux gardes en faction, juste derrière la porte
        const a = createActor(sentinelle(`${id}:porte${townGates.length}:${s}`, s < 0 ? 'garde' : grand ? 'veteran' : 'garde'), 1.8, 'garde:' + townGates.length + s); a.pnj = figurant(`${id}:porte${townGates.length}:${s}`, s < 0 ? 'garde' : grand ? 'veteran' : 'garde', a, { sentinelle: true, doing: 'monte la garde à la porte' }); a.activite?.('garde'); a.obj.position.set(px, heightAt(px, pz), pz); a.face(Math.atan2(nx, nz)); a.pose('idle'); group.add(a.obj); gardes.push(a); addCircle(px, pz, 0.45);
        interactables.push({ kind: 'parole', x: px, z: pz, r: 2.6, label: 'Parler au garde', text: old ? '« Poterne de la vieille ville. On ferme à la nuit. »' : '« On ferme les portes à la nuit tombée, et plus tôt les jours de crainte. Après, il faut frapper et payer le guet. Circulez. »' }); }
    return gate; };
  // Chemin de ronde : une galerie de bois accrochée au côté intérieur du mur, où l'on marche ; on y monte par un escalier.
  // (xa, za) → (xb, zb) : le pan de mur ; Y : hauteur du plancher ; ep : demi-épaisseur du mur ; escalier : du côté de a.
  const ronde = (xa, za, xb, zb, Y, ep, escalier, garde) => { const dx = xb - xa, dz = zb - za, len = Math.hypot(dx, dz) || 1, rot = Math.atan2(-dz, dx), mx = (xa + xb) / 2, mz = (za + zb) / 2; let nx = -dz / len, nz = dx / len, sg = 1; if (nx * mx + nz * mz > 0) { nx = -nx; nz = -nz; sg = -1; } // n : vers l'intérieur
    const cx = mx + nx * (ep + 1.35), cz = mz + nz * (ep + 1.35), y = heightAt(cx, cz), c = Math.cos(rot), s = Math.sin(rot);
    const pl = box(M.timber, len + 0.6, 0.14, 2.1, cx, Y - 0.07, cz); pl.rotation.y = rot; surfaces.push({ x: cx, z: cz, hw: len / 2 + 0.3, hd: 1.05, rot, c, s, y0: Y, y1: Y });
    const rl = box(M.timber, len + 0.6, 0.1, 0.1, cx + nx * 1.0, Y + 0.95, cz + nz * 1.0); rl.rotation.y = rot; // main courante côté cour
    for (let k = 0; k <= Math.round(len / 3); k++) { const f = k / Math.max(1, Math.round(len / 3)) - 0.5, px = cx + dx * f + nx * 0.95, pz = cz + dz * f + nz * 0.95; box(M.timber, 0.16, Y - heightAt(px, pz) + 1.0, 0.16, px, (Y + 1.0 + heightAt(px, pz)) / 2, pz); } // poteaux
    if (escalier) { const L = Math.min(len, Math.max(5, (Y - y) * 1.5)), ex = xa + dx / len * (L / 2 + 0.3) + nx * (ep + 3.4), ez = za + dz / len * (L / 2 + 0.3) + nz * (ep + 3.4), y0 = heightAt(xa + nx * (ep + 3.4), za + nz * (ep + 3.4)), r2 = rot + Math.PI / 2;
      surfaces.push({ x: ex, z: ez, hw: 1.0, hd: L / 2, rot: r2, c: Math.cos(r2), s: Math.sin(r2), y0, y1: Y });
      const n = Math.max(6, Math.round((Y - y0) / 0.32)); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, sx = xa + dx / len * (0.3 + L * f) + nx * (ep + 3.4), sz = za + dz / len * (0.3 + L * f) + nz * (ep + 3.4), st = box(M.timber, L / n + 0.05, 0.12, 1.9, sx, y0 + (Y - y0) * f, sz); st.rotation.y = rot; } // marches
      const lim = box(M.timber, 0.14, Y - y0 + 0.2, 0.14, xa + dx / len * (0.3 + L) + nx * (ep + 4.3), (Y + y0) / 2, za + dz / len * (0.3 + L) + nz * (ep + 4.3)); lim.rotation.y = rot; }
    if (garde) { const a = createActor(sentinelle(`${id}:ronde${surfaces.length}`, 'garde'), 1.8, 'ronde:' + surfaces.length); a.pnj = figurant(`${id}:ronde${surfaces.length}`, 'garde', a, { sentinelle: true, doing: 'fait sa ronde sur le rempart' }); a.activite?.('garde'); a.obj.position.set(cx, Y, cz); a.face(Math.atan2(-nx, -nz)); a.pose('idle'); group.add(a.obj); gardes.push(a); }
    void sg; };
  if (cfg.enclosure) {
    const e = cfg.enclosure, x0 = e.x - e.w / 2, x1 = e.x + e.w / 2, z0 = e.z - e.d / 2, z1 = e.z + e.d / 2;
    const wall = (xa, za, xb, zb) => { box(M.stone, Math.abs(xb - xa) + 0.9, 3.4, Math.abs(zb - za) + 0.9, (xa + xb) / 2, 1.7, (za + zb) / 2); aabbs.push({ x0: Math.min(xa, xb) - 0.65, x1: Math.max(xa, xb) + 0.65, z0: Math.min(za, zb) - 0.65, z1: Math.max(za, zb) + 0.65 }); };
    wall(x0, z0, x1, z0); wall(x0, z0, x0, z1); wall(x1, z0, x1, z1); wall(x0, z1, e.x - 3, z1); wall(e.x + 3, z1, x1, z1);
    if (e.towers) { // château : tours rondes aux angles, châtelet d'entrée
      for (const [tx, tz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 9, 14), M.stone); t.position.set(tx, 4.5, tz); group.add(t);
        const c = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.5, 14), M.roof); c.position.set(tx, 11.2, tz); group.add(c);
        addCircle(tx, tz, 3.9);
      }
      for (const sx of [-1, 1]) { box(M.stone, 3, 7.5, 4, e.x + sx * 4.4, 3.75, z1); aabbs.push({ x0: e.x + sx * 4.4 - 1.7, x1: e.x + sx * 4.4 + 1.7, z0: z1 - 2.2, z1: z1 + 2.2 }); }
      box(M.stone, 6, 2.2, 3.4, e.x, 6.4, z1);
      ronde(e.x + 6.2, z1, x1 - 4, z1, 2.2, 0.45, true, true); ronde(e.x - 6.2, z1, x0 + 4, z1, 2.2, 0.45, true, false); // chemin de ronde de part et d'autre du châtelet
    }
    porte(e.x, z1, 0, e.towers ? 5.4 : 5.6, e.towers ? 4.6 : 3.2, true, false, !!e.towers); // la porte de l'enceinte : château (avec son guet) ou monastère
  }
  // Routes qui partent du lieu : un poteau indicateur à chaque sortie
  const roadsOut = stream ? roadExits(place) : [];
  const roadSigns = roadsOut.map((r) => { const l = Math.hypot(r.fx - r.x, r.fz - r.z) || 1; return { x: r.x - (r.fz - r.z) / l * (r.w / 2 + 1.2), z: r.z + (r.fx - r.x) / l * (r.w / 2 + 1.2), text: `${r.to.name} · ${r.km < 10 ? r.km.toFixed(1).replace('.', ',') : Math.round(r.km)} km par ${TIER_NAME[r.tier] || 'le chemin'}${r.state && r.state !== 'entretenue' ? ` (${r.state === 'abandonnée' ? 'voie abandonnée' : 'voie ' + r.state})` : ''}` }; });
  // Panneau du lieu à chaque entrée, de l'autre côté de la voie
  for (const r of roadsOut) { const l = Math.hypot(r.fx - r.x, r.fz - r.z) || 1; roadSigns.push({ x: r.x + (r.fz - r.z) / l * (r.w / 2 + 1.2), z: r.z - (r.fx - r.x) / l * (r.w / 2 + 1.2), text: `${cfg.name}${cfg.sub ? ' — ' + cfg.sub : ''}`, name: true }); }
  // Poteaux indicateurs aux carrefours de rase campagne : une planche par direction, avec la distance par la route
  // Le poteau se plante à la fourche réelle : là où deux routes, confondues jusque-là, se séparent (ou se croisent).
  // Sans fourche trouvée sur les chaussées dessinées, pas de poteau : jamais en pleine campagne.
  const xrRoads = place ? localRoads(place, 2100).filter((s) => s.e) : [];
  const dSeg = (px, pz, s) => { const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - s.ax - t * dx, pz - s.az - t * dz); };
  const forkNear = (cx, cz) => {
    const near = xrRoads.filter((s) => Math.abs((s.ax + s.bx) / 2 - cx) < 190 && Math.abs((s.az + s.bz) / 2 - cz) < 190); let best = null;
    for (const s of near) { const others = near.filter((o) => o.e !== s.e); if (!others.length) continue;
      const da = Math.min(...others.map((o) => dSeg(s.ax, s.az, o))), db = Math.min(...others.map((o) => dSeg(s.bx, s.bz, o)));
      for (const [x, z, d0, d1] of [[s.ax, s.az, da, db], [s.bx, s.bz, db, da]]) { if (d0 > 2.2 || d1 <= 2.2) continue; const sc = Math.hypot(x - cx, z - cz); // le point où les voies se quittent : confondues d'un côté, séparées de l'autre
        if (!best || sc < best.sc) { const l = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1; best = { sc, x, z, nx: -(s.bz - s.az) / l, nz: (s.bx - s.ax) / l, w: Math.max(s.w, ...others.filter((o) => dSeg(x, z, o) < 3).map((o) => o.w)) }; } } }
    if (!best) return null;
    for (const sg of [1, -1]) { const px = best.x + best.nx * sg * (best.w / 2 + 1.1), pz = best.z + best.nz * sg * (best.w / 2 + 1.1); if (!near.some((s) => dSeg(px, pz, s) < s.w / 2 + 0.5)) return [px, pz]; } // sur l'accotement, pas sur une chaussée
    return null; };
  { const vus = []; for (let i = roadSigns.length - 1; i >= 0; i--) { const q = roadSigns[i]; if (vus.some((v) => Math.hypot(v.x - q.x, v.z - q.z) < 4)) roadSigns.splice(i, 1); else vus.push(q); } } /* deux voies qui sortent au même endroit : un seul poteau */
  const poteaux = roadSigns.map((q) => [q.x, q.z]);
  if (place) for (const x of crossroadsNear(place, 1800)) {
    if (Math.hypot(x.x, x.z) < (cfg.built || 60) + 25) continue;
    const fk = forkNear(x.x, x.z); if (!fk) continue;
    const px = fk[0], pz = fk[1], y = heightAt(px, pz); if (poteaux.some((q) => Math.hypot(q[0] - px, q[1] - pz) < 14)) continue; poteaux.push([px, pz]); /* deux carrefours voisins ramenés à la même fourche : un seul poteau */
    box(M.timber, 0.22, 3.0, 0.22, px, y + 1.5, pz); addCircle(px, pz, 0.4);
    x.to.slice(0, 4).forEach((t, k) => { const bd = box(M.timber, 1.5, 0.32, 0.1, px + Math.cos(k * 1.3) * 0.5, y + 2.75 - k * 0.42, pz + Math.sin(k * 1.3) * 0.5); bd.rotation.y = -k * 1.3; });
    interactables.push({ kind: 'sign', text: 'Carrefour — ' + x.to.slice(0, 5).map((t) => `${t.name} ${t.km < 10 ? t.km.toFixed(1).replace('.', ',') : Math.round(t.km)} km`).join(' · '), x: px, z: pz, r: 3.4, label: 'Lire le poteau du carrefour' });
  }
  // Bornes de pierre le long des grandes routes et des chaussées, tous les 500 m : distance du lieu et de la prochaine étape
  if (place) { const seen = new Map();
    for (const s of localRoads(place, 1800)) { if (s.rank < 3) continue; if (!seen.has(s.e)) seen.set(s.e, []); seen.get(s.e).push(s); }
    for (const [e, segs] of seen) { const fromA = e.a === place, other = fromA ? e.b : e.a; if (e.a !== place && e.b !== place) continue; const list = fromA ? segs : [...segs].reverse(), total = roadKm(e);
      let d = Math.hypot(fromA ? list[0].ax : list[0].bx, fromA ? list[0].az : list[0].bz), next = Math.ceil(d / 500) * 500;
      for (const s of list) { const p = fromA ? [s.ax, s.az] : [s.bx, s.bz], q = fromA ? [s.bx, s.bz] : [s.ax, s.az], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        while (next <= d + len && next <= 1500) { const t = (next - d) / len, x = p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) / len * (s.w / 2 + 0.9), z = p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / len * (s.w / 2 + 0.9), y = heightAt(x, z);
          if (poteaux.some((q) => Math.hypot(q[0] - x, q[1] - z) < 8)) { next += 500; continue; } poteaux.push([x, z]); /* deux routes confondues sur ce tronçon : une seule borne, et pas au pied d'un poteau */
          box(M.stone, 0.42, 1.0, 0.3, x, y + 0.5, z); addCircle(x, z, 0.35);
          interactables.push({ kind: 'sign', text: `${cfg.name} ${(next / 1000).toFixed(1).replace('.', ',')} km · ${other.name} ${Math.max(0, total - next / 1000).toFixed(1).replace('.', ',')} km`, x, z, r: 2.6, label: 'Lire la borne' }); next += 500; }
        d += len; } } }
  // Dépendances : potagers, vergers, cours, enclos, cimetières, champ de foire, terrain de la milice
  const YARD = { potager: 0x5d4a2c, verger: 0x648c3e, cour: 0x8b7a5c, enclos: 0x7a9a46, cimetiere: 0x5a7a3e, foire: 0x8f7d58, milice: 0x95845f }, yardMat = {};
  const Mrow = new THREE.MeshLambertMaterial({ color: 0x4e8a34 }), Mleaf = new THREE.MeshLambertMaterial({ color: 0x3f7a30 }), Mrail = new THREE.MeshLambertMaterial({ map: tex('planks', 1), color: 0x7a6248 });
  // Fruitiers plantés un à un (vergers, cours) : on garde leur place pour changer de feuillage avec la saison
  const FRUIT = ['pommier', 'poirier', 'cerisier', 'prunier'], orchard = [];
  const fruit = (sp, x, z, s) => { const t = { sp, x, y: heightAt(x, z), z, s, ry: hash(x * 3.1, z * 1.3) * 6.28, obj: null }; orchard.push(t); addCircle(x, z, 0.3); };
  const dressOrchard = (season) => { for (const t of orchard) { if (t.obj) group.remove(t.obj); t.obj = prop(`v_${t.sp}_${season}`, t.s); if (!t.obj) { t.obj = new THREE.Mesh(new THREE.ConeGeometry(1.25 * t.s * 2, 2.4 * t.s * 2, 7), Mleaf); t.obj.position.y = 2.5; } t.obj.position.set(t.x, t.y + (t.obj.isMesh ? 2.2 : 0), t.z); t.obj.rotation.y = t.ry; group.add(t.obj); } };
  const courtMat = new THREE.MeshLambertMaterial({ map: tex('cobble', 2), color: 0xb0a898, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -1.5 });
  for (const yd of cfg.yards || []) {
    const c = Math.cos(yd.rot), s = Math.sin(yd.rot), L = (lx, lz) => [yd.x + lx * c + lz * s, yd.z - lx * s + lz * c], y0 = heightAt(yd.x, yd.z);
    const at = (m, w2, h, d, lx, ly, lz, turn = 0) => { const [x, z] = L(lx, lz), o = box(m, w2, h, d, x, y0 + ly, z); o.rotation.y = yd.rot + turn; return o; };
    const m = (yardMat[yd.kind] = yardMat[yd.kind] || new THREE.MeshLambertMaterial({ color: YARD[yd.kind] || 0x6f9a3c, map: tex('path', 3), polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -1.5 }));
    const g = new THREE.PlaneGeometry(yd.hw * 2, yd.hd * 2); g.rotateX(-Math.PI / 2);
    const pl = new THREE.Mesh(g, m); pl.position.set(yd.x, y0 + 0.08, yd.z); pl.rotation.y = yd.rot; group.add(pl);
    if (yd.kind === 'potager') for (let k = 0, n = Math.max(2, Math.floor(yd.hd * 2 / 1.3)); k < n; k++) at(Mrow, yd.hw * 1.7, 0.28, 0.45, 0, 0.2, -yd.hd + (k + 0.5) * yd.hd * 2 / n); // rangs de légumes
    // Verger : des fruitiers du pack, une espèce par verger ; ailleurs, un arbre fruitier isolé dans une cour ou un potager
    if (yd.kind === 'verger') { const sp = FRUIT[Math.floor(hash(yd.x * 0.37, yd.z * 0.91) * 4)], nx = yd.hw > 4 ? 3 : 2, nz = yd.hd > 4 ? 3 : 2;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (hash(yd.x + i * 3.3, yd.z + j * 7.1) < 0.15) continue; const [x, z] = L((nx > 1 ? i / (nx - 1) - 0.5 : 0) * yd.hw * 1.3, (nz > 1 ? j / (nz - 1) - 0.5 : 0) * yd.hd * 1.3); fruit(sp, x, z, 0.8 + hash(x, z) * 0.25); } }
    else if (['cour', 'potager', 'enclos'].includes(yd.kind) && hash(yd.x * 1.7, yd.z * 0.3) < 0.3 && yd.hw > 2.6) { const [x, z] = L(-yd.hw * 0.55, -yd.hd * 0.5); fruit(FRUIT[Math.floor(hash(yd.z, yd.x) * 4)], x, z, 0.75 + hash(x, z) * 0.2); }
    // clôture : claie de bois, ou muret de pierre pour un cimetière ; une ouverture au milieu du côté de la maison
    const townCourt = yd.kind === 'cour' && (cfg.ramparts || []).length > 0, stone = yd.kind === 'cimetiere' || townCourt, fm = stone ? M.stone : Mrail, fh = stone ? 0.9 : 1, ft = stone ? 0.45 : 0.12;
    const side = (lx0, lz0, lx1, lz1) => { const len = Math.hypot(lx1 - lx0, lz1 - lz0), mx = (lx0 + lx1) / 2, mz = (lz0 + lz1) / 2, turn = lx0 === lx1 ? Math.PI / 2 : 0; if (stone) at(fm, len + ft, fh, ft, mx, fh / 2, mz, turn); else { at(fm, len, 0.12, ft, mx, 0.9, mz, turn); at(fm, len, 0.12, ft, mx, 0.5, mz, turn); for (let d = 0; d <= len; d += 2.4) at(fm, 0.14, 1, 0.14, lx0 + (lx1 - lx0) * d / len, 0.5, lz0 + (lz1 - lz0) * d / len); } const [x, z] = L(mx, mz); addBox({ x, z, hw: len / 2, hd: 0.25, rot: yd.rot + turn }); };
    side(-yd.hw, -yd.hd, yd.hw, -yd.hd); side(-yd.hw, -yd.hd, -yd.hw, yd.hd); side(yd.hw, -yd.hd, yd.hw, yd.hd);
    side(-yd.hw, yd.hd, -1.3, yd.hd); side(1.3, yd.hd, yd.hw, yd.hd);
    const deco = (model, lx, lz, sc = 1, solid = 0) => { const o = prop(model, sc); if (!o) return; const [x, z] = L(lx, lz); o.position.set(x, y0, z); o.rotation.y = yd.rot + (hash(x, z) - 0.5) * 0.6; group.add(o); if (solid) addCircle(x, z, solid); };
    if (stone) for (let k = 0; k < 9; k++) deco(['gravestone', 'grave_A', 'gravemarker_A', 'grave_B'][k % 4], (hash(k, yd.x) - 0.5) * yd.hw * 1.6, (hash(yd.z, k) - 0.5) * yd.hd * 1.6, 0.85);
    if (yd.kind === 'foire') { deco('trough', -yd.hw * 0.5, -yd.hd * 0.6, 1.2, 0.8); deco('trough', yd.hw * 0.4, -yd.hd * 0.55, 1.2, 0.8); deco('hay_bale', yd.hw * 0.6, yd.hd * 0.3, 1.2, 0.7); deco('hay_pile', -yd.hw * 0.6, yd.hd * 0.2, 1.3, 0.8); }
    if (yd.kind === 'milice') { for (const lx of [-0.55, 0.55]) deco('cible', lx * yd.hw, -yd.hd * 0.75, 1, 0.4); deco('q_dummy', 0, -yd.hd * 0.5, 1.1, 0.4); deco('q_dummy', -yd.hw * 0.35, yd.hd * 0.1, 1.1, 0.4); deco('q_weaponstand', yd.hw * 0.7, yd.hd * 0.4, 1.2, 0.8); deco('hay_bale', -yd.hw * 0.7, yd.hd * 0.4, 1.1, 0.7); }
    if (yd.kind === 'enclos' && hash(yd.x, yd.z) < 0.5) deco('trough', 0, -yd.hd * 0.6, 1, 0.7);
    if (townCourt) { pl.material = courtMat; if (hash(yd.x, yd.z + 1) < 0.5) deco(hash(yd.z, 2) < 0.5 ? 't_barrel_open_water' : 't_woodpile', -yd.hw * 0.5, yd.hd * 0.3, 1.1, 0.6); }
    if (yd.kind === 'cour' && hash(yd.z, yd.x) < 0.6) deco(hash(yd.x, 3) < 0.5 ? 'tas_de_bois' : 'barrel', yd.hw * 0.5, -yd.hd * 0.5, 1.1, 0.6);
  }
  // Port fluvial : ponton de planches sur pieux, barques amarrées, ballots sur le quai
  if (cfg.quay) { const Q = cfg.quay, ang = Math.atan2(Q.nx, Q.nz), yq = Math.max(heightAt(Q.x, Q.z), -0.1) + 0.25, Mb = new THREE.MeshLambertMaterial({ map: tex('planks', 1), color: 0x8a7458 });
    const at = (geo, m, lx, y, lz, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(Q.x + lx * Q.nz + lz * Q.nx, y, Q.z - lx * Q.nx + lz * Q.nz); o.rotation.y = ang + ry; group.add(o); return o; }; // lz : vers le bourg ; lx : le long de la berge
    at(new THREE.BoxGeometry(14, 0.18, 3), Mb, 0, yq, 0);                                   // quai le long de la berge
    at(new THREE.BoxGeometry(2.2, 0.16, 9), Mb, 0, yq - 0.02, -5.5);                         // ponton avancé sur l'eau
    for (const lx of [-6.5, -2, 2, 6.5]) at(new THREE.BoxGeometry(0.28, 2.2, 0.28), M.timber, lx, yq - 0.9, -1.3);
    for (const lz of [-4, -7, -9.7]) for (const lx of [-1, 1]) at(new THREE.BoxGeometry(0.24, 2.6, 0.24), M.timber, lx, yq - 1.0, lz);
    for (const [lx, lz, ry] of [[3.4, -6.5, 0.2], [-3.6, -4.5, -0.3], [4.2, -2.8, 1.4]]) { // barques : fond, bordés, banc
      at(new THREE.BoxGeometry(1.5, 0.2, 4.4), Mb, lx, -0.38, lz, ry); for (const sx of [-0.75, 0.75]) at(new THREE.BoxGeometry(0.12, 0.55, 4.4), M.timber, lx + sx * Math.cos(ry), -0.12, lz - sx * Math.sin(ry), ry); at(new THREE.BoxGeometry(1.4, 0.1, 0.4), M.timber, lx, -0.05, lz, ry); }
    for (const [m, lx, lz] of [['t_crate_stack', -5, 0.3], ['t_barrel', 5.2, 0.4], ['t_sack_pile', -2.6, 0.6], ['t_rope_coil', 2.4, 0.7]]) { const o = prop(m, 1.15); if (o) { o.position.set(Q.x + lx * Q.nz + lz * Q.nx, yq + 0.09, Q.z - lx * Q.nx + lz * Q.nz); group.add(o); } }
    surfaces.push({ x: Q.x, z: Q.z, hw: 7, hd: 1.5, rot: ang, c: Math.cos(ang), s: Math.sin(ang), y0: yq + 0.09, y1: yq + 0.09 });
  }
  // Regards d'égout : une grille de fer dans la rue, par où l'on descend
  for (const gr of cfg.grates || []) {
    const y = heightAt(gr.x, gr.z), rim = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.16, 14), M.stone), bars = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.2, 14), new THREE.MeshLambertMaterial({ color: 0x1c1c20 }));
    rim.position.set(gr.x, y + 0.2, gr.z); bars.position.set(gr.x, y + 0.22, gr.z); group.add(rim, bars);
    for (let k = -2; k <= 2; k++) box(M.iron || M.timber, 0.07, 0.06, 1.5 - Math.abs(k) * 0.22, gr.x + k * 0.3, y + 0.34, gr.z);
    interactables.push({ kind: 'link', to: gr.to, link: gr.link, x: gr.x, z: gr.z, r: 2.6, label: 'Descendre dans les égouts' });
  }
  // Passages voûtés : un étage de colombage enjambe la venelle, entre deux maisons
  for (const ar of cfg.arches || []) {
    const gA = new THREE.Group(), span = ar.w + 2.2, y = heightAt(ar.x, ar.z), add = (geo, m, x, yy, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); o.rotation.set(rx, 0, rz); gA.add(o); return o; };
    add(new THREE.BoxGeometry(span, 0.3, 3.4), M.timber, 0, 3.05, 0);                                   // sablière et solives
    for (const sz of [-1.5, 0, 1.5]) add(new THREE.BoxGeometry(span, 0.22, 0.22), M.timber, 0, 2.86, sz);
    add(new THREE.BoxGeometry(span - 0.1, 2.3, 3.1), M.plaster, 0, 4.35, 0);                             // la chambre au-dessus du passage
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.2, 2.3, 0.2), M.timber, sx * (span / 2 - 0.1), 4.35, sz * 1.56);
    for (const sz of [-1, 1]) { add(new THREE.BoxGeometry(span, 0.2, 0.12), M.timber, 0, 5.4, sz * 1.58); add(new THREE.BoxGeometry(0.9, 1, 0.1), M.win, 0, 4.5, sz * 1.57); }
    for (const sx of [-1, 1]) for (const sz of [-1.45, 1.45]) add(new THREE.BoxGeometry(0.18, 1.5, 0.18), M.timber, sx * (ar.w / 2 + 0.25), 2.45, sz, 0, sx * 0.7); // aisseliers
    for (const sz of [-1, 1]) add(new THREE.BoxGeometry(span + 0.5, 0.16, 2.3), M.roof, 0, 6.05, sz * 0.9, sz * 0.62); // toit à deux pans, faîte en travers de la venelle
    gA.position.set(ar.x, y, ar.z); gA.rotation.y = ar.rot + Math.PI / 2; group.add(gA);
  }
  // Remparts : palissade de bois ou mur de pierre crénelé, tours rondes, portes là où passent les grandes rues et les routes
  for (const rp of cfg.ramparts || []) {
    const stone = rp.kind === 'pierre', H = stone ? (rp.old ? 5.2 : 6.6) : 3.4, T = stone ? 1.7 : 0.5, mat = stone ? M.stone : M.timber;
    // La vieille enceinte, prise dans la ville, a aussi une poterne à chaque venelle qui la croise
    const ways = [...(cfg.streets || []).filter((s) => s.main || rp.old).map((s) => [s.a, s.b, s.w, s.main]), ...cfg.paths.filter((q) => !q.generated).flatMap((q) => q.slice(1).map((b, i) => [q[i], b, 3.4, true])), ...roadsOut.map((r) => [[r.x, r.z], [r.fx, r.fz], r.w, true])];
    // Les portes sont des ouvertures de largeur fixée, là où une voie franchit réellement le mur : une grande porte
    // de la largeur de la rue (4 à 6,5 m), une poterne de 2,6 m. Une voie qui longe le mur n'y ouvre rien.
    const ring = rp.pts, cum = [0]; for (let i = 1; i < ring.length; i++) cum.push(cum[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]));
    const total = cum[cum.length - 1], gates = [];
    for (const [u, v, ww, main] of ways) for (let i = 1; i < ring.length; i++) {
      const p = ring[i - 1], q = ring[i], rx = q[0] - p[0], rz = q[1] - p[1], sx = v[0] - u[0], sz = v[1] - u[1], den = rx * sz - rz * sx; if (Math.abs(den) < 1e-6) continue;
      const t = ((u[0] - p[0]) * sz - (u[1] - p[1]) * sx) / den, k = ((u[0] - p[0]) * rz - (u[1] - p[1]) * rx) / den; if (t < 0 || t > 1 || k < 0 || k > 1) continue;
      const sin = Math.abs(den) / (Math.hypot(rx, rz) * Math.hypot(sx, sz) || 1); if (sin < 0.35) continue; // voie presque parallèle au mur
      gates.push({ s: cum[i - 1] + t * (cum[i] - cum[i - 1]), w: (main ? Math.min(5.5, Math.max(4, ww + 0.4)) / Math.max(0.8, sin) : 2.6) + (stone ? (main ? 4.2 : 2) : 1.4), main }); // passage libre + emprise des deux piliers
    }
    if (!gates.length && roadsOut[0]) { let b = 0, bd = 1e9; ring.forEach((p, i) => { const d = Math.hypot(p[0] - roadsOut[0].x, p[1] - roadsOut[0].z); if (d < bd) { bd = d; b = i; } }); gates.push({ s: cum[b], w: 5 + (stone ? 4.2 : 1.4), main: true }); }
    gates.sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0)); // les grandes portes d'abord ; une voisine trop proche est abandonnée
    const kept = []; for (const g of gates) { if (!kept.some((h) => { const d = Math.abs(h.s - g.s); return Math.min(d, total - d) < (h.w + g.w) / 2 + (g.main ? 14 : 6); })) kept.push(g); }
    const at = (s) => { s = ((s % total) + total) % total; let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [ring[i - 1][0] + (ring[i][0] - ring[i - 1][0]) * f, ring[i - 1][1] + (ring[i][1] - ring[i - 1][1]) * f]; };
    const cuts = kept.flatMap((g) => [{ s: ((g.s - g.w / 2) % total + total) % total, open: true, main: g.main, w: g.w }]).sort((a, b) => a.s - b.s);
    const P = [], open = [], big = [];
    if (!cuts.length) { for (let s = 0; s < total - 1; s += total / Math.max(3, Math.round(total / 6))) { P.push(at(s)); open.push(false); big.push(false); } }
    cuts.forEach((c, k) => { // un pan ouvert, puis des pans pleins d'environ 6 m jusqu'à la porte suivante
      P.push(at(c.s)); open.push(true); big.push(c.main);
      const from = c.s + c.w, to = k + 1 < cuts.length ? cuts[k + 1].s : cuts[0].s + total, n = Math.max(1, Math.round((to - from) / 6));
      for (let j = 0; j < n; j++) { P.push(at(from + (to - from) * j / n)); open.push(false); big.push(false); }
    });
    const N = P.length; rp.gates = cuts.map((c) => ({ at: at(c.s + c.w / 2), w: c.w, main: c.main })); // pour la carte et les contrôles
    let grand = false; // la porte en cours est-elle une grande porte (rue principale) ou une simple poterne ?
    const first = Math.max(0, open.indexOf(false)); // on part d'un pan de mur plein, pour ne pas couper une porte en deux
    const post = (p, rot) => { // pilier de porte : tour carrée coiffée, ou gros poteau ; simple jambage pour une poterne
      const y = heightAt(p[0], p[1]);
      if (stone && !grand) { const j = box(mat, 1.8, H + 0.8, 2.2, p[0], y + (H + 0.8) / 2 - 0.3, p[1]); j.rotation.y = rot; addBox({ x: p[0], z: p[1], hw: 1, hd: 1.2, rot, wall: true }); return; }
      if (!stone) { box(mat, 0.9, H + 1.5, 0.9, p[0], y + (H + 1.5) / 2, p[1]); addCircle(p[0], p[1], 0.7); return; }
      const t = box(mat, 3.8, H + 3.4, 3.8, p[0], y + (H + 3.4) / 2 - 0.3, p[1]); t.rotation.y = rot;
      const c = new THREE.Mesh(new THREE.ConeGeometry(3.3, 2.6, 4), M.roof); c.position.set(p[0], y + H + 4.4, p[1]); c.rotation.y = rot + Math.PI / 4; group.add(c);
      addBox({ x: p[0], z: p[1], hw: 2.1, hd: 2.1, rot, wall: true });
    };
    let gateFrom = null, sinceTower = 4, rondeApres = 0; const ditch = [];
    for (let n = 0; n < N; n++) {
      const i = (first + n) % N, p = P[i], q = P[(i + 1) % N], dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz) || 1, rot = Math.atan2(-dz, dx), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, y = heightAt(mx, mz);
      if (open[i]) { if (!gateFrom) { gateFrom = p; grand = false; for (let k = i; open[k % N] && k < i + N; k++) if (big[k % N]) grand = true; post(p, rot); } continue; }
      if (gateFrom) { // fin d'une porte : second pilier et linteau
        post(p, rot);
        const gl = Math.hypot(p[0] - gateFrom[0], p[1] - gateFrom[1]), lt = box(mat, gl, stone ? 1.8 : 0.5, stone ? 2.2 : 0.5, (p[0] + gateFrom[0]) / 2, heightAt(p[0], p[1]) + H + (stone ? 0.4 : 0.6), (p[1] + gateFrom[1]) / 2); lt.rotation.y = Math.atan2(-(p[1] - gateFrom[1]), p[0] - gateFrom[0]);
        // Vantaux : fermés la nuit et en cas d'alerte (voir updateGates dans game.js)
        const gx = (p[0] + gateFrom[0]) / 2, gz = (p[1] + gateFrom[1]) / 2, ang = lt.rotation.y, dw = Math.max(1.6, gl - (stone ? (grand ? 3.8 : 1.8) : 0.9)), dh = stone ? H - 0.6 : H - 0.2;
        porte(gx, gz, ang, dw, dh, grand, rp.old); if (grand && stone && !rp.old) rondeApres = 3; // une grande porte de pierre a son chemin de ronde
        gateFrom = null; sinceTower = 0;
      }
      if (stone && !rp.old && !open[(i + 1) % N] && !open[(i + N - 1) % N]) { // fossé boueux au pied du mur, interrompu devant les portes
        const o = (u, d) => { const l = Math.hypot(u[0], u[1]) || 1; return [u[0] + u[0] / l * d, heightAt(u[0], u[1]) + 0.09, u[1] + u[1] / l * d]; };
        const a1 = o(p, 4.5), a2 = o(p, 10.5), b1 = o(q, 4.5), b2 = o(q, 10.5); ditch.push(...a1, ...b1, ...a2, ...a2, ...b1, ...b2);
      }
      const m = box(mat, len + 0.5, H, T, mx, y + H / 2 - 0.3, mz); m.rotation.y = rot;
      addBox({ x: mx, z: mz, hw: len / 2 + 0.25, hd: T / 2 + 0.25, rot, wall: true });
      if (rondeApres > 0) { ronde(p[0], p[1], q[0], q[1], y + H - 1.6, T / 2 + 0.25, rondeApres === 3, rondeApres === 2); rondeApres--; }
      if (stone) for (const k of [-1, 0, 1]) { const mm = box(mat, 1.1, 0.9, T, mx + k * dx / len * 2.1, y + H + 0.1, mz + k * dz / len * 2.1); mm.rotation.y = rot; } // créneaux
      else { const st = box(mat, len + 0.5, 0.5, T * 0.6, mx, y + H + 0.1, mz); st.rotation.y = rot; }
      if (stone && ++sinceTower >= 8 && !open[(i + 1) % N] && !open[(i + 2) % N]) { // tour ronde tous les 50 m environ
        const r = rp.old ? 2.5 : 3.2, t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, H + 3, 12), mat); t.position.set(q[0], heightAt(q[0], q[1]) + (H + 3) / 2 - 0.3, q[1]); group.add(t);
        const c = new THREE.Mesh(new THREE.ConeGeometry(r + 0.5, 3.4, 12), M.roof); c.position.set(q[0], heightAt(q[0], q[1]) + H + 4.4, q[1]); group.add(c);
        addCircle(q[0], q[1], r + 0.2); sinceTower = 0; rondeApres = 0; // le chemin de ronde s'arrête à la tour
      }
    }
    if (ditch.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ditch, 3)); g.computeVertexNormals(); group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x2f3a2c, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -1.5 }))); }
  }
  // Champs : parcelles cultivées, closes de haies, de murets, ou ouvertes
  const CROPS = { ble: 0xc9b458, vert: 0x6f9a3c, jachere: 0x7a6248, choux: 0x4f7f4a }, cropMat = {};
  const Mhedge = new THREE.MeshLambertMaterial({ color: 0x2f5a28 });
  for (const f of stream ? [] : (cfg.fields || [])) {
    if (roadsOut.some((r) => distSeg(f.x, f.z, [0, 0], [r.fx, r.fz]) < 20) || (cfg.streets || []).some((s) => s.main && distSeg(f.x, f.z, s.a, s.b) < 18)) continue; // la route ou la grande rue passe
    const m = (cropMat[f.crop] = cropMat[f.crop] || new THREE.MeshLambertMaterial({ color: CROPS[f.crop] || 0x6f9a3c, map: tex('path', 5), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    // la parcelle épouse le terrain : un quadrillage de 4 m posé sur le sol
    const nx = Math.max(1, Math.ceil(f.w / 4)), nz = Math.max(1, Math.ceil(f.d / 4)), pg = new THREE.PlaneGeometry(f.w, f.d, nx, nz); pg.rotateX(-Math.PI / 2);
    for (let i = 0, P = pg.attributes.position; i < P.count; i++) P.setY(i, heightAt(f.x + P.getX(i), f.z + P.getZ(i)) + 0.07);
    pg.computeVertexNormals(); const pl = new THREE.Mesh(pg, m); pl.position.set(f.x, 0, f.z); group.add(pl);
    if (f.edge === 'none') continue;
    const hedge = f.edge === 'hedge', hh = hedge ? 1.4 : 0.9, th = hedge ? 1 : 0.5, x0 = f.x - f.w / 2, x1 = f.x + f.w / 2, z0 = f.z - f.d / 2, z1 = f.z + f.d / 2;
    const seg = (xa, za, xb, zb) => { // haie ou muret, par tronçons de 4 m qui suivent la pente
      const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.ceil(L / 4));
      for (let i = 0; i < n; i++) { const x0 = xa + (xb - xa) * i / n, z0 = za + (zb - za) * i / n, x1 = xa + (xb - xa) * (i + 1) / n, z1 = za + (zb - za) * (i + 1) / n, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ya = Math.min(heightAt(x0, z0), heightAt(x1, z1), heightAt(cx, cz));
        box(hedge ? Mhedge : M.stone, Math.abs(x1 - x0) + th, hh + 0.8, Math.abs(z1 - z0) + th, cx, ya + (hh + 0.8) / 2 - 0.8 + Math.max(0, heightAt(cx, cz) - ya), cz); }
      aabbs.push({ x0: Math.min(xa, xb) - th / 2, x1: Math.max(xa, xb) + th / 2, z0: Math.min(za, zb) - th / 2, z1: Math.max(za, zb) + th / 2 }); };
    const gate = Math.abs(f.x) > Math.abs(f.z) ? (f.x > 0 ? 'w' : 'e') : (f.z > 0 ? 'n' : 's'); // barrière du côté du village
    const side = (k, xa, za, xb, zb) => { if (k !== gate) return seg(xa, za, xb, zb); const mx = (xa + xb) / 2, mz = (za + zb) / 2, ux = Math.sign(xb - xa) * 1.8, uz = Math.sign(zb - za) * 1.8; seg(xa, za, mx - ux, mz - uz); seg(mx + ux, mz + uz, xb, zb); };
    side('n', x0, z0, x1, z0); side('s', x0, z1, x1, z1); side('w', x0, z0, x0, z1); side('e', x1, z0, x1, z1);
  }
  for (const s of [...(cfg.signs || []), ...roadSigns]) {
    if (s.name) { const y = heightAt(s.x, s.z); box(M.timber, 0.16, 1.9, 0.16, s.x - 0.9, y + 0.95, s.z); box(M.timber, 0.16, 1.9, 0.16, s.x + 0.9, y + 0.95, s.z); box(M.plaster, 2.1, 0.7, 0.1, s.x, y + 1.6, s.z); interactables.push({ kind: 'sign', text: s.text, x: s.x, z: s.z, r: 3.2, label: 'Lire le panneau' }); continue; }
    const y = heightAt(s.x, s.z);
    box(M.timber, 0.2, 2.4, 0.2, s.x, y + 1.2, s.z); box(M.timber, 1.6, 0.5, 0.12, s.x, y + 2.1, s.z);
    interactables.push({ kind: 'sign', text: s.text, to: s.to, at: s.at, x: s.x, z: s.z, r: 3.5, label: s.to ? s.text : 'Lire le panneau' });
  }

  const solidAt = (x, z, los) => {
    if (stream ? stream.solidAt(x, z, los) : Math.abs(x) > B - 2 || Math.abs(z) > B - 2) return true;
    for (const a of aabbs) if (x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1) return true;
    const l = grid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell));
    if (l) for (const c of l) {
      if (c.off) continue; // vantail ouvert
      if (c.hw) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.c - dz * c.s) < c.hw && Math.abs(dx * c.s + dz * c.c) < c.hd) return true; continue; }
      if (los && c.r < 1) continue;
      if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return true;
    }
    return false;
  };
  const put = (model, x, z, s = 1, ry = 0, solid = 0) => {
    const o = prop(model, s); if (!o) return;
    o.position.set(x, heightAt(x, z), z); o.rotation.y = ry; group.add(o);
    if (solid) addCircle(x, z, solid);
  };
  for (const p of cfg.props || []) put(p.model, p.x, p.z, p.s, p.ry || 0, p.solid || 0);
  (cfg.scatter || []).forEach((sc, si) => {
    for (let i = 0; i < sc.n; i++) {
      const a = hash(i + si * 31, 11.3) * Math.PI * 2, r = Math.sqrt(hash(i + si * 31, 4.9)) * sc.r;
      const x = sc.x + Math.cos(a) * r, z = sc.z + Math.sin(a) * r;
      if (pathDist(x, z) < 3 || solidAt(x, z)) continue;
      put(sc.models[Math.floor(hash(i, si + 2.2) * sc.models.length)], x, z, (sc.s || 1) * (0.85 + hash(i, 8.1) * 0.4), sc.align ? 0 : hash(i, 6.6) * 6.28, sc.solid || 0);
    }
  });

  // Arbres (instanciés) : seulement hors province, le terrain continu plante les siens
  if (!stream) {
  const trees = [];
  for (let i = 0; i < 2600 && trees.length < 620; i++) {
    const x = (hash(i, 1.3) * 2 - 1) * (B + 20), z = (hash(i, 7.7) * 2 - 1) * (B + 20);
    const edge = Math.max(Math.abs(x), Math.abs(z));
    const dens = 0.16 + 0.5 * sstep(0.45, 0.7, noise2(x * 0.02 + 90, z * 0.02 + 31)) + sstep(B - 22, B, edge);
    if (hash(i, 19.1) > dens) continue;
    if (Math.hypot(x, z) < flat + 6 || pathDist(x, z) < 5) continue;
    if (hill && Math.hypot(x - hill.x, z - hill.z) < 22) continue;
    trees.push({ x, z, s: 1 + hash(i, 5.5) * 1.1, y: heightAt(x, z) });
  }
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 3, 6), new THREE.MeshLambertMaterial({ map: tex('bark', 1, 2) }), trees.length);
  const fmat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const fol1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 4.2, 7), fmat, trees.length);
  const fol2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 3.4, 7), fmat, trees.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c3 = new THREE.Color();
  trees.forEach((t, i) => {
    const sc = new THREE.Vector3(t.s, t.s, t.s);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i, 2) * 6);
    trunk.setMatrixAt(i, m4.compose(new THREE.Vector3(t.x, t.y + 1.4 * t.s, t.z), q, sc));
    fol1.setMatrixAt(i, m4.compose(new THREE.Vector3(t.x, t.y + 4.3 * t.s, t.z), q, sc));
    fol2.setMatrixAt(i, m4.compose(new THREE.Vector3(t.x, t.y + 6.4 * t.s, t.z), q, sc));
    const k = 0.75 + hash(i, 9) * 0.5; c3.setRGB(0.13 * k, 0.3 * k, 0.12 * k + sstep(30, 100, t.x) * 0.02);
    fol1.setColorAt(i, c3); fol2.setColorAt(i, c3.multiplyScalar(1.15));
    addCircle(t.x, t.z, 0.45);
  });
  group.add(trunk, fol1, fol2);
  }

  // PNJ
  for (const n of cfg.npcs || []) {
    if (n.membre) { appliquer(n); if (n.absent) continue; n.fonction = FONCTION_DU_METIER[n.job] || undefined; } // habitant d'un foyer : son âge du jour ; pas encore né, trop petit ou mort : absent
    if (n.recrue && flags.compagnie?.[n.recrue]) continue;
    vetir(n); /* personnage particulier : l'allure de sa fonction (aubergiste, forgeron, prêtre, garde…) */ // ce compagnon a déjà rejoint la compagnie (ou c'est le personnage du joueur)
    const actor = createActor(n.artSecours && n.art?.kind === 'model' && !hasModel(n.art.model) ? n.artSecours : n.art || n.face, n.artSecours && n.art?.kind === 'model' && !hasModel(n.art.model) ? 1.85 : n.h || 1.85, 'npc:' + n.id); // (modèle du pack absent : l'ancienne allure)
    actor.obj.position.set(n.x, heightAt(n.x, n.z), n.z); actor.face(Math.atan2(-n.x, -n.z)); group.add(actor.obj);
    const walker = n.home && n.role === 'villager'; // un habitant qui va et vient : pas d'obstacle fixe, et son repère le suit
    if (!walker) addCircle(n.x, n.z, 0.5);
    const it = { kind: 'npc', npc: n.id, x: n.x, z: n.z, r: 3.6, label: `Parler à ${n.name}` };
    npcs.push({ ...n, home: walker ? { x: n.x, z: n.z } : null, actor, sprite: actor.obj, it });
    interactables.push(it);
  }

  const spawns = (cfg.spawns || []).map((s, i) => ({ id: `${id}:${i}`, type: s[0], x: s[1], z: s[2] }));
  // Volumes statiques inchangés. Les détails architecturaux sont fusionnés
  // par matériau ET cellule pour pouvoir cacher les lots réellement lointains.
  const batches = new Map(),details=new Map();
  for (const o of [...group.children]) {
    if (!o.isMesh || o.isInstancedMesh || o.children.length || o.geometry.attributes.color || !o.geometry.attributes.uv) continue;
    o.updateMatrix();
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    let list;
    if(o.userData.archDetail){
      if(!details.has(o.material))details.set(o.material,new Map());
      const cells=details.get(o.material),cell=o.userData.archCell;
      if(!cells.has(cell))cells.set(cell,[]);list=cells.get(cell);
    }else{
      if(!batches.has(o.material))batches.set(o.material,[]);list=batches.get(o.material);
    }
    list.push(g);group.remove(o);if(o.userData.archOwner)o.geometry.dispose();
  }
  for(const [m,list] of batches){const g=mergeGeometries(list);if(g)group.add(new THREE.Mesh(g,m));for(const q of list)q.dispose();}
  for(const [m,cells] of details)for(const list of cells.values()){
    const g=mergeGeometries(list);if(g){const mesh=new THREE.Mesh(g,m);mesh.userData.archDetail=true;mesh.userData.archDispose=true;group.add(mesh);architectureLOD.ajouter(mesh);}
    for(const q of list)q.dispose();
  }

  dressOrchard(flags?.vegSeason || 'ete');
  // Remises et granges des faubourgs : la façade donne parfois sur un recoin fermé (contre le rempart, une clôture). Dans
  // un recoin, la porte passe à l'arrière ; sinon une seconde porte s'ouvre à l'arrière, et l'on ressort par où l'on est entré.
  for (const { it, b, y0 } of depDoors) { const seen = new Set(), q = [[Math.round(it.x), Math.round(it.z)]]; let n = 0; const free = (x, z) => { if (solidAt(x, z)) return false; for (let k = 0; k < 8; k++) if (solidAt(x + Math.cos(k * 0.785) * 0.6, z + Math.sin(k * 0.785) * 0.6)) return false; return true; };
    while (q.length && n < 80) { const [a, c] = q.pop(), k = a + ',' + c; if (seen.has(k)) continue; seen.add(k); if (!free(a, c)) continue; n++; q.push([a + 1, c], [a - 1, c], [a, c + 1], [a, c - 1]); }
    const ox = 2 * b.x - it.x, oz = 2 * b.z - it.z; if (!free(ox, oz)) continue;
    const l = Math.hypot(ox - b.x, oz - b.z) || 1, ux = (ox - b.x) / l, uz = (oz - b.z) / l, d = box(M.door, 1.3, 2.2, 0.16, ox - ux * 1.3, y0 + 1.1, oz - uz * 1.3); d.rotation.y = Math.atan2(ux, uz);
    if (n < 80) { it.x = ox; it.z = oz; it.back = true; } else interactables.push({ ...it, x: ox, z: oz, back: true }); }
  // Barricades, étals, réfugiés et blessés, selon l'état de la localité
  const etals = [];
  if (etat) { const Mcloth = new THREE.MeshLambertMaterial({ color: 0x8a5a3a }), Msack = new THREE.MeshLambertMaterial({ color: 0xb8a070 }), pz = cfg.plaza, R = (k) => tirage(etat.id, k);
    const speak = (x, z, label, text) => interactables.push({ kind: 'parole', x, z, r: 3, label, text });
    if (etat.barricades) for (const r of roadsOut) { const l = Math.hypot(r.fx - r.x, r.fz - r.z) || 1, ux = (r.fx - r.x) / l, uz = (r.fz - r.z) / l; // chevaux de frise de part et d'autre de chaque entrée : le passage reste libre
      for (const s of [-1, 1]) { const bx = r.x - uz * s * (r.w / 2 + 1.6) + ux * 2, bz = r.z + ux * s * (r.w / 2 + 1.6) + uz * 2, y = heightAt(bx, bz), g = new THREE.Group();
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), M.timber); bar.position.y = 0.7; g.add(bar);
        for (let k = -2; k <= 2; k++) for (const a of [-0.7, 0.7]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 0.1), M.timber); st.position.set(k * 0.55, 0.7, 0); st.rotation.x = a; g.add(st); }
        g.position.set(bx, y, bz); g.rotation.y = Math.atan2(-uz, ux) + Math.PI / 2; group.add(g); addCircle(bx, bz, 1.1); } }
    if (pz) { const pop = place ? place.pop || 0 : 0, nS = nombreEtals(pop, pz.r), marche = composerMarche(etat.eco, nS); /* pas d'étal sur une placette : il la boucherait ; chaque étal vend ce que le lieu produit */ // étals du marché : garnis, ou vides quand les vivres manquent
      for (let k = 0; k < nS; k++) { const a = k / nS * 6.2832 + 0.6, d = pz.r * 0.62, x = pz.x + Math.cos(a) * d, z = pz.z + Math.sin(a) * d, y = heightAt(x, z), g = new THREE.Group(), vide = etat.penurie > 0 && R('etal' + k) < etat.penurie + 0.25;
        const add = (mat, w2, h2, d2, px, py, pz2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), mat); m.position.set(px, py, pz2); g.add(m); return m; };
        add(M.timber, 2.4, 0.1, 1.1, 0, 0.9, 0); for (const sx of [-1.1, 1.1]) for (const sz of [-0.45, 0.45]) add(M.timber, 0.1, sz < 0 ? 2.3 : 2.0, 0.1, sx, sz < 0 ? 1.15 : 1.0, sz);
        const bien = marche[k]?.bien || 'pain', Mbien = new THREE.MeshLambertMaterial({ color: new THREE.Color(BIENS[bien].couleur) }); etals.push({ i: k, bien, nom: BIENS[bien].nom, x, z, a, vx: x + Math.cos(a) * 1.25, vz: z + Math.sin(a) * 1.25, cx: x - Math.cos(a) * 1.5, cz: z - Math.sin(a) * 1.5 }); /* vendeur derrière, clients devant (côté place) */
        interactables.push({ kind: 'etal', etal: k, x: x - Math.cos(a) * 0.7, z: z - Math.sin(a) * 0.7, r: 3, vise: true, label: `Voir l'étal : ${BIENS[bien].nom.toLowerCase()}` });
        if (!vide) { add(Mcloth, 2.7, 0.06, 1.5, 0, 2.2, 0).rotation.x = 0.2; for (let j = 0; j < (etat.prospere ? 4 : 2); j++) add(Mbien, bien === 'bois' ? 0.7 : 0.5, bien === 'outils' ? 0.14 : 0.3, bien === 'bois' ? 0.3 : 0.5, -0.8 + j * 0.55, bien === 'outils' ? 1.02 : 1.1, 0); if (etat.prospere) add(Msack, 0.6, 0.5, 0.6, 1.5, 0.25, 0.3); }
        else add(M.timber, 0.5, 0.35, 0.5, 0.4, 0.2, 0.9).rotation.z = 0.5; // une caisse renversée
        g.position.set(x, y, z); g.rotation.y = -a + Math.PI / 2; group.add(g); addCircle(x, z, 1.2);
        }
      // réfugiés des localités voisines, assis autour d'un feu avec leurs ballots ; soldats blessés
      const who = (k, n, art, h2, label, text) => { const a = 2.2 + k * 0.8 + (n ? 3 : 0), d = pz.r * 0.8, x = pz.x + Math.cos(a) * d, z = pz.z + Math.sin(a) * d; if (solidAt(x, z)) return; const actor = createActor(art, h2, 'conseq:' + n + k); actor.obj.position.set(x, heightAt(x, z), z); actor.face(Math.atan2(pz.x - x, pz.z - z)); actor.pose('idle'); actor.activite?.(n ? 'repos' : 'assis'); group.add(actor.obj); conseqActors.push(actor); addCircle(x, z, 0.5); if (n === 0) actor.pnj = figurant(`${id}:refugie${k}`, 'refugie', actor, { refugie: true, sexe: k % 2 ? 'femme' : 'homme', origine: etat.origine, doing: 'campe sur la place' });
        box(Msack, 0.5, 0.4, 0.5, x + 0.7, heightAt(x, z) + 0.2, z + 0.3); speak(x, z, label, text); };
      for (let k = 0; k < etat.refugies; k++) who(k, 0, { kind: 'perso', spec: apparenceMetier(`${id}:refugie${k}`, 'refugie', { sexe: k % 2 ? 'femme' : 'homme' }) }, 1.7 + (k % 3) * 0.04, 'Parler au réfugié', [`« Nous venons de ${etat.origine}. Ils ont tout brûlé ; nous n'avons sauvé que ce que nous portions. »`, `« À ${etat.origine}, il ne reste que des murs noirs. On rebâtira, si on nous laisse le temps. »`, `« Vous allez vers ${etat.origine} ? N'y allez pas seul. »`][k % 3]);
      for (let k = 0; k < etat.blesses; k++) who(k, 1, soldat(k % 2 ? 'milicien' : 'hallebardier'), 1.85, 'Parler au soldat blessé', [`« Ils sont venus à la tombée du jour. On a tenu la porte tant qu'on a pu. »`, `« La moitié de la milice est au lit ou en terre. Si vous savez vous battre, le bailli vous écoutera. »`][k % 2]); } }
  // Postes publics : seuls les postes déjà prévus sur la place. Aucun nouveau PNJ ou stock.
  // Les grands axes, portes et étals gardent leur passage ; si aucun emplacement ne convient, on renonce.
  const ateliers = {};
  if (cfg.plaza?.r >= 8) for (const n of npcs) {
    const module = STATIONS[n.fonction], p = cfg.plaza;
    if (!module || n.membre || !n.home || METIERS[n.fonction]?.ou !== 'place' || Object.keys(ateliers).length >= 7) continue;
    const a0 = Math.atan2(n.z-p.z,n.x-p.x);
    for(let i=0;i<32;i++){
      const a=a0+i*2.399963, d=p.r*.84, ux=Math.cos(a),uz=Math.sin(a),x=p.x+d*ux,z=p.z+d*uz;
      const tx=x+ux*1.35,tz=z+uz*1.35;
      if ([...Array.from({length:12},(_,k)=>[x+Math.cos(k*Math.PI/6)*1.25,z+Math.sin(k*Math.PI/6)*1.25]),[x,z],[tx,tz]].some(([u,v])=>solidAt(u,v))) continue;
      if (interactables.some(q=>['exit','door','sign','etal','link'].includes(q.kind)&&Math.hypot(q.x-x,q.z-z)<4)) continue;
      if ((cfg.streets||[]).some(q=>distSeg(x,z,q.a,q.b)<(q.w||3)/2+1.6) || roadsOut.some(q=>distSeg(x,z,[p.x,p.z],[q.fx,q.fz])<(q.w||3)/2+1.6)) continue;
      const g=modeleAtelier(module);g.position.set(x,heightAt(x,z),z);g.rotation.y=Math.PI/2-a; group.add(g);addCircle(x,z,.72);
      n.atelierNom=MODULES[module].nom; ateliers[n.id]={x:tx,z:tz,face:{x,z},module};
      interactables.push({kind:'parole',x:x-ux*.85,z:z-uz*.85,r:2.7,label:'Examiner : '+n.atelierNom,text:n.atelierNom+' — poste de '+n.name+'. Consultez cette personne pendant ses heures de travail.'});
      break;
    }
  }
  /* arrivages et départs au marché : une charrette et sa bête là où l'on charge et décharge, d'après les convois réellement livrés ou partis (transport.js). Rien de plus que ce que l'économie a fait. */
  if (cfg.settlement && cfg.plaza && hasModel('mt_cheval_trait')) { const M = mouvementsDuMarche(economieState(), cfg.settlement), L = [...M.arrivages.map((q) => ({ ...q, sens: 'arrivage' })), ...M.departs.map((q) => ({ ...q, sens: 'depart' }))].slice(0, 3), pz = cfg.plaza, libre = (x, z) => !aabbs.some((q) => x > q.x0 - 1.5 && x < q.x1 + 1.5 && z > q.z0 - 1.5 && z < q.z1 + 1.5);
    L.forEach((q, k) => { const a = 0.9 + k * 2.1, d = (pz.r || 10) * 0.78, x = pz.x + Math.cos(a) * d, z = pz.z + Math.sin(a) * d; if (!libre(x, z)) return; const p = prop('mt_charrette'), E = equipageConvoi(q.bien, q.lots), b = beteALAttache(E.betes[0], ['harnais', 'bride'], id + ':marche' + k, 'rest'); if (!p || !b) return; const g = new THREE.Group(); g.add(p); g.position.set(x, heightAt(x, z), z); g.rotation.y = a + 1.57; group.add(g); const bx = x + Math.sin(a + 1.57) * 2.3, bz = z + Math.cos(a + 1.57) * 2.3; b.obj.position.set(bx, heightAt(bx, bz), bz); b.obj.rotation.y = a + 1.57; group.add(b.obj); conseqActors.push(b); aabbs.push({ x0: x - 1.4, x1: x + 1.4, z0: z - 1.4, z1: z + 1.4 });
      interactables.push({ kind: 'arrivage', x, z, r: 3.4, sens: q.sens, bien: q.bien, lots: q.lots, vers: q.vers || null, label: q.sens === 'arrivage' ? 'Regarder le déchargement' : 'Regarder le chargement' }); }); }
  /* chariots immobilisés : sur les voies boueuses ou abandonnées des environs (état porté par le réseau), un véhicule versé au bord du chemin */
  if (place && hasModel('mt_chariot')) { const vus = new Set(); let n = 0; for (const s of localRoads(place, 2500)) { if (n >= 3) break; if (!['boueuse', 'abandonnée'].includes(s.state) || vus.has(s.e)) continue; const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, L = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1; if (Math.hypot(mx, mz) < 220 || tirage(id, 'epave:' + Math.round(mx) + ',' + Math.round(mz)) > 0.3) continue; vus.add(s.e);
      const nx = -(s.bz - s.az) / L, nz = (s.bx - s.ax) / L, x = mx + nx * (s.w / 2 + 1.3), z = mz + nz * (s.w / 2 + 1.3), p = prop(s.w >= 2.6 ? 'mt_chariot' : 'mt_charrette'); if (!p) continue; const g = new THREE.Group(); g.add(p); g.position.set(x, heightAt(x, z) - 0.12, z); g.rotation.set(0.08, Math.atan2(s.bx - s.ax, s.bz - s.az) + 0.5, s.state === 'boueuse' ? 0.16 : 0.34); group.add(g); n++;
      interactables.push({ kind: 'epave', x, z, r: 3.6, etat: s.state, label: s.state === 'boueuse' ? 'Examiner le chariot embourbé' : 'Examiner le chariot abandonné' }); } }
  return { group, indoor: false, lanternes, architectureLOD, ateliers, conseq: etat ? { etat, ...conseq } : null, etals, conseqActors: [...conseqActors, ...gardes], setVegSeason: dressOrchard, roadSegs: place ? localRoads(place, 2500) : [], surfaces, gates: townGates, heightAt, solidAt, spawns, npcs, interactables, aabbs, obbs, start: cfg.start, lights: [], stream, place, roadsOut,
    update(dt, t, pos) { for (const w of spinners) w.rotation.z += dt * 0.5; if (stream && pos) stream.update(pos.x, pos.z); else if(pos)architectureLOD.update(pos.x,pos.z); } };
}

// ---------------------------------------------------------------------------
// Donjon (grille)
// ---------------------------------------------------------------------------
function buildDungeon(id, cfg, flags) {
  const CS = cfg.cell || 4, WH = cfg.wallH || 4.4; // taille d'une case et hauteur sous plafond
  const house = cfg.skin === 'house', letters = cfg.letters || {}, links = cfg.links || {}, linkPos = {};
  const group = new THREE.Group();
  const W = Math.max(...cfg.map.map((r) => r.length));
  const grid = cfg.map.map((r) => r.padEnd(W, '#').split(''));
  const Hh = grid.length;
  const at = (c, r) => (r < 0 || c < 0 || r >= Hh || c >= W ? '#' : grid[r][c]);
  const interactables = [], spawns = [], lights = [], doors = {};
  let start = { x: CS * 1.5, z: CS * 1.5, yaw: 0 }, chestN = 0;

  const fl = [], ce = [], wa = [], fuv = [], cuv = [], wuv = [];
  const quad = (arr, uvs, a, b, c, d, vr = 1) => { arr.push(...a, ...b, ...c, ...a, ...c, ...d); uvs.push(0, 0, 1, 0, 1, vr, 0, 0, 1, vr, 0, vr); };
  const L = cfg.look, lk = (k) => new THREE.MeshStandardMaterial({ map: tex(L[k][0], L[k][1]), roughness: 0.95, color: L[k][2] }); // habillage d'un donjon généré : [texture, répétition, couleur]
  const M = {
    wall: L ? lk('wall') : house ? new THREE.MeshStandardMaterial({ map: tex('plaster', 1), roughness: 1, color: 0xe8dcc0 }) : new THREE.MeshStandardMaterial({ map: tex('stone', 2), normalMap: tex('stone_n', 2, 2, false), roughness: 0.95, color: 0xb8b0a8 }),
    floor: L ? lk('floor') : house ? new THREE.MeshStandardMaterial({ map: tex('planks', 1), roughness: 0.9, color: 0xb09a80 }) : new THREE.MeshStandardMaterial({ map: tex('flag', 1), normalMap: tex('flag_n', 1, 1, false), roughness: 0.9, color: 0xa8a098 }),
    ceil: L ? lk('ceil') : house ? new THREE.MeshStandardMaterial({ map: tex('planks', 1), roughness: 1, color: 0x6a5444 }) : new THREE.MeshStandardMaterial({ map: tex('rock', 1), roughness: 1, color: 0x807870 }),
    wood: new THREE.MeshStandardMaterial({ map: tex('planks', 1), roughness: 0.8 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x40382c, roughness: 0.6, metalness: 0.6 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffd060, emissive: 0xc08010, emissiveIntensity: 1.2 }),
  };
  const box = (mat, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); group.add(m); return m; };
  const flame = canvasTex(glow('#ff9a30', 32), false);

  for (let r = 0; r < Hh; r++) for (let c = 0; c < W; c++) {
    const ch = grid[r][c];
    if (ch === '#') continue;
    const x0 = c * CS, x1 = x0 + CS, z0 = r * CS, z1 = z0 + CS, cx = x0 + CS / 2, cz = z0 + CS / 2;
    quad(fl, fuv, [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]);
    quad(ce, cuv, [x0, WH, z0], [x1, WH, z0], [x1, WH, z1], [x0, WH, z1]);
    const vr = WH / CS;
    if (at(c, r - 1) === '#') quad(wa, wuv, [x0, 0, z0], [x1, 0, z0], [x1, WH, z0], [x0, WH, z0], vr);
    if (at(c, r + 1) === '#') quad(wa, wuv, [x1, 0, z1], [x0, 0, z1], [x0, WH, z1], [x1, WH, z1], vr);
    if (at(c - 1, r) === '#') quad(wa, wuv, [x0, 0, z1], [x0, 0, z0], [x0, WH, z0], [x0, WH, z1], vr);
    if (at(c + 1, r) === '#') quad(wa, wuv, [x1, 0, z0], [x1, 0, z1], [x1, WH, z1], [x1, WH, z0], vr);
    const key = `${id}:${c},${r}`;
    if (ch === '<') {
      start = { x: cx, z: cz, yaw: cfg.startYaw ?? -Math.PI / 2 };
      if (cfg.exitSide) { // intérieur de bâtiment : une porte sur le mur qui donne dehors
        const [sx, sz] = cfg.exitSide;
        box(M.wood, sx ? 0.14 : 1.3, 2.3, sx ? 1.3 : 0.14, cx + sx * (CS / 2 - 0.08), 1.15, cz + sz * (CS / 2 - 0.08));
      } else {
        const l = new THREE.PointLight(0x9ab8ff, 14, 14, 1.4); l.position.set(cx, 3.4, cz); group.add(l);
        for (let i = 0; i < 4; i++) box(M.wall, CS * 0.9, 0.35, 0.6, cx - 0.6, 0.18 + i * 0.35, z0 + 0.5 + i * 0.5);
      }
      interactables.push({ kind: 'exit', x: cx, z: cz, r: Math.min(3, CS * 0.9), label: cfg.exitLabel || 'Remonter à la surface' });
    } else if (links[ch]) { // escalier vers un autre niveau
      const L = links[ch], up = ch === '+';
      // On arrive dans la case libre voisine, dos à l'escalier.
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([i, j]) => L.reseau ? at(c+i,r+j)==='.' : at(c + i, r + j) !== '#' && at(c + i, r + j) !== 'D') || [0, 0];
      linkPos[ch] = { x: cx + nb[0] * CS, z: cz + nb[1] * CS, yaw: Math.atan2(-nb[0], -nb[1]) };
      const wx2 = at(c - 1, r) === '#' ? -1 : 1, n = up ? 5 : 1;
      if (up) for (let i = 0; i < n; i++) box(M.wood, CS * 0.32, 0.25 + i * 0.3, CS * 0.9, cx + wx2 * (CS * 0.42 - i * CS * 0.16) * -1 + wx2 * CS * 0.1, (0.25 + i * 0.3) / 2, cz);
      else if(L.reseau){box(M.iron,CS*.68,.07,CS*.68,cx,.035,cz);box(M.gold,CS*.22,.08,CS*.22,cx,.08,cz);}
      else { box(M.iron, CS * 0.7, 0.06, CS * 0.7, cx, 0.03, cz); box(M.wood, CS * 0.6, 0.08, CS * 0.6, cx, 0.05, cz); }
      interactables.push({ kind: 'link', to: L.to, link: L.link, reseau:L.reseau,depuis:L.depuis,vers:L.vers,x: cx, z: cz, r: Math.min(3, CS * 1.1), label: L.label });
    } else if (ch === 'D') {
      if (flags.doors[key]) { grid[r][c] = '.'; continue; }
      const ns = at(c - 1, r) === '#' && at(c + 1, r) === '#'; // porte barrant un couloir nord-sud
      const g = new THREE.Group();
      const d = new THREE.Mesh(new THREE.BoxGeometry(ns ? CS : 0.35, WH, ns ? 0.35 : CS), M.wood); d.position.y = WH / 2; g.add(d);
      for (const yy of [1, WH - 1.2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(ns ? CS : 0.45, 0.25, ns ? 0.45 : CS), M.iron); b.position.y = yy; g.add(b); }
      g.position.set(cx, 0, cz); group.add(g);
      doors[key] = { c, r, mesh: g };
      interactables.push({ kind: 'door', key, x: cx, z: cz, r: CS * 1.25, label: 'Ouvrir la porte' });
    } else if (ch === 'C') {
      const n = chestN++;
      let m = prop(n === 0 && !cfg.cell ? 'chest_gold' : 'chest', cfg.cell ? 1.1 : 1.5);
      if (m) { m.position.set(cx, 0, cz); m.rotation.y = at(c, r + 1) === '#' ? Math.PI : 0; group.add(m); }
      else { m = box(M.wood, 1.5, 0.9, 1, cx, 0.45, cz); box(M.iron, 1.56, 0.14, 1.06, cx, 0.8, cz); }
      interactables.push({ kind: 'chest', key, n, x: cx, z: cz, r: Math.min(3, CS * 1.2), label: 'Ouvrir le coffre', mesh: m });
    } else if (ch === 'T') {
      const l = new THREE.PointLight(cfg.torch || 0xff8a3a, 22, 20, 1.3); l.position.set(cx, Math.min(2.6, WH - 0.7), cz); group.add(l); lights.push(l);
      box(M.iron, 0.25, 1.6, 0.25, cx, 0.8, cz); box(M.iron, 0.8, 0.2, 0.8, cx, 1.65, cz);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flame, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.scale.set(1.5, 1.9, 1); s.position.set(cx, 2.4, cz); group.add(s); l.userData.flame = s;
    } else if (ch === 'R') {
      box(M.wall, 1.4, 1.1, 1.4, cx, 0.55, cz);
      if (!flags.relic) {
        const g = new THREE.Group();
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), M.gold); h.position.y = 0.55; g.add(h);
        const hd = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.4), M.gold); hd.position.y = 1.15; g.add(hd);
        g.position.set(cx, 1.15, cz); group.add(g);
        const l = new THREE.PointLight(0xffd070, 10, 12, 1.4); l.position.set(cx, 2.6, cz); group.add(l);
        interactables.push({ kind: 'relic', x: cx, z: cz, r: 3.4, label: 'Prendre la relique', mesh: g, light: l });
      }
    } else if (letters[ch]) {
      spawns.push({ id: cfg.spawnIds?.[key]||key, type: letters[ch], x: cx + (L ? (hash(c, r * 3.3) - 0.5) * CS * 0.5 : 0), z: cz + (L ? (hash(c * 1.7, r) - 0.5) * CS * 0.5 : 0) });
    }
    // Étaiement et voie de roulage : modules géométriques de galerie, sans barrer le passage.
    if(cfg.ruralSupports&&ch==='.'){
      const ns=at(c-1,r)==='#'&&at(c+1,r)==='#'&&at(c,r-1)!=='#'&&at(c,r+1)!=='#',ew=at(c,r-1)==='#'&&at(c,r+1)==='#'&&at(c-1,r)!=='#'&&at(c+1,r)!=='#';
      if(ns||ew){for(const sign of [-1,1]){box(M.iron,ns?.08:CS,.055,ns?CS:.08,cx+(ns?sign*.42:0),.035,cz+(ew?sign*.42:0));if((c+r)%3===0)box(M.wood,.18,WH-.12,.18,cx+(ns?sign*(CS/2-.14):0),WH/2,cz+(ew?sign*(CS/2-.14):0))}
       box(M.wood,ns?1.15:.13,.065,ns?.13:1.15,cx,.045,cz);if((c+r)%3===0)box(M.wood,ns?CS:.22,.24,ns?.22:CS,cx,WH-.18,cz)}
    }
    // Décor : dans les coins de salle, un objet tiré de cfg.decor
    const wx = at(c - 1, r) === '#' ? -1 : at(c + 1, r) === '#' ? 1 : 0, wz = at(c, r - 1) === '#' ? -1 : at(c, r + 1) === '#' ? 1 : 0;
    const corner = wx && wz, alongWall = cfg.cell && (wx || wz) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => '<+-'.includes(at(c + i, r + j)));
    if (ch === '.' && cfg.souterrainVersion!==3 && cfg.decor && !cfg.furniture && ((corner && hash(c * 3.1 + id.length, r * 7.7) < (cfg.cell ? 0.9 : 0.55)) || (alongWall && hash(c * 5.3 + id.length, r * 2.9) < 0.45))) {
      const o = cfg.ruralSupports && corner ? modeleAtelier(['minerai','berline','pierres'][Math.floor(hash(c+id.length,r*1.7)*3)]) : prop(cfg.decor[Math.floor(hash(c + id.length, r * 1.7) * cfg.decor.length)], cfg.cell ? 1 : 1.25);
      if(cfg.ruralSupports&&corner&&o)o.scale.setScalar(.66);
      if (o) { o.position.set(cx + wx * CS * 0.27, 0, cz + wz * CS * 0.27); o.rotation.y = cfg.cell ? (wz > 0 ? Math.PI : 0) : hash(r, c) * 6.28; group.add(o); }
    }
  }
  // L'habillage V3 est purement décoratif et se tient dans les coins. Les caniveaux sont franchissables.
  for(const f of cfg.features||[]){const o=modeleSouterrain(f.id);if(!o)continue;o.scale.setScalar(f.scale);o.rotation.y=f.yaw;o.position.set(f.x*CS,0,f.z*CS);group.add(o);}
  const dangers=[];
  for(const d of cfg.dangers||[]){const key=id+':'+d.id;if(flags.dangersSouterrains?.[key])continue;
    const o=modeleSouterrain('danger_dalle');o.position.set(d.x*CS,.025,d.z*CS);group.add(o);
    const it={kind:'danger-souterrain',key,x:d.x*CS,z:d.z*CS,r:2.4,degats:d.degats,mesh:o,label:'Neutraliser la dalle instable'};
    interactables.push(it);dangers.push(it);
  }
  const mesh = (v, uv, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); group.add(o); return o;
  };
  mesh(fl, fuv, M.floor); const ceiling = mesh(ce, cuv, M.ceil); mesh(wa, wuv, M.wall);

  // Cloisons minces, portes de cloison, mobilier et occupants (intérieurs générés) : coordonnées en cases
  const segs = (cfg.walls || []).map((s) => s.map((v) => v * CS)), thin = {}, circles = [], npcs = [];
  const slab = (s, mat, th, h) => box(mat, Math.max(th, s[2] - s[0]), h, Math.max(th, s[3] - s[1]), (s[0] + s[2]) / 2, h / 2, (s[1] + s[3]) / 2);
  const Mpart = new THREE.MeshStandardMaterial({ map: tex('plaster', 1), roughness: 1, color: 0xcdbd9c });
  for (const s of segs) { slab(s, Mpart, 0.2, WH); slab(s, M.wood, 0.26, 0.25); }
  (cfg.thinDoors || []).forEach((d, i) => {
    const key = `${id}:d${i}`; if (flags.doors[key]) return;
    const s = d.map((v) => v * CS);
    thin[key] = { s, mesh: slab(s, M.wood, 0.12, WH - 0.5) };
    interactables.push({ kind: 'door', key, x: (s[0] + s[2]) / 2, z: (s[1] + s[3]) / 2, r: 2.6, label: 'Ouvrir la porte' });
  });
  const surfaces = []; // estrades : un plancher surélevé, où l'on monte d'un pas
  for (const q of cfg.platforms || []) {
    const [x0, z0, x1, z1] = q.box, wd = (x1 - x0) * CS, dp = (z1 - z0) * CS, cx = (x0 + x1) / 2 * CS, cz = (z0 + z1) / 2 * CS;
    box(M.wood, wd - 0.04, q.y, dp - 0.04, cx, q.y / 2, cz); box(M.iron || M.wood, wd - 0.02, 0.06, dp - 0.02, cx, q.y - 0.01, cz);
    surfaces.push({ x: cx, z: cz, hw: wd / 2, hd: dp / 2, c: 1, s: 0, y0: q.y, y1: q.y });
  }
  for (const f of cfg.furniture || []) {
    const module= f.atelier || (cfg.sub==='Dépendance rurale' ? MOBILIER[f.model] : f.model==='workbench' ? 'etabli' : null);
    // Garder le gabarit et la collision du mobilier prévu par le plan.
    const o = module ? modeleAtelier(module) : prop(f.model, f.s || 1); if (!o) continue;
    if(module){const size=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()),limit=(f.solid||.2)*CS*2; o.scale.setScalar(Math.min(1,limit/Math.hypot(size.x,size.z)));}
    o.position.set(f.x * CS, f.y || 0, f.z * CS); o.rotation.y = f.ry || 0; group.add(o);
    if (f.solid) circles.push({ x: f.x * CS, z: f.z * CS, r: f.solid * CS });
  }
  for (const n of cfg.npcs || []) { vetir(n); normaliser(n); /* référentiel commun : fonction, peuple, sexe, aisance, sans rien changer à ce qu'il a déjà */
    const actor = createActor(n.art || n.face, n.h || 1.85, 'npc:' + n.id), x = n.x * CS, z = n.z * CS; if (n.geste) actor.activite?.(n.geste);
    actor.obj.position.set(x, 0, z); actor.face(n.yaw || 0); group.add(actor.obj);
    circles.push({ x, z, r: 0.5 });
    npcs.push({ ...n, x, z, actor, sprite: actor.obj });
    interactables.push({ kind: 'npc', npc: n.id, x, z, r: 3.8, label: `Parler à ${n.name}` });
  }
  const rooms = (cfg.rooms || []).map((r) => ({ name: r.name, box: r.box.map((v) => v * CS) }));
  const near = (s, x, z, m) => x > s[0] - m && x < s[2] + m && z > s[1] - m && z < s[3] + m;
  const solidAt = (x, z, los) => {
    const ch = at(Math.floor(x / CS), Math.floor(z / CS));
    if (ch === '#' || ch === 'D') return true;
    for (const s of segs) if (near(s, x, z, 0.3)) return true;
    for (const k in thin) if (near(thin[k].s, x, z, 0.3)) return true;
    if (!los) for (const c of circles) if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return true;
    return false;
  };
  const zone = {
    group, indoor: true, dangers, ceiling, surfaces, cs: CS, ambient: cfg.ambient || 0, linkPos, heightAt: () => 0, solidAt, spawns, npcs, interactables, segs, thin,
    roomAt: (x, z) => rooms.find((r) => x >= r.box[0] && x < r.box[2] && z >= r.box[1] && z < r.box[3])?.name, start, lights, grid, W, H: Hh,
    openDoor(key) {
      if (thin[key]) { group.remove(thin[key].mesh); delete thin[key]; return; }
      const d = doors[key]; if (!d) return; grid[d.r][d.c] = '.'; group.remove(d.mesh); delete doors[key];
    },
    update(dt, t) { for (const l of lights) { const f = 0.85 + 0.15 * Math.sin(t * 11 + l.position.x) * Math.sin(t * 7.3 + l.position.z); l.intensity = 22 * f; if (l.userData.flame) l.userData.flame.scale.set(1.5 * f, 1.9 * f, 1); } },
  };
  return zone;
}

// Modèles 3D dont les zones enregistrées ont besoin (décors, PNJ) : sert au préchargement.
export function zoneModels() {
  const out = [...ROCK_MODELS, ...HYDRO_MODELS, ...SOLDAT_MODELS, ...PNJ_MODELS, ...FLORA_ALL.flatMap((sp) => ['printemps', 'ete', 'automne', 'hiver'].flatMap((s) => [`v_${sp}_${s}`, `vh_${sp}_${s}`])), 'chest', 'chest_gold', 't_crate_stack', 't_barrel', 't_sack_pile', 't_rope_coil', 'q_stall_cart_empty', 't_table_long', 't_food_ham', 't_food_bread', 't_pitcher', 't_food_pie', 't_keg', 'q_banner_1', 'q_banner_2', 't_barrel_open_water', 't_woodpile', 't_fireplace', 't_bench_long', 't_stool_three', 'q_stall_empty', 'q_stall_cart_empty', 'q_farmcrate_apple', 'q_farmcrate_carrot', 'q_dummy', 'q_weaponstand', 'tent', 'gravestone', 'grave_A', 'grave_B', 'gravemarker_A', 'weaponrack', 'barrel', 'crate_A_big'];
  out.push(...Object.values(RURAL_RECIPES).flat(),'rubble_half','rubble_large','t_table_medium_broken');
  out.push(...MODELES_BRIGANDS); /* rôles et décor des campements de brigands */
  out.push(...MODELES_MONTURES(Object.keys(ANIMAUX))); /* bêtes, harnachements et véhicules du pack Montures */
  for (const r of Object.values(ROLES)) out.push(...modelsOf(r.art));
  for (const rec of Object.values(DB.interiors)) for (const lvl of Object.values(rec).flat()) for (const rm of [lvl.front, ...(lvl.back || []), ...(lvl.rooms || [])].filter(Boolean)) out.push(...(rm.wall || []), ...(rm.center || []), ...(rm.top || []), ...(rm.rug || []), rm.counter, rm.altar);
  for (const z of Object.values(DB.zones)) {
    for (const n of z.npcs || []) out.push(...modelsOf(n.art));
    for (const p of z.props || []) out.push(p.model);
    for (const f of z.furniture || []) out.push(f.model);
    for (const s of z.scatter || []) out.push(...s.models);
    out.push(...(z.decor || []));
  }
  return out;
}


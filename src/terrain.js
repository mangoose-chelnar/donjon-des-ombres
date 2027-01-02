import {creerRenduArchitecture} from './rendu-architecture.js';
import {creerCouverture,typeSol} from './rendu-sol.js';
import {pointsCulture} from './rendu-cultures.js';
import {hauteurTriangleSol} from './rendu-lumiere.js';
import {creerVegetation} from './rendu-vegetation.js';
import {cleParcelle,planParcelles,empreinteVue,profondeurDisponible,adoucirBrume,phaseTexture} from './rendu-parcelles.js';
import {architectureNaine} from './architecture-naine-recettes.js';
import {planNaine,reliefNain,empriseNaine} from './architecture-naine.js';
import {modeleNaine} from './architecture-naine-modeles.js';
import {rurauxParcelle,cheminsRuraux} from './sites-ruraux.js';
import {empriseAutour} from './territoire.js';
import {modeleRural} from './sites-ruraux-modeles.js';
import {milieuDe} from './habitat-rural.js';
import {maisonFusionnee} from './construction-maisons.js';
import {planCampBrigands} from './camp-brigands.js';
// Terrain continu de la province. Le relief, les milieux (plaine, forêt, collines, marais), les
// arbres, les mares et les routes dépendent de la position absolue sur la carte : on retrouve donc
// exactement le même paysage d'où qu'on vienne. Le terrain est construit par carrés (« parcelles »
// de 96 m) autour de la compagnie, et défait derrière elle.
//
// Chaque zone extérieure est ancrée sur une localité : les coordonnées locales (x, z) valent
// position absolue − position de l'ancre. Quand on marche vers une autre localité, le jeu change
// d'ancre à mi-chemin (voir game.js) ; le paysage étant absolu, la bascule ne se voit pas.
import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { placesNear, layoutOf, buildingCount, archOf } from './province.js';
import { riverNear, riverSegsIn, FORD } from './rivers.js';
import { createMassif } from './massif.js';
import { torrentsIn } from './torrents.js';
import { ROCKS, ROCK_MODELS } from './rocks.js';
import { HYDRO, HYDRO_MODELS } from './hydro.js';
import { faunaFor } from './fauna.js';
import { lieuxParcelle, lieuxProches } from './lieux-remarquables.js';
import { modeleDuLieu } from './lieux-remarquables-modeles.js';
export { ROCK_MODELS, HYDRO_MODELS };
import { landAt, landColor, landName, crownOf, CROWN_MAX } from './farmland.js';
import { HARDE_TYPE, monstreErrant } from './hommes-betes.js';
import { manifestationSauvage } from './demons.js';

export const CHUNK = 96, RES = 24, RADIUS = 3;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
function segDist(px, pz, s) {
  const dx = s.bx - s.ax, dz = s.bz - s.az, t = clamp01(((px - s.ax) * dx + (pz - s.az) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(px - s.ax - t * dx, pz - s.az - t * dz);
}

// Milieux, en poids de 0 à 1, selon la position absolue en mètres. Grandes taches d'environ 20 km ;
// la forêt domine à l'ouest (Grande Forêt), le marais à l'est (confins de la Sylvanie).
export function biomeAt(gx, gz) {
  const kx = gx / 1000, kz = gz / 1000;
  const haunted = Math.exp(-((kx - 375) ** 2 + (kz + 3295) ** 2) / 500); // Collines Hantées, autour de Leicheberg
  const capital = Math.exp(-((kx - 199) ** 2 + (kz + 3380) ** 2) / 400); // Wurtbad, au cœur de la Grande Forêt
  const marsh = clamp01(sstep(0.7, 0.82, noise2(kx * 0.06 + 3.1, kz * 0.06 + 7.7)) + sstep(440, 485, kx) * 0.5) * (1 - haunted) * (1 - capital);
  const forest = clamp01(sstep(0.52, 0.7, noise2(kx * 0.045 + 11.3, kz * 0.045 + 2.9)) + sstep(150, 110, kx) * 0.6 + sstep(-3360, -3385, kz) * 0.5) * (1 - marsh) * (1 - 0.8 * haunted);
  // Massifs nommés de la carte : Stirhügel au centre-ouest, collines de Klam, collines de Lenthag, Collines Hantées
  const massif = Math.exp(-((kx - 185) ** 2 + (kz + 3322) ** 2) / 380) + 0.8 * Math.exp(-((kx - 140) ** 2 + (kz + 3342) ** 2) / 120) + 0.9 * Math.exp(-((kx - 263) ** 2 + (kz + 3287) ** 2) / 260);
  // Montagnes du Bord du Monde : le coin sud-est, au-delà de Hardenburg et Steuben
  const mount = sstep(2.5, 16, (kx - 345 + kz + 3112) / 1.414) * sstep(-3175, -3140, kz) * sstep(325, 345, kx);
  const hills = clamp01(sstep(0.52, 0.72, noise2(kx * 0.035 + 20.2, kz * 0.035 + 31.4)) * 0.8 + haunted + massif + sstep(0, 0.35, mount) * 0.6) * (1 - marsh);
  return { marsh: marsh * (1 - mount), forest: forest * (1 - 0.85 * mount), hills, mount };
}
export function biomeName(gx, gz) { const b = biomeAt(gx, gz); return b.marsh > 0.5 ? 'marsh' : b.forest > 0.5 ? 'forest' : b.hills > 0.5 ? 'hills' : 'plain'; }

// Aplanissement autour des localités : 1 dans l'emprise du bourg, 0 au-delà
function flatWeight(gx, gz, places, emprise) {
  let w = 0;
  for (const p of places) { const F = emprise(p), d = Math.hypot(gx - p.gx, gz - p.gz); if (d < F + 150) w = Math.max(w, 1 - sstep(F, F + 150, d)); }
  return w;
}
const MASSIF = createMassif((x, z) => biomeAt(x, z).mount);
// Les lieux habités et les rivières de la montagne sont au fond d'une vallée : le massif s'efface autour d'eux
function valley(gx, gz, emprise) {
  let v = 1;
  for (const p of placesNear(gx, gz, 3400)) { const F = emprise(p); v = Math.min(v, sstep(F + 200, F + 3000, Math.hypot(gx - p.gx, gz - p.gz))); }
  const r = riverNear(gx, gz); if (r) v = Math.min(v, sstep(r.w + 80, r.w + 1800, r.d));
  return v;
}
// Sommets et cols nommés autour d'un point (mètres)
// (l'altitude est celle du terrain réel ; un sommet ou un col noyé dans la vallée d'un village n'est pas retenu)
// Parcelle agricole en un point du monde (null hors des terroirs) : { kind, crop, place, name… }
const flatOf = (p) => layoutOf(p).flat;
// Orientation des parcelles d'un quartier de terroir : perpendiculaire à la rivière quand elle est proche (les
// lanières descendent à l'eau et suivent ses courbes), sinon tournée vers le village le plus proche (en éventail
// autour de lui), sinon quelconque.
const orientCache = new Map();
function orient(si, sj, S) {
  const k = si + ',' + sj; let th = orientCache.get(k); if (th !== undefined) return th;
  const x = (si + 0.5) * S, z = (sj + 0.5) * S, r = riverNear(x, z);
  if (r && r.d < 420) th = Math.atan2(r.tz, r.tx);
  else { let best = null, bd = 1e9; for (const p of placesNear(x, z, 2600)) { if (!crownOf(p)) continue; const d = Math.hypot(p.gx - x, p.gz - z); if (d < bd) { bd = d; best = p; } }
    th = best && bd > 150 ? Math.atan2(z - best.gz, x - best.gx) + Math.PI / 2 : hash(si * 1.3 + 2, sj * 2.1 + 5) * Math.PI; }
  orientCache.set(k, th); return th;
}
export function landUse(gx, gz) { const r = riverNear(gx, gz); if (r && r.d < r.w + 10) return null; const ps = placesNear(gx, gz, 900), sl = Math.hypot(height(gx + 4, gz, ps) - height(gx - 4, gz, ps), height(gx, gz + 4, ps) - height(gx, gz - 4, ps)) / 8, l = landAt(gx, gz, placesNear(gx, gz, CROWN_MAX + 700).filter(crownOf), biomeAt(gx, gz), flatOf, orient, sl); return l ? { ...l, name: landName(l) } : null; }
export const mountainFeatures = (gx, gz, r) => (biomeAt(gx, gz).mount > 0 ? MASSIF.featuresNear(gx, gz, r).map((f) => ({ ...f, nominal: f.alt, alt: Math.round(height(f.gx, f.gz, [])) })).filter((f) => f.alt > f.nominal * 0.7 && f.alt > 300) : []);
export function height(gx, gz, places, emprise=flatOf) {
  const w = flatWeight(gx, gz, places, emprise);
  let h = 0;
  if (w < 1) {
    const b = biomeAt(gx, gz), relief = (0.42 + 1.5 * b.hills) * (1 - 0.85 * b.marsh);
    // collines : de longues croupes d'une cinquantaine de mètres, en plus des ondulations du pays
    const ridge = 1 - Math.abs(noise2(gx * 0.0016 + 8.3, gz * 0.0016 + 2.1) * 2 - 1), crest = ridge * ridge * 46 * b.hills * b.hills * (1 - b.marsh);
    // la plaine ondule : de longues houles d'une dizaine de mètres, et des ondulations plus courtes par-dessus
    const swell = ((noise2(gx * 0.0011 + 61.7, gz * 0.0011 + 12.9) * 2 - 1) * 11 + (noise2(gx * 0.0031 + 7.1, gz * 0.0031 + 88.2) * 2 - 1) * 6.5 + (noise2(gx * 0.0085 + 3.9, gz * 0.0085 + 41.3) * 2 - 1) * 3.6) * (1 - 0.8 * b.marsh);
    // la montagne : un massif construit (sommets, crêtes, cols, versants, vallées), voir src/massif.js
    const peak = b.mount > 0 ? MASSIF.heightAt(gx, gz, b.mount * valley(gx, gz, emprise)) : 0;
    h = (swell + peak) * (1 - w) + crest * (1 - w) + ((noise2(gx * 0.004 + 1.7, gz * 0.004 + 4.2) * 2 - 1) * 13 + (noise2(gx * 0.017 + 5, gz * 0.017 + 9) * 2 - 1) * 4 + (noise2(gx * 0.08, gz * 0.08) - 0.5) * 1.4) * relief * (1 - w);
  }
  const r = riverNear(gx, gz);
  if (r) { // plaine alluviale plate, puis berges et lit
    h = lerp(h, 0.6, 1 - sstep(r.w + 10, r.w + 90, r.d));
    h = lerp(h, -(1.1 + r.w * 0.1), 1 - sstep(r.w * 0.7, r.w + 5, r.d));
  }
  return h;
}
// Le panorama ne doit pas construire des plans, PNJ ou intérieurs de villages
// distants. Même relief et mêmes vallées, avec l'emprise estimée d'après le
// nombre officiel de bâtiments, uniquement pour le niveau de détail lointain.
const empriseHorizon=p=>Math.max(40,35+13*Math.sqrt(buildingCount(p)));
export const heightHorizon=(gx,gz)=>height(gx,gz,placesNear(gx,gz,900),empriseHorizon);
export const planArchitectureNaine=s=>architectureNaine(s)?planNaine(s,(x,z)=>height(x,z,placesNear(x,z,900))):null;
export const WATER_Y = -0.45, DECK_Y = 1.05;
// Hauteur du tablier d'un pont en ce point (0 hors de l'eau) : la chaussée monte doucement sur les berges
// Tablier d'un pont : seulement au-dessus de la rivière et de ses berges. Ailleurs il n'y en a pas (-1e9) : la chaussée
// suit le sol, y compris dans un creux plus bas que le niveau de la plaine.
function deckAt(gx, gz) { const r = riverNear(gx, gz); return r && r.d < r.w + 9 ? DECK_Y * (1 - sstep(r.w + 2, r.w + 9, r.d)) : -1e9; }

// Lien avec les populations persistantes (src/populations.js), branché par le jeu : threat(gx, gz) donne la faction
// qui tient le secteur et sa force ; herd(gx, gz, espèce) ce qu'il reste d'une harde ; epoch() le jour de la simulation.
export const ecology = { threat: null, herd: null, epoch: null, sites: null }; // sites(gx0, gz0) : campements et bivouacs de la parcelle
const BANDS = { orques: ['orque', 'orque_pillard', 'orque_archer', 'orque_eclaireur', 'orque_brute', 'orque', 'orque_chaman', 'troll', 'ogre'], gobelins: ['gobelin', 'gobelin_archer', 'snotling', 'gobelin_pillard', 'hobgobelin', 'snotling_pillard', 'gobelin_eclaireur', 'gobelin_chaman', 'hobgobelin_archer', 'snotling_eclaireur'], brigands: ['brigand', 'brigand_tireur', 'pillard', 'brigand'], hommes_betes: HARDE_TYPE /* src/hommes-betes.js : seule source de la composition d'une harde */, morts_vivants: ['squelette', 'squelette_archer', 'squelette', 'goule'] };
const GREEN = { hills: ['orque', 'gobelin', 'gobelin_archer', 'orque_pillard', 'orque_eclaireur', 'troll'], forest: ['gobelin', 'snotling', 'gobelin_archer', 'snotling_pillard', 'gobelin_pillard', 'hobgobelin'], plain: ['hobgobelin', 'hobgobelin_eclaireur', 'hobgobelin_pillard'], mount: ['orque', 'troll', 'orque_pillard', 'troll_pillard'] };
const WILD = { marsh: ['squelette', 'goule', 'squelette_archer', 'goule', 'faucheuse', 'portepeste'], hills: ['pillard', 'brigand', 'gor'], forest: ['brigand', 'brigand_tireur', 'gor', 'brigand'] /* l'ancien « homme-bête » de ces rencontres avait la force d'un gor : c'en est un (A12) */, plain: ['brigand', 'brigand'] };

// anchor : { gx, gz } en mètres · roads : tronçons locaux { ax, az, bx, bz, w } · mats : matériaux partagés
// shape(h, lx, lz) : retouche locale du relief par la zone (une colline dessinée à la main, par exemple)
const PILOTIS = 0.4; // hauteur d'un platelage au-dessus du sol du marais
const BRIDGE_HW = 2.3; // demi-largeur minimale d'un tablier de pont
// Espèces par milieu (pack Végétation des Landres, CC0) : les plus fréquentes sont répétées. Les buissons en font partie.
export const FLORA = {
  mount: ['sapin', 'epicea', 'sapin', 'pin', 'epicea', 'genevrier', 'bouleau'],
  forest: ['chene', 'hetre', 'chene', 'epicea', 'sapin', 'bouleau', 'frene', 'erable', 'pin', 'meleze', 'hetre', 'noisetier', 'noisetier', 'if'],
  hills: ['pin', 'genevrier', 'bouleau', 'epicea', 'prunellier', 'meleze', 'genevrier', 'hetre'],
  marsh: ['saule', 'bouleau', 'saule', 'ronce', 'ronce'],
  plain: ['chene', 'peuplier', 'frene', 'prunellier', 'pommier', 'poirier', 'peuplier', 'ronce', 'cerisier', 'prunier', 'chene'],
};
const DEEP_TREES = ['hetre', 'chene', 'sapin', 'epicea', 'hetre', 'chene', 'frene', 'erable', 'if'], DEEP_UNDER = ['noisetier', 'ronce', 'noisetier', 'prunellier'];
export const FLORA_ALL = [...new Set(Object.values(FLORA).flat().concat(['cerisier', 'prunier']))];
// veg : { geo(espece, saison) → géométrie ou null, season } ; sans lui (ou sans modèles), on retombe sur des cônes
export function createStreamer(anchor, group, mats, roads, shape = (h) => h, veg = null) {
  roads = [...roads, ...cheminsRuraux(anchor)];
  const ax = anchor.gx, az = anchor.gz, chunks = new Map(), fresh = [], freshSites = [];
  const vegetation = creerVegetation(group, mats, veg);
  const architectureLOD=veg?.architectureLOD||creerRenduArchitecture();
  let revisionOmbres=0;
  const couverture=creerCouverture(group,{anchor,sample:p=>{
    const c=chunkAt(p.gx-ax,p.gz-az);
    return c?c.couvertureAt(p):undefined;
  }});
  const key = cleParcelle, charge=(cx,cz)=>chunks.has(key(cx,cz));
  // Chemins creux : certaines voies (s.sunk, en mètres) sont encaissées entre deux talus ; le sol est abaissé le long
  // de la voie, sauf aux abords d'une rivière où la chaussée monte au pont. Les tronçons sont rangés par cases de
  // 32 m : le creux se calcule de la même façon partout, que la parcelle soit construite ou non.
  const sunkGrid = new Map(), SG = 32;
  for (const s of roads) if (s.sunk) { const m = s.w / 2 + 9; for (let j = Math.floor((Math.min(s.az, s.bz) - m) / SG); j <= Math.floor((Math.max(s.az, s.bz) + m) / SG); j++) for (let i = Math.floor((Math.min(s.ax, s.bx) - m) / SG); i <= Math.floor((Math.max(s.ax, s.bx) + m) / SG); i++) { const k = i + ',' + j; if (!sunkGrid.has(k)) sunkGrid.set(k, []); sunkGrid.get(k).push(s); } }
  const cutAt = (lx, lz) => { const list = sunkGrid.get(Math.floor(lx / SG) + ',' + Math.floor(lz / SG)); if (!list) return 0; let c0 = 0; for (const s of list) { const d = segDist(lx, lz, s); if (d < s.w / 2 + 9) c0 = Math.max(c0, s.sunk * (1 - sstep(s.w / 2 + 3, s.w / 2 + 9, d))); } if (!c0) return 0; const r = riverNear(lx + ax, lz + az); return r ? c0 * sstep(r.w + 10, r.w + 45, r.d) : c0; };
  // Routes de montagne : la chaussée est une banquette taillée dans le versant. Sur sa largeur le sol prend la hauteur
  // de l'axe de la route (prise aux deux bouts du tronçon), puis rejoint le terrain naturel en 5 m par un talus.
  const benchGrid = new Map(), raw = (lx, lz) => shape(height(lx + ax, lz + az, placesNear(lx + ax, lz + az, 900)), lx, lz);
  for (const s of roads) if (s.bench) { s.ya = raw(s.ax, s.az); s.yb = raw(s.bx, s.bz); const m = s.w / 2 + 6; for (let j = Math.floor((Math.min(s.az, s.bz) - m) / SG); j <= Math.floor((Math.max(s.az, s.bz) + m) / SG); j++) for (let i = Math.floor((Math.min(s.ax, s.bx) - m) / SG); i <= Math.floor((Math.max(s.ax, s.bx) + m) / SG); i++) { const k = i + ',' + j; if (!benchGrid.has(k)) benchGrid.set(k, []); benchGrid.get(k).push(s); } }
  const benchAt = (lx, lz, h) => { const list = benchGrid.get(Math.floor(lx / SG) + ',' + Math.floor(lz / SG)); if (!list) return h; let bd = 1e9, y = 0, hw = 0;
    for (const s of list) { const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((lx - s.ax) * dx + (lz - s.az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(lx - s.ax - t * dx, lz - s.az - t * dz) - s.w / 2; if (d < bd) { bd = d; y = s.ya + (s.yb - s.ya) * t; hw = s.w / 2; } }
    return bd < 5.5 ? lerp(y, h, sstep(0.8, 5.5, bd)) : h; };
  const chunkAt = (lx, lz) => chunks.get(key(Math.floor((lx + ax) / CHUNK), Math.floor((lz + az) / CHUNK)));

  function build(cx, cz) {
    const gx0 = cx * CHUNK, gz0 = cz * CHUNK, lx0 = gx0 - ax, lz0 = gz0 - az;
    const places = placesNear(gx0 + CHUNK / 2, gz0 + CHUNK / 2, 900);
    const nains=lieuxProches(gx0+CHUNK/2,gz0+CHUNK/2,170).filter(architectureNaine).map(planArchitectureNaine);
    const surNain=(lx,lz,m=0)=>nains.some(p=>empriseNaine(p,lx+ax,lz+az,m));
    // Torrents et lacs de montagne qui touchent la parcelle : le torrent creuse une ravine de 1,4 m, le lac une cuvette
    const tw = torrentsIn(gx0, gz0, CHUNK, 26), tsegs = tw.segs.map((s) => ({ ax: s.ax - ax, az: s.az - az, bx: s.bx - ax, bz: s.bz - az, w: s.w, first: s.first })), tlakes = tw.lakes.map((l) => { if (l.lv === undefined) { let lo = 1e9; for (let a = 0; a < 6.28; a += 0.5236) lo = Math.min(lo, height(l.x + Math.cos(a) * (l.r + 3), l.z + Math.sin(a) * (l.r + 3), [])); l.lv = lo - 0.3; } return { x: l.x - ax, z: l.z - az, r: l.r, lv: l.lv }; }); // niveau du lac : juste sous le point le plus bas de sa rive, pour que l'eau tienne dans sa cuvette
    const tcut = (lx, lz) => { let c0 = 0; for (const s of tsegs) { const d = segDist(lx, lz, s); if (d < s.w / 2 + 5) c0 = Math.max(c0, 1.4 * (1 - sstep(s.w / 2, s.w / 2 + 5, d))); }
      return c0; };
    const lakeBed = (lx, lz, h) => { for (const l of tlakes) { const d = Math.hypot(lx - l.x, lz - l.z) - l.r; if (d < 3) h = lerp(h, Math.min(h, l.lv - 1.3), 1 - sstep(-5, 3, d)); } return h; }; // fond plat sous le niveau de l'eau, berge taillée côté amont
    const wet = tsegs.length || tlakes.length;
    const H00 = (lx, lz) => {let h=benchAt(lx,lz,shape(height(lx+ax,lz+az,places),lx,lz))-cutAt(lx,lz)-(wet?tcut(lx,lz):0);for(const p of nains)h=reliefNain(p,lx+ax,lz+az,h);return h;};
    const H0 = tlakes.length ? (lx, lz) => lakeBed(lx, lz, H00(lx, lz)) : H00;
    // Terrasses : là où une parcelle cultivée tient sur un versant (vigne, champs proches du village), la pente est
    // refaite en gradins de 2,4 m : un replat presque horizontal, puis un mur de soutènement. terr donne, à chaque
    // sommet de la parcelle, la part de terrasse (0 ailleurs) ; elle est interpolée entre les sommets.
    let terr = null; const TB = 2.4, DV = CHUNK / RES;
    const riser = (h) => { const q = h / TB, f = q - Math.floor(q); return f > 0.8; };
    const H = (lx, lz) => { const h = H0(lx, lz); if (!terr) return h;
      const u = Math.max(0, Math.min(RES - 1e-6, (lx - lx0) / DV)), v = Math.max(0, Math.min(RES - 1e-6, (lz - lz0) / DV)), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, n1 = RES + 1;
      const w = terr[j * n1 + i] * (1 - fu) * (1 - fv) + terr[j * n1 + i + 1] * fu * (1 - fv) + terr[(j + 1) * n1 + i] * (1 - fu) * fv + terr[(j + 1) * n1 + i + 1] * fu * fv; if (w <= 0) return h;
      const q = h / TB, f = q - Math.floor(q), g = f < 0.8 ? f * 0.12 / 0.8 : 0.12 + (f - 0.8) * 0.88 / 0.2; return h + ((Math.floor(q) + g) * TB - h) * w; };
    const c = { cx, cz, places, trees: [], objs: [], H, blocks: [] };
    // sol
    let rocky = false;
    const solU=phaseTexture(lx0+ax,3.4),solV=phaseTexture(lz0+az,3.4);
    const n = RES + 1, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const lx = lx0 + i * CHUNK / RES, lz = lz0 + j * CHUNK / RES, gx = lx + ax, gz = lz + az, k = j * n + i, b = biomeAt(gx, gz);
      pos[k * 3] = lx; pos[k * 3 + 1] = H(lx, lz); pos[k * 3 + 2] = lz;
      uv[k * 2] = solU+(lx-lx0)/3.4; uv[k * 2 + 1] = solV+(lz-lz0)/3.4;
      const v = 0.72 + 0.4 * noise2(gx * 0.06 + 40, gz * 0.06 + 17);
      col[k * 3] = v * lerp(lerp(0.98, 1.1, b.hills), 0.72, b.marsh) * (1 - 0.2 * b.forest);
      col[k * 3 + 1] = v * lerp(1, 0.78, b.marsh) * (1 - 0.12 * b.forest);
      col[k * 3 + 2] = v * lerp(lerp(0.85, 0.7, b.hills), 0.5, b.marsh);
      if (b.mount > 0.1) rocky = true;
      if (i < RES && j < RES) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    if (rocky && mats.rock) { // montagne : prairie sur les pentes douces, éboulis, roche nue sur les parois et en altitude, neige sur les hauts
      const d = CHUNK / RES;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, y = pos[k * 3 + 1], gx = pos[k * 3] + ax, gz = pos[k * 3 + 2] + az;
        const dx = (pos[(j * n + Math.min(n - 1, i + 1)) * 3 + 1] - pos[(j * n + Math.max(0, i - 1)) * 3 + 1]) / (i > 0 && i < n - 1 ? 2 * d : d), dz = (pos[(Math.min(n - 1, j + 1) * n + i) * 3 + 1] - pos[(Math.max(0, j - 1) * n + i) * 3 + 1]) / (j > 0 && j < n - 1 ? 2 * d : d);
        const sl = Math.atan(Math.hypot(dx, dz)) * 57.3, v = 0.8 + 0.4 * noise2(gx * 0.06 + 40, gz * 0.06 + 17), nz = noise2(gx * 0.011, gz * 0.011);
        const rock = Math.max(sstep(30, 42, sl), sstep(1900, 2400, y + nz * 300)), scree = sstep(23, 31, sl) * (1 - rock), snow = sstep(2500, 2900, y + nz * 350) * (1 - 0.75 * sstep(48, 62, sl));
        const alp = sstep(1200, 1900, y); // prairie, plus jaune en alpage
        for (let q = 0; q < 3; q++) col[k * 3 + q] = lerp(lerp(lerp([1.6, 2.2, 0.55][q] * lerp(1, [1.3, 1.02, 1.1][q], alp) * v, [3.6, 3.9, 4.6][q] * v, scree), [1.9, 2.1, 2.8][q] * v, rock), [10.8, 11.5, 14][q], snow); // (la texture de roche est sombre : les teintes la relèvent)
      }
    }
    // Terroir : les lieux dont la couronne agricole peut atteindre la parcelle, puis la parcelle de chaque sommet
    const farms = placesNear(gx0 + CHUNK / 2, gz0 + CHUNK / 2, CROWN_MAX + 700).filter((p) => crownOf(p) && Math.hypot(p.gx - gx0 - CHUNK / 2, p.gz - gz0 - CHUNK / 2) < flatOf(p) + crownOf(p) * 1.7 + CHUNK);
    const landOf = (lx, lz, b) => { if (!farms.length||surNain(lx,lz,3)) return null; const r = riverNear(lx + ax, lz + az); return r && r.d < r.w + 10 ? null : landAt(lx + ax, lz + az, farms, b || biomeAt(lx + ax, lz + az), flatOf, orient, Math.hypot(H0(lx + 4, lz) - H0(lx - 4, lz), H0(lx, lz + 4) - H0(lx, lz - 4)) / 8); };
    c.landOf = landOf;
    if (farms.length) { c.base = col.slice(); c.lands = new Array(n * n); let any = false; for (let k = 0; k < n * n; k++) { const l = landOf(pos[k * 3], pos[k * 3 + 2]); c.lands[k] = l; if (l) any = true; } if (!any) c.lands = null;
      else if (c.lands.some((l) => l && l.terr)) { const tw = new Float32Array(n * n); for (let k = 0; k < n * n; k++) tw[k] = c.lands[k]?.terr ? 1 : 0; terr = tw; for (let k = 0; k < n * n; k++) pos[k * 3 + 1] = H(pos[k * 3], pos[k * 3 + 2]); } } // le sol est repris en gradins
    c.paint = () => { if (!c.lands) return; col.set(c.base);
      for (let k = 0; k < n * n; k++) { const l = c.lands[k]; if (!l) continue; const m = landColor(l, season), v = (0.86 + 0.2 * noise2((pos[k * 3] + ax) * 0.09, (pos[k * 3 + 2] + az) * 0.09)) * (l.d < 2.2 && (l.edge === 'haie' || l.edge === 'fosse') ? 0.8 : 1) * (0.94 + 0.12 * l.h);
        const w = l.kind === 'friche' ? 0.6 : 1, wall = l.terr && riser(H0(pos[k * 3], pos[k * 3 + 2])); for (let q = 0; q < 3; q++) col[k * 3 + q] = wall ? [2.3, 2.1, 2.9][q] * v : lerp(col[k * 3 + q], m[q] * v * [0.98, 1, 0.85][q], w); } // mur de soutènement : pierre grise
      if (c.colAttr) c.colAttr.needsUpdate = true; };
    c.paint();
    const geo = new THREE.BufferGeometry();
    c.colAttr = new THREE.BufferAttribute(col, 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', c.colAttr); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    c.objs.push(new THREE.Mesh(geo, rocky && mats.rock ? mats.rock : mats.ground));
    // routes qui traversent la parcelle
    const near = roads.filter((s) => Math.min(s.ax, s.bx) < lx0 + CHUNK + 6 && Math.max(s.ax, s.bx) > lx0 - 6 && Math.min(s.az, s.bz) < lz0 + CHUNK + 6 && Math.max(s.az, s.bz) > lz0 - 6);
    c.roads = near;
    // Chaussées. Chaque voie a son revêtement (s.surf) : terre battue, pavé, ou platelage de planches sur pilotis au
    // marais ; les voies fréquentées portent des ornières (s.ruts). Une voie plus importante (s.rank) est posée un
    // rien plus haut : à un carrefour, c'est elle qui continue, et le petit chemin vient buter contre son bord.
    // La texture est plaquée selon la position dans le monde : elle se poursuit sans couture d'un tronçon à l'autre.
    const SURF = { terre: { v: [], uv: [], c: [], k: 3.2 }, pave: { v: [], uv: [], c: [], k: 2.4 }, pilotis: { v: [], uv: [], c: [], k: 1.6 } }, parapets = [], posts = [];
    // l'état de la voie se voit : boue sombre et ornières, ou herbe qui regagne un sentier abandonné
    for(const S of Object.values(SURF)){S.u0=phaseTexture(lx0+ax,S.k);S.v0=phaseTexture(lz0+az,S.k);}
    const cols = (s) => (s.state === 'abandonnée' ? [0.5, 0.66, 0.74, 0.66, 0.5] : s.state === 'boueuse' && s.surf === 'terre' ? [0.62, 0.46, 0.7, 0.46, 0.62] : s.surf === 'pilotis' ? [0.86, 1, 0.94, 1, 0.86] : s.surf === 'pave' ? [0.84, 1, 1, 1, 0.84] : s.w < 2 ? [0.7, 0.86, 0.92, 0.86, 0.7] : s.ruts ? [0.8, 0.6, 1, 0.6, 0.8] : [0.8, 1, 1, 1, 0.8]);
    const T = [-1, -0.45, 0, 0.45, 1];
    for (const s of near) {
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, dx = (s.bx - s.ax) / len, dz = (s.bz - s.az) / len, hw = s.w / 2 * (s.state === 'abandonnée' ? 0.65 : 1), S = SURF[s.surf] || SURF.terre, C = cols(s), up = 0.14 + (s.rank || 0) * 0.012, lift = s.surf === 'pilotis' ? PILOTIS : 0;
      const yAt = (x, z) => Math.max(H(x, z) + up, deckAt(x + ax, z + az)) + lift, put = (x, y, z, c) => { S.v.push(x, y, z); S.uv.push(S.u0+(x-lx0)/S.k,S.v0+(z-lz0)/S.k); S.c.push(c, c, c); };
      if (!lift) for (const [ex, ez] of [[s.ax, s.az], [s.bx, s.bz]]) { // bouts arrondis : les angles se comblent dans les virages et aux raccords
        if (!(ex > lx0 - 3 && ex < lx0 + CHUNK + 3 && ez > lz0 - 3 && ez < lz0 + CHUNK + 3)) continue;
        const cy = yAt(ex, ez) - 0.01, N = 12, r = hw * 1.1;
        for (let k = 0; k < N; k++) { const a0 = k / N * 6.2832, a1 = (k + 1) / N * 6.2832, x0 = ex + Math.cos(a0) * r, z0 = ez + Math.sin(a0) * r, x1 = ex + Math.cos(a1) * r, z1 = ez + Math.sin(a1) * r; put(ex, cy, ez, C[2]); put(x1, Math.max(yAt(x1, z1) - 0.01, cy - 0.4), z1, C[0]); put(x0, Math.max(yAt(x0, z0) - 0.01, cy - 0.4), z0, C[0]); }
      }
      let prev = null;
      for (let d = 0; d <= len + 2.9; d += 3) {
        const t = Math.min(d, len), x = s.ax + dx * t, z = s.az + dz * t;
        const inside = x > lx0 - 3 && x < lx0 + CHUNK + 3 && z > lz0 - 3 && z < lz0 + CHUNK + 3;
        const r = inside ? riverNear(x + ax, z + az) : null, hb = r && r.d < r.w + 3 && !s.street ? Math.max(hw, BRIDGE_HW) : hw; // un pont n'est jamais plus étroit qu'une charrette
        const cur = inside ? T.map((u) => { const px = x - dz * hb * u, pz = z + dx * hb * u; return [px, yAt(px, pz), pz]; }) : null;
        if (cur) {
          if (lift) { const yc = cur[2][1]; for (const q of cur) q[1] = yc; for (const q of [cur[0], cur[4]]) { const g = new THREE.BoxGeometry(0.18, lift + 1.2, 0.18); g.translate(q[0], yc - (lift + 1.2) / 2, q[2]); posts.push(g); } } // platelage horizontal, sur ses pieux
          if (r && r.d < r.w + 3 && !s.street) for (const p of [cur[0], cur[4]]) { // parapets de pierre au-dessus de l'eau
            const g = new THREE.BoxGeometry(0.4, 0.85, 3.05); g.rotateY(Math.atan2(dx, dz)); g.translate(p[0], p[1] + 0.42, p[2]); parapets.push(g);
          }
          if (r && r.d < 1.6 && !s.street) { const g = new THREE.BoxGeometry(hb * 2 + 0.6, 2.4, 1.4); g.rotateY(Math.atan2(dx, dz)); g.translate(x, DECK_Y - 1.3, z); parapets.push(g); } // pile centrale
        }
        if (cur && prev) for (let k = 0; k < 4; k++) { const a = prev[k], b2 = cur[k], c2 = prev[k + 1], d2 = cur[k + 1]; put(a[0], a[1], a[2], C[k]); put(b2[0], b2[1], b2[2], C[k]); put(c2[0], c2[1], c2[2], C[k + 1]); put(c2[0], c2[1], c2[2], C[k + 1]); put(b2[0], b2[1], b2[2], C[k]); put(d2[0], d2[1], d2[2], C[k + 1]); }
        prev = cur;
      }
    }
    for (const [name, S] of Object.entries(SURF)) if (S.v.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(S.v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(S.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3)); g.computeVertexNormals();
      c.objs.push(new THREE.Mesh(g, name === 'pave' ? mats.pave || mats.road : name === 'pilotis' ? mats.planks || mats.road : mats.road));
    }
    if (posts.length) c.objs.push(new THREE.Mesh(mergeGeometries(posts), mats.bark));
    if (parapets.length) c.objs.push(new THREE.Mesh(mergeGeometries(parapets), mats.stone));
    // eau des rivières : un ruban par tronçon, posé dans le lit
    const wv = [];
    for (const s of riverSegsIn(gx0, gz0, CHUNK)) {
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, dx = (s.bx - s.ax) / len, dz = (s.bz - s.az) / len, hw = s.w + 5, e = s.w * 0.4;
      const A = [s.ax - ax - dx * e, s.az - az - dz * e], B = [s.bx - ax + dx * e, s.bz - az + dz * e];
      const q = [[A[0] - dz * hw, A[1] + dx * hw], [A[0] + dz * hw, A[1] - dx * hw], [B[0] - dz * hw, B[1] + dx * hw], [B[0] + dz * hw, B[1] - dx * hw]];
      for (const i of [0, 2, 1, 1, 2, 3]) wv.push(q[i][0], WATER_Y, q[i][1]);
    }
    if (wv.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3)); g.computeVertexNormals(); c.objs.push(new THREE.Mesh(g, mats.river)); }
    if (wet) { const tv = [], put3 = (a, b, c2) => tv.push(...a, ...b, ...c2);
      for (const s of tsegs) { const len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, dx = (s.bx - s.ax) / len, dz = (s.bz - s.az) / len, hw = s.w / 2 + 0.6; let prev = null;
        for (let d = 0; d <= len + 2.9; d += 3) { const q = Math.min(d, len), x = s.ax + dx * q, z = s.az + dz * q; if (!(x > lx0 - 3 && x < lx0 + CHUNK + 3 && z > lz0 - 3 && z < lz0 + CHUNK + 3)) { prev = null; continue; }
          const y = H(x, z) + 0.4, cur = [[x - dz * hw, y, z + dx * hw], [x + dz * hw, y, z - dx * hw]]; if (prev) { put3(prev[0], cur[0], prev[1]); put3(prev[1], cur[0], cur[1]); } prev = cur; } }
      for (const l of tlakes) { const y = l.lv, N = 24, R = l.r + 2; for (let k = 0; k < N; k++) { const a0 = k / N * 6.2832, a1 = (k + 1) / N * 6.2832; put3([l.x, y, l.z], [l.x + Math.cos(a1) * R, y, l.z + Math.sin(a1) * R], [l.x + Math.cos(a0) * R, y, l.z + Math.sin(a0) * R]); } }
      if (tv.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tv, 3)); g.computeVertexNormals(); c.objs.push(new THREE.Mesh(g, mats.torrent || mats.river)); } }
    const dry = c.dry = (x, z, m) => { const r = riverNear(x + ax, z + az); return (!r || r.d > r.w + m) && !(wet && tcut(x, z) > 0.15) && !tlakes.some((l) => Math.hypot(x - l.x, z - l.z) < l.r + 3); };
    const offRoad = (x, z, m) => !near.some((s) => segDist(x, z, s) < s.w / 2 + m);
    const csites = ecology.sites ? ecology.sites(gx0, gz0).map((s) => ({ ...s, x: s.gx - ax, z: s.gz - az })) : [];
    const remarquables=lieuxParcelle(gx0,gz0), ruraux=rurauxParcelle(gx0,gz0); /* les lieux dont cette parcelle porte le modèle */
    /* Emprises : une seule question au registre territorial (localités, sites ruraux, lieux remarquables, ouvrages nains, campements) */
    const occupe = empriseAutour(gx0 + CHUNK / 2, gz0 + CHUNK / 2, 1300, { portee: CHUNK, planDe: flatOf, formeDe: (r) => { const p = nains.find((q) => q.id === r.id); return p ? (x, z, m) => empriseNaine(p, x, z, m) : null; }, temporaires: csites.map((s) => ({ gx: s.gx, gz: s.gz, r: 17 })) });
    const clear = (x, z, m) => !occupe.couvre(x + ax, z + az, m);
    // arbres
    for (let j = 0; j < CHUNK / 8; j++) for (let i = 0; i < CHUNK / 8; i++) {
      const gi = cx * 12 + i, gj = cz * 12 + j, x = lx0 + (i + hash(gi, gj * 1.7)) * 8, z = lz0 + (j + hash(gi * 2.3, gj)) * 8, b = biomeAt(x + ax, z + az);
      const mt = b.mount > 0.12, dens = mt ? 0.3 : lerp(lerp(0.05, 0.5, b.forest), 0.035, b.marsh) + 0.06 * b.hills;
      if (hash(gi * 0.7 + 3, gj * 1.3 + 9) > dens || !offRoad(x, z, 3.5) || !clear(x, z, 4) || !dry(x, z, 6)) continue;
      const ld = landOf(x, z, b); if (ld && hash(gi * 4.3, gj * 2.9 + 1) > (ld.kind === 'friche' ? 0.4 : ld.kind === 'pature' ? 0.06 : 0.012)) continue; // champs : un arbre isolé de loin en loin
      const list = mt ? FLORA.mount : FLORA[b.marsh > 0.5 ? 'marsh' : b.forest > 0.5 ? 'forest' : b.hills > 0.5 ? 'hills' : 'plain'];
      if (mt) { // étagement : forêt de conifères sur les bas versants, clairsemée plus haut, plus rien au-dessus de 1 900 m ni sur les parois
        const y = H(x, z); if (hash(gi * 1.1, gj * 0.3) < sstep(1100, 1900, y)) continue;
        if (Math.abs(H(x + 3, z) - y) + Math.abs(H(x, z + 3) - y) > 4.2) continue; }
      c.trees.push({ x, z, y: H(x, z), s: 1 + hash(gi, gj + 5.5) * 1.1, k: hash(gi + 9, gj), dead: b.marsh > 0.5, sp: list[Math.floor(hash(gi * 3.1 + 1, gj * 1.9 + 4) * list.length)] });
    }
    // Forêt profonde : un second semis, serré (un pied tous les 4 à 5 m), là où la forêt est la plus épaisse. On y sent
    // la densité : sous-bois de noisetiers et de ronces, troncs partout, peu de ciel.
    if (veg) for (let j = 0; j < CHUNK / 4; j++) for (let i = 0; i < CHUNK / 4; i++) {
      const gi = cx * 24 + i, gj = cz * 24 + j, x = lx0 + (i + hash(gi * 1.3 + 40, gj * 0.7)) * 4, z = lz0 + (j + hash(gi * 0.9, gj * 1.1 + 70)) * 4, b = biomeAt(x + ax, z + az);
      const deep = sstep(0.72, 0.95, b.forest) * (1 - b.marsh); if (deep <= 0 || hash(gi * 0.31 + 5, gj * 0.57 + 2) > deep * 0.78) continue;
      if (!offRoad(x, z, 3) || !clear(x, z, 12) || !dry(x, z, 6) || landOf(x, z, b)) continue;
      const u = hash(gi * 2.7, gj * 3.3), sp = u < 0.3 ? DEEP_UNDER[Math.floor(hash(gi, gj * 5) * DEEP_UNDER.length)] : DEEP_TREES[Math.floor(hash(gi * 7, gj) * DEEP_TREES.length)];
      c.trees.push({ x, z, y: H(x, z), s: 1 + hash(gi, gj + 5.5) * 1.2, k: hash(gi + 9, gj), sp, soft: u < 0.3 });
    }
    // mares des marais
    const pools = [];c.poolsOmbres=[];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const gi = cx * 4 + i, gj = cz * 4 + j, x = lx0 + (i + 0.5) * 24 + (hash(gi, gj + 2) - 0.5) * 12, z = lz0 + (j + 0.5) * 24 + (hash(gi + 4, gj) - 0.5) * 12;
      if (hash(gi * 1.9, gj * 0.9 + 1) > biomeAt(x + ax, z + az).marsh * 0.5 || !offRoad(x, z, 9) || !clear(x, z, 10) || !dry(x, z, 30)) continue;
      const r=4 + hash(gi, gj) * 6;c.poolsOmbres.push({x,z,r});const g = new THREE.CircleGeometry(r, 12); g.rotateX(-Math.PI / 2); g.translate(x, H(x, z) + 0.1, z); pools.push(g);
    }
    if (pools.length) c.objs.push(new THREE.Mesh(mergeGeometries(pools), mats.water));
    // Roches (Pack Montagne) : parois et strates sur les pentes raides, éboulis et pierriers à leur pied, blocs,
    // monolithes et aiguilles sur les replats de montagne, quelques pierres dans les collines ; un cairn à chaque
    // sommet ou col nommé. Roche enneigée au-dessus de 2 500 m.
    if (veg) { const pickR = (fam, r) => ROCKS[fam][Math.floor(r * ROCKS[fam].length) % ROCKS[fam].length];
      const rock = (fam, x, z, y, r, sc, rot, solid) => { const [id, hw] = pickR(fam, r); c.trees.push({ x, z, y, sp: (y > 2500 ? 'rn_' : 'r_') + id, sc, k: rot / 6.2832, soft: true }); if (solid) c.blocks.push({ x, z, r: hw * sc * 0.8 }); };
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const gi = cx * 8 + i, gj = cz * 8 + j, x = lx0 + (i + hash(gi * 1.9 + 3, gj * 0.7)) * 12, z = lz0 + (j + hash(gi * 0.6, gj * 2.3 + 8)) * 12, b = biomeAt(x + ax, z + az), r = hash(gi * 3.3 + 1, gj * 1.7 + 6), r2 = hash(gi * 0.9 + 4, gj * 5.1);
        if (b.mount < 0.15 && !(b.hills > 0.6 && r < 0.035)) continue; if (!offRoad(x, z, 9) || !clear(x, z, 30) || !dry(x, z, 6) || landOf(x, z, b)) continue;
        const y = H(x, z), gx = H(x + 3, z) - H(x - 3, z), gz = H(x, z + 3) - H(x, z - 3), sl = Math.atan(Math.hypot(gx, gz) / 6) * 57.3, down = Math.atan2(-gx, -gz);
        if (b.mount < 0.15) rock(r2 < 0.6 ? 'pierre' : 'bloc', x, z, y - 0.15, r2, 0.9 + r2 * 0.6, r2 * 6.28, r2 >= 0.6);
        else if (sl > 40) { if (r < 0.55) rock(r2 < 0.5 ? 'falaise' : r2 < 0.85 ? 'strate' : 'surplomb', x, z, y - 3, r, 0.8 + r2 * 0.5, down, true); }
        else if (sl > 24) { if (r < 0.4) rock(r2 < 0.55 ? 'eboulis' : 'pierrier', x, z, y - 0.7, r, 0.7 + r2 * 0.4, down, false); }
        else if (r < 0.2) rock(r2 < 0.5 ? 'bloc' : r2 < 0.82 ? 'pierre' : r2 < 0.95 || y < 1000 ? 'monolithe' : 'aiguille', x, z, y - 0.3, r, 0.7 + r * 4.5 * 0.2, r2 * 6.28, r2 < 0.5 || r2 >= 0.82); }
      for (const f of mountainFeatures(gx0 + CHUNK / 2, gz0 + CHUNK / 2, CHUNK)) { const x = f.gx - ax + 2.5, z = f.gz - az + 1.5; if (x >= lx0 && x < lx0 + CHUNK && z >= lz0 && z < lz0 + CHUNK) rock('cairn', x, z, H(x, z) - 0.05, hash(f.gx, f.gz), 1.3, 0, true); } }
    // Pièces d'eau (Pack hydrographique) : source à la naissance du torrent, rochers mouillés dans son lit, écume là
    // où il dévale, barrage de castors sur les biefs calmes ; roseaux au bord des lacs et des rivières, bancs de graviers
    if (veg) { const piece = (fam, r, x, z, y, sc, rot) => { const ids = HYDRO[fam]; c.trees.push({ x, z, y, sp: 'h_' + ids[Math.floor(r * ids.length) % ids.length], sc, k: rot / 6.2832, soft: true }); }, inC = (x, z) => x >= lx0 && x < lx0 + CHUNK && z >= lz0 && z < lz0 + CHUNK;
      for (const s of tsegs) { const len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, dx = (s.bx - s.ax) / len, dz = (s.bz - s.az) / len, rot = Math.atan2(dx, dz);
        if (s.first && inC(s.ax, s.az)) piece('source', hash(s.ax, s.az), s.ax, s.az, H(s.ax, s.az) + 0.45, 1, rot);
        for (let d = 2; d < len; d += 6) { const x = s.ax + dx * d, z = s.az + dz * d; if (!inC(x, z)) continue; const r = hash(Math.round(x + ax) * 0.37, Math.round(z + az) * 0.91), y = H(x, z), drop = y - H(x + dx * 6, z + dz * 6);
          if (drop > 2.2) piece('ecume', r, x, z, y + 0.46, 1 + s.w * 0.25, rot);
          else if (r < 0.3) piece('rocher', r * 3.3, x + (r - 0.15) * s.w * 2, z + (hash(r, d) - 0.5) * 2, y + 0.2, 0.6 + r * 1.5, r * 20);
          else if (r > 0.985 && drop < 0.5 && s.w > 3) piece('barrage', r * 50, x, z, y + 0.3, s.w / 6, rot); } }
      for (const l of tlakes) for (let a = 0; a < 6.28; a += 5 / (l.r + 3)) { const x = l.x + Math.cos(a) * (l.r - 0.5), z = l.z + Math.sin(a) * (l.r - 0.5), r = hash(Math.round(x + ax), Math.round(z + az)); if (inC(x, z) && r < 0.7) piece('roseaux', r * 1.4, x, z, Math.max(H(x, z), l.lv - 0.2), 0.9 + r * 0.6, r * 30); }
      for (const s of riverSegsIn(gx0, gz0, CHUNK)) { const len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, dx = (s.bx - s.ax) / len, dz = (s.bz - s.az) / len;
        for (let d = 0; d < len; d += 4) for (const side of [-1, 1]) { const o = s.w + 1.5, x = s.ax - ax + dx * d - dz * o * side, z = s.az - az + dz * d + dx * o * side; if (!inC(x, z)) continue; const r = hash(Math.round(x + ax) * 0.53 + side, Math.round(z + az) * 0.29);
          const rn = riverNear(x + ax, z + az); if (!rn || Math.abs(rn.d - o) > 2.5 || !offRoad(x, z, 5)) continue; // (pas dans un coude ni sous un pont)
          if (r < 0.42) piece('roseaux', r * 2.4, x, z, Math.max(H(x, z), WATER_Y) - 0.05, 0.9 + r, r * 30); else if (r > 0.975 && s.w > 7) piece('banc', r * 40, x + dz * 2.5 * side, z - dx * 2.5 * side, WATER_Y + 0.02, 1, Math.atan2(dx, dz)); } } }
    // Terroir : haies vives le long des parcelles closes, fruitiers des vergers, ceps des vignes, et le petit mobilier
    // des champs (meules en été et en automne, épouvantails, abreuvoirs, ruches)
    if (c.lands && veg) { const parcels = new Map(), BUSH = ['noisetier', 'prunellier', 'ronce', 'noisetier'], hay = [], props = [], walls = [], ditch = [], track = [], barns = [], bdoors = [], roofs = [], fur = [], tcell = new Uint8Array(32 * 32);
      const piece = (list, w, h, d, x, y, z, a) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(-a); g.translate(x, y, z); list.push(g); };
      for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const x = lx0 + i * 3 + 1.5, z = lz0 + j * 3 + 1.5, l = landOf(x, z); if (!l || l.kind === 'friche') continue; parcels.set(l.id, l);
        const gi = Math.round((x + ax) / 3), gj = Math.round((z + az) / 3), r = hash(gi * 1.7 + 3, gj * 2.3 + 1);
        if (l.terr) tcell[j * 32 + i] = 1;
        if (l.edge === 'haie' && l.d < 1.7) { if (r < 0.72 && offRoad(x, z, 1.2)) { const big = r < 0.05; c.trees.push({ x: x + (r - 0.4) * 1.5, z: z + (hash(gi, gj) - 0.5) * 1.5, y: H(x, z), s: big ? 1.6 : 1 + r * 0.5, k: hash(gi + 9, gj), sp: big ? (r < 0.025 ? 'chene' : 'frene') : BUSH[Math.floor(hash(gi * 5, gj * 3) * 4)], soft: !big }); } continue; }
        if (l.d < 1.6 && l.edge !== 'none' && l.edge !== 'haie') { const px = l.ex - ax, pz = l.ez - az, o = hash(Math.round(l.ex / 3.3) * 1.1 + 5, Math.round(l.ez / 3.3) * 0.7);
          if (o > 0.06 && clear(px,pz,2) && offRoad(px, pz, 1.6) && dry(px, pz, 4)) { const y = H(px, pz); // (une lacune de loin en loin : l'entrée du champ)
            if (l.edge === 'muret') { // muret de pierres sèches : moellons en assises décalées, hauteur variable
              const segs = 3, segLen = 3.7 / segs, mcs = Math.cos(l.ea), msn = Math.sin(l.ea);
              for (let s = 0; s < segs; s++) {
                const t = (s + 0.5) * segLen - 3.7 / 2, sx = px + t * mcs, sz = pz + t * msn;
                const so = hash(Math.round(sx * 1.7) + 11, Math.round(sz * 2.3) + 7);
                const h1 = 0.4 + so * 0.2;
                const ys = H(sx, sz), ancre = Math.max(0.25, ys - Math.min(H(sx - mcs * segLen / 2, sz - msn * segLen / 2), H(sx + mcs * segLen / 2, sz + msn * segLen / 2)) + 0.2); /* chaque tronçon suit le sol à sa place, et son pied s'y enfonce */
                piece(walls, segLen + 0.05, h1 + ancre, 0.55, sx, ys + (h1 - ancre) / 2, sz, l.ea + (so - 0.5) * 0.08);
                if (so > 0.2) { // assise supérieure, parfois manquante (pierre descellée)
                  const h2 = 0.3 + so * 0.25;
                  piece(walls, segLen * 0.7, h2, 0.45, sx + (so - 0.5) * 0.3, ys + h1 + h2 / 2, sz + (so - 0.5) * 0.2, l.ea + (so - 0.5) * 0.12);
                }
              }
              if (o > 0.75) piece(walls, 0.6, 1.0 + o * 0.25, 0.6, px, y + 0.5, pz, l.ea); // pierre de chant
            }
            else if (l.edge === 'cloture') { piece(props, 3.7, 0.08, 0.06, px, y + 0.5, pz, l.ea); piece(props, 3.7, 0.08, 0.06, px, y + 0.9, pz, l.ea); piece(props, 0.12, 1.1, 0.12, px, y + 0.5, pz, l.ea); } // lisses et piquet
            else if (l.edge === 'fosse') piece(ditch, 3.7, 0.06, 1.1, px, y + 0.05, pz, l.ea); // fossé de drainage
            else if (l.edge === 'chemin') piece(track, 3.7, 0.06, 2.3, px, y + 0.06, pz, l.ea); } // chemin de desserte entre deux lanières
          continue; }
        if (l.d < 3.5 || !offRoad(x, z, 2) || !clear(x,z,2)) continue;
        if (['cereale', 'legumineuse', 'textile', 'legume', 'potager'].includes(l.kind)) { const y = H(x, z) + 0.07, ux = Math.cos(l.th + Math.PI / 2), uz = Math.sin(l.th + Math.PI / 2); // sillons, dans le sens de la lanière
          for (const s of [-0.75, 0.75]) { const ox = x + uz * s, oz = z - ux * s; fur.push(ox - ux * 1.7, H(ox - ux * 1.7, oz - uz * 1.7) + 0.07, oz - uz * 1.7, ox + ux * 1.7, H(ox + ux * 1.7, oz + uz * 1.7) + 0.07, oz + uz * 1.7); } }
        if (l.kind === 'verger' && gi % 3 === 0 && gj % 3 === 0) c.trees.push({ x, z, y: H(x, z), s: 1.1 + r * 0.5, k: hash(gi + 9, gj), sp: l.crop });
         }
      // Murs de soutènement des terrasses : un mur continu le long de chaque gradin. La ligne du mur est la courbe de
      // niveau du milieu du ressaut, suivie de case en case (3 m) : les tronçons se raccordent bout à bout.
      if (terr && tcell.some((v) => v)) { const hv = new Float32Array(33 * 33); for (let j = 0; j <= 32; j++) for (let i = 0; i <= 32; i++) hv[j * 33 + i] = H0(lx0 + i * 3, lz0 + j * 3) / TB - 0.9;
        for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { if (!tcell[j * 32 + i]) continue; const q = [hv[j * 33 + i], hv[j * 33 + i + 1], hv[(j + 1) * 33 + i + 1], hv[(j + 1) * 33 + i]], P = [[0, 0], [1, 0], [1, 1], [0, 1]];
          for (let k = Math.ceil(Math.min(...q)); k < Math.max(...q); k++) { const pts = []; for (let e = 0; e < 4; e++) { const a = q[e] - k, b = q[(e + 1) % 4] - k; if ((a < 0) !== (b < 0)) { const s = a / (a - b); pts.push([lx0 + (i + P[e][0] + (P[(e + 1) % 4][0] - P[e][0]) * s) * 3, lz0 + (j + P[e][1] + (P[(e + 1) % 4][1] - P[e][1]) * s) * 3]); } }
            for (let e = 0; e + 1 < pts.length; e += 2) { const [a, b] = [pts[e], pts[e + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.05) continue; { const haut = (k + 1.02) * TB, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, pied = Math.min(haut - TB * 0.92, H(a[0], a[1]), H(b[0], b[1]), H(mx, mz)) - 0.4; piece(walls, len + 0.35, haut - pied, 0.7, mx, (haut + pied) / 2, mz, Math.atan2(b[1] - a[1], b[0] - a[0])); } /* même sommet qu'avant ; le pied descend sous le sol le plus bas du tronçon, pour qu'aucun mur ne flotte */ } } } }
      for (const l of parcels.values()) { const x = l.cx - ax, z = l.cz - az; if (x < lx0 || x >= lx0 + CHUNK || z < lz0 || z >= lz0 + CHUNK || !clear(x,z,13) || !offRoad(x, z, 4) || !dry(x, z, 8) || !landOf(x, z)) continue; const y = H(x, z), at = (g, dx, dy, dz) => { g.translate(x + dx, y + dy, z + dz); return g; };
        // meules : une rangée dans le sens de la lanière, sur un sol à peu près plat, le pied enfoncé dans le chaume
        if ((l.kind === 'cereale' || l.kind === 'fauche') && l.h2 > 0.35) { const ux = Math.cos(l.th + Math.PI / 2), uz = Math.sin(l.th + Math.PI / 2), nb = 2 + Math.floor(l.h * 3);
          for (let q = 0; q < nb; q++) { const o = (q - (nb - 1) / 2) * 6.5, hx = x + ux * o, hz = z + uz * o, hy = H(hx, hz); if (Math.abs(H(hx + 1.5, hz) - H(hx - 1.5, hz)) + Math.abs(H(hx, hz + 1.5) - H(hx, hz - 1.5)) > 0.45 || !landOf(hx, hz) || !offRoad(hx, hz, 3)) continue;
            const base = new THREE.CylinderGeometry(0.95, 1.15, 1.3, 9), top = new THREE.ConeGeometry(1.05, 0.9, 9); base.translate(hx, hy + 0.3, hz); top.translate(hx, hy + 1.4, hz); hay.push(base, top); } }
        if ((l.kind === 'cereale' || l.kind === 'potager' || l.kind === 'legume') && l.h < 0.3) { props.push(at(new THREE.BoxGeometry(0.1, 2.1, 0.1), 7, 1.05, 9), at(new THREE.BoxGeometry(1.5, 0.1, 0.1), 7, 1.6, 9), at(new THREE.BoxGeometry(0.34, 0.34, 0.34), 7, 2.2, 9)); } // épouvantail
        if (l.f > 0.25 && l.h2 > 0.9 && ['cereale', 'fauche', 'pature'].includes(l.kind)) { const bx = x + Math.cos(l.th) * 6, bz = z + Math.sin(l.th) * 6, by = H(bx, bz), open = l.kind === 'pature'; // grange des champs, ou abri à bêtes
          if (offRoad(bx, bz, 6) && Math.abs(H(bx + 3, bz) - by) + Math.abs(H(bx, bz + 3) - by) < 1.6) { c.blocks.push({ x: bx, z: bz, r: open ? 2.6 : 3.4 });
            const dz = (open ? 4 : 5.5) / 2, ex = bx - Math.sin(l.th) * dz, ez = bz + Math.cos(l.th) * dz;
            if (open) { piece(barns, 6, 2.2, 4, bx, by + 0.8, bz, l.th); const rg = new THREE.ConeGeometry(4.4, 1.6, 4); rg.rotateY(Math.PI / 4); rg.scale(1.15, 1, 0.85); rg.rotateY(-l.th); rg.translate(bx, by + 2.7, bz); roofs.push(rg); piece(bdoors, 1.5, 2.1, 0.14, ex - Math.sin(l.th) * 0.04, by + 0.75, ez + Math.cos(l.th) * 0.04, l.th); } // abri à bêtes : un toit sur quatre murs bas
            else { const gx = Math.round(bx + ax), gz = Math.round(bz + az), { objets, soubassement } = maisonFusionnee({ id: 'grange', graine: 'grange:' + gx + ':' + gz, kind: 'house', use: 'stable', dep: true, shape: 'simple', w: 7.5, d: 5.5, x: bx, z: bz, rot: -l.th }, { tex: veg?.tex, arch: archOf({ gx, gz }), sol: H }); c.objs.push(...objets); if (soubassement) walls.push(soubassement); } // grange des champs : la grange du moteur commun, à la mode du pays ; sa porte reste sur le long côté
            (c.granges = c.granges || []).push({ x: ex - Math.sin(l.th) * 1.3, z: ez + Math.cos(l.th) * 1.3, gx: Math.round(bx + ax), gz: Math.round(bz + az), open, yaw: Math.atan2(Math.sin(l.th), -Math.cos(l.th)) }); } }
        if (l.kind === 'pature' && l.h < 0.35) props.push(at(new THREE.BoxGeometry(2.2, 0.5, 0.7), 0, 0.25, 0)); // abreuvoir
        if (l.kind === 'verger' && l.h < 0.5) for (let q = 0; q < 3; q++) props.push(at(new THREE.BoxGeometry(0.5, 0.6, 0.5), q * 0.9 - 0.9, 0.5, -4)); } // ruches
      if (hay.length) { c.hay = new THREE.Mesh(mergeGeometries(hay), STRAW); c.hay.visible = season === 'ete' || season === 'automne'; c.objs.push(c.hay); }
      if (props.length) c.objs.push(new THREE.Mesh(mergeGeometries(props), mats.bark));
      if (walls.length) c.objs.push(new THREE.Mesh(mergeGeometries(walls), mats.stone));
      if (ditch.length) c.objs.push(new THREE.Mesh(mergeGeometries(ditch), DITCH));
      if (track.length) c.objs.push(new THREE.Mesh(mergeGeometries(track), TRACK));
      if (bdoors.length) c.objs.push(new THREE.Mesh(mergeGeometries(bdoors), BDOOR));
      if (barns.length) { c.objs.push(new THREE.Mesh(mergeGeometries(barns), BARN)); c.objs.push(new THREE.Mesh(mergeGeometries(roofs), THATCH)); }
      if (fur.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(fur, 3)); c.fur = new THREE.LineSegments(g, FURROW); c.fur.visible = season !== 'ete'; c.objs.push(c.fur); } }
    // rencontres : loin de tout bourg, de temps en temps
    const mx = lx0 + CHUNK / 2, mz = lz0 + CHUNK / 2;
    // Quand les populations de la province sont suivies, les rencontres en dépendent : la faction qui tient le secteur
    // fournit la bande, d'autant plus souvent qu'elle est nombreuse ; un secteur nettoyé ou bien gardé devient sûr.
    const th = ecology.threat ? ecology.threat(mx + ax, mz + az) : null, ep = ecology.epoch ? Math.floor(ecology.epoch() / 20) : 0;
    /* manifestations : là où le temps est surnaturel, une bande de la puissance qu'appelle le milieu, ou — très rarement — un démon majeur */
    const mg = ecology.magie ? ecology.magie(mx + ax, mz + az) : null; if (mg && clear(mx, mz, 140) && !landOf(mx, mz)) { const venus = manifestationSauvage(mg, biomeName(mx + ax, mz + az), hash(cx * 0.91 + 13 + ep * 0.23, cz * 1.37 + 29), hash(cx + 11, cz + 3)); if (venus) venus.forEach((type, k) => fresh.push({ id: `d${cx}_${cz}_${k}_${ep}`, type, x: mx + (hash(cx + k, cz + 2) - 0.5) * 14, z: mz + (hash(cx + 2, cz + k) - 0.5) * 14, wild: true })); }
    if (th && clear(mx, mz, 140) && dry(mx, mz, 30) && !landOf(mx, mz)) { const p = (0.03 + 0.2 * th.level) * (1 - 0.6 * Math.min(1, th.security || 0)) * (biomeAt(mx + ax, mz + az).mount > 0.3 ? 0.6 : 1);
      if (hash(cx * 1.3 + 7 + ep * 0.37, cz * 2.1 + 3) < p) { const list = th.faction && th.level > 0.1 && BANDS[th.faction] ? BANDS[th.faction] : WILD[biomeName(mx + ax, mz + az)], nb = 1 + Math.floor(hash(cx, cz + 8) * Math.min(list.length, 2 + Math.round(th.level * 4)));
        for (let k = 0; k < nb; k++) fresh.push({ id: `w${cx}_${cz}_${k}_${ep}`, type: list[k % list.length], x: mx + (hash(cx + k, cz) - 0.5) * 16, z: mz + (hash(cx, cz + k) - 0.5) * 16, wild: true }); }
      /* monstres des hardes : rares, seuls, au fond des terres que tiennent les hommes-bêtes — ghorgon et razorgor sous les arbres, cygor sur les hauteurs */
      else { const rare = monstreErrant(th, biomeName(mx + ax, mz + az), hash(cx * 0.77 + 31 + ep * 0.11, cz * 1.19 + 17), hash(cx + 5, cz + 9)); if (rare) fresh.push({ id: `r${cx}_${cz}_${ep}`, type: rare, x: mx, z: mz, wild: true }); } }
    else if (clear(mx, mz, 140) && dry(mx, mz, 30) && !landOf(mx, mz) && hash(cx * 1.3 + 7, cz * 2.1 + 3) < 0.13) { // jamais dans les champs
      // une rencontre sur trois, hors des marais, est une bande de peaux-vertes : gobelins et snotlings des bois,
      // orques des collines, trolls et orques de la montagne
      const bm = biomeAt(mx + ax, mz + az), bn = biomeName(mx + ax, mz + az), mtn = bm.mount > 0.3, gr = mtn ? GREEN.mount : hash(cx * 3.7, cz * 1.9 + 5) < 0.34 ? GREEN[bn] : null;
      const calm = mtn && hash(cx * 0.9 + 2, cz * 4.3) > 0.4; // la montagne est moins hantée : la plupart des rencontres y sont des bêtes
      const list = gr || WILD[bn], nb = calm ? 0 : mtn ? 1 + Math.floor(hash(cx, cz + 8) * 2) : 1 + Math.floor(hash(cx, cz + 8) * list.length);
      for (let k = 0; k < nb; k++) fresh.push({ id: `w${cx}_${cz}_${k}`, type: list[k % list.length], x: mx + (hash(cx + k, cz) - 0.5) * 16, z: mz + (hash(cx, cz + k) - 0.5) * 16, wild: true });
    }
    // Campements, bivouacs de hordes et de détachements (populations persistantes) : ils existent en dur ici.
    //   orques, gobelins : palissade, tentes de peaux, feu, totem ; brigands : abris de branches et caisses, sans enceinte ;
    //   hommes-bêtes : pierre dressée et cercle de pierres ; morts-vivants : tombes et tertre ; Empire : tentes claires et
    //   bannière. Un campement détruit ne laisse que des pieux calcinés. Les défenseurs sortent de l'effectif du groupe.
    for (const s of csites) { const wood = [], hide = [], stone = [], dark = [], pale = [], R = 12, y0 = H(s.x, s.z), put = (list, g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); list.push(g); }, hs = (k) => hash(s.gx * 0.013 + k * 1.7, s.gz * 0.017 + k);
      const ruin = s.status === 'detruit' || (s.kind === 'camp' && s.pop <= 0), camp = s.kind === 'camp', f = s.faction; let planBrigands = null;
      put(dark, new THREE.CylinderGeometry(1.1, 1.3, 0.1, 8), s.x, y0 + 0.06, s.z); // le foyer
      if (ruin) { for (let k = 0; k < 9; k++) { const a = k * 0.7, x = s.x + Math.cos(a) * R * (0.5 + hs(k) * 0.5), z = s.z + Math.sin(a) * R * (0.5 + hs(k + 3) * 0.5); put(dark, new THREE.BoxGeometry(0.25, 0.5 + hs(k) * 1.2, 0.25), x, H(x, z) + 0.3, z); } }
      else {
        if (f === 'orques' || f === 'gobelins') { const n = camp ? 34 : 0; for (let k = 0; k < n; k++) { if (k % 17 < 2) continue; const a = k / n * 6.2832, x = s.x + Math.cos(a) * R, z = s.z + Math.sin(a) * R; put(wood, new THREE.BoxGeometry(0.3, f === 'orques' ? 2.9 : 2.1, 0.3), x, H(x, z) + (f === 'orques' ? 1.3 : 0.95), z, a); }
          const tents = camp ? (f === 'orques' ? 5 : 7) : 3; for (let k = 0; k < tents; k++) { const a = k / tents * 6.2832 + 0.4, d = R * (camp ? 0.55 : 0.5), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, r = f === 'orques' ? 2.5 : 1.7; put(hide, new THREE.ConeGeometry(r, r * 1.2, 7), x, H(x, z) + r * 0.6, z, hs(k) * 3); }
          if (camp) { put(wood, new THREE.BoxGeometry(0.4, 4.2, 0.4), s.x + 2.5, y0 + 2.1, s.z + 1.5); put(pale, new THREE.BoxGeometry(0.7, 0.6, 0.6), s.x + 2.5, y0 + 4.3, s.z + 1.5); } } // totem au crâne
        else if (f === 'brigands' && veg?.prop?.('camp_foyer')) { /* campement du pack Brigands : décor modulaire et postes, sur le plan commun (camp-brigands.js) */
          planBrigands = planCampBrigands({ id: s.id, ids: Array.from({ length: 12 }, (_, k) => 'd' + k), pop: 12, angle: hs(3) * 6.28, petit: !camp });
          for (const q of planBrigands.assets) { const x = s.x + q.x, z = s.z + q.z; if (!dry(x, z, 1)) continue; const o = veg.prop(q.model); if (!o) continue; o.position.set(x, H(x, z), z); o.rotation.y = q.yaw; (c.campProps ||= []).push(o); group.add(o); if (/tente|abri|guet|chariot|table/.test(q.model)) c.blocks.push({ x, z, r: /chariot|tente/.test(q.model) ? 1.6 : 1.1 }); } }
        else if (f === 'brigands') { for (let k = 0; k < (camp ? 5 : 2); k++) { const a = k * 1.3 + 0.5, x = s.x + Math.cos(a) * 7, z = s.z + Math.sin(a) * 7, g = new THREE.BoxGeometry(3.4, 0.14, 2.6); g.rotateX(0.75); put(wood, g, x, H(x, z) + 0.85, z, a + 1.57); put(wood, new THREE.BoxGeometry(0.9, 0.7, 0.9), x + 1.8, H(x + 1.8, z) + 0.35, z + 1); } }
        else if (f === 'hommes_betes') { put(stone, new THREE.BoxGeometry(1.5, 5.2, 1.2), s.x + 3, y0 + 2.5, s.z, 0.3); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832, x = s.x + 3 + Math.cos(a) * 6, z = s.z + Math.sin(a) * 6; put(stone, new THREE.BoxGeometry(0.8, 1.3 + hs(k), 0.6), x, H(x, z) + 0.6, z, a); } }
        else if (f === 'morts_vivants') { for (let k = 0; k < 16; k++) { const x = s.x - 8 + (k % 4) * 3.4 + hs(k), z = s.z + 3 + Math.floor(k / 4) * 2.8; put(stone, new THREE.BoxGeometry(0.7, 1.1, 0.22), x, H(x, z) + 0.5, z, (hs(k + 5) - 0.5) * 0.5); } put(stone, new THREE.ConeGeometry(3.2, 2.2, 8), s.x - 3, y0 + 1.0, s.z - 5); put(dark, new THREE.BoxGeometry(1.1, 1.3, 0.5), s.x - 3, y0 + 0.6, s.z - 1.9); } // tombes et tertre ouvert
        else { for (let k = 0; k < 5; k++) { const x = s.x - 8 + k * 4, z = s.z + 5; put(pale, new THREE.ConeGeometry(1.8, 2.3, 4), x, H(x, z) + 1.15, z, 0.785); } put(wood, new THREE.BoxGeometry(0.16, 5.5, 0.16), s.x, y0 + 2.75, s.z - 3); put(pale, new THREE.BoxGeometry(1.6, 1.0, 0.06), s.x + 0.9, y0 + 4.9, s.z - 3); } // camp impérial : tentes et bannière
        if (f !== 'empire' && BANDS[f]) { const list = BANDS[f], ep = ecology.epoch ? Math.floor(ecology.epoch() / 10) : 0, n = Math.max(2, Math.min(camp ? 9 : 12, Math.round(s.pop / (camp ? 8 : 3)))); // les défenseurs présents : une part de l'effectif
          for (let k = 0; k < Math.min(n, s.pop); k++) { const a = hs(k + 20) * 6.28, d = 2 + hs(k + 40) * (R - 4), r = planBrigands?.defenseurs[k]; /* au camp de brigands : chacun son rôle, son modèle et son poste ; l'effectif reste celui du site */
            fresh.push(r ? { id: `c${s.id}_${k}_${ep}`, type: r.type, role: r.role, x: s.x + r.poste.x, z: s.z + r.poste.z, wild: true, spot: s.id, mission: 'defendre' } : { id: `c${s.id}_${k}_${ep}`, type: list[k % list.length], x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d, wild: true, spot: s.id, mission: 'defendre' }); } } }
      if (wood.length) c.objs.push(new THREE.Mesh(mergeGeometries(wood), BARN)); if (hide.length) c.objs.push(new THREE.Mesh(mergeGeometries(hide), HIDE)); if (stone.length) c.objs.push(new THREE.Mesh(mergeGeometries(stone), mats.stone));
      if (dark.length) c.objs.push(new THREE.Mesh(mergeGeometries(dark), DITCH)); if (pale.length) c.objs.push(new THREE.Mesh(mergeGeometries(pale), CANVAS));
      freshSites.push({ ...s, ruin }); }
    // Faune : l'espèce, le nombre et le gîte viennent de l'écologie du lieu (src/fauna.js)
    if (clear(mx, mz, 25)) { const bm = biomeAt(mx + ax, mz + az), rv = riverNear(mx + ax, mz + az), ld = landOf(mx, mz, bm), alt = H(mx, mz);
      let dist = 9999; for (const p of placesNear(mx + ax, mz + az, 5400)) dist = Math.min(dist, Math.hypot(p.gx - mx - ax, p.gz - mz - az) - flatOf(p));
      const fa = faunaFor({ forest: bm.forest, marsh: bm.marsh, hills: bm.hills, mount: bm.mount, land: ld ? (ld.f < 0.14 ? 'jardin' : ld.kind) : null, water: (rv && rv.d < rv.w + 40) || (tlakes.length > 0 && alt < 900), dist, alt,
        slope: Math.atan(Math.hypot(H(mx + 4, mz) - H(mx - 4, mz), H(mx, mz + 4) - H(mx, mz - 4)) / 8) * 57.3, season }, hash(cx * 2.9 + 1, cz * 1.3 + 4), hash(cx + 3, cz * 1.7));
      if (fa && ecology.herd && hash(cx * 7.7 + 2, cz * 3.9) > ecology.herd(mx + ax, mz + az, fa.sp)) { /* la harde de ce canton a été décimée */ }
      else if (fa) { const hx = mx + 18 + (hash(cx, cz * 5) - 0.5) * 30, hz = mz - 14 + (hash(cx * 5, cz) - 0.5) * 30;
        for (let k = 0; k < Math.min(fa.n, 7); k++) fresh.push({ id: `f${cx}_${cz}_${k}` + (ecology.epoch ? '_' + Math.floor(ecology.epoch() / 40) : ''), type: fa.sp, x: hx + (hash(cx + k, cz + 2) - 0.5) * 12, z: hz + (hash(cx + 5, cz + k) - 0.5) * 12, wild: true });
        // le gîte : terrier du renard ou du blaireau, garenne des lapins et des marmottes, bauge du sanglier, tanière du loup, caverne de l'ours
        if (fa.den && offRoad(hx, hz, 6) && dry(hx, hz, 4)) { const earth = [], dark = [], mound = (x, z, r) => { const y = H(x, z), g = new THREE.ConeGeometry(r, r * 0.55, 8); g.translate(x, y + r * 0.2, z); earth.push(g); const h = new THREE.BoxGeometry(r * 0.5, r * 0.4, r * 0.3); h.translate(x + r * 0.55, y + r * 0.16, z); dark.push(h); };
          if (fa.den === 'terrier') mound(hx, hz, 1.0);
          else if (fa.den === 'garenne') for (let k = 0; k < 5; k++) mound(hx + (hash(cx + k, cz * 3) - 0.5) * 9, hz + (hash(cx * 3, cz + k) - 0.5) * 9, 0.45 + hash(k, cx) * 0.25);
          else if (fa.den === 'bauge') { const g = new THREE.CylinderGeometry(2.1, 2.3, 0.08, 10); g.translate(hx, H(hx, hz) + 0.05, hz); dark.push(g); }
          else { const ids = ROCKS.grotte, [id, hw] = ids[Math.floor(hash(cx, cz) * ids.length)], sc = fa.den === 'caverne' ? 1.3 : 0.75, gx = H(hx + 3, hz) - H(hx - 3, hz), gz = H(hx, hz + 3) - H(hx, hz - 3); c.trees.push({ x: hx, z: hz, y: H(hx, hz) - 0.3, sp: 'r_' + id, sc, k: Math.atan2(-gx, -gz) / 6.2832, soft: true }); c.blocks.push({ x: hx, z: hz, r: hw * sc * 0.6 }); }
          if (earth.length) c.objs.push(new THREE.Mesh(mergeGeometries(earth), TRACK)); if (dark.length) c.objs.push(new THREE.Mesh(mergeGeometries(dark), DITCH)); } } }
    // Les lieux remarquables sont centrés dans leur parcelle absolue : mêmes objets depuis chaque ancre.
    c.remarquables=[];
    for(const s of remarquables){const p=nains.find(p=>p.id===s.id),model=p?modeleNaine(p,ax,az,H):modeleDuLieu(s,s.gx-ax,s.gz-az,H,biomeAt(s.gx,s.gz));c.objs.push(...model.objects);if(p)c.nainBlocks=(c.nainBlocks||[]).concat(model.blocks);else c.blocks.push(...model.blocks);c.remarquables.push({id:s.id,...model.point,entree:model.entree,architecture:model.architecture});}
    c.ruraux=[];
    for(const s of ruraux){const model=modeleRural(s,s.gx-ax,s.gz-az,H,milieuDe(biomeAt(s.gx,s.gz)),{tex:veg?.tex,arch:archOf(s),...(veg?.etatSite?.(s)||{})}); /* les maisons d'un site isolé sont celles du pays, comme au village */c.objs.push(...model.objects);c.ruralBlocks=(c.ruralBlocks||[]).concat(model.blocks);c.ruraux.push({id:s.id,...model.point,npc:model.npc,actor:model.actor,doors:model.doors,applyDamage:model.applyDamage});group.add(model.actor.obj)}
    // Animaux domestiques : le bétail des sites d'élevage. Seuls les sites actifs ont leurs bêtes ;
    // un site sinistré perd son troupeau. Le taureau est le seul agressif.
    // Au printemps, les jeunes (agneaux, porcelets, veaux) accompagnent les adultes.
    const printemps = season === 'printemps';
    const BETAIL = { bergerie: [['mouton', 4, 7], ...(printemps ? [['agneau', 1, 3]] : [])], etable: [['vache', 2, 4], ['taureau', 0, 1], ...(printemps ? [['veau', 1, 2]] : [])], porcherie: [['cochon', 3, 5], ...(printemps ? [['porcelet', 1, 3]] : [])], ferme: [['cochon', 2, 3], ['vache', 1, 2], ['taureau', 0, 1], ...(printemps ? [['porcelet', 1, 2], ['veau', 0, 1]] : [])], hameau: [['cochon', 1, 2], ['vache', 0, 1], ...(printemps ? [['porcelet', 0, 1]] : [])] };
    for (const s of ruraux) {
      const betail = BETAIL[s.type]; if (!betail) continue;
      const sx = s.gx - ax, sz = s.gz - az;
      if (!dry(sx, sz, 6)) continue; /* pas de test d'emprise ici : le site occupe sa propre emprise, et aucune bête n'apparaissait */
      for (const [esp, min, max] of betail) {
        const n = min + Math.floor(hash(s.gx * 0.013 + esp.length, s.gz * 0.017) * (max - min + 1));
        for (let k = 0; k < n; k++) {
          const a = hash(s.gx + k * 7.1 + esp.length * 3.7, s.gz + k * 3.3) * 6.28, d = s.r * 0.8 + hash(s.gx + k + esp.length, s.gz * 2 + k) * s.r * 0.6; /* le troupeau pâture autour du site, hors des bâtiments et des enclos ; chaque espèce a ses places */
          const bx = sx + Math.cos(a) * d, bz = sz + Math.sin(a) * d;
          if (!dry(bx, bz, 3)) continue;
          fresh.push({ id: `d${s.id}_${esp}_${k}`, type: esp, x: bx, z: bz, wild: true, spot: s.id });
        }
      }
    }
    c.cultureAt=(p,l)=>{
      const x=p.gx-ax,z=p.gz-az;
      if(!offRoad(x,z,2)||!clear(x,z,1.6)||!dry(x,z,2))return null;
      if(c.blocks.some(q=>(x-q.x)**2+(z-q.z)**2<(q.r+.6)**2))return null;
      const ld=landOf(x,z);
      if(!ld||ld.id!==l.id||ld.crop!==l.crop||ld.d<3.5)return null;
      const y=solVisuel(x,z);
      return Number.isFinite(y)?{...p,y}:null;
    };
    c.couvertureAt=p=>{
      const x=p.gx-ax,z=p.gz-az;
      const b=biomeAt(p.gx,p.gz),ld=landOf(x,z,b);
      const points=pointsCulture(p,ld);
      if(points.length){
        const result=[];
        for(const pt of points){const dest=chunkAt(pt.gx-ax,pt.gz-az);if(!dest)return undefined;const plant=dest.cultureAt(pt,ld);if(plant)result.push(plant);}
        return result;
      }
      if(p.u>.88)return null;
      if(!offRoad(x,z,1.3)||!clear(x,z,1.1)||!dry(x,z,1))return null;
      if(c.blocks.some(q=>(x-q.x)**2+(z-q.z)**2<(q.r+.35)**2))return null;
      const y=solVisuel(x,z);if(!Number.isFinite(y))return null;
      const a=c.objs[0].geometry.attributes.position.array,U=(x-lx0)*RES/CHUNK,V=(z-lz0)*RES/CHUNK;
      const local=(u,v)=>hauteurTriangleSol(a,RES+1,u,v);
      const dx=(local(U+.25,V)-local(U-.25,V))/(.5*CHUNK/RES),dz=(local(U,V+.25)-local(U,V-.25))/(.5*CHUNK/RES);
      const pente=Math.atan(Math.hypot(dx,dz))*57.2958;
      let arbre=false;
      for(const t of c.trees)if(!t.soft&&!t.dead&&!/^(r_|rn_|h_)/.test(t.sp)){
        const d=(x-t.x)**2+(z-t.z)**2;if(d<.36)return null;if(d<9)arbre=true;
      }
      const r=riverNear(p.gx,p.gz),berge=!!r&&r.d-r.w<18;
      const type=typeSol(p,{b,alt:y,pente,terre:ld?.kind,berge,arbre});
      return type?{type,y,dx,dz}:null;
    };
    for (const o of c.objs) {group.add(o);architectureLOD.ajouter(o);}
    return c;
  }
  const BDOOR = new THREE.MeshLambertMaterial({ color: 0x241a12 });
  const STRAW = new THREE.MeshLambertMaterial({ color: 0xcfae55 }), HIDE = new THREE.MeshLambertMaterial({ color: 0x6d5a44 }), CANVAS = new THREE.MeshLambertMaterial({ color: 0xd8d2c0 }), DITCH = new THREE.MeshLambertMaterial({ color: 0x27332c }), TRACK = new THREE.MeshLambertMaterial({ color: 0x74664f }), BARN = new THREE.MeshLambertMaterial({ color: 0x6e5338 }), THATCH = new THREE.MeshLambertMaterial({ color: 0x8f7c48 }), FURROW = new THREE.LineBasicMaterial({ color: 0x3a2a1c, transparent: true, opacity: 0.55 }); let season = veg?.season || 'ete';couverture.setSeason(season);
  let plantAt = null, vueAt = null, vue=null, mouvement=null, brume=null;
  let mesuresParcelles={chargees:0,restantes:0,ms:0,constructionMs:0,brume:null};
  function* arbres() { for (const c of chunks.values()) yield* c.trees; }
  function plant() { if (plantAt) { vegetation.rebuild(arbres(),...plantAt); if(vueAt)vegetation.position(...vueAt); } }
  function retirerParcelle(c) {
    for (const o of c.objs) { architectureLOD.retirer(o); group.remove(o); o.geometry.dispose(); }
    for (const s of c.ruraux || []) group.remove(s.actor.obj);
    for (const o of c.campProps || []) group.remove(o); /* décor de camp : modèles partagés, rien à libérer */
  }

  function solVisuel(x,z){
      const c=chunkAt(x,z);if(!c||!c.dry?.(x,z,0))return NaN;
      const u=x+ax-c.cx*CHUNK,v=z+az-c.cz*CHUNK;
      const dx=u<10?-1:u>CHUNK-10?1:0,dz=v<10?-1:v>CHUNK-10?1:0;
      for(const i of dx?[0,dx]:[0])for(const j of dz?[0,dz]:[0])
        if(chunks.get(key(c.cx+i,c.cz+j))?.poolsOmbres?.some(p=>(x-p.x)**2+(z-p.z)**2<p.r*p.r))return NaN;
      const a=c.objs[0]?.geometry?.attributes?.position?.array;if(!a)return NaN;
      return hauteurTriangleSol(a,RES+1,(x+ax-c.cx*CHUNK)*RES/CHUNK,(z+az-c.cz*CHUNK)*RES/CHUNK);
  }

  return {
    chunkAt,
    // Postes de travail proches, lus dans les mêmes terroirs que le décor.
    champsTravail(){
      const result=[],vus=new Set(),base=flatOf(anchor),cr=crownOf(anchor);
      if(!cr)return result;
      for(let d=base+24;d<=base+cr*1.1&&result.length<16;d+=Math.max(28,cr/12))
        for(let i=0;i<16&&result.length<16;i++){
          const a=i*Math.PI/8+d*.003,x=d*Math.cos(a),z=d*Math.sin(a),l=landUse(ax+x,az+z);
          if(!l||l.place?.id!==anchor.id||!l.id||l.d<7||['friche','jachere'].includes(l.kind)||vus.has(l.id))continue;
          if(roads.some(r=>segDist(x,z,r)<r.w/2+6))continue;
          vus.add(l.id);result.push({x,z,hw:3,hd:3});
        }
      return result;
    },
    revisionOmbres:()=>revisionOmbres,
    arbresOmbres(x,z,rayon){
      const items=[];
      for(const c of chunks.values()){
        if(Math.max(Math.abs((c.cx+.5)*CHUNK-ax-x),Math.abs((c.cz+.5)*CHUNK-az-z))>rayon+CHUNK/2)continue;
        for(const t of c.trees)if(!t.soft&&!t.dead&&t.sp&&!/^(r_|rn_|h_)/.test(t.sp)&&Math.hypot(t.x-x,t.z-z)<rayon)
          items.push({x:t.x,z:t.z,y:t.y,r:2.2*(.8+(t.s||1)*.25)});
      }
      return items;
    },
    solOmbre:solVisuel,
    setLight(f){vegetation.setLight(f);},
    visibiliteVegetation(camera,portee){vegetation.visibilite(camera,portee);},
    // Changement de saison : chaque espèce prend le feuillage du moment (les positions ne bougent pas)
    setDetail(q) {
      const nouveau = vegetation.setDetail(q);
      couverture.setDetail(nouveau);architectureLOD.setDetail(nouveau);
      return nouveau;
    },
    detail: () => ({ ...vegetation.detail(), vegetation: vegetation.stats(), couverture:couverture.stats(), architecture:architectureLOD.stats(), parcelles: chunks.size, streaming:{...mesuresParcelles} }),
    setView(v) { vue=v; },
    fogLimit(px,pz,v,maximum,dt) {
      const cible=profondeurDisponible(px+ax,pz+az,maximum,empreinteVue(v),CHUNK,charge);
      brume=adoucirBrume(brume,cible,dt);mesuresParcelles.brume=Math.round(brume);
      return Math.max(.2,brume);
    },
    setSeason(s) {
      if (s === season) return;
      season = s;
      for (const c of chunks.values()) {
        c.paint?.(); if (c.hay) c.hay.visible = s === 'ete' || s === 'automne';
        if (c.fur) c.fur.visible = s !== 'ete';
      }
      vegetation.setSeason(s); couverture.setSeason(s); if (plantAt) plant();
    },
    dispose() {
      for (const c of chunks.values()) retirerParcelle(c);
      chunks.clear(); fresh.length = freshSites.length = 0; vegetation.dispose();couverture.dispose();architectureLOD.dispose();
      for (const m of [BDOOR, STRAW, HIDE, CANVAS, DITCH, TRACK, BARN, THATCH, FURROW]) m.dispose();
      if (veg?.disposeMaterials) for (const m of new Set(Object.values(mats))) m?.dispose?.();
    },
    // Sur un pont, on marche sur le tablier ; ailleurs, sur le sol
    heightAt(lx, lz) {
      const c = chunkAt(lx, lz), h = c ? c.H(lx, lz) : benchAt(lx, lz, raw(lx, lz)) - cutAt(lx, lz);
      if (c && c.roads.some((s) => s.surf === 'pilotis' && segDist(lx, lz, s) < s.w / 2 + 0.2)) return Math.max(h, deckAt(lx + ax, lz + az)) + PILOTIS; // on marche sur les planches
      if (c && h < DECK_Y && c.roads.some((s) => segDist(lx, lz, s) < Math.max(s.w / 2, BRIDGE_HW) + 0.5)) return Math.max(h, deckAt(lx + ax, lz + az));
      return h;
    },
    // Les rivières barrent le passage hors des ponts ; les ruisseaux se passent à gué
    solidAt(lx, lz, los) {
      const c = chunkAt(lx, lz); if (!c) return false;
      const cx=Math.floor((lx+ax)/CHUNK),cz=Math.floor((lz+az)/CHUNK);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const cell=chunks.get(key(cx+i,cz+j)),b=cell?.ruralBlocks;if(cell?.nainBlocks?.some(q=>(!los||q.los)&&(lx-q.x)**2+(lz-q.z)**2<q.r*q.r))return true;if(b?.some(q=>(!los||q.los)&&(lx-q.x)**2+(lz-q.z)**2<q.r*q.r))return true}
      if(los)return c.blocks.some(q=>q.remarkable&&q.los&&(lx-q.x)**2+(lz-q.z)**2<q.r*q.r);
      for (const q of c.blocks) if ((lx - q.x) ** 2 + (lz - q.z) ** 2 < q.r * q.r) return true; // granges des champs
      for (const t of c.trees) if (!t.soft && (lx - t.x) ** 2 + (lz - t.z) ** 2 < 0.2) return true; // les buissons du sous-bois ne barrent pas le passage
      const r = riverNear(lx + ax, lz + az);
      return !!r && r.w > FORD && r.d < r.w + 1.5 && !c.roads.some((s) => segDist(lx, lz, s) < Math.max(s.w / 2, BRIDGE_HW) + 0.2); // dès que l'eau monte aux genoux
    },
    roadsNear(lx, lz) { return chunkAt(lx, lz)?.roads || []; },
    // À l'arrivée, charger le carré historique en entier ; ensuite, budget
    // de deux constructions au plus, sauf les parcelles de sécurité (20 m).
    update(px, pz, all) {
      const delta=vueAt?{x:px-vueAt[0],z:pz-vueAt[1]}:null;
      if(delta&&Math.hypot(delta.x,delta.z)>.001&&Math.hypot(delta.x,delta.z)<CHUNK) mouvement=delta;
      if(all)mouvement=null;
      vueAt=[px,pz]; vegetation.position(px,pz);
      const cx0=Math.floor((px+ax)/CHUNK),cz0=Math.floor((pz+az)/CHUNK);
      const plan=planParcelles({x:px+ax,z:pz+az,taille:CHUNK,rayon:RADIUS,charge,mouvement,vue,all});
      const debut=performance.now();
      let made=0,changed=false;
      for(const p of plan){
        if(!all&&!p.urgence&&(made>=2||(made>0&&performance.now()-debut>=8)))break;
        chunks.set(key(p.cx,p.cz),build(p.cx,p.cz));made++;changed=true;
      }
      mesuresParcelles={...mesuresParcelles,chargees:made,restantes:plan.length-made,constructionMs:Math.round((performance.now()-debut)*10)/10};
      for (const [k, c] of chunks) if (Math.abs(c.cx - cx0) > RADIUS + 1 || Math.abs(c.cz - cz0) > RADIUS + 1) {
        retirerParcelle(c);
        chunks.delete(k); changed = true;
      }
      if(changed)revisionOmbres++;
      if (changed || !plantAt) { plantAt = [px, pz]; plant(); } // géométrie fixe : reconstruction seulement lors des changements de parcelles
      couverture.update(px,pz,revisionOmbres,all);architectureLOD.update(px,pz);
      mesuresParcelles.ms=Math.round((performance.now()-debut)*10)/10;
    },
    grangesActives() { return [...chunks.values()].flatMap((c) => c.granges || []); },
    rurauxActifs(){return [...chunks.values()].flatMap(c=>c.ruraux||[]);},
    remarquablesActifs(){return [...chunks.values()].flatMap(c=>c.remarquables||[]);},
    takeSpawns() { return fresh.splice(0); },
    takeSites() { return freshSites.splice(0); }, // campements et bivouacs des parcelles nouvellement construites
  };
}

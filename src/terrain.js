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
import { placesNear, layoutOf } from './province.js';
import { riverNear, riverSegsIn, FORD } from './rivers.js';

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
  const hills = clamp01(sstep(0.52, 0.72, noise2(kx * 0.035 + 20.2, kz * 0.035 + 31.4)) + haunted) * (1 - marsh);
  return { marsh, forest, hills };
}
export function biomeName(gx, gz) { const b = biomeAt(gx, gz); return b.marsh > 0.5 ? 'marsh' : b.forest > 0.5 ? 'forest' : b.hills > 0.5 ? 'hills' : 'plain'; }

// Aplanissement autour des localités : 1 dans l'emprise du bourg, 0 au-delà
function flatWeight(gx, gz, places) {
  let w = 0;
  for (const p of places) { const F = layoutOf(p).flat, d = Math.hypot(gx - p.gx, gz - p.gz); if (d < F + 70) w = Math.max(w, 1 - sstep(F, F + 70, d)); }
  return w;
}
function height(gx, gz, places) {
  const w = flatWeight(gx, gz, places);
  let h = 0;
  if (w < 1) {
    const b = biomeAt(gx, gz), relief = (0.3 + 1.1 * b.hills) * (1 - 0.85 * b.marsh);
    h = ((noise2(gx * 0.004 + 1.7, gz * 0.004 + 4.2) * 2 - 1) * 13 + (noise2(gx * 0.017 + 5, gz * 0.017 + 9) * 2 - 1) * 4 + (noise2(gx * 0.08, gz * 0.08) - 0.5) * 1.4) * relief * (1 - w);
  }
  const r = riverNear(gx, gz);
  if (r) { // plaine alluviale plate, puis berges et lit
    h = lerp(h, 0.6, 1 - sstep(r.w + 10, r.w + 90, r.d));
    h = lerp(h, -(1.1 + r.w * 0.1), 1 - sstep(r.w * 0.7, r.w + 5, r.d));
  }
  return h;
}
export const WATER_Y = -0.45, DECK_Y = 1.05;
// Hauteur du tablier d'un pont en ce point (0 hors de l'eau) : la chaussée monte doucement sur les berges
function deckAt(gx, gz) { const r = riverNear(gx, gz); return r ? DECK_Y * (1 - sstep(r.w + 2, r.w + 9, r.d)) : 0; }

const WILD = { marsh: ['squelette', 'squelette', 'squelette_archer'], hills: ['pillard', 'brigand'], forest: ['brigand', 'brigand_tireur', 'brigand'], plain: ['brigand', 'brigand'] };

// anchor : { gx, gz } en mètres · roads : tronçons locaux { ax, az, bx, bz, w } · mats : matériaux partagés
// shape(h, lx, lz) : retouche locale du relief par la zone (une colline dessinée à la main, par exemple)
const BRIDGE_HW = 2.3; // demi-largeur minimale d'un tablier de pont
export function createStreamer(anchor, group, mats, roads, shape = (h) => h) {
  const ax = anchor.gx, az = anchor.gz, chunks = new Map(), fresh = [];
  const CAP = 5000;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 3, 6), mats.bark, CAP);
  const leaves = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 6.4, 7), mats.leaf, CAP);
  trunks.frustumCulled = leaves.frustumCulled = false; trunks.count = leaves.count = 0;
  group.add(trunks, leaves);
  const key = (cx, cz) => cx + ',' + cz;
  const chunkAt = (lx, lz) => chunks.get(key(Math.floor((lx + ax) / CHUNK), Math.floor((lz + az) / CHUNK)));

  function build(cx, cz) {
    const gx0 = cx * CHUNK, gz0 = cz * CHUNK, lx0 = gx0 - ax, lz0 = gz0 - az;
    const places = placesNear(gx0 + CHUNK / 2, gz0 + CHUNK / 2, 900);
    const H = (lx, lz) => shape(height(lx + ax, lz + az, places), lx, lz);
    const c = { cx, cz, places, trees: [], objs: [], H };
    // sol
    const n = RES + 1, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const lx = lx0 + i * CHUNK / RES, lz = lz0 + j * CHUNK / RES, gx = lx + ax, gz = lz + az, k = j * n + i, b = biomeAt(gx, gz);
      pos[k * 3] = lx; pos[k * 3 + 1] = H(lx, lz); pos[k * 3 + 2] = lz;
      uv[k * 2] = gx / 3.4; uv[k * 2 + 1] = gz / 3.4;
      const v = 0.72 + 0.4 * noise2(gx * 0.06 + 40, gz * 0.06 + 17);
      col[k * 3] = v * lerp(lerp(0.98, 1.1, b.hills), 0.72, b.marsh) * (1 - 0.2 * b.forest);
      col[k * 3 + 1] = v * lerp(1, 0.78, b.marsh) * (1 - 0.12 * b.forest);
      col[k * 3 + 2] = v * lerp(lerp(0.85, 0.7, b.hills), 0.5, b.marsh);
      if (i < RES && j < RES) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    c.objs.push(new THREE.Mesh(geo, mats.ground));
    // routes qui traversent la parcelle
    const near = roads.filter((s) => Math.min(s.ax, s.bx) < lx0 + CHUNK + 6 && Math.max(s.ax, s.bx) > lx0 - 6 && Math.min(s.az, s.bz) < lz0 + CHUNK + 6 && Math.max(s.az, s.bz) > lz0 - 6);
    c.roads = near;
    const rv = [], ruv = [], parapets = [];
    for (const s of near) {
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az), dx = (s.bx - s.ax) / len, dz = (s.bz - s.az) / len, hw = s.w / 2;
      // Bouts arrondis : un disque à chaque extrémité du tronçon comble les coins dans les virages, raccorde en douceur
      // deux voies de largeurs différentes et termine proprement une rue qui s'arrête.
      for (const [ex, ez] of [[s.ax, s.az], [s.bx, s.bz]]) {
        if (!(ex > lx0 - 3 && ex < lx0 + CHUNK + 3 && ez > lz0 - 3 && ez < lz0 + CHUNK + 3)) continue;
        const cy = Math.max(H(ex, ez) + 0.13, deckAt(ex + ax, ez + az)), N = 10;
        for (let k = 0; k < N; k++) { const a0 = k / N * 6.2832, a1 = (k + 1) / N * 6.2832, x0 = ex + Math.cos(a0) * hw, z0 = ez + Math.sin(a0) * hw, x1 = ex + Math.cos(a1) * hw, z1 = ez + Math.sin(a1) * hw;
          rv.push(ex, cy, ez, x1, Math.max(H(x1, z1) + 0.13, cy - 0.4), z1, x0, Math.max(H(x0, z0) + 0.13, cy - 0.4), z0); ruv.push(0.5, 0.5, 0.5 + Math.cos(a1) * 0.5, 0.5 + Math.sin(a1) * 0.5, 0.5 + Math.cos(a0) * 0.5, 0.5 + Math.sin(a0) * 0.5); }
      }
      let prev = null;
      for (let d = 0; d <= len + 2.9; d += 3) {
        const t = Math.min(d, len), x = s.ax + dx * t, z = s.az + dz * t;
        const inside = x > lx0 - 3 && x < lx0 + CHUNK + 3 && z > lz0 - 3 && z < lz0 + CHUNK + 3;
        const r = inside ? riverNear(x + ax, z + az) : null, hb = r && r.d < r.w + 3 && !s.street ? Math.max(hw, BRIDGE_HW) : hw; // un pont n'est jamais plus étroit qu'une charrette
        const cur = inside ? [[x - dz * hb, 0, z + dx * hb], [x + dz * hb, 0, z - dx * hb], t] : null;
        if (cur) {
          for (const p of cur.slice(0, 2)) p[1] = Math.max(H(p[0], p[2]) + 0.14, deckAt(p[0] + ax, p[2] + az));
          if (r && r.d < r.w + 3 && !s.street) for (const p of cur.slice(0, 2)) { // parapets de pierre au-dessus de l'eau
            const g = new THREE.BoxGeometry(0.4, 0.85, 3.05); g.rotateY(Math.atan2(dx, dz)); g.translate(p[0], p[1] + 0.42, p[2]); parapets.push(g);
          }
          if (r && r.d < 1.6 && !s.street) { const g = new THREE.BoxGeometry(hb * 2 + 0.6, 2.4, 1.4); g.rotateY(Math.atan2(dx, dz)); g.translate(x, DECK_Y - 1.3, z); parapets.push(g); } // pile centrale
        }
        if (cur && prev) { rv.push(...prev[0], ...cur[0], ...prev[1], ...prev[1], ...cur[0], ...cur[1]); ruv.push(0, prev[2] / 4, 0, cur[2] / 4, 1, prev[2] / 4, 1, prev[2] / 4, 0, cur[2] / 4, 1, cur[2] / 4); }
        prev = cur;
      }
    }
    if (rv.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2)); g.computeVertexNormals();
      c.objs.push(new THREE.Mesh(g, mats.road));
    }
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
    const dry = (x, z, m) => { const r = riverNear(x + ax, z + az); return !r || r.d > r.w + m; };
    const offRoad = (x, z, m) => !near.some((s) => segDist(x, z, s) < s.w / 2 + m);
    const clear = (x, z, m) => !places.some((p) => Math.hypot(x + ax - p.gx, z + az - p.gz) < layoutOf(p).flat + m);
    // arbres
    for (let j = 0; j < CHUNK / 8; j++) for (let i = 0; i < CHUNK / 8; i++) {
      const gi = cx * 12 + i, gj = cz * 12 + j, x = lx0 + (i + hash(gi, gj * 1.7)) * 8, z = lz0 + (j + hash(gi * 2.3, gj)) * 8, b = biomeAt(x + ax, z + az);
      const dens = lerp(lerp(0.05, 0.5, b.forest), 0.035, b.marsh) + 0.06 * b.hills;
      if (hash(gi * 0.7 + 3, gj * 1.3 + 9) > dens || !offRoad(x, z, 3.5) || !clear(x, z, 4) || !dry(x, z, 6)) continue;
      c.trees.push({ x, z, y: H(x, z), s: 1 + hash(gi, gj + 5.5) * 1.1, k: hash(gi + 9, gj), dead: b.marsh > 0.5 });
    }
    // mares des marais
    const pools = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const gi = cx * 4 + i, gj = cz * 4 + j, x = lx0 + (i + 0.5) * 24 + (hash(gi, gj + 2) - 0.5) * 12, z = lz0 + (j + 0.5) * 24 + (hash(gi + 4, gj) - 0.5) * 12;
      if (hash(gi * 1.9, gj * 0.9 + 1) > biomeAt(x + ax, z + az).marsh * 0.5 || !offRoad(x, z, 9) || !clear(x, z, 10) || !dry(x, z, 30)) continue;
      const g = new THREE.CircleGeometry(4 + hash(gi, gj) * 6, 12); g.rotateX(-Math.PI / 2); g.translate(x, H(x, z) + 0.1, z); pools.push(g);
    }
    if (pools.length) c.objs.push(new THREE.Mesh(mergeGeometries(pools), mats.water));
    // rencontres : loin de tout bourg, de temps en temps
    const mx = lx0 + CHUNK / 2, mz = lz0 + CHUNK / 2;
    if (clear(mx, mz, 140) && dry(mx, mz, 30) && hash(cx * 1.3 + 7, cz * 2.1 + 3) < 0.13) {
      const list = WILD[biomeName(mx + ax, mz + az)], nb = 1 + Math.floor(hash(cx, cz + 8) * list.length);
      for (let k = 0; k < nb; k++) fresh.push({ id: `w${cx}_${cz}_${k}`, type: list[k % list.length], x: mx + (hash(cx + k, cz) - 0.5) * 16, z: mz + (hash(cx, cz + k) - 0.5) * 16, wild: true });
    }
    for (const o of c.objs) group.add(o);
    return c;
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  function plant() {
    let n = 0;
    for (const c of chunks.values()) for (const t of c.trees) {
      if (n >= CAP) break;
      q.setFromAxisAngle(up, t.k * 6); sc.set(t.s, t.s * (t.dead ? 0.8 : 1), t.s);
      trunks.setMatrixAt(n, m4.compose(v3.set(t.x, t.y + 1.4 * t.s, t.z), q, sc));
      if (t.dead) sc.set(0.001, 0.001, 0.001); // arbre mort : un tronc nu
      leaves.setMatrixAt(n, m4.compose(v3.set(t.x, t.y + 5.2 * t.s, t.z), q, sc));
      const k = 0.75 + t.k * 0.5; leaves.setColorAt(n, col.setRGB(0.13 * k, 0.3 * k, 0.12 * k));
      n++;
    }
    trunks.count = leaves.count = n;
    trunks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  }

  return {
    chunkAt,
    // Sur un pont, on marche sur le tablier ; ailleurs, sur le sol
    heightAt(lx, lz) {
      const c = chunkAt(lx, lz), h = c ? c.H(lx, lz) : shape(height(lx + ax, lz + az, placesNear(lx + ax, lz + az, 900)), lx, lz);
      if (c && h < DECK_Y && c.roads.some((s) => segDist(lx, lz, s) < Math.max(s.w / 2, BRIDGE_HW) + 0.5)) return Math.max(h, deckAt(lx + ax, lz + az));
      return h;
    },
    // Les rivières barrent le passage hors des ponts ; les ruisseaux se passent à gué
    solidAt(lx, lz, los) {
      if (los) return false;
      const c = chunkAt(lx, lz); if (!c) return false;
      for (const t of c.trees) if ((lx - t.x) ** 2 + (lz - t.z) ** 2 < 0.2) return true;
      const r = riverNear(lx + ax, lz + az);
      return !!r && r.w > FORD && r.d < r.w + 1.5 && !c.roads.some((s) => segDist(lx, lz, s) < Math.max(s.w / 2, BRIDGE_HW) + 0.2); // dès que l'eau monte aux genoux
    },
    roadsNear(lx, lz) { return chunkAt(lx, lz)?.roads || []; },
    // Charge les parcelles autour de (px, pz). `all` : tout d'un coup (à l'arrivée), sinon deux par appel.
    update(px, pz, all) {
      const cx0 = Math.floor((px + ax) / CHUNK), cz0 = Math.floor((pz + az) / CHUNK);
      let made = 0, changed = false;
      for (let r = 0; r <= RADIUS && (all || made < 2); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || (!all && made >= 2)) continue;
        const k = key(cx0 + i, cz0 + j);
        if (!chunks.has(k)) { chunks.set(k, build(cx0 + i, cz0 + j)); made++; changed = true; }
      }
      for (const [k, c] of chunks) if (Math.abs(c.cx - cx0) > RADIUS + 1 || Math.abs(c.cz - cz0) > RADIUS + 1) {
        for (const o of c.objs) { group.remove(o); o.geometry.dispose(); }
        chunks.delete(k); changed = true;
      }
      if (changed) plant();
    },
    takeSpawns() { return fresh.splice(0); },
  };
}

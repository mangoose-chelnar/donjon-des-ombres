// Cours d'eau : tracés réels de la province, lissés, en mètres. Sert au terrain (lit, berges, eau),
// aux ponts, au plan des bourgs (on ne bâtit pas dans l'eau) et à la carte.
import { SCALE, KM_PER_UNIT, LAT0 } from './scale.js';

const KX = Math.cos(LAT0) * KM_PER_UNIT * SCALE * 1000, KY = KM_PER_UNIT * SCALE * 1000;
export const toMeters = (lon, lat) => [lon * KX, -lat * KY]; // (est, sud)
export const toLonLat = (gx, gz) => [gx / KX, -gz / KY];

export const RIVERS = []; // { name, tier, pts: [[gx, gz]…] } pour la carte
const HALF = [16, 11, 6, 3]; // demi-largeur en mètres selon le rang (le Reik, hors rang : 20)
export const FORD = 3.5; // en dessous, le cours d'eau se passe à gué
const CELL = 300, REACH = 270, grid = new Map(), key = (cx, cz) => cx * 100003 + cz;

export function initRivers(rows) {
  RIVERS.length = 0; grid.clear();
  for (const [name, tier, flat] of rows) {
    let pts = []; for (let i = 0; i < flat.length; i += 2) pts.push(toMeters(flat[i], flat[i + 1]));
    for (let pass = 0; pass < 2; pass++) { // lissage (Chaikin) : des méandres plutôt que des angles
      const q = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
      q.push(pts[pts.length - 1]); pts = q;
    }
    RIVERS.push({ name, tier, pts });
    const w = tier < 0 ? 20 : HALF[Math.min(3, tier)];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(len / 60));
      for (let k = 0; k < n; k++) {
        const s = { ax: x0 + (x1 - x0) * k / n, az: z0 + (z1 - z0) * k / n, bx: x0 + (x1 - x0) * (k + 1) / n, bz: z0 + (z1 - z0) * (k + 1) / n, w, name };
        for (let cx = Math.floor((Math.min(s.ax, s.bx) - REACH) / CELL); cx <= Math.floor((Math.max(s.ax, s.bx) + REACH) / CELL); cx++)
          for (let cz = Math.floor((Math.min(s.az, s.bz) - REACH) / CELL); cz <= Math.floor((Math.max(s.az, s.bz) + REACH) / CELL); cz++) { const k2 = key(cx, cz); if (!grid.has(k2)) grid.set(k2, []); grid.get(k2).push(s); }
      }
    }
  }
}
// Cours d'eau le plus proche à moins de 270 m : { d (distance à l'axe), w (demi-largeur), px, pz, name }
export function riverNear(gx, gz) {
  const list = grid.get(key(Math.floor(gx / CELL), Math.floor(gz / CELL))); if (!list) return null;
  let best = null, bd = 1e9, px = 0, pz = 0, tx = 1, tz = 0;
  for (const s of list) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((gx - s.ax) * dx + (gz - s.az) * dz) / (dx * dx + dz * dz || 1)));
    const qx = s.ax + t * dx, qz = s.az + t * dz, d = Math.hypot(gx - qx, gz - qz) - (s.w - 3); // les grands cours d'eau l'emportent près des confluents
    if (d < bd) { bd = d; best = s; px = qx; pz = qz; const l = Math.hypot(dx, dz) || 1; tx = dx / l; tz = dz / l; }
  }
  return best ? { d: Math.hypot(gx - px, gz - pz), w: best.w, px, pz, tx, tz, name: best.name } : null; // (tx, tz) : sens du courant
}
// Tronçons dont le milieu tombe dans le carré donné (pour dessiner l'eau une seule fois)
export function riverSegsIn(x0, z0, size) {
  const out = new Set();
  for (let cx = Math.floor(x0 / CELL); cx <= Math.floor((x0 + size) / CELL); cx++) for (let cz = Math.floor(z0 / CELL); cz <= Math.floor((z0 + size) / CELL); cz++)
    for (const s of grid.get(key(cx, cz)) || []) { const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2; if (mx >= x0 && mx < x0 + size && mz >= z0 && mz < z0 + size) out.add(s); }
  return [...out];
}

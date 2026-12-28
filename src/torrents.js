// Torrents et lacs de montagne : les tracés viennent de content/stirland-torrents.js (calculés par
// tools/tracer-torrents.mjs). Ici, on les range par cases pour les retrouver vite autour d'une parcelle de terrain.
import DATA from '../content/stirland-torrents.js';
const CELL = 256, grid = new Map(), lakeGrid = new Map(), key = (i, j) => i + ',' + j;
let ready = false;
function init() {
  ready = true;
  for (const t of DATA.torrents || []) for (let i = 0; i + 3 < t.length; i += 2) {
    const s = { ax: t[i], az: t[i + 1], bx: t[i + 2], bz: t[i + 3], w: Math.min(5.5, 1.8 + i * 0.035), first: i === 0 }; // le torrent s'élargit vers l'aval
    for (let j = Math.floor(Math.min(s.az, s.bz) / CELL); j <= Math.floor(Math.max(s.az, s.bz) / CELL); j++) for (let q = Math.floor(Math.min(s.ax, s.bx) / CELL); q <= Math.floor(Math.max(s.ax, s.bx) / CELL); q++) { const k = key(q, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
  }
  for (const [x, z, r] of DATA.lakes || []) { const k = key(Math.floor(x / CELL), Math.floor(z / CELL)); if (!lakeGrid.has(k)) lakeGrid.set(k, []); lakeGrid.get(k).push({ x, z, r }); }
}
// Tronçons de torrent et lacs qui touchent le carré [gx0, gx0 + size] × [gz0, gz0 + size], marge comprise (mètres du monde)
export function torrentsIn(gx0, gz0, size, margin = 24) {
  if (!ready) init();
  const segs = new Set(), lakes = new Set(), x0 = gx0 - margin, z0 = gz0 - margin, x1 = gx0 + size + margin, z1 = gz0 + size + margin;
  for (let j = Math.floor((z0 - 80) / CELL); j <= Math.floor((z1 + 80) / CELL); j++) for (let i = Math.floor((x0 - 80) / CELL); i <= Math.floor((x1 + 80) / CELL); i++) {
    for (const s of grid.get(key(i, j)) || []) if (Math.min(s.ax, s.bx) < x1 && Math.max(s.ax, s.bx) > x0 && Math.min(s.az, s.bz) < z1 && Math.max(s.az, s.bz) > z0) segs.add(s);
    for (const l of lakeGrid.get(key(i, j)) || []) if (l.x + l.r + 8 > x0 && l.x - l.r - 8 < x1 && l.z + l.r + 8 > z0 && l.z - l.r - 8 < z1) lakes.add(l);
  }
  return { segs: [...segs], lakes: [...lakes] };
}
export const torrentCount = () => ({ torrents: (DATA.torrents || []).length, lacs: (DATA.lakes || []).length });

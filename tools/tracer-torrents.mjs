// Trace d'avance les torrents et les lacs de la montagne et écrit content/stirland-torrents.js.
// Une source tous les 2 km environ dans le massif, au-dessus de 800 m ; l'eau descend la plus grande pente par pas de
// 30 m. Elle s'arrête en sortant du massif, en rejoignant une rivière ou un torrent déjà tracé (confluent), ou au
// fond d'une cuvette : là se forme un lac. À relancer quand le relief change :  node tools/tracer-torrents.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { registerExtension } = await import(root + 'src/registry.js');
const rivers = await import(root + 'src/rivers.js'); rivers.initRivers((await import(root + 'content/stirland-rivieres.js')).default);
registerExtension((await import(root + 'content/base.js')).default);
const P = await import(root + 'src/province.js'); P.initProvince((await import(root + 'content/stirland-localites.js')).default);
const T = await import(root + 'src/terrain.js');
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const H = (x, z) => T.height(x, z, []), t0 = Date.now(), STEP = 30, seen = new Map(), key = (x, z) => Math.round(x / 24) + ',' + Math.round(z / 24);
const torrents = [], lakes = [];
for (let gx = 326e3; gx <= 432e3; gx += 2400) for (let gz = -3176e3; gz <= -3086e3; gz += 2400) {
  let x = gx + (hash(gx * 1e-3, gz * 1e-3) - 0.5) * 1500, z = gz + (hash(gz * 1e-3 + 5, gx * 1e-3) - 0.5) * 1500;
  if (T.biomeAt(x, z).mount < 0.25 || hash(gx * 3e-3 + 1, gz * 2e-3) > 0.6) continue; let h = H(x, z); if (h < 800) continue;
  const pts = [[x, z]], id = torrents.length; let end = 'bas';
  for (let i = 0; i < 420; i++) {
    const dx = H(x + 40, z) - H(x - 40, z), dz = H(x, z + 40) - H(x, z - 40), l = Math.hypot(dx, dz) || 1;
    let nx = x - dx / l * STEP, nz = z - dz / l * STEP, nh = H(nx, nz);
    if (nh > h - 0.03) { // un ressaut ou un creux du microrelief : l'eau trouve son chemin un peu plus loin, sinon c'est une cuvette
      let best = null; for (const R of [45, 90, 180, 320]) { for (let a = 0; a < 16; a++) { const qx = x + Math.cos(a * 0.3927) * R, qz = z + Math.sin(a * 0.3927) * R, qh = H(qx, qz); if (qh < h - 0.4 && (!best || qh < best[2])) best = [qx, qz, qh, R]; } if (best) break; }
      if (!best) { end = 'lac'; break; }
      const n = Math.ceil(best[3] / STEP); for (let q = 1; q < n; q++) pts.push([x + (best[0] - x) * q / n, z + (best[1] - z) * q / n]);
      nx = best[0]; nz = best[1]; nh = best[2]; }
    x = nx; z = nz; h = nh; pts.push([x, z]);
    const o = seen.get(key(x, z)); if (o !== undefined && o !== id) { end = 'confluent'; break; }
    if (T.biomeAt(x, z).mount < 0.03 || h < 20) break;
    const r = rivers.riverNear(x, z); if (r && r.d < r.w + 12) { end = 'rivière'; break; }
  }
  if (pts.length < 6) continue;
  for (const p of pts) if (!seen.has(key(p[0], p[1]))) seen.set(key(p[0], p[1]), id);
  torrents.push(pts.filter((p, i) => i % 2 === 0 || i === pts.length - 1).flat().map(Math.round)); // un point tous les 60 m
  if (end === 'lac' && h > 150 && hash(x * 0.01, z * 0.013) < 0.3) lakes.push( // une cuvette sur trois garde un lac ; ailleurs l'eau se perd dans un replat humide
   [Math.round(x), Math.round(z), Math.round(22 + hash(x, z) * 34)]);
}
writeFileSync(root + 'content/stirland-torrents.js', '// Torrents et lacs de montagne, en mètres : torrents = suites x, z de la source vers l\'aval (un point tous les 60 m) ;\n// lacs = [x, z, rayon]. Fichier produit par tools/tracer-torrents.mjs ; ne pas modifier à la main.\nexport default { torrents: ' + JSON.stringify(torrents) + ',\nlakes: ' + JSON.stringify(lakes) + ' };\n');
console.log(torrents.length + ' torrents, ' + Math.round(torrents.reduce((a, t) => a + t.length / 2 * STEP * 2, 0) / 1000) + ' km, ' + lakes.length + ' lacs, en ' + (Date.now() - t0) + ' ms');

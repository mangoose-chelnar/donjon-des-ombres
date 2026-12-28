// Météo et saisons. Le temps qu'il fait dépend du pays traversé (marais brumeux, collines venteuses et
// neigeuses, plaine dégagée, marches de l'est couvertes et orageuses), de la saison et de l'heure : il est
// tiré du jour et du lieu, donc le même pour deux bourgs voisins, et il change toutes les quatre heures.
// L'hiver couvre le pays de neige : sols, toits et arbres blanchissent.
import * as THREE from '../vendor/three.module.min.js';

export const SEASONS = ['automne', 'hiver', 'printemps', 'été'], SEASON_DAYS = 24; // la partie commence à l'automne
export const WEATHER = {
  clair: { label: 'temps clair', grey: 0, fog: 1, light: 1 },
  couvert: { label: 'ciel couvert', grey: 0.55, fog: 0.8, light: 0.8 },
  brume: { label: 'brume', grey: 0.6, fog: 0.26, near: 4, light: 0.75 },
  pluie: { label: 'pluie', grey: 0.75, fog: 0.55, light: 0.65, fall: 'pluie' },
  orage: { label: 'orage', grey: 0.9, fog: 0.42, light: 0.5, fall: 'pluie', flash: true },
  neige: { label: 'neige', grey: 0.6, fog: 0.38, light: 0.8, fall: 'neige' },
};
const h3 = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
export const seasonOf = (time) => SEASONS[Math.floor((time / 1440 + 10) / SEASON_DAYS) % 4];
// Temps qu'il fait : `time` en minutes de jeu, `biome` du lieu, gx/gz en mètres. `force` impose un temps (essais, extensions).
export function weatherAt(time, biome, gx = 0, gz = 0, force) {
  const season = force?.season || seasonOf(time), east = gx / 1000 > 395;
  const w = { clair: 4, couvert: 3, brume: 1, pluie: 2, orage: 0.4, neige: 0 };
  if (season === 'été') { w.clair *= 1.8; w.orage *= 2.5; w.brume *= 0.5; }
  if (season === 'automne') { w.brume *= 2.5; w.pluie *= 1.5; if (biome === 'hills') w.neige = 0.5; }
  if (season === 'hiver') { w.neige = 3; w.pluie *= 0.4; w.orage = 0; w.brume *= 1.5; }
  if (season === 'printemps') { w.pluie *= 1.4; if (biome === 'hills') w.neige = 0.4; }
  if (biome === 'marsh') w.brume *= 4;
  if (biome === 'forest') { w.brume *= 1.6; w.pluie *= 1.2; }
  if (biome === 'hills') { w.pluie *= 1.3; w.orage *= 1.5; w.neige *= 1.6; }
  if (biome === 'plain') w.clair *= 1.3;
  if (east) { w.couvert *= 2; w.orage *= 1.5; w.clair *= 0.5; }
  let r = h3(Math.floor(time / 240), Math.floor(gx / 15000), Math.floor(gz / 15000)) * Object.values(w).reduce((a, b) => a + b, 0), type = 'clair';
  for (const [k, v] of Object.entries(w)) { if ((r -= v) < 0) { type = k; break; } }
  if (force?.type && WEATHER[force.type]) type = force.type;
  // Manteau de neige : tout l'hiver, et tant qu'il neige ; les collines blanchissent plus tôt
  const snow = type === 'neige' ? 1 : season === 'hiver' ? 0.8 : 0;
  return { type, season, snow, ...WEATHER[type] };
}

const SNOW_ON = { grass: 1, path: 0.6, roof: 0.85, cobble: 0.5, rock: 0.5 }; // part de neige selon la matière
export function createWeather(scene) {
  const N = 1400, pos = new Float32Array(N * 3), vel = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 26; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; vel[i] = 0.7 + Math.random() * 0.6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  const cur = { grey: 0, fog: 1, near: 45, light: 1, snow: 0 }; let flash = 0, scan = 0, lastSnow = -1, lastLight = -1;
  const grey = new THREE.Color();
  return {
    cur,
    // w : résultat de weatherAt (ou null à l'intérieur) ; renvoie le facteur de lumière
    update(dt, w, cam, group, daylight, time) {
      const k = Math.min(1, dt * 0.6), t = w || { grey: 0, fog: 1, light: 1, snow: 0 };
      cur.grey += (t.grey - cur.grey) * k; cur.fog += (t.fog - cur.fog) * k; cur.light += (t.light - cur.light) * k; cur.snow += (t.snow - cur.snow) * Math.min(1, dt * 0.25);
      const fall = w?.fall; pts.visible = !!fall;
      if (fall) {
        const rain = fall === 'pluie', sp = rain ? 26 : 1.7;
        mat.size = rain ? 0.09 : 0.2; mat.color.set(rain ? 0x9fb4c8 : 0xffffff); mat.opacity = rain ? 0.6 : 0.9;
        for (let i = 0; i < N; i++) {
          pos[i * 3 + 1] -= sp * vel[i] * dt;
          if (!rain) { pos[i * 3] += Math.sin(time * 0.8 + i) * 0.5 * dt; pos[i * 3 + 2] += Math.cos(time * 0.6 + i * 1.7) * 0.5 * dt; }
          if (pos[i * 3 + 1] < -2) { pos[i * 3 + 1] = 24; pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; }
        }
        geo.attributes.position.needsUpdate = true; pts.position.set(cam.position.x, cam.position.y - 6, cam.position.z);
      }
      flash = Math.max(0, flash - dt * 3); if (w?.flash && Math.random() < dt / 9) flash = 1; // éclair
      // Manteau de neige : on éclaircit les matières qui la retiennent (sol, toits, feuillages), au fil de la lumière du jour
      scan -= dt;
      if (group && (scan <= 0 || Math.abs(cur.snow - lastSnow) > 0.01 || Math.abs(daylight - lastLight) > 0.02)) {
        const full = scan <= 0; if (full) scan = 2.5; lastSnow = cur.snow; lastLight = daylight;
        const seen = new Set();
        group.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) {
          if (seen.has(m) || !m.emissive) continue; seen.add(m);
          if (m.userData.snowW === undefined) { const c = m.color || { r: 1, g: 1, b: 1 }; m.userData.snowW = SNOW_ON[m.map?.name] ?? (!m.map && c.g > c.r * 1.12 && c.g > c.b * 1.12 ? 0.6 : 0); }
          if (m.userData.snowW) m.emissive.setScalar(m.userData.snowW * cur.snow * 0.62 * (0.25 + 0.75 * daylight));
        } });
      }
      return cur.light + flash * 1.5;
    },
    tint(color) { grey.setScalar(0.42 + 0.3 * (color.r + color.g + color.b) / 3); color.lerp(grey, cur.grey); if (flash > 0.5) color.lerp(new THREE.Color(0xdfe6ff), 0.6); return color; },
    clear(group) { group?.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.emissive && m.userData.snowW) m.emissive.setScalar(0); }); pts.visible = false; },
  };
}

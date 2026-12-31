// Météo et saisons. Le temps qu'il fait dépend du pays traversé (marais brumeux, collines venteuses et
// neigeuses, plaine dégagée, marches de l'est couvertes et orageuses), de la saison et de l'heure : il est
// tiré du jour et du lieu, donc le même pour deux bourgs voisins, et il change toutes les quatre heures.
// L'hiver couvre le pays de neige : sols, toits et arbres blanchissent.
import * as THREE from '../vendor/three.module.min.js';

import { seasonOf, landscape, SEASONS } from './calendar.js';
export { seasonOf, SEASONS };
export const WEATHER = {
  clair: { label: 'temps clair', grey: 0, fog: 1, light: 1 },
  couvert: { label: 'ciel couvert', grey: 0.55, fog: 0.8, light: 0.8 },
  brume: { label: 'brume', grey: 0.6, fog: 0.26, near: 4, light: 0.75 },
  pluie: { label: 'pluie', grey: 0.75, fog: 0.55, light: 0.65, fall: 'pluie' },
  orage: { label: 'orage', grey: 0.9, fog: 0.42, light: 0.5, fall: 'pluie', flash: true },
  neige: { label: 'neige', grey: 0.6, fog: 0.38, light: 0.8, fall: 'neige' },
};
const h3 = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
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
  const land = landscape(time, biome), snow = Math.max(type === 'neige' ? 1 : 0, force?.season === 'hiver' ? 0.85 : force?.season ? 0 : land.snow);
  return { type, season, snow, land, ...WEATHER[type] };
}

const AUTUMN = new THREE.Color(0xb8742a), BARE = new THREE.Color(0x5a4a3a);
const SNOW_ON = { grass: 1, path: 0.6, roof: 0.85, cobble: 0.5, rock: 0.5 }; // part de neige selon la matière
export function createWeather(scene) {
  const N = 1400, pos = new Float32Array(N * 3), vel = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 26; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; vel[i] = 0.7 + Math.random() * 0.6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  // la pluie : des traits obliques plutôt que des points, pour qu'on la voie tomber
  const NR = 900, rp = new Float32Array(NR * 6), rs = new Float32Array(NR * 3); for (let i = 0; i < NR; i++) { rs[i * 3] = (Math.random() - 0.5) * 50; rs[i * 3 + 1] = Math.random() * 24; rs[i * 3 + 2] = (Math.random() - 0.5) * 50; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xb8c8dc, transparent: true, opacity: 0.55, fog: false, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const cur = { grey: 0, fog: 1, near: 45, light: 1, snow: 0 }; let flash = 0, scan = 0, lastSnow = -1, lastLight = -1;
  const grey = new THREE.Color();
  return {
    cur,
    // w : résultat de weatherAt (ou null à l'intérieur) ; renvoie le facteur de lumière
    update(dt, w, cam, group, daylight, time) {
      const k = Math.min(1, dt * 0.6), t = w || { grey: 0, fog: 1, light: 1, snow: 0 };
      cur.grey += (t.grey - cur.grey) * k; cur.fog += (t.fog - cur.fog) * k; cur.light += (t.light - cur.light) * k; cur.snow += (t.snow - cur.snow) * Math.min(1, dt * 0.25);
      const fall = w?.fall; pts.visible = fall === 'neige'; rain.visible = fall === 'pluie';
      if (rain.visible) {
        const storm = w.flash ? 1.5 : 1;
        for (let i = 0; i < NR; i++) { rs[i * 3 + 1] -= 24 * storm * dt; rs[i * 3] += 3 * storm * dt; if (rs[i * 3 + 1] < -2) { rs[i * 3 + 1] = 22; rs[i * 3] = (Math.random() - 0.5) * 50; rs[i * 3 + 2] = (Math.random() - 0.5) * 50; }
          rp[i * 6] = rs[i * 3]; rp[i * 6 + 1] = rs[i * 3 + 1]; rp[i * 6 + 2] = rs[i * 3 + 2]; rp[i * 6 + 3] = rs[i * 3] - 0.14 * storm; rp[i * 6 + 4] = rs[i * 3 + 1] + 1.1; rp[i * 6 + 5] = rs[i * 3 + 2]; }
        rg.attributes.position.needsUpdate = true; rain.position.set(cam.position.x, cam.position.y - 6, cam.position.z);
      }
      if (fall === 'neige') {
        const rain = false, sp = 1.7;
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
          const L = w?.land; if (L && m.color) { // saisons : l'herbe change de teinte, les feuillages roussissent puis tombent
            if (m.map?.name === 'grass') m.color.setRGB(L.grass[0], L.grass[1], L.grass[2]);
            else if (m.userData.snowW === 0.6 && !m.map) { if (!m.userData.base) m.userData.base = m.color.clone(); m.color.copy(m.userData.base).lerp(AUTUMN, L.leaf * 0.85).lerp(BARE, L.bare * 0.8); }
          }
        } });
      }
      return cur.light + flash * 1.5;
    },
    tint(color) { grey.setScalar(0.1 + 0.75 * (color.r + color.g + color.b) / 3); /* un ciel couvert reste sombre la nuit */ color.lerp(grey, cur.grey); if (flash > 0.5) color.lerp(new THREE.Color(0xdfe6ff), 0.6); return color; },
    clear(group) { group?.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.emissive && m.userData.snowW) m.emissive.setScalar(0); }); pts.visible = false; rain.visible = false; },
  };
}

// ---------------------------------------------------------------------------
// Les deux lunes. Mannslieb, blanche, suit un cycle régulier de 25 jours. Morrslieb, verdâtre, est erratique :
// sa taille et son éclat changent d'une nuit à l'autre sans règle. Leur lumière éclaire la nuit : une nuit de
// pleine Mannslieb est claire, une nuit sans lune est d'encre, et Morrslieb grosse verdit le pays.
// ---------------------------------------------------------------------------
export const MANN_CYCLE = 25;
export function moons(time, force) {
  const day = time / 1440, ph = ((day + 6) % MANN_CYCLE) / MANN_CYCLE;              // 0 = nouvelle, 0,5 = pleine
  const mann = { phase: ph, lit: (1 - Math.cos(ph * 2 * Math.PI)) / 2 };
  const n = Math.floor(day + 0.5), r1 = h3(n, 7.3, 1.1), r2 = h3(n, 2.9, 5.7);       // change à chaque nuit (bascule à midi)
  const morr = { lit: r1 < 0.25 ? 0 : (r1 - 0.25) / 0.75, size: 0.6 + r2 * 1.3, rise: 18 + r2 * 6 };
  morr.full = morr.lit > 0.75 && morr.size > 1.4;                                  // « pleine » : grosse et brillante, nuit de mauvais augure
  const names = ['nouvelle', 'en croissant', 'au premier quartier', 'gibbeuse', 'pleine', 'gibbeuse', 'au dernier quartier', 'en croissant'];
  mann.label = 'Mannslieb ' + names[Math.round(ph * 8) % 8];
  morr.label = morr.lit < 0.05 ? '' : morr.full ? 'Morrslieb pleine' : morr.size > 1.3 ? 'Morrslieb grosse' : 'Morrslieb pâle';
  if (force === 'pleines') { mann.lit = 1; mann.phase = 0.5; mann.label = 'Mannslieb pleine'; morr.lit = 1; morr.size = 1.8; morr.full = true; morr.label = 'Morrslieb pleine'; } // Hexenstag, Geheimnistag
  return { mann, morr, light: 0.07 + 0.5 * mann.lit + 0.2 * morr.lit * Math.min(1.4, morr.size), green: Math.min(1, 0.55 * morr.lit * morr.size / (0.3 + mann.lit)) };
}

export function createSky(scene) {
  const disc = (px) => { const c = document.createElement('canvas'); c.width = c.height = px; const t = new THREE.CanvasTexture(c); return { c, t, key: '' }; };
  const mk = (d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: d.t, transparent: true, fog: false, depthWrite: false })); m.renderOrder = -5; m.visible = false; scene.add(m); return m; };
  const dm = disc(96), dr = disc(96), mann = mk(dm), morr = mk(dr);
  const draw = (d, col, shade, lit, waxing) => { // disque éclairé d'un côté : le terminateur est une demi-ellipse
    const g = d.c.getContext('2d'), R = d.c.width / 2 - 3, cx = d.c.width / 2; g.clearRect(0, 0, d.c.width, d.c.width);
    g.fillStyle = shade; g.beginPath(); g.arc(cx, cx, R, 0, 6.2832); g.fill();
    g.fillStyle = col; g.beginPath(); const s = waxing ? 1 : -1, k = 1 - 2 * lit; // k : -1 pleine … 1 nouvelle
    g.arc(cx, cx, R, -Math.PI / 2, Math.PI / 2, s < 0); g.ellipse(cx, cx, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (s > 0)); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.13)'; for (const [x, y, r] of [[0.3, -0.25, 0.2], [-0.2, 0.3, 0.26], [0.05, 0.05, 0.12], [-0.4, -0.3, 0.1]]) { g.beginPath(); g.arc(cx + x * R, cx + y * R, r * R, 0, 6.2832); g.fill(); }
    d.t.needsUpdate = true;
  };
  // étoiles
  const N = 420, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * 6.2832, e = Math.asin(Math.random() * 0.95 + 0.04), r = 340; sp[i * 3] = Math.cos(a) * Math.cos(e) * r; sp[i * 3 + 1] = Math.sin(e) * r; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.frustumCulled = false; stars.renderOrder = -6; scene.add(stars);
  const place = (m, hour, rise, span, tilt, size, cam, vis, distance=1) => { // course d'est en ouest ; t : part de la traversée
    const t = (((hour - rise) % 24) + 24) % 24 / span; m.visible = vis > 0.02 && t >= 0 && t <= 1; if (!m.visible) return;
    const el = 0.1 + Math.sin(t * Math.PI) * tilt, az = Math.PI * t, r = 320*distance; // lever à l'est (+x), culmination au sud (+z), coucher à l'ouest
    m.position.set(cam.position.x + Math.cos(az) * Math.cos(el) * r, cam.position.y + Math.sin(el) * r, cam.position.z + Math.sin(az) * Math.cos(el) * r * 0.8);
    m.scale.setScalar(size*distance); m.lookAt(cam.position); m.material.opacity = vis;
  };
  return {
    update(time, cam, night, grey, indoor, force, distance=1) {
      if (indoor) { mann.visible = morr.visible = false; stars.material.opacity = 0; return; }
      const mo = moons(time, force), hour = (time / 60) % 24, clear = Math.max(0, 1 - grey * 1.15), vis = night * clear;
      const km = Math.round(mo.mann.phase * 32) + '', kr = Math.round(mo.morr.lit * 16) + ':' + Math.round(mo.morr.size * 8);
      if (dm.key !== km) { dm.key = km; draw(dm, '#eef0f4', 'rgba(60,66,84,0.55)', mo.mann.lit, mo.mann.phase < 0.5); }
      if (dr.key !== kr) { dr.key = kr; draw(dr, '#9fe08a', 'rgba(30,60,36,0.5)', mo.morr.lit, true); }
      place(mann, hour, 18.5, 12, 0.85, 26, cam, vis,distance);
      place(morr, hour, mo.morr.rise, 9, 0.55, 13 * mo.morr.size, cam, mo.morr.lit < 0.05 ? 0 : vis,distance);
      stars.position.copy(cam.position); stars.scale.setScalar(distance); stars.material.opacity = vis * 0.9;
    },
  };
}

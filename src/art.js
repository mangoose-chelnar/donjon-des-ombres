// Art procédural : sprites « pixel » dessinés sur canvas (monstres, PNJ, portraits).

function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const R = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

function outline(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data, a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (a[i]) continue;
    if ((x > 0 && a[i - 1]) || (x < w - 1 && a[i + 1]) || (y > 0 && a[i - w]) || (y < h - 1 && a[i + w])) {
      d[i * 4] = 14; d[i * 4 + 1] = 10; d[i * 4 + 2] = 10; d[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Humanoïde 48x64, pieds en bas. pose : 'idle' | 'atk'
export function humanoid(o, pose = 'idle') {
  const W = 48, H = 64, [c, g] = mk(W, H);
  const skin = o.skin || '#e0b090', body = o.body || '#705030', legs = o.legs || '#403020';
  const bw = o.bulky ? 20 : 14, bx = 24 - bw / 2;
  const atk = pose === 'atk';
  if (o.tail) { R(g, shade(skin, 1.15), bx - 6, 50, 7, 2); R(g, shade(skin, 1.15), bx - 9, 46, 3, 5); }
  // jambes
  const lw = o.bulky ? 6 : 4;
  R(g, legs, 24 - lw - 1, 45, lw, 17); R(g, legs, 25, 45, lw, 17);
  R(g, shade(legs, 0.6), 24 - lw - 2, 60, lw + 1, 3); R(g, shade(legs, 0.6), 25, 60, lw + 1, 3);
  if (o.bones) { R(g, '#000', 24 - lw + 1, 47, 1, 12); R(g, '#000', 27, 47, 1, 12); }
  // torse
  R(g, body, bx, 27, bw, 19);
  R(g, shade(body, 0.72), bx + bw - 4, 27, 4, 19);
  R(g, shade(body, 0.55), bx, 43, bw, 3);
  if (o.trim) R(g, o.trim, 23, 27, 2, 16);
  if (o.bones) for (let y = 30; y < 42; y += 3) R(g, '#000', bx + 2, y, bw - 4, 1);
  // bras gauche (+ bouclier)
  R(g, o.sleeve || body, bx - 4, 28, 4, 14); R(g, skin, bx - 4, 42, 4, 3);
  if (o.shield) { R(g, o.shield, bx - 8, 30, 8, 13); R(g, shade(o.shield, 1.5), bx - 5, 35, 2, 3); }
  // bras droit + arme
  const ax = bx + bw;
  let hx, hy;
  if (atk) { R(g, o.sleeve || body, ax, 16, 4, 14); R(g, skin, ax, 13, 4, 3); hx = ax + 1; hy = 13; }
  else { R(g, o.sleeve || body, ax, 28, 4, 14); R(g, skin, ax, 42, 4, 3); hx = ax + 1; hy = 43; }
  const up = (len) => (atk ? hy - len : hy - len);
  const steel = '#c8ccd4', wood = '#6a4a2a';
  switch (o.weapon) {
    case 'sword': R(g, steel, hx, up(18), 2, 18); R(g, wood, hx - 2, hy - 1, 6, 2); break;
    case 'club': R(g, wood, hx, up(14), 2, 14); R(g, shade(wood, 0.8), hx - 1, up(14), 4, 6); break;
    case 'spear': R(g, wood, hx, atk ? 0 : hy - 30, 2, atk ? 22 : 34); R(g, steel, hx - 1, atk ? 0 : hy - 33, 4, 5); break;
    case 'hammer': R(g, wood, hx, up(16), 2, 16); R(g, steel, hx - 3, up(16), 8, 5); break;
    case 'staff': R(g, wood, hx, hy - 30, 2, 46 - (hy - 16)); R(g, '#ffb030', hx - 1, hy - 33, 4, 4); break;
    case 'bow': R(g, wood, hx + 2, hy - 12, 2, 22); R(g, wood, hx, hy - 13, 2, 3); R(g, wood, hx, hy + 9, 2, 3); R(g, '#ddd', hx - 1, hy - 11, 1, 20); break;
    default: if (o.claws) { R(g, '#e8e0c8', ax, hy + (atk ? -4 : 3), 1, 4); R(g, '#e8e0c8', ax + 2, hy + (atk ? -4 : 3), 1, 4); R(g, '#e8e0c8', bx - 4, 45, 1, 4); R(g, '#e8e0c8', bx - 2, 45, 1, 4); }
  }
  // tête
  const hw = o.bulky ? 12 : 10, hxx = 24 - hw / 2, hy0 = 15;
  R(g, skin, hxx, hy0, hw, 12);
  R(g, shade(skin, 0.75), hxx + hw - 2, hy0, 2, 12);
  if (o.hair) { R(g, o.hair, hxx, hy0 - 1, hw, 4); if (o.long) { R(g, o.hair, hxx - 1, hy0, 2, 13); R(g, o.hair, hxx + hw - 1, hy0, 2, 13); } }
  if (o.beard) { R(g, o.beard, hxx, hy0 + 8, hw, 5); R(g, o.beard, hxx + 2, hy0 + 13, hw - 4, o.longBeard ? 8 : 3); }
  const ey = o.eyes || '#201008';
  R(g, ey, hxx + 2, hy0 + 4, 2, 2); R(g, ey, hxx + hw - 4, hy0 + 4, 2, 2);
  if (o.bones) { R(g, '#000', hxx + 3, hy0 + 9, hw - 6, 1); R(g, '#000', hxx + 4, hy0 + 7, 2, 1); }
  if (o.snout) { R(g, shade(skin, 1.2), hxx + 2, hy0 + 7, hw - 4, 4); R(g, '#e8a0a0', 23, hy0 + 7, 2, 2); R(g, '#f0e8d0', 22, hy0 + 11, 1, 2); R(g, '#f0e8d0', 25, hy0 + 11, 1, 2); R(g, shade(skin, 1.3), hxx - 2, hy0 - 3, 4, 5); R(g, shade(skin, 1.3), hxx + hw - 2, hy0 - 3, 4, 5); }
  if (o.ears) { R(g, skin, hxx - 5, hy0 + 2, 5, 3); R(g, skin, hxx + hw, hy0 + 2, 5, 3); R(g, skin, hxx - 7, hy0 + 1, 2, 2); R(g, skin, hxx + hw + 5, hy0 + 1, 2, 2); R(g, '#f0e8d0', hxx + 3, hy0 + 9, 1, 2); R(g, '#f0e8d0', hxx + hw - 4, hy0 + 9, 1, 2); }
  if (o.horns) { R(g, '#d8d0b8', hxx - 2, hy0 - 4, 3, 6); R(g, '#d8d0b8', hxx + hw - 1, hy0 - 4, 3, 6); R(g, '#d8d0b8', hxx - 4, hy0 - 7, 3, 4); R(g, '#d8d0b8', hxx + hw + 1, hy0 - 7, 3, 4); }
  if (o.hat === 'helm') { R(g, '#9aa0aa', hxx - 1, hy0 - 2, hw + 2, 5); R(g, '#c8ccd4', hxx + 1, hy0 - 3, hw - 2, 2); R(g, '#9aa0aa', 23, hy0 + 3, 2, 4); }
  if (o.hat === 'hood') { const hc = o.hatColor || body; R(g, hc, hxx - 1, hy0 - 3, hw + 2, 5); R(g, hc, hxx - 2, hy0, 2, 13); R(g, hc, hxx + hw, hy0, 2, 13); }
  if (o.hat === 'cap') { R(g, o.hatColor || '#803020', hxx - 1, hy0 - 2, hw + 2, 4); R(g, '#f0f0f0', hxx + hw - 1, hy0 - 6, 2, 5); }
  outline(g, W, H);
  return c;
}

// Quadrupède 64x40 (loup, rat géant, animaux domestiques)
// body : 'mouton' | 'cochon' | 'vache' | 'taureau' — silhouette spécifique ; sinon quadrupède générique
export function beast(o, pose = 'idle') {
  const W = 64, H = 40, [c, g] = mk(W, H);
  const fur = o.fur, belly = o.belly, atk = pose === 'atk', body = o.body;
  // queue
  if (o.rat) { R(g, '#c89090', 2, 20, 12, 2); R(g, '#c89090', 0, 17, 3, 4); }
  else if (body === 'cochon') { R(g, shade(fur, 0.8), 4, 14, 8, 3); R(g, shade(fur, 0.8), 2, 11, 3, 4); R(g, shade(fur, 0.8), 1, 8, 3, 4); } // queue tire-bouchon
  else if (body === 'mouton') { R(g, shade(fur, 0.9), 6, 13, 8, 5); } // petit moignon laineux
  else if (body === 'vache' || body === 'taureau') { R(g, shade(fur, 0.7), 4, 10, 3, 14); R(g, '#2a1a0a', 3, 22, 5, 4); } // queue longue avec touffe
  else { R(g, fur, 4, 12, 10, 4); R(g, shade(fur, 0.8), 2, 9, 5, 4); }
  // corps
  if (body === 'mouton') { // laine bouclée : corps plus large, dessus bosselé
    R(g, fur, 10, 10, 36, 16); R(g, belly, 12, 22, 32, 5);
    for (let i = 0; i < 6; i++) R(g, shade(fur, 1.08), 12 + i * 6, 8, 5, 4);
    R(g, shade(fur, 0.75), 10, 10, 36, 3);
  } else if (body === 'taureau') { // massif, épaules saillantes
    R(g, fur, 10, 10, 36, 16); R(g, belly, 14, 22, 28, 5); R(g, shade(fur, 0.75), 10, 10, 36, 3);
    R(g, shade(fur, 1.1), 38, 8, 10, 8); // bosse des épaules
  } else {
    R(g, fur, 12, 12, 32, 14); R(g, belly, 14, 22, 28, 5); R(g, shade(fur, 0.75), 12, 12, 32, 3);
    if (body === 'vache') { // taches blanches
      R(g, belly, 18, 14, 8, 7); R(g, belly, 32, 16, 7, 6); R(g, belly, 24, 12, 5, 4);
    }
  }
  // pattes
  for (const x of [14, 20, 34, 40]) { R(g, shade(fur, 0.8), x, 26, 4, 11); R(g, shade(fur, 0.5), x - 1, 36, 6, 2); }
  // tête
  const hy = atk ? 6 : 9;
  if (body === 'cochon') { // groin allongé
    R(g, fur, 42, hy, 14, 12); R(g, shade(fur, 1.15), 54, hy + 4, 10, 7);
    R(g, '#c87070', 60, hy + 5, 4, 5); R(g, '#a05050', 61, hy + 6, 1, 1); R(g, '#a05050', 63, hy + 6, 1, 1);
    R(g, shade(fur, 0.7), 43, hy - 4, 4, 5); R(g, shade(fur, 0.7), 50, hy - 4, 4, 5);
    R(g, '#201010', 52, hy + 3, 2, 2);
  } else if (body === 'mouton') { // tête laineuse, petites oreilles pendantes
    R(g, fur, 42, hy, 14, 12); R(g, shade(fur, 1.15), 52, hy + 5, 9, 6);
    for (let i = 0; i < 3; i++) R(g, shade(fur, 1.08), 43 + i * 5, hy - 3, 4, 4);
    R(g, '#201010', 60, hy + 5, 2, 2);
    R(g, shade(fur, 0.6), 41, hy + 2, 3, 6); R(g, shade(fur, 0.6), 54, hy + 2, 3, 6); // oreilles pendantes
    R(g, '#ffd020', 50, hy + 3, 2, 2);
  } else if (body === 'vache' || body === 'taureau') { // museau large, cornes
    const hw = body === 'taureau' ? 16 : 14;
    R(g, fur, 42, hy, hw, 12); R(g, shade(fur, 1.15), 52, hy + 5, 10, 6);
    R(g, '#d8b8a0', 58, hy + 6, 6, 5); // museau
    R(g, '#201010', 60, hy + 7, 1, 1); R(g, '#201010', 63, hy + 7, 1, 1); // naseaux
    R(g, shade(fur, 0.7), 43, hy - 4, 4, 5); R(g, shade(fur, 0.7), 50, hy - 4, 4, 5); // oreilles
    R(g, '#201010', 52, hy + 3, 2, 2); // oeil
    if (body === 'taureau') { // grandes cornes recourbées + anneau au nez
      R(g, '#e8e0c8', 40, hy - 6, 4, 3); R(g, '#e8e0c8', 38, hy - 9, 3, 4); R(g, '#e8e0c8', 37, hy - 12, 3, 4);
      R(g, '#e8e0c8', 56, hy - 6, 4, 3); R(g, '#e8e0c8', 59, hy - 9, 3, 4); R(g, '#e8e0c8', 61, hy - 12, 3, 4);
      R(g, '#c8a030', 60, hy + 11, 4, 2); // anneau de nez
    } else { // petites cornes
      R(g, '#e8e0c8', 42, hy - 5, 3, 4); R(g, '#e8e0c8', 53, hy - 5, 3, 4);
    }
  } else {
    R(g, fur, 42, hy, 14, 12); R(g, shade(fur, 1.15), 52, hy + 5, 9, 6);
    R(g, '#201010', 60, hy + 5, 2, 2);
    R(g, o.rat ? '#e8a0a0' : shade(fur, 0.7), 43, hy - 4, 4, 5); R(g, o.rat ? '#e8a0a0' : shade(fur, 0.7), 50, hy - 4, 4, 5);
    R(g, o.rat ? '#ff3020' : '#ffd020', 50, hy + 3, 2, 2);
  }
  if (atk) { R(g, '#901010', 53, hy + 10, 8, 3); R(g, '#fff', 54, hy + 10, 1, 2); R(g, '#fff', 58, hy + 10, 1, 2); }
  else if (body !== 'cochon' && body !== 'vache' && body !== 'taureau') { R(g, '#fff', 56, hy + 11, 1, 1); }
  outline(g, W, H);
  return c;
}

export function monsterFrames(art) {
  const f = art.kind === 'beast' ? beast : humanoid;
  return [f(art, 'idle'), f(art, 'atk')];
}

// Portrait 40x40 d'un héros ou d'un PNJ
export function portrait(o) {
  const W = 40, H = 40, [c, g] = mk(W, H);
  R(g, '#2a2018', 0, 0, W, H); R(g, '#3a2c20', 2, 2, W - 4, H - 4);
  const skin = o.skin || '#e0b090', body = o.body || '#705030';
  R(g, body, 6, 30, 28, 10); R(g, shade(body, 0.7), 26, 30, 8, 10); R(g, skin, 17, 26, 6, 5);
  R(g, skin, 11, 8, 18, 20); R(g, shade(skin, 0.8), 26, 8, 3, 20);
  if (o.hair) { R(g, o.hair, 10, 5, 20, 6); R(g, o.hair, 9, 8, 3, o.long ? 24 : 10); R(g, o.hair, 28, 8, 3, o.long ? 24 : 10); }
  R(g, '#fff', 14, 15, 4, 3); R(g, '#fff', 22, 15, 4, 3); R(g, o.eyes || '#302010', 16, 15, 2, 3); R(g, o.eyes || '#302010', 24, 15, 2, 3);
  R(g, shade(skin, 0.7), 19, 17, 2, 5); R(g, '#803030', 16, 24, 8, 1);
  if (o.beard) { R(g, o.beard, 11, 21, 18, 8); R(g, o.beard, 13, 29, 14, o.cls === 'brisefer' ? 9 : 4); R(g, '#803030', 17, 24, 6, 1); }
  if (o.hat === 'helm') { R(g, '#9aa0aa', 9, 3, 22, 8); R(g, '#c8ccd4', 12, 2, 16, 3); R(g, '#9aa0aa', 19, 11, 2, 6); }
  if (o.hat === 'hood') { const hc = o.hatColor || body; R(g, hc, 8, 2, 24, 7); R(g, hc, 7, 6, 4, 26); R(g, hc, 29, 6, 4, 26); }
  if (o.hat === 'cap') { R(g, o.hatColor || '#803020', 9, 3, 22, 6); }
  return c;
}

// Lueur ronde (projectiles, flammes)
export function glow(color, size = 32) {
  const [c, g] = mk(size, size);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}

// Massif montagneux : une chaîne construite dans l'ordre géographique plutôt qu'un semis de pics.
//   1. la chaîne : une bande orientée (ici nord-est / sud-ouest), donnée par un poids de 0 (plaine) à 1 (cœur) ;
//   2. les sommets : un par maille de la chaîne, plus hauts vers le cœur, de cinq natures (pic, dent, aiguille, dôme, cime) ;
//   3. les crêtes : elles relient les sommets voisins, surtout dans le sens de la chaîne ;
//   4. les cols : le point bas de chaque crête (selle large ou brèche étroite) ;
//   5. les versants : la hauteur décroît avec la distance à la crête, raide en haut, douce au piémont ; des éperons
//      et des couloirs les découpent ;
//   6. les vallées : ce qui reste entre deux crêtes, sur un fond qui monte doucement vers le cœur du massif ;
//   7. les escarpements et les replats : par endroits, le versant se casse en ressauts et en épaules ;
//   8. le microrelief.
// Sommets et cols portent un nom et une altitude : featuresNear() les donne au jeu et au tracé des routes.
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SLOPE = 0.4; // pente moyenne d'un versant, de la crête au fond de vallée (22°) ; elle est plus raide en haut, plus douce en bas
const R2 = Math.SQRT1_2, CU = 5200, CV = 3800; // maille : 5,2 km dans le sens de la chaîne, 3,8 km en travers
const toUV = (x, z) => [(x - z) * R2, (x + z) * R2], toXZ = (u, v) => [(u + v) * R2, (v - u) * R2];

const A = ['Grau', 'Schwarz', 'Eisen', 'Frost', 'Sturm', 'Adler', 'Raben', 'Wolfs', 'Toten', 'Donner', 'Nebel', 'Weiss', 'Rot', 'Stein', 'Geier', 'Hexen', 'Silber', 'Kalt', 'Dunkel', 'Bären'];
const END = { pic: ['horn', 'spitze'], dent: ['zahn', 'zinne'], aiguille: ['nadel', 'turm'], dome: ['kopf', 'kuppe'], cime: ['berg', 'stock'] };
const LABEL = { pic: 'pic', dent: 'dent', aiguille: 'aiguille', dome: 'dôme', cime: 'cime', selle: 'selle', breche: 'brèche', col: 'col' };

export function createMassif(maskAt) {
  const cells = new Map();
  const high = (x, z) => sstep(0.5, 0.78, noise2(x * 0.00021 + 14.2, z * 0.00021 + 6.6)); // les secteurs de très haute montagne
  const floorAt = (x, z, m) => Math.pow(m, 1.3) * (240 + 430 * noise2(x * 0.00016 + 3.1, z * 0.00016 + 8.4)); // fond des vallées
  // Sommet d'une maille (ou null hors de la chaîne) et les crêtes qui en partent
  function cell(i, j) {
    const k = i + ',' + j; let c = cells.get(k); if (c !== undefined) return c;
    const u = (i + 0.22 + 0.56 * hash(i * 1.7 + 3, j * 2.9)) * CU, v = (j + 0.22 + 0.56 * hash(i * 3.3, j * 1.3 + 7)) * CV, [x, z] = toXZ(u, v), m = maskAt(x, z);
    if (m < 0.07) { cells.set(k, null); return null; }
    const r = hash(i * 5.1 + 1, j * 4.7 + 2), t = hash(i * 0.9 + 11, j * 6.1), hi = high(x, z);
    const rel = Math.pow(m, 1.2) * (620 + 880 * r + hi * 2500 * (0.55 + 0.45 * r)); // hauteur au-dessus du fond de vallée
    const kind = t < 0.33 ? 'pic' : t < 0.48 ? 'dent' : t < 0.57 ? 'aiguille' : t < 0.82 ? 'dome' : 'cime', fl = floorAt(x, z, m);
    const pk = kind === 'dome' || kind === 'cime' ? 0 : (kind === 'aiguille' ? 150 + 150 * r : 70 + 190 * hash(i, j * 9)) * Math.min(1, m * 1.6), rs = kind === 'aiguille' ? 170 + 90 * r : 330 + 260 * r;
    const a = A[Math.floor(hash(i * 7.7, j * 3.1 + 5) * A.length)], e = END[kind][hash(i + 2, j * 8.3) < 0.5 ? 0 : 1];
    c = { i, j, x, z, m, rel, fl, alt: fl + rel + pk, kind, pk, rs, name: (a + e).replace('ss', 's').replace(/([a-zä])\1\1/, '$1$1'), links: null };
    cells.set(k, c); return c;
  }
  function links(c) {
    if (c.links) return c.links; c.links = [];
    const add = (o, cross) => { if (!o) return; const h = hash(c.i * 2.3 + (cross ? 40 : 0), c.j * 5.9 + 1), low = Math.min(c.rel, o.rel);
      const dip = low * (cross ? 0.42 + 0.26 * h : 0.2 + 0.3 * h), kind = cross ? 'col' : h > 0.72 ? 'breche' : 'selle'; // la crête s'abaisse au col
      const x = (c.x + o.x) / 2, z = (c.z + o.z) / 2, a = A[Math.floor(hash(c.i * 3.7 + 9, c.j * 1.1 + (cross ? 3 : 0)) * A.length)];
      c.links.push({ a: c, b: o, dip, kind, x, z, alt: (c.fl + o.fl) / 2 + (c.rel + o.rel) / 2 - dip, name: a + (kind === 'breche' ? 'scharte' : kind === 'selle' ? 'sattel' : 'joch') }); };
    if (hash(c.i * 1.9 + 4, c.j * 7.3) > 0.13) add(cell(c.i + 1, c.j), false); // crête principale, dans le sens de la chaîne (parfois coupée : une trouée)
    if (hash(c.i * 4.1, c.j * 2.7 + 6) < 0.36) add(cell(c.i, c.j + 1), true); // crête transversale, plus basse : c'est là que passent les cols
    return c.links;
  }
  function around(x, z) { const [u, v] = toUV(x, z), i0 = Math.floor(u / CU), j0 = Math.floor(v / CV), out = []; for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) { const c = cell(i, j); if (c) out.push(c); } return out; }

  // Altitude du massif en un point ; m est le poids de la chaîne en ce point
  function heightAt(x, z, m) {
    if (m <= 0) return 0;
    const fl = floorAt(x, z, m), spur = 0.78 + 0.44 * Math.abs(noise2(x / 1150 + 5.5, z / 1150 + 1.5) * 2 - 1); // éperons (d plus court) et couloirs (d plus long)
    let hr = 0;
    for (const c of around(x, z)) {
      for (const l of links(c)) {
        const dx = l.b.x - c.x, dz = l.b.z - c.z, t = Math.max(0, Math.min(1, ((x - c.x) * dx + (z - c.z) * dz) / (dx * dx + dz * dz)));
        const d = Math.hypot(x - c.x - t * dx, z - c.z - t * dz) * spur, top = c.rel + (l.b.rel - c.rel) * t - l.dip * Math.sin(Math.PI * t) ** (l.kind === 'breche' ? 3 : 1.4);
        const q = d / (top / SLOPE); if (q < 1) hr = Math.max(hr, top * Math.pow(1 - q, 1.25));
      }
      const ds = Math.hypot(x - c.x, z - c.z), qs = ds * spur / (c.rel / SLOPE); // le sommet lui-même, même sans crête
      if (qs < 1) hr = Math.max(hr, c.rel * Math.pow(1 - qs, 1.25) + (ds < c.rs ? c.pk * Math.pow(1 - ds / c.rs, 1.6) : 0));
    }
    hr *= Math.min(1, m * 3); // au piémont, les contreforts s'effacent dans la plaine
    // ressauts et replats : par endroits le versant monte en marches (épaule douce, puis escarpement)
    const st = sstep(0.5, 0.74, noise2(x * 0.0011 + 9, z * 0.0011 + 2)) * sstep(180, 420, hr);
    if (st > 0) { const B = 230, off = 0.4 * noise2(x / 640, z / 640 + 3), qq = hr / B + off, f = qq - Math.floor(qq), g = f < 0.66 ? f * 0.34 / 0.66 : 0.34 + (f - 0.66) * 0.66 / 0.34; hr += ((Math.floor(qq) + g - off) * B - hr) * st; }
    return fl + Math.max(0, hr) + ((noise2(x / 70, z / 70 + 4) - 0.5) * 16 + (noise2(x / 17 + 2, z / 17) - 0.5) * 3.5) * Math.min(1, m * 2);
  }
  // Sommets et cols proches, pour les nommer en jeu ou y faire passer une route
  function featuresNear(x, z, r) {
    const out = [];
    for (const c of around(x, z)) {
      if (Math.hypot(c.x - x, c.z - z) < r) out.push({ kind: c.kind, label: LABEL[c.kind], name: c.name, gx: c.x, gz: c.z, alt: Math.round(c.alt) });
      for (const l of links(c)) if (Math.hypot(l.x - x, l.z - z) < r) out.push({ kind: l.kind, label: LABEL[l.kind], name: l.name, gx: l.x, gz: l.z, alt: Math.round(l.alt), pass: true });
    }
    return out;
  }
  return { heightAt, featuresNear };
}

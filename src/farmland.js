// Terroirs : l'occupation agricole du sol autour des lieux habités. Entre le bourg et la nature sauvage s'étendent,
// dans l'ordre : les jardins (potagers, vergers, enclos), la couronne des champs, les prés et les pâturages, puis une
// frange de friches où la forêt reprend. Ce n'est pas une texture : chaque point appartient à une parcelle qui a sa
// forme, sa clôture, sa culture et son aspect de saison, et dont le jeu connaît le nom (landAt).
//   - l'étendue de la couronne dépend de la taille du lieu (CROWN), elle est irrégulière, se réduit en forêt (clairière),
//     s'arrête au marais et en montagne, et les couronnes de villages voisins se rejoignent ;
//   - les parcelles sont des lanières en plaine (labour médiéval), des clos trapus dans les collines (bocage) ; leur
//     orientation change d'un quartier de terroir à l'autre ;
//   - les clôtures : haies vives, murets ou rien (champs ouverts des grandes plaines).
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Profondeur de la couronne agricole, en mètres à partir du bord bâti : [minimum, maximum] selon le lieu
export const CROWN = { ferme: [50, 200], ecart: [100, 300], hameau: [100, 400], petitVillage: [200, 600], grandVillage: [400, 1000], bourg: [500, 1500], petiteVille: [800, 2000], grandeVille: [1000, 3000], capitale: [2000, 5000] };
export function crownOf(p) {
  if (p._crown !== undefined) return p._crown;
  const t = p.type, pop = p.pop || 0;
  const k = t === 'border' || t === 'gate' || (p.id || '').startsWith('porte-') ? null : t === 'farm' ? 'ferme' : t === 'hamlet' ? 'hameau' : t ? 'ecart'
    : pop < 150 ? 'petitVillage' : pop < 400 ? 'grandVillage' : pop < 1000 ? 'bourg' : pop < 3000 ? 'petiteVille' : pop < 8000 ? 'grandeVille' : 'capitale';
  return (p._crown = k ? CROWN[k][0] + (CROWN[k][1] - CROWN[k][0]) * (0.35 + 0.65 * hash(p.gx * 0.001, p.gz * 0.001)) : 0);
}
export const CROWN_MAX = 5000;

const CEREALS = ['ble', 'seigle', 'orge', 'avoine', 'epeautre'], FRUITS = ['pommier', 'poirier', 'prunier', 'cerisier'];
const NAMES = { ble: 'champ de blé', seigle: 'champ de seigle', orge: "champ d'orge", avoine: "champ d'avoine", epeautre: "champ d'épeautre", pois: 'champ de pois', feves: 'champ de fèves', lin: 'champ de lin', chanvre: 'chènevière',
  choux: 'carré de choux', navets: 'carré de navets', jachere: 'terre en jachère', fauche: 'prairie de fauche', pature: 'pâturage', potager: 'potager', vigne: 'vignoble', friche: 'friche',
  pommier: 'verger de pommiers', poirier: 'verger de poiriers', prunier: 'verger de pruniers', cerisier: 'verger de cerisiers' };
const SUPER = 900; // quartier de terroir : les parcelles y ont toutes la même orientation

// Parcelle au point (gx, gz). places : lieux des environs (avec .flat, rayon bâti) ; b : milieu (biomeAt). null hors terroir.
// slope : pente du sol (dénivelé par mètre). On ne laboure pas un versant : au-delà de 6° la parcelle est un pâturage,
// au-delà de 14° elle est laissée à la friche.
export function landAt(gx, gz, places, b, flatOf, orient, slope = 0) {
  if (!places.length || b.marsh > 0.35 || (b.mount || 0) > 0.22) return null;
  let f = 9, place = null;
  for (const p of places) { const cr = crownOf(p); if (!cr) continue; const v = (Math.hypot(gx - p.gx, gz - p.gz) - flatOf(p)) / cr; if (v < f) { f = v; place = p; } }
  if (f > 1.6 || f <= 0.015) return null;
  f = f * (1 + 0.45 * Math.min(1, b.forest * 1.4)) + (noise2(gx / 240 + 7.7, gz / 240 + 3.1) - 0.5) * 0.42 + (noise2(gx / 70, gz / 70 + 9) - 0.5) * 0.1; // clairière plus petite en forêt ; lisière irrégulière
  if (f > 1.22) return null; f = Math.max(0.02, f); // (les jardins commencent au bord bâti, sans vide)
  if (f > 1 || slope > 0.25) return { kind: 'friche', crop: 'friche', f, place, d: 99, edge: 'none', h: 0.5 };
  // la parcelle : lanière en plaine, clos trapu dans les collines. L'orientation du quartier vient du terrain quand
  // il y a lieu (orient) : en éventail autour du village, perpendiculaire à la rivière le long de l'eau.
  const si = Math.floor(gx / SUPER), sj = Math.floor(gz / SUPER), th = orient ? orient(si, sj, SUPER) : hash(si * 1.3 + 2, sj * 2.1 + 5) * Math.PI, ct = Math.cos(th), st = Math.sin(th);
  const x = gx - si * SUPER, z = gz - sj * SUPER, u = x * ct + z * st + 2000, v = -x * st + z * ct + 2000, bocage = b.hills > 0.45;
  const Wp = bocage ? 55 + 35 * hash(si + 7, sj) : 26 + 30 * hash(si + 7, sj), Lp = bocage ? 70 + 40 * hash(si, sj + 3) : 120 + 130 * hash(si, sj + 3);
  const iu = Math.floor(u / Wp), vo = v + hash(iu * 3.7 + si, sj * 1.9) * Lp, iv = Math.floor(vo / Lp), h = hash(iu * 12.9 + si * 3.1 + 1, iv * 7.7 + sj * 5.3 + 2), h2 = hash(iv * 4.1 + sj + 9, iu * 9.3 + si);
  const fu = u / Wp - iu, fv = vo / Lp - iv, d = Math.min(Math.min(fu, 1 - fu) * Wp, Math.min(fv, 1 - fv) * Lp);
  const cu = (iu + 0.5) * Wp - 2000, cv = (iv + 0.5) * Lp - hash(iu * 3.7 + si, sj * 1.9) * Lp - 2000, cx = si * SUPER + cu * ct - cv * st, cz = sj * SUPER + cu * st + cv * ct;
  let kind, crop;
  if (f < 0.14) { kind = h < 0.42 ? 'potager' : h < 0.8 ? 'verger' : 'pature'; crop = kind === 'verger' ? FRUITS[Math.floor(h2 * 4)] : kind; }
  else if (f < 0.68 + (h2 - 0.5) * 0.16) {
    const past = bocage ? 0.3 : 0.08; // les collines font plus d'élevage
    if (h < past) { kind = crop = 'pature'; } else { const q = (h - past) / (1 - past);
      if (q < 0.52) { kind = 'cereale'; crop = CEREALS[Math.floor(h2 * (bocage ? 5 : 3.2))]; } // blé, seigle et orge en plaine ; avoine et épeautre sur les terres maigres
      else if (q < 0.62) { kind = 'legumineuse'; crop = h2 < 0.5 ? 'pois' : 'feves'; }
      else if (q < 0.68) { kind = 'textile'; crop = h2 < 0.6 ? 'lin' : 'chanvre'; }
      else if (q < 0.75) { kind = 'legume'; crop = h2 < 0.5 ? 'choux' : 'navets'; }
      else if (q < 0.87) { kind = crop = 'jachere'; }
      else if (q < 0.95 || !bocage) { kind = crop = 'fauche'; }
      else { kind = crop = 'vigne'; } }
  } else { kind = crop = h < 0.62 ? 'pature' : h < 0.86 ? 'fauche' : 'jachere'; }
  // sur un versant : en terrasses pour la vigne et pour une part des cultures proches du village ; sinon pâturage
  // (les terrasses sont l'affaire du piémont des montagnes ; ailleurs, seule la vigne en a)
  const terr = slope > 0.085 && slope <= 0.25 && (kind === 'vigne' || ((b.mount || 0) > 0.015 && f < 0.6 && h2 < 0.7 && kind !== 'pature' && kind !== 'verger' && kind !== 'jachere'));
  if (slope > 0.105 && !terr && kind !== 'pature' && !(kind === 'vigne' || kind === 'verger') ) { kind = crop = 'pature'; } // trop pentu pour la charrue
  else if (slope > 0.18 && kind === 'verger') { kind = crop = 'pature'; }
  // la limite la plus proche : elle a sa propre nature, la même vue des deux parcelles qu'elle sépare
  const du = Math.min(fu, 1 - fu) * Wp, dv = Math.min(fv, 1 - fv) * Lp, long = du < dv, off = long ? (fu < 0.5 ? -fu : 1 - fu) * Wp : (fv < 0.5 ? -fv : 1 - fv) * Lp;
  const e = long ? hash((fu < 0.5 ? iu : iu + 1) * 5.3 + si * 1.7 + 11, iv * 3.9 + sj * 2.3 + 7) : hash(iu * 6.1 + si + 3, (fv < 0.5 ? iv : iv + 1) * 4.7 + sj * 1.3 + 5);
  const pick = (t) => { let a = 0; for (const [k, p] of t) { a += p; if (e < a) return k; } return 'none'; };
  const edge = bocage ? pick([['haie', 0.45], ['muret', 0.3], ['cloture', 0.13]]) : f < 0.14 ? pick([['haie', 0.35], ['cloture', 0.33], ['muret', 0.15]])
    : f > 0.68 ? pick([['cloture', 0.4], ['haie', 0.28], ['muret', 0.1]]) : pick([['haie', 0.15], ['fosse', 0.12], ['chemin', long ? 0.1 : 0], ['cloture', 0.06], ['muret', 0.04]]); // grande plaine : champs ouverts, fossés, chemins de desserte
  const ex = long ? gx + off * ct : gx - off * st, ez = long ? gz + off * st : gz + off * ct, ea = long ? th + Math.PI / 2 : th;
  return { kind, crop, terr, f, place, d, edge, eh: e, ex, ez, ea, h, h2, id: si + ':' + sj + ':' + iu + ':' + iv, cx, cz, w: Wp, l: Lp, th };
}
export const landName = (l) => (l ? NAMES[l.crop] || l.crop : null);

// Teinte du sol d'une parcelle selon la saison (multiplicateurs de la texture d'herbe)
const SOIL = [1.2, 0.6, 1.25], STUBBLE = [2.9, 1.9, 2.5], GOLD = [3.9, 2.15, 2.1];
export function landColor(l, season) {
  const s = season === 'printemps' ? 0 : season === 'ete' ? 1 : season === 'automne' ? 2 : 3, alt = l.h2 < 0.4;
  switch (l.kind) {
    case 'cereale': return [[1.0, 1.6, 1.1], GOLD, alt ? SOIL : STUBBLE, alt ? [0.95, 1.15, 1.0] : SOIL][s]; // semis d'automne : un peu de vert l'hiver
    case 'legumineuse': return [[0.9, 1.3, 0.9], [0.75, 1.25, 0.9], SOIL, SOIL][s];
    case 'textile': return [[0.95, 1.4, 1.0], l.crop === 'lin' ? [1.3, 1.55, 3.6] : [0.8, 1.3, 0.8], STUBBLE, SOIL][s]; // le lin fleurit bleu
    case 'legume': return [[1.1, 0.8, 1.2], [0.62, 1.15, 1.7], [0.62, 1.1, 1.6], SOIL][s];
    case 'jachere': return [[1.4, 1.2, 1.2], [1.6, 1.25, 1.3], [1.5, 1.1, 1.3], [1.3, 0.9, 1.3]][s];
    case 'fauche': return [[0.95, 1.35, 0.9], [2.0, 1.75, 1.5], [1.1, 1.3, 0.9], [1.0, 1.0, 1.0]][s]; // fauchée et blonde en été
    case 'pature': return [[1.0, 1.25, 0.85], [1.1, 1.2, 0.85], [1.1, 1.15, 0.9], [1.1, 1.05, 1.0]][s];
    case 'verger': return [[0.95, 1.2, 0.9], [0.95, 1.15, 0.9], [1.1, 1.1, 0.9], [1.05, 1.0, 1.0]][s];
    case 'potager': return [[1.1, 0.85, 1.2], [0.8, 1.2, 1.3], [1.0, 0.95, 1.2], SOIL][s];
    case 'vigne': return [[1.3, 0.95, 1.25], [1.3, 1.0, 1.2], [1.5, 1.0, 1.2], [1.3, 0.8, 1.3]][s];
    default: return [[1.2, 1.1, 1.0], [1.3, 1.1, 1.0], [1.3, 1.05, 1.0], [1.2, 0.95, 1.05]][s]; // friche
  }
}

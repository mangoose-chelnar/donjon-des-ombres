// Écologie des mammifères sauvages : où vit chaque espèce, en quel nombre, à quelle saison.
// Pour une parcelle de terrain (96 m de côté), faunaFor() dit quelle espèce s'y tient, combien d'individus, et quel
// gîte y marquer (terrier, tanière, caverne, bauge). Le choix dépend :
//   - de la densité de l'espèce (individus par km² d'habitat favorable) et de la taille de ses groupes ;
//   - du milieu (forêt profonde, forêt, lisière, plaine, champs, collines, montagne, alpage, marais, bord de l'eau) ;
//   - de la distance aux habitations : souris et hérissons aux portes du village, lapins et lièvres dans les champs,
//     renards et chevreuils plus loin, cerfs et sangliers au-delà de 800 m, loups à 2 km, ours à 5 km. La règle est
//     souple : une forêt profonde rapproche de moitié les bêtes des bois ;
//   - de l'altitude, et de la saison (hibernation, marcassins du printemps, cervidés qui descendent l'hiver).
// La population est « virtuelle » : elle se déduit de la position, sans rien garder en mémoire ; une bête n'existe en
// 3D que dans les parcelles construites autour du joueur (environ 300 m). Seules les bêtes tuées sont retenues.
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const FAUNA_SCALE = 2.5; // le monde est resserré : on rencontre les bêtes plus souvent que leur densité réelle
// d : individus/km² · g : taille du groupe · m : affinité par milieu · near : distance minimale aux habitations (m)
// alt : [bas, haut] en mètres · s : activité [printemps, été, automne, hiver] · den : gîte
export const SPECIES = {
  cerf: { d: 2, g: [2, 7], m: { deep: 1, forest: 0.7, edge: 0.3, mount: 0.5, plain: 0.05 }, near: 800, alt: [0, 1100], s: [1, 1, 1, 1], winterDown: 700 },
  biche: { d: 3.5, g: [2, 7], m: { deep: 1, forest: 0.8, edge: 0.4, mount: 0.4, plain: 0.05 }, near: 800, alt: [0, 1100], s: [1, 1, 1, 1], winterDown: 700 },
  chevreuil: { d: 5.5, g: [1, 4], m: { edge: 1, hills: 0.9, forest: 0.5, plain: 0.4, field: 0.3, mount: 0.2 }, near: 300, alt: [0, 900], s: [1, 1, 1, 1] },
  daim: { d: 3.5, g: [3, 9], m: { forest: 1, edge: 0.6, plain: 0.2 }, near: 800, alt: [0, 600], s: [1, 1, 1, 1] },
  sanglier: { d: 3.5, g: [1, 5], m: { deep: 1, forest: 0.9, marsh: 0.5, edge: 0.4, field: 0.12 }, near: 800, alt: [0, 900], s: [1, 1, 1.2, 1], den: 'bauge' },
  marcassin: { d: 2.5, g: [2, 5], m: { deep: 1, forest: 0.9, marsh: 0.5, edge: 0.3 }, near: 800, alt: [0, 900], s: [1, 0.8, 0.2, 0], den: 'bauge' },
  loup: { d: 0.3, g: [2, 6], m: { deep: 1, forest: 0.5, hills: 0.5, mount: 0.6, plain: 0.1 }, near: 2000, alt: [0, 1400], s: [0.8, 1, 1.2, 1.2], den: 'taniere' },
  ours: { d: 0.06, g: [1, 1], m: { mount: 1, deep: 0.8, forest: 0.3 }, near: 5000, alt: [300, 1600], s: [1, 1, 1, 0.05], den: 'caverne' },
  lynx: { d: 0.06, g: [1, 1], m: { mount: 1, deep: 0.7, hills: 0.4 }, near: 2000, alt: [300, 1700], s: [1, 1, 1, 1] },
  renard: { d: 1.2, g: [1, 2], m: { edge: 1, plain: 0.8, field: 0.7, hills: 0.7, forest: 0.4 }, near: 300, alt: [0, 900], s: [1, 1, 1, 1], den: 'terrier' },
  blaireau: { d: 2, g: [1, 2], m: { edge: 1, hills: 0.9, forest: 0.8, field: 0.3 }, near: 300, alt: [0, 800], s: [1, 1, 1, 0.5], den: 'terrier' },
  lievre: { d: 6.5, g: [1, 3], m: { field: 1, plain: 1, hills: 0.6 }, near: 100, alt: [0, 700], s: [1, 1, 1, 1] },
  lapin: { d: 12, g: [2, 6], m: { plain: 1, field: 0.8, hills: 0.7, edge: 0.6 }, near: 100, alt: [0, 600], s: [1, 1, 1, 0.8], den: 'garenne' },
  ecureuil: { d: 7.5, g: [1, 2], m: { forest: 1, deep: 1, edge: 0.5 }, near: 150, alt: [0, 1300], s: [1, 1, 1, 0.4] },
  herisson: { d: 2.5, g: [1, 1], m: { garden: 1, edge: 0.6, field: 0.5, plain: 0.4 }, near: 0, alt: [0, 600], s: [1, 1, 1, 0], home: 300 },
  loutre: { d: 0.5, g: [1, 3], m: { water: 1, marsh: 0.7 }, near: 200, alt: [0, 800], s: [1, 1, 1, 1], dens: 30 }, // (densité par km² de rive : forcée plus haut)
  castor: { d: 1.2, g: [1, 4], m: { water: 1, marsh: 0.4 }, near: 300, alt: [0, 700], s: [1, 1, 1, 0.7], dens: 30 },
  martre: { d: 0.6, g: [1, 1], m: { forest: 1, deep: 1 }, near: 500, alt: [0, 1400], s: [1, 1, 1, 1] },
  belette: { d: 2.5, g: [1, 1], m: { field: 1, plain: 0.8, hills: 0.7 }, near: 100, alt: [0, 800], s: [1, 1, 1, 1] },
  bouquetin: { d: 4, g: [2, 6], m: { alp: 1, rock: 1 }, near: 1500, alt: [1100, 2900], s: [1, 1, 1, 1] },
  chamois: { d: 5, g: [2, 6], m: { alp: 1, mount: 0.8, rock: 0.6 }, near: 1000, alt: [800, 2500], s: [1, 1, 1, 1], winterDown: 1800 },
  marmotte: { d: 10, g: [2, 5], m: { alp: 1 }, near: 500, alt: [1100, 2500], s: [1, 1, 1, 0], den: 'garenne' },
  rat_sauvage: { d: 12, g: [2, 6], m: { marsh: 1, garden: 0.6, water: 0.3 }, near: 0, alt: [0, 500], s: [1, 1, 1, 1] },
  souris: { d: 25, g: [2, 5], m: { field: 1, plain: 0.8, garden: 0.9 }, near: 0, alt: [0, 700], s: [1, 1, 1, 0.6] },
};
const ORDER = Object.keys(SPECIES), SEASON = { printemps: 0, ete: 1, automne: 2, hiver: 3 }, AREA = 96 * 96 / 1e6;
// Poids de chaque milieu à l'endroit considéré (0 à 1)
export function milieux(c) {
  const m = { deep: 0, forest: 0, edge: 0, plain: 0, field: 0, garden: 0, hills: 0, mount: 0, alp: 0, rock: 0, marsh: 0, water: 0 };
  if (c.mount > 0.3) { m.mount = c.alt < 1500 ? 1 : 0.4; m.alp = sstep(1000, 1300, c.alt) * (1 - sstep(24, 34, c.slope)); m.rock = sstep(1100, 1400, c.alt) * sstep(18, 30, c.slope); }
  else { m.marsh = c.marsh > 0.5 ? 1 : 0; const f = c.forest * (1 - m.marsh);
    m.deep = sstep(0.8, 0.92, f); m.forest = sstep(0.5, 0.65, f); m.edge = sstep(0.18, 0.3, f) * (1 - sstep(0.5, 0.65, f));
    if (c.land) { if (c.land === 'jardin') m.garden = 1; else if (c.land !== 'friche') m.field = 1; else m.edge = Math.max(m.edge, 0.7); }
    m.hills = c.hills > 0.5 ? 1 - m.forest * 0.6 : 0; m.plain = (1 - m.marsh) * (1 - Math.max(m.forest, m.edge)) * (c.land && c.land !== 'friche' ? 0 : 1) * (1 - m.hills * 0.5); }
  if (c.water) m.water = 1;
  return m;
}
// c : { forest, marsh, hills, mount, land ('jardin' | nature de parcelle | 'friche' | null), water, dist (m des
// habitations), alt, slope (degrés), season } ; u, v : deux tirages 0..1 propres à la parcelle
export function faunaFor(c, u, v) {
  const m = milieux(c), si = SEASON[c.season] ?? 1, winter = si === 3; let acc = 0;
  for (const id of ORDER) { const sp = SPECIES[id]; let aff = 0; for (const k in sp.m) aff = Math.max(aff, sp.m[k] * m[k]); if (!aff) continue;
    const near = sp.near * (m.deep > 0.5 || m.mount > 0.5 ? 0.5 : 1), dn = sp.near ? sstep(near * 0.55, near, c.dist) : 1, home = sp.home ? 1 - sstep(sp.home, sp.home * 3, c.dist) * 0.7 : 1;
    const hi = winter && sp.winterDown ? sp.winterDown : sp.alt[1], al = sstep(sp.alt[0] - 150, sp.alt[0], c.alt) * (1 - sstep(hi, hi + 200, c.alt));
    const g = (sp.g[0] + sp.g[1]) / 2, p = (m.water && sp.dens ? sp.dens : sp.d) * FAUNA_SCALE * AREA * aff * dn * home * al * sp.s[si] / g; // chance d'un groupe dans la parcelle
    if (p <= 0) continue; acc += p;
    if (u < acc) return { sp: id, n: Math.max(1, Math.round(sp.g[0] + v * (sp.g[1] - sp.g[0]) + ((id === 'loup' && si >= 2) ? 1 : 0))), den: sp.den || null, hostile: false };
  }
  return null;
}

// Démographie ↔ économie provinciale. Module pur. Le niveau agrégé (moisAgrege, dans dynasties.js) tient la population
// de chaque localité d'après ses conditions réelles ; ici, cette population est RENVOYÉE à la simulation provinciale :
// les habitants comptés par l'économie (donc ce qu'ils mangent et brûlent) et ses capacités de production, qui suivent
// les bras disponibles. La terre ne s'étend guère : au-delà de ce qu'elle porte, des bras de plus ne donnent pas plus de
// grain. Rien n'est extrapolé des habitants visibles : seuls comptent les effectifs agrégés de la localité.
/* Ce que chaque capacité gagne, au plus, quand les bras abondent (1 = à proportion des bras, sans plafond) */
export const PLAFONDS = { champs: 1.15, elevage: 1.2, foret: 1.3, mine: 1.5, moulin: 0, four: 0, forge: 0 }, BRAS_MIN = 0.15, BRAS_MAX = 3;
const CAPACITES = Object.keys(PLAFONDS);
export function appliquerDemographie(e, A) { let n = 0;
  for (const t of e.settlements) { const a = A?.[t.id]; if (!a) continue; t.demo ??= { pop0: t.pop, base: Object.fromEntries(CAPACITES.map((k) => [k, t[k]])) };
    const bras = Math.max(BRAS_MIN, Math.min(BRAS_MAX, a.pop / Math.max(1, t.demo.pop0))); t.pop = Math.max(1, Math.round(a.pop));
    for (const k of CAPACITES) t[k] = t.demo.base[k] * (PLAFONDS[k] ? Math.min(bras, PLAFONDS[k]) : bras); n++; }
  return n; }
/* Défait le lien (tests, diagnostic) : la localité retrouve ses effectifs et ses capacités d'origine */
export function retablir(e) { for (const t of e.settlements) if (t.demo) { t.pop = t.demo.pop0; for (const k of CAPACITES) t[k] = t.demo.base[k]; delete t.demo; } }

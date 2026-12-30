// Moulins : la règle unique qui dit si un moulin est à eau ou à vent, pour tous les générateurs (localités, villages,
// sites ruraux). Elle lit la géographie réelle ; elle ne déplace aucun moulin et ne change aucune capacité de mouture.
import { riverNear } from './rivers.js';
export const REGLES_MOULIN = { rive: 160, largeurMin: 2 }; /* jusqu'à 160 m de la rive : un bief amène l'eau à la roue */
// Rend { nature: 'eau' | 'vent', rive (m, jusqu'à la berge), vers: [gx, gz] (point du cours d'eau), cours }
export function moulinEn(gx, gz) { const r = riverNear(gx, gz), rive = r ? Math.max(0, r.d - r.w / 2) : Infinity, eau = !!r && r.w >= REGLES_MOULIN.largeurMin && rive <= REGLES_MOULIN.rive; return { nature: eau ? 'eau' : 'vent', rive, vers: eau ? [r.px, r.pz] : null, cours: eau ? r.name || null : null }; }
export const natureMoulin = (gx, gz) => moulinEn(gx, gz).nature;

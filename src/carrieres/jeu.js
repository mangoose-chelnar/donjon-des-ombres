// Raccord entre le moteur de progression et le jeu. Le moteur du jeu garde ses sept caractéristiques et ses règles de
// combat ; la progression de carrière s'y ajoute sans rien remplacer :
//   - chaque compagnon porte sa progression (ch.prog), créée à la demande à partir de sa classe et de ses valeurs du
//     moment (migration non destructive, rejouable sans effet) ;
//   - les gains de caractéristiques achetés s'ajoutent aux valeurs du jeu (bonusStat) ;
//   - les talents dont l'effet a un point d'ancrage dans le jeu agissent (EFFETS) ; les autres sont appris et gardés,
//     mais signalés « effet à relier » : rien n'est présenté comme actif s'il ne l'est pas.
import * as M from './moteur.js';

// Profession de départ des classes existantes
export const CLASSE_METIER = { soldat: 'G-MER', brisefer: 'G-GAR', pretresse: 'L-NOV', sorcier: 'L-OCC' };
// Caractéristique du jeu ← caractéristique de carrière (et facteur : F et E sont sur 10 dans les carrières, sur 100 en jeu)
const VERS_JEU = { CC: ['CC', 1], CT: ['CT', 1], F: ['F', 10], E: ['E', 10], Ag: ['I', 1], Int: ['INT', 1], FM: ['FM', 1] };
export const PV_PAR_BLESSURE = 3;
// Gains : l'expérience de combat et de quête nourrit les deux monnaies, à parts égales (à équilibrer)
export const GAIN = { xp: 1, ps: 1, quete: [100, 100] };

export function progressionDe(ch) { if (ch.prog && M.CARRIERE[ch.prog.currentCareerId]) return ch.prog; const s = ch.stats || {};
  const profil = { M: ch.race === 'Nain' ? 3 : 4, CC: s.CC ?? 30, CT: s.CT ?? 30, F: Math.max(1, Math.round((s.F ?? 30) / 10)), E: Math.max(1, Math.round((s.E ?? 30) / 10)), B: 8, I: s.Ag ?? 30, A: 1, DEX: s.Ag ?? 30, CD: 30, INT: s.Int ?? 30, CL: Math.round(((s.FM ?? 30) + 30) / 2), FM: s.FM ?? 30, SOC: 30 };
  ch.prog = M.creer(ch.name || 'compagnon', CLASSE_METIER[ch.cls] || 'G-MER', profil).progression; return ch.prog; }
// Ce que les gains achetés ajoutent à une caractéristique du jeu
export function bonusStat(ch, k) { const m = VERS_JEU[k], p = ch.prog; return m && p ? (p.advancementByStat[m[0]] || 0) * m[1] : 0; }
export const bonusPv = (ch) => (ch.prog?.advancementByStat.B || 0) * PV_PAR_BLESSURE;
export function gagner(ch, n) { const p = progressionDe(ch); M.recompenser(p, null, n * GAIN.xp, n * GAIN.ps); }
export function jalon(ch, id) { return M.recompenser(progressionDe(ch), id, GAIN.quete[0], GAIN.quete[1], true); }

// Talents dont l'effet est relié au jeu. ancrage : toucherMelee, toucherTir (points de pourcentage au toucher),
// degatsMelee (% de dégâts), defense (points retirés au toucher adverse), reduction (% de dégâts physiques reçus),
// prixAchat (% sur le prix d'achat chez un marchand).
export const EFFETS = {
  'G-ARM-01': [{ ancrage: 'toucherMelee', v: 5 }], 'G-ARM-03': [{ ancrage: 'degatsMelee', v: 5 }], 'G-TIR-01': [{ ancrage: 'toucherTir', v: 5 }],
  'G-DEF-01': [{ ancrage: 'defense', v: 5 }], 'G-DEF-07': [{ ancrage: 'defense', v: 5 }, { ancrage: 'reduction', v: 5 }], 'R-RES-02': [{ ancrage: 'prixAchat', v: -5 }],
};
export const relie = (talentId) => !!EFFETS[talentId];
export function effet(ch, ancrage) { const p = ch?.prog; if (!p) return 0; let v = 0; for (const id of p.learnedTalentIds) for (const e of EFFETS[id] || []) if (e.ancrage === ancrage) v += e.v; return ancrage === 'reduction' ? Math.min(50, v) : Math.max(-30, Math.min(30, v)); }
// Le meilleur de la compagnie, pour ce qui se négocie à plusieurs (prix marchands)
export const effetCompagnie = (party, ancrage) => party.reduce((b, c) => { const v = effet(c, ancrage); return Math.abs(v) > Math.abs(b) ? v : b; }, 0);

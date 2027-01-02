// Raccord entre le moteur de progression et le jeu. Le moteur du jeu garde ses sept caractéristiques et ses règles de
// combat ; la progression de carrière s'y ajoute sans rien remplacer :
//   - chaque compagnon porte sa progression (ch.prog), créée à la demande à partir de sa classe et de ses valeurs du
//     moment (migration non destructive, rejouable sans effet) ;
//   - les gains de caractéristiques achetés s'ajoutent aux valeurs du jeu (bonusStat) ;
//   - les talents dont l'effet a un point d'ancrage dans le jeu agissent (EFFETS) ; les autres sont appris et gardés,
//     mais signalés « effet à relier » : rien n'est présenté comme actif s'il ne l'est pas.
import * as M from './moteur.js';
import { BLESSURES_RACE, BLESSURES_VOCATION, DESTIN } from '../combat-regles.js';

// Profession de départ des classes existantes
export const CLASSE_METIER = { soldat: 'G-MER', brisefer: 'G-GAR', pretresse: 'L-NOV', sorcier: 'L-OCC' };
// Caractéristique du jeu ← caractéristique de carrière (et facteur : F et E sont sur 10 dans les carrières, sur 100 en jeu)
const VERS_JEU = { CC: ['CC', 1], CT: ['CT', 1], F: ['F', 10], E: ['E', 10], Ag: ['I', 1], Int: ['INT', 1], FM: ['FM', 1] };

// Gains : l'expérience de combat et de quête nourrit les deux monnaies, à parts égales (à équilibrer)
export const GAIN = { xp: 1, ps: 1, quete: [100, 100] };

export function progressionDe(ch) { if (ch.prog && M.CARRIERE[ch.prog.currentCareerId]) return ch.prog; const s = ch.stats || {};
  const race = /nain/i.test(ch.race || '') ? 'nain' : /elfe/i.test(ch.race || '') ? 'elfe' : /halfel/i.test(ch.race || '') ? 'halfelin' : 'humain', metier = CLASSE_METIER[ch.cls] || 'G-MER';
  if (ch.destin == null) ch.destin = DESTIN[race];
  const profil = { M: race === 'nain' ? 3 : 4, CC: s.CC ?? 30, CT: s.CT ?? 30, F: Math.max(1, Math.round((s.F ?? 30) / 10)), E: Math.max(1, Math.round((s.E ?? 30) / 10)), B: BLESSURES_RACE[race] + BLESSURES_VOCATION[metier[0]], I: s.Ag ?? 30, A: 1, DEX: s.Ag ?? 30, CD: 30, INT: s.Int ?? 30, CL: Math.round(((s.FM ?? 30) + 30) / 2), FM: s.FM ?? 30, SOC: 30 };
  ch.prog = M.creer(ch.name || 'compagnon', CLASSE_METIER[ch.cls] || 'G-MER', profil).progression; return ch.prog; }
// Ce que les gains achetés ajoutent à une caractéristique du jeu
export function bonusStat(ch, k) { const m = VERS_JEU[k], p = ch.prog; return m && p ? (p.advancementByStat[m[0]] || 0) * m[1] : 0; }
// Blessures maximales : celles du départ, celles achetées, et de rares bonus (acquis d'une ancienne partie)
export const blessuresMax = (ch) => { const p = progressionDe(ch); return (p.creationProfile.B || 6) + (p.advancementByStat.B || 0) + (p.bonusB || 0); };
// Cercle de magie accessible (−1 : aucun). En attendant le système de degrés (docs/systeme-magie.txt), il se déduit de la
// carrière : la profession fixe le plus haut cercle, le rang dans la branche de maîtrise dit lequel est atteint.
const DEGRE_METIER = { 'L-OCC': 0, 'L-SO1': 1, 'L-SO2': 2, 'L-MYS': 3, 'L-SO4': 4, 'L-NOV': 1, 'L-OFF': 3 }, RANG_DEGRE = [0, 5, 6, 8, 10];
export const RESERVE = [6, 12, 24, 40, 60];
export function cercleDe(ch) { const p = progressionDe(ch), arc = p.knowHowIds.includes('FORMATION_ARCANIQUE'), rel = p.knowHowIds.includes('FORMATION_RELIGIEUSE'); if (!arc && !rel) return ch.degreAcquis ?? -1;
  const r = Math.max(arc ? M.rang(p, 'L-MAG') : 0, rel ? M.rang(p, 'L-THE') : 0), max = DEGRE_METIER[p.currentCareerId] ?? 0; let d = 0; while (d < 4 && d < max && r >= RANG_DEGRE[d + 1]) d++; return Math.max(d, ch.degreAcquis ?? 0); }
export const vocationDe = (ch) => M.carriere(progressionDe(ch))?.vocationId; /* G guerrier, F forestier, R filou, L lettré */
export function gagner(ch, n) { const p = progressionDe(ch); M.recompenser(p, null, n * GAIN.xp, n * GAIN.ps); }
export function jalon(ch, id) { return M.recompenser(progressionDe(ch), id, GAIN.quete[0], GAIN.quete[1], true); }

// Talents dont l'effet est relié au jeu. ancrage : toucherMelee, toucherTir (points de pourcentage au toucher),
// degatsMelee (% de dégâts), defense (points retirés au toucher adverse), reduction (% de dégâts physiques reçus),
// prixAchat (% sur le prix d'achat chez un marchand) ; persuasion, marchandage, tromperie, intimidation, autorite (tests sociaux).
export const EFFETS = {
  'G-ARM-01': [{ ancrage: 'toucherMelee', v: 5 }], 'G-ARM-03': [{ ancrage: 'degatsMelee', v: 5 }], 'G-TIR-01': [{ ancrage: 'toucherTir', v: 5 }],
  'G-DEF-01': [{ ancrage: 'defense', v: 5 }], 'G-DEF-07': [{ ancrage: 'defense', v: 5 }, { ancrage: 'reduction', v: 5 }], 'R-RES-02': [{ ancrage: 'prixAchat', v: -5 }, { ancrage: 'marchandage', v: 5 }],
  // Interactions sociales (social.js) : points de pourcentage aux tests de conversation
  'R-TRO-01': [{ ancrage: 'tromperie', v: 5 }], 'R-TRO-03': [{ ancrage: 'persuasion', v: 5 }], 'R-TRO-06': [{ ancrage: 'tromperie', v: 5 }], 'R-TRO-10': [{ ancrage: 'tromperie', v: 10 }],
  'L-THE-03': [{ ancrage: 'persuasion', v: 5 }], 'L-THE-09': [{ ancrage: 'autorite', v: 10 }], 'G-TAC-05': [{ ancrage: 'autorite', v: 10 }, { ancrage: 'intimidation', v: 5 }], 'R-RES-10': [{ ancrage: 'marchandage', v: 5 }],
  // Terrain (competences-terrain.js) : perception et recherche (pp), portée de vue (%), danger (pp), fatigue de marche et de
  // météo (% en moins), bruit (% en moins), connaissances (pp), récolte et repos de camp. Valeurs du catalogue.
  'F-PIS-01': [{ ancrage: 'perception', v: 5 }], 'F-PIS-03': [{ ancrage: 'vue', v: 15 }], 'F-PIS-05': [{ ancrage: 'recherche', v: 10 }], 'F-PIS-06': [{ ancrage: 'danger', v: 10 }],
  'F-PIS-10': [{ ancrage: 'recherche', v: 10 }], 'F-SUR-01': [{ ancrage: 'cueillette', v: 1 }], 'F-SUR-06': [{ ancrage: 'fatigueMeteo', v: 20 }],
  'F-SUR-07': [{ ancrage: 'reposCamp', v: 1 }], 'F-MOB-01': [{ ancrage: 'fatigueMarche', v: 10 }], 'F-MOB-08': [{ ancrage: 'fatigueMarche', v: 15 }], 'F-MOB-06': [{ ancrage: 'bruitNature', v: 20 }],
  'R-FUR-03': [{ ancrage: 'bruit', v: 15 }], 'R-FUR-10': [{ ancrage: 'bruit', v: 10 }],
  'L-ERU-02': [{ ancrage: 'histoire', v: 10 }], 'L-ERU-05': [{ ancrage: 'archives', v: 10 }], 'L-ERU-08': [{ ancrage: 'ruines', v: 10 }],
};
export const relie = (talentId) => !!EFFETS[talentId];
export function effet(ch, ancrage) { const p = ch?.prog; if (!p) return 0; let v = 0; for (const id of p.learnedTalentIds) for (const e of EFFETS[id] || []) if (e.ancrage === ancrage) v += e.v; return ancrage === 'reduction' ? Math.min(50, v) : Math.max(-30, Math.min(ancrage === 'bruit' || ancrage === 'bruitNature' ? 40 : 30, v)); }
// Le meilleur de la compagnie, pour ce qui se négocie à plusieurs (prix marchands)
export const effetCompagnie = (party, ancrage) => party.reduce((b, c) => { const v = effet(c, ancrage); return Math.abs(v) > Math.abs(b) ? v : b; }, 0);

// --- Races ----------------------------------------------------------------------------------------------------------
// Profil de départ des quatre races (valeurs de notre adaptation, à équilibrer). La race compte pour la suite : un nain
// part plus solide et plus têtu, un elfe plus vif et plus fin d'esprit (ce qui rapproche des seuils de la haute magie),
// un halfelin plus adroit et plus avenant mais plus frêle.
export const RACES = {
  humain: { nom: 'Humain', nomF: 'Humaine', dit: 'Sans point faible ni point fort : tous les métiers lui vont.', profil: { M: 4, CC: 30, CT: 30, F: 3, E: 3, B: 6, I: 30, A: 1, DEX: 30, CD: 30, INT: 30, CL: 30, FM: 30, SOC: 30 }, h: 1.85 },
  nain: { nom: 'Nain', nomF: 'Naine', dit: 'Solide, têtu, bon combattant ; lent, peu agile et peu liant.', profil: { M: 3, CC: 40, CT: 25, F: 3, E: 4, B: 7, I: 20, A: 1, DEX: 25, CD: 40, INT: 30, CL: 40, FM: 40, SOC: 20 }, h: 1.45 },
  elfe: { nom: 'Elfe', nomF: 'Elfe', dit: 'Vif, précis, l\'esprit délié : le mieux armé pour la haute magie ; un peu moins résistant.', profil: { M: 5, CC: 35, CT: 40, F: 3, E: 3, B: 6, I: 50, A: 1, DEX: 40, CD: 35, INT: 40, CL: 35, FM: 40, SOC: 35 }, h: 1.95 },
  halfelin: { nom: 'Halfelin', nomF: 'Halfeline', dit: 'Adroit, bon tireur, avenant ; frêle et peu fait pour la mêlée.', profil: { M: 4, CC: 20, CT: 40, F: 2, E: 2, B: 5, I: 45, A: 1, DEX: 45, CD: 20, INT: 30, CL: 30, FM: 35, SOC: 45 }, h: 1.2 },
};
// Classe du moteur, équipement et allure d'un personnage créé par profession
const DEPART = { G: { cls: 'soldat', equip: { weapon: 'epee', ranged: null, armor: 'cuir', trinket: null } }, F: { cls: 'forestier', equip: { weapon: 'dague', ranged: 'arc', armor: 'cuir', trinket: null } },
  R: { cls: 'filou', equip: { weapon: 'dague', ranged: null, armor: 'cuir', trinket: null } }, L: { cls: 'lettre', equip: { weapon: 'baton', ranged: null, armor: 'robe', trinket: null } } };
const CLS_METIER = { 'L-OCC': 'sorcier', 'L-NOV': 'pretresse' };
// Un personnage neuf : race, profession initiale, nom. Ses caractéristiques de jeu viennent de son profil de race.
export function creerPersonnage(raceId, careerId, name) { const r = RACES[raceId] || RACES.humain, c = M.CARRIERE[careerId]; if (!c || c.tier !== 'I') return null; const d = DEPART[c.vocationId], p = { ...r.profil, B: r.profil.B + BLESSURES_VOCATION[c.vocationId] }; /* un point de Blessure de plus pour qui vit des armes ou des bois */
  const cls = CLS_METIER[careerId] || (c.vocationId === 'G' && raceId === 'nain' ? 'brisefer' : d.cls), equip = { ...d.equip }; if (cls === 'brisefer') equip.weapon = 'hache'; if (cls === 'pretresse') { equip.weapon = 'marteau'; equip.armor = 'cuir'; }
  const teint = { humain: '#e0b090', nain: '#d8a080', elfe: '#f0d8c0', halfelin: '#e8b898' }[raceId] || '#e0b090', corps = { G: '#7a3a30', F: '#3f7a30', R: '#8a6a2a', L: '#3f5a78' }[c.vocationId];
  const ch = { name: String(name || '').trim().slice(0, 18) || 'Voyageur', cls, race: r.nom, raceId, stats: { CC: p.CC, CT: p.CT, F: p.F * 10, E: p.E * 10, Ag: p.I, Int: p.INT, FM: p.FM }, equip,
    face: { skin: teint, hair: raceId === 'elfe' ? '#e8dca0' : raceId === 'nain' ? '#8a4a18' : '#5a3a20', ...(raceId === 'nain' ? { beard: '#8a4a18' } : {}), ...(c.vocationId === 'G' ? { hat: 'helm' } : c.vocationId === 'L' ? {} : { hat: 'hood', hatColor: corps }), ...(raceId === 'elfe' ? { long: true } : {}), body: corps }, level: 1, xp: 0, rec: 0, destin: DESTIN[raceId] ?? 2, blessures: [] };
  if (!['sorcier', 'pretresse'].includes(cls)) ch.spells = []; ch.prog = M.creer(ch.name, careerId, p).progression; return ch; }

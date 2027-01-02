// Fatigue : deux réserves par personnage, de 0 (à bout) à 100 (frais). Règles pures.
//  - le souffle : course, sprint, combat ; il revient en quelques minutes de repos ;
//  - l'endurance : la route, les longues journées, les mauvaises nuits ; elle ne revient qu'avec le sommeil.
// Le joueur gère une expédition, pas des jauges : on lui montre un état, et la marche normale reste confortable.
export const ETATS = [
  { id: 'repose', nom: 'Reposé', seuil: 90, mouvement: 1, toucher: 0, effort: true },
  { id: 'en_forme', nom: 'En forme', seuil: 68, mouvement: 1, toucher: 0, effort: true },
  { id: 'fatigue', nom: 'Fatigué', seuil: 42, mouvement: 0.9, toucher: 0, effort: true },
  { id: 'tres_fatigue', nom: 'Très fatigué', seuil: 20, mouvement: 0.75, toucher: -5, effort: true },
  { id: 'epuise', nom: 'Épuisé', seuil: 0, mouvement: 0.55, toucher: -10, effort: false }, /* plus de course ni de sprint */
];
export const etatDe = (endurance) => ETATS.find((e) => endurance >= e.seuil) || ETATS[ETATS.length - 1];
export const creerFatigue = () => ({ s: 100, e: 100 });
export const fatigueDe = (c) => { if (!c.fat || !Number.isFinite(c.fat.s) || !Number.isFinite(c.fat.e)) c.fat = creerFatigue(); return c.fat; }; /* une partie d'avant la fatigue : chacun repart frais */
// parKm : points d'endurance par kilomètre en plaine, à la marche normale, pour un personnage ordinaire (30 km font une
// journée qui laisse « fatigué ») ; parHeure : ce que coûte une heure de veille, même sans marcher.
export const REGLES_FATIGUE = { parKm: 1.2, parHeure: 1, souffle: { repos: 6, marche: 2.2, prudente: 3.5, combat: 2.5 }, repas: { parJour: 2, ecart: 180 /* minutes entre deux pauses repas */ }, halte: { minutes: 10 }, forcer: 0.5 /* ce que coûte de suivre un groupe plus rapide que soi, par part de Mouvement manquante */, facteur: { min: 0.6, max: 2, parEndurance: 0.1, blessures: 0.35, intemperie: 0.12, froid: 0.15, chaleur: 0.15, vent: 0.06, faim: 0.25, nain: -0.1, voyage: -0.1 } };
// Ce qui rend la route plus ou moins dure à quelqu'un. c : { E (0 à 100), race, charge (ce que son fardeau ajoute : voir
// charge.js — l'armure y pèse son poids), blessures (part de Blessures perdues, 0 à 1), voyage (sait voyager), M et
// Mgroupe (qui marche plus vite que son Mouvement naturel se fatigue davantage) } ; ctx : { pluie, froid, faim,
// voyage : le bonus de la carte de bivouac du jour, { endurance: part en moins } }
export function facteurPersonnel(c = {}, ctx = {}) { const F = REGLES_FATIGUE.facteur; let f = 1 + (3 - (c.E ?? 30) / 10) * F.parEndurance + (c.charge || 0) + (c.M && c.Mgroupe > c.M ? (c.Mgroupe - c.M) / c.M * REGLES_FATIGUE.forcer : 0) + (c.blessures || 0) * F.blessures + (ctx.pluie ? F.intemperie : 0) + (ctx.froid ? F.froid : 0) + (ctx.chaleur ? F.chaleur : 0) + (ctx.vent ? F.vent : 0) + (ctx.faim ? F.faim : 0); if (String(c.race || '').toLowerCase().startsWith('nain')) f += F.nain; if (c.voyage) f += F.voyage; if (ctx.voyage?.endurance) f *= 1 - Math.min(0.25, ctx.voyage.endurance); return Math.max(F.min, Math.min(F.max, +f.toFixed(3))); }
// Marcher : metres parcourus, terrain et allure (deplacement.js), secondes écoulées
export function marcher(fat, { metres = 0, secondes = 0, terrain = { fatigue: 1 }, allure = { fatigue: 1, souffle: 0 }, facteur = 1 }) { const R = REGLES_FATIGUE;
  fat.e = Math.max(0, fat.e - metres / 1000 * R.parKm * terrain.fatigue * allure.fatigue * facteur);
  if (allure.souffle > 0 && metres > 0) fat.s = Math.max(0, fat.s - allure.souffle * facteur * secondes); else fat.s = Math.min(100, fat.s + (metres > 0 ? (allure.vitesse < 1 ? R.souffle.prudente : R.souffle.marche) : R.souffle.repos) * secondes);
  return fat; }
// Veiller : le temps qui passe sans dormir
export function veiller(fat, heures, facteur = 1) { fat.e = Math.max(0, fat.e - heures * REGLES_FATIGUE.parHeure * Math.max(0.8, Math.min(1.3, facteur))); return fat; }
// Un effort de combat (un coup porté, une charge) prend au souffle, jamais à tout le reste
export function effort(fat, points = REGLES_FATIGUE.souffle.combat, facteur = 1) { fat.s = Math.max(0, fat.s - points * facteur); return fat; }
// Peut-on courir ou sprinter ? Il faut du souffle, et ne pas être épuisé
export const peutForcer = (fat) => fat.s > 3 && etatDe(fat.e).effort;
// Repos : ce que rend chaque manière de s'arrêter. endurance : points rendus (une nuit), plafond : jusqu'où ce repos peut
// remettre quelqu'un ; souffle : rendu d'un coup.
export const REPOS = {
  halte: { nom: 'courte halte', endurance: 0, plafond: 100, souffle: 100 },
  repas: { nom: 'pause repas', endurance: 8, plafond: 80, souffle: 100 },
  bivouac_sommaire: { nom: 'bivouac sommaire', endurance: 40, plafond: 75, souffle: 100 },
  bivouac: { nom: 'bivouac', endurance: 60, plafond: 88, souffle: 100 },
  campement: { nom: 'campement aménagé', endurance: 75, plafond: 95, souffle: 100 },
  grange: { nom: 'étable ou grange', endurance: 65, plafond: 90, souffle: 100 },
  salle_commune: { nom: 'salle commune, dortoir', endurance: 78, plafond: 95, souffle: 100 }, /* un banc, du bruit : on dort, sans plus */
  auberge: { nom: 'auberge', endurance: 90, plafond: 100, souffle: 100 },
  chambre: { nom: 'chambre confortable', endurance: 100, plafond: 100, souffle: 100 },
  diligence: { nom: 'diligence', endurance: 4, plafond: 70, souffle: 100, parHeure: true },
  bateau: { nom: 'bateau', endurance: 6, plafond: 80, souffle: 100, parHeure: true },
};
// o : { heures (pour diligence et bateau), nourri, mauvaise (nuit troublée : attaque, pluie sans abri) }
export function reposer(fat, type, o = {}) { const P = REPOS[type] || REPOS.halte; let gain = (P.parHeure ? P.endurance * (o.heures ?? 1) : P.endurance) + (P.parHeure || !P.endurance ? 0 : Math.min(15, o.plus || 0)); /* plus : ce qu'une carte de bivouac ajoute à la nuit */ if (o.nourri === false) gain *= 0.6; if (o.mauvaise) gain *= 0.6; if (fat.e < P.plafond) fat.e = Math.min(P.plafond, fat.e + gain); fat.s = Math.max(fat.s, P.souffle); return fat; }
// Une pause repas ne se répète pas à l'infini : deux par jour au plus, espacées. J : { jour, n, dernier } (tenu par l'appelant)
export function peutManger(J, maintenant) { const R = REGLES_FATIGUE.repas, jour = Math.floor(maintenant / 1440); if (!J || J.jour !== jour) return { ok: true }; if (J.n >= R.parJour) return { ok: false, dit: 'On a déjà fait ses pauses repas aujourd’hui : il faut dormir pour aller plus loin.' }; if (maintenant - J.dernier < R.ecart) return { ok: false, dit: 'On sort à peine de table.' }; return { ok: true }; }
export function noterRepas(J, maintenant) { const jour = Math.floor(maintenant / 1440); return !J || J.jour !== jour ? { jour, n: 1, dernier: maintenant } : { jour, n: J.n + 1, dernier: maintenant }; }
// Le bivouac dit comment on a dormi : la note du site (0 à 4) et ce qui s'est passé
export const reposDeBivouac = (note, abri) => (abri ? 'grange' : note >= 3 ? 'campement' : note >= 2 ? 'bivouac' : 'bivouac_sommaire');
// Ce que la fatigue du groupe retire à sa marche : la moyenne de ses membres valides
export const malusGroupe = (fats) => (fats.length ? fats.reduce((a, f) => a + etatDe(f.e).mouvement, 0) / fats.length : 1);
// Ce qu'un compagnon dit quand son état change (pour le journal)
export const REMARQUES = { fatigue: ['commence à traîner la jambe', 'souffle un peu fort', 'ne dirait pas non à une halte'], tres_fatigue: ['n’avance plus que par habitude', 'trébuche sur les ornières', 'demande où l’on dort ce soir'], epuise: ['ne tient plus debout', 'est à bout de forces', 'ne fera plus un pas de course'] };
export function remarque(nom, etat, graine = 0) { const L = REMARQUES[etat]; return L ? `${nom} ${L[Math.abs(Math.floor(graine)) % L.length]}.` : null; }

// --- Fatigue en combat : le même souffle et la même endurance qu'en voyage. Chaque coup prend au souffle ; tant que le
// combat dure le souffle revient mal ; à court de souffle on frappe moins juste et moins vite ; un long combat use.
// Les ennemis y sont soumis aussi, sauf ceux qui ne respirent pas.
export const COMBAT_FATIGUE = {
  essouffle: 25 /* en dessous : essoufflé */, malus: -10 /* au toucher */, cadence: 1.35 /* temps entre deux coups */,
  recuperation: 0.1 /* part du souffle qui revient tant qu'un ennemi vous presse : à peu près rien */,
  cout: { melee: REGLES_FATIGUE.souffle.combat, tir: 1.2, sort: 2, monstre: 3.5 }, charge: { leger: 1, charge: 1.3, surcharge: 1.7 } /* on se bat mal avec son barda */,
  usure: { coups: 10, endurance: 1 } /* tous les dix coups, un point d'endurance : un long combat fatigue pour la journée */,
  repos: 4 /* souffle rendu par seconde à un ennemi qui ne frappe pas */,
  infatigables: /squelette|zombie|spectre|revenant|fantome|demon|golem|esprit/, /* la goule est une nécrophage vivante : elle s'essouffle */
};
export const essouffle = (fat) => fat.s < COMBAT_FATIGUE.essouffle;
// Un coup porté, un trait tiré, un sort lancé. charge : 'leger' | 'charge' | 'surcharge' (charge.js). Rend l'état après le coup.
export function coupPorte(fat, type = 'melee', charge = 'leger') { const C = COMBAT_FATIGUE; effort(fat, (C.cout[type] ?? C.cout.melee) * (C.charge[charge] ?? 1)); fat.coups = (fat.coups || 0) + 1; if (fat.coups % C.usure.coups === 0) fat.e = Math.max(0, fat.e - C.usure.endurance); return { essouffle: essouffle(fat), use: fat.coups % C.usure.coups === 0 }; }
// Ce que l'essoufflement coûte : au toucher et à la cadence
export const malusSouffle = (fat) => (essouffle(fat) ? { toucher: COMBAT_FATIGUE.malus, cadence: COMBAT_FATIGUE.cadence } : { toucher: 0, cadence: 1 });
// En plein combat le souffle revient mal : de ce qu'il aurait repris (avant → après), on ne garde qu'une part
export function souffleSousPression(fat, avant) { if (fat.s > avant) fat.s = avant + (fat.s - avant) * COMBAT_FATIGUE.recuperation; return fat; }
// Les ennemis : même règle, sans la charge ; ceux qui ne respirent pas ne se fatiguent jamais
export const infatigable = (type, def = {}) => !!def.undead || !!def.demon /* une manifestation ne se fatigue pas, quel que soit son nom */ || COMBAT_FATIGUE.infatigables.test(String(type));
export function fatigueMonstre(m) { return (m.fat ||= { s: 100, e: 100 }); }
export function reposMonstre(m, secondes) { if (m.fat && m.fat.s < 100) m.fat.s = Math.min(100, m.fat.s + COMBAT_FATIGUE.repos * secondes); }

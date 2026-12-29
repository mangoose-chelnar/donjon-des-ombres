// Règles de combat à l'échelle des Blessures. Pas de niveaux : un personnage vaut par ses caractéristiques, son métier,
// ses talents, son équipement et sa magie. La réserve de vie est la caractéristique Blessures (B), petite et qui grandit
// peu ; l'Endurance réduit les dégâts au lieu de gonfler la vie.
//
//   Dégâts d'un coup = max(0, F + 1D6 + Mod − E − PA)
//     F : Force de l'attaquant (1 à 10) ; Mod : arme et talents ; E : Endurance de la cible ; PA : points d'armure.
//   Tir : la Force effective de l'arme remplace celle du tireur.
//   Magie : dégâts propres au sort, ramenés à l'échelle des Blessures ; ni l'Endurance ni l'armure ne les réduisent.
//
// Module pur (aucun accès au jeu) : le jeu et l'outil d'équilibrage (tools/equilibre-combat.mjs) appliquent les mêmes règles.

// Ce que valaient les anciens nombres : les dégâts de sort et les soins sont ramenés à l'échelle des Blessures
export const ECHELLE = { sort: 3, soin: 4 };
export const enB = (n, div) => Math.max(1, Math.round(n / div));

export const d6 = (rnd = Math.random) => 1 + Math.floor(rnd() * 6);
// Dé de dégâts : un 6 se relance et s'ajoute (deux fois au plus). C'est ce qui garde dangereux un adversaire ordinaire,
// même face à une Endurance et une armure qui absorbent d'habitude tous ses coups.
export function deDegats(rnd = Math.random) { let r = d6(rnd), n = 0; while (r % 6 === 0 && n++ < 2) r += d6(rnd); return r; }
// Débordement : à plusieurs contre un, on touche plus souvent (+5 par assaillant en plus, au plus +20) et on frappe
// mieux (+1 de dégâts à quatre et plus).
export const debordement = (n) => ({ toucher: Math.min(20, 5 * Math.max(0, n - 1)), degats: n >= 4 ? 1 : 0 });
export function degats(F, mod, E, PA, de) { return Math.max(0, F + de + mod - E - PA); }

// Profil d'un monstre à l'échelle des Blessures, tiré de son ancienne fiche (points de vie, dégâts, armure) quand il
// n'en a pas de propre. Les gros restent gros, mais sans sac de points de vie : un troll a 25 Blessures, pas 120.
export function profilMonstre(def) { const moy = (def.dmg[0] + def.dmg[1]) / 2, hp = def.hp;
  return { B: def.B ?? (hp <= 30 ? Math.max(2, Math.round(hp / 3) + 1) : Math.round(11 + (hp - 30) / 8)), F: def.F ?? Math.max(1, Math.round(Math.pow(moy, 0.72))),
    E: def.E ?? (hp < 10 ? 2 : Math.min(7, 3 + Math.floor(hp / 45))), PA: def.PA ?? (def.armor >= 3 ? 2 : def.armor >= 1 ? 1 : 0) }; }
// Chance qu'un monstre touche : son adresse (ancienne précision − 20), moins le tiers de l'initiative du héros et ses défenses
export const toucherMonstre = (acc, agilite, defense = 0, gene = 0) => Math.max(10, Math.min(90, acc - 20 - agilite / 3 - defense - gene));

// --- Blessures critiques -------------------------------------------------------------------------------------------
// Tomber à zéro Blessure ne tue pas d'office. On tire la gravité : 1D100 + 10 par point de dégâts en trop + 10 par
// blessure déjà portée. Chaque gravité a des suites concrètes ; la mort se rachète par un point de Destin.
export const GRAVITES = [
  { id: 'mineure', max: 35, nom: 'Blessure mineure', texte: 'la douleur gêne ses gestes', debout: true, malus: 5, repos: 1 },
  { id: 'moderee', max: 60, nom: 'Blessure sérieuse', texte: 'il saigne et faiblit', debout: true, malus: 10, repos: 1 },
  { id: 'grave', max: 80, nom: 'Blessure grave', texte: 'un membre ne répond plus', debout: false, malus: 20, repos: 3 },
  { id: 'tres_grave', max: 95, nom: 'Blessure très grave', texte: 'il perd connaissance et se vide de son sang', debout: false, malus: 20, repos: 4, hemorragie: 90 },
  { id: 'mortelle', max: Infinity, nom: 'Blessure mortelle', texte: 'le coup est mortel', debout: false, malus: 20, repos: 5, mortelle: true },
];
export function gravite(d100, exces, dejaBlesse) { const v = d100 + 10 * exces + 10 * dejaBlesse; return GRAVITES.find((g) => v <= g.max); }
// Points de Destin au départ, par race
export const DESTIN = { humain: 2, nain: 2, elfe: 1, halfelin: 3 };

// Blessures de départ : la race, plus un point pour ceux dont le métier est de se battre ou de courir les bois
export const BLESSURES_RACE = { humain: 6, nain: 7, elfe: 6, halfelin: 5 }, BLESSURES_VOCATION = { G: 1, F: 1, R: 0, L: 0 };

// Indice de puissance : pour régler les rencontres, jamais pour donner un bonus. Somme des gains de caractéristiques
// (en pas), des rangs de talents, de trois points par cercle de magie et de la valeur de l'équipement.
export function indice({ gains = 0, rangs = 0, cercle = 0, arme = 0, armure = 0 }) { return gains + rangs + 3 * Math.max(0, cercle) + Math.max(0, arme + 2) + 2 * armure; }

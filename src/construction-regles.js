// Règles communes de la construction, sans rendu : la palette des matériaux et les états d'un bâtiment.
// Une couleur par matériau, pour tout le jeu. Les recettes désignent un matériau par son nom, jamais par une couleur.
export const MATERIAUX = {
  /* ateliers, souterrains, ouvrages nains */ bois: 0x65462f, clair: 0xa78354, fer: 0x595c5d, pierre: 0x77736a, toile: 0xc2ad83, cuir: 0x78523e, rouge: 0x78443e, vert: 0x52654a, or: 0xb69b58, grain: 0xc7a05f, noir: 0x322d29, feu: 0xe37c32, papier: 0xd9c8a4, eau: 0x46656a,
  /* couvertures */ chaume: 0xa08a52, bardeau: 0x5c4632, lauze: 0x6c6e6c, roseau: 0x8a8250, roof: 0x594638,
  /* lieux remarquables : pierres pâles, cristaux, mousse */ pale: 0xb8ab94, violet: 0x9372be, metal: 0x57595c, moss: 0x68744a, tertre: 0x747c53, sombre: 0x4c4942,
  /* aménagements ruraux */ wood: 0x705038, stone: 0x88847b, plaster: 0xb1a28a, iron: 0x47494a, dark: 0x29251f, earth: 0x796343, leaf: 0x596c35, crop: 0xb49b58,
};
export const palette = (...noms) => Object.fromEntries(noms.map((n) => { if (!(n in MATERIAUX)) throw new Error('matériau inconnu : ' + n); return [n, MATERIAUX[n]]; }));

// États d'un bâtiment, du mieux tenu au plus atteint. Un seul vocabulaire pour les villes, les villages et les sites isolés.
export const ETATS_BATI = ['entretenu', 'delabre', 'endommage', 'incendie', 'abandonne'];
export const REGLES_ETAT = { endommage: 0.4, incendie: 0.78 }; /* part de dégâts à partir de laquelle l'état change */
export function etatBati({ degats = 0, brule = false, abandonne = false, delabre = false } = {}) { return brule || degats >= REGLES_ETAT.incendie ? 'incendie' : degats >= REGLES_ETAT.endommage ? 'endommage' : abandonne ? 'abandonne' : delabre ? 'delabre' : 'entretenu'; }
// L'état d'un bâtiment d'après ce que le monde sait déjà : les dégâts du lieu lui-même (raids), et ceux de la localité dont
// il dépend, sa pénurie. Aucun entretien n'est simulé maison par maison.
export const REGLES_DECLIN = { delabre: { degats: 0.06, degatsLocalite: 0.15, penurie: 7 }, abandonne: { degatsLocalite: 0.5, penurie: 30 } }; /* dégâts (0 à 1), jours de pénurie */
export function etatDepuisDonnees({ degats = 0, degatsLocalite = 0, penurie = 0 } = {}) { const D = REGLES_DECLIN; return etatBati({ degats, abandonne: degatsLocalite >= D.abandonne.degatsLocalite || penurie >= D.abandonne.penurie, delabre: degats >= D.delabre.degats || degatsLocalite >= D.delabre.degatsLocalite || penurie >= D.delabre.penurie }); }
// Ce que chaque état change à l'œil : le toit, les débris, la teinte calcinée, les volets clos
export function aspectEtat(etat) { return { toit: etat !== 'incendie', debris: etat === 'endommage' || etat === 'incendie', calcine: etat === 'incendie', clos: etat === 'abandonne' || etat === 'delabre' }; }

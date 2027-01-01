// Compétences sociales : les noms sous lesquels le joueur lit ses chances en conversation (Charme, Intimidation,
// Marchandage, Commérage, Commandement…). Aucune compétence nouvelle n'est achetée ni stockée : chacune regroupe ce que
// le catalogue des carrières donne déjà — une caractéristique réellement acquise, les talents d'un ancrage (EFFETS de
// carrieres/jeu.js) et des savoir-faire permanents. Les PNJ s'y opposent avec leurs propres compétences, tirées de leur
// caractère (pnj-initiative.js) et de leur métier. Le moteur résout ; ce module ne fait que nommer et doser.
//
// Degrés : six nuances de réussite et d'échec, calculées sur la marge du jet (d100 sous la chance). Les quatre issues
// du lot 4 (nette, réussite, partielle, échec) en restent la lecture courte : aucune règle existante ne change.

// Chaque acte social se joue avec une compétence de la compagnie, et le PNJ y répond avec une des siennes (ou rien)
export const COMPETENCES_SOCIALES = {
  charme: { nom: 'Charme', actes: ['persuader', 'rassurer', 'mentir', 'engager'], usage: 'convaincre, rassurer, mentir, donner sa parole' },
  marchandage: { nom: 'Marchandage', actes: ['marchander', 'compromis'], usage: 'discuter un prix, une récompense, un accommodement' },
  intimidation: { nom: 'Intimidation', actes: ['intimider'], usage: 'faire pression, menacer' },
  corruption: { nom: 'Corruption', actes: ['corrompre'], usage: 'acheter une complaisance ou un silence' },
  commandement: { nom: 'Commandement', actes: ['autorite'], usage: 'en appeler à l’autorité, obtenir des hommes' },
  savoir: { nom: 'Savoir', actes: ['accuser'], usage: 'étayer une accusation par des preuves et des écrits' },
  commerage: { nom: 'Commérage', actes: [], usage: 'trouver qui d’autre sait (relance « Qui d’autre pourrait savoir ? »)' },
  intuition: { nom: 'Intuition', actes: [], usage: 'sentir si un PNJ retient ce qu’il sait ou n’en sait rien' },
};
export const competenceDeActe = (acte) => Object.keys(COMPETENCES_SOCIALES).find((k) => COMPETENCES_SOCIALES[k].actes.includes(acte)) || null;
export const nomCompetence = (acte) => COMPETENCES_SOCIALES[competenceDeActe(acte)]?.nom || null;

// Ce que le PNJ oppose, par acte : Calme face aux pressions, Intuition face aux ruses, Évaluation face aux prix.
// Le métier n'y ajoute rien pour l'instant : les poids sont ceux des règles V1 (un bonus par métier serait un rééquilibrage).
export const OPPOSITIONS = { // poids identiques aux règles V1 (aucun rééquilibrage sans décision explicite)
  intimider: { nom: 'Calme', trait: 'hardi', poids: 35, metiers: {} },
  persuader: { nom: 'Intuition', trait: 'prudent', poids: 15, metiers: {} },
  mentir: { nom: 'Intuition', trait: 'prudent', poids: 20, metiers: {} },
  marchander: { nom: 'Évaluation', trait: 'ambitieux', poids: 20, metiers: {} },
};
export function opposition(acte, traits = {}, role = '') {
  const O = OPPOSITIONS[acte]; if (!O) return null;
  const v = Math.round((traits[O.trait] ?? .5) * O.poids + (O.metiers[role] || 0));
  return { lib: O.nom + ' du PNJ', v: -v };
}

// Degrés de réussite et d'échec (marge = chance − d100)
export const DEGRES = {
  exceptionnelle: { lib: 'réussite exceptionnelle', issue: 'nette' },
  bonne: { lib: 'bonne réussite', issue: 'nette' },
  marginale: { lib: 'réussite de justesse', issue: 'reussite' },
  echec_marginal: { lib: 'échec de justesse', issue: 'partielle' },
  echec: { lib: 'échec', issue: 'echec' },
  catastrophe: { lib: 'échec catastrophique', issue: 'echec' },
};
export function degre(chance, d100) {
  const m = chance - d100;
  if (m >= 0) return m >= 40 || (d100 <= 3 && m >= 20) ? 'exceptionnelle' : m >= 20 ? 'bonne' : 'marginale'; // un 01-03 bien placé est exceptionnel
  return m >= -10 ? 'echec_marginal' : m <= -40 || d100 >= 98 ? 'catastrophe' : 'echec'; // un 98-00 raté est catastrophique
}
export const libelleDegre = (d) => DEGRES[d]?.lib || d;

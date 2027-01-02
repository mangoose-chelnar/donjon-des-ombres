import { progressionDe, effet } from './carrieres/jeu.js';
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
  charme: { nom: 'Charme', actes: ['persuader', 'rassurer', 'engager'], usage: 'sympathie, persuasion, parole donnée' },
  tromperie: { nom: 'Tromperie', actes: ['mentir'], usage: 'mensonges et ruses (talents de tromperie, comédie, couverture)' },
  marchandage: { nom: 'Marchandage', actes: ['marchander'], usage: 'prix, récompenses, contrats' },
  negociation: { nom: 'Négociation', actes: ['compromis'], usage: 'compromis et résolution des conflits' },
  intimidation: { nom: 'Intimidation', actes: ['intimider'], usage: 'menaces, pression' },
  corruption: { nom: 'Corruption', actes: ['corrompre'], usage: 'acheter une complaisance ou un silence' },
  commandement: { nom: 'Commandement', actes: ['autorite'], usage: 'en appeler à l’autorité, obtenir des hommes' },
  interrogatoire: { nom: 'Interrogatoire', actes: ['accuser'], usage: 'confronter un témoignage, preuve à l’appui' },
  savoir: { nom: 'Savoir', actes: [], usage: 'questions de spécialiste (médecine, histoire, théologie…) : relance « En connaisseur »' },
  commerage: { nom: 'Commérage', actes: [], usage: 'trouver qui d’autre sait (relance « Qui d’autre pourrait savoir ? »)' },
  intuition: { nom: 'Intuition', actes: [], usage: 'sentir si un PNJ retient ce qu’il sait ou n’en sait rien' },
  etiquette: { nom: 'Étiquette', actes: [], usage: 'le rang de l’orateur face à celui du PNJ (carrière), dans chaque acte' },
};
// Spécialités en conversation (B02.3) : ce que le catalogue des carrières donne déjà (savoir-faire permanents, talents
// reliés) ouvre une question de connaisseur sur les sujets du métier. Rien de neuf à acheter ; la liste des sujets
// relie chaque spécialité aux sujets existants du moteur de dialogue.
export const SPECIALITES = {
  medecine: { nom: 'médecine', savoirs: ['SOINS_BASE', 'DIAGNOSTIC_BASE'], talents: ['L-MED-01'], sujets: ['refugies', 'reconstruction'] },
  histoire: { nom: 'histoire', savoirs: ['LECTURE_BASE', 'ARCHIVES_BASE', 'RECHERCHE_BASE'], ancrages: ['histoire', 'archives', 'ruines'], sujets: ['lieux', 'traditions', 'souterrains', 'localite'] },
  theologie: { nom: 'théologie', savoirs: ['FORMATION_RELIGIEUSE', 'COMMANDEMENT_CULTE'], sujets: ['religion', 'traditions'] },
  magie: { nom: 'magie', savoirs: ['FORMATION_ARCANIQUE', 'ALCHIMIE_BASE', 'REACTIFS_BASE'], sujets: ['magie', 'souterrains'] },
  commerce: { nom: 'commerce', savoirs: ['COMMERCE_BASE', 'NEGOCIATION_BASE', 'GESTION_BASE'], sujets: ['commerce', 'convois', 'production'] },
  pistage: { nom: 'pistage', savoirs: ['PISTAGE_BASE', 'CHASSE_BASE', 'BESTIAIRE_BASE'], talents: ['F-PIS-04'], sujets: ['nature', 'signalements'] },
  survie: { nom: 'survie', savoirs: ['ORIENTATION_BASE', 'CAMP_BASE', 'RECOLTE_BASE'], sujets: ['routes', 'relief', 'orientation', 'sites_ruraux'] },
  artisanat: { nom: 'artisanat', savoirs: ['ATELIER_BASE', 'REPARATION_BASE', 'MATERIAUX_BASE'], sujets: ['artisanat', 'production', 'reconstruction'] },
  metallurgie: { nom: 'armes et métaux', savoirs: ['MATERIAUX_BASE', 'ARMES_COURANTES', 'ENTRETIEN_ARC'], sujets: ['artisanat', 'garnison'] },
  militaire: { nom: 'choses militaires', savoirs: ['PATROUILLE', 'COMMANDEMENT_UNITE', 'ORDRE_MARTIAL', 'FORMATION_MARTIALE', 'CONTRATS_MILITAIRES'], sujets: ['garnison', 'tactiques', 'securite'] },
  rues: { nom: 'la rue', savoirs: ['CONTACTS_BASE', 'CONTRATS_DISCRETS', 'ESCAMOTAGE_BASE', 'COMMÉRAGE_BASE'], sujets: ['rumeurs', 'relations_locales', 'reputation_locale'] },
  betes: { nom: 'bêtes', savoirs: ['DRESSAGE_BASE', 'SOINS_ANIMAUX_BASE', 'EQUITATION_BASE'], sujets: ['montures'] },
};
// Le connaisseur de la compagnie pour ce sujet : { nom, specialite } ou null (vivant, savoir-faire ou talent acquis)
export function specialisteDe(party, sujet) {
  for (const ch of party || []) { if (!ch || ch.mort || (ch.hp ?? 1) <= 0) continue; const p = progressionDe(ch), K = p.knowHowIds || [], T = p.learnedTalentIds || [];
    for (const S of Object.values(SPECIALITES)) if (S.sujets.includes(sujet) && (S.savoirs?.some((k) => K.includes(k)) || S.talents?.some((t) => T.includes(t)) || S.ancrages?.some((a) => effet(ch, a) > 0))) return { nom: ch.name, specialite: S.nom }; }
  return null;
}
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

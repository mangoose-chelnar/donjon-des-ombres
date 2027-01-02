// Les soldats de l'Empire : trente-deux archétypes, d'après le cahier des charges du lot A14. Données pures.
// Ce qui distingue l'Empire des factions monstrueuses : la discipline, les ordres, le moral collectif, la logistique.
// Le jeu en lit aujourd'hui : les modèles et les grades (composition des patrouilles et des détachements), le moral
// (sang-froid du moteur tactique), le tir, la fatigue des vivants. Les garnisons, patrouilles, montures et alertes sont dans
// garnisons.js et populations.js. Le reste — formations, ordres, logistique, solde, recrutement, désertion, sièges, soins,
// machines de guerre, infrastructures, événements — est enregistré ici pour les lots qui l'emploieront, sans moteur parallèle.
import { SOLDATS, HAUTEUR, PROVINCES } from './soldats.js';
export { PROVINCES };
// Emplois du temps par affectation, tranches de trois heures (0–3 h … 21–24 h) : 0 repos, 1 service, 2 service soutenu.
// Une alerte, un siège ou une mission prioritaire les interrompt.
export const HORAIRES = {
  garde_jour: [0, 0, 1, 2, 1, 2, 1, 0], garde_nuit: [2, 2, 1, 0, 0, 0, 1, 2], infanterie: [0, 0, 1, 2, 1, 2, 1, 0], eclaireur: [0, 1, 2, 2, 1, 2, 1, 0], cavalerie: [0, 0, 1, 2, 1, 2, 1, 0],
  artillerie: [0, 0, 1, 2, 1, 1, 1, 0], officier: [0, 0, 2, 2, 1, 2, 2, 1], pretre: [0, 1, 2, 1, 1, 1, 2, 1], repurgateur: [1, 0, 1, 1, 1, 2, 2, 2], campagne: [1, 1, 2, 2, 1, 2, 1, 1] };
export const TRANCHES = ['sommeil ou garde de nuit', 'surveillance, relève', 'réveil, repas, inspection', 'entraînement, patrouilles', 'repas, entretien, service', 'exercices, missions', 'retour, rapport, relève', 'repos ou garde de nuit'];
// cle : [n°, rôle, grade (0 troupe, 1 sous-officier, 2 officier, 3 commandant en chef), institution, affectation, agressivité, moral, discipline, tactique, [vision, ouïe, odorat, magie], monture, formation]
const T = {
  milicien: [1, 'défense locale', 0, 'milice', 'garde_jour', 40, 35, 40, 'défense', [65, 65, 20, 0], null, 'defense_de_porte'],
  garde: [2, 'surveillance des villes', 0, 'garde', 'garde_jour', 55, 65, 70, 'protection', [70, 70, 20, 0], null, 'defense_de_porte'],
  patrouilleur: [3, 'protection des voyageurs', 0, 'garde', 'garde_jour', 55, 65, 70, 'protection', [75, 70, 20, 0], 'cheval_voyage', 'escorte_de_convoi'],
  eclaireur: [4, 'reconnaissance', 0, 'armée', 'eclaireur', 45, 55, 60, 'reconnaissance et repli', [90, 85, 40, 0], null, 'tirailleurs'],
  archer: [5, 'pistage et tir', 0, 'armée', 'eclaireur', 50, 55, 55, 'tir et pistage', [90, 80, 45, 0], null, 'tirailleurs'],
  sergent_garde: [6, 'commandement local', 1, 'garde', 'garde_jour', 60, 75, 80, 'commandement', [75, 75, 20, 0], null, 'defense_de_porte'],
  lancier: [7, 'défense contre les charges', 0, 'armée', 'infanterie', 55, 70, 80, 'ligne', [70, 70, 20, 0], null, 'carre_defensif'],
  epeiste: [8, 'combat polyvalent', 0, 'armée', 'infanterie', 65, 70, 80, 'mêlée', [70, 70, 20, 0], null, 'ligne_d_infanterie'],
  hallebardier: [9, 'assaut, lutte contre les armures', 0, 'armée', 'infanterie', 75, 75, 85, 'assaut', [75, 70, 20, 0], null, 'ligne_d_infanterie'],
  joueur_epee: [10, 'infanterie lourde d’élite', 0, 'armée', 'infanterie', 85, 95, 95, 'percée', [70, 65, 20, 0], null, 'reserve'],
  arbaletrier: [11, 'tir à distance', 0, 'armée', 'infanterie', 45, 65, 80, 'tir protégé', [85, 65, 20, 0], null, 'ligne_de_tireurs'],
  arquebusier: [12, 'tir à poudre noire', 0, 'armée', 'infanterie', 50, 70, 85, 'tir coordonné', [80, 55, 25, 0], null, 'ligne_de_tireurs'],
  banniere: [13, 'soutien du moral', 1, 'armée', 'infanterie', 50, 90, 90, 'tenir l’étendard', [70, 70, 20, 0], null, 'ligne_d_infanterie'],
  musicien: [14, 'transmission des ordres', 0, 'armée', 'infanterie', 35, 70, 85, 'transmettre les ordres', [65, 85, 20, 0], null, 'ligne_d_infanterie'],
  sergent: [15, 'commandement d’escouade', 1, 'armée', 'officier', 70, 80, 90, 'commandement', [75, 75, 20, 0], null, 'ligne_d_infanterie'],
  officier: [16, 'commandement de compagnie', 2, 'armée', 'officier', 80, 90, 95, 'commandement', [80, 75, 20, 0], null, 'reserve'],
  pistolier: [17, 'harcèlement monté', 0, 'armée', 'cavalerie', 70, 65, 65, 'harcèlement', [80, 70, 20, 0], 'cheval_voyage', 'tirailleurs'],
  escorteur: [18, 'tir monté', 0, 'armée', 'cavalerie', 60, 70, 80, 'tir monté', [85, 70, 20, 0], 'cheval_voyage', 'escorte_de_convoi'],
  chevalier: [19, 'charge lourde', 1, 'ordre', 'cavalerie', 85, 90, 90, 'charge', [65, 60, 20, 0], 'destrier', 'coin_de_cavalerie'],
  reiksguard: [20, 'protection d’élite', 1, 'ordre', 'cavalerie', 90, 95, 98, 'protection', [70, 65, 20, 0], 'destrier', 'coin_de_cavalerie'],
  loup_blanc: [21, 'combat lourd monté', 1, 'ordre', 'cavalerie', 92, 92, 85, 'charge au marteau', [65, 65, 30, 0], 'destrier', 'coin_de_cavalerie'],
  demigriffon: [22, 'cavalerie monstrueuse', 1, 'ordre', 'cavalerie', 90, 92, 90, 'charge monstrueuse', [70, 65, 20, 0], 'demi-griffon', 'coin_de_cavalerie'],
  ingenieur: [23, 'soutien technique', 0, 'ingénieurs', 'artillerie', 40, 60, 75, 'soutien', [80, 55, 30, 0], null, 'protection_de_l_artillerie'],
  maitre_ingenieur: [24, 'commandement de l’artillerie', 2, 'ingénieurs', 'artillerie', 45, 75, 85, 'diriger le tir', [90, 55, 30, 0], null, 'protection_de_l_artillerie'],
  servant: [25, 'service des machines', 0, 'ingénieurs', 'artillerie', 35, 55, 75, 'servir la pièce', [65, 45, 25, 0], null, 'protection_de_l_artillerie'],
  chirurgien: [26, 'soins', 0, 'armée', 'campagne', 10, 60, 70, 'soigner', [70, 65, 40, 0], null, 'reserve'],
  pretre_sigmar: [27, 'soutien sacré', 1, 'culte de Sigmar', 'pretre', 85, 95, 85, 'soutien sacré', [70, 70, 20, 60], null, 'ligne_d_infanterie'],
  repurgateur: [28, 'lutte contre la corruption', 1, 'répurgateurs', 'repurgateur', 80, 90, 80, 'menaces surnaturelles', [85, 80, 40, 70], null, 'tirailleurs'],
  sorcier: [29, 'soutien magique', 1, 'collèges de magie', 'campagne', 45, 70, 60, 'magie', [70, 65, 20, 100], null, 'reserve'],
  flagellant: [30, 'combattant fanatique', 0, 'dévots', 'campagne', 100, 100, 10, 'assaut', [55, 55, 20, 10], null, 'colonne_de_marche'],
  general: [31, 'commandement d’armée', 3, 'armée', 'officier', 75, 95, 98, 'coordination', [85, 80, 20, 0], 'destrier', 'reserve'],
  grand_maitre: [32, 'commandement chevaleresque', 3, 'ordre', 'officier', 90, 98, 98, 'commandement et charge', [75, 70, 20, 0], 'destrier', 'coin_de_cavalerie'],
};
export const ARCHETYPES = Object.fromEntries(Object.entries(T).map(([k, [numero, role, grade, institution, affectation, agressivite, moral, discipline, tactique, s, monture, formation]]) => [k, { cle: k, numero, nom: SOLDATS[k], role, grade, institution, affectation, cycle: HORAIRES[affectation], combat: { agressivite, moral, discipline, tactique, fuite: moral < 95, obeit: discipline >= 40 }, sens: { vision: s[0], ouie: s[1], odorat: s[2], magie: s[3] }, monture, formation, besoins: { nourriture: true, eau: true, sommeil: true, solde: institution !== 'dévots', entretien: true }, hauteur: HAUTEUR[k], modele: 'sd_' + k }]));
export const GRADES = ['troupe', 'sous-officier', 'officier', 'commandant en chef'];
export const HIERARCHIE = { chaine: ['general', 'officier', 'sergent', 'troupe'], ordres: ['grand_maitre', 'chevalier'], propres: { 'culte de Sigmar': 'sa hiérarchie religieuse', 'répurgateurs': 'leur ordre', 'collèges de magie': 'leur collège', 'ingénieurs': 'leur école' }, moral: ['chef', 'pertes', 'fatigue', 'ravitaillement', 'victoires', 'surnombre', 'terreur'] };
export const FORMATIONS = { ligne_d_infanterie: 'front continu', carre_defensif: 'contre la cavalerie', coin_de_cavalerie: 'charge', tirailleurs: 'ordre dispersé', colonne_de_marche: 'déplacement', ligne_de_tireurs: 'feu par rangs', escorte_de_convoi: 'autour des chariots', defense_de_porte: 'tenir un passage', reserve: 'en arrière, aux ordres', protection_de_l_artillerie: 'autour des pièces' };
export const GROUPES = { patrouille_municipale: [3, 6], patrouille_routiere: [4, 10], escorte_marchande: [4, 12], reconnaissance: [3, 8], garnison_de_village: [8, 20], fort: [30, 100], compagnie: [60, 150], cavalerie: [12, 40], batterie: [8, 24], armee_regionale: [300, 3000] }; /* effectifs simulés ; quarante créatures au plus sont montrées par zone */
export const INFRASTRUCTURES = ['caserne', 'tour de guet', 'forteresse', 'camp militaire', 'armurerie', 'écurie', 'arsenal', 'poudrière', 'infirmerie', 'terrain d’entraînement', 'poste de garde', 'quartier général', 'dépôt de ravitaillement'];
export const LOGISTIQUE = ['nourriture', 'eau', 'solde', 'armes', 'armures', 'munitions', 'poudre noire', 'fourrage', 'chevaux', 'médicaments', 'pièces détachées', 'recrues'];
export const MACHINES = { grand_canon: { servants: 3, portee: 'longue' }, mortier: { servants: 3, portee: 'courbe' }, canon_feu_d_enfer: { servants: 3, portee: 'moyenne' }, batterie_tonnerre_de_feu: { servants: 3, portee: 'longue' }, tank_a_vapeur: { servants: 1, portee: 'courte' }, chariot_de_ravitaillement: { servants: 2, portee: null } }; /* données seules : aucune machine n'existe en jeu */
export const EVENEMENTS = ['relève', 'patrouille', 'contrôle routier', 'escorte commerciale', 'entraînement', 'recrutement', 'mobilisation', 'convoi de ravitaillement', 'renfort de garnison', 'chasse aux brigands', 'expédition punitive', 'défense de village', 'chasse aux hommes-bêtes', 'purge de morts-vivants', 'intervention de répurgateurs', 'intervention religieuse', 'désertion', 'retraite', 'siège', 'démobilisation'];
// Attitude envers ce qu'un soldat rencontre : la suspicion n'est pas l'agression
export const RELATIONS = { voyageur_pacifique: 'neutralité', citoyen: 'accueil normal', recherche: 'interpellation', crime_observe: 'intervention', village_attaque: 'protection', morts_vivants: 'alerte', hommes_rats: 'intervention selon la menace', hommes_betes: 'défense', demons: 'alerte majeure', allie: 'assistance', ennemi: 'hostilité selon les ordres', reddition: 'arrestation possible' };
export const attitude = (quoi) => RELATIONS[quoi] || 'neutralité';
// Ce que le temps change au service (w : météo du lieu ; effets : effetsMeteo(w), tous deux du gestionnaire existant)
export function serviceParTemps(w, effets = {}) { if (!w || w.souterrain) return { patrouilles: 'maintenues', poudre: true, allure: 1, notes: [] }; const notes = [], tempete = w.vent?.force > 0.8, forte = w.precipitation > 0.6 && effets.pluie;
  if (forte) notes.push('visibilité réduite, poudre mouillée'); if (w.brouillard > 0.3) notes.push('surveillance renforcée'); if (effets.neige > 0) notes.push('marche ralentie'); if (w.gel) notes.push('ravitaillement difficile'); if (effets.chaleur) notes.push('fatigue, besoin d’eau'); if (tempete) notes.push('patrouilles non essentielles suspendues'); if (w.magie) notes.push('alerte'); if (effets.boue > 0.5) notes.push('cavalerie et artillerie ralenties');
  return { patrouilles: tempete ? 'suspendues sauf l’essentiel' : 'maintenues', poudre: !forte, allure: effets.allure ?? 1, alerte: !!w.magie, notes }; }
// Chaque soldat du bestiaire (imp_<clé>) relève d'un archétype
export const archetypeSoldat = (type) => (typeof type === 'string' && type.startsWith('imp_') ? ARCHETYPES[type.slice(4)] || null : null);
export const sangFroidSoldat = (type) => { const a = archetypeSoldat(type); return a ? +(1 - a.combat.moral / 100).toFixed(2) : null; };
export const activiteSoldat = (type, heure) => { const a = archetypeSoldat(type) || ARCHETYPES[type]; return a ? a.cycle[Math.floor((((heure % 24) + 24) % 24) / 3)] : null; };
// Monture d'une sortie montée, d'après son premier cavalier ; le demi-griffon n'a pas encore de modèle : son chevalier monte un destrier
export const montureDe = (cle) => { const m = ARCHETYPES[cle]?.monture; return !m ? null : m === 'demi-griffon' ? 'destrier' : m; };

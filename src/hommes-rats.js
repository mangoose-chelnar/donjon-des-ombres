// Les hommes-rats : seize archétypes, d'après le cahier des charges du lot A11. Données pures : rôle, clan, habitats,
// cycle d'activité, profil de combat (couardise, courage du nombre, fuite), sens, place dans la société et la hiérarchie.
// À l'opposé des morts-vivants : une société souterraine vivante, tenue par la peur et l'intérêt, qui ne se bat bien qu'en
// surnombre. Le jeu n'en lit pour l'instant que le cycle (portée de détection) ; la couardise passe déjà par le moteur
// tactique existant (combat-ia.js : profil « fragile » de tout ce qui s'appelle skaven). Le reste — société, rivalités de
// clans, raids, réserves — est enregistré pour les lots qui l'emploieront (A29 égouts, A32 cités, A33 occupants, A38 moral,
// A39 tactiques de faction, chantier B), sans moteur parallèle ici.
// Cycle en surface : 0 = terré, 1 = guet ou besogne, 2 = pleine activité ; tranches 0–3 h … 21–24 h. Sous terre ils sont
// chez eux : jamais terrés (au moins 1).
const NUIT = [2, 2, 1, 0, 0, 0, 1, 2], OMBRE = [2, 2, 0, 0, 0, 0, 2, 2], MEUTE = [2, 2, 1, 0, 0, 1, 2, 2];
const A = (nom, role, clan, priorite, habitats, cycle, combat, sens, societe) => ({ nom, role, clan, priorite, habitats, cycle, combat, sens, societe });
const C = (agressivite, coordination, fuite, tactique, couardise, nombre) => ({ agressivite, coordination, fuite, tactique, couardise /* 0 à 100 : part de sa volonté qui tient à la peur */, nombre /* rapport de force en dessous duquel il lâche pied */ });
const S = (vision, ouie, odorat, magie) => ({ vision, ouie, odorat, magie });
export const ARCHETYPES = {
  esclave: A('Esclave', 'infanterie sacrifiable', 'aucun', 'P0', ['egout', 'galerie', 'mine'], NUIT, C('faible', 'faible', 'fréquente', 'masse poussée en avant', 95, 2.5), S(40, 70, 80, 0), { fonction: 'travailleur', rang: 0 }),
  guerrier: A('Guerrier des clans', 'infanterie régulière', 'guerre', 'P0', ['terrier', 'galerie', 'egout'], NUIT, C('moyenne', 'moyenne', 'fréquente', 'surnombre', 75, 1.6), S(50, 75, 85, 0), { fonction: 'patrouille', rang: 1 }),
  vermine: A('Vermine de choc', 'infanterie lourde', 'guerre', 'P0', ['terrier', 'salle_du_conseil'], NUIT, C('forte', 'forte', 'rare', 'garde du chef, percée', 40, 0.9), S(55, 75, 85, 0), { fonction: 'élite', rang: 3 }),
  coureur: A('Coureur nocturne', 'éclaireur', 'ombres', 'P1', ['egout', 'surface_de_nuit'], OMBRE, C('faible', 'moyenne', 'fréquente', 'harcèlement à distance', 80, 1.8), S(70, 85, 85, 0), { fonction: 'éclaireur', rang: 1 }),
  egoutier: A('Coureur d’égout', 'infiltration', 'ombres', 'P1', ['egout', 'cave', 'ville'], OMBRE, C('moyenne', 'moyenne', 'fréquente', 'embuscade, coup dans le dos', 70, 1.4), S(70, 90, 90, 0), { fonction: 'infiltré', rang: 2 }),
  assassin: A('Assassin', 'élimination ciblée', 'ombres', 'P1', ['ville', 'egout'], OMBRE, C('forte', 'faible', 'oui, sa cible morte', 'une cible, puis la fuite', 45, 0.6), S(85, 90, 85, 10), { fonction: 'tueur', rang: 4 }),
  moine: A('Moine de la peste', 'fanatique', 'peste', 'P1', ['charnier', 'egout', 'terrier'], NUIT, C('très forte', 'faible', 'non', 'ruée', 10, 0.3), S(40, 60, 60, 10), { fonction: 'fanatique', rang: 2 }),
  encenseur: A('Encenseur à peste', 'infanterie spécialisée', 'peste', 'P3', ['charnier', 'terrier'], NUIT, C('très forte', 'faible', 'non', 'ruée, nuée empoisonnée', 10, 0.3), S(35, 55, 40, 10), { fonction: 'fanatique', rang: 3 }),
  maitre_meute: A('Maître de meute', 'contrôle des créatures', 'betes', 'P1', ['fosse', 'terrier'], MEUTE, C('moyenne', 'forte', 'fréquente', 'lâche ses bêtes, reste derrière', 70, 1.3), S(55, 75, 90, 0), { fonction: 'dresseur', rang: 2, mene: ['rat_geant', 'rat_ogre'] }),
  rat_geant: A('Rat géant', 'animal de meute', 'betes', 'P0', ['egout', 'cave', 'fosse'], MEUTE, C('forte', 'forte', 'oui, sans maître', 'meute', 60, 1.2), S(40, 85, 100, 0), { fonction: 'bête', rang: 0 }),
  rat_ogre: A('Rat-ogre', 'monstre lourd', 'betes', 'P0', ['fosse', 'terrier'], MEUTE, C('très forte', 'faible', 'rare', 'charge ; enragé sans maître', 20, 0.4), S(45, 65, 85, 0), { fonction: 'bête', rang: 0 }),
  technomage: A('Technomage', 'ingénierie et magie', 'machines', 'P2', ['atelier', 'terrier'], NUIT, C('moyenne', 'moyenne', 'fréquente', 'feu à distance, derrière les autres', 75, 1.5), S(55, 65, 70, 60), { fonction: 'artisan', rang: 4 }),
  tireur: A('Tireur au long fusil', 'tireur à longue distance', 'machines', 'P3', ['hauteur', 'terrier'], NUIT, C('faible', 'moyenne', 'fréquente', 'tir de loin, à couvert', 85, 1.6), S(90, 60, 70, 0), { fonction: 'spécialiste', rang: 2 }),
  mitrailleur: A('Servant de mitraille', 'soutien à distance', 'machines', 'P3', ['terrier', 'galerie'], NUIT, C('moyenne', 'moyenne', 'fréquente', 'tir de barrage', 80, 1.5), S(60, 55, 70, 0), { fonction: 'spécialiste', rang: 2 }),
  seigneur: A('Seigneur de guerre', 'commandement militaire', 'guerre', 'P2', ['salle_du_conseil', 'terrier'], NUIT, C('variable', 'très forte', 'oui, derrière ses gardes', 'commande de l’arrière, sacrifie les autres', 55, 1.1), S(60, 80, 85, 0), { fonction: 'chef', rang: 5, domine: ['vermine', 'guerrier', 'esclave'] }),
  prophete: A('Prophète gris', 'commandement magique', 'prophetes', 'P2', ['sanctuaire', 'salle_du_conseil'], NUIT, C('variable', 'très forte', 'oui', 'sorts, intrigue, fuite par un autre', 60, 1.2), S(60, 75, 80, 95), { fonction: 'chef', rang: 6, domine: ['seigneur', 'technomage', 'moine'] }),
};
// Les clans : ce qu'ils font, et de qui ils se méfient (tous, mais surtout ceux-là)
export const CLANS = {
  guerre: { nom: 'clans de guerre', metier: 'troupes, raids, esclaves', rivaux: ['guerre', 'machines'] },
  peste: { nom: 'clan de la peste', metier: 'maladies, fanatiques', rivaux: ['machines', 'prophetes'] },
  machines: { nom: 'clan des machines', metier: 'armes à malepierre, ingénierie', rivaux: ['peste', 'betes'] },
  ombres: { nom: 'clan des ombres', metier: 'espions, assassins', rivaux: ['prophetes'] },
  betes: { nom: 'clan des bêtes', metier: 'dressage, monstres', rivaux: ['machines'] },
  prophetes: { nom: 'prophètes gris', metier: 'magie, arbitrage, intrigue', rivaux: ['ombres', 'peste'] },
};
// On obéit à plus fort que soi, par peur ; on le remplace dès qu'on le peut.
export const HIERARCHIE = { principe: 'peur et intérêt', rangs: ['esclave', 'guerrier', 'vermine', 'seigneur', 'prophete'] };
// Chaque monstre du bestiaire relève d'un archétype
export const ARCHETYPE_DE = { skaven_esclave: 'esclave', skaven: 'guerrier', skaven_vermine: 'vermine', skaven_frondeur: 'coureur', skaven_egoutier: 'egoutier', skaven_assassin: 'assassin', skaven_moine: 'moine', skaven_encenseur: 'encenseur', skaven_maitre_meute: 'maitre_meute', rat: 'rat_geant', rat_ogre: 'rat_ogre', skaven_technomage: 'technomage', skaven_tireur: 'tireur', skaven_mitrailleur: 'mitrailleur', skaven_seigneur: 'seigneur', skaven_prophete: 'prophete' };
export const archetypeHommeRat = (type) => ARCHETYPES[ARCHETYPE_DE[type]] || null;
// Niveau d'activité (0, 1 ou 2) ; sous terre, au moins 1
export function activiteHommeRat(type, heure, sousTerre = false) { const a = archetypeHommeRat(type); if (!a) return null; const v = a.cycle[Math.floor((((heure % 24) + 24) % 24) / 3)]; return sousTerre ? Math.max(1, v) : v; }
export const PORTEE_ACTIVITE = [0.55, 0.9, 1.15];
export const porteeHommeRat = (type, heure, sousTerre = false) => { const v = activiteHommeRat(type, heure, sousTerre); return v == null ? 1 : PORTEE_ACTIVITE[v]; };
// Tient-il, à ce rapport de force (alliés en vue pour un ennemi) ? Donnée pour les lots de moral ; non branchée ici.
export const tientLeRang = (type, rapport) => { const a = archetypeHommeRat(type); return a ? rapport >= a.combat.nombre : true; };
export const sensDominant = (type) => { const a = archetypeHommeRat(type); return a ? Object.entries(a.sens).sort((x, y) => y[1] - x[1])[0][0] : null; };

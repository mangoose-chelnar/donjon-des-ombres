// Nature de chaque usage d'une compétence existante, pour la matrice (docs/matrice-competences.md). Ce registre ne crée
// rien : il classe ce que le code fait déjà, et le test de la matrice vérifie que chaque entrée est bien lue par le
// module nommé. Natures : passif (bonus permanent sur un test ou une règle), action (volontaire : le joueur choisit de
// faire), continu (s'applique de lui-même, en marchant ou en restant caché), bivouac (carte ou tâche de la nuit).
export const NATURES = { passif: 'passif', action: 'action volontaire', continu: 'effet continu', bivouac: 'bivouac' };
export const USAGES = [
  // Combat, commerce, soins (avant ce lot)
  { cle: 'toucherMelee', nature: 'passif', module: 'src/game.js', usage: 'toucher en mêlée' }, { cle: 'toucherTir', nature: 'passif', module: 'src/game.js', usage: 'toucher à distance' },
  { cle: 'degatsMelee', nature: 'passif', module: 'src/game.js', usage: 'dégâts en mêlée' }, { cle: 'defense', nature: 'passif', module: 'src/game.js', usage: 'esquive des coups' },
  { cle: 'reduction', nature: 'passif', module: 'src/game.js', usage: 'dégâts reçus' }, { cle: 'prixAchat', nature: 'passif', module: 'src/game.js', usage: 'prix chez les marchands' },
  { cle: 'L-MED-01', nature: 'action', module: 'src/medecine.js', usage: 'premiers soins' },
  // Conversation (lot 4)
  { cle: 'persuasion', nature: 'action', module: 'src/social.js', usage: 'persuader, rassurer, s’engager, accuser, compromis' }, { cle: 'marchandage', nature: 'action', module: 'src/social.js', usage: 'marchander' },
  { cle: 'tromperie', nature: 'action', module: 'src/social.js', usage: 'mentir, corrompre' }, { cle: 'intimidation', nature: 'action', module: 'src/social.js', usage: 'intimider' }, { cle: 'autorite', nature: 'action', module: 'src/social.js', usage: 'en appeler à l’autorité' },
  // Terrain et aventure (Compétences et aventure V1)
  { cle: 'vue', nature: 'continu', module: 'src/competences-terrain.js', usage: 'portée de découverte des lieux' }, { cle: 'perception', nature: 'continu', module: 'src/competences-terrain.js', usage: 'repérage à distance, lecture des lieux, retenue d’un PNJ' },
  { cle: 'recherche', nature: 'action', module: 'src/competences-terrain.js', usage: 'lecture des lieux et des traces' }, { cle: 'danger', nature: 'continu', module: 'src/game.js', usage: 'pièges sentis sous terre ; guet de la nuit' },
  { cle: 'fatigueMarche', nature: 'continu', module: 'src/competences-terrain.js', usage: 'fatigue de marche' }, { cle: 'fatigueMeteo', nature: 'continu', module: 'src/competences-terrain.js', usage: 'fatigue par mauvais temps' },
  { cle: 'bruit', nature: 'continu', module: 'src/competences-terrain.js', usage: 'portée de détection des monstres' }, { cle: 'bruitNature', nature: 'continu', module: 'src/competences-terrain.js', usage: 'idem, hors des bourgs' },
  { cle: 'histoire', nature: 'action', module: 'src/competences-terrain.js', usage: 'âge d’un lieu, ses habitants' }, { cle: 'ruines', nature: 'action', module: 'src/competences-terrain.js', usage: 'lieux anciens et ruines' }, { cle: 'archives', nature: 'action', module: 'src/competences-terrain.js', usage: 'âge d’un lieu' },
  { cle: 'cueillette', nature: 'bivouac', module: 'src/competences-terrain.js', usage: 'fourrage de la nuit' }, { cle: 'reposCamp', nature: 'bivouac', module: 'src/competences-terrain.js', usage: 'repos en camp naturel' },
  { cle: 'F-PIS-04', nature: 'action', module: 'src/competences-terrain.js', usage: 'lire les traces (lieux, carte « Pistes relevées »)' }, { cle: 'R-FUR-05', nature: 'action', module: 'src/competences-terrain.js', usage: 'repérer un second accès' },
  { cle: 'F-MOB-02', nature: 'action', module: 'src/competences-terrain.js', usage: 'repérer un second accès (escalade)' },
  { cle: 'PISTAGE_BASE', nature: 'bivouac', module: 'src/competences-terrain.js', usage: 'carte « Pistes relevées », traces, repérage' }, { cle: 'PIEGES_BASE', nature: 'bivouac', module: 'src/competences-terrain.js', usage: 'carte « Collets posés »' },
  { cle: 'CHASSE_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'lire les traces' }, { cle: 'RECOLTE_BASE', nature: 'bivouac', module: 'src/competences-terrain.js', usage: 'fourrage de la nuit' },
  { cle: 'CAMP_BASE', nature: 'bivouac', module: 'src/competences-terrain.js', usage: 'qualité du camp' }, { cle: 'MATERIAUX_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'facture d’un ouvrage' },
  { cle: 'ATELIER_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'facture d’un ouvrage' }, { cle: 'LECTURE_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'âge d’un lieu' },
  { cle: 'ARCHIVES_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'âge d’un lieu' }, { cle: 'RECHERCHE_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'âge d’un lieu' },
  { cle: 'ENQUETE_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'enquête de voisinage (relance « Qui d’autre ? »)' }, { cle: 'COMMÉRAGE_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'enquête de voisinage' },
  { cle: 'CONTACTS_BASE', nature: 'action', module: 'src/competences-terrain.js', usage: 'enquête de voisinage' },
  { cle: 'FORMATION_RELIGIEUSE', nature: 'bivouac', module: 'src/competences-terrain.js', usage: 'carte « Prière à Sigmar » ; reconnaître les habitants d’un souterrain' },
  { cle: 'FORMATION_ARCANIQUE', nature: 'bivouac', module: 'src/competences-terrain.js', usage: 'carte « Étude du grimoire » ; reconnaître les habitants d’un souterrain' },
  { cle: 'I', nature: 'action', module: 'src/competences-terrain.js', usage: 'perception : repérage, lectures, traces' }, { cle: 'INT', nature: 'action', module: 'src/competences-terrain.js', usage: 'érudition : âge, facture, habitants' },
];

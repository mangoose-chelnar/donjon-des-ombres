# Réseaux souterrains V1
73 liaisons déterministes, 94 sites déjà présents, six profils. La topologie seule est
générée à l'échelle provinciale, au plus deux seuils par site. Elle privilégie les
familles apparentées et plafonne les distances par profil. Les anciennes cartes gardent
leur forme, identifiants, portes, coffres et occupants ; seules une ou deux cases libres
du dernier niveau deviennent des seuils. Les mines civiles des dépendances restent isolées.

Chaque liaison bâtit à la demande une courte galerie 3D de 112 à 144 mètres de long avec
trois salles de garde, deux seuils réciproques, six ennemis persistants et le mobilier
Souterrains V3. Les longueurs géographiques (2,9 à 36,7 km) sont condensées : atteindre
l'autre extrémité ajoute au temps de jeu une durée calculée à 3,2 km/h et +25 % de détour.
Un retour à l'entrée ne paie pas ce supplément. Aucun prélèvement de rations spécifique.

- Le seuil conduit au dernier niveau du donjon opposé. Si jamais visité, la description
  V3 et la sortie de surface locale sont enregistrées avant d'y entrer.
- La sortie distante cherche un endroit libre autour du lieu ; si aucun dans 40 m,
  elle revient à l'arrivée de la localité. Elle ne modifie pas une sortie déjà enregistrée.
- Origine et nombre de traversées dans flags.reseauxSouterrains ; les morts de galerie
  restent dans flags.dead et ne sont pas effacés à l'auberge. La sauvegarde en galerie se
  recharge en générant la même zone. Le statut libre est dérivé des six occupants morts.
- Les voies de pierre sont occupées par des peaux-vertes, boyaux par des hommes-rats,
  passages funéraires par morts-vivants, failles par faune et passages secrets par brigands.
  Ce sont des garnisons hostiles statiques, pas une guerre autonome. Le statut change
  quand le joueur élimine les occupants. Aucun agent, population ou économie supplémentaire
  n'est simulé à l'échelle provinciale.
- Les dialogues peuvent suggérer une ancienne liaison mais ne dévoilent pas le débouché.
- Pas de carte souterraine provinciale, pas de cité habitée, pas de tunnels sous les châteaux
  intacts ni liaison avec les mines civiles, pas de reconquête ou guerres interfactions.

Tests : `npm run test:reseaux` (73 galeries, 188 plans anciens/nouveaux,
connexité, réciprocité, persistance, temps, occupation et dialogue).
`npm run test:reseaux-rendu` (18 scènes et 24 points d'arrivée). Pas de contrôle WebGL
ni de traversée manuelle en partie. Les décors restent non bloquants.

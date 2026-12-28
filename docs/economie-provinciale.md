# Économie provinciale expérimentale (v1)

Cette proposition ajoute une économie persistante au Stirland sans changer les poids neuronaux,
les sauvegardes des personnages ni les modèles 3D. Aucune dépendance.

## Dans le jeu

- Les marchés correspondent aux lieux de la province (y compris les lieux-dits, hors postes-frontières).
- Chaque jour simulé, sept stocks évoluent : céréales, farine, pain, viande, bois, minerai et outils.
- Les métiers de production sont représentés par des coefficients de capacité selon population, type du lieu et biome.
- Moulin : céréales → farine ; four : farine → pain ; forge : minerai et bois → outils.
- Les surplus alimentent les marchés déficitaires. Les convois portent des marchandises réservées, avancent sur le graphe routier, subissent des pertes abstraites et peuvent attendre une fermeture ou se dévier au prochain noeud.
- Les alertes et la sécurité des secteurs du gestionnaire de populations pondèrent le risque routier.
- Un raid réussi dans un secteur produit des pertes et des dégâts économiques dans un marché représentatif du secteur ; ce n'est pas encore une localisation précise du raid.
- La reconstruction consomme bois et outils.
- Les rations achetées auprès des six dialogues de base dépendent du stock et du prix du marché local ; le prix de référence reste celui du dialogue.
- Le journal (J) affiche les stocks et prix du lieu courant.
- L'économie est intégrée à la sauvegarde existante des populations. Une ancienne partie initialise une économie au jour actuel, sans réécrire son passé. Une nouvelle partie cesse d'utiliser l'ancien état.

## Vérifier hors jeu

`node tools/economie.mjs 90`

Vérifie les bilans de biens et de monnaie, les achats de ration, la reprise déterministe,
la restauration via savePopulations/initPopulations, et une simulation comparative avec fermeture
des routes d'un marché + raid fictif. La mesure inclut le moteur de populations.
Pour examiner en jeu dans les outils développeur : `window.__game.api.economie()`.

## Limites de conception
- Stocks en lots abstraits et prix en couronnes de jeu, paramètres à équilibrer.
- Les 4 saisons de 100 jours sont une approximation du calendrier ; production agricole saisonnière lissée (pas de culture individuelle).
- Graphe des liaisons existant, longueurs approximées par la distance de liaison pondérée par l'état routier. Voir l'extension v1.1 ci-dessous pour la représentation des convois sur les tracés courbes.
- Marché centralisé simplifié ; pas de revenus des ménages, salaires, banque, taxes ou commerce extérieur (les frais de transport sont comptabilisés séparément).
- Les prix des autres objets des boutiques restent fixes. La viande n'entre pas dans la couverture en céréales/pain.
- La population civile est fixe. Les recettes et capacités ne sont pas un modèle historique.
- Le serveur local n'est pas une architecture multijoueur : cette proposition utilise son mécanisme de sauvegarde déjà présent, sans prétendre empêcher des écritures concurrentes de plusieurs navigateurs.
- Nouveau module original CC0, compatible avec les dépendances existantes.

## Extension v1.1 : caravanes matérialisées

- Les convois existants sont projetés entre les ticks journaliers sur les polylignes routières réelles
  (les mêmes que le décor), en respectant le sens du trajet, les virages, les fermetures et les haltes.
  Les déplacements sont répartis de 6 h à 20 h ; en cas d'arrivée anticipée, le convoi attend le tick
  de déchargement. Le moteur économique reste seul à modifier la cargaison et les stocks.
- Un attelage procédural original (cheval articulé sommairement, deux roues animées, ridelles et
  marchandises) représente chaque convoi. Sept variantes de chargement, dimensionnées selon les lots.
- Un marchand et 0 à 3 gardes de caravane accompagnent le chariot. Le risque du trajet et la valeur
  de la cargaison déterminent le nombre de gardes à la formation ; la protection réduit le risque de
  perte de 12 % par garde (au maximum 36 %). Les primes de risque sont incluses dans le prix du transport
  existant ; pas de salaires indépendants ni de prélèvement dans les effectifs impériaux.
- Maximum six convois chargés autour de la compagnie ; création sous 380 m, retrait au-delà de
  500–520 m. Le décor ne modifie aucun registre économique. Les marchands itinérants aléatoires
  sont désactivés lorsque l'économie est active (paysans, colporteurs, pèlerins et patrouilleurs restent).
- Approcher puis appuyer sur E donne l'origine, la destination, la marchandise, sa quantité,
  l'escorte et l'état de déplacement. `window.__game.api.convois()` expose les convois visibles.

### Tests complémentaires
`node tools/convois.mjs` vérifie les sept variantes de géométrie Three.js, la rotation des roues,
les inversions de sens, les fermetures, les projections sur 25 vrais tracés, la création et le retrait
d'un convoi escorté dans une scène Three.js de test et la restauration de la sauvegarde. Le bilan
des stocks et de la monnaie est contrôlé à chaque tick. Les personnages sont remplacés par des acteurs
factices dans ce test ; le rendu WebGL du jeu complet n'a pas été vérifié.

Les positions utilisent les tracés réels, mais le coût et la durée des liaisons restent approximés.
La visibilité éloignée utilise un filtre de proximité de la corde (marge 8 km si la route n'a pas
encore été tracée), et des lacets très écartés pourraient donc être détectés tardivement.
Les chariots n'ont pas encore de collision physique, les gardes n'engagent pas de combat réel,
les patrouilles impériales ne se joignent pas automatiquement aux caravanes. L'escorte est une
protection statistique. Le commerce fluvial, les quêtes d'escorte et le commerce direct avec
les caravaniers restent à développer. Ce prototype ne change pas les réseaux neuronaux.

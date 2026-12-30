# Vie rurale V2

Extension de la densification (1 671 sites inchangés). Le simulateur
stratégique reste seul responsable des hordes, des pertes et des ordres.
Seuls les sites touchés ou visités par une patrouille ont un état dans
`populations.rural`; aucun foyer, marché, emploi ou stock supplémentaire.
Les vieilles sauvegardes n'ont pas besoin de migration.

## Raids
Une décision stratégique de raid peut être attribuée à une dépendance publique
du canton. Sélection déterministe, selon la faction, la proximité de la
position connue, les dégâts et les rondes récentes. Une partie reste urbaine.
Le groupe se dirige vers le raccord du site à cette occasion, avec le routeur
existant. La décision et le résultat restent abstraits : la destruction
n'attend pas l'arrivée visuelle du groupe. Pas de deuxième combat ni de
mortalité civile inventée. Les bâtiments sinistrés montrent des débris ;
les sites abandonnés perdent leurs toits et le représentant se réfugie au bourg.
Le joueur peut combattre la horde déjà existante, mais il n'y a pas encore
d'objectif interactif de défense ni de résolution du raid à la seconde.

## Economie
Le raid rural cible le marché de rattachement une seule fois (gravité réduite
0,035–0,12), ou conserve la cible urbaine précédente. Le moteur de stock
enregistre la perte et les réparations ordinaires consomment les matériaux.
Une fraction correspondante de la dégradation rurale se résorbe lorsque le
marché est réparé. L'ordre des étapes est corrigé : la journée militaire
résout ses raids avant la lecture des événements par l'économie.
Pas de marché ni de grand livre parallèle.

## Journées et patrouilles
Horaire calculé, non simulé individuellement : travail, repas, repos, marché
hebdomadaire, trajet local, réparation ou refuge. Logis sur place pour les
fermes/hameaux/bergeries/vergers/relais ; au bourg à moins de 2 km pour les
autres métiers, sinon chambrée. Un représentant est matérialisé près du
joueur ; jusqu'à six visiteurs de marché ou réfugiés dans le bourg parent.
Le trajet visible est limité au raccord du site, pas à tout le parcours
interurbain ; pas encore d'adresse de maison ou de transfert de foyer réel.
Les patrouilles existantes choisissent parfois un site le long de leur route
(les plus endommagés d'abord), insèrent un aller-retour sur son raccord et
enregistrent le passage. Pas d'effectifs militaires supplémentaires.
Les horaires ne tournent pas individuellement hors écran.

## Intérieurs
Chaque façade de logis générée par les recettes rurales reçoit une interaction
d'entrée. Les douze types de site utilisent un plan de logis/atelier de deux
pièces, avec meubles propres au métier et état sinistré. La mine a en plus
un accès à deux niveaux de galeries reliées, avec étais et rails décoratifs.
La mine active ne crée aucun monstre/coffre. Les profils génériques
`galeries_rats` (boyaux hostiles) et `galeries_naines` (pierre ouvragée,
civiles) sont réutilisables par le générateur de donjons, pas encore reliés
à un réseau souterrain dans le monde. Le mobilier provient des modèles déjà
présents dans le projet ; l'étaiement et les rails sont des formes originales.
Le représentant intérieur est choisi à l'entrée; pas de mouvement entre
zones intérieure/extérieure si le joueur attend à l'intérieur. Les coordonnées
de sortie et la graine sont conservées. Au rechargement avant disponibilité
du serveur, la dernière condition connue du site permet de construire le logis.

## Vérification
`npm run test:vie-rurale` : cible, dégâts, ledger, réparation, détour,
dialogue, horaires, entrées et 120 plans de galeries accessibles.
`npm run test:vie-rurale-province` : ordonnanceur réel, perte unique,
sauvegarde, marchés et filtres de visibilité.

`npm run test:vie-rurale-rendu` construit 12 scènes (10 logis, 2 galeries)
avec le véritable constructeur Three.js, ressources visuelles neutralisées.
Pas de validation graphique WebGL ni de performance en partie dans cet essai.

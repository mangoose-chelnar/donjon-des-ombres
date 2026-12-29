# Lieux remarquables — prototype v1

Catalogue de 300 sites fictifs originaux, à l'échelle physique du monde du jeu (1/2), sur la province existante. Ils ne sont pas ajoutés aux localités administratives, ni aux marchés ou aux routes de diligence.

## Explorer
Depuis une partie, ouvrir la carte (M) : une rumeur indique un site non découvert à moins de 12 km de la localité sélectionnée visitée, ou de la localité actuelle. Elle indique une direction et une distance arrondie, pas un trajet. En approchant à 45 m, le lieu apparaît sur la carte sous forme d'un losange violet. Une borne de pierre près des structures permet, avec E, de lire sa description et obtenir une seule fois 15 XP (35 pour les sites étranges). La découverte et l'étude sont sauvegardées dans les flags de la partie existante. Aucun téléport ni récompense illimitée.

## Générateur
`node tools/lieux-remarquables.mjs --verify` régénère les données en mémoire et compare au catalogue livré. `--write` réécrit le catalogue JavaScript ; `--json` exporte aussi un fichier JSON. `--seed=123` change les lieux : réservé à la préparation d'une nouvelle campagne (les identifiants de lieux connus ne migrent pas automatiquement). Le catalogue se charge comme donnée statique : aucune génération lourde lors du lancement du jeu.

La graine par défaut est 20261229. Les positions sont réparties dans des cellules de 96 m, suffisamment espacées, hors des zones habitées et des couronnes agricoles estimées. Les vraies routes, rivières, torrents et lacs, la pente et les biomes guident la sélection. Les quais sont des vestiges près de la berge, pas des ports fonctionnels. La région est approximée par une distance maximale aux localités de 18 km, faute de polygone administratif explicite. Le placement ne garantit donc pas une frontière politique exacte.

14 archétypes, dimensions et règles dans `src/lieux-remarquables-types.js`. Les maillages originaux sont générés en temps réel à partir de primitives Three.js dans `src/lieux-remarquables-modeles.js`. Chacun est centré dans une parcelle : chargement/déchargement au fur et à mesure du voyage, collisions simples et occultation horizontale, échantillonnage du vrai relief. La végétation naturelle est écartée sur l'emprise du site. Pas de nouveau téléchargement d'asset.

## Contrôles
`node tools/test-lieux-remarquables.mjs` contrôle les 300 géométries, points interactifs, catalogues, séparation, sérialisation des découvertes et une tour dans le streamer réel (sans WebGL). Voir les résultats dans les fichiers de tests associés.

## Limites
- Les silhouettes sont low-poly simples, avec variantes déterministes par type et matériaux colorés, pas des modèles artistiques détaillés. Pas d'intérieur explorable ni escalade.
- Les interactions décrivent et récompensent l'exploration, sans quêtes narratives ni trésors distincts, sans gardiens forcés : les rencontres restent celles du système de population. Les camps mobiles peuvent se trouver à proximité, sans coordination spécifique.
- Collisions approchées par disques, et ligne de vue horizontale, pas une simulation verticale des toitures.
- Le test de sérialisation vérifie les flags ; pas de test complet de sauvegarde/rechargement dans le navigateur, ni de validation visuelle WebGL.

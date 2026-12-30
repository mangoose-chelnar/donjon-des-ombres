# Souterrains V3 — exploration
Le générateur historique demeure intact pour toute entrée dont la sauvegarde ne porte pas
la version 3. Une première visite enregistre version, type, nom, graine et profondeur.
Les sites et leurs entrées gardent les mêmes identifiants. Les nouvelles descriptions
répartissent les 161 entrées existantes en sept familles : mine, forteresse déchue,
galeries de fouisseurs, crypte, caverne, sanctuaire et égouts. Les mines civiles des
dépendances rurales ne changent pas.

- Forteresse : nef axiale, grandes salles latérales et fond défendu ; les autres familles
  réutilisent les tracés éprouvés (salles, galeries, grottes, canaux).
- Habillage indépendant de la génération du plan ; éléments de coin, caniveaux franchissables,
  même système de portes et d'escaliers. Pas de collision spécifique sur ces décors.
- Les ennemis et coffres utilisent les catalogues existants, sans nouvelle économie.
- Jusqu'à deux dalles instables visibles par niveau, loin des portes et escaliers, dans
  des cases ouvertes. Interagir pour les neutraliser ; les traverser inflige 4 à 8 PV
  selon profondeur (minimum 1 PV restant). Déclenchement unique, enregistré avec la partie.
  Le joueur ou le membre en déplacement tactique le plus proche déclenche le danger.
- Les morts des donjons générés ne sont plus effacés par le repos à l'auberge.
- Pas de chemins destructibles, liquide simulé, pièges complexes, boss inédit, ou IA tactique
  nouvelle. Les galeries de fouisseurs et la forteresse sont des lieux hostiles, pas des
  villes peuplées. Les modules servent également à construire des cités civiles plus tard.

## Pack autonome
29 modèles originaux CC0, matériaux unis, statiques, axe vertical Y, mètres, pieds au sol.
`node tools/exporter-souterrains.mjs dossier 555` génère les GLB, recettes JSON et sept
exemples de plans de trois niveaux. Le jeu construit les mêmes recettes en mémoire.
Les bibliothèques Three.js sont MIT, les assets et recettes originales CC0
(https://creativecommons.org/publicdomain/zero/1.0/).

## Tests
`npm run test:souterrains-v3` : 1 050 niveaux (50 graines par famille, trois niveaux),
connexité, identifiants, catalogues des occupants, coffres, sept familles provinciales,
rétrocompatibilité des 161 entrées, persistance des dalles, géométrie.
`npm run test:souterrains-rendu` : 21 scènes Three.js avec liens et dalles.
Pas de validation visuelle WebGL dans ces tests.

# Kit modulaire des lieux remarquables — V2

Les 300 sites gardent leurs identifiants, coordonnées, découvertes et plans. Leurs éléments visuels utilisent maintenant une bibliothèque commune de 22 modules 3D originaux paramétriques, avec dimensions, variantes reproductibles, pierre ébréchée, joints en retrait, coloration par sommets, bois, rochers, cristaux à facettes et végétation. Une chapelle a notamment une arche réelle, pas un bloc opaque.

## Utilisation
Relancer le jeu depuis la branche économique. Le moteur génère sur place les mêmes modules que ceux exportés, sans requête d'asset et sans changer les sauvegardes. Tous les modules ont l'origine au centre du volume, Y vers le haut, distances en mètres. Les assemblages sont au niveau du sol, sans terrain ; ils sont générés en 3D et exportables dans n'importe quel moteur compatible glTF.

`node tools/export-kit-lieux.mjs assets-kit-lieux` génère 66 modules GLB (22 familles, 3 variantes) et 14 assemblages GLB complets, plus manifest JSON. `node tools/test-kit-lieux.mjs assets-kit-lieux` vérifie les 80 fichiers. `node tools/test-lieux-remarquables.mjs` contrôle les 300 lieux et le streamer réel.

## Limites
Ce sont des modèles procéduraux low-poly stylisés, pas des textures photographiques. Couleurs par sommet, matériaux rugueux, pas de textures UV, LOD distincts, animations, ou intérieurs détaillés. Les collisions restent les empreintes simples du moteur, pas des collisions de maillage GLB. Les arches décoratives ajoutent un passage visuel aux structures ; pas de nouvelle fonctionnalité de donjon. Le budget est augmenté par la maçonnerie détaillée et reste à mesurer en FPS dans le navigateur.
Le kit est original, exporté sous CC0-1.0.

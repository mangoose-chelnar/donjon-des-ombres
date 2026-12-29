# Prototype de combat tactique — terrain extérieur

Sur la branche économique, lancer le jeu normalement, charger une partie puis cliquer **Tactique (T)** ou appuyer sur **T**, en extérieur et à pied. Le mode s'ouvre en pause, le terrain est extrait progressivement. Il ne change ni zone, ni sauvegarde, ni système de combat existant.

- Clic au sol : ordre de déplacement ; clic droit : déplacement même sous une cible.
- Clic sur un ennemi : sélection et attaque automatique à portée, en respectant les temps de récupération et les règles de combat du groupe.
- Espace : pause/reprise ; les ordres de déplacement et de cible sont possibles pendant la pause.
- Molette : zoom ; [ et ] : rotation ; G : affichage de la grille ; T : retour à la vue subjective.
- Le jeton bleu représente la compagnie, non les quatre héros séparément.

## Technique

La scène 3D existante est rendue avec une caméra orthographique oblique, sans nouvelle carte ni duplication du terrain. Les hauteurs et obstacles de la zone active (heightAt / solidAt) sont échantillonnés sur 100 x 100 m, cellules de 0,5 m, soit 40 000 cellules. Les obstacles et pentes >43° sont bloquants, les pentes modérées augmentent le coût de parcours, A* évite les diagonales coupant les angles. La ligne colorée matérialise l'ordre de déplacement. L'extraction est fractionnée avec limite de temps indicative (une ligne atomique peut dépasser le budget). La carte est reconstruite près du bord ; les ordres précédents sont alors annulés.

Les ennemis au contact disposent de six places autour de la compagnie, puis trois anneaux d'attente. La taille détermine leur rayon personnel ; ils évitent les collisions et peuvent chercher un itinéraire local en cas de blocage. Les archers conservent leurs attaques à distance. Le combat, les pertes persistantes et l'économie utilisent les systèmes de la branche existante. La pause arrête également le temps et la boucle de simulation.

## Essai reproductible

`node tools/tactique.mjs` : tests de grille, A*, obstacles et pentes, porte dynamique, 24 agents sur terrain de test, séparation initiale, sélection de terrain par rayon et cycle de vie des objets Three.js. Le test provincial utilise la vraie fonction de hauteur et les rectangles des bâtiments d'un lieu généré, via un adaptateur de collision simplifié ; ce n'est pas le monde WebGL complet.

## Limites

- Prototype clavier/souris, extérieur, à pied seulement. Pas de pièces avec toit masqué, étages ni unités indépendantes de la compagnie.
- Ce n'est pas un moteur de jeu 2D : l'orthographie et les données de navigation sont 2,5D. Les feuilles, toitures et reliefs peuvent masquer un adversaire. Les clics suivent l'altitude de la grille, pas les toitures.
- Pas de file d'ordres multiples, couverture tactique balistique par hauteur, formation alliée ou déplacement automatique jusqu'à une cible hors de portée. Les passages dynamiques peuvent nécessiter un nouvel ordre, et certains monstres peuvent se retrouver bloqués. Les 6 places sont un maximum, réduit par les obstacles.
- Tests Node sans GPU ni navigateur ; l'affichage en jeu et l'impact réel sur les performances restent à valider avec les assets du jeu. Aucun changement de sauvegarde.

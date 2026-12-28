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
- Graphe des liaisons existant, longueurs approximées par la distance de liaison pondérée par l'état routier. Pas de convois visibles ni position le long des tracés courbes.
- Marché centralisé simplifié ; pas de revenus des ménages, salaires, banque, taxes ou commerce extérieur (les frais de transport sont comptabilisés séparément).
- Les prix des autres objets des boutiques restent fixes. La viande n'entre pas dans la couverture en céréales/pain.
- La population civile est fixe. Les recettes et capacités ne sont pas un modèle historique.
- Le serveur local n'est pas une architecture multijoueur : cette proposition utilise son mécanisme de sauvegarde déjà présent, sans prétendre empêcher des écritures concurrentes de plusieurs navigateurs.
- Nouveau module original CC0, compatible avec les dépendances existantes.

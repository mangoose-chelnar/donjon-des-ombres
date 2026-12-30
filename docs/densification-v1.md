# Densification rurale V1

Catalogue déterministe de 1 671 dépendances, **hors registre des localités**.
299 hameaux, 476 fermes, 4 moulins à eau, 72 mines, 90 carrières, 102
charbonnières, 203 scieries, 194 bergeries, 120 vergers, 111 relais ruraux.
Les anciens villages, moulins et fermes de la province ne sont pas modifiés.

## Placement et parcours
Le générateur échantillonne les chaussées existantes, recherche une parcelle
latérale à 65–175 m, teste biome, pente, rivière (centre et accès), distance
aux localités, aux sites anciens et aux autres sites. Aucun nouveau lieu en
marais profond ou haute montagne. Centres espacés d'au moins 650 m ; un
bourg de rattachement à 6,5 km au maximum. Les raccords de terre s'arrêtent
devant l'aire d'accueil, sans entrer dans le graphe des diligences.
Le catalogue est figé et versionné ; ne pas le régénérer lors d'une partie.

## Économie et personnages
Le site est une représentation locale d'une partie du territoire d'un
marché existant. Aucun stock, argent, production, emploi ou population
n'est ajouté. À titre d'indication, le groupe des sites partage au plus 30 %
de la capacité déjà calculée du marché pour son secteur (champs, forêt,
mine, moulin, élevage) ; cette quote-part ne déclenche aucune transaction.
Un représentant stable est matérialisé seulement dans les parcelles chargées,
avec le squelette V3 et un métier. Mémoire de dialogue et découverte enregistrées
à la demande ; pas de registre démographique individuel pour ces dépendances.
Carte locale et provinciale : losange vert après découverte, violet pour les
lieux remarquables. Pas de voyage rapide. Pas de commerce autonome, d'intérieur
de mine, de cycle de travail ni de destruction par raid à cette étape.
Le moulin est un décor d'activité, sans bief raccordé ni roue hydraulique animée.
Les cultures des recettes sont stylisées et ne suivent pas encore les saisons.
Les modèles low-poly sont originaux ; recettes et géométries dédiées CC0 1.0.
Les noms issus du contexte existant ne sont pas inclus dans cette déclaration.

## Commandes
- npm run generer:sites-ruraux — régénère le catalogue (hors jeu)
- npm run test:sites-ruraux — catalogue, terrain, collisions, PNJ, économie, dialogue
- npm run exporter:sites-ruraux -- dossier — GLB des assemblages et modules, JSON

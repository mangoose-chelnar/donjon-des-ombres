# Magie modulaire — v1

Catalogue de création originale, inspiré de traditions médiévales fantastiques.
114 sorts nouveaux, répartis en 38 traditions (3 par tradition) ; 127 avec les
13 sorts historiques. Aucun texte ni barème d'un livre de règles n'est reproduit.

## Jouer

- Le sorcier connaît désormais Lueur de silex en plus de ses sorts de départ.
- Un sorcier peut apprendre les arts mineurs, de bataille et de flammes. Au niveau 5,
  dans sa fiche, il peut choisir **définitivement** une étude complémentaire parmi
  quatorze traditions. Elle ne remplace pas ses sorts déjà appris.
- La prêtresse peut apprendre les quatre traditions Foi, Guérison, Repos et Guerre.
- Les grimoires des cercles 1/2 correspondant aux personnages sont disponibles
  chez les marchands généralistes (Greta comprise). Les grands cercles restent rares,
  via le butin existant des chefs et des campements.
- L'étude, le grimoire et le cercle sont des conditions distinctes. Les études et
  sorts connus sont dans la sauvegarde existante des personnages.
- Dans la fiche : Lancer, ou affecter au sort rapide (F). En tactique, le sort
  offensif part de la position de son lanceur et vise sa cible propre.
- Liste détaillée : src/magie-catalogue.js. Les futurs archétypes (sorcelleries
  interdites, shamans, runes, magie non humaine) ont des définitions et des effets
  communs mais ne sont pas attribués aux monstres ni aux classes jouables.

## Moteur

Les modes sont projectile, cible directe, zone centrée sur une cible, aura autour
du lanceur, soin individuel et groupe. Les effets sont des combinaisons :
dégâts, dégâts persistants, ralentissement, immobilisation, peur, affaiblissement
des frappes, baisse de précision, soin, bouclier/courage, drain vital.
Les contrôles ont une durée et ne s'empilent pas indéfiniment. Les chefs
résistent à l'immobilisation/peur, les morts-vivants à la peur. Portée et ligne
de vue vérifiées au début et à la fin de l'incantation. Les cibles des zones
sont filtrées par ligne de vue depuis leur centre. Les buffs bouclier/courage
conservent la portée globale du groupe du moteur historique, les soins sont locaux.
Les identifiants historiques sont conservés.

## Vérification

`node tools/test-magie.mjs` teste les 114 définitions, leurs effets sans WebGL,
le soin via la vraie fonction cast, le mana, la récupération, l'apprentissage,
les cercles, l'étude irréversible et les refus hors portée/derrière un mur.
Le test ne lance pas un rendu WebGL, ne mesure pas l'équilibre complet et ne
valide pas les animations au pixel près. Les sorts offensifs utilisent le moteur
de projectiles et de particules existant.

## Suite

À faire : résistances élémentaires (l'étiquette element est préparée mais ne
modifie pas encore les résistances), invocations de créatures, illusions véritables,
modification du terrain, magie stratégique persistante, rituels et corruption,
composants consommables, attribution des sorts aux PNJ et créatures, nouveaux
effets visuels et sonores. Les sorts à portée de zone n'utilisent pas encore
une sélection explicite de case vide. Les effets temporaires sur les ennemis
s'achèvent en quittant la zone ou en rechargeant.

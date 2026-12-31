# Audit de clôture du rendu — V7

Objectif : terminer le chantier graphique, sans chercher à simuler toute
la province et sans réécrire les systèmes de jeu.

## Vérifié

| Domaine | Contrôles | Résultat dans le laboratoire |
| --- | --- | --- |
| Végétation | LOD, transitions, imposteurs, image absente, qualité | 16 tests réussis |
| Parcelles | Priorité, couverture, brume, changement de direction | 7 tests réussis |
| Sol, lumière | Couverture, saisons, pentes, ombres de contact | 14 tests réussis |
| Raccords, streaming | Continuité, qualité, marche, retrait des parcelles | Suites réussies |
| Architecture | Volumes, portes et herse préservés, libération | Suites réussies |
| Horizon | Coutures fines/grossières, coordonnées négatives, interpolation, cache, météo, tactique, annulation et libération | Suite réussie |
| Horizon réel | Wurtbad et une forteresse près de Steuben, sources du jeu | Suite réussie |
| Dialogues et carte | Les six commandes de contrôle d'AGENTS.md | Réussies |

La V6 conserve les 859 entrées testées du constructeur de Wurtbad.
Les essais V7 utilisent les mêmes sources territoriales que le jeu.

## Mesures V7 (CPU, Node/Three, sans GPU)

| Site | Triangles du décor lointain initial | Échantillons | Pic CPU initial observé | Pic lors du déplacement suivant |
| --- | ---: | ---: | ---: | ---: |
| Wurtbad | 10 080 | 1 521 | 13,17 ms | 5,20 ms |
| Refuge des Échos près de Steuben | 3 770 | 1 521 | 6,00 ms | 0,78 ms |

Ces chiffres n'incluent ni les bâtiments proches ni les personnages, ni le
temps de rendu GPU. Ils ne constituent pas une mesure de FPS. Les pics
dépendent de la charge de la machine ; le budget est coopératif et ne peut
pas interrompre un appel individuel. Le premier essai montagneux avait un
pic de 114 ms ; l'échantillonnage de la vallée ne crée désormais plus les
plans des villages éloignés.

Le stress synthétique (16 grands déplacements en plus d'un changement de
quadrant) reste à huit grilles et neuf maillages (décor compris), avec cache
borné. Aucun recalcul lorsque la caméra reste immobile dans la même maille.
Les maillages remplacés et ceux d'une construction annulée sont disposés.

## Restes et limites

- Le moteur WebGL n'a pas été exécuté dans cet environnement : le lanceur
  Chromium est présent mais son exécutable est absent. Pas de capture, de
  mesure FPS ou mémoire GPU, ni de confirmation visuelle des clignotements.
- Le panorama est approximatif aux grandes distances ; les arbres et maisons
  ordinaires ne sont pas un inventaire exhaustif. Les chemins et rivières
  étroits peuvent être invisibles en fonction de la distance et du relief.
- Le relief proche n'est pas remplacé par le relief lointain. Les distances
  choisies (235 m pour le début du fond et 410 m pour ses détails) sont des
  paramètres graphiques, non des distances de découverte ou de combat.
- Aucun changement des formats de sauvegarde.
- La commande complète `npm run test:tout` a été arrêtée au bout de 270 s :
  15 suites terminées, aucune en échec sur ces 15 ; les autres ne sont pas
  considérées validées. Le tour des lieux en navigateur
  et la reprise de sauvegarde interactive exigent un navigateur fonctionnel.

## Contrôle visuel à la prochaine session de jeu

1. Marcher vers un arbre puis reculer, tourner rapidement, traverser une lisière
   et une parcelle : aucun arbre doublé, aucune alternance brutale.
2. Traverser Wurtbad puis longer une route en qualité normale et basse ;
   remparts, portes, cheminements et silhouettes proches doivent demeurer.
3. Depuis une colline ou Steuben, regarder une vallée et une forteresse
   par temps clair, pluie puis brouillard. Vérifier le retrait progressif
   du fond, sans trou ni bord vertical visible.
4. Activer/désactiver la vue tactique et entrer/sortir d'un intérieur ;
   pas de panorama dans les souterrains. Sauvegarder et recharger.
5. Contrôler le diagnostic graphique existant avant/après plusieurs voyages :
   pas de croissance continue des géométries, cache lointain <= 12 000.
   Tester à 30 et 60 FPS réels, si la machine le permet.

Priorité après cette clôture : exploration, combats, donjons et quêtes.

## Correctif V7.1 après capture du joueur

La capture montrait des surfaces pâles découpées devant une bande verte, et
des stries de texture. Le retour de contraste après la brume du V7 initial
est supprimé pour les basses terres ; seul le relief situé au-dessus de
l'horizon angulaire ressort, avec teinte atmosphérique. Le décor lointain
ne dessine plus dans le rayon des parcelles proches. Les anciens seuils
235/410 m sont remplacés par 740 m (fondu jusqu'à 1 500 m). Les coordonnées
UV sont ramenées à la phase locale de chaque parcelle ; raccords modulo 1
préservés. Ni le mode tactique, ni les textures source, ni le jeu ne changent.
Les tests automatiques visent les deux causes ; le résultat à l'écran
reste à vérifier sur la machine du joueur.

## V7.2 — retour du joueur sur les arbres et le flou

Deux captures successives montrent que le tronc et les ramures du sapin
restent à leur place, mais changent de représentation. L'instanciation
3D fixe supprime cette transition plutôt que la masquer. Les 13 tests
végétation incluent l'aller-retour de 300 m, trois qualités, les modèles
manquants, 6 501 arbres et les lots spatiaux libérés. Les cinq tests du
flou couvrent la densité, le premier plan net, le champ de caméra,
la brume et le lissage. Le contrôle streaming de la forêt réelle passe.
Le choix low-poly fixe est un compromis : plus de triangles lointains
qu'avec les imposteurs, moins de détail près qu'avec les anciens LOD0 ;
la césure visuelle ne se produit plus par changement de modèle.
Le flou commence à 110–180 m selon la densité estimée de l'affichage.
La confirmation en WebGL reste à faire.

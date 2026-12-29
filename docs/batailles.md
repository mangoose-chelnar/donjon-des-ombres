# Atelier des batailles — V1
Le module est un banc autonome : ne modifie ni sauvegarde, ni économie,
ni population de la province. Pour le voir, lancer le serveur du jeu puis
ouvrir `http://localhost:8000/batailles.html` (adapter le port). Choisir une
escarmouche, des régiments, les morts-vivants ou le scénario de charge de 10 000
combattants. Lecture/pause, pas de 0,5 s, vitesse, graine, sélection d'une
formation et export JSON. Aucun asset externe.

## Deux résolutions
- **Escarmouche** : chaque personne est une unité, le planificateur V2 du jeu
  est utilisé par les deux camps. Déplacements avec séparation physique. La
  résolution des dégâts est celle du banc, pas une copie de toutes les règles
  de combat du jeu.
- **Armée** : un régiment conserve effectif, points de vie agrégés, front,
  profondeur, orientation, cohésion, moral, fatigue, salves, pertes et retraits.
  Les rangs sont calculés à la demande : un régiment de 250 ne crée pas 250
  acteurs. Les rectangles orientés ne peuvent pas se traverser ou traverser
  une roche. La première ligne combattante dépend de la largeur du front ;
  les lanciers peuvent exploiter une partie du second rang. La ligne de tir
  des formations tient compte des obstacles et régiments alliés.
- Camp → corps (clé `groupe`) → régiment → rang/colonne. Un régiment est
  désigné comme commandement de chaque corps ; les régiments de réserve
  tiennent leur position avant d'être engagés. Pas de commandants individuels
  matérialisés ni de transmission d'ordres avec délai pour l'instant.

## Rejouer et lancer un lot
```sh
npm run batailles -- regiment --essais 100 --graine 10 --sortie bilan.json
npm run batailles -- stress
npm run batailles -- content/bataille-exemple.json --essais 10
npm run test:batailles
```
Le JSON de scénario est documenté par `content/bataille-exemple.json`.
Deux camps, une carte en mètres (largeur/hauteur), une liste de zones de terrain
(type, x, z, rayon r), une limite de pas maxPas. Chaque unité a un id unique,
camp, type du bestiaire ou profil provincial, x/z, direction en radians,
effectif, front et but (attaquer, defendre, reserve). Facultatif :
groupe (corps), espacement, moral initial, munitions (nombre de salves).
Les paramètres des régiments sont des réglages de simulation originaux,
pas l'adaptation d'un système de règles commercial.

## Limites / suite
Banc de test et non un système validé pour équilibrer la campagne. Moral,
dégâts, fatigue, munitions et pertes sont approximés ; pas de blessés séparés,
de sortilèges, d'artillerie, de cavalerie avec charge dédiée ni de véritables
objectifs de capture. Déplacements de blocs par évitement local, pas de
recherche de route à longue distance, de subdivision automatique des régiments
dans les passages étroits, ni de passage dynamique escarmouche ↔ armée.
Des affrontements peuvent rester indécis à la limite du temps. Le résultat
n'est pas réinjecté dans la province. La simulation ne fait pas encore
d'apprentissage neuronal ; les lots déterministes et exports fourniront le
socle de comparaison des futures politiques. Les dégâts sont appliqués
simultanément par pas ; les mouvements sont séquentiels dans l'ordre stable
du scénario. La performance dépend surtout du nombre de régiments, mais les
comparaisons de proximité actuelles sont quadratiques.

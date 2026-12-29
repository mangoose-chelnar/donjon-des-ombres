# Architecture V2 — grammaire des volumes

Module JavaScript original, sans ajout de bibliothèque ni d'asset externe. Les idées
générales de composition architecturale ont été étudiées dans Magna Urbis ; aucun
code, modèle, texture ou donnée n'est repris de ce projet.

## Entrée et sortie

`src/buildings.js` expose `describeBuilding(b, arch)`, qui produit un objet JSON
sérialisable en coordonnées locales de façade (+z) : `V` (corps rectangulaires),
`Rd` (corps ronds), `door` (seuil historique), `turn` (orientation),
`F` et `Dp` (dimensions de la parcelle), `forme` si la V2 intervient.
`describeBuilding(b, arch, {legacy:true})` donne le plan précédent pour
comparaison. Le résultat ne dépend ni de WebGL, ni de la sauvegarde, ni du temps.

- `src/architecture.js` : grammaire pure L, T, U ouvert sur l'arrière ;
  une façade entière sur rue, des ailes secondaires adjacentes et plus basses.
- Sélection stable par identité/position ; probabilités régionales dans `ARCH`.
  Uniquement sur des maisons générées, isolées, à plusieurs niveaux, dont la
  forme initiale était un rectangle, avec largeur >= 7 m et profondeur >= 6 m.
  Les maisons mitoyennes, les pilotis, les galeries explicites et les formes
  imposées conservent leurs volumes. Les dépendances générées reçoivent un
  vocabulaire de grange ou d'entrepôt sans changement d'usage.
- Toits en croupes à faîtage longitudinal, pavillon si carré ; pignons de
  la même matière que les murs, couverture distincte. Un maillage par matière
  pour rester compatible avec la fusion des géométries du moteur.
- Granges/entrepôts : toit en bâtière, ventilation décorative et grande porte
  renforcée ; distinction par les identifiants de dépendances existants.

## Compatibilité

Le générateur urbain, les parcelles, les cours, les routes, les familles,
les commerces, les identifiants d'intérieur et les sauvegardes ne sont pas
modifiés. Les volumes composés occupent un sous-ensemble du rectangle
précédent, le seuil et la direction ne changent pas. Le moteur conserve ses
marges de collision habituelles autour des murs.

Les plans d'intérieur existants restent indépendants des nouveaux volumes
extérieurs (pas de promesse de correspondance métrique). Les jonctions de
toiture sont des corps accolés de hauteurs différentes, pas un calcul complet
de noues. Les détails de ventilation et de menuiserie sont décoratifs ;
aucun nouveau service n'est simulé. Les formes sont déterministes, pas une
simulation historique de construction.

## Validation

```sh
npm run test:architecture
```

Le test parcourt les localités, compare les portes/rotations à la version
antérieure, vérifie les empreintes des volumes composés et rend un exemplaire
de chaque nouvelle forme sous Three.js sans WebGL. Il contrôle aussi les
croupes sur trois proportions. Ce contrôle géométrique ne remplace pas un
tour de jeu ni une inspection visuelle du rendu complet.

## Atelier

Lancer le serveur habituel et ouvrir `architecture.html`. Le catalogue utilise
le même moteur de volumes et les mêmes textures que le jeu. Choisir le type,
le pays et une variante ; les boutons Façade, Arrière et Plan permettent
d'inspecter l'ensemble, et l'export JSON rend la recette réutilisable.
Les exemplaires du catalogue sont des bâtiments de démonstration, pas des
localités du monde.

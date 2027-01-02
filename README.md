# Donjon des Ombres

Jeu de rôle en 3D à la première personne, dans l'esprit de Might and Magic VI-VII : une compagnie
de quatre aventuriers, un monde ouvert, des donjons, du combat en temps réel. L'action se passe
dans le Stirland, province de l'Empire du Vieux Monde (univers Warhammer).

Projet de fan non officiel et non commercial. Warhammer et son univers appartiennent à Games Workshop.

## Jouer

Le jeu est fait de fichiers séparés (code, contenu, textures, modèles). Un navigateur refuse de les
charger par simple double-clic sur `index.html` (`file://`) : il faut les lui servir par un petit
serveur local, fourni avec le jeu.

- **Avec Node** (toutes plateformes) : dans le dossier du jeu, `node serveur.js` (ou `npm start`).
  Aucune dépendance à installer. Au lancement, le serveur cherche une version plus récente du jeu
  et la télécharge s'il y en a une, puis ouvre le navigateur sur `http://localhost:8000`. Pendant
  la partie, la page se recharge d'elle-même si un fichier du jeu change. `--sans-maj` démarre
  sans chercher de mise à jour. Le dépôt et la branche suivis sont dans `package.json` (`donjon`).
- **Windows, sans ligne de commande** : double-cliquez sur `jouer.bat`. Il utilise Node s'il est
  installé, sinon PowerShell (fourni avec Windows). Fermez la fenêtre pour arrêter.
- **macOS, Linux** : `./jouer.sh` (Node, ou à défaut Python 3).

Pour obtenir malgré tout le jeu en un seul fichier (à envoyer à quelqu'un, par exemple) :
`npm run fichier-unique` fabrique `jouer.html` (dépendance : `npm i esbuild`).

| Touche | Action |
| --- | --- |
| ZQSD / WASD, flèches | se déplacer, tourner |
| Souris | regarder ; clic : attaquer |
| Espace | attaquer (ou agir si une action est proposée) |
| E | parler, ouvrir, entrer |
| F | sort rapide |
| 1 à 4 | choisir un compagnon |
| I, J, M | fiche et sac, journal, carte du Stirland |
| R | se reposer |
| Échap | menu |

Sur écran tactile : moitié gauche pour marcher, moitié droite pour regarder, appui bref pour frapper.

## Parler librement aux habitants

Face à un habitant, « Parler librement… » permet de taper sa question en phrases. L'habitant répond avec ses mots,
grâce à un petit modèle de langue fait pour ce jeu (19 Mo, dans `assets/ia/`), qui tourne dans le navigateur : rien à
installer, rien ne part sur Internet. Ce que l'habitant sait et accepte de dire reste décidé par le moteur de
dialogue ; le modèle ne fait que le formuler. Quand il hésite, c'est la réponse habituelle du jeu qui s'affiche. Un second petit réseau (4 Mo) comprend la question, même posée avec d'autres mots que les mots-clés. Le jeu en un seul fichier (`jouer.html`) garde les mots-clés.
Voir `tools/parole/README.md`.

## Contenu actuel

- **Leicheberg** et les Collines Hantées : village, habitants, boutique, taverne, chapelle, deux quêtes.
- **Bâtiments modulaires** : formes, murs, toits et fenêtres varient d'une maison à l'autre ; maisons
  mitoyennes à encorbellement, quartiers riches et pauvres en ville, enseignes de métier, manoirs,
  palais (61 pièces à Wurtbad) et châteaux à donjon.
- **Onze formes de bourg** (linéaire, circulaire, groupée, dispersée, fluviale, en étoile, radiale,
  concentrique, organique, quadrillée, polycentrique), **sept architectures régionales**, et des remparts
  selon la taille : palissade, mur de pierre à tours, double enceinte, triple enceinte à Wurtbad.
- **Intérieurs** : chaque bâtiment se visite (rez-de-chaussée, étages, cave), avec des pièces
  réparties selon son usage : taverne, échoppe, chapelle, forge, écurie, maison.
- **Tumulus des Ombres** : donjon avec portes, coffres, carte automatique et gardien final.
- **Route de Swartzhafen** : extension d'exemple (nouvelle zone, goules, quête, boutique).
- Carte du Stirland en jeu, avec les lieux ouverts et ceux qui attendent une extension.

## La province à l'échelle 1/2

Tout le Stirland se parcourt à pied, distances et populations divisées par deux : 511 agglomérations
(396 localités et 115 hameaux, environ 92 700 habitants), plus fermes isolées, moulins, monastères
et châteaux, reliés par chemins, routes et grandes routes. Le terrain est continu et construit autour
de la compagnie : plaine, forêt, collines, marais, champs clos de haies ou de murets. Les 77 cours
d'eau suivent leur tracé réel ; les routes serpentent et les franchissent sur des ponts de pierre.

Les bourgs sont compacts et entourés de dépendances qui leur donnent leur étendue : potagers,
vergers, enclos, granges, cimetières, champs de foire, faubourgs hors les murs. Onze formes
(`docs/formes-de-bourg.png`, `docs/formes-a-hauteur-d-homme.jpg`), sept architectures régionales,
des remparts de la palissade à la triple enceinte. Chaque lieu est généré à l'approche d'après sa
population ; ceux écrits à la main (Leicheberg) sont complétés jusqu'à leur taille. La carte
(touche M) permet de revenir vers un lieu déjà visité, et la diligence relie les onze villes.

Contrôle d'accès : dans les 511 agglomérations, chacune des 13 490 portes est reliée à la place
(`extensions/README.md` détaille les dimensions).

## Organisation

| Dossier | Rôle |
| --- | --- |
| `src/` | Moteur : `game.js` (règles, combat, boucle), `world.js` (construction 3D des zones), `buildings.js` (bâtiments assemblés par modules), `interiors.js` (générateur d'intérieurs par type de lieu), `province.js` (lieux, routes, diligences, plan des bourgs), `terrain.js` (terrain continu par parcelles), `rivers.js` (cours d'eau), `ui.js`, `models.js` (modèles 3D animés et sprites), `art.js` (sprites dessinés par programme), `registry.js` (registre de contenu), `data.js` (objets, sorts, bestiaire, héros) |
| `content/base.js` | Jeu de base, écrit comme une extension |
| `content/stirland-localites.js`, `stirland-rivieres.js` | Localités (nom, position, population) et cours d'eau de la province, d'après l'Atlas of the Old World |
| `extensions/` | Extensions et leur manifeste ; voir `extensions/README.md` |
| `assets/tex/`, `assets/models/` | Textures ambientCG et modèles KayKit (CC0) |
| `vendor/` | three.js (licence MIT) |

Le monde s'étend sans toucher au moteur : une extension ajoute des zones, des monstres, des objets,
des PNJ et des quêtes, ou retouche ce qui existe. Les routes du jeu de base pointent déjà vers des
zones à venir (Hirtenfeld) ; il suffit d'enregistrer une zone portant cet identifiant pour les ouvrir.

## Références

- Géographie : cartes du Stirland et [Atlas of the Old World](https://atlasoftheoldworld.com/), dont
  les coordonnées des lieux sont reprises dans `content/base.js` (champ `atlas`).
- Textures : [ambientCG](https://ambientcg.com/), CC0.
- Modèles 3D et animations : packs [KayKit](https://github.com/KayKit-Game-Assets) de Kay Lousberg, CC0
  (personnages, squelettes, donjon, cimetière, décors médiévaux). `tools/import-kaykit.mjs` les
  convertit et les allège vers `assets/models/`.

## Crédits

- Mobilier, vaisselle, vivres, âtres : **Medieval Tavern Kit** (The Fool's Foundry, CC0,
  https://the-fools-foundry.itch.io/medieval-tavern-kit), 82 modèles importés par `tools/import-tavern.mjs` (préfixe `t_`).
- Forge, armes, mobilier noble et religieux, étals : **Fantasy Props MegaKit** (Quaternius, CC0,
  https://quaternius.com/packs/fantasypropsmegakit), 56 modèles importés par `tools/import-quaternius.mjs` (préfixe `q_`).
- Créatures animées (homme-bête, homme-rat, goule, démons) : **Bestiaire des Landres** v0.1 (CC0), six modèles
- Roches de montagne (parois, strates, éboulis, blocs, monolithes, aiguilles, cairns) : **Pack Montagne modulaire**
  v0.1 (CC0), 96 modèles en deux surfaces, nue et enneigée (`assets/models/r_*.glb`, `rn_*.glb`)
- Faune sauvage (cerf, sanglier, loup, ours, lynx, renard, lièvre, bouquetin, chamois, marmotte… 24 espèces animées) :
  **Faune sauvage — 24 mammifères** v0.1 (CC0) (`assets/models/an_*.glb`)
- Roseaux, rochers mouillés, sources, écume, barrages de castors, bancs de graviers : **Pack hydrographique
  modulaire** v0.1 (CC0), 50 pièces sur 120 (`assets/models/h_*.glb`)
- Populations persistantes, hordes et réaction de l'Empire : **Gestionnaire neuronal de province** v1 (CC0), moteur
  repris dans `src/strategie/` (une option ajoutée : le nombre de campements par faction)
- Soldats de l'Empire (milicien, garde de porte, patrouilleur, hallebardier, arbalétrier, sergent, officier,
  porte-bannière) : modèles originaux fabriqués par `tools/generer-soldats.mjs` (CC0), `assets/models/sd_*.glb`
- Pack morts-vivants (treize modèles ; `tools/generer-morts-vivants.mjs`, `assets/packs/Pack_Morts_Vivants_V1.1.zip`) : corps du Pack Brigands et goule du Bestiaire des Landres, carnations, morphologie et animations ajoutées par ce dépôt (CC0).
- Pack hommes-rats (quinze modèles et le rat géant ; `tools/generer-hommes-rats.mjs`, `assets/packs/Pack_Hommes_Rats_V1.zip`) : corps du ratier des cryptes (Bestiaire des Landres) et rat de la Faune sauvage, morphologies, pelages, équipement et animations ajoutés par ce dépôt (CC0).
- Pack hommes-bêtes (seize modèles, neuf bases anatomiques ; `tools/generer-hommes-betes.mjs`, `assets/packs/Pack_Hommes_Betes_V1.1.zip`) : cornu des Landres, éclaireuse du Pack Brigands, cheval du Pack Montures, loup et sanglier de la Faune sauvage, morphologies, pièces et animations ajoutées par ce dépôt (CC0).
- Pack démons du Chaos (vingt-quatre modèles ; `tools/generer-demons.mjs`, `assets/packs/Pack_Demons_Chaos_V1.zip`) : faucheuse, oracle et forgeron du Bestiaire des Landres, faune et montures, morphologies, pièces et animations ajoutées par ce dépôt (CC0).
- Pack soldats impériaux (trente-deux modèles et dix uniformes provinciaux ; `tools/generer-soldats.mjs`, `assets/packs/Pack_Soldats_Imperiaux_V1.zip`) : modèles originaux de ce dépôt (CC0).
- Pack trolls, ogres et géants (sept modèles ; `tools/generer-grands.mjs`, `assets/packs/Pack_Trolls_Ogres_Geants_V1.zip`) : trolls de la même origine ; ogres et géants dérivés de leur corps par ce dépôt (CC0).
- Pack gobelins (douze modèles : gobelins, hobgobelins, snotlings ; `tools/generer-gobelins.mjs`, `assets/packs/Pack_Gobelins_V1.zip`) : même origine et même méthode que le pack orques, outils communs dans `tools/pack-modulaire.mjs` (CC0).
- Pack orques (sept modèles, `tools/generer-orques.mjs`, `assets/packs/Pack_Orques_V1.zip`) : recomposé à partir des trois orques de l'Atelier ci-dessous, pièces et animations ajoutées par ce dépôt (CC0).
- Peaux-vertes (orques, gobelins, hobgobelins, trolls, snotlings) : **Atelier modulaire des Peaux-Vertes** v0.1 (CC0),
  quinze modèles animés préparés (`assets/models/pv_*.glb`)
  avec leurs animations, dans `assets/models/`.
- Tracé du réseau routier (grille commune, réemploi des tronçons, carrefours) : idée reprise du générateur de routes
  d'**Azgaar's Fantasy Map Generator** (licence MIT) ; réécrit pour ce moteur.
- Arbres et buissons des quatre saisons : **Végétation des Landres** v0.1 (CC0), vingt espèces ; une silhouette
  par espèce et par saison dans `assets/models/` (préfixe `v_`).
- Méthodes de génération : la documentation de **Magna Urbis** (dunkean, AGPL-3.0, https://github.com/dunkean/magna-urbis)
  pour la croissance le long des rues, la pression d'occupation, le rythme des façades et les rôles de bourg — idées
  seulement, aucun code repris ; le module **mde_dwelling** de *Town Medieval Generator* (silveray, licence MIT,
  https://github.com/silveray/Town-Medieval-Generator) pour les plans de maisons par programme de pièces — méthode
  réécrite pour ce moteur.

- Habitants : pack PNJ prototype (136 modèles low-poly générés, CC0), fourni par l'auteur du projet.

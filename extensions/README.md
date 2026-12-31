# Extensions

Tout le contenu du jeu passe par le même mécanisme, y compris le jeu de base (`content/base.js`).
Une extension est un module JavaScript qui exporte un objet. Pour l'activer, ajoutez son chemin
à `extensions/manifest.json` :

```json
["route-de-swartzhafen/extension.js", "mon-extension/extension.js"]
```

Les extensions sont chargées dans l'ordre du manifeste, après le jeu de base. Une extension qui
échoue est ignorée et signalée dans le menu du jeu ; les autres continuent de fonctionner.

## Ce qu'une extension peut déclarer

| Clé | Contenu |
| --- | --- |
| `id`, `name`, `version` | Identité, affichée dans le menu |
| `items` | Objets : armes, armures, talismans, potions, objets de quête |
| `monsters` | Bestiaire (statistiques + apparence du sprite) |
| `spells`, `classSpells`, `classes` | Sorts et classes |
| `zones` | Zones extérieures (`kind: 'outdoor'`) ou donjons (`kind: 'dungeon'`) |
| `map` | Carte du Stirland : `places`, `roads`, `rivers`, `forests`, `hills`, `borders` |
| `npcs` | Dialogues : `{ talk(api) => ({ text, options: [{ label, go }] }) }` |
| `quests` | Journal : `{ name, text(etat, api) }` |
| `shops` | Stocks de boutique : `{ idBoutique: [idObjet, ...] }` |
| `interiors` | Recettes d'intérieur par type de lieu (voir plus bas) |
| `loot` | Objets ajoutés au butin aléatoire |
| `hooks` | Crochets : `kill(api, monstre)`, `zoneEnter(api, idZone)`, `relic(api)` |
| `startZone`, `heroes` | Remplacent la zone de départ ou la compagnie initiale |

## La province : lieux, routes et terrain continu

Le jeu connaît les 396 localités du Stirland (`content/stirland-localites.js`), à l'échelle 1/2 :
distances et populations divisées par deux. Autour d'elles, il ajoute environ 400 lieux-dits
(fermes isolées, hameaux, moulins, monastères) et relie le tout par des chemins, des routes et
des grandes routes desservies par la diligence.

Le terrain est continu : on marche d'un lieu à l'autre. Relief, milieux (plaine, forêt, collines,
marais), arbres et routes dépendent de la position sur la carte, et sont construits par parcelles
autour de la compagnie. Un lieu sans zone écrite à la main est généré quand on s'en approche :
bâtiments selon sa population, services selon sa taille, champs autour (clos de haies, de murets
ou ouverts selon le milieu), habitants et intérieurs. En ville, les maisons sont mitoyennes, à
encorbellement ou à balcon. Le plan est toujours le même pour un nom donné.

Les cours d'eau (`content/stirland-rivieres.js`) creusent leur lit dans le terrain. Les rivières
barrent le passage hors des ponts, les ruisseaux se passent à gué. Les routes serpentent, restent
sur leur berge et franchissent l'eau au plus court ; on ne bâtit ni ne cultive dans l'eau.

Pour écrire un lieu à la main, enregistrez une zone extérieure et rattachez-la :

```js
zones: { hirtenfeld: { kind: 'outdoor', settlement: 'hirtenfeld', name: 'Hirtenfeld', ... } }
```

Vos bâtiments, habitants et quêtes forment alors le cœur du lieu, et le générateur ajoute autour
les maisons qui manquent pour atteindre sa population. `keepOut: [[x, z, rayon]]` et
`sector: (x, z) => ...` réservent des terrains où il ne construit pas. Sur un bâtiment :
`mill: true` (moulin à vent), `jetty: true` (encorbellement), `balcony: true`. Sur une zone :
`enclosure: { x, z, w, d }` (mur d'enceinte), `fields: [{ x, z, w, d, crop, edge }]`.
La clé `roles` définit les dialogues par métier des habitants générés (`innkeeper`, `merchant`,
`smith`, `groom`, `priest`, `miller`, `farmer`, `abbot`, `villager`).

## Ajouter ou retoucher

Les objets sont fusionnés en profondeur avec ce qui existe déjà : redéclarer
`monsters.gobelin.hp` ne change que les points de vie du gobelin. Un tableau remplace l'ancien,
sauf si la clé se termine par `+`, auquel cas il s'y ajoute :

```js
zones: { leicheberg: { 'spawns+': [['loup', 10, 60]] } }
```

## Apparence des créatures et des habitants

Le champ `art` accepte un modèle 3D animé ou un sprite dessiné :

```js
art: { kind: 'model', model: 'skeleton_warrior', attach: { handslotr: 'skeleton_blade' }, tint: '#7a9a8a' }
art: { kind: 'humanoid', skin: '#5f9a3a', body: '#5a4632', ears: true, weapon: 'club' }
```

Pour un modèle : `hold` liste les objets intégrés à montrer en main, `hide` les pièces à masquer,
`attach` accroche un autre modèle à une main, `tint` et `glow` le colorent, `clips` remplace une
animation (par exemple `{ attack: 'Spellcast_Shoot' }`). Les modèles sont dans `assets/models/`.
Une zone extérieure peut aussi poser des décors : `props` (un par un) et `scatter` (semis).

## Relier les zones

Un panneau avec `to` devient un passage. Si la zone visée n'existe pas, le jeu annonce que la
route n'est pas encore ouverte : il suffit qu'une extension enregistre une zone portant cet
identifiant pour l'ouvrir. Le jeu de base attend ainsi `hirtenfeld` à l'ouest de Leicheberg.

```js
signs: [{ x: 3, z: -103, text: 'Reprendre la route de Leicheberg', to: 'leicheberg', at: { x: -4, z: 104, yaw: 0 } }]
```

Repères : `x` croît vers l'est, `z` vers le sud ; `yaw: 0` regarde au nord, `Math.PI` au sud.
Une zone avec `place: 'idDuLieu'` apparaît comme ouverte sur la carte du Stirland.

## Aspect des bâtiments

Les bâtiments sont assemblés par modules (`src/buildings.js`) : volumes rectangulaires ou ronds,
étages, toits, cheminées, lucarnes, colombages, fenêtres, enseignes. La forme est tirée de
l'identité du bâtiment, donc stable, et deux voisins ne se ressemblent pas. Une fiche peut imposer :

| Champ | Valeurs |
| --- | --- |
| `kind` | `house`, `temple`, `palace` (corps de logis, ailes, tours d'angle), `keep` (donjon crénelé) |
| `shape` | `simple`, `l`, `annexe`, `tourelle`, `longere`, `row` (mitoyenne), `forge`, `temple`, `u`, `keep` |
| `wall` | `pierre`, `brique`, `bois`, ou un enduit : `creme`, `ocre`, `rose`, `blanc`, `gris`, `sale` |
| `roof` | `tuile`, `tuile_sombre`, `ardoise`, `chaume` |
| `wealth` | `poor`, `mid`, `rich` : hauteur d'étage, encorbellements, volets, matériaux |
| `floors`, `sign`, `use` | nombre d'étages, nom peint sur la façade, métier (qui donne l'enseigne) |

### Architectures régionales

Chaque pays du Stirland bâtit à sa façon. Le pays d'un lieu vient de sa position et de son milieu ;
une zone ou un bâtiment peut imposer le sien par `arch`.

| `arch` | Pays | Caractère |
| --- | --- | --- |
| `ouest` | Grande Forêt, marches du Reikland | hautes maisons à colombage serré, étages en saillie, toits de tuile raides |
| `stir` | Vallée du Stir | murs blanchis, tuile, volets verts |
| `centre` | Stirland central | mélange : enduits de couleur, chaume et tuile |
| `collines` | Stirhügel, Collines Hantées | pierre, ardoise, maisons basses et longères |
| `sud` | Plaines de l'Aver, lisière du Moot | brique et enduit ocre, chaume, toits à quatre pans, tourelles |
| `est` | Marches de Sylvanie | bois et enduit sombre, toits très raides, petites fenêtres, peu de volets |
| `marais` | Marais | maisons de planches sur pilotis, chaume |

Une extension peut ajouter ou retoucher un pays en modifiant `ARCH` (exporté par `src/buildings.js`).

### Plan des bourgs et remparts

La forme d'un bourg est choisie selon sa taille, son pays, son milieu et la présence d'une rivière.
`forme` sur la zone impose la sienne :

| `forme` | Tracé |
| --- | --- |
| `lineaire` | village-rue : les maisons bordent la route qui le traverse |
| `circulaire` | maisons en rond autour du pré commun, tournées vers lui |
| `groupee` | maisons serrées autour d'un édifice central (la chapelle) |
| `dispersee` | maisons semées dans la campagne, sans rue |
| `fluviale` | une rue de quai qui suit la berge du cours d'eau voisin |
| `etoile` | les maisons s'étirent le long des routes qui convergent |
| `radiale` | rues rayonnant du centre |
| `concentrique` | anneaux successifs reliés par des rayons |
| `organique` | rayons, ceintures et venelles tortueuses |
| `quadrillee` | damier, dans certains pays de plaine |
| `polycentrique` | plusieurs quartiers, chacun autour de sa place (la capitale) |

Dans toutes ces formes sauf le damier, les routes de la province entrent dans le bourg et
deviennent ses grandes rues ; les maisons suivent la rue et se tournent vers elle. Aucune maison
n'est enclavée : le plan vérifie que chaque porte est reliée à la place.

Non construites, car elles demandent un autre relief ou un autre peuple : littorale, insulaire, en
terrasses, en éperon, troglodytique, suspendue, souterraine.

Les catégories de taille suivent le nombre de bâtiments : hameau (jusqu'à 15), petit village (30),
grand village (60), bourg (120), petite ville (250), grande ville (500), capitale.

### Calendrier, horloge et saisons

Le jeu suit le calendrier impérial (`src/calendar.js`) : une année de 400 jours, douze mois de 32
ou 33 jours (Nachexen, Jahrdrung, Pflugzeit, Sigmarzeit, Sommerzeit, Vorgeheim, Nachgeheim,
Erntezeit, Brauzeit, Kaldezeit, Ulriczeit, Vorhexen) et six jours intercalaires hors mois et hors
semaine (Hexenstag, Mitterfruhl, Sonnstill, Geheimnistag, Mittherbst, Mondstille). La semaine a
huit jours. La partie commence le 32 Erntezeit 2522, deux jours avant Mittherbst.

Une journée de jeu dure deux heures réelles (une heure de jeu = 5 minutes). `G.flags.clock`
change ce rythme : 1 pour une journée de 24 minutes, 0,1 pour quatre heures.

Les saisons vont de fête en fête (printemps à Mitterfruhl, été à Sonnstill, automne à Mittherbst,
hiver à Mondstille) et le paysage change peu à peu (`landscape`) : l'herbe verdit au printemps,
jaunit l'été, roussit l'automne ; les feuillages roussissent à partir de Nachgeheim puis tombent ;
la neige s'installe en Ulriczeit, tient jusqu'en Nachexen et fond en Jahrdrung, plus tôt et plus
tard dans les collines.

**Végétation.** Les arbres et les buissons viennent du pack Végétation des Landres : vingt espèces
réparties par milieu (`FLORA` dans `src/terrain.js` : chênes, hêtres et conifères en forêt, pins et
genévriers dans les collines, saules et ronces au marais, peupliers et fruitiers en plaine). Chaque
espèce a quatre modèles, un par saison ; le feuillage du moment suit `vegSeason` : floraison au
printemps, roux dès avant Mittherbst, branches nues en Kaldezeit, conifères enneigés l'hiver.

**De près en 3D, au loin en image.** À moins de 30 m, un arbre est son modèle détaillé, aux
feuillages adoucis ; jusqu'à 58 m, son modèle allégé ; au-delà, deux plans
croisés portent son image, dessinée à partir du modèle lui-même (`impostor` dans `src/models.js`),
par espèce et par saison. Les forêts profondes (là où le milieu « forêt » dépasse 0,72) reçoivent
un second semis serré, un pied tous les 4 à 5 m, avec un sous-bois de noisetiers, de ronces et de
prunelliers qui ne barre pas le passage. On y voit vingt mille arbres pour le tiers des triangles
qu'en coûtaient deux mille auparavant.

**Peaux-vertes.** Snotlings, gobelins, hobgobelins, orques et trolls viennent de l'Atelier modulaire
des Peaux-Vertes (quinze modèles animés, `assets/models/pv_*.glb`), treize monstres dans
`src/data.js`. Hors des marais, une rencontre sur trois est une bande de peaux-vertes (`GREEN` dans
`src/terrain.js`) : gobelins et snotlings des bois, orques des collines, hobgobelins de la plaine,
trolls et orques de la montagne. `api.spawn(type, x, z)` en fait paraître un pour les essais.

**Faune sauvage.** Vingt-quatre mammifères animés (`an_*.glb`, monstres dans `src/data.js`). Les
fauves attaquent (loup en meute, ours, sanglier, lynx) ; le gibier (`prey`) broute, flâne et détale
quand on l'approche à moins de `flee` mètres. Le gibier abattu donne des rations (`meat`).

Leur répartition suit une écologie (`src/fauna.js`, table `SPECIES`) :

- **Densité et groupes** : individus par km² d'habitat favorable et taille des hardes, par espèce ;
  `FAUNA_SCALE` (2,5) resserre les rencontres pour un monde à échelle réduite ;
- **Milieu** : forêt profonde, forêt, lisière, plaine, champs, jardins, collines, montagne, alpage,
  rocher, marais, bord de l'eau, avec une affinité par espèce ;
- **Distance aux habitations** : souris et hérissons aux portes du village, lapins, lièvres et
  belettes au-delà de 100 m, renards, blaireaux et chevreuils de 300 m, cerfs, daims et sangliers
  de 800 m, loups et lynx de 2 km, ours de 5 km. La règle est souple : en forêt profonde ou en
  montagne, ces distances sont réduites de moitié ;
- **Altitude** : petits animaux de plaine en bas, cerfs et loups jusqu'à 1 100–1 400 m, chamois,
  bouquetins et marmottes au-dessus de 800–1 100 m ;
- **Saisons** : marmottes et hérissons hibernent, l'ours dort presque tout l'hiver, les marcassins
  naissent au printemps, les cervidés descendent l'hiver, les meutes de loups grossissent ;
- **Gîtes** : terrier du renard et du blaireau, garenne des lapins et des marmottes, bauge du
  sanglier, tanière du loup et caverne de l'ours (entrées de grotte du Pack Montagne) ;
- **Population virtuelle** : elle se déduit de la position, sans rien garder en mémoire. Une bête
  n'existe en 3D que dans le terrain construit autour du joueur (environ 300 m) ; seules les bêtes
  tuées sont retenues.

**Pièces d'eau.** Du Pack hydrographique : une source à la naissance de chaque torrent, des rochers
mouillés dans son lit, de l'écume là où il dévale, un barrage de castors de loin en loin ; des
roseaux au bord des lacs et des rivières, des bancs de graviers sur les grandes rivières. Les lacs
ont un niveau d'eau horizontal dans une cuvette à fond plat.

### Populations persistantes (à l'essai)

Les ennemis et le gibier ne réapparaissent pas : ils appartiennent à des populations que fait vivre un
simulateur stratégique (`src/strategie/`, Gestionnaire neuronal de province, CC0), branché sur le vrai
Stirland par `src/populations.js` :

- **La province du simulateur** : 588 secteurs de 16 km, les 396 localités avec leur garnison, les
  routes, 60 campements (12 par faction : orques, gobelins, morts-vivants, brigands, hommes-bêtes)
  et environ 2 000 hardes des douze espèces suivies (gibier et fauves) ;
- **Le temps** : un jour de simulation par jour de jeu. Le calcul d'une journée (populations, marche
  des groupes, influence, économie) pèse environ 230 ms ; il est découpé en une soixantaine
  d'étapes de 30 ms au plus, étalées entre 2 % et 90 % de la journée de jeu, une seule par image :
  le changement de jour ne fait pas d'à-coup. Les étapes donnent exactement le même résultat que
  le calcul d'une traite (`daySteps`, `dayParts`, `economieEtapes`). Après un voyage ou un repos,
  les journées en retard s'enchaînent, toujours une étape par image ;
- **Rencontres** : la faction qui tient le secteur fournit la bande, d'autant plus souvent qu'elle est
  nombreuse ; un secteur vidé ou bien gardé devient sûr (`ecology.threat` dans `src/terrain.js`) ;
- **Chasse et combat** : chaque bête ou ennemi tué par le joueur est retiré de sa population
  (`playerKill`) ; une harde décimée se montre moins, une harde éteinte plus du tout tant qu'elle
  n'a pas recolonisé le secteur ;
- **Nouvelles** : hordes formées, raids, affrontements, levées de l'Empire et campements détruits
  des environs sont annoncés dans le journal ;
- **Campements en dur** : chaque campement a un emplacement fixe dans son secteur, à plus de 1,3 km
  de toute localité, sur un replat de son milieu. Le terrain le construit à l'approche du joueur :
  palissade, tentes de peaux et totem pour les orques et les gobelins, abris de branches et caisses
  pour les brigands, pierre dressée et cercle de pierres pour les hommes-bêtes, tombes et tertre
  pour les morts-vivants. Ses défenseurs sortent de son effectif ; chacun tué en est retiré
  (`playerKillSpot`). Une fois les défenseurs présents abattus, on peut l'incendier : il est détruit
  pour de bon et ne laisse que des pieux calcinés ;
- **Hordes et détachements en marche** : chaque groupe mobile a une position, une destination et une
  allure (6 km par jour pour les morts-vivants, 8 à 12 pour les hordes, 16 pour l'Empire), comptée
  en effort : un pas coûte sa longueur × le facteur du terrain pour la faction (`MOVE` dans
  `src/populations.js` : 0,7 excellent, 1 bon, 1,5 moyen, 2,6 mauvais). L'itinéraire est cherché
  sur une trame de 500 m (`routeFor`) : l'Empire prend les routes, gobelins et hommes-bêtes les
  forêts, les morts-vivants les marais. Une rivière profonde ne se passe qu'à un pont (là où une
  route la franchit) ; un groupe sans passage reste sur sa rive. Son état se lit : formation,
  marche, migration, repli, maraude, bivouac. À portée de vue (380 m), ses membres paraissent et le
  suivent : jusqu'à douze guerriers pour une horde, tirés de son effectif, ou dix soldats en
  colonne pour l'Empire ; hors de portée ils sont retirés sans être tués ;
- **Patrouilles** : une garnison d'au moins douze hommes envoie de temps en temps quatre à douze
  soldats (un huitième de son effectif) sur une route qui part de sa localité : aller jusqu'à la
  localité voisine, halte, retour, à 20 km par jour, en suivant le tracé de la chaussée. Les hommes
  restent comptés dans la garnison. Elle part plus souvent quand le secteur est en alerte ou en
  crise, de préférence vers le voisin le plus menacé. La route parcourue devient plus sûre (ce qui
  baisse le risque des convois) ; elle signale au commandement les bandes du secteur, accroche une
  horde plus faible qu'elle et peut y laisser un homme. À portée de vue, les soldats paraissent en
  file sur la route ; on peut leur demander d'où ils viennent ;
- **Soldats** : huit modèles fabriqués par `node tools/generer-soldats.mjs` (milicien, garde de
  porte, patrouilleur, hallebardier, arbalétrier, sergent, officier, porte-bannière), à la livrée
  verte et jaune du Stirland. Onze os communs et neuf animations (repos, marche, course, faction,
  salut, alerte, attaque, blessure, mort). Les pièces (casques, armures, armes, boucliers, cape,
  bannière) se combinent dans la table `TYPES` du générateur ; `soldat(type)` dans `src/soldats.js`
  donne l'apparence. Une patrouille marche derrière son sergent, un détachement derrière son
  officier et sa bannière ;
- **Influence territoriale** : chaque secteur a un propriétaire officiel (l'Empire) et une influence
  par faction, qui monte avec sa présence (campements, hordes, garnison, détachements ; un tiers
  chez les voisins) et s'efface de 3 % par jour. `controlAt` donne la faction dominante, si elle
  tient le secteur (la moitié du total), les parts d'influence, la sécurité, l'économie, les vivres,
  la crise, la garnison et le nombre d'axes routiers ; le journal annonce un changement de main ;
- **Échelle locale** : la chasse pèse d'abord sur la case de 2 km où elle a lieu (trois prises dans
  le même bois : moitié moins de rencontres de l'espèce) ; la trace s'efface de 3 % par jour ;
- **Sauvegarde** : l'état est gardé à part de la partie (plus d'un mégaoctet), dans le navigateur
  et, avec `node serveur.js`, sur disque dans `sauvegardes/populations.json` (écriture atomique). Au
  chargement, la copie du disque fait référence ; celle du navigateur ne sert que sans serveur ;
- `api.populations()` donne l'état : populations par faction, groupes, garnison, et pour le secteur
  du joueur la menace et les hardes.

**Économie provinciale (à l'essai).** Marchés, stocks, prix, convois de marchandises, pénuries et
dégâts des raids : voir `docs/economie-provinciale.md` (`src/economie.js`, branché sur le Stirland
par `src/economie-province.js`, vérifié par `node tools/economie.mjs 90`). Elle avance avec les
populations, un jour par jour de jeu, et voyage dans la même sauvegarde. Le journal (J) montre le
marché du lieu ; le prix d'une ration suit celui du pain. `api.economie()` donne l'état.

**Équilibrage.** `regulate` (dans `src/strategie/monde.js`, réglages `REGULATION`) applique chaque
jour des pressions nommées, sans fixer de cible : rivalités de clans et disette chez les orques ;
surpopulation et prédation chez les gobelins ; pour les hommes-bêtes, une capacité par secteur de
forêt et la dispute du territoire entre clans ; reconstitution lente des réserves nécromantiques ;
pour les brigands, un vivier de recrues par secteur qui se remplit avec les combats, l'insécurité
des routes, l'alerte et la pauvreté, où les repaires puisent et d'où naît un nouveau repaire quand
la crise dure ; là où la garnison tient la route, les bandes se défont ; plafond des garnisons
impériales. Aucun groupe ne naît sans origine : les recrues sortent du vivier, les hordes de leur
campement. Sur trois ans et quatre graines : orques +5 % (−26 à +46), gobelins +58 % (−21 à +102),
morts-vivants +69 % (+16 à +139), brigands −29 % (−66 à −12), hommes-bêtes +1 % (−20 à +24),
Empire +31 %, faune +16 %.

**Garde-fous de l'apprentissage.** En jeu les poids des réseaux sont figés. `node
tools/populations.mjs` a trois modes : `mesurer` (évolution sur N années), `apprendre`
(apprentissage ouvert, écrit des poids candidats), `valider` (poids en service contre candidats,
sur dix graines identiques et cinq ans, poids figés ; six critères par faction : survie, diversité
des décisions, adaptation au milieu, réaction, ressources, équilibre ; le candidat est accepté s'il
ne fait pas pire sur aucun ; `--adopter` remplace alors les poids et garde les précédents).

### Sauvegardes

- **Jamais de journée à moitié calculée** : le calcul d'une journée (populations, économie) est
  étalé sur la journée de jeu. Une sauvegarde demandée (menu, repos) termine d'abord ce calcul ; la
  sauvegarde automatique le presse (une étape par image) et s'écrit à son terme ; à la fermeture de
  la page, seule la compagnie est écrite et la province garde sa dernière sauvegarde complète, puis
  rattrape la journée au chargement ;
- **Ensemble** : compagnie et province sont écrites dans le même geste, dans le navigateur et, avec
  `node serveur.js`, dans `sauvegardes/partie.json` et `sauvegardes/populations.json` ;
- **Copie de secours** : la sauvegarde d'avant est gardée (`*.prec.json` sur disque, clé `-prec`
  dans le navigateur) et sert si la dernière est absente ou abîmée ;
- **Versions** : `SAVE_VERSION` et `MIGRATIONS` dans `src/game.js` ; une sauvegarde plus ancienne est
  mise à jour au chargement (v1 → v2 : les lanceurs gardent les sorts qu'ils avaient).

Un seul emplacement de sauvegarde pour l'instant.

### Magie : puissante et rare

Cinq cercles : la magie mineure, puis les cercles 1 à 4 (`SPELLS`, `MAGIE`, `SPELL_START` dans
`src/data.js`).

- **Accès** : un cercle s'ouvre à un certain niveau. Sorcier : niveaux 1, 5, 9 et 14 ; prêtresse :
  1, 6, 11 et 16 ;
- **Sorts appris** : un lanceur ne connaît que deux sorts au départ. Les autres s'apprennent dans des
  grimoires (`grimoire_<sort>`), une fois, par qui peut les lire. On peut recopier un sort d'un
  cercle pas encore ouvert : il attend ;
- **Rareté** : premier et deuxième cercles chez les marchands, à prix fort, et de loin en loin dans
  le butin ; troisième cercle sur les chefs (35 %) et parfois dans les décombres d'un campement
  incendié ; quatrième cercle sur les chefs seulement (12 %) ;
- **Puissance** : boule de feu sur six mètres ; colonne de flammes sur neuf ; tempête de braises
  sur vingt-deux mètres, qui met en déroute ce qu'elle n'a pas tué ; rempart de foi (douze secondes
  sans blessure) ; colère de Sigmar sur trente mètres, qui foudroie morts-vivants et démons, met
  les autres en déroute et soigne la compagnie ;
- **Incantation et risque** : les sorts des troisième et quatrième cercles demandent 1,5 et 3,5
  secondes d'incantation ; un coup reçu a une chance sur deux de la rompre (la magie est perdue) ;
  le sort se retourne contre le lanceur dans 5 % et 8 % des cas ;
- la magie ne revient qu'au repos ou par un élixir.

Ajouter un sort : une entrée dans `spells` (`cercle`, `cost`, `kind` : bolt, heal, healall, buff,
storm, wrath) et son nom dans `classSpells+` ; son grimoire est créé pour les sorts du jeu de base
(pour une extension, déclarer l'objet `grimoire_<sort>` de type `grimoire`).

### Conséquences visibles de la simulation

`src/consequences.js` lit ce que l'économie et les populations savent d'une localité et en tire ce
que le monde montre quand on y entre (`etatLocalite`) :

| Dans la simulation | Dans le monde |
| --- | --- |
| dégâts d'un raid | maisons incendiées (carcasse noircie, toit effondré, on n'y entre plus), les trois quarts des dégâts |
| réparation en cours | échafaudages sur d'autres maisons |
| dégâts de plus de 12 % | chevaux de frise à chaque entrée, passage laissé libre |
| dégâts de plus de 20 % | soldats blessés sur la place |
| pénurie de vivres | étals vides sur la place (garnis sinon, bien garnis si la localité est prospère) |
| voisin sinistré à moins de 12 km | réfugiés sur la place, qui disent d'où ils viennent |

Le tirage est stable : la même maison reste brûlée tant que les dégâts ne sont pas réparés (les
réparations consomment bois et outils, chaque semaine). À l'arrivée, le journal résume l'état du
lieu. `api.etat(id)` le donne ; `api.raid(id, gravité)` frappe une localité pour essai.

### Portes, guet et chemin de ronde

- **Vantaux** : chaque porte de ville, de château et de monastère a ses vantaux, rabattus contre
  les jambages le jour, fermés la nuit et sous alerte (`porte()` dans `src/world.js`,
  `updateGates` dans `src/game.js`). Les châteaux et les monastères n'en avaient pas ;
- **Heures** : fermeture de 21 h à 6 h ; plus tôt les jours de crainte, plus tard les jours de
  fête. Porte close : on frappe, et le guet ouvre contre un péage ;
- **Gardes** : deux gardes en faction derrière chaque grande porte ; on peut leur parler ;
- **Contrôle** : quand la compagnie entre par une grande porte, de jour, le guet l'arrête parfois
  (une fois au plus par porte et par jour ; 45 % en ville, 30 % ailleurs). En ville, on paie une
  couronne d'octroi ; le garde remarque un compagnon blessé (`controleAuxPortes`) ;
- **Chemin de ronde** : une galerie de bois accrochée au côté intérieur du mur, avec son escalier
  et un arbalétrier : sur les trois pans qui suivent chaque grande porte des enceintes de pierre,
  et de part et d'autre du châtelet des châteaux (`ronde()`). On y monte et on y marche.

### Végétation réglée sur la fluidité

Les distances de détail des arbres suivent le nombre d'images par seconde (`updateDetail` dans
`src/game.js`, `setDetail` dans `src/terrain.js`). Image fluide (plus de 52 par seconde, deux
mesures de suite) : la qualité monte d'un cran ; image lente (moins de 38, puis moins de 26) : elle
baisse. De 0,5 à 3 : le modèle détaillé va de 14 m à 216 m, l'image plate commence entre 60 m et
260 m. Un arbre ne change de forme qu'après avoir nettement franchi un seuil (12 % de marge).
L'image plate avait une face noire (éclairée à l'envers) : corrigé, et sa teinte est accordée au
modèle. `api.detail()` donne le réglage en cours.

### Pas de niveaux : Blessures, dégâts et blessures critiques

Le niveau général n'existe plus comme source de puissance. L'expérience est un capital à investir
dans la carrière ; elle ne donne plus rien d'elle-même. Règles : `src/combat-regles.js` (module pur,
partagé avec l'outil d'équilibrage).

- **Blessures** : la réserve de vie est la caractéristique B. Départ selon la race (humain 6, nain
  7, elfe 6, halfelin 5), un point de plus pour un guerrier ou un forestier ; ensuite, seulement les
  gains du plan de carrière. Un vétéran a une douzaine de Blessures, pas des centaines ;
- **Dégâts** : `max(0, F + 1D6 + Mod − E − PA)`. Un 6 se relance et s'ajoute (deux fois au plus),
  ce qui garde dangereux un adversaire ordinaire. Armes : `mod` ; armes de tir : `fe` (Force
  effective) ; armures : `def` en points d'armure (0 à 3) ;
- **Débordement** : +5 au toucher par assaillant en plus (au plus +20), +1 de dégâts à quatre ;
- **Monstres** : leur fiche est ramenée à l'échelle (`profilMonstre`) : brigand B6 F3 E3, orque B12
  F5, troll B25 F7 E6. Une fiche peut fixer `B`, `F`, `E`, `PA` ;
- **Blessures critiques** : à zéro Blessure, on tire une gravité (mineure, sérieuse, grave, très
  grave, mortelle). Mineure et sérieuse laissent debout avec une gêne (CC, CT, Ag) ; les autres
  mettent hors de combat ; très grave fait saigner (à soigner dans les 90 secondes). Un point de
  **Destin** (1 à 3 selon la race) rachète une blessure mortelle. Le repos referme les plaies en
  une à cinq nuits, les soins d'un prêtre tout de suite ;
- **Magie** : la réserve vient du cercle atteint (6, 12, 24, 40, 60), et le cercle de la carrière ;
  dégâts des sorts divisés par trois et soins par quatre pour tenir sur l'échelle ;
- **Indice de puissance** (`puissance(ch)`) : il situe un personnage, sans donner de bonus.

Anciennes parties : converties au chargement (les caractéristiques gagnées restent, jusqu'à trois
Blessures de plus, le cercle de magie ouvert reste ouvert) ; l'ancienne sauvegarde est gardée telle
quelle sous la clé `…-avant-v3`. Essais : `node tools/equilibre-combat.mjs` et
`node tools/test-combat-regles.mjs`.

### Vocations, professions et arbres

Cahier des charges : `docs/systeme-vocations-professions.txt`. Ses lignes « machine » sont importées
sans ressaisie par `node tools/importer-carrieres.mjs` vers `src/carrieres/catalogue.js` (fichier
généré : 4 vocations, 24 branches, 240 talents, 38 professions, 139 débouchés directs, 528
reconversions, 38 épreuves d'admission). La filière des sorciers compte cinq professions, une par
degré de magie (complément V1.2 du cahier) ; le cahier de la magie est `docs/systeme-magie.txt`
(proposition, pas encore codée).

- `src/carrieres/moteur.js` — moteur pur : prix d'un rang selon l'affinité de la profession,
  plafonds, achat de rangs (PS) et de caractéristiques (XP), changement de profession par route
  directe ou reconversion, épreuves d'admission, historique des coûts réellement payés,
  transactions rejouables sans double débit. Une vérification qui échoue ne modifie rien ;
- `src/carrieres/jeu.js` — raccord au jeu : chaque compagnon porte sa progression (`ch.prog`), créée
  à la demande à partir de sa classe (soldat → Mercenaire, brise-fer → Garde, prêtresse → Novice,
  sorcier → Apprenti sorcier). Les gains achetés s'ajoutent aux caractéristiques du jeu ; les
  talents listés dans `EFFETS` agissent en combat et chez les marchands ;
- `src/carrieres/interface.js` — fenêtre « Carrière » (touche K, ou bouton de la fiche) :
  caractéristiques, arbres des quatre vocations, professions et conditions, acquis et historique.

Ce que rapporte le jeu : chaque point d'expérience donne 1 XP et 1 PS de carrière ; une quête
accomplie donne 100 XP, 100 PS et un jalon, une seule fois.

**Races et création.** Une nouvelle partie demande une race, une profession initiale (19 au choix,
par vocation) et un nom. Quatre races (`RACES` dans `src/carrieres/jeu.js`), aux profils de départ de
notre adaptation : l'humain sans point faible ; le nain solide et têtu mais lent ; l'elfe vif et fin
d'esprit (INT et FM 40 au départ, ce qui rapproche des seuils de la haute magie) ; le halfelin adroit
et avenant mais frêle. Les caractéristiques du jeu viennent de ce profil. Le moteur du jeu reçoit une
classe selon le métier : soldat, brise-fer (guerrier nain), forestier, filou, lettré, sorcier
(apprenti occultiste), prêtresse (novice religieux). Les quatre héros d'origine restent à recruter.

**Ce qui n'est pas encore relié.** Six talents sur 240 agissent dans le jeu (Maniement, Coup
puissant, Visée, Garde, Garde renforcée, Marchandage) ; les autres s'apprennent et se gardent, et
la fenêtre les marque « effet à relier ». Les savoir-faire, les sorts de secours, les mentors en
tant que personnages, les techniques actives et la création par profession restent à faire. Tests : `node tools/test-carrieres.mjs`.

### Départ seul et recrutement

Une nouvelle partie commence par la création du personnage : on choisit sa vocation parmi les
quatre du jeu et son nom, et l'on arrive **seul** à Leicheberg (`newGame(hero, name)`). La
compagnie compte de un à quatre membres ; la fiche, le combat, la vue tactique et la sauvegarde
suivent cet effectif.

Les autres héros attendent dans le bourg, chacun près de ce qui lui ressemble, et s'engagent contre
une solde : Markus près de la milice (25 co), Borin près de la forge (40 co), Elsbeth près de la
chapelle (15 co), Aldric près de l'auberge (30 co). Un compagnon engagé disparaît du bourg
(`G.flags.compagnie`, par classe). Un PNJ de zone marqué `recrue: '<classe>'` n'est bâti que si ce
compagnon n'est pas déjà dans la compagnie ; son dialogue appelle `api.recrue(classe)` et
`api.recruit(classe, coût)`.

Une ancienne partie à quatre héros se charge telle quelle. `newGame()` sans argument donne encore
la compagnie de quatre (essais).

### Commerces : lesquels, et où

`COMMERCES` (`src/province.js`) donne les boutiques, le seuil de population où chacune paraît, et
l'endroit où elle s'installe :

| Commerce | À partir de | Où | Vend |
| --- | --- | --- | --- |
| Épicerie | 150 hab. | place | articles courants |
| Boulangerie | 300 | place | rations |
| Boucherie | 600 | rues | rations |
| Tailleur | 900 | rues | cuir, robes |
| Apothicaire | 1 500 | place | potions, grimoires de soin |
| Armurerie | 2 500 | vers les portes | armes et armures |
| Librairie | 4 000 | place | grimoires des deux premiers cercles |

S'y ajoutent les services déjà présents : auberge et chapelle sur la place, artisans du lieu sur
les rues, forge et écurie vers les sorties (le feu, le bruit et les chevaux loin du cœur), moulin
à l'écart. L'écurie d'un relais de poste reste contre son auberge. Les remises n'ont plus d'enseigne.

### Cartes et brume

`src/carte.js` tient ce que la compagnie sait du pays (`G.flags.carte`) :

- **en y allant** : le terrain parcouru se dévoile par cases de 250 m ; un lieu à moins de 1,5 km est repéré ;
- **en voyant** : une enseigne approchée à moins de 28 m est notée ;
- **par ouï-dire** : un habitant interrogé sur le commerce indique les enseignes de son bourg ; sur
  les routes, les localités voisines. Les villes de 2 500 habitants et plus sont connues de tous.

Trois cartes : la mini-carte (toujours visible, avec les enseignes connues en couleur), la carte des
**alentours** (touche M, quatre échelles de 800 m à 24 km, molette ou boutons) et la carte de la
**province**. Les deux dernières sont sous la brume hors de ce qui est connu ; un lieu connu par
ouï-dire est en italique, cerclé de pointillés.

### Familles, société, démographie (V2)

`src/foyers.js` (module pur, testé par `npm run test:foyers`). Les foyers d'un lieu sont générés
**avant** les individus (`genererFoyers`), à partir de l'identité du lieu : ils sont stables d'une
visite et d'une partie à l'autre, sans rien écrire dans la sauvegarde.

- **Foyer** : un nom, une maison, un métier de maison, un **rang** (marginal, peuple, bourgeois,
  noble) et une **aisance** (misère, modeste, aisé, riche) tirés séparément : il y a des nobles
  ruinés et des gens du peuple aisés. La tenue suit l'aisance, pas le rang.
- **Membres** : chef, conjoint, enfants, aïeul, domestique ; ou chambrée du guet (jeunes soldats
  sans famille). Chacun a son année de naissance, sa santé et la durée de sa vie.
- **Démographie** : l'âge se déduit de la date (`horloge.an`, `appliquer`). Les enfants grandissent,
  deviennent apprentis puis adultes ; les enfants à naître paraissent à quatre ans ; les morts
  disparaissent, et leurs proches en parlent. Pas encore de mariages ni de foyers nouveaux.
- **Journées** (`activity` dans `src/people.js`) :
  - l'eau du jour revient au domestique, sinon à tour de rôle à ceux de la maison qui le peuvent
    (`corveeDuJour`), hommes ou femmes, enfants ou anciens valides ; jamais aux soldats ;
  - la longueur de la journée suit le besoin du foyer : bouches à nourrir par bras au travail, et
    aisance (`effortDe`) ;
  - les nobles ont une charge : terres, justice, commandement, administration, maison ;
  - les anciens robustes travaillent encore, journée courte et sieste ; les autres sont retirés,
    et gardent les petits ;
  - les enfants étudient si la famille le peut et que le lieu l'offre (précepteur chez les nobles
    aisés, temple s'il y en a un) ; sinon ils aident selon le métier de la maison ;
  - le guet va de la recrue (16 ans, exercice le matin) au vétéran (corps de garde, plus de rondes)
    et au sergent (relève les postes).
- **Allure** : packs PNJ V1 et V2 (`pn_`, 264 personnages), accessoires tenus en main (`pa_`) et
  pièces de tenue (`pt_` : tablier, coiffe, cape), posés par `modelActor` (`src/models.js`).
  Fichier `assets/models/pack-pnj.json` pour les hébergeurs sans `.glb`.

### Économie des foyers (V3, étape 1)

`src/foyers-economie.js` (module pur, `npm run test:foyers-economie`). **Ce n'est pas une seconde
économie** : la production, les stocks, les prix et la couverture alimentaire restent ceux de la
simulation provinciale (`src/economie.js`), agrégés par localité. Cette couche répartit ces
conditions réelles entre les maisons. Elle lit la localité (prix, couverture, dégâts) et n'écrit que
dans l'état des foyers (`G.flags.foyersEco`) ; elle ne crée ni ne détruit aucune denrée.

- **État d'un foyer** : épargne, dette et créancier, patrimoine (terres, bétail, outils, atelier),
  faim, aisance du jour, journal des six derniers faits.
- **Revenus** (`revenuDuJour`) : gain de chaque membre au travail selon son métier, son âge, ses
  outils et son atelier ; récolte et bétail au prix réel du grain ; rentes et gages des nobles.
  L'ouvrage se raréfie quand le lieu est sinistré ou affamé.
- **Dépenses** (`depenseDuJour`) : le pain et le bois au prix du jour pour chaque bouche ; viande,
  vêtements et outils selon l'aisance ; gages du domestique.
- **Fiscalité** : taille sur le revenu (6 % ; bourgeois 10 % ; nobles 4 %) et dîme de 10 % sur
  le produit de la terre. Les péages restent ceux des portes.
- **Quand l'argent manque** : on vend (bétail, outils, terre, atelier — à vil prix en temps de
  disette), puis on emprunte au foyer aisé le plus riche du lieu. L'argent prêté passe d'une maison
  à l'autre ; les intérêts et les remboursements aussi.
- **Mobilité** : l'aisance suit la richesse par bouche, après deux mois de suite au-delà d'un
  seuil. La tenue des habitants suit l'aisance du jour.
- **Misère durable** : mendicité après vingt jours sans ressource ; départ du foyer après cent
  trente jours, s'il existe un lieu voisin mieux pourvu (le foyer disparaît alors du lieu ; il
  n'apparaît pas encore à l'arrivée).
- **Installation** : à la première visite d'un lieu, ses foyers vivent huit mois aux conditions
  ordinaires (`installer`) ; ce qu'on voit est un équilibre. Ensuite, un pas par jour pour les
  lieux déjà visités et chargés ; à l'entrée, rattrapage des jours manqués (120 au plus, aux
  conditions du jour).
- `api.foyers()` : l'état des foyers du lieu ; `detresseDuLieu()` : part des foyers en détresse.

Pas encore : mariages, héritages, embauche entre foyers, effet de la détresse sur la sécurité.

### Dynasties : identités permanentes, mariages, héritages, migrations (V4)

`src/dynasties.js` (module pur, `npm run test:dynasties`). Le générateur de foyers ne sert plus
qu'**une fois par lieu** : à la création de son registre (`creerRegistre`). Ensuite le registre
(`G.flags.dyn`, dans la sauvegarde) fait foi ; modifier le générateur ne change plus les habitants
connus.

- **Identité** : chaque personne a un `pid` permanent (`h123`), indépendant de son nom, de son
  métier et de son domicile ; chaque foyer un `id`. La parenté est faite d'identifiants (`pere`,
  `mere`, `conj`) : elle survit aux décès, aux mariages et aux déménagements. L'identifiant du
  personnage en jeu est ce `pid` ; la mémoire des conversations y est attachée.
- **Mariage** (`mariages`, `marier`) : âge, célibat définitif pour certains, écart de rang, écart
  d'aisance, écart d'âge, affinité ; jamais entre parents par le sang ; il faut de quoi
  s'installer. L'héritier reste dans la maison et son conjoint l'y rejoint ; sinon nouveau foyer,
  doté par les deux familles. On va chercher femme dans les lieux voisins connus si le lieu
  n'en offre pas.
- **Naissances** : couples mariés, selon l'âge de la mère, l'espacement, le nombre d'enfants
  souhaité, la faim ; mortalité des premières années.
- **Décès** : au terme de la vie ; la faim durable l'avance.
- **Succession** : le conjoint, sinon l'aîné des enfants en âge, qui reprend le métier et, chez
  les nobles, la charge.
- **Héritage** (`dissoudre`) : à l'extinction d'un foyer, argent, biens et dettes vont aux enfants
  établis ailleurs, sinon aux frères et sœurs ; sans héritier, déshérence : terres et atelier vont
  au domaine du lieu (`reg.domaine`), où d'autres les rachètent. La terre ne disparaît jamais.
- **Veuvage** : remariage possible jusqu'à un âge donné ; les jeunes enfants suivent.
- **Orphelins** : la parenté d'abord, puis le temple, puis une maison qui peut les nourrir ; leurs
  biens les suivent en tutelle ; à seize ans ils s'établissent.
- **Migration** (`partir`, `jourDeRoute`, `installerArrivant`) : le foyer quitte le registre de
  son lieu avec ses membres, son argent, ses bêtes, ses outils et ses dettes ; terres et atelier
  restent au pays, vendus à moitié prix. Il voyage (25 km par jour), peut être pillé, perdre l'un
  des siens, changer de destination ; à l'arrivée il entre dans le registre du lieu, ou attend que
  ce lieu soit connu (`D.attente`).
- **Généalogie** : `lienEntre` (père, tante, cousin, gendre…), `prochesReg`, `descendants`.
- **Réglages** : `REGLAGES` (âges, taux, dot, fertilité, mortalité, route) et `AGREGE`.

Trois niveaux de simulation (`src/game.js`) :

1. **individuel** — le lieu où l'on est : journées, déplacements, dialogues ;
2. **foyers** — tous les lieux connus (déjà visités), chaque jour, que le joueur y soit ou non :
   `jourDuLieu` (économie, départs, démographie tous les dix jours) ;
3. **agrégé** — toute la province, une fois par mois : `moisAgrege` tient pour chaque localité sa
   population, sa part de misère, ses naissances, décès, départs et arrivées, d'après la couverture
   alimentaire et les dégâts réels. Un lieu connu tire sa part de misère de ses foyers, qui sont
   un échantillon de sa population. Un lieu qui souffrait avant la première visite fait vivre
   cette disette à ses foyers à la création du registre.

Simulateur hors jeu : `node tools/simuler-demographie.mjs 100 --crises` déroule 1 à 100 ans sur
quelques lieux et affiche population, foyers, âges, aisance, nobles, épargne, dettes, terres,
événements et lignées, puis contrôle la cohérence du registre (`verifier`).

Sauvegardes : version 4. Un lieu déjà connu entre au registre à la prochaine visite avec les mêmes
habitants, leur état économique et leur mémoire de dialogue.

### Régulation, mobilité sociale, lien avec la province (V5)

**Régulation par le territoire** (`src/dynasties.js`, `cadre`) — pas de population cible : chaque
lieu a des logements (`reg.logis`), des emplois hors de la terre (`reg.emplois`) et des terres en
nombre fini.

- **Ouvrage** : quand les actifs dépassent les emplois, l'ouvrage se partage (`pressionDe`) et les
  gains baissent pour tous ceux qui ne vivent pas de la terre.
- **Logement** : un couple qui fonde un foyer a besoin d'un logis libre ; sinon il bâtit (s'il en
  a les moyens), cohabite un temps, ou attend. Les logis d'un foyer éteint ou parti se libèrent.
- **Exode** : quand l'ouvrage manque, des jeunes sans établissement partent vers un lieu voisin
  connu où l'on embauche, sinon « au loin » (leur identité reste aux archives).
- **Fléaux** : `L.epidemie` (surtout les petits et les vieux) et `L.guerre` (hommes en âge de
  porter les armes) ajoutent une surmortalité ; la faim l'avançait déjà.

**Sortir de la misère** (`src/foyers-economie.js`) :

- **Embauche réelle** (`embaucher`, chaque mois) : un patron (atelier, grande terre) prend des gens
  des foyers les plus pauvres et leur verse un gage sur son épargne ; l'ouvrage fait lui rapporte.
- **Apprentissage et reconversion** : deux ans chez un maître, et l'on sait son métier.
- **Caisses** : la taille va à la ville, la dîme au temple (`reg.caisse`) ; elles reviennent en
  **travaux** payés aux maisons sans ressource et en **aumônes**. Le surplus part au prince.
- **Faillite**, rachat de terres au domaine, remboursement : déjà en place.

**Noblesse** — aucun quota. Le titre (rang), la fortune (aisance), la terre et la famille sont
quatre choses distinctes.

- mariages nobles à l'échelle de tous les lieux connus ; à défaut, épouse venue d'une autre
  province avec sa dot ;
- branches cadettes : sans terres, elles vivent d'une charge (armes, administration, justice) ;
- anoblissement, en ville seulement : par la fortune tenue des années (le titre se paie) ou par
  le service (sergent blanchi sous le harnois, scribe du conseil) ; l'anobli garde ses affaires ;
- une lignée peut s'éteindre ; une maison noble ruinée garde son titre.

**Lien avec la province** (`src/demographie-province.js`) : chaque mois, la population agrégée de
chaque localité (`moisAgrege`) est renvoyée à la simulation provinciale (`appliquerDemographie`) :
les habitants comptés par l'économie, donc ce qu'ils consomment, et ses capacités de production,
qui suivent les bras — les ateliers à proportion, la terre presque pas (elle ne s'étend guère).
Rien n'est extrapolé des habitants visibles : seuls comptent les effectifs agrégés.

**Stockage** (`src/stockage.js`) : la partie est aussi écrite dans IndexedDB, par morceaux — un
tronc et un enregistrement par localité, réécrit seulement s'il a changé. Si le stockage local est
plein, il ne garde que le tronc. « Exporter la partie » (menu) donne le fichier complet. Archives :
un mort n'est oublié que s'il n'est plus cité par personne, où que ce soit (`elaguer`).

**Laboratoire démographique** : `npm run labo:demographie` (ou `node tools/labo-demographie.mjs
--scenario=famines --graines=5`) déroule sept scénarios — province prospère, conditions
ordinaires, famines répétées, guerre prolongée, épidémies, effondrement puis reconstruction,
province entière (500 ans) — avec plusieurs graines, et écrit pour chacun JSON, CSV et une page de
graphiques dans `rapports/demographie/`. Le registre est contrôlé à chaque relevé.

**Garde-fous** : `npm run verifier:syntaxe` compile tous les fichiers ; `tools/donnees/sauvegarde-v3.json`
est une vraie sauvegarde de la version 3, relue par `tools/reprise-sauvegarde.mjs` (navigateur).

### Pack PNJ Stirland V3 : personnages articulés

Les habitants et les voyageurs ne sont plus des modèles chargés : ils sont **construits** à partir
d'une description. Deux modules :

- `src/apparence.js` (pur, `npm run test:apparence`) **décrit** : `personneDe` donne ce qui tient à
  la personne et ne change pas — visage, peau, cheveux, coiffure, barbe, carrure (quatorze
  morphologies selon l'âge, le sexe et la corpulence) — d'après son identité permanente ; les
  cheveux blanchissent et les hommes se dégarnissent avec l'âge. `tenueDe` donne ce qui suit la
  situation : étoffes selon la fortune du jour, pièces selon le sexe, le rang, le métier, le grade,
  la saison et le moment (`contexte` : travail, maison, fête). On reconnaît donc quelqu'un qui
  change de tenue, s'enrichit ou se ruine.
- `src/personnages.js` **construit** : un squelette commun (bassin, colonne, poitrine, cou, tête,
  bras, avant-bras, mains, cuisses, jambes, pieds) portant des pièces taillées à la demande —
  visage, coiffures, barbes, jupe, tunique, pourpoint, tablier, cape, coiffe, bonnet, chapeau de
  paille, capuchon, béret, atour, et pour le guet tabard, cuirasse, casque, écharpe, bouclier, arme
  d'hast. Les outils de métier viennent du pack V2 (`pa_`).
- **Animations** : poses calculées sur le squelette — marche, course, repos, et les gestes
  `marteler`, `balayer`, `biner`, `laver`, `porter`, `mendier`, `garde`, `exercice`, `prier`,
  `parler`, `assis`, `jouer`, `danser`. `gesteDe(label)` choisit le geste d'après l'activité que
  l'emploi du temps annonce ; les anciens sont voûtés et marchent plus lentement.
- **Niveaux de détail** : détails (visage, mains, ceinture, accessoire) cachés au-delà de 24 m ;
  au-delà de 62 m, une silhouette de trois blocs, sans animation du squelette.
- **Portraits de dialogue** : tirés de la même description (peau, cheveux, barbe, coiffe, habit).
- **Atelier** : `personnages.html` montre des rangées de personnages (âges, fortune, métiers,
  guet) avec tous les gestes, la rotation, les niveaux de détail et d'autres visages.

Les 264 modèles `pn_` des packs V1 et V2 ne sont plus utilisés par les habitants.

#### Médecine (`src/medecine.js`, `npm run test:medecine`)

Dans l'esprit du jeu de rôle sur table, avec des chiffres propres au projet : on ne guérit pas en
dormant une nuit.

- **États** : légèrement blessé (se remet seul, deux Blessures par nuit s'il a mangé) ; gravement
  blessé, au tiers de ses Blessures ou porteur d'une blessure critique sérieuse non soignée (la
  nuit ne lui rend rien sans quelqu'un qui veille sur lui, ou un lit).
- **Premiers soins** (bouton sur la fiche, ou objet « Pansements ») : test sous l'Intelligence du
  meilleur soigneur, +20 (tâche courante), −20 sans formation, −10 sans pansements, −10 sur
  soi-même. Réussi : une à trois Blessures selon la marge, hémorragie arrêtée. Une fois par plaie.
  Un profane qui tire 91 ou plus aggrave.
- **Talents** : Premiers soins (formation), Traumatologie et Maître médecin (+1 Blessure),
  Chirurgie (opérer), Chirurgie complexe. La prêtresse est formée.
- **Blessures critiques** : mineures et sérieuses se referment avec le repos ; graves et au-delà
  ne guérissent qu'une fois opérées (temps de repos et malus divisés par deux).
- **En ville** (`PRATICIENS`, « Demander des soins… ») : rebouteux, sage-femme, herboriste,
  apothicaire, chirurgien-barbier — chacun panse à son prix et opère jusqu'où il sait ; seul le
  chirurgien fait tout. Une opération ratée se retente le lendemain. Le prêtre referme les plaies
  et rend les blessures graves guérissables.
- **Nuits** : au bivouac, celui qui tient les soins panse chacun ; à l'auberge, un lit rend une
  Blessure de plus et hâte les blessures soignées, sans tout remettre.

#### Bivouac et services d'auberge (`src/bivouac.js`, `npm run test:bivouac`)

Le bivouac est un savoir-faire **de la compagnie** (gardé dans `G.flags.bivouac`), pas d'un
personnage : il survit aux départs et aux recrues.

- **Expérience et rangs** : chaque nuit dehors rapporte (davantage sous la pluie, en terre hostile
  ou après une attaque ; rien en lieu habité). Cinq rangs — Bleus, Routiers, Coureurs des bois,
  Vétérans, Vieille compagnie — ouvrent feu discret, quatrième carte, pluie sans malus, guet sans
  surprise, carte mise de côté.
- **Le soir** (bouton Repos) : le site (abri, eau, bois, pluie, froid, terre hostile, sous terre),
  la tâche de chacun (guet, cuisine, soins, entretien, fourrage, étude — gardée d'un soir à
  l'autre), puis trois cartes tirées au sort dont on joue une.
- **Deck** (`CARTES`) : cartes de base, de rang, de métier des compagnons (forestier, prêtresse,
  brise-fer, sorcier) et cartes apprises. Les meilleures coûtent : ration, feu visible, nuit courte.
  Tout bonus vaut pour la journée qui suit et s'efface au bivouac suivant.
- **Risque** : il suit ce qui rôde vraiment (ennemis vivants près du camp, tout le niveau sous
  terre). Rien ne rôde : rien n'arrive. Le guet le divise par deux et évite la surprise.
- **Repos** : une nuit rend une part des Blessures (plus avec vivres, bon site, cuisine, cartes),
  et non plus tout. La fatigue monte après une mauvaise nuit ; à deux, −5 pour toucher.
- **Auberge** (`SERVICES`, « Les services de la maison… ») : repas chaud, bain, tournée (une
  nouvelle réelle des localités voisines, ou rien), armes fourbies, et dans une auberge sur trois
  un vieux routier qui enseigne une carte (`routierDe`). Une nuit dans un lit efface la fatigue.

#### Marchés et étals (`src/marches.js`, `npm run test:marches`)

Simple à dessein : le marché sert le commerce, les rencontres et l'information, sans simuler
d'achats entre habitants.

- **Étals selon la production** (`composerMarche`) : chaque étal vend ce que la localité produit le
  mieux d'après ses capacités réelles — pain, grains, viande, bois, outils ; le pain d'abord.
- **Heures** (`marcheOuvert`) : le Marktag de 7 h à 14 h partout ; chaque jour sauf le Festag dans
  les villes (un étal sur deux, 8 h à 13 h) ; toute la journée les jours de foire ; rien sous
  alerte ni les jours de crainte.
- **État réel** (`etatEtal`) : prix du jour, étal garni, cher, rare ou vide selon les stocks de la
  localité ; on y apprend le convoi attendu ou celui qui part. Rien n'y est modifié.
- **En jeu** : `Voir l'étal` donne le prix et les nouvelles ; aux étals de vivres, un second appui
  achète une ration, prise sur le stock réel de la localité. L'étal qu'on regarde en face passe
  devant les clients qui s'y tiennent.
- **Monde** : les marchands sont derrière leur étal aux heures du marché, pas autrement ; les
  clients devant, tournés vers l'étal ; en ville, un peu de monde chaque jour.
- **Réactions** : quand une maison a faim, on fait la queue devant le temple en fin de matinée ;
  après une attaque, on vient aux nouvelles sur la place en fin d'après-midi ; sous alerte, le
  marché se vide.

#### V3.4 — Fonctions et métiers placés dans le jeu

Le catalogue (`src/metiers.js`) compte soixante-dix fonctions en treize familles. Chacune a son
lieu de travail, son équipement, son geste, et selon le cas : son **horaire** (`h`), son **poste**
(`ou`), ce qu'on la voit faire (`dit`), son **horizon de connaissance** en kilomètres (`km`, lu par
`src/dialogue-horizon.js`) et ses **sujets de dialogue** (`sujets`, lus par `src/dialogue-choix.js`).

- **Habitants** : chaque métier de foyer a sa fonction (`FONCTION_DU_METIER`) ; l'habitant en tire
  ses sujets et son horizon. Métiers ajoutés aux foyers à la création d'un registre
  (`diversifier`, `METIERS_AJOUTES`) : scieur, tanneur, charpentier, tonnelier, négociant, et une
  sage-femme par lieu assez peuplé. À l'atelier, chacun fait son ouvrage (« cercle un tonneau »,
  « gratte les peaux », « tisse à son métier »).
- **Postes publics** (`fonctionsPubliques`, selon la taille du lieu et son temple) : bourgmestre et
  changeur dans les grandes villes ; bailli, greffier, chirurgien-barbier, éclaireur, contrebandier
  dès mille habitants ; messager ; percepteur ; novice et fossoyeur s'il y a un temple ; rebouteux
  ou herboriste dans les petits lieux. Ils tiennent leur poste aux heures ouvrables
  (`activiteDePoste`) : le bailli siège sur la place, dîne à midi, va à l'office au Festag ; le
  percepteur lève la taille au Bezahltag et au marché ; le messager est souvent parti ; le
  contrebandier ne se montre qu'à la nuit, à l'auberge ; sous alerte, chacun rentre et l'éclaireur
  tient la porte.
- **Routes** : onze sortes de voyageurs, chacun avec sa fonction — paysan, colporteur, vagabond,
  berger, pèlerin, charretier, messager, marchand, éclaireur, patrouilleur, et le contrebandier à
  la brune.

#### V3.3 — Vie collective (premier volet)

Sur la place, on ne se tient plus chacun dans son coin (`spotOf` dans `src/people.js`) : ceux qui
causent forment de petits cercles et se font face ; les enfants jouent en rondes ; les recrues
s'alignent pour l'exercice, face au sergent ; on danse en rond les jours de fête ; on s'assied à
trois par banc au bord de la place ; les mendiants se tiennent au bord ; au temple, les fidèles se
rangent face au portail. Les groupes changent chaque jour. Un habitant immobile regarde son groupe
et ne se tourne vers le voyageur que s'il s'approche à moins de 4,5 m.

Restent à faire : repas familiaux, marché animé autour des étals, patrouilles et relèves,
enterrements, mariages et processions.

#### Peuples de l'Empire : nains, halfelins, elfes (`npm run test:peuples`)

- **Allure** (`PEUPLES`, `personneDe(cle, sexe, ans, race)` dans `src/apparence.js`) : chaque peuple
  déforme la morphologie de base — nain trapu aux jambes courtes, halfelin petit à grosse tête,
  elfe élancé — et a ses traits : barbe longue des nains, tresses des naines ; boucles, favoris et
  grands pieds velus des halfelins ; oreilles en pointe, cheveux longs et visage glabre des elfes.
  Mise : ceinturon et bottes ; gilet et pieds nus ; cape, tête nue, galon d'argent.
- **Registre** (`peupler`, `donnerPeuple` dans `src/dynasties.js`) : à la création du registre d'un
  lieu, quelques maisons sont d'un autre peuple (`PART_PEUPLES` : en ville 3,5 % de nains, 6 % de
  halfelins, 0,6 % d'elfes ; aux champs 7 % de halfelins, 1 % de nains), avec leurs prénoms, leurs
  noms et leurs métiers. Jamais chez les nobles ni dans les chambrées du guet. On se marie dans son
  peuple ; les enfants en héritent. Un lieu déjà connu d'une ancienne partie n'est pas modifié.
- **Âges** : la simulation compte en âges humains ; l'âge *dit* est celui du peuple
  (`ageDuPeuple` : un nain de quarante ans d'âge humain en a quatre-vingt-huit).
- **Fonctions** (`PEUPLES_FONCTIONS` dans `src/metiers.js`) : dans les lieux générés, une part des
  tenanciers est d'un autre peuple — forgerons et armuriers nains, aubergistes et cuisiniers
  halfelins, parfois un apothicaire ou un tailleur elfe — et en porte le nom et le titre.
- **Routes** : quelques voyageurs halfelins, nains et elfes.
- **Dialogue** : chaque peuple accueille à sa façon ; le titre dit le peuple (« Potière naine »).

#### V3.2 — Tenues dynamiques

Un habitant change de tenue selon le moment, sans changer de visage. `momentDe(activité, alentours)`
(`src/apparence.js`) lit ce qu'il fait et ce qui l'entoure, et `tenueDe` en tire la tenue :

| Ce qui change | Effet |
| --- | --- |
| Au travail | tablier, outil, coiffe de métier |
| Chez soi, à l'auberge | ni tablier ni outil ; le soldat hors service est en civil |
| À l'office | les hommes se découvrent |
| Jour de fête | une teinture au-dessus de sa condition, des rubans |
| Pluie | capuchon et cape (un sac pour les pauvres) |
| Grand froid, hiver | bonnet ; cape et bottes pour qui en a |
| Nuit | une lanterne, si l'on en a une et la main libre |
| Deuil dans la maison (six mois) | en noir quand on le peut, un brassard sinon ; pas de rubans |
| Alerte | le guet casqué, cuirassé, bouclier au bras ; les hommes du peuple prennent fourche, hache ou faux |
| Faim dans la maison | teint gris, corps amaigri |
| Fortune | étoffes selon l'aisance du jour (déjà en place) |

En jeu (`src/people.js`, `revetir`), l'habitant se change **hors de vue** : chez lui, ou à plus de
28 m. L'atelier a un sélecteur de moment.

#### V3.1 — Métiers et fonctions (`src/metiers.js`, `npm run test:metiers`)

Quarante-six fonctions en onze familles (auberge, artisanat, commerce, religion, administration,
armée, noblesse, marginalité, transports, santé, campagne). Chacune relie quatre choses :

- une **allure** reconnaissable sans lire le nom — deux fonctions n'ont jamais la même silhouette
  (tenue, coiffe, accessoire, bras nus, emblème) : tablier de cuir et marteau du forgeron, toque du
  cuisinier, chope de l'aubergiste, robe et emblème du prêtre, bure et capuchon du moine, chaîne du
  bourgmestre, plumet du capitaine, haillons du mendiant, bandage et ballot du réfugié ;
- un **geste** de travail ; un **lieu** de travail ;
- un **profil de connaissances** pour les dialogues (`profession` lit `npc.fonction`).

`fonctionDe(npc)` trouve la fonction d'un personnage du jeu d'après son rôle ou son titre ;
`habiller(npc)` lui donne son allure, son portrait, sa taille et son geste. Sont ainsi vêtus : les
tenanciers (aubergistes, boutiquiers par commerce, forgerons, prêtres, meuniers, fermiers,
intendants, abbés, bateliers, maîtres de relais), les moines, les gardes des châteaux et des
frontières, la milice, les gardes des portes et du chemin de ronde, les réfugiés. Les compagnons à
recruter gardent leur modèle d'origine. Nouvelles pièces : robe, toque, calotte, feutre, plumet,
chaîne de charge, corde, ballot, sacoche, haillons, bandage, emblème.


### Allure des habitants

Sous les yeux de la compagnie, chacun marche à son pas. Hors du champ de vue (derrière elle, ou à
plus de 230 m), celui qui est en route presse le pas peu à peu, de ×1,1 jusqu'à ×3, pour rattraper
son emploi du temps ; dès qu'on le revoit, il reprend vite une allure normale. Plus personne ne
saute d'un lieu à l'autre près de la compagnie : quand trop de trajets sont à calculer d'un coup,
les suivants attendent le tour d'après (`updatePeople` dans `src/people.js`).

### On entre partout

Tout bâtiment a une porte et un intérieur :

- **granges des champs et abris à bêtes** : une porte sur le long côté, une pièce tirée de la graine
  du lieu (`petitInterieur` dans `src/donjons.js`) : foin, caisses, parfois des rats, rarement un
  coffre oublié ;
- **écuries et entrepôts** des bourgs : ils ont maintenant leur intérieur, comme les maisons ;
- **maisons incendiées** : on entre dans les ruines (décombres, murs noircis).

Ces intérieurs sont rebâtis à la demande ; la sauvegarde ne garde que l'endroit d'où l'on est entré
(`G.flags.abris`).

### Donjons générés

`src/donjons.js` produit des donjons à partir d'un type, d'une graine et d'une profondeur, sous la
forme que bâtit déjà `buildDungeon` (une grille de caractères). La même graine redonne le même
donjon : morts, portes ouvertes et coffres vidés restent justes d'une visite à l'autre.

- **Six types** (`DONJONS`) : crypte, mine abandonnée, caverne, caves et cachots, égouts, sanctuaire
  occulte. Chacun a son tracé, son habillage (`look` : texture, répétition et couleur des murs, du
  sol et du plafond ; hauteur ; couleur des feux), ses occupants par profondeur, son chef et son décor ;
- **Quatre tracés** : `salles` (pièces, couloirs, portes), `galeries` (boyaux et chambres),
  `grotte` (automate cellulaire), `canaux` (réseau maillé) ;
- **Niveaux** : un à trois, reliés par des escaliers ; le chef est au fond du dernier ; les coffres
  sont loin de l'entrée, et le premier du dernier niveau peut tenir un grimoire ;
- **Sous les lieux remarquables** (`donjonDuLieu`) : 161 des 300 lieux ont une entrée (une trappe
  de pierre près du lieu). On ressort à l'endroit d'où l'on est descendu (`G.flags.donjons`).

Contrôle : `node tools/donjons.mjs 200` (tout d'un seul tenant, sortie, escaliers, chef, coffres,
occupants et objets connus, reproductibilité) ; `node tools/donjons.mjs --plan=crypte` affiche un plan.

Ajouter un type : une entrée dans `DONJONS`, et dans `SOUS` le type de lieu qui y mène.

### Lieux remarquables (prototype)

Trois cents sites à découvrir hors des localités (arbres vénérables, chapelles ruinées, dolmens,
gibets, manoirs incendiés, bosquets cristallins… quatorze types), bâtis à l'approche du joueur.
La carte (M) donne une rumeur vers un site proche ; on le découvre à 45 m et on l'étudie sur
place. Voir `docs/lieux-remarquables.md` et `docs/kit-lieux-remarquables.md`
(`src/lieux-remarquables*.js`, `content/stirland-lieux-remarquables.js`, contrôles :
`node tools/test-lieux-remarquables.mjs`). `api.lieuxRemarquables()` donne le compte.

### Combat tactique (prototype)

Touche T, en extérieur : vue isométrique sur le terrain réel (100 m de côté, cases de 50 cm), pause
active (Espace), clic au sol pour déplacer la compagnie, clic sur un ennemi pour l'attaquer, molette
pour le zoom, crochets pour tourner, G pour la grille. Les monstres prennent des places autour de
la compagnie au lieu de s'empiler. Voir `docs/combat-tactique.md` (`src/terrain-tactique.js`,
`src/vue-tactique.js`, tests : `node tools/tactique.mjs`). La brume du monde est écartée pendant le
rendu de cette vue. `api.tactique()` donne l'état.

**Un seul moteur pour les deux vues.** Les coups se résolvent au même endroit (`strikeMelee`,
`strikeRanged`, `hitMods` dans `src/game.js`), que l'on se batte en vue subjective ou tactique :

- hauteur : +10 au toucher si l'attaquant domine la cible de plus de 1,2 m, −10 en contrebas ;
- encerclement : +8 par autre héros au contact de la cible (au plus +16) ;
- couvert : −20 au tir si un obstacle borde la cible du côté du tireur ;
- moral (`shaken`, `NERVE`) : quand un des leurs tombe, les ennemis proches peuvent fuir, surtout
  blessés ou débordés. Gobelins et snotlings lâchent vite, orques et trolls tiennent, morts-vivants
  et chefs ne fuient jamais.

En vue tactique s'ajoutent : la file d'ordres (Maj + clic ajoute un déplacement ou une cible à la
suite, y compris pendant la pause) ; les sorts par héros (F : chaque lanceur choisi lance son sort
rapide sur sa propre cible, depuis sa place) ; un lanceur sans arme de tir emploie de loin sa magie
mineure au lieu de courir au contact ; la vue fonctionne sous terre et dans les maisons (le plafond
s'efface).

**Quatre héros.** En vue tactique, chaque compagnon vivant a son pion (son modèle animé), sa
position, son chemin, sa cible et son propre rythme d'attaque. Touches 1 à 4 : choisir un héros ;
Tab : tous ; clic sur un héros : le choisir. Clic au sol : les héros choisis s'y rendent en
formation. Clic sur un ennemi : ils l'attaquent, au contact ou à distance s'ils ont une arme de
tir. Un héros sans ordre se défend contre qui l'approche. Les monstres visent le héros le plus
proche et se répartissent autour de chacun. La caméra suit le premier héros choisi ; au retour à
la vue subjective, la compagnie se retrouve à sa place.

### Fêtes

Sept fêtes tombent aux mêmes jours partout : les six jours intercalaires et la fête de Sigmar
(18 Sigmarzeit). Chaque lieu a en plus sa fête patronale, et les carrefours marchands une foire
annuelle de deux jours (`festival` dans `src/people.js`).

- **Jour de joie** : office le matin, puis banquet sur la place (tables dressées, bannières,
  tonneaux), danse le soir, feu de joie pour les solstices, Mittherbst et la fête de Sigmar ; les
  portes ferment plus tard.
- **Foire** : étals et chalands toute la journée sur la place.
- **Jour de crainte** (Hexenstag, Geheimnistag) : on prie au temple l'après-midi, tout le monde
  est terré dès 16 h 30, les portes ferment à 17 h et les deux lunes sont pleines.

Les habitants annoncent la fête qui vient. `api.festival()` et `api.nextFestival()` les donnent
à une extension.

### Météo

Le temps qu'il fait dépend du pays (`src/weather.js`) : brume au marais et en forêt, pluie, orage
et neige précoce dans les collines, ciel dégagé en plaine, ciel couvert et orages vers la Sylvanie.
Il est tiré du jour et de la région, donc commun à deux bourgs voisins, et change toutes les quatre
heures. Six temps : clair, couvert, brume, pluie, orage, neige. Dès qu'il neige, et tout l'hiver,
le pays prend son manteau blanc : sols, toits et feuillages.

La nuit est éclairée par les deux lunes. Mannslieb, blanche, suit un cycle régulier de 25 jours :
une nuit de pleine lune est claire, une nuit de lune nouvelle est d'encre. Morrslieb, verdâtre, est
erratique : sa taille et son éclat changent chaque nuit, et grosse, elle verdit le pays. Les nuages
voilent les lunes et les étoiles. De nuit, leurs phases s'affichent à côté de l'heure.

Une extension peut imposer un temps ou une saison : `api.weather('neige')`,
`api.weather(null, 'hiver')`, et `api.weather()` pour revenir au temps du pays.

Les portes des remparts sont des ouvertures de largeur fixée, là où une voie franchit le mur :
4 à 5,5 m de passage pour une grande porte entre ses deux tours, 2,6 m pour une poterne.

Les portes ont des vantaux : ils se ferment de 21 h à 6 h, et tant qu'une alerte est donnée sur
le lieu. Une extension donne l'alerte avec `api.alert('wurtbad', 180)` (trois heures de jeu) et la
lève avec `api.alert('wurtbad', 0)`. Porte close, on frappe : le guet ouvre une grande porte contre
2 couronnes la nuit, 6 en cas d'alerte ; les poternes restent fermées.

### Relief

Le relief suit la carte de la province (`biomeAt` et `height` dans `src/terrain.js`) :

- **Plaines** : elles ondulent, en longues houles d'une dizaine de mètres et en ondulations plus courtes ;
- **Collines** : les massifs nommés (Stirhügel, collines de Klam, collines de Lenthag, Collines Hantées)
  et quelques autres, jusqu'à une soixantaine de mètres ;
- **Montagnes** : les Montagnes du Bord du Monde occupent le coin sud-est, au-delà de Hardenburg et de
  Steuben. Le massif est construit dans l'ordre géographique (`src/massif.js`) : une chaîne orientée
  nord-est / sud-ouest, un sommet par maille (pic, dent, aiguille, dôme ou cime), des crêtes qui les
  relient surtout dans le sens de la chaîne, un col au point bas de chaque crête (selle, brèche, ou
  col des crêtes transversales), des versants plus raides en haut qu'au piémont, découpés d'éperons
  et de couloirs, des vallées entre les crêtes, et par endroits des ressauts et des replats. Les
  crêtes courantes sont vers 2 000 m, les plus hauts sommets passent 4 000 m ;
- **Étagement** : prairie, forêt de conifères jusqu'à 1 100 m puis clairsemée jusqu'à 1 900 m, alpage,
  éboulis sur les pentes de 23 à 31°, roche nue au-delà de 30° ou de 2 000 m, neige au-dessus de 2 500 m ;
- **Villages et rivières de montagne** : ils sont au fond d'une vallée, le massif s'efface sur 3 km
  autour d'eux ;
- **Sommets et cols nommés** : `mountainFeatures(gx, gz, r)` (ou `api.mountains()` en jeu) donne nom,
  nature et altitude ; le jeu annonce celui qu'on atteint ;
- **Torrents et lacs** : une source tous les 2,4 km environ au-dessus de 800 m ; l'eau descend la plus
  grande pente jusqu'à sortir du massif, rejoindre une rivière ou un autre torrent, ou se perdre dans
  une cuvette, où une fois sur trois elle forme un lac. Le torrent creuse une ravine de 1,4 m et
  s'élargit vers l'aval ; les routes le passent à gué. Tracés calculés par
  `node tools/tracer-torrents.mjs` (`content/stirland-torrents.js`, lus par `src/torrents.js`) ;
- **Roches** : parois, strates et surplombs sur les pentes de plus de 40°, éboulis et pierriers entre
  24 et 40°, blocs, pierres, monolithes et aiguilles sur les replats, un cairn à chaque sommet ou col
  nommé, quelques pierres dans les collines ; roche enneigée au-dessus de 2 500 m (`src/rocks.js`) ;
- **Routes** : en montagne le tracé paie la pente (rien jusqu'à 5°, très cher au-delà de 15°, presque
  interdit au-delà de 25°) et cherche donc les vallées et les cols ;
- **Lointains** : le relief qui domine le joueur de plus de 50 m se détache au-delà de la brume, en
  silhouette bleutée, jusqu'à 60 km (`updateSkyline` dans `src/game.js`), par temps clair ou couvert ;
- **Chemins creux** : une voie sur trois (sentiers, chemins, routes, hors marais) est encaissée de 1 à
  2,3 m entre deux talus (`sunk` sur le tronçon) ;
- les bourgs restent sur un replat, et par temps clair on voit jusqu'à 275 m.

### Terroirs : la couronne agricole

Entre un lieu habité et la nature sauvage, le sol est occupé (`src/farmland.js`). Chaque point d'un
terroir appartient à une parcelle qui a sa forme, sa clôture, sa culture et son aspect de saison :

- **Zones**, du bord bâti vers l'extérieur : jardins (potagers, vergers, enclos), champs, prés et
  pâturages, puis une frange de friches où les arbres reviennent ;
- **Étendue** : la table `CROWN` donne la profondeur de la couronne selon le lieu, de 50 à 200 m pour
  une ferme isolée jusqu'à 2 à 5 km pour une capitale. La lisière est irrégulière ; la couronne est
  plus petite en forêt (clairière), s'arrête au marais, en montagne et au bord des rivières, et
  celles de villages voisins se rejoignent ;
- **Parcelles** : lanières de 26 à 56 m sur 120 à 250 m en plaine, clos trapus dans les collines
  (bocage). L'orientation change tous les 900 m ;
- **Pente et terrasses** : on ne laboure pas un versant ; au-delà de 6° la parcelle devient
  pâturage, au-delà de 14° friche. Les terrasses sont l'affaire du piémont des montagnes : là,
  entre 5° et 14°, les cultures proches du village sont en gradins de 2,4 m, un replat puis un mur
  de soutènement continu en pierre. Ailleurs, seules les vignes des coteaux en ont ;
- **Cultures** : blé, seigle, orge, avoine, épeautre, pois, fèves, lin, chanvre, choux, navets,
  jachère, prairie de fauche, pâturage, vergers des quatre fruitiers, vigne sur les coteaux ;
- **Orientation** : les lanières d'un quartier sont tournées vers le village le plus proche (en
  éventail autour de lui) ; près d'une rivière elles descendent à l'eau et en suivent les courbes ;
- **Limites** : chaque limite de parcelle a sa nature, la même des deux côtés : haie vive (noisetiers,
  prunelliers, ronces, un chêne ou un frêne de loin en loin), muret de pierres sèches, clôture de
  bois à deux lisses, fossé de drainage, chemin de desserte entre deux lanières, ou rien (champs
  ouverts des grandes plaines). Bocage dans les collines, enclos autour des pâturages. Une lacune
  de loin en loin sert d'entrée ; murets et clôtures s'enjambent ;
- **Sillons** : les labours sont rayés dans le sens de la lanière, sauf en été sous les cultures ;
- **Mobilier** : meules en été et en automne, épouvantails, abreuvoirs, ruches, granges des champs
  et abris à bêtes dans la couronne extérieure ;
- **Saisons** : `landColor` donne la teinte de chaque culture (semis verts au printemps, blés dorés et
  lin bleu en été, chaumes et labours en automne, terre nue l'hiver) ; les parcelles sont repeintes
  quand la saison change ;
- la forêt ne pousse pas dans les champs et les bêtes sauvages n'y rôdent pas ;
- `landUse(gx, gz)` (dans `src/terrain.js`) ou `api.land()` en jeu donnent la parcelle : nom, culture,
  nature, terroir. C'est le point d'appui pour l'économie, les métiers et les quêtes rurales.

### Routes de montagne

Dans le massif, le tracé est refait sur une grille de 30 m (`traceMountains` dans `src/province.js`)
avec un coût qui dépend de la pente dans le sens de la marche : la route prend le versant en écharpe
et tourne en épingle. Elle évite les parois, cherche les cols, et réutilise une chaussée de montagne
déjà tracée. La chaussée est une banquette taillée dans le versant (`bench`). `node
tools/tracer-routes.mjs` recalcule le tout.

### Routes et chemins

L'importance d'une voie vient de sa fréquentation (`traffic` dans `src/province.js`) : les échanges
entre bourgs, d'autant plus forts qu'ils sont peuplés et proches, empruntent le plus court chemin,
et chaque tronçon additionne ce qui lui passe dessus. Le réseau se hiérarchise de lui-même :

| Voie | Largeur | Revêtement |
| --- | --- | --- |
| Sentier (fermes, moulins, écarts) | 1,5 m | terre, herbe sur les bords |
| Chemin | 2,4 m | terre ; platelage sur pilotis au marais |
| Route | 3,4 m | terre, deux ornières |
| Grande route (diligence) | 4,6 m | terre, deux ornières |
| Chaussée (les plus passantes) | 5,4 m | pavé |

**Choix des liaisons.** Les bourgs sont reliés d'après une distance « ressentie » (ligne droite
alourdie par les milieux traversés et les rivières à franchir), puis des liaisons directes sont
ouvertes entre bourgs importants quand le réseau impose plus d'une fois et demie la distance à vol
d'oiseau (`LOOP`).

**Tracé.** Chaque route cherche le trajet le moins coûteux sur le terrain (A*, `trace`) : plaine 1,
collines 2, forêt 3, forêt dense 5, marais 8, plus un forfait pour franchir une rivière et une forte
pénalité près d'un village ou d'une ferme qui n'est pas sa destination (`COST`, réglable). Les routes
contournent donc marais et forêts profondes au lieu de les traverser en ligne droite.

**Réseau ramifié.** Toutes les routes sont tracées sur une même grille de 120 m, les plus importantes
d'abord, et suivre un tronçon déjà tracé coûte moitié moins (`traceAll`, idée reprise du générateur
de routes d'Azgaar's Fantasy Map Generator). Une route secondaire rejoint donc la grande route et la
suit : le réseau a de vrais carrefours en rase campagne, signalés par un poteau qui donne les
distances par la route. Le calcul (une douzaine de secondes) est fait d'avance par
`node tools/tracer-routes.mjs`, qui écrit `content/stirland-routes.js` ; à relancer si les lieux,
les rivières ou les coûts changent. Un lieu ajouté par une extension est tracé à la volée.

**Propriétés d'un tronçon.** `roadKm(e)` : longueur réelle le long du tracé ; `e.tier` : importance ;
`e.flow` : fréquentation ; `stateOf(e)` : entretien (entretenue, dégradée, boueuse, abandonnée), qui
règle l'aspect (boue sombre, herbe qui regagne un sentier abandonné) et l'allure de marche.
`journey(a, b)` additionne les longueurs réelles et les allures.

**Signalisation.** Poteau à chaque sortie (destination, distance réelle par la route, nature et état
de la voie), panneau au nom du lieu à chaque entrée, bornes de pierre tous les 500 m le long des
grandes routes et des chaussées.

**Diligences.** Départs à 6 h, 10 h et 14 h ; 10 km/h, un quart d'heure de relais tous les 20 km,
prix à la distance réelle (`COACH`). On attend le prochain départ.

En ville, les grandes rues sont pavées (toutes les rues dans la capitale) ; ailleurs, terre battue.
À un carrefour, la voie la plus importante continue et la plus petite vient buter contre son bord.
La texture suit la position dans le monde : pas de couture d'un tronçon à l'autre. Les collines
montent à une cinquantaine de mètres ; il n'y a pas de montagnes au Stirland.

### Raccorder une province voisine

Le monde est prévu pour s'étendre : toutes les positions sont en mètres dans un repère unique, tiré
des longitudes et latitudes de l'Atlas (`toMeters`), et rien dans le moteur ne suppose une seule
province.

- **Portes.** Au bout d'une grande route, vers chaque pays voisin (`NEIGHBOURS` : Reikland,
  Talabecland, Ostermark, Sylvanie, Moot, Averland, Wissenland), le Stirland a un poste-frontière :
  `DB.province.gates`, lieux d'identifiant `porte-<pays>`, avec `gate: { to, name, from }`. Ce sont
  les points de raccord.
- **Apporter une province.** Une extension ajoute ses localités et ses rivières, dans le même
  format que `content/stirland-localites.js` et `content/stirland-rivieres.js` :

  ```js
  export default {
    id: 'averland',
    'localites+': [['averheim', 'Averheim', lon, lat, population], …],
    'rivieres+': [['Aver', rang, [lon, lat, lon, lat, …]], …],
  };
  ```

  Elles sont réunies à celles du Stirland au démarrage : routes, fréquentation, diligences, ports,
  relais et bourgs sont calculés sur l'ensemble. Préfixer les identifiants de lieux par celui de
  la province évite les doublons.
- **Routes.** Les liaisons sont choisies d'après une distance qui tient compte du terrain et des
  rivières, puis tracées. Relancer `node tools/tracer-routes.mjs` après l'ajout pour figer les
  tracés ; sans cela, les routes nouvelles sont tracées à la volée, sans réemploi des tronçons.
- **À faire avec la première province voisine** : remplacer le poste-frontière par la vraie route
  (le lieu `porte-<pays>` devient un simple relais), et étendre `biomeAt` (milieux) au nouveau pays.

### Marches, galeries et estrades

Le sol n'est plus le seul plancher : une zone porte des `surfaces` (rampes et paliers au-dessus du
sol). On monte d'un pas de 50 cm au plus ; on gagne donc une galerie par son escalier, on passe
dessous sans y être hissé, et l'on tombe si l'on quitte le bord. Les coursives ont un escalier et
un palier praticables, et la porte de l'étage s'ouvre depuis la galerie. Dans une recette
d'intérieur, `dais: 0.45` sur une pièce surélève son fond d'un quart d'étage.

### Diligences, relais et bateaux

- **Lignes** : chaque ligne de diligence a ses étapes, ses heures de départ et un relais tous les
  18 km environ, dans un village de la route (`relay` sur le lieu). Le relais a une auberge où
  dormir, une écurie, des palefreniers et des postillons avec leur journée.
- **Trajet** : on monte aux bouts de ligne et aux relais, à l'heure de passage. Le trajet se fait
  réellement, à `COACH.speed` mètres par seconde (trois fois le pas) : le pays défile, on s'arrête
  aux relais et l'on peut y descendre (E). L'horloge avance de la durée du trajet.
- **Ports** : un bourg au bord d'une rivière navigable a un quai, des barques et un batelier
  (`port` sur le lieu, `quay` sur la zone). Il propose les ports voisins de la même rivière ;
  on descend le courant deux fois plus vite qu'on ne le remonte (`BOAT`).
- **Voyageurs** : sur les routes autour de la compagnie passent paysans, colporteurs, pèlerins,
  marchands et patrouilles ; plus la voie est importante, plus on en croise. Chacun dit d'où il
  vient, où il va, ce qu'il porte (`produceOf` : le produit du pays d'origine) et l'état du chemin.

### Habitants

Environ un habitant sur trente est visible dans les rues (2 au hameau, jusqu'à 140 dans la capitale).
Chacun a un métier tiré de ceux du lieu (`jobsFor` dans `src/people.js` : paysans au village,
artisans et marchands en ville, bûcherons, carriers ou bateliers selon la ressource et le rôle du
bourg, gardes en ville), une maison, un lieu de travail et une journée :

- lever, travail, dîner à midi chez soi ou à l'auberge, travail, soirée (auberge, place, pas de
  sa porte), coucher ; chacun avec son léger décalage ;
- **saison** : la journée de travail suit le soleil (5 h 30 à 19 h 30 l'été, 8 h à 16 h l'hiver),
  et le travail des champs change (labours, fauche, récolte, fossés) ;
- **semaine de huit jours** : marché sur la place le Marktag, office au temple puis repos le Festag ;
- **temps** : sous la pluie, l'orage ou la neige, ceux qui travaillent dehors restent à l'abri ;
- **événements** : la nuit chacun dort et le guet tient les portes ; sous alerte (`api.alert`),
  tout le monde se barricade et les gardes prennent les armes.

Les trajets suivent le réseau des rues. Quand on parle à un habitant, il dit ce qu'il est en
train de faire. Un personnage d'extension devient un habitant mobile avec `role: 'villager'`
et `home: true` ; son `title` doit être un métier de `JOBS`.

### Passages, coursives, cours, caves et égouts

- **Passages voûtés** : en ville, là où une venelle file entre deux maisons, un étage de colombage
  l'enjambe (`arches` sur la zone). On passe dessous.
- **Coursives** : les auberges, et une partie des maisons de ville aisées, ont à l'étage une galerie
  de bois sur l'arrière, avec son escalier et son auvent (`coursive: true` sur un bâtiment pour l'imposer).
- **Cours intérieures** : en ville close, les cours sont pavées et fermées d'un muret de pierre.
- **Caves** : près d'une maison de ville sur deux en a une, contre une sur huit au village.
- **Égouts** : les villes de 250 bâtiments et plus ont un réseau de galeries sous leurs rues
  (zone `<ville>~egouts`). On y descend par cinq regards, un près de la place et quatre vers les
  portes ; chaque regard remonte à son endroit. Rats, skavens et, au fond, un rat-ogre et son butin.

### Croissance, rôle économique et plans de maisons

Méthodes reprises de deux projets libres (voir Crédits dans `README.md`) :

- **Distance le long des rues.** Le bourg grandit de proche en proche depuis sa place, la distance
  étant mesurée sur le réseau des rues et non à vol d'oiseau : il s'étire le long de ses routes.
  On en tire une pression d'occupation, forte au centre et faible en lisière : façades plus étroites
  et rangées continues au cœur, parcelles plus larges et trouées de jardins vers les bords.
- **Rythme des façades.** Chaque rue a son module, et la largeur d'une maison dépend de celle de
  sa voisine, au lieu d'un tirage indépendant.
- **Rue du rempart.** Une venelle court au pied du mur, côté ville.
- **Rôle économique** (`role` sur la zone, affiché sur la carte) : carrefour marchand (place plus
  grande, auberge et relais en plus), port fluvial (entrepôts près de l'eau), bourg d'artisans
  (ateliers selon la ressource du pays : bois, pierre, minerai), bourg agricole (plus de granges).
- **Plans de maisons par programme** (`plan: 'cloison'` dans une recette d'intérieur) : chaque
  type de logis a son programme de pièces par niveau (part de surface, position rue/fond,
  priorité). L'emprise, rectangulaire ou en L, est découpée récursivement, puis un arbre de portes
  part de la pièce d'entrée. Recettes concernées : `house`, `townhouse`, `tavern`, `shop`, `manor`.

### Dimensions, densité et dépendances

Les bourgs restent compacts : l'étendue de la province se sent entre les lieux, pas dans les rues.
On distingue le **noyau bâti** de l'**agglomération avec ses dépendances** (les deux surfaces
s'affichent sur la carte). Médianes mesurées sur les 511 agglomérations :

| Catégorie | Bâtiments | Noyau bâti | Avec dépendances |
| --- | --- | --- | --- |
| Hameau | 5–15 | 0,006 km² | 0,012 km² |
| Petit village | 15–30 | 0,010 km² | 0,022 km² |
| Grand village | 30–60 | 0,029 km² | 0,074 km² |
| Bourg | 60–120 | 0,035 km² | 0,066 km² |
| Petite ville | 120–250 | 0,10 km² | 0,25 km² |
| Grande ville | 250–500 | 0,18 km² | 0,31 km² |
| Capitale (Wurtbad) | 590 | 0,30 km² | 0,56 km² |

La densité dépend de la forme (`COEF` dans `src/province.js`) : un village groupé est plus serré
qu'un village-rue, et un village dispersé s'étale bien davantage. En ville, les rangées de maisons
sont entrecoupées de cours et de jardins, sauf dans le quartier pauvre ; `spread` sur la zone règle
cet étalement (0 = au plus compact, 1,45 par défaut).

Largeurs : venelle 2,6 m, rue secondaire 4 à 5 m, rue principale 5 à 8 m, avenue de capitale 9 à
10 m. Place centrale de 12 m de côté au hameau à près de 70 m dans la capitale.

L'étendue autour des maisons est occupée, pas vide :

- derrière les maisons, potagers, vergers, enclos et cours (30 à 150 m² ; jusqu'à 600 m² pour une
  cour de ferme), clos de claies de bois ;
- granges, remises et ateliers de planches, avec leurs tas de bois et de foin ;
- cimetière clos d'un muret contre la chapelle ;
- enclos à bétail, pâtures et vergers en lisière ;
- champ de foire aux portes des bourgs, terrain d'exercice de la milice ;
- étals sur la place des bourgs et des villes ;
- en ville close de pierre : un cinquième des maisons en **faubourgs** le long des routes, hors
  les murs, et un fossé au pied du rempart.

Aucune de ces dépendances ne peut fermer un passage : le plan vérifie après coup que chaque porte
reste reliée à la place, et retire les clôtures qui gêneraient.

En ville, les secteurs ont chacun leur condition : ruelles de 3 m et hautes maisons en surplomb
chez les pauvres, rues larges et grandes parcelles chez les riches. La demeure du seigneur (manoir,
ou palais dans une cité) se dresse au nord. Les châteaux sont des lieux à part : enceinte à tours
rondes, châtelet, donjon, logis, écuries, forge.

Les défenses dépendent de la population, et l'on se fortifie davantage près de la Sylvanie. `walls`
sur la zone impose un niveau :

| `walls` | Défense |
| --- | --- |
| `0` | aucune |
| `0.5` | palissade de bois, portes à gros poteaux |
| `1` | mur de pierre crénelé, tours rondes, portes entre deux tours carrées |
| `2` | double enceinte : la vieille ville et ses faubourgs |
| `3` | triple enceinte : s'y ajoute la citadelle autour du palais |

L'enceinte enveloppe les maisons en suivant leur contour, contourne les terrains réservés
(`keepOut`), et s'ouvre d'une porte partout où passe une grande rue ou une route.

Un bâtiment peut être orienté librement par `rot` (en radians ; la façade regarde vers
`(sin rot, cos rot)`) : `w` est alors sa façade et `d` sa profondeur.


## Intérieurs des bâtiments

Chaque maison (`kind: 'house'`) ou chapelle (`kind: 'temple'`) d'une zone extérieure reçoit
automatiquement un intérieur : une instance par niveau, 20 % plus grande que le bâtiment vu de
dehors. La fiche du bâtiment dit à quoi il sert et ce qu'il contient :

```js
{ kind: 'house', x: -16, z: -8, w: 12, d: 9, h: 5, door: 's', sign: 'Le Pendu Souriant',
  use: 'tavern',                                // recette : house, tavern, shop, temple, forge, stable, mill, dormitory, manor, palace, keep…
  id: 'taverne',                                // facultatif : identifiant stable de l'intérieur
  keeper: 'otto',                               // PNJ de la zone installé à l'intérieur, à son comptoir
  floors: 1,                                    // nombre d'étages (1 par défaut pour une maison)
  cellar: { name: 'Cave du Pendu Souriant',     // sous-sol : true, ou une fiche
            spawns: ['squelette'], chest: { gold: 15, items: ['potion_soin'] } } }
```

`interior: false` laisse le bâtiment fermé.

### Recettes par type de lieu

Une recette décrit la répartition des pièces de chaque niveau (`ground`, `upper`, `cellar`) : une
pièce de devant, où donne la porte, et des pièces du fond séparées par des cloisons.

```js
interiors: {
  forge: {
    ground: {
      front: { name: 'Atelier', wall: ['weaponrack', 'barrel', 'box_large'], counter: 'table_medium' },
      back: [{ name: 'Réserve de charbon', door: true, wall: ['sack', 'crates_stacked'] }],
      backDepth: 0.3,                           // part de la profondeur donnée aux pièces du fond
    },
    upper: { front: { name: 'Logis', wall: ['bed_decorated', 'trunk_large_A'] } },
    cellar: { front: { name: 'Cave', wall: ['barrel_large', 'keg'] } },
  },
}
```

Par pièce : `wall` (meubles le long des murs, tournés vers la pièce), `center` (meubles au milieu
des grandes pièces), `counter` (devant l'occupant), `altar` (pièce maîtresse au fond), `density`
(0 à 1), et pour une pièce du fond `w` (largeur relative) et `door` (porte à ouvrir). Le générateur
garde libres la porte d'entrée, les escaliers et les passages. Un bâtiment trop petit reçoit moins
de pièces. Une recette sans niveau `upper` ou `cellar` n'en crée pas.

Pour un grand bâtiment, `plan: 'corridor'` remplace devant/fond par un couloir central qui dessert
des pièces des deux côtés : `{ plan: 'corridor', hall: 'Vestibule', roomW: 4, rooms: [{ name, wall,
center, door }] }`. `upper` peut être une liste, un plan par étage.

Les niveaux générés sont des zones comme les autres (identifiants `zone~b3~0`, `~1`, `~cave`) : une
extension peut en remplacer un par un plan dessiné à la main en enregistrant une zone du même nom.

## Donjons

Un donjon est un plan en texte, une case faisant 4 m : `#` mur, `.` sol, `<` sortie,
`D` porte, `C` coffre (contenu dans `chests`, dans l'ordre de lecture), `T` brasero, `R` relique.
Les autres lettres sont des monstres, selon la table `letters` de la zone. `cell` change la taille
d'une case, et `links` relie des niveaux entre eux : `links: { '+': { to: 'autreZone', link: '-', label: 'Monter' } }`.

## L'objet `api`

`api.quest(id)`, `api.setQuest(id, etat)`, `api.has(objet)`, `api.give(objet)`, `api.take(objet)`,
`api.gold(n)`, `api.xp(n)`, `api.pay(cout)`, `api.shop(id, titre)`, `api.inn(cout)`,
`api.heal(cout)`, `api.travel(zone, position)`, `api.log(texte, 'good' | 'bad' | 'dim')`,
ainsi que `api.G` (état de la partie) et `api.DB` (tout le contenu enregistré).

Voir `route-de-swartzhafen/extension.js` pour un exemple complet.


## Dialogue adaptatif : relier une extension au monde social

Chaque évolution du jeu doit examiner son impact sur les dialogues (voir
`AGENTS.md` et `docs/dialogues-evolutions.md`). Exemple de déclaration
pour un atelier de verrerie hypothétique, **sans** modifier le moteur :

```js
export default {
  id: 'verrerie',
  name: 'Verrerie',
  dialogue: {
    topics: {
      verrerie: {
        label: 'Le travail du verre', words: 'verre verrier verrerie',
        aliases: ['fabrique de verre'], knowledge: 'commerce',
        skills: { artisan: .85, marchand: .7 }
      }
    },
    profiles: [
      { id: 'verrier', match: ['verrier', 'maître verrier'],
        skills: { verrerie: .99, commerce: .7 } }
    ],
    providers: [{
      id: 'stocks', topics: ['verrerie'],
      read(ctx) {
        const stock = ctx.market?.stock?.verre;
        if (!Number.isFinite(stock)) return []; // cette ressource doit exister
        return [{ key: 'stock:' + ctx.day, topic: 'verrerie',
          detail: 'Il reste ' + Math.floor(stock) + ' lots de verre.',
          short: 'Le verre est encore disponible.',
          source: 'inventaire de l’atelier', quality: .9, ttl: 2 }];
      }
    }]
  }
};
```

Le nom du pack est l'identifiant de l'extension. Les identifiants de sujets
et de profils doivent être uniques. Un fournisseur reçoit le contexte
de lecture (`day`, `hour`, `here`, `market`, `economy`, `sector`, `sim`,
`sites`, `npc`). Il renvoie au plus 16 faits utiles ; `day`, `quality`,
`ttl`, `hops`, `secret`, `urgency`, `news`, `distorted` sont optionnels.
`lieu` (texte court, 80 caractères au plus) dit où le fait se situe, et `temoin: true` qu'il vient d'une
observation directe (avec `hops: 0`). Le degré de certitude n'est pas fourni : le moteur le déduit (`certitude` :
observé, rapporté, rumeur, périmé, erroné). Ces champs nourrissent les relances « Qui vous l'a dit ? » et
« Où exactement ? » sans exposer davantage : un fait secret reste refusé par la relance comme par la réponse.
Déclarer `news: true` sur le fournisseur pour qu'il soit interrogé sur les
rumeurs, et sur les faits réellement nouveaux pour qu'ils soient proposés.
Les faits d'un pack sont identifiés et datés pour la mémoire du personnage.
Les fournisseurs ne doivent pas modifier la simulation. Les extensions restent
du JavaScript de confiance, non isolé dans un bac à sable de sécurité.

Un métier déclaré ici est reconnu dans les conversations mais doit encore
être ajouté au générateur d'habitants si on souhaite le faire apparaître.

## Missions et politique : ajouter des modèles et des sources

Le gestionnaire des missions (`src/missions.js`) est la seule source des offres, accords, issues et récompenses ;
le dialogue (`src/dialogue-missions.js`) ne fait que les relayer. Une extension ajoute un modèle :

```js
import { registerMissionModel } from '../../src/missions.js';
registerMissionModel({
  id: 'escorte_pelerins', nom: 'Escorter des pèlerins', approches: ['combat', 'diplomatie'],
  commanditaires: ['pretre'],                       // rôles du moteur (profession)
  depuis(c) {                                       // c : { npc, role, m, ctx, monde, skill }
    // Ne lire que ce que le PNJ sait (c.m.knowledge, c.ctx.facts avec `ref`) ou un besoin réel du monde.
    return null | { cle, raison, texte, base, urgence, jours, objectif, conditions, consequences };
  },
  resolu: (offre, monde) => false,                  // le monde montre-t-il que c'est fait ?
  obsolete: (offre, monde) => false,                // l'affaire s'est-elle réglée sans la compagnie ?
});
```

Règles : l'identifiant d'une offre est `mission:<modèle>:<cle>` ; une même clé ne donne jamais deux offres. Le prix
est borné par les moyens du commanditaire (`BOURSE`, aisance, sinistres). Les approches possibles sont `combat`,
`enquete`, `negociation`, `infiltration` et `diplomatie` ; la négociation porte sur `prix`, `delai`, `avance` et
`conditions` (une fois chacune). Les conséquences (`{ succes: [...], echec: [...] }`) sont des effets `or`, `objet`,
`affinite`, `reputation` (`niveau`, `ref`, `delta`, `raison`) ou `economie`, appliqués une seule fois par les
gestionnaires concernés.

Une source politique (`src/politique.js`) rend des relations entre puissances, sans rien écrire :

```js
registerSourcePolitique({ id: 'conseils_du_sud', read: (monde) => [{ id: 'pacte', type: 'alliance', niveau: 'village',
  a: 'village:leicheberg', b: 'village:hirschfeld', x: 100, z: 100, secret: .8, membres: ['individu:<pid>'],
  detail: 'Les deux conseils se sont promis le grain du moulin.' }] });
```

Niveaux : individu, famille, guilde, village, ville, faction, province, empire. Un PNJ ne connaît une relation que si
son métier suit ce niveau (`RANG_POLITIQUE`, un cran de plus par ouï-dire), qu'elle est à portée de son horizon, et,
si elle est secrète (`secret` > 0,5), qu'il en est membre lui-même (individu, famille ou guilde). Coordonnées en km.

## Interactions sociales : ce qu'un modèle de mission peut en attendre

Les actes sociaux (`src/social.js`, `src/dialogue-influence.js`) ne créent ni offre ni issue : ils jouent sur des enjeux
que le moteur connaît déjà. Un modèle de mission en profite sans rien déclarer : le prix et la parole donnée valent pour
toute offre proposée. Deux crochets optionnels de modèle s'y ajoutent :

- `part(offre, monde)` : la part de la récompense due quand le travail a été partagé (par exemple `o.partAutorite`
  après une patrouille demandée) ; 1 par défaut ;
- `resolu` peut tenir compte de `offre.voie` (`'autorite'`) pour reconnaître une issue obtenue sans combat.

Les effets possibles s'ajoutent à la liste du gestionnaire : `securite` (patrouille demandée, exécutée par la simulation)
et `dette` (somme due après un mensonge démenti). La chance d'un acte se lit dans les carrières : pour qu'une carrière
d'extension compte, ajoutez ses gains aux ancrages `persuasion`, `marchandage`, `tromperie`, `intimidation` ou `autorite`
de `src/carrieres/jeu.js`.

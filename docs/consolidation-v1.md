# Consolidation générale V1 — état des lieux

But : une seule source de référence par domaine, des modules qui la partagent, et plus de
systèmes parallèles. Ce document est tenu à jour à chaque évolution (règle 8 d'`AGENTS.md`).

Légende : **Constat** = ce qui existe aujourd'hui, relevé dans le code. **Cible** = l'architecture
visée. **Travaux** = ce qu'il faut faire, du plus sûr au plus risqué. Les points marqués
« à lire » n'ont pas encore été vérifiés ligne à ligne.

## Vue d'ensemble

| Domaine | Sources parallèles aujourd'hui | Gravité | Lot |
| --- | --- | --- | --- |
| Assets | Corps `pn_` inutilisés (retirés), cinq paquets générés | faible | 1 (fait) |
| Économie | Prix recopiés dans les étals (corrigé), boutiques à prix fixes | moyenne | 1 puis 3 |
| Sauvegardes | Format commun fait ; restent `foyersEco`, `guerreCache`, inventaire des clés | moyenne | 2 (fait en grande partie) |
| Populations et effectifs | Combattants : une source, transferts ; habitants à rapprocher | moyenne | 2 (fait pour les combattants) |
| PNJ | Référentiel commun, noms et métiers d'une seule source | faible | 3C fait |
| Localités et sites | Registre commun, composition commune, terrain branché, relief, installations | faible | 3A et 3B faits |
| Souterrains | Trois générateurs de plans, deux systèmes de morts | moyenne | 4 |
| Intérieurs | Quatre générateurs | moyenne | 4 |
| Bâtiments | Six fabriques de pièces, deux palettes | moyenne | 4 |
| Routes | Graphe de surface, chemins ruraux, réseau souterrain séparés | moyenne | 5 |
| Bestiaire | Catalogue unique, mais listes de bandes ailleurs | faible | 5 |
| Combat | Escarmouche dans `game.js`, formations dans `batailles.js` | forte | 6 |
| Dialogues | Moteur commun unique (B01) ; textes d'étal encore hors moteur | faible | au fil de l'eau |

## 1. Assets

**Constat.** `assets/models` : 154 Mo. Les 264 corps `pn_` des packs PNJ n'étaient plus
référencés depuis les personnages articulés (`src/personnages.js`). Les familles `pa_`, `pt_`
(accessoires, pièces de tenue), `an_`, `pv_`, `sd_`, `q_`, `t_`, `v_`, `vh_`, `r_`, `rn_`, `h_`
sont toutes utilisées. `vh_` pèse 20 Mo à elle seule. Cinq paquets `pack*.json` sont générés
(hors dépôt). Quatre fabriques de modèles « recette » existent (ateliers, souterrains,
architecture naine, sites ruraux) ; les trois premières partagent déjà `geometrieAtelier` et
`PALETTE`.

**Cible.** Un catalogue (`assets/catalogue.json` ou module) : famille, fichier, licence, version,
modules qui l'utilisent ; un contrôle qui échoue si un fichier n'est référencé nulle part.

**Travaux.**
- Fait : retrait des 264 `pn_`.
- Fait : `npm run verifier:assets` (fichiers sans référence, par famille). Il signale encore
  11 petits fichiers à confirmer avant retrait : `bed_decorated`, `box_large`, `crypt`, `fence`,
  `fence_broken`, `keg`, `shelf_small`, `shelves`, `stairs`, `stool`, `torch_lit`. Tant qu'ils ne
  sont pas tranchés, le contrôle tourne en mode rapport ; il deviendra bloquant ensuite.
- Le code « pantin » de `src/models.js` sert encore aux soldats `sd_` : le garder.

## 2. Économie

**Constat.** Source de vérité : `src/economie.js` (`GOODS`, stocks, prix, convois) pilotée par
`src/economie-province.js`. Lecteurs : `consequences.js`, `foyers-economie.js` (lit sans
écrire), `demographie-province.js` (écrit population et capacités une fois par mois),
`marches.js`, `convois.js`. Les étals recopiaient les prix de base (corrigé : importés de
`GOODS`). Les boutiques (`content/base.js`, `province.js`) vendent des objets à prix fixes,
hors stocks ; seules les rations passent par le stock réel.

**Cible.** Un seul registre production / stocks / consommation ; tout prix affiché en dérive.

**Travaux.**
- Fait : `BASE` des étals dérivé de `GOODS`.
- Faire passer outils et pansements des boutiques par le stock `outils` (lot 3).
- Vérifier en jeu la boucle mensuelle démographie → économie (jamais observée en partie).

## 3. Sauvegardes (lot 2 — fait)

**Format commun** (`src/sauvegarde.js`, `npm run test:sauvegarde`). Une partie est faite de deux
documents : la *partie* (compagnie, lieux connus, registres des habitants, bivouac…) et la
*province* (populations, économie, guerre souterraine, sites ruraux). Tous deux portent la
même marque `{ id, seq }` : `id` est fixé à la création de la partie, `seq` augmente à chaque
sauvegarde. `SAVE_VERSION = 5` ; la migration 4 donne un identifiant aux anciennes parties,
dont la province sans marque reste acceptée.

| Stockage | Contenu | Atomicité |
| --- | --- | --- |
| IndexedDB | partie, un registre par lieu, province, manifeste | une seule transaction |
| Navigateur (`localStorage`) | partie, copie de secours, province | écritures successives ; une copie tronquée ne remplace jamais la copie de secours |
| Disque (`node serveur.js`) | `complete.json` : partie et province dans un seul fichier, avec sommes de contrôle | fichier temporaire puis renommage, copie précédente gardée |

Ces stockages gardent le même état de référence. Au démarrage (`preparerSauvegardes`), la
plus récente copie **valide** de la partie est retenue, tous stockages confondus ; une copie
tronquée, altérée ou d'une autre partie est écartée. La province est choisie de même
(`choisirProvince`) : même identifiant, la plus récente, lisible et aux comptes justes ; si
aucune ne convient, elle est reconstruite et le joueur en est averti.

**Export et import.** « Exporter la partie » écrit l'enveloppe complète (≈ 3 Mo) ; « Importer
une partie » (écran-titre et menu) la relit, vérifie les sommes de contrôle et refuse un
fichier abîmé sans rien écrire. Un ancien export (partie seule) s'importe ; sa province est
reconstruite.

**Reste à faire.** Supprimer `foyersEco` (ancien format, encore lu à la première visite d'un
lieu) et `guerreCache` (état provisoire) ; inventaire des clés de `G.flags` avec leur
propriétaire ; le chemin « disque » n'a pas été essayé avec `node serveur.js` dans cet
environnement (le serveur se met à jour depuis GitHub au lancement).

## 4. Populations et effectifs (lot 2 — fait pour les combattants)

**Une source par population** (`src/effectifs.js`, `npm run test:effectifs`) :

| Population | Source de référence | Où |
| --- | --- | --- |
| Habitants | Démographie provinciale | `province.economie.settlements[].pop` |
| Familles et PNJ nommés | Registre individuel local | `G.flags.dyn.lieux`, `route`, `attente` |
| Faune sauvage | Gestionnaire écologique | spots `faune` de la province |
| Hordes et campements | Gestionnaire des factions | spots `horde` et `camp` |
| Garnisons, patrouilles, armées | Gestionnaire militaire | `sectors[].garrison`, `patrols[]`, spots `armee` |
| Occupants souterrains | Factions souterraines | `guerreSouterraine.nodes[].slots` |

`bilanEffectifs` dresse le tableau ; `verifierEffectifs` contrôle qu'aucun combattant ni aucune
personne nommée n'est compté deux fois, et que le grand livre de chaque faction égale ce qui
existe. En jeu : `api.effectifs()`.

**Corrigé.** Une patrouille était tirée d'une garnison sans en être retirée : ses hommes
figuraient aux deux endroits. C'est maintenant un transfert — ils quittent la garnison au
départ, la réintègrent au retour, et leurs morts vont au grand livre. Les armées étaient déjà
des transferts. Une patrouille d'une ancienne sauvegarde reste comptée à sa garnison jusqu'à
son retour (aucune création ni perte).

**Comparaison avant / après** (même graine, 200 jours) : départ identique ; au jour 200,
Empire 3 691 → 3 711, orques 1 490 → 1 455, gobelins 937 → 838, faune 30 823 → 30 612 ;
habitants 99 407 des deux côtés ; poids neuronaux inchangés. Les écarts viennent de garnisons
un peu moins fournies pendant qu'une patrouille est dehors.

**Reste à faire.** Les réfugiés affichés sur les places (six au plus) sont un décor tiré des
dégâts, hors de tout compte. Le bétail des sites d'élevage n'est compté nulle part. Les
garnisons souterraines ont leur propre gestionnaire, sans échange avec les hordes de surface
(les incursions ne déplacent personne). Les habitants des quatre comptes (`s.pop`, `gamePop`,
`t.pop`, registres) ne sont pas encore rapprochés par un test.

## 5. PNJ (lot 3C — fait)

**Référentiel commun** (`src/pnj.js`, `npm run test:pnj`). Tout PNJ se lit par la même fiche à
huit composantes, tirée de ce que les systèmes existants savent déjà — rien n'est simulé hors
écran, aucun paramètre nouveau.

| Composante | Contenu | Source |
| --- | --- | --- |
| Identité | identifiant, nom, peuple, sexe, âge, catégorie, permanent ou non | foyers, registres, données du PNJ |
| Société | rang, aisance, famille, métier, titre | foyers, `METIERS` |
| Apparence | système, morphologie, tenue, équipement | `apparence.js`, `personnages.js` |
| Comportement | tempérament, hardiesse, emploi du temps, rôles du moment | `dialogue-horizon.js`, `people.js` |
| Connaissances | horizon, sujets, clé de mémoire, affinité | `dialogue-horizon.js`, `METIERS`, mémoire de dialogue |
| Localisation | lieu, domicile, travail, déplacement | foyers, sites, cités |
| État | santé, fatigue, blessures, activité | état du foyer, emploi du temps |
| Relations | famille, faction, réputation, relation personnelle (six dimensions, souvenirs, faveurs) | registres, `politique.js`, registre des relations (`memoire.js`, B03) |

Un **profil** est permanent (identité, société, apparence, relations) ; un **rôle** est
temporaire (en voyage, réfugié, de garde, en deuil, nouvel arrivant, compagnon) ; une
**activité** est ce qu'il fait à l'instant. Dix catégories : habitant, titulaire, tenancier,
garde, voyageur, ouvrier rural, réfugié, cité souterraine, particulier, recrue.
`normaliser` complète un PNJ sans jamais changer ce qu'il a déjà. En jeu : `api.pnj(n)`,
`api.bilanPNJ()`.

**Métiers.** `METIERS` (73 fonctions) est le référentiel unique : bouvier, porcher et maraîcher
y entrent ; « Paysan » renvoie au fermier. Les ouvriers ruraux et les nains des cités portent
une fonction du référentiel et la tenue de leur métier, comme tous les autres. Les sentinelles
des portes et les réfugiés des places, simples figurants jusque-là, ont leur fiche.

**Noms** (`src/noms.js`). Source unique. Les tirages historiques — les listes exactes où chaque
générateur a toujours tiré — y sont gardés tels quels : 5 678 PNJ des localités, 423 titulaires,
1 671 ouvriers ruraux et 80 nains des cités ont la même empreinte de noms qu'avant. Un fonds
commun par peuple (`nomPour`) sert aux personnages d'un genre nouveau ; une région peut y
ajouter ses noms (`REGIONS`).

**Fermes des autres peuples** (`habitat-rural.js`). `PREFERENCES_RURALES` donne à chaque peuple
ses activités de prédilection — humains : agriculture, élevage, forêt ; halfelins : maraîchage,
vergers, élevage ; nains : carrières, mines, élevage montagnard ; elfes : forêt, vergers — sous
forme de poids, jamais d'interdits. `peuplePourSite` choisit selon ces poids et la part de
chaque peuple. Aucun site existant n'est modifié ; les elfes ont leur technique de construction.

**Corrigé au passage.** Les titulaires des postes publics étaient ajoutés de nouveau à chaque
entrée dans un lieu (11, puis 22, puis 33 à Wurtbad).

**Reste ouvert.** Les tenanciers des intérieurs et les voyageurs ne figurent au bilan d'un lieu
que lorsqu'ils sont présents dans la zone courante. Fatigue et blessures ne sont suivies que
pour les habitants des foyers. Les anciens modèles des tenanciers (`artAncien`) sont encore
gardés en secours.

## 6. Localités et sites isolés (lots 3A et 3B — faits)

**Registre territorial commun** (`src/territoire.js`, `npm run test:territoire`). Il référence
les 2 867 lieux existants **sans les recréer** : 813 localités et lieux-dits, 1 671 sites ruraux,
300 lieux remarquables, 73 galeries, 10 cités. Les identifiants sont ceux des registres
d'origine, inchangés ; la fiche renvoie au lieu d'origine (`ref`) sans le copier.

| Champ | Contenu | Source |
| --- | --- | --- |
| `id`, `source` | identifiant permanent, registre d'origine | registres existants |
| `type`, `sousType`, `famille` | catalogue `TYPES_LIEUX`, huit familles | registre |
| `gx`, `gz`, `alt`, `r` | position, altitude (quand elle est connue), emprise | registres ; plan de la localité |
| `rattachement` | localité dont dépend le lieu | `parent`, `proche`, `anchor` |
| `acces` | route ou chemin, nombre de voies, cours d'eau, passages souterrains | graphe des routes, rivières, réseau |
| `activite` | nœud économique, bien produit, métier | économie, recettes rurales |
| `profil` | peuple (humain, nain, skaven) | architecture naine, profils du réseau |
| `decouverte` | mode et clé de l'état de la partie | clés existantes de `G.flags` |

L'**état** (actif, menacé, endommagé, abandonné, détruit) n'est pas stocké : `etatLieu` le lit
dans la simulation (dégâts de l'économie et des sites ruraux, alerte du secteur, guerre
souterraine). `lieuConnuDuJoueur` lit les clés existantes ; `lieuConnuDe` dit ce qu'un habitant
peut savoir (dans son horizon, jamais les souterrains). Une seule recherche spatiale
(`lieuxProches`) et un seul test d'emprise (`lieuxSurPoint`) pour tous les registres.
En jeu : `api.territoire()`, `api.lieuDuTerritoire(id)`.

**Catalogue des générateurs** (`TYPES_LIEUX[type].generateur`). Trois types sont construits
par deux générateurs : ferme, hameau et moulin (`province.js` pour les lieux-dits habités,
nœuds de l'économie avec leur zone ; `sites-ruraux` pour les dépendances d'une localité,
posées dans le terrain). Le contrôle géographique montre qu'ils ne se marchent pas dessus :
aucune superposition, sept paires du même type à moins de 400 m.

**Moulins** (`src/moulins.js`). Une règle unique pour tous les générateurs : à eau si un cours
d'eau d'au moins 2 m de large est à portée de bief (160 m de la berge), à vent sinon. Aucun
moulin n'est déplacé et aucune capacité de mouture n'est changée. Résultat : 8 à eau, 85 à
vent (les quatre moulins ruraux et quatre lieux-dits). Le moulin à eau a sa bâtisse, sa roue
du côté de l'eau et son bief ; le meunier parle de son cours d'eau.

**Contrôle géographique** (`npm run verifier:territoire`) : identifiants en double,
rattachements, superpositions, doublons entre générateurs, centres dans l'eau, accès,
distances, correspondances surface / souterrains, métiers de sites absents du référentiel.
Aujourd'hui : aucun défaut dur ; quatre métiers ruraux hors référentiel (Paysan, Bouvier,
Maraîcher, Porcher : 594 sites) ; trois vigies naines sans passage souterrain.

**Composition commune** (`src/habitat-rural.js`, `npm run test:habitat-rural`). Fermes, hameaux
et moulins des deux générateurs sont décrits au même endroit : bâtiments, dimensions,
matériaux, aménagements. `province.js` (lieux-dits) et `sites-ruraux-recettes.js`
(dépendances) n'ont plus de composition propre pour ces trois types ; chacun garde son
dessin (maisons à colombage d'un côté, volumes simples de l'autre).

| Ce qui ne change pas pour un lieu | Ce qui varie d'un lieu à l'autre |
| --- | --- |
| identifiant, position, ordre et place des bâtiments, portes, intérieurs, tenancier | murs et toit selon le milieu (plaine, forêt, montagne, marais) et le peuple |
| capacité économique (aucune production n'est décrite ici) | proportions (±8 %, dépendances seulement) ; deux à quatre aménagements propres au milieu |

Vérifié : les 268 fermes et moulins lieux-dits ont la même empreinte qu'avant (bâtiments,
tenanciers, caves) ; ils gagnent 814 aménagements sans collision. Un hameau du plan de
village (lieu-dit) garde ce plan.

**Terrain branché sur le registre** (`empriseAutour`, `npm run test:emprise-terrain`). Le test
d'emprise du terrain posait cinq questions (ouvrages nains, sites ruraux, lieux remarquables,
localités, campements) ; il n'en pose plus qu'une. Comparé point par point à l'ancien :
786 parcelles, 452 736 points, aucun écart. `rurauxEmprise` est supprimée. Le terrain garde
ses listes propres pour ce qui n'est pas une emprise : relief autour des localités
(`placesNear`), modèles de la parcelle (`lieuxParcelle`, `rurauxParcelle`).

**Relief et accès** (`reliefDe`). Altitude, pente sur l'emprise, pente de l'accès et condition
(carrossable ≤ 6°, muletier ≤ 14°, à pied ≤ 25°, escarpé) pour les 2 784 sites de surface :
1 740 carrossables, 872 muletiers, 162 à pied, 10 escarpés ; altitudes de −21 à 3 505 m ;
aucun bâti sur pente impraticable.

**Campements et bivouacs** (`installations`). Ce ne sont pas des lieux du registre mais des
installations lues dans la simulation : campements permanents (site fixe, actif, abandonné ou
détruit) ; hordes, armées et patrouilles temporaires (bivouac à l'arrêt, colonne en marche).
Leurs effectifs sont ceux de la simulation, sans copie. En jeu : `api.installations()`.

**Campements sans emplacement — corrigé.** 869 combattants (30 % des campements) appartenaient
à des campements que la simulation n'avait pas su placer. Désormais (`assurerEmplacements`,
à l'ouverture de la province et chaque jour) : l'emplacement est choisi parmi 240 essais
selon le milieu de la faction, l'eau à portée, la distance aux routes (les brigands les
guettent, les autres s'en écartent), à l'écart des lieux habités et de tout lieu du registre ;
à défaut, plus près des fermes isolées ; à défaut, dans un secteur voisin (le campement s'y
déplace) ; à défaut, ses occupants rejoignent un autre campement de leur camp, et le reste part
en horde. Ce sont toujours des transferts : au jour 0, 47 campements peuplés, 3 348 combattants,
tous placés, mêmes effectifs par faction qu'avant. `verifierEffectifs` signale tout campement
peuplé sans emplacement. Sur 200 jours, même graine : morts-vivants 964 → 551, Empire
3 711 → 3 882 — des campements qui existent physiquement se font trouver et combattre.
Le dernier bivouac de la compagnie est enregistré (`G.flags.bivouac.lieu`) et figure parmi
les installations.

**Reste ouvert.** L'implantation des moulins (8 à eau, 85 à vent) sera reprise après la
consolidation : rivières, petits cours d'eau, biefs et retenues, bassins agricoles, industries
hydrauliques. Le bivouac de la compagnie n'a pas de position enregistrée. Les deux dessins
(colombage, volumes simples) restent distincts : les unifier relève du lot 4 (bâtiments).

## 7. Souterrains

**Constat.** Donjons générés (`donjons.js`, sept familles), galeries (`reseaux-souterrains.js`),
cités (`cites-souterraines.js`), guerre (`guerre-souterraine.js`), donjons écrits à la main
(`content/base.js`), caves (`interiors.js`), mines rurales (`sites-ruraux-interieurs.js`).
Morts : `G.flags.dead` par zone pour les donjons, emplacements de garnison pour la guerre.

**Cible.** Un réseau commun de lieux et de passages ; un générateur de plan à profils ; un
seul registre d'occupants.

**Travaux.** Déclarer donjons, galeries et cités comme nœuds d'un même graphe ; unifier le
suivi des morts.

## 8. Intérieurs

**Constat.** `interiors.js` (bâtiments des bourgs), `sites-ruraux-interieurs.js`
(`planLogisRural`), `zoneDeCite`, `zoneDuReseau`, `donjons.js`. Tous produisent une grille de
caractères et un dictionnaire de liens ; le format est proche mais pas partagé.

**Cible.** Un générateur commun (grille, liens, mobilier) avec profils.

**Travaux.** Extraire le format de zone intérieure et ses validateurs ; les générateurs
deviennent des profils.

## 9. Bâtiments et architecture

**Constat.** `buildings.js` et `architecture.js` (bourgs), `sites-ruraux-recettes.js` et
`-modeles.js`, `lieux-remarquables-kit.js` et `-modeles.js`, `architecture-naine*.js`,
`atelier-metiers-*.js`, `souterrains-*.js`, plus 26 boîtes construites directement dans
`world.js` et 15 dans `terrain.js`. Deux palettes : `PALETTE` (recettes) et les matériaux de
`world.js`.

**Cible.** Un catalogue modulaire par peuple (humain du Stirland, nain, skaven…), une seule
fabrique de pièces et une palette.

**Travaux.** Généraliser `geometrieAtelier` + `PALETTE` aux sites ruraux et lieux
remarquables ; sortir de `world.js` les objets construits à la main (étals, puits, portes).

**Lot 4A — fait.** `construction-regles.js` (palette `MATERIAUX`, états d'un bâtiment) et
`construction.js` (fabrique `geometriePiece` / `poserPiece`, fusion par matériau) sont la base
commune. Les ateliers, les souterrains, les ouvrages nains et les sites ruraux y prennent leurs
pièces et leurs couleurs (865 pièces d'atelier, naines et souterraines : empreinte identique avant
et après). Les maisons des 1 671 sites ruraux ne sont plus des boîtes : chacune est une pièce
`batiment` construite par `buildBuilding`, le moteur des villes et villages, à la mode du pays
(`archOf`), avec les murs et le toit du milieu (`habitat-rural.js`). Identifiants, places, portes
et intérieurs inchangés. L'ancienne recette de maison rurale (six boîtes) est supprimée. Les
pièces sont posées à leur angle (les murets d'enclos étaient tous parallèles).
États : `etatBati` / `aspectEtat` servent aux sites ruraux (endommagé, incendié) et la carcasse
incendiée des bourgs prend le même matériau. « Délabré » et « abandonné » existent dans le
vocabulaire mais aucune donnée de simulation ne les produit encore.

**Architecture V3 — dernier lot, fait.**
- *Rendu unifié* : granges des champs construites par le moteur commun (`construction-maisons.js`,
  `maisonFusionnee`), à la mode du pays ; lieux remarquables sur la palette commune ; un lot par
  matériau pour tout un site. Restent hors du moteur, comme ouvrages : abris à bêtes ouverts,
  tours de moulin, kit des lieux remarquables (pierres biseautées, couleurs par sommets).
- *Peuples* : `sites-ruraux-peuples.js` tire le peuple de chaque site de son type et de son
  implantation (`partsPeuples`, base `PART_PEUPLES.campagne`) : 95 sites halfelins (plaine, plus
  vers le Moot), 44 nains (montagne : mines, carrières, bergeries), 1 532 humains. Maison halfeline
  basse, longue, sous le chaume, porte ronde peinte ; maison naine trapue, pierre et ardoise,
  encadrement massif. L'habitant du site est du même peuple. Mêmes places, mêmes portes.
- *Fonction, aisance* : étable, grange, auberge de relais, atelier ; une localité prospère tire les
  sites modestes vers le haut.
- *États* : `etatDepuisDonnees` (dégâts du site, dégâts et jours de pénurie de la localité) donne
  délabré et abandonné aux sites ruraux ; `sortDuBatiment` les répartit sur les maisons d'un bourg
  (`partsDeclin`), hors maisons de service. Aucun entretien simulé, aucune donnée nouvelle
  enregistrée. L'aspect d'un lieu est fixé quand sa parcelle se charge.
- *Silhouettes* : les détails ne s'estompent plus en trame entre 42 et 72 m ; ils restent affichés
  jusqu'à 170 m puis disparaissent d'un coup, lot par lot, avec zone morte (`rendu-architecture.js`).
- *Raccords* : sous-face de toit, seuils et soubassements descendus jusqu'au sol (bourgs, sites,
  granges), murs de soutènement et murets ancrés dans la pente.
- *Architecture naine* : inchangée (catalogue propre, terrasses et rampes de `architecture-naine.js`),
  sur la fabrique et la palette communes.
- *Retiré* : recette de maison rurale, grange en boîte, matériau de fondu des détails.

**Non fait.** Objets construits à la main dans `world.js` (étals, puits, portes de ville) ; incendie
des bourgs toujours appliqué par `world.js` (matériau commun, logique propre).

## 10. Routes et chemins

**Constat.** Graphe de surface dans `province.js` (`routes`, `journey`, diligences, bateaux),
arêtes de l'économie (`economie.js`), chemins ruraux (`cheminsRuraux`), réseau souterrain
(`RESEAUX`, `GRAPHE_SOUTERRAIN`), tracé au sol dans `terrain.js`, recherche de chemin
tactique à part (`terrain-tactique.js`, légitime).

**Cible.** Un graphe de circulation de référence (surface, chemins, souterrain) ; l'économie,
les convois, les voyages et la guerre le lisent.

**Travaux.** Vérifier que les arêtes de l'économie sont celles de `province.js` (à lire), y
rattacher les chemins ruraux, puis les seuils souterrains.

### Déplacement fondé sur le Mouvement — décision de conception (à réaliser à l'étape « déplacements et routes »)

La plaine est la vitesse de référence (M × 1) ; les routes donnent des bonus ; seuls les
terrains difficiles imposent des malus. Vitesse en m/s = M × coefficient (humain : M 4).

| Terrain | Coefficient | Humain M4 |
| --- | --- | --- |
| Grande chaussée impériale | × 1,75 | 7 m/s |
| Route pavée | × 1,60 | 6,4 m/s |
| Route entretenue | × 1,50 | 6 m/s |
| Chemin de terre | × 1,30 | 5,2 m/s |
| Sentier | × 1,15 | 4,6 m/s |
| Plaine, prairie, pâturage | × 1,00 | 4 m/s |
| Champs cultivés | × 0,95 | 3,8 m/s |
| Forêt claire | × 0,90 | 3,6 m/s |
| Collines | × 0,85 | 3,4 m/s |
| Forêt dense | × 0,75 | 3 m/s |
| Pierrier | × 0,65 | 2,6 m/s |
| Montagne escarpée, marécage, neige profonde | × 0,50 | 2 m/s |

Modificateurs : route dégradée (bonus réduit), route boueuse (bonus fortement réduit), montée
(ralentissement proportionnel à la pente), descente douce (+10 % au plus), pont (coefficient de
la route prolongée), gué (ralentissement temporaire), rue urbaine × 1,00.
Les coefficients ne se cumulent pas : une route en forêt prend le coefficient de la route.
En combat, pas de bonus routier : l'équilibre tactique reste fondé sur le Mouvement.
Valable pour le joueur comme pour les caravanes et les armées. Non réalisé à ce jour.


**Déplacements et fatigue V1 — fait.** `deplacement.js` (règles pures) : la plaine est la référence
(Mouvement × 1 m/s), les routes donnent des bonus (chaussée ×1,75 … sentier ×1,15), seuls les terrains
difficiles ralentissent ; pas de cumul (une route en forêt vaut son coefficient de route) ; voie boueuse
ou abandonnée (états déjà portés par le réseau), montée, descente douce, gué, rue ×1, pas de bonus
routier en combat ; cinq allures. `fatigue.js` : deux réserves par personnage (souffle, endurance), cinq
états, facteur personnel (Endurance, peuple, armure, blessures, intempéries, faim, métier de voyage),
repos (halte, bivouac selon le site, grange, auberge, diligence, bateau). Le malus de fatigue du bivouac
(`malusFatigue`) est remis à zéro : une seule source, l'état de chacun. Le groupe marche au Mouvement
moyen de ses membres valides et au malus moyen de leur fatigue. Touche V : allure ; Maj : sprint.
**Voyage et logistique V2 — lots 1 à 3, faits.**
- *Haltes et pauses repas* (`fatigue.js` : `peutManger`, `noterRepas`, `REPOS.halte`, `REPOS.repas`) : la halte rend le
  souffle ; la pause repas rend 8 points d'endurance, deux fois par jour au plus, à trois heures d'écart, jamais au-delà
  de « en forme ». Elles ne remplacent pas le sommeil.
- *Charge* (`charge.js`) : armes, armure, barda, sacs communs (objets, vivres, or) répartis vers ceux qui ont de la
  marge. Portage = 16 + 0,45 × Force (nain +5, halfelin −3). Au-delà de 70 % du portage la route coûte plus
  (+0,5 par unité de dépassement) ; au-delà de 100 % la marche ralentit (×0,85). Le terme d'armure du facteur de
  fatigue est supprimé : l'armure pèse désormais son poids, une seule fois.
- *Qui force son allure* : un personnage plus lent que la moyenne du groupe paie +0,5 par part de Mouvement manquante
  (un nain parmi des humains : environ +12 %).
- *Cartes de voyage* (`bivouac.js`) : dix cartes (métier, rang, base, rencontre, équipement). Une carte par nuit, donc un
  seul bonus par jour ; plafonds : vitesse +10 %, terrain +30 %, endurance −25 %, portage +25 %, nuit +15 points ;
  vitesse générale et bonus de terrain ne s'additionnent pas (le plus fort des deux). Les cartes « de rencontre »
  s'apprennent auprès des vieux routiers des auberges (mécanisme existant, `routierDe`). Objet nouveau : sangles et bâts.
**Lot 4 — montures et animaux de transport, règles et intégration : fait.** `montures.js` (pur) : huit animaux (cheval de
selle, de voyage, destrier, de trait, poney, mule, âne, bœuf) avec Mouvement, Endurance, santé, charge de bât, traction,
adaptation aux terrains, prix ; quatre familles (monture individuelle, bât, traction, militaire) ; sept harnachements ;
trois véhicules préparés (données seules). Une seule liste de bêtes (`G.flags.ecurie`).
- *Sans mécanisme parallèle* : la vitesse passe par `vitesseGroupe` (le Mouvement de la compagnie devient celui de ses
  bêtes quand chacun a la sienne), la fatigue des bêtes par `marcher` et `facteurPersonnel`, les sacs par `repartir`
  (les bêtes prennent d'abord leur charge), le repos par `reposer`, les cartes par `bonusVoyage` (deux cartes
  d'équipement : « Bêtes bouchonnées », « Bâts équilibrés »).
- *Choix d'équilibrage* : qui monte quoi est automatique ; une bête bâtée porte et ne se monte pas ; on ne monte que si
  chacun a sa bête, sinon la compagnie va au pas des marcheurs et les bêtes portent ; montée, elle va au pas de la bête
  la plus lente sur ce terrain, jamais plus lentement qu'à pied, plafonnée à 15 m/s ; en selle la route coûte 35 % au
  cavalier ; une bête mange une demi-ration par nuit hors pâture ; pension 2 co par bête et par jour ; ferrage 6 co,
  un mois, −12 % de coût de route ; revente à 60 %.
- *Garde* : les bêtes attendent dehors quand on entre dans une maison ou sous terre (leurs sacs y restent), et se
  retrouvent en ressortant ; pension à l'écurie.
- *Services* : le maître de relais vend, harnache et prend en pension ; le forgeron ferre. L'offre suit la taille du lieu.
**Non fait dans ce lot** : pack 3D (animaux, harnais, cavaliers, véhicules) et bêtes visibles en jeu ; attelages et
véhicules en jeu ; prix reliés aux marchés de l'économie (prix de base selon la taille du lieu) ; blessures des bêtes en
combat ; marchands de chevaux distincts des relais.
**Reste (lots 5 à 7)** : assets et déplacement monté visible, fatigue en combat tactique, extension aux patrouilles,
hordes, armées, caravanes. **Non fait** : âge et morphologie, chambre confortable comme service.

## 11. Bestiaire

**Constat.** Un catalogue : `MONSTERS` dans `data.js` (62 créatures : 54 modèles, 7 bêtes
dessinées, 1 humanoïde). Variantes et bandes ailleurs : `BAND` dans `game.js`, `fauna.js`,
`FACTIONS_SOUS_SOL`, `TROUPES` de `batailles.js`, bétail dans `terrain.js`.

**Cible.** Catalogue commun de créatures et de variantes, bandes et troupeaux déclarés à côté.

**Travaux.** Regrouper les listes de bandes dans un module `bestiaire` qui importe `MONSTERS`.

## 12. Combat

**Constat.** Règles pures dans `combat-regles.js` (dégâts, gravité des blessures), IA dans
`combat-ia.js`, commandement dans `combat-commandement.js` ; mais la résolution des coups
(`strikeMelee`, `strikeRanged`, `hurtMonster`, `blesser`) est dans `game.js`, et
`batailles.js` a sa propre résolution pour les formations.

**Cible.** Un moteur commun : mêmes tests de toucher, dégâts et moral pour l'escarmouche et
les formations.

**Travaux.** Sortir la résolution d'un coup de `game.js` vers `combat-regles.js`, puis la
faire appeler par `batailles.js`. Le plus risqué : à faire en dernier, avec
`tools/equilibre-combat.mjs` avant et après.

## 13. Dialogues

**Constat.** Moteur commun (`dialogues.js` et dix modules `dialogue-*`), packs d'extension.
Hors moteur : 23 dialogues scénarisés à services (`content/base.js`), textes des étals
(`marches.js`), nouvelles de la tournée d'auberge (`rumeurAuberge` dans `game.js`, qui
redouble `dialogue-nouvelles.js`), offres des soigneurs (`soinsDe`).

Fait : la parole libre (`dialogue-ia.js`, `parole-modele.js`) reformule les réponses de ce moteur, sans seconde source
de faits.

Fait : compréhension des questions tapées par un réseau figé (`comprendre.js`), devant `topicOf` qui reste le repli ; il oriente vers les sujets existants, sans source de faits propre.
Fait : contrat de faits complété (`lieu`, `temoin`, `certitude` déduite) dans `normalizeFact` et `dialogues.js`, sans second registre ; les relances d'enquête relisent le fait déjà su et `contactsOf`.
Fait : missions générées dans un seul gestionnaire (`missions.js`, modèles dans `missions-modeles.js`) ; les quêtes écrites (`DB.quests`, `G.quests`) et le petit service de ration restent. Politique (`politique.js`) : réputation publique de la compagnie, loyauté, relations lues dans l'économie et la stratégie ; l'affinité et la confiance restent dans la mémoire de dialogue, sans doublon.
Fait : initiative des PNJ (`pnj-initiative.js`) calculée à la demande sur la mémoire de dialogue, les faits connus et le gestionnaire des missions, sans état propre hors `initiatives` ; les nouvelles gardent un seul réseau (`dialogue-nouvelles.js`), désormais avec porteurs (convois, patrouilles, messagers, voyageurs), qui porte aussi les actes de la compagnie.
Fait : interactions sociales (`social.js`, `dialogue-influence.js`) sans registre parallèle : la chance se lit dans les carrières, la mémoire, le caractère (`pnj-initiative.js`) et la réputation (`politique.js`) ; les effets passent par le gestionnaire des missions (`appliquer`), la patrouille par la simulation des populations ; seul `flags.social` (mensonges, promesses, dettes) est nouveau. Compétences : une seule source, le catalogue des carrières ; `docs/matrice-competences.md` (généré par `tools/matrice-competences.mjs`, vérifié par son test) dit quels talents, savoir-faire et caractéristiques sont reliés à quel module, avant d'en relier d'autres. Fait : compétences d'aventure (`competences-terrain.js`) sans simulateur ni compétence nouvelle : elles lisent la patine, les souterrains et les groupes de la simulation ; le carnet `decouvertes.js` est la seule source de ce que la compagnie a repéré (journal, carte, faits signalés) ; la matrice est régénérée par `npm run test:tout`. Parole V2 : les compétences sociales sont des noms posés sur l'existant (`competences-sociales.js`), les degrés affinent les quatre issues du lot 4 sans les remplacer ; le contrôle du sens (`sensGarde`) est la seule garde des répliques du modèle, et le banc indépendant (`tools/parole/audit/banc.mjs`, lieux réservés) la seule mesure de référence.

**Cible.** Une source de connaissances alimentée par les autres systèmes ; les services
restent des actions, mais ce qu'ils disent vient de la même source.

Fait (B04) : une seule source des formules du moteur (`dialogue-voix.js` : accueil, cadres d'ouï-dire, refus, ignorance, adresse) ; les formules situées ne sont dites que si le contexte du moteur les justifie (`CONDITIONS`) ; les accueils par peuple en dur et le cadre d'ouï-dire unique sont remplacés ; voir `docs/b04-voix-pnj.md`.
Fait (B07) : un seul assemblage de l'écran de dialogue (`ecranDialogue`, `dialogue-choix.js`), lu par l'interface et par les tests ; voir `docs/b07-choix-contextuels.md`.
Fait (B06) : une seule mémoire des savoirs (celle du PNJ, `m.knowledge`) ; les objets d'enquête (`enquetes.js`) lisent les camps, rapports et alertes réels sans second gestionnaire ; un seul décalage de jours entre simulation et dialogue (`jourDialogue`, repris par le réseau des nouvelles) ; voir `docs/b06-savoir-revelation.md`.
Fait (B05) : une seule table des événements militaires racontés (`dialogue-nouvelles.js`), une seule définition de la disette (`enDisette`) et du prix d'équilibre (`prixEquilibre`, `economie.js`) ; les réactions des PNJ (`dialogue-reactions.js`) lisent ces sources sans rien écrire.
Fait (B03) : une seule mémoire des relations (`memoire.js`) par identifiant permanent ; affinité tenue là (copie de lecture dans la conversation), tirage « rancunier » partagé avec `pnj-initiative.js` ; promesses, mensonges et dettes restent dans `social.js` ; voir `docs/b03-memoire-relations.md`.
Fait (B01) : `rumeurAuberge` lit les faits de la salle par le contrat commun ; un seul appel du moteur (`ui.js`) ; banc permanent `npm run banc:dialogues` ; voir `docs/b01-consolidation-dialogues.md`.

**Travaux.** Faire passer les textes d'étal (`marches.js`) par le moteur.

## Ordre proposé

1. **Lot 1 — nettoyage sûr** (fait) : assets orphelins, code mort, prix recopiés, règles.
2. **Lot 2 — sauvegardes et effectifs** : schéma d'état, contrôle des clés, tableau des comptes.
3. **Lot 3 — PNJ, noms, registre territorial, boutiques sur stocks.**
4. **Lot 4 — souterrains, intérieurs, bâtiments** : formats communs.
5. **Lot 5 — routes et bestiaire.**
6. **Lot 6 — moteur de combat commun.**

Chaque lot se termine par : toutes les suites, tour des lieux, relecture d'une ancienne
sauvegarde, et une ligne dans `docs/dialogues-evolutions.md`.

## Journal

- Lot 1 : 264 modèles `pn_` retirés ; fonction `panser` morte supprimée ; prix de base des
  étals importés de `GOODS` ; règles de consolidation ajoutées à `AGENTS.md`.
- Lot 1 (suite) : `npm run test:tout` lance toutes les suites ; `test-magie` échouait depuis la
  suppression des niveaux sans que personne ne le voie (essai resté à l'ancienne échelle) : remis
  à jour. `npm run verifier:assets` ajouté.
- Lot 2 : format commun des sauvegardes (marque partagée, transaction unique, enveloppe, import),
  restauration de la dernière copie valide, patrouilles en transfert, `src/effectifs.js`.
- Lot 2 (clôture) : sauvegarde sur disque essayée avec `node serveur.js --sans-maj` et durcie ;
  quatre vues des habitants rapprochées (`rapprocherHabitants`).
- Lot 3A : registre territorial commun, état lu dans la simulation, contrôle géographique.
- Lot 3B (début) : catalogue des types et des générateurs ; règle unique des moulins, moulin à eau.
- Lot 2 (correctif) : les écritures IndexedDB passent l'une après l'autre ; des sauvegardes rapprochées
  empilaient des copies de la province en mémoire (page plantée après 300 lieux visités d'affilée).
- Lot 3B : composition commune des fermes, hameaux et moulins ; terrain sur le registre (une
  seule question d'emprise) ; relief et accès de tous les sites de surface ; campements et
  bivouacs référencés comme installations ; anciennes compositions et `rurauxEmprise` supprimées.
- Campements : placement par faction, relief, eau et routes ; remplacement, rattachement ou départ
  en horde ; aucun combattant sans emplacement ; position du bivouac de la compagnie enregistrée.
- Lot 3C : référentiel commun des PNJ (huit composantes, dix catégories), noms d'une source unique
  sans changer une identité, métiers ruraux au référentiel, préférences rurales des peuples ;
  titulaires en double à chaque entrée corrigés.
- Rendu végétation V1 : politique commune des niveaux de détail et des lots instanciés
  (`src/rendu-vegetation.js`), hystérésis aux deux frontières, adaptation de qualité
  descendante et temporisée, secours unique et capacités extensibles ; libération des
  lots au changement de zone. Aucun changement de placement, collision, économie ou
  sauvegarde. Atelier technique `atelier-rendu.html` avec géométries de démonstration.
  Tests : `test-rendu-vegetation.mjs`, `test-rendu-stream.mjs`. À vérifier en jeu :
  transitions visuelles, textures/imposteurs réels, mémoire GPU et performance sur matériel
  réel ; le fondu entre niveaux n'est pas encore implémenté.
- Rendu végétation V2 : fondu spatial des trois niveaux complets par masque ordonné
  complémentaire dans le shader (sans transparence triée), mis à jour à chaque image ;
  marge de préchargement de 7 m entre reconstructions des lots. Repli exclusif V1
  conservé pour les espèces incomplètes ; roches inchangées. Images lointaines :
  dilatation des couleurs sous l'alpha, marge d'atlas, filtrage linéaire et mipmaps,
  alpha-to-coverage quand l'anticrénelage matériel est disponible. L'atelier compte
  séparément les instances réservées et les arbres logiques. Tests mathématiques,
  injection dans les shaders Three et terrain ; compilation GPU et aspect en jeu
  à vérifier sur un navigateur WebGL. Pas de modification des sauvegardes.
- Rendu terrain V3 : ordre de chargement des parcelles de 96 m selon la proximité,
  la sécurité à 20 m et le déplacement (ou le regard) ; préchargement du côté de
  la marche et du champ de vision, limité à la couronne de rétention existante
  (81 parcelles au maximum). Arrivée synchrone historique de 49 parcelles ; en
  marche, deux constructions par image au plus, arrêt après une construction
  coûteuse (budget souple 8 ms), sauf priorité de sécurité. Brume temporairement
  bornée par l'empreinte conservative du champ de vision sur les parcelles déjà
  chargées ; retour graduel à la météo (45 m/s). Pas de changement en vue tactique.
  Métriques dans `api.detail()` : constructions, reste, durée construction et
  mise à jour, distance de brume. Tests d'ordre, couverture, déplacement et 300
  sommets de raccord sur trois milieux ; GPU, fluidité et aspect à vérifier en jeu.
  Pas de découpage interne d'une construction coûteuse ni de modification du relief.
- Rendu lumière V4 : constat — aucune carte d'ombre GPU n'était activée.
  Soleil orienté d'est en ouest selon l'heure, teinte du crépuscule, lumière
  diffuse nocturne légèrement relevée et émission du feuillage modulée.
  Deux lots de décalcomanies de contact extérieures : canopée (160 maximum,
  rayon 52 m) et personnages visibles (48 maximum, rayon 30 m), plafonds
  abaissés en qualité faible. Interpolation du maillage du sol, exclusion de
  l'eau et des pentes/hauteurs incompatibles ; indépendantes des LOD.
  Pas d'ombres portées physiques, ni d'ombres des bâtiments, ni de changement
  sous terre. Atelier heure/ombres, statistiques via `api.detail()`.
  Tests CPU et intégration du terrain, rendu WebGL et coût GPU à vérifier.
- Rendu sol V5 : couverture décorative près du joueur, sans entités, collisions
  ni sauvegarde. Huit géométries procédurales originales (herbe, fougère, fleurs,
  mousse, feuilles, racines, cailloux, roseaux) en lots instanciés. Grille absolue
  de 2,2 m avec variations stables et densité selon le milieu, les pentes et
  l'altitude ; exclusions du registre d'emprises, des voies, cultures (hors
  pâtures/friches), troncs et eaux. Hauteur du maillage et orientation des
  éléments bas selon la pente locale. Palettes saisonnières et végétaux réduits
  en hiver. Rayon 16–42 m (26 m normal), marge de préchargement 4 m,
  rétrécissement progressif sur les 7 derniers mètres par shader. Maximum 96
  nouveaux candidats par mise à jour normale, cache local borné, 8 lots maximum.
  Atelier de rendu : sélection de quatre milieux, saison et couverture visible.
  Tests : `test-rendu-sol.mjs`, `test-rendu-stream.mjs`. Vérification GPU et
  visuelle en jeu non faite ; pas de vent animé ni texture de neige dynamique.

### Rendu architecture V6
- Premier niveau de détail commun aux bâtiments urbains, ouvrages nains et
  patine des lieux remarquables. Les volumes, toits, portes, escaliers,
  fortifications et collisions restent identiques. Seules les pièces décoratives
  fines (colombages, vitres, enseignes, ornements, certains pavages) sont masquées.
- Lots urbains de détail par matériau et cellule absolue de 48 m ; fondu
  tramé stable entre 42 et 72 m en qualité normale (seuils modulés par la
  qualité), masquage complet ensuite. Matériaux dédiés partagés et libérés
  avec les parcelles ou la zone. Aucun nouveau générateur territorial.
- Atelier de rendu : option architecture, maison, temple et forteresse ;
  diagnostic des lots et triangles de détail. Tests
  `test-rendu-architecture.mjs`, `test-rendu-architecture-ville.mjs`.
- Les bâtiments demeurent soumis au streaming et au brouillard existants :
  ce lot n'ajoute pas de panorama distant, ni ne simplifie les volumes
  principaux. Les modèles ruraux et les animations des portes ne changent
  pas. Validation visuelle WebGL encore nécessaire.

### Rendu horizon V7 — clôture du chantier
- Remplace le panorama montagneux projeté (SKY) : huit grilles absolues
  emboîtées (pas de 64 m à 8 192 m), couverture maximale d'environ 65 km
  de chaque côté, bord raccordé par interpolation. Le terrain proche,
  les distances de brume, la collision et les routes jouables restent inchangés.
- Même fonction d'altitude qu'en jeu ; le calcul lointain utilise une emprise
  estimée des villages à partir du nombre officiel de bâtiments, plutôt que
  de construire leur plan pour aplanir la vallée. Ce n'est pas le sol de jeu.
- Silhouettes des localités proches de l'horizon (jusqu'à six, dans un rayon
  d'environ 3 km), murs et volumes des monuments, forteresses naines de
  surface, couverture forestière simplifiée, rubans sur les vrais tracés
  routiers et fluviaux jusqu'à 2,3 km. Les arbres secondaires et les maisons
  ordinaires sont des approximations graphiques, pas des objets interactifs.
- Brume et lumière du jour appliquées à la couleur lointaine ; transition
  près du sol détaillé, aucun horizon en souterrain ou en vue tactique.
  Les astres conservent leur taille angulaire derrière le relief.
- Calcul étalé (96 sommets au maximum par appel, cible de 4 ms non
  garantie par le navigateur), cache borné à 12 000 échantillons, conservation
  de l'ancien paysage jusqu'au remplacement complet, libération à la sortie.
- Diagnostic via `detail()` : grilles, échantillons, triangles, travaux en
  attente, durée CPU, silhouettes. Aucun nouvel état de sauvegarde.
- Tests `test-rendu-horizon.mjs`, `test-rendu-horizon-province.mjs`.
  Compte rendu de clôture : `docs/audit-rendu-final.md`. La vérification
  visuelle WebGL reste requise sur une machine disposant d'un navigateur.
- Rendu V1 à V7 (branche économie) fusionné et vérifié en jeu : captures, liste de contrôle de
  `docs/audit-rendu-final.md`, audit des portes, cadence avant / après.

### Correctif V7.1 — bande claire et stries au sol
- Capture joueur : la vallée noyée dans le brouillard était suivie d'un fond
  vert opaque ; le panorama pouvait également chevaucher les parcelles.
  Le fond ne dessine désormais rien avant 740 m, ni les terres situées
  sous l'angle de 0,012 rad au-dessus de l'œil. Relief élevé atténué et
  désaturé selon la distance et la météo ; aucune réapparition de plaine
  verte derrière la brume. Les silhouettes basses deviennent volontairement
  invisibles ; le paysage détaillé et ses collisions ne changent pas.
- Les UV répétées du sol et des voies ne sont plus écrites en Float32 depuis
  les coordonnées absolues (`gz` peut dépasser trois millions de mètres).
  Phase absolue calculée en double, puis UV locales bornées par parcelle ;
  la texture garde exactement sa période et son raccord.
- Tests : profil atmosphérique, coutures UV positives et négatives, UV du
  vrai maillage. Contrôle visuel WebGL après ce correctif encore nécessaire.

### Rendu V7.2 — arbres stables et flou adaptatif
- Les captures du joueur montrent un changement de silhouette du sapin
  à l'approche : le seuil et le flou ne corrigent pas les différences
  géométriques entre LOD0 et LOD1. Le moteur utilise désormais une seule
  géométrie 3D par espèce et saison, choisie une fois : low-poly d'abord,
  détaillée seulement si elle manque, arbre de secours si aucune n'existe.
  Plus de passage vers les imposteurs, ni de shader de fondu par arbre.
- Lots spatiaux instanciés de 192 m, bornes recalculées au remplissage pour
  éliminer les lots hors champ, retrait des lots devenus vides. Les
  reconstructions ne suivent plus la position ni la qualité : uniquement
  quand les parcelles ou la saison changent. La géométrie low-poly est
  volontairement conservée aussi à courte distance pour limiter le coût.
- Le flou des lointains ne sert plus à cacher un changement de modèle.
  Début à 180 m pour une scène rare (150 objets ou moins), à 110 m pour
  une scène dense (1 200 et plus), fin 110 m plus loin. La force reste
  légère (1,1–2,2 px). Le nombre d'objets est estimé par intersections
  des bornes avec le champ de caméra et la portée de brume ; un lot
  compte ses instances (estimation conservative en bordure, pas un
  comptage par pixel). Mesure toutes les 0,65 s, lissage à 1,5 s.
  Coupé sous terre, en tactique, par basse qualité et quand la brume
  masque déjà les distances de flou. Le flou n'est pas une optimisation
  GPU en soi ; il coûte une passe de post-traitement.
- Atelier et diagnostic mis à jour. Aucun changement de sauvegarde,
  de terrain, de population, de collision ou de densité d'arbres.
  Tests : `test-rendu-vegetation.mjs`, `test-rendu-flou.mjs`,
  `test-rendu-stream.mjs`. Mesures GPU et confirmation visuelle non faites.
- Élimination supplémentaire des lots dont la sphère est entièrement au-delà
  de la profondeur de brume, avec marge de 10 m et restauration en tactique.
  Aucun arbre encore visible ne change de maillage ni ne disparaît par ce test.

### Habitat fonctionnel V1 — programme de pièces et condition sociale
- Les auberges des plans organiques essaient d'occuper une emprise adaptée (11 × 13 m
  au village, 14 × 17 m en ville, 16 × 20 m en relais), d'abord en s'étendant
  derrière leur porte, sinon en prenant une grande parcelle libre. La rue, les
  autres bâtiments, les parcelles réservées, les enceintes et les accès sont
  protégés ; si l'espace manque, le petit bâtiment reste. Les plans quadrillés
  demandent encore une réservation dédiée. Le nom et l'identifiant restent
  ceux de l'auberge, mais son emplacement peut changer.
- Le programme impose désormais la salle commune sur au moins la moitié du
  rez-de-chaussée, la cuisine et les réserves sont réparties derrière elle ;
  si un logis est trop court, il ne conserve que la salle commune. Une table
  est réservée quand une case libre existe ; les modèles et meubles existants
  sont réutilisés. Les auberges générées adoptent un volume rectangulaire.
- Les manoirs urbains passent de 26 × 16 à 32 × 20 m, les palais de 46 × 24
  à 60 × 32 m, et celui d'une capitale de 10 000 habitants ou plus à 72 × 38 m.
  La réservation de la parcelle et le bâtiment utilisent les mêmes dimensions.
- Les petites maisons pauvres ont un volume simple et un enduit sale (sauf collines et marais), sans
  cave, au plus un étage ; leurs pièces et meubles sont modestes. Les logis
  aisés ont salon, cabinet, tapis, armoires et lits de meilleure qualité selon
  la place. Les immeubles pauvres en ville gardent leurs étages.
- Limites : les anciens plans comportent encore le facteur d'agrandissement
  intérieur de 1,2 et une approximation des corps composés des palais ;
  ce lot ne remplace pas l'intégralité du générateur de plans. Les anciennes
  sauvegardes dans un bâtiment modifié demandent un essai de reprise. Aucun
  nouveau stock, aucune économie individuelle, aucun téléchargement de mobilier.
  Voir test-habitat-fonctionnel.mjs pour l'audit des auberges et des dimensions.
- Ressources à examiner si un meuble manque : Medieval Tavern Kit (CC0,
  https://the-fools-foundry.itch.io/medieval-tavern-kit), Medieval Props Pack
  (CC0, https://mint.gg/free-3d-medieval-prop-models), 50 Medieval Props (CC0,
  https://agentonair.itch.io/50-medieval-props-free-3d-pack).
  Audit des 512 plans d'auberge : toutes disposent d'une salle commune couvrant
  au moins la moitié des cases intérieures du rez-de-chaussée et d'une cuisine;
  Toutes ont une table dans la salle, avec l’aubergiste réel et la graine exacte. 329 emprises atteignent 100 m², 183 non.
  2 palais, 9 manoirs, 3 748 habitations pauvres recensés. Contrôles de dialogue
  et cartographie réussis. L'audit complet des portes et l'essai de sauvegarde
  ancienne ne sont pas exécutés pour ce lot.

### Agriculture et paysages ruraux V1
- Le terroir de `farmland.js` conserve sa géographie, ses cultures et ses
  couleurs saisonnières. La couverture du sol instancie maintenant les cultures
  originales de `rendu-cultures.js` dans les rangs absolus des parcelles.
  Les plantes respectent les emprises, routes, eau, limites du champ et hauteur
  du triangle visible. Céréales, légumineuses, textiles, légumes et vignes ;
  les vergers conservent leurs arbres et leur herbe ; fauches et jachères
  reçoivent aussi une couverture basse. Aucun rendement ni état par plant.
- Les rectangles de champs de `cfg.fields` ne sont plus dessinés dans la
  province continue ; ils restent compatibles avec les zones autonomes. La
  génération historique est conservée pour ne pas déplacer la suite du tirage
  aléatoire des PNJ. Les paysans rejoignent des postes tirés du terroir continu,
  plutôt que les rectangles masqués. Les faux arbustes de vigne sont retirés.
- Fini le shader qui réduisait herbes et petites plantes en approchant :
  dimensions fixes, rayon 36–72 m (56 m normal), marge 8 m, mise à jour par
  déplacement de 7 m, 192 candidats par mise à jour. Pas de fondu tramé.
  Les changements de saison restent possibles, sans aucune simulation de plant.
- Tests : `test-rendu-sol.mjs`, `test-rendu-stream.mjs`,
  `test-cultures-province.mjs`. La limite d'affichage reste perceptible au loin ;
  la cadence GPU, l'aspect visuel, les dégâts de guerre dans les champs et la
  couverture de tous les nouveaux sites ruraux restent à vérifier.


## Pack Brigands et Campements V1 — intégré

- Les 18 modèles du pack (CC0) sont dans `assets/models/` ; les types `brigand`, `brigand_tireur` et `pillard` gardent
  leurs identifiants, leurs statistiques et leur faction, et portent les nouveaux modèles (armes comprises).
- `camp-brigands.js` (règles pures) : plan du camp, six rôles, décision de camp, alerte à portée de voix. Le plan répartit
  les défenseurs que le site matérialise déjà sur ses effectifs ; il ne crée ni ne déplace personne.
- `terrain.js` : le décor des campements de brigands vient du plan (l'ancien décor reste en secours si les modèles
  manquent). `game.js` : chaque défenseur porte le modèle de son rôle et tient son poste ; celui qui voit le joueur
  appelle ses compagnons de camp à moins de 30 m, qui se regroupent autour du chef sans savoir où est le joueur.
- Le repli reste celui du moral et du plan de combat existants (`combat-ia.js`) : pas de second contrôleur.
- Non fait : rondes de l'éclaireuse sur le tracé du plan, plateforme de guet praticable, affectations conservées après
  la mort d'un défenseur (les rôles sont réattribués dans l'ordre à chaque chargement de la parcelle).


## Contrôle du problème souterrain (guerre souterraine, rechargement, dix nuits)

Constat : mon script de contrôle (tuer un défenseur dans une cité, recharger la page, dix nuits d'auberge) finissait par
« page fermée » depuis le lot Architecture V3. Vérifié étape par étape : le rechargement sous terre, les dix nuits, la
lecture du rapport et le retour du résultat passent tous ; la « fermeture » était ma propre limite de temps (500 s)
qui arrêtait le script. Sans cette limite, le contrôle va au bout. Il est devenu plus lent ; je l'avais attribué aux détails des bâtiments dessinés jusqu'à 170 m au lieu de 72 m, mais la
mesure ci-dessous ne le confirme pas : la cause du ralentissement du script reste inconnue.
Mémoire inchangée (600 Mo avant, 622 Mo après dans la même ville). Aucun défaut du jeu trouvé. À surveiller sur une
vraie carte graphique : la cadence en ville avec les détails affichés plus loin.

## Pack Montures et Transport V1 (lot 5, première partie)

- `tools/generer-montures.mjs` : générateur sans dépendance (GLB 2.0). Huit animaux en deux niveaux de détail, squelette
  commun de 13 os (équidés et bovins), cinq animations, neuf points d'attache normalisés à l'échelle de l'espèce, sept
  harnachements interchangeables, trois véhicules avec point d'attelage, poses de cavalier par peuple (données).
- `assets/packs/Pack_Montures_Transport_V1.zip` : modèles, données (`catalogue.json`, `regles.json` tiré de
  `montures.js`), générateur, notice, licence CC0, aperçus. `montures.html` : atelier d'aperçu.
- `montures-rendu.js` : les bêtes de la compagnie sont visibles — elles suivent en file dans le sens de la marche avec
  leur harnachement, broutent là où on les a laissées en entrant dans un bâtiment ou sous terre. La bête montée n'est
  pas dessinée (vue du cavalier). `FORMATIONS` (cavalier isolé, compagnie montée, groupe mixte, caravane, colonne
  militaire) : données pures dans `montures.js`.
- **Non branché** : cavaliers visibles, attelages et véhicules en mouvement, niveau de détail 1 en jeu, bêtes au repos
  autour du feu pendant le bivouac (la nuit n'est pas jouée en temps réel), formations de caravane et de colonne
  (aucun groupe de la simulation ne les utilise encore).

## En attente pour le chantier tactique (brigands)

Rondes des guetteurs, relèves, défense organisée du camp, embuscades ; plateforme de guet praticable ; rôle conservé
après la mort d'un défenseur.


## Cavaliers, attelages et véhicules (Voyage et logistique V2, lot 5, seconde partie)

- `montures.js` : `passageVehicule` (largeur de la voie, pente, gué, pont, voie boueuse ou abandonnée ; vitesse reprise du
  coefficient de la voie), `attelage` (assez de bêtes pour tirer, au pas de la plus lente), `EQUIPAGES` (qui va monté ou
  en voiture), `lodMonture` (bascule nette à 46 m, retour à 36 m, seuil décalé par bête).
- `montures-rendu.js` : `creerBete` (deux niveaux de détail), `monterActeur` (le personnage existant, assis sur la
  selle), `attelerActeur` (véhicule, bêtes devant le timon, meneur sur le siège), `beteALAttache`.
- En jeu : messagers, éclaireurs et patrouilleurs vont à cheval, le marchand à dos de mule ; le charretier mène sa
  charrette et le postillon une diligence à quatre chevaux, seulement si la voie le permet (sinon ils vont à pied) ;
  bêtes à l'attache et charrette dételée devant les écuries et relais ; chariots embourbés ou abandonnés au bord des
  voies boueuses ou abandonnées (état porté par le réseau).
- Mesure du rendu en ville (Wurtbad, rendu logiciel, 1000 × 560) : 6,8 images/s avec les détails des bâtiments à 170 m
  (237 000 triangles de détail), 6,8 à 110 m, 7,0 détails cachés ; 7,0 sans les quinze bêtes d'écurie. Ni les détails ni
  les bêtes ne pèsent de façon mesurable ici. À refaire sur une vraie carte graphique.
- Convois économiques (`convois.js`) : la bête de trait est celle du pack (`equipageConvoi` : bœufs pour le grain, le
  bois, le minerai ; cheval de trait sinon ; deux bêtes au-delà de 150 lots). La charrette et la marchandise visible
  restent celles du convoi. L'ancien cheval dessiné à la main ne sert plus qu'en secours, quand les modèles manquent.
- **Non fait** : convois militaires, ravitaillement et patrouilles de la simulation ne sont pas dessinés avec ces
  équipages (seuls les voyageurs de la route le sont) ; caravanes ; animaux et véhicules sur les marchés ; roues qui
  tournent ; cavaliers à califourchon (ils sont assis, jambes devant) ; passagers visibles dans la diligence ;
  risque d'embourbement appliqué en jeu ; véhicules de la compagnie.
- **Prévu plus tard** : animaux en low-poly plus anatomique, moins cubique.


## Échelle du Mouvement : 8 m/s de base (décision du joueur)

À l'essai, la marche à 4 m/s en plaine paraissait trop lente. Un point de Mouvement vaut désormais 2 m/s
(`METRES_PAR_MOUVEMENT`, `deplacement.js`) : un humain fait 8 m/s en plaine à la marche normale, comme avant les
coefficients de terrain. Les rapports entre terrains, allures et montures sont inchangés ; les temps du tableau d'origine
sont divisés par deux (10 km en plaine : 21 min ; sur chaussée : 12 min). Intérieurs et souterrains : ×0,8 (6,4 m/s).
Plafond d'une compagnie montée relevé de 15 à 24 m/s. La fatigue par kilomètre ne change pas : une étape fatigue autant,
elle dure seulement moins longtemps.


## Transports : convois, marchés, savoirs du voyage

**Constat.** L'économie (`economie.js`) faisait déjà circuler des convois réels : origine, destination, bien, quantité,
escorte, itinéraire, blocage devant une route fermée, détour, pertes selon la menace de la route, livraison. Leur retard
ou leur perte pèse sur la destination par les stocks (pénurie, prix). Rien n'a été recréé.

**Ajouté.**
- `transport.js` (pur) : `fonctionConvoi` (commerce, caravane, ravitaillement, secours — d'après le bien, le trajet, la
  pénurie ou les dégâts de la destination, l'alerte de sa défense), `ficheConvoi`, `aleasDeRoute` (embourbement d'un ou
  deux jours sur voie boueuse, d'après l'état réel du tronçon — `voieDe` de `province.js`), `mouvementsDuMarche`
  (arrivages et départs d'après les événements réels), `manqueALaDestination`.
- `economie.js` : le transit respecte `haltUntil` (une ligne). `economie-province.js` : les aléas sont tirés chaque
  jour avant le transit et consignés comme événements (`convoi_immobilise`).
- Marchés : une charrette et sa bête là où l'on charge ou décharge ce qui a réellement été livré ou expédié la veille ou
  le jour même.
- Savoirs du voyage, lus dans le référentiel des carrières : Équitation (bon cavalier : la route coûte 35 % au lieu de
  55 %), Orientation (ménage les forces), Survie extrême (intempéries sans effet), Dressage (bêtes −10 %), Marchandage
  (−5 % à l'achat, +5 % à la vente à l'écurie).
- Dialogues : sujet « Bêtes et écuries » ; nouvelle d'un convoi embourbé, connue seulement là où on l'attend.
- Mesuré en jeu sur huit jours : 503 départs, 484 livraisons, 11 pertes, 9 immobilisations ; 19 convois en route.

**Vérifié — interface de dialogue issue de l'IA de parole V2.** Questions contextuelles proposées à l'ouverture ;
« Autres sujets… » ouvre cinq catégories paginées ; « Parler librement… » ouvre un champ facultatif ; un mot-clé
(« orques ») et une phrase libre (« où puis-je acheter un cheval ? ») obtiennent une réponse, la seconde par le nouveau
sujet. Aucune erreur.

**Non fait.**
- Le joueur ne peut pas encore attaquer, secourir, escorter ni détourner un convoi ; pas de mission de convoi ; pas
  d'effet de réputation ni de politique.
- Convois militaires : il n'existe pas de flux de ravitaillement militaire dans la simulation ; les convois de
  l'économie qui vont vers une localité en alerte sont seulement classés « ravitaillement ». L'escorte reste un nombre
  de l'économie (non prélevé sur les garnisons). Les patrouilles de la simulation ne sont pas dessinées montées (seuls
  les patrouilleurs croisés sur la route le sont).
- Haltes, relais et stationnement aux portes des villes ; caravanes dessinées en file avec le chariot (elles gardent la
  charrette des convois) ; Commandement (réservé au chantier tactique).


## Vie nocturne, hébergement et bivouac V2 — premier lot

**Audit des emplois du temps existants.**
| Catégorie | Constat avant ce lot | Maintenant |
| --- | --- | --- |
| Habitants (tous métiers) | Dorment chez eux selon leur métier et la saison (`people.js`, emplois du temps par fonction) | Inchangé : à Wurtbad, 46 dehors à midi, 6 à 22 h 30, 5 à 2 h 30 |
| Gardes | Garde de la porte et ronde de nuit | Inchangé |
| Voyageurs de la route | Plus personne dès 20 h ; le contrebandier, censé voyager de nuit, ne paraissait donc jamais la nuit | La nuit : contrebandiers, messagers pressés et patrouilles seulement, chacun avec sa raison ; à la brune, les autres disent où ils vont dormir |
| Marchands, caravanes | Convois de l'économie : circulent sans notion de nuit | Non traité |
| Patrouilles, hordes, brigands | Simulation agrégée, sans repos nocturne | Non traité |
| Gens de la nuit | Aucun | Veilleurs, musiciens, joueurs, videurs, gens de compagnie, courtisanes, tenanciers, portiers — selon la taille du lieu et l'heure |

**Ajouté.** `nuit.js` (pur) : raisons d'être dehors, hébergement cherché à la brune, table des hébergements (sécurité,
confort, prix, repos rendu — sur `REPOS` de `fatigue.js`), bivouac interdit en ville sauf emplacement autorisé, conditions
du site (humidité, vent, pente, route, tente, couvertures, savoir camper), tours de garde et vigilance, événements de la
nuit tirés du contexte, métiers de nuit.
- Jeu : en ville le bivouac est refusé et le joueur est orienté vers l'auberge, le relais, le temple ou la sortie du bourg ;
  l'auberge propose chambre (8 co) et salle commune (3 co), le relais une nuit (5 co) ; grange et temple rendent le repos
  de leur rang. Tours de garde automatiques entre les valides, avec exemption par personnage ; seul, on dort. La
  vigilance (sens, fatigue, blessures, peuple, lune, pluie, tâche de guet) décide si un vol ou une bête affolée est évité.
  Qui veille dort moins. Événements : pluie battante, gel, feu éteint, rôdeurs, prédateur, bêtes affolées, patrouille,
  voyageur égaré, bruit, cauchemars — seulement si leur cause est là.
- Métiers ajoutés au catalogue (`metiers.js`) : veilleur de nuit, musicien, joueur de dés, videur, homme ou fille de
  compagnie, courtisan(e), tenancier de maison de plaisir, portier. Adultes, non explicite.

**Choix d'équilibrage.** Veille : −2 points d'endurance par heure veillée. Site : ±4 points par cran. Vol : une à quelques
rations et 10 % de l'or. Seuils de taille : veilleur 300 habitants, musicien 250, joueur et videur 600, gens de compagnie
800, tenancier et portier 2 500, courtisane 4 000.

**Non fait.** Ces gens de la nuit sont des figurants proches du joueur, pas encore des foyers de la population ; pas
d'établissement dédié ni d'éclairage nouveau ; auberges pas plus animées qu'avant ; tente et couvertures ne se vendent
pas encore ; caserne, caravane et terrain de campement sans lieu en jeu ; repos nocturne des caravanes, patrouilles,
hordes et brigands ; relèves du guet ; choix manuel des horaires de garde (répartition automatique seulement) ; nuits
d'essai en forêt et en montagne (testé : ville, campagne sous la pluie, route).


## Vie nocturne, hébergement et bivouac V2 — second lot (A01 à A03 de la feuille de route)

**Gardes.** Répartition automatique (inchangée) ou horaires réglés à la main : durée de chacun, heure par heure, et
ordre des tours ; on peut prendre deux tours. Les heures sans veilleur comptent pour zéro dans la vigilance.
**Matériel** (une seule table, `MATERIEL_BIVOUAC` ; la boutique la lit) : tente (40 co, 8 kg : la pluie ne compte plus,
le camp est à l'abri), couvertures (16 co : le froid et le gel ne comptent plus), amadou et bois sec (6 co : du feu
partout), lanterne (10 co : pas de malus de nuit noire), fil à clochettes (12 co : vigilance +0,12, même sans veilleur).
Chacun pèse dans la charge. Trois cartes de bivouac s'ouvrent à qui possède tente, couvertures ou clochettes.
**Mesuré en jeu** (compagnie épuisée à 8 d'endurance, une nuit) :
| Hébergement | Endurance au matin |
| --- | --- |
| Chambre d'auberge | 100 |
| Relais | 98 |
| Salle commune, temple | 86 |
| Grange | 73 |
| Bivouac, collines, temps clair | 83 |
| … sous la pluie | 58 — avec tente : 83 |
| … en hiver | 60 — avec couvertures : 83 |
| … sous l'orage | 56 — avec tente : 83 |
| Forêt claire, pluie | 83 (les arbres abritent) |
| Marais, pluie | 49 — avec tente et bois sec : 79 |
La salle commune et le temple ont maintenant leur propre repos (`REPOS.salle_commune`), inférieur à l'auberge.
**Rythmes** (`RYTHMES`) : Empire, marchands, compagnies marchent de jour ; brigands de la fin d'après-midi à 2 h ; orques
le soir ; gobelins, hommes-bêtes, hommes-rats et morts-vivants la nuit. La simulation reste au pas du jour : ces heures
placent seulement un groupe entre deux pas, si bien qu'il est au même endroit au coucher et au lever. Défaut corrigé au
passage : le pas était étalé sur les 24 heures suivant l'instant du calcul, d'où des groupes en marche à minuit.
Bêtes sauvages : loups, sangliers, lynx, araignées actifs la nuit, ours et cerfs le jour (portée de détection ×1,2 en
chasse, ×0,55 au gîte). Bêtes de la compagnie : la mule se remet plus vite (×1,15), le bœuf plus lentement (×0,8).
**Voyageurs.** Celui qui n'a ni auberge ni grange campe au bord du chemin et repart à l'aube vers la même destination ;
les autres pressent le pas vers leur gîte. Les convois marchands quittent la chaussée et allument un feu.
**Guet.** Trois quarts de huit heures pris sur les gardes du lieu (aucun garde créé) ; hors de son quart on dort ;
relèves à 6 h, 14 h et 22 h ; un homme à la porte à toute heure, les autres en ronde (place, porte, puits, auberge).
Avant ce lot les gardes ne dormaient jamais. À Wurtbad (8 gardes) : 3 de service à midi, 2 à 2 h, 5 à la relève de 22 h.
**Ambiance.** Fenêtres allumées le soir par famille (couche-tôt jusqu'à 20 h 30, maisons jusqu'à 21 h 30, auberge jusqu'à
2 h, corps de garde toute la nuit) ; lanterne à la porte des auberges, donjons et temples (25 à Wurtbad), une seule vraie
source de lumière à la fois (la plus proche). Les habitués de l'auberge s'y attardent davantage.
**Limites.** Voir `docs/feuille-de-route.md`, lignes A01 à A03.


## Routes : haltes du soir, groupes, attelages, poteaux (retours de jeu)

- **Halte du soir.** Dès la brune (18 h 30), chaque voyageur gagne la halte la plus proche — ferme ou auberge de route à
  moins de 380 m, sinon le bourg à moins de 650 m, en rebroussant chemin s'il est derrière lui. Le piéton entre ; l'attelage
  dételle devant la porte. On ne campe au bord du chemin que s'il n'y a aucune halte à portée.
- **Groupes.** Pèlerins (1 à 3), paysans, colporteurs et vagabonds (1 ou 2), patrouilles par deux : les compagnons
  suivent leur chef, s'arrêtent et repartent avec lui.
- **Attelages.** Seul le conducteur se tourne vers qui lui parle ; la charrette et le cheval gardent leur cap (une boucle
  générale faisait pivoter tout personnage sans foyer vers le joueur). Chacun tient sa droite ; sur une voie de moins de
  5,2 m, l'un des deux se range sur le bas-côté et laisse passer. Les convois marchands tiennent aussi leur droite.
- **Poteaux.** Un seul poteau ou panneau là où deux tombaient au même endroit (deux voies sortant ensemble, deux
  carrefours ramenés à la même fourche, bornes de deux routes confondues). Mesuré sur 14 localités : 45 doublons avant,
  0 après (187 → 139 panneaux).
- **Vérifié en jeu** : groupes, demi-tour vers le bourg, charrette immobile et conducteur tourné, poteaux. **Non vérifié
  en jeu** : le croisement de deux attelages (aucun croisement ne s'est produit pendant l'essai) ; l'arrivée à une ferme de
  route (l'essai était près d'un bourg).
- Aucun impact dialogue : ce que dit un voyageur de sa halte est sa propre situation, déjà couverte par le lot nuit.


## Convois : attaque, secours, escorte, pillage (A04)

**Principe.** Tout passe par le convoi réel de l'économie. Ce qui est perdu va au registre des pertes (`ledger.perdu`),
ce qui arrive entre au stock de la destination par le transit existant : aucune marchandise créée ni comptée deux fois
(`validate` reste vide après chaque opération — testé).
- `transport.js` : `attaquerConvoi` (6 % du chargement par tranche de 20 minutes, immobilisé jusqu'au lendemain),
  `secourirConvoi` (le convoi repart ; prime de 10 % de la valeur sauvée, entre 6 et 90 co, une seule fois),
  `pillerConvoi` (le convoi disparaît ; la compagnie emporte 35 %, le reste est gâché), `escorterConvoi` (la compagnie
  vaut trois gardes de caravane tant qu'elle marche avec lui), `convoiExpose`, `sortDuConvoi`, `primeEscorte`.
- `economie.js` : le risque de perte lit `escort + escorteJoueur` (une expression modifiée).
- `convois-joueur.js` : près du joueur seulement. Une bande (brigands, pillards, peaux-vertes, morts…) à moins de 110 m
  d'un convoi fond dessus ; à moins de 38 m le convoi est attaqué. Quand plus aucun assaillant n'est à 70 m et que la
  compagnie est là, le convoi est sauvé. Le marchand du convoi est un interlocuteur du dialogue ordinaire (rôle
  `convoyeur`) : il dit ce qu'il transporte, accepte une escorte, et peut être pillé.
- Mission `escorte_convoi` (gestionnaire de missions existant) : proposée par le marchand du convoi ou par un marchand
  du lieu si la route est risquée (≥ 0,15) ou après une attaque ; payée une fois à la livraison si la compagnie
  marchait avec le convoi la veille ou le jour même ; tombe si le convoi arrive sans elle ou est pillé.
- Réputation : par le registre politique (`appliquer`) — secours +0,08 à la destination et +0,04 à l'origine ; pillage
  −0,35 aux deux ; escorte réussie +0,08 ; abandon −0,05.
- Destination : un convoi pillé n'arrive pas ; la pénurie et les prix suivent par l'économie existante.

**Vérifié en jeu** (convoi réel Gernheim → Zipf, 10 lots de farine) : dialogue du marchand, offre d'escorte (12 co) et
acceptation, attaque par deux brigands (0,6 lot perdu, inscrit au registre, convoi immobilisé), secours (6 co, convoi
reparti), pillage (7 rations, convoi retiré, stock de Zipf inchangé), trois inscriptions de réputation, bilan juste.
**Non vérifié en jeu** : le paiement à la livraison (testé par `test-convois-joueur` C06 seulement) ; l'attraction d'une
bande vers un convoi depuis 110 m (les brigands de l'essai ont été posés à 17 m).
**Non fait.** Détourner un convoi ; combat réel contre l'escorte (elle inflige des Blessures forfaitaires : il n'existe
pas de garde de caravane au bestiaire) ; convois militaires (pas de flux de ravitaillement militaire dans la simulation).


## Fatigue en combat (A05)

**Audit.** Le combat prenait déjà 2,5 points de souffle par coup de mêlée et appliquait le malus d'endurance au toucher,
mais le souffle revenait à 6 points par seconde même en plein combat : il ne manquait jamais. Le tir et les sorts ne
coûtaient rien ; les ennemis ne se fatiguaient pas.
**Maintenant** (`fatigue.js` : `COMBAT_FATIGUE`, même souffle et même endurance que le voyage) :
- coup de mêlée 2,5, trait 1,2, sort 2 ; ×1,3 chargé, ×1,7 surchargé (état de charge existant) ;
- tant qu'un ennemi vous presse, le souffle ne revient qu'au dixième ; hors de combat, comme avant ;
- sous 25 de souffle : « essoufflé » — −10 au toucher, 35 % de temps en plus entre deux coups, et l'on ne peut plus
  courir (même règle que la course) ; le mot s'affiche à côté du nom ;
- tous les dix coups, un point d'endurance : un long combat fatigue pour la journée ;
- les ennemis vivants suivent la même règle (3,5 par coup, annonce « s'essouffle ») ; squelettes, zombies, goules,
  spectres, démons n'ont pas de souffle à perdre.
**Vérifié en jeu.** Vue ordinaire, contre trois brigands : souffle 98 → 72 en seize coups, endurance 100 → 99 au dixième,
brigand 94 → 69 ; hors de combat 69 → 79 en quelques secondes ; squelette sans fatigue. Vue tactique : douze coups,
souffle 70, brigand 78.
**Non fait.** L'IA tactique ne tient pas compte de l'essoufflement dans ses décisions ; pas d'ordre « reprendre son
souffle » ; les déplacements en vue tactique ne coûtent pas de souffle ; l'essoufflement complet (25) n'a pas été atteint
en jeu pendant l'essai (il l'est dans les tests de règles : 25 à 35 coups).
Aucun impact dialogue : règle de combat, sans fait nouveau pour les habitants.


## Audit des sauvegardes, des performances et des doublons (A06) — périmètre : lots A01 à A05

**Sauvegardes.** Partie avec tout l'état nouveau (gardes réglées à la main, tente et clochettes, fatigue de combat avec
compte de coups, convoi attaqué et escorté, registre des escortes) : sauvegardée puis relue en surface — tout est
retrouvé à l'identique, bilan de l'économie juste. Sauvegarde et relecture sous terre (tumulus), puis seconde relecture
et retour en surface : économie identique (jour, convois, départs, stocks), fatigue conservée, bivouac permis sous terre.
Ancienne sauvegarde v3 : conforme.
- Constat sans défaut : le pas quotidien de l'économie s'étale sur plusieurs images ; une sauvegarde faite avant sa fin
  contient un jour incomplet que la relecture termine aussitôt. L'état obtenu est le même que sans relecture (mesuré :
  63 convois, 217 départs, même stock de grain dans les deux cas). Rien n'est produit ni expédié deux fois.
**Performances** (rendu logiciel, Wurtbad, même point de vue) : 6,7 images par seconde de jour, 7,3 de nuit avec 9 gens
de la nuit et 25 lanternes ; référence avant ces lots : 6,8. Pas de recul mesurable. Non mesuré sur une vraie carte
graphique.
**Doublons.** Corrigé : la liste de prénoms des marchands de convoi recopiait celle des habitants (`prenomStable` de
`people.js` la remplace). Restant, volontaire : la petite fonction de hachage est recopiée dans treize modules purs pour
qu'ils restent sans dépendance. Contrôlé : une seule table pour le matériel de bivouac (la boutique la lit), pour les
hébergements (repos lus dans `fatigue.js`), pour les rythmes, pour les règles des convois ; les gardes du guet, les
escortes et les marchandises ne sont comptés qu'une fois.
**Non audité ici** : les modules antérieurs à ces lots, la taille des sauvegardes en longue partie (49 ko au jour 3),
les temps de chargement.


## Repos nocturne des voyageurs, patrouilles et bandes : fin (A02)

- **Voyageurs.** Celui qui a gagné une halte ou le bourg le soir en ressort le lendemain matin (entre 5 h 50 et 7 h 15,
  chacun à son heure) et reprend sa route vers la même destination ; s'il avait rebroussé chemin pour dormir, il repart
  dans son sens d'origine. Tenu tant que le joueur reste dans la zone (douze au plus) ; ce n'est pas écrit dans la
  sauvegarde.
- **Camps.** Une patrouille ou une bande au repos se voit : un feu, la troupe en cercle, une sentinelle à l'écart tournée
  vers le dehors. Une bande au bivouac défend son camp au lieu de chercher querelle. Les morts n'allument pas de feu. Le
  feu est le même que celui des convois (`feuDeCamp`, une seule construction).
- **Continuité.** Chaque groupe note le jour pour lequel son pas a été calculé : tant que le pas du jour n'est pas
  calculé, il reste où la veille l'a laissé (plus de retour en arrière pendant le calcul du jour).
- **Mesuré en jeu**, en attendant à chaque fois que tous les pas soient calculés : 22 bandes nocturnes — écart à minuit
  9 m au plus avant le pas du jour, 65 m après trois minutes de marche ; 17 marchent entre minuit et 5 h, 13 ne bougent
  plus de 5 h à midi (les autres sont des morts-vivants, qui marchent jusqu'à 6 h). 20 patrouilles — écart nul à minuit,
  toutes immobiles jusqu'à 5 h, 5 en marche à midi. Voyageurs : deux hébergés le soir, ressortis le matin.
- **Limite.** La reprise des voyageurs ne survit ni à une sauvegarde ni à un changement de zone.

## Éclairage, auberges, guet : fin (A03)

- **Salle de l'auberge.** Quand on y entre, on y trouve ceux que leur emploi du temps y met à cette heure — les
  habitants du bourg eux-mêmes (retenus à la sortie de la rue : mêmes identités, même mémoire de dialogue) — et les gens
  de la nuit dont c'est la place (musicien, joueur). Mesuré à Wurtbad : aucun client à 10 h, sept à 20 h 30 et à
  22 h 30, aucun à 3 h. Le videur reste à la porte, dehors : personne n'apparaît deux fois.
- **Gens de la nuit.** Chacun a un logis (une maison réelle du bourg) : il en sort à son heure, gagne son poste par les
  rues, et y rentre quand sa nuit est finie. Le veilleur tourne entre la place, la porte, le puits et l'auberge.
- **Maison à la lanterne.** Dans les villes d'au moins 2 500 habitants, une maison existante proche de la place tient
  lieu d'établissement : lanterne, mention à lire, tenancier et portier à sa porte. Rien n'est construit.
- **Limites.** Les clients sont debout (pas d'assise aux tables) ; une ville à plusieurs auberges montre les mêmes
  habitués dans chacune ; l'établissement n'a pas d'intérieur propre ; en chemin, un passant de nuit peut frôler un
  obstacle (trois cas relevés sur onze à Wurtbad).
- Dialogues : aucun sujet nouveau — les clients sont les habitants, avec leurs dialogues ; les gens de la nuit gardent
  les leurs (lot précédent).


## Audit des sauvegardes, des performances et des doublons : fin (A06)

Mesures en rendu logiciel (pas de carte graphique) ; elles comparent des états entre eux, elles ne disent pas la
vitesse réelle du jeu.
**Sauvegardes.**
| Mesure | Jour 3 | Jour 31 |
| --- | --- | --- |
| Partie (compagnie, drapeaux) | 49 ko | 59 ko |
| Copie précédente | 48 ko | 59 ko |
| Simulation du monde (`…-populations`) | 2 381 ko | 2 933 ko |
- La simulation du monde pèse l'essentiel : économie 979 ko, groupes 937 ko, secteurs 282 ko, nouvelles de dialogue
  258 ko, cerveaux 213 ko (jour 31). Elle a grossi de 550 ko en 28 jours.
- **Risque relevé, non corrigé** : le tout fait environ 3 Mo dans le stockage local du navigateur, dont la limite
  habituelle est de l'ordre de 5 Mo. Si la croissance se poursuit au même rythme, une longue partie peut l'atteindre ; le
  code prévoit un repli quand le stockage est plein, que je n'ai pas essayé. À traiter avant la campagne complète (A69).
- Dans la partie, `flags.dyn` (32 ko) et `flags.guerreCache` (25 ko, copie de l'état de la guerre souterraine gardée
  pour les dialogues) pèsent le plus.
- Rattrapage de trente jours d'un coup au chargement : 260 secondes ici, sans erreur ; économie au jour 31, 100 convois,
  bilan des biens juste. Rechargement ordinaire d'une partie : 6,8 secondes. Ancienne sauvegarde v3 : conforme.
**Performances** (images par seconde, de jour) : ville de Wurtbad 6,4 (151 habitants présents, entrée 3,9 s) ; bourg de
Dürrenrode 7,2 ; village de Dreisswitz 10,8 ; campagne 12,0 ; salle d'auberge 14,4 ; tumulus 8,2. La ville reste le cas
le plus lourd. Arrivée au menu : 25 secondes.
**Doublons.** Dix-huit noms exportés existent dans deux modules ou plus (`alea` trois fois ; `verifier`, `stateOf`,
`save`, `rangDe`, `puissance`, `premiersSoins`, `normaliser`, `lieuxProches`, `etatDe`, `creerPersonnage`, `appliquer`,
`RANGS`, `PALETTE`, `FAMILLES`, `ETATS`, `BASE`, `ACTIONS`). Ce sont des homonymes relevés par recherche ; je n'ai pas
vérifié un à un s'ils recopient la même donnée. La fonction de hachage est recopiée dans treize modules purs.
**Non fait.** Contrôle un à un des homonymes ; essai du repli quand le stockage est plein ; mesure sur carte graphique.


## Pack orques (A07)

**Audit de l'existant.** Trois orques (guerrier, pillard, éclaireur) de l'Atelier modulaire des Peaux-Vertes v0.1 (CC0),
déjà au dépôt : un squelette de seize os, cinq animations (idle, walk, attack, block, hit), environ 2 900 triangles, des
modules nommés par emplacement (corps, trois têtes, trois armures, deux casques, deux boucliers, trois armes, deux
paquetages). Vert vif, œil jaune. Ni archer, ni chef, ni chaman, ni animation de mort. Aucune archive ni générateur.
**Fait.** `tools/generer-orques.mjs` (sans dépendance) relit ces trois fichiers — conservés intacts dans
`assets/packs/orques-source/` — et recompose sept modèles : guerrier, pillard, éclaireur, **archer**, **brute**,
**chaman**, **chef de guerre**. Rien n'est redessiné de ce qui existait ; dix pièces nouvelles en volumes à facettes (arc,
carquois, bâton à crâne, coiffe, collier d'os, cimier, cape de fourrure, couperet, étendard, épaulières à pointes), liées
au même squelette. Palette assombrie (quatre teintes de peau : olive, cendre, brune, noire ; fer noirci, rouille, os
terne, œil braise éteint), aucune texture, aucune émission. Animations ajoutées : mort (tous), tir (archer), sort
(chaman), cri (guerrier, pillard, brute, chaman, chef).
- `src/orques.js` est écrit par le générateur ; `data.js` l'importe (`artOrque`) : ni nom de modèle ni taille recopiés.
- `models.js` : un modèle peut déclarer la taille de son corps (`art.taille`) ; l'échelle ne dépend plus de la lance ou
  de l'étendard (l'éclaireur était rapetissé de 25 % par sa lance).
- Bestiaire : archer (tir à 22 m), brute, chaman (trait à 18 m), chef de guerre. Les bandes et les camps d'orques les
  emploient ; une bande d'au moins dix têtes marche derrière un chef, pris sur son effectif.
- Archive : `assets/packs/Pack_Orques_V1.zip` (modèles, sources d'origine, fiche, générateur, licence).
**Vérifié en jeu.** Les sept modèles côte à côte, à l'échelle voulue (corps de 1,98 à 2,40 m) ; archer et chaman
attaquent à 15 m ; le chef meurt en tombant sur le dos. Rendus de contrôle des poses de tir, de sort et de cri.
**Limites.** Sept compositions fixes, pas de tirage aléatoire des modules en jeu ; pas de niveau de détail réduit ;
l'arc porté bas pointe vers l'arrière ; les mains ne se referment pas sur les hampes ; le chaman lance le trait commun
des tireurs (pas de sort propre : A43) ; la liste des bandes existe en double (`game.js` et `terrain.js`), les deux ont
été complétées ; non vu sur carte graphique.
Aucun impact dialogue : nouveaux types d'une faction que les habitants nomment déjà « orques » ; aucun fait nouveau.


## Pack gobelins (A08)

**Audit de l'existant.** Neuf modèles de l'Atelier modulaire des Peaux-Vertes v0.1 (CC0) : gobelin, hobgobelin et
snotling, chacun en guerrier, pillard et éclaireur. Trois squelettes de seize os aux mêmes noms que celui des orques,
les mêmes modules, les cinq mêmes animations. Ni archer ni chaman ; l'« éclaireur gobelin » du bestiaire tirait à
distance avec un modèle à lance ; pas d'animation de mort.
**Consolidation.** Le générateur des orques a été scindé : `tools/pack-modulaire.mjs` porte les outils communs (lecture
et écriture de GLB, pièces nouvelles, animations, composition) ; `generer-orques.mjs` et `generer-gobelins.mjs` ne
contiennent plus que leurs compositions et leurs palettes. Les pièces nouvelles ne sont dessinées qu'une fois, à la
taille de l'orque, et réduites autour de leur point d'attache (gobelin ×0,66, hobgobelin ×0,88, snotling ×0,46). Le chef
orque ressort identique à l'octet ; seule la cicatrice des têtes balafrées a maintenant sa couleur.
**Fait.** Douze modèles : gobelins guerrier, pillard, éclaireur, **archer**, **chaman** ; hobgobelins guerrier, pillard,
éclaireur, **archer** ; snotlings guerrier, pillard, éclaireur. Cinq teintes de peau ternes (vase, ocre, cendre,
blafarde, suie). Mort pour tous, tir pour les archers, sort pour le chaman, cri pour les combattants. Sources d'origine
conservées intactes dans `assets/packs/gobelins-source/`. `src/gobelins.js` est écrit par le générateur.
- Bestiaire : l'archer gobelin a maintenant son arc (tir à 18 m) ; nouveaux : éclaireur gobelin (lance, au contact),
  chaman gobelin (trait à 16 m), archer hobgobelin (20 m), snotling fureteur. Bandes et camps les emploient.
- Archive : `assets/packs/Pack_Gobelins_V1.zip` ; celle des orques a été refaite avec les outils communs.
**Vérifié en jeu.** Les douze côte à côte à côté d'un orque, aux tailles voulues (0,85 m, 1,35 m, 1,75 m de corps) ;
les deux archers et le chaman attaquent à 14 m ; l'éclaireur vient au contact ; la mort se joue. Rendus des poses.
**Limites.** Mêmes que le pack orques : compositions fixes, pas de niveau de détail réduit, pas de sort propre au chaman
(A43), non vu sur carte graphique. L'éclaireur hobgobelin garde son attaque à distance d'avant (javelot, modèle à
lance). Les donjons et les réseaux souterrains n'emploient pas encore les nouveaux types.
Aucun impact dialogue : nouveaux types de factions déjà nommées ; aucun fait nouveau.


## Pack trolls, ogres et géants (A09)

**Audit de l'existant.** Trois trolls de l'Atelier modulaire des Peaux-Vertes v0.1 (CC0) : même squelette de seize os et
mêmes modules que les autres peaux-vertes, cinq animations, pas de mort. Aucun ogre, aucun géant, ni au dépôt ni dans
les archives ; le « rat-ogre » du bestiaire est une autre créature.
**Fait.** `tools/generer-grands.mjs`, sur les outils communs. Sept modèles : troll de pierre, troll des cols, troll des
marais ; **ogre**, **ogre boucher** ; **géant des collines**, **géant borgne**.
- Ogres et géants sont tirés du corps du troll par une option nouvelle des outils communs, la **morphologie** : on change
  la pose de repos de quelques os (échelle, décalage) sans toucher aux liaisons, et le corps se déforme avec eux —
  torse et ventre élargis, tête réduite pour l'ogre ; jambes allongées, bassin relevé, tête réduite pour le géant. Leurs
  animations ne gardent que les rotations (les autres canaux étaient constants dans les sources : vérifié).
- Carnations : trolls gris, bruns ou vaseux ; ogres et géants de chair terne (jamais verts). Cri et mort pour tous.
- La taille inscrite est mesurée sur le corps réellement posé (chaque sommet est placé avec le squelette modifié).
- Bestiaire : troll des marais, ogre, ogre boucher, géant des collines (4,40 m), géant borgne (4,70 m). Les très grosses
  bandes d'orques comptent un ogre ; les camps d'orques aussi.
- Archive : `assets/packs/Pack_Trolls_Ogres_Geants_V1.zip`. Orques et gobelins ressortent inchangés des outils communs.
**Vérifié en jeu.** Les sept côte à côte à côté d'un orque, aux tailles voulues ; un ogre et un géant viennent au contact
et frappent ; le géant meurt avec son animation.
**Limites.** Ogres et géants gardent les traits du troll (crocs, oreilles pointues) : ce sont des corps dérivés, pas des
modèles redessinés. Les géants ne sont placés nulle part dans le monde pour l'instant (repaires et quêtes : A30, A44) ;
leur force n'a pas été équilibrée contre une compagnie (A66). Pas de niveau de détail réduit ; non vu sur carte graphique.
Aucun impact dialogue : créatures nouvelles sans fait associé ; les habitants n'en savent rien tant qu'aucune n'est
placée dans le monde.

- Règles de combat respectées : le bestiaire interdit plus de 30 Blessures et plus de 8 en Force (`test-combat-regles`) ; les géants sont à 28 et 30 Blessures, Force 8.
- Correction d'inventaire : le dépôt contient déjà un homme-rat, un homme-bête, une goule et trois démons (Bestiaire des Landres v0.1, CC0) ; le tableau de suivi disait « aucun modèle » pour A11 à A13 et a été rectifié.


## Pack morts-vivants (A10), d'après le cahier des charges « Les morts-vivants de Sylvanie »

**Audit de l'existant.** Quatre squelettes KayKit (texturés, proportions de figurine, œil lumineux) et leurs armes ;
une goule du Bestiaire des Landres ; un « Seigneur des tertres » monté sur le même squelette de figurine ; le loup de
la faune. Aucun zombie, spectre, garde, nécromancien ni vampire. Les corps humains du pack Brigands ont le même
squelette de seize os que les peaux-vertes.
**Fait — modèles.** `tools/generer-morts-vivants.mjs`, sur les outils communs (matériaux d'origine traduits vers la
palette commune ; couleurs translucides). Treize modèles, aucun redessiné :
- quatre **squelettes** — guerrier, garde des tertres, arbalétrier, acolyte : des corps d'homme décharnés (membres et
  torse amincis par la morphologie), teint d'os, orbites noires ; ils remplacent au bestiaire les squelettes de figurine ;
- trois **zombies** (livide, verdâtre, terreux), deux **goules** (blême, charogne), **garde des cryptes**, **spectre des
  cairns** (translucide), **nécromancien** (bâton à crâne, sort), **seigneur vampire** (cape) ;
- le **loup funeste** reprend le loup de la faune, teinté ; le Seigneur des tertres prend le corps du garde des cryptes.
Mort pour tous, cri pour les goules, le garde, le spectre et le vampire, sort pour le nécromancien et l'acolyte.
**Fait — données** (`src/morts-vivants.js`, pur) : les huit archétypes du cahier des charges avec rôle, habitats, cycle
d'activité par tranches de trois heures, profil de combat, sens, hiérarchie. Le jeu en lit le **cycle** : un mort-vivant
en dormance remarque à moitié moins loin, en pleine activité 15 % plus loin (le garde veille toujours). La goule et le
nécromancien sont vivants : ils s'essoufflent au combat, les autres non.
**Bestiaire.** Zombie, zombie des marais, soldat relevé, goule des cryptes, garde des cryptes, spectre, nécromancien,
seigneur vampire (dans les limites de 30 Blessures et Force 8), loup funeste. Les bandes de morts-vivants les
emploient ; une bande d'au moins dix têtes marche derrière un nécromancien pris sur son effectif.
**Vérifié en jeu.** Les onze créatures côte à côte ; à 12 m un zombie reste inerte à midi et attaque à minuit ; le
nécromancien frappe à 13 m ; le vampire vient au contact et meurt avec son animation ; squelettes et Seigneur des
tertres affichés avec leurs nouveaux corps.
**Du cahier des charges, non fait ici, et où cela ira.**
| Demande | Lot |
| --- | --- |
| Habitats : cimetière, crypte, champ de bataille, forêt maudite, sanctuaire, château | A28 (cryptes), A30, A31 |
| Tactiques par créature (submersion, formation, embuscade, encerclement…), fuite | A39 |
| Perception par sens (ouïe, odorat, sens magique) | A41 ; les valeurs sont enregistrées |
| Effondrement des troupes à la mort du commandant | A38, A39 ; la hiérarchie est enregistrée |
| Événements (levée des morts, chasse nocturne, siège, crypte profanée, meute) | B15 à B22 |
| Simulation à trois niveaux | existante (détail près du joueur, agrégat ailleurs) : rien d'ajouté |
| 16 archétypes, 48 variantes, 120 animations, effets visuels et sonores | hors de ce lot : 8 archétypes, 13 modèles, 3 animations ajoutées ; banshee, chevaliers, chauve-souris géante et autres non faits ; sons : A65 |
**Limites.** Zombies, garde, spectre, nécromancien et vampire sont des corps de brigands recolorés : ils gardent les
armes et l'allure de leur modèle d'origine (le nécromancien porte encore une arbalète à la ceinture, la cape du vampire
est sommaire). L'extension d'exemple « Route de Swartzhafen » remplace la goule par sa propre goule. Les fichiers des
squelettes KayKit restent au dépôt : la documentation des extensions les cite en exemple. Pas de niveau de détail
réduit ; non vu sur carte graphique ; force des nouvelles créatures non équilibrée (A66).
Aucun impact dialogue : créatures d'une faction déjà nommée ; aucun fait nouveau pour les habitants.


## Pack morts-vivants : corrections avant clôture de la V1 (A10)

| Demande | Fait |
| --- | --- |
| Retirer l'arbalète du nécromancien, lui donner un bâton | Le corps d'origine est repris sans ses armes (option « sans » des outils communs) ; bâton à crâne, dos voûté |
| Vampire à silhouette distincte des brigands | Grand et étroit (morphologie), désarmé, haut col dressé, mantelet et longue cape, œil rouge luisant |
| Zombies distincts des vivants | Dos voûté, tête pendante, un bras tendu et l'autre amaigri (posture durable, appliquée à toutes les animations), désarmés |
| Spectre plus spectral | Plus de jambes : le corps s'effile et flotte ; capuchon et lambeaux ; bras tendus ; œil luisant ; translucide |
| Loup funeste décharné | Modèle propre (`mv_loup_funeste`) : tronc et membres amaigris, tête lourde, côtes et échine à nu, pelage de cendre |
| Conflit des deux goules | L'extension d'exemple a sa « goule du Bief » sous son propre identifiant, sur le modèle du pack ; elle ne remplace plus la goule du jeu |
| Commandement d'une bande par un nécromancien | Vérifié en jeu sur une bande réelle de 70 : douze membres affichés, le premier est un nécromancien, un seul |
| Vérifier la page après publication | Voir ci-dessous |
Outils communs enrichis pour cela : parties du corps d'origine écartées, posture durable, matériaux luisants, dérivation
d'un modèle à squelette quelconque (le loup). Les packs orques, gobelins et trolls ressortent inchangés.
**Limite maintenue.** Le nécromancien « commande » par sa seule présence en tête de bande : l'effondrement des troupes à
sa mort et les tactiques restent à A38 et A39.

## Deux niveaux de validation par pack

- **V1 technique** : modèles intégrés, bestiaire, données, compatibilité, tests, fonctionnement en jeu.
- **V2 qualitative** : modèles distinctifs, animations spécifiques, comportements avancés, sons, équilibrage.
Les lots A07 à A10 sont en V1 livrée ; leur V2 est à planifier (colonne « V2 » du tableau de suivi).

## Cahier des charges reçu pour A11 — hommes-rats (à traiter à l'ouverture du lot)

Même architecture technique que les morts-vivants, intelligence collective opposée : couardise et opportunisme, clans et
domination, supériorité numérique, fuite fréquente, égouts et souterrains, commandement par la peur et l'intérêt,
embuscade et trahison. Bestiaire proposé (seize) : esclave, guerrier des clans, vermine de choc, coureur nocturne,
coureur d'égout, assassin, moine de la peste, encenseur à peste, technomage, prophète gris, seigneur de guerre, rat
géant, rat-ogre, maître de meute, tireur à longue distance, tireur de soutien. Principe : une société souterraine
vivante — patrouilles, travailleurs, réserves, rivalités de clans, raids nocturnes, réactions collectives à la peur.
Existant à auditer : le ratier des cryptes (un modèle), le rat-ogre du bestiaire, la faction « hommes_rats » de la
simulation et de la guerre souterraine, les cités des hommes-rats (A32).


## Vérification de la page après mise à jour (A10)

- **Fichiers servis.** La page sert 184 fichiers : les mêmes noms que le dépôt (184, hors licence de three.js). Empreintes
  comparées sur 56 d'entre eux, dont tous les paquets de modèles et tous les modules modifiés pendant ces lots :
  identiques. Un seul écart trouvé et corrigé : `pack-pnj.json`, resté à une ancienne version de 6 Mo.
- **Sans fichiers .glb.** Un serveur d'essai qui refuse les `.glb`, comme l'hébergement de la page, a servi le dépôt :
  seize créatures des quatre packs s'affichent toutes avec leur modèle, chargé depuis les paquets ; aucune erreur.
- **Dans la visionneuse réelle.** Les 184 fichiers ouverts dans la visionneuse de la page : le menu s'affiche, puis
  l'écran de création du personnage après « Nouvelle partie ». Le second clic (« Commencer ») n'a pas abouti dans
  l'outil de contrôle : le monde en trois dimensions n'a donc pas été vu dans la visionneuse elle-même.
- **Défaut relevé, hors de ce lot.** La visionneuse refuse `assets/ia/comprendre.bin` (erreur 415, type de fichier non
  admis). Ce sont les poids du modèle de compréhension du chantier B : sur la page, la saisie libre risque de ne pas
  disposer de son modèle. À signaler au chantier B ; non corrigé ici.


## Pack hommes-rats (A11) — V1

- **Audit.** Existant : un modèle (ratier des cryptes, Bestiaire des Landres, CC0 : museau, queue à trois os, griffes), le
  rat de la faune, trois créatures au bestiaire (guerrier, frondeur, rat-ogre : le même modèle teinté), la faction
  `hommes-rats` de la guerre souterraine et des réseaux, le rythme nocturne (`nuit.js`), le profil « fragile » du moteur
  tactique. Rien de tout cela n'est doublé : le pack enrichit ces sources.
- **Modèles.** `tools/generer-hommes-rats.mjs` tire quinze hommes-rats du même corps par les outils communs
  (`pack-modulaire.mjs` : morphologie, posture durable, pelages de clan, pièces d'équipement) et le rat géant du rat de la
  faune (`deriver`). Seize pièces d'équipement nouvelles dans la bibliothèque commune (épée, pique, hallebarde, targe,
  lames, fouet, long fusil, mitraille, encensoir, générateur, capuche, cornes, plastron, chaînes, guenilles) et une
  matière luisante, `malepierre`. La correspondance des matériaux d'origine (`matiereCommune`) est désormais partagée avec
  le pack morts-vivants. L'ancien `assets/models/ratier_des_cryptes.glb` est retiré des modèles servis ; la source reste
  dans `assets/packs/hommes-rats-source/`.
- **Données.** `src/hommes-rats.js` (pur) : seize archétypes (rôle, clan, priorité, habitats, cycle, combat avec
  couardise et seuil de nombre, sens, place dans la société), six clans et leurs rivaux, hiérarchie « peur et intérêt ».
- **Ce que le jeu en lit.** (1) Le cycle : portée de détection réduite le jour en surface, entière la nuit, jamais
  « terré » sous terre. (2) La couardise : `combat-ia.js` prend le sang-froid d'un homme-rat dans sa fiche au lieu de la
  valeur unique des « fragiles » — l'esclave rompt le premier, la vermine tient, moine et encenseur ne fuient pas. Le
  rat commun se bat désormais aux côtés des hommes-rats. Aucune formule du moteur n'est modifiée.
  (3) Le bestiaire : douze créatures nouvelles, quatre reprises ; le frondeur devient le coureur nocturne (même
  identifiant, sauvegardes intactes). (4) Les boyaux des fouisseurs (donjons à deux niveaux) : esclave, coureur d'égout et vermine au second niveau
  seulement ; le premier niveau, celui des sauvegardes en cours, ne change pas. Les égouts sous les quais n'ont qu'un
  niveau : inchangés.
- **Paquets de modèles.** Les créatures sont réparties en deux fichiers (`pack-creatures.json` : peaux-vertes et grands ;
  `pack-creatures2.json` : morts-vivants, hommes-rats et suivants) pour rester sous la taille admise par fichier.
- **Enregistré, non développé** (lots destinataires) : société souterraine vivante, patrouilles, travailleurs, réserves
  (A32, A33) ; égouts comme habitat (A29) ; surnombre, fuite collective, réaction à la peur (A38) ; embuscade, trahison,
  commandement de l'arrière, maître de meute et bêtes lâchées (A39) ; rivalités de clans et raids nocturnes (simulation,
  A41) ; ce que les habitants en savent ou en nient (chantier B).
- **Limites.** Une seule base anatomique : les silhouettes diffèrent par la carrure, la posture et l'équipement, pas par
  le maillage. Oreilles rondes et jambes seulement fléchies : la base digitigrade demandée reste à faire (V2). La liste
  de bande de surface et son meneur (`BAND`, `MENEUR`) sont prêtes mais sans emploi tant que la simulation ne produit
  pas de groupe d'hommes-rats en surface : non vérifié en jeu.


## Cahier des charges reçu — météo locale (réparti sur A01, A02, A03, A35, A67 et B05 ; pas de chantier nouveau)

**Principe.** Le temps dépend de l'endroit, du relief, de l'altitude, de la saison et de l'heure ; la province n'a pas
partout le même temps. Il évolue progressivement : on voit un orage approcher, on quitte une vallée brumeuse, on atteint
la neige en montant. Pas de tirage indépendant à chaque parcelle. Le brouillard météorologique reste distinct du
brouillard technique du rendu. Valeurs d'équilibrage fictives, non un modèle validé. **Enrichir le gestionnaire
existant, ne pas en créer un second.**

**Audit de l'existant (`src/weather.js`, lu par `game.js`).** Six temps (clair, couvert, brume, pluie, orage, neige) ;
tirage pondéré par saison et par milieu (marais, forêt, collines, plaine, est de la province) ; manteau de neige ;
ciel, lunes, précipitations. Manques au regard du cahier des charges : le tirage est indépendant par case de 15 km et
par tranche de 4 h (ni front qui se déplace, ni transition) ; ni altitude, ni température, ni heure (brume du matin,
gelée) ; pas de « partiellement nuageux » ni de grésil ; vallée, bord de rivière, ville, montagne et souterrain non
distingués ; phénomènes localisés absents ; conséquences limitées à ce que lisent déjà bivouac, déplacement et rendu.

**Milieux.** Plaine : vent, pluie, couvert, orages. Vallée : brouillard matinal, humidité, inversion. Forêt : humidité,
vent atténué, ombre, brume. Marécage : brouillard fréquent. Collines : vent, averses, brouillard sur les hauteurs.
Montagne : neige, gel, vents violents, orages. Haute montagne : blizzard, neige persistante. Bord de rivière : brume
matinale, crue. Ville : vent atténué, boue, un peu plus chaud. Souterrain : température stable, humidité, courants d'air.

**Saisons, basses terres (printemps / été / automne / hiver, en %).** Ensoleillé 22 / 38 / 16 / 12 ; partiellement
nuageux 25 / 23 / 20 / 18 ; couvert 20 / 15 / 25 / 25 ; pluie 23 / 12 / 23 / 12 ; orage 5 / 10 / 4 / 1 ; brouillard
3 / 2 / 10 / 8 ; neige ou grésil 2 / 0 / 2 / 24.

**Températures de plaine (jour ; nuit).** Printemps 8 à 18 °C ; 0 à 9. Été 18 à 30 ; 10 à 18. Automne 5 à 16 ; −2 à 8.
Hiver −5 à 6 ; −12 à 0. Environ −0,6 °C par 100 m d'altitude, avec variations locales.

**Phénomènes localisés.** Gelées matinales, rosée, brouillard de vallée, neige et congères, grêle, canicule, sécheresse,
crues et inondations, tempêtes, verglas, avalanches, phénomènes surnaturels rares liés aux événements magiques.

**Trois niveaux de calcul.** Climat régional (100 à 200 km : tendances saisonnières) ; front (20 à 80 km : déplacement
des perturbations) ; microclimat (0,5 à 5 km : altitude, forêt, rivière, exposition).

**Conséquences, par système.** Déplacement (boue, neige, glissades) ; fatigue (chaleur, froid, vent) ; bivouac (sommeil,
protection) ; combat (visibilité, tirs, mobilité) ; agriculture (rendement, sécheresse, gelées) ; transport (routes
impraticables, retards) ; faune (migration, abris) ; hordes (itinéraires, repos) ; PNJ (vêtements, abri) ; dialogue
(prévisions empiriques, selon l'expérience et l'horizon de chacun) ; rendu (nuages, pluie, neige, brouillard, état du sol).

**Répartition.** Socle commun (dans `weather.js` : fronts, altitude, température, heure, milieux) à poser avec le premier
complément. A01 : météo et confort du bivouac. A02 : influence sur les déplacements. A03 : variations jour et nuit.
A35 : terrain et conditions en combat. A67 : rendu et optimisation. B05 (autre discussion) : savoir météorologique et
réactions des PNJ. Agriculture, transport, faune et hordes : à rattacher aux lots qui portent ces systèmes.


## Météo locale — socle et compléments A01 à A03 (V1)

- **Un seul gestionnaire.** Tout est dans `src/weather.js`, enrichi : aucun second moteur. `ATMOSPHERE` est la seule
  table de réglages (échelles, parts par saison, températures, milieux, Sylvanie, brouillard, surnaturel, sous-sol).
- **Service commun, sans état.** `meteoA(time, gx, gz, { biome, alt, ville, riviere, vallee })` donne le temps en tout
  point et à tout instant : le monde a une météo là où le joueur n'est pas, rien n'est à simuler ni à sauvegarder, et une
  partie rechargée retrouve exactement son ciel. `weatherAt` (signature d'origine, lue par le rendu et le jeu) s'appuie
  dessus et garde ses champs (`type`, `label`, `grey`, `fog`, `light`, `fall`, `flash`, `snow`, `season`, `land`).
- **Trois niveaux.** Climat régional (170 km, quatre jours) ; fronts (55 km, 22 km/h vers l'est-nord-est, vingt heures de
  vie) ; microclimat (9 km, six heures, plus altitude, milieu, eau, heure). Les cases de 15 km tirées au sort sont
  remplacées par des champs continus : deux lieux voisins ont des temps voisins, et l'on passe du clair à l'orage par
  degrés (clair, ciel partagé, couvert, pluie, orage).
- **Paramètres rendus.** Température, humidité, pression (indice), vent (force, cap, Beaufort), nébulosité,
  précipitations, brouillard, visibilité, enneigement, gel, phénomènes localisés (gel, gelée matinale, rosée, verglas,
  grêle, canicule, tempête, congères, blizzard, risque d'avalanche, brouillard de vallée), surnaturel rare (environ 0,5 %
  du temps, 4 % en Sylvanie). Deux temps nouveaux : ciel partagé et grésil. Crue, inondation et sécheresse se lisent à la
  demande (`risquesDuLieu`, `cumulPluie`), car elles demandent l'historique des pluies.
- **Sous terre.** `meteoSouterraine` : pas de ciel ; température stable, air humide, courants d'air près de la surface,
  eaux montantes après de longues pluies.
- **Interfaces préparées, non branchées.** `effetsMeteo(w)` : une table de coefficients (pluie, froid, chaleur, vent,
  boue, neige, glissant, visibilité, ouïe, tir, allure, traces, abri recherché). `SENSIBILITES` : ce qu'une espèce ou une
  faction fait du temps. Destinataires : A35 (combat : visibilité, tir, mobilité), A38–A41 (créatures, hordes), A67
  (rendu : nuages, état du sol), transport, agriculture et faune à leurs lots, B05 (savoir et réactions des PNJ).
- **Branché dans ce lot.** A01, bivouac : pluie, froid, vent, humidité et gel de la nuit viennent du temps réel du lieu
  (il peut geler une nuit de printemps, faire doux un jour d'hiver). A02, déplacements : neige au sol ou qui tombe,
  voies de terre boueuses sous forte pluie ; fatigue : pluie, froid, et désormais chaleur et grand vent. A03, jour et
  nuit : cycle de température (creux vers 3 h, plus chaud vers 15 h), brume du matin, gelée et rosée ; l'heure affichée
  donne la température. Le temps du joueur tient compte de son altitude, de la ville et de l'eau proche.
- **Mesures** (`tools/test-meteo.mjs`, 13 tests). Front retrouvé 30 km sous le vent avec son retard ; écart moyen de
  perturbation inférieur à 0,03 à 1 km ; pas de saut de deux classes en dix minutes ; 0,65 °C par 100 m ; parts par
  saison à 7 points du tableau en plaine ; coût d'une lecture : environ 3 µs (mille groupes relus : 3 ms).
- **Écarts au cahier des charges, assumés.** Le brouillard de plaine est plus rare que le tableau en automne (environ
  5 % pour 10 %). L'enneigement est une estimation (saison, chute en cours, altitude), non une accumulation suivie de
  fonte : une vraie accumulation demanderait un état. Le littoral, le désert et les Terres du Chaos n'existent pas dans
  la province : non traités. Rien ne ralentit encore voyageurs, convois ou bandes hors du joueur : le service le
  permet, le branchement revient aux lots de transport et de populations.

## Paquets de modèles par famille

`tools/pack-models.mjs` répartit les modèles selon une table de familles (`FAMILLES`, seule source) : décor (16,4 Mo),
peaux-vertes (16,7), morts-vivants (10,3), hommes-rats (8,6), brigands et aventuriers (5,9), hommes-bêtes et démons
(2,1), montures, habitants, faune et roches, végétation. Limite visée par fichier : 24 Mo (l'hébergement en admet 32) ;
une famille plus lourde est coupée en tranches. La liste est écrite dans `assets/models/paquets.json`, que lit
`src/models.js` : ajouter une famille ne demande plus de toucher au chargeur. Les identifiants des modèles ne changent
pas : bestiaire, extensions et sauvegardes ne voient aucune différence.


## Pack hommes-bêtes (A12) — V1

- **Audit.** Existant : un modèle (cornu des Landres), une créature (`ungor`, affichée « Homme-bête »), la faction
  `hommes_betes` (groupes de surface en forêt, rythme nocturne, préférences de raid), deux listes de bande tenues en
  double (`game.js` et `terrain.js`), des ungors dans les cavernes et sanctuaires. Rien n'est doublé ; la composition
  d'une harde n'a plus qu'une source (`HARDE_TYPE` dans `src/hommes-betes.js`, lue par les deux).
- **Neuf bases anatomiques** (`tools/generer-hommes-betes.mjs`). Caprin léger, caprin massif, bovin, cyclope, quatre
  bras : le cornu, jambes brisées en arrière (appui sur le sabot), sabots fendus, cornes propres à chaque rang, carrures
  données en valeurs absolues. Hybride quadrupède : le cheval de voyage, encolure ôtée, buste dressé au poitrail,
  animations d'attaque, de blessure et de mort ajoutées. Canidé et suidé mutants : loup et sanglier de la faune,
  déformés et hérissés. Humanoïde ailé : l'éclaireuse désarmée, décharnée, ailée, serres aux mains et aux pieds.
- **Outils communs enrichis** (`pack-modulaire.mjs`) : ancrages des pieds et des bras ; échelle d'une pièce selon l'os
  qui la porte ; décalage et rotation d'os, et animations ajoutées, pour les modèles dérivés ; dix-sept pièces nouvelles.
- **Données** (`src/hommes-betes.js`, pur) : seize archétypes avec les tableaux du cahier des charges (agressivité,
  moral, tactique, sens, emploi du temps de huit tranches, habitats, besoins), hiérarchie, six habitats, sept
  ressources, douze événements, sensibilité à la météo.
- **Implémenté et observé en jeu.** Bestiaire (seize créatures) ; emploi du temps et météo sur la portée de détection
  (`porteeHommeBete`, avec `effetsMeteo`) ; moral lu par le moteur tactique existant (l'ungor rompt, le bestigor tient) ;
  hardes de la simulation composées des nouveaux types et menées par un wargor ; tir, sort, corps à corps, mort.
- **Implémenté, non observé en jeu.** L'effet de la météo sur la portée (vérifié par test, pas par une scène).
- **Enregistré pour un futur lot, sans effet.** Embuscade, instinct primal, frénésie, domination, rupture de harde,
  harcèlement, poursuite, charge (A38, A39) ; ressources, migrations, fusion et division des hardes, événements (A41) ;
  habitats modulaires, pierres des hardes (A28) ; ce que les habitants en savent (chantier B).
- **Paquets.** Famille `hommes-betes` (`hb_`) ; la famille des démons garde ses trois modèles ; l'ancien
  `cornu_des_landres.glb` est retiré des modèles servis, sa source reste dans `assets/packs/hommes-betes-source/`.


## Compléments de clôture A12

- **Empreintes.** Les 196 fichiers servis par la page ont la même empreinte SHA-256 que l'état du dépôt envoyé.
- **Rencontres employant `ungor`.** Trois emplois : les cavernes, les sanctuaires occultes, les rôdeurs des bois et des
  collines. L'ancien « homme-bête » (30 points de vie, 4 à 10 de dégâts, armure 1) y est remplacé par le gor (32, 5 à
  11, armure 1) : même rang, même poids, difficulté conservée. L'identifiant `ungor` reste au bestiaire : une sauvegarde
  qui en contient se relit ; il ne paraît plus que dans les hardes.
- **Seigneur des bêtes.** `meneurDeHarde(effectif)` : un wargor dès dix têtes, un seigneur des bêtes dès trente.
- **Habitats des quatre absents.** Razorgor : dernier rang d'une grande harde, et monstre errant. Cygor (hauteurs) et
  ghorgon (forêt) : monstres errants, seuls, rares, uniquement là où la simulation donne le pays aux hommes-bêtes
  (`monstreErrant` : une parcelle de 96 m sur deux cents dans un secteur tenu à moitié ; six razorgors pour un ghorgon
  en forêt, trois pour deux cygors sur les hauteurs). Seigneur minotaure : chef d'une caverne sur trois, avec des
  minotaures au second niveau. **Reporté** : repaires construits, pierres des hardes, campements propres (A28).
- **Cycle et météo en jeu.** Mesurés sur quatre familles (caprin, canidé, bovin, ailé) et deux temps (forte pluie,
  tempête), au temps réel du lieu trouvé dans le calendrier, sans temps imposé.

- **Empreintes après les compléments.** Quatre fichiers renvoyés (`donjons.js`, `game.js`, `hommes-betes.js`,
  `terrain.js`) : empreintes servies identiques au dépôt ; les 192 autres n'ont pas changé depuis la comparaison complète.

## A13 — Pack démons : audit d'ouverture

- **Modèles.** Trois, du Bestiaire des Landres v0.1 (CC0), sur le squelette commun de seize os (sans queue) :
  faucheuse de velours (2,29 m), oracle des éclats (2,59 m), forgeron des cendres (2,65 m). Animations : repos, marche,
  attaque, blessure ; ni mort, ni sort, ni tir.
- **Bestiaire.** Trois créatures marquées `demon` : faucheuse (corps à corps), oracle (tir à 16 m), forgeron (chef,
  26 Blessures). Ces noms et ces formes sont propres au projet.
- **Ce que le jeu fait déjà d'un démon.** Faction tactique « demons » (`combat-ia.js`) ; infatigable (`fatigue.js`) ;
  dégâts doublés ou triplés par les sorts sacrés (`game.js`) ; famille de magie « Pactes infernaux » annoncée comme
  future (`magie-catalogue.js`) ; la faucheuse rôde dans les marais et tient le fond des sanctuaires occultes.
- **Ce qui manque.** Aucune faction de démons dans la simulation des populations (ni groupes, ni territoire, ni
  rythme) ; aucun habitat propre ; pas d'archétypes ni de hiérarchie ; pas d'instabilité ni de bannissement.
- **Outils prêts.** `pack-modulaire.mjs` (morphologie, posture, pièces, animations ajoutées, matière luisante),
  famille de paquets `demons` déjà séparée, météo surnaturelle disponible (`meteoA().magie`) pour y lier leur venue.
- **En attente.** Le cahier des charges du lot (bestiaire, comportement, liens avec la magie et la météo surnaturelle).


## Pack démons du Chaos (A13) — V1

- **Les trois d'origine.** Faucheuse de velours, oracle des éclats, forgeron des cendres : identifiants, maillages et
  couleurs inchangés ; une animation de bannissement leur est ajoutée. Affiliation : Chaos indivis, avec un penchant
  noté (Slaanesh, Tzeentch, Khorne) d'après leur allure. Ils servent de corps aux autres.
- **Vingt-quatre modèles, dix bases** (`tools/generer-demons.mjs`). Cornus de Khorne et putréfiés de Nurgle : le
  forgeron ; élancés de Slaanesh : la faucheuse ; mutants de Tzeentch : l'oracle (tête effacée, gueule au ventre,
  bras trop longs, incendiaire sans jambes). Bêtes de chasse, bête amorphe et volants : loup, lynx, ours, sanglier.
  Montures : bœuf et cheval de selle, cavalier posé sur le dos. Démons majeurs : ailes et hache ; bec, ailes et bâton ;
  ventre et bois ; quatre bras.
- **Outils communs enrichis** (`pack-modulaire.mjs`) : carrures absolues, échelle des pièces et emprise désormais
  partagées avec le pack hommes-bêtes (modèles de ce pack inchangés) ; pelage repeint sommet par sommet ; chute de la
  racine pour une mort sur un modèle dérivé ; cinq pièces nouvelles.
- **Données** (`src/demons.js`, pur) : cinq affiliations (domaine, cycle, capacités, rivaux, milieu), vingt-quatre
  archétypes aux sens individualisés, hiérarchie, huit habitats, sept ressources, quinze événements, chaîne de la
  simulation à venir, prototype d'instabilité.
- **Implémenté.** Bestiaire (vingt et une créatures nouvelles) ; tout ce qui est marqué `demon` ne se fatigue plus
  (avant, seuls les noms contenant « demon » : les trois d'origine se fatiguaient) ; moral lu par le moteur tactique ;
  portée de détection selon le cycle de la puissance, renforcée par le temps surnaturel du gestionnaire météo ;
  venue des démons dans les poches de magie (`ecology.magie` → `manifestationSauvage`), par la puissance qu'appelle le
  milieu (marais : Nurgle ; hauteurs : Khorne ; forêt : Tzeentch ; plaine : Slaanesh), un démon majeur pour
  vingt-cinq venues dans une poche forte ; sanctuaires occultes peuplés de démons mineurs au second niveau, un héraut
  au fond d'un sur deux ; portepeste au dernier rang des rôdeurs des marais.
- **Pas de faction dans la simulation des populations** : c'est voulu. Leur présence dépend du temps surnaturel, non
  d'un effectif qui croît ; les territoires corrompus, les ancrages et les failles sont au lot A41.
- **Paquets.** Famille `demons` (`dm_`, 24 modèles) ; les trois anciens fichiers sont retirés des modèles servis,
  leurs sources restent dans `assets/packs/demons-source/`.
- **Fichiers servis après mise à jour.** 198 fichiers ; les neuf fichiers modifiés ou ajoutés par ce lot ont, sur la page, la
  même empreinte SHA-256 que le dépôt ; les 189 autres n'ont pas changé depuis la comparaison complète d'A12. Servi sans
  fichiers `.glb`, le jeu charge les démons essayés depuis leur paquet. Rendu 3D de la page : non validé.


## A14 — Soldats impériaux, patrouilles, cavalerie et alertes (V1)

- **Audit.** Existaient : huit soldats (générateur paramétrique `tools/generer-soldats.mjs`, modèles originaux), des
  garnisons par secteur tenues par la simulation (grand livre des recrues et des morts), des patrouilles déjà détachées de
  leur garnison et rendues au retour, des armées envoyées par le commandement (poids figés), des gardes en ville, des
  cavaliers et des attelages (`montures-rendu.js`). Aucun soldat n'était tiré au hasard par parcelle : les rencontres du
  terrain excluent l'Empire. Rien n'est doublé ; tout ce qui suit enrichit ces sources.
- **Ce qui ne respectait pas le complément « patrouilles »** : le départ se décidait par tirage (une garnison de douze
  hommes sortait ou non selon un hasard du jour), sans mission, sans priorité des chemins, sans type ni rayon, sans
  part de garde ni de réserve, sans cavalerie ni météo. C'est remplacé.
- **Pack.** Trente-deux archétypes : les huit anciens, inchangés, et vingt-quatre nouveaux. Uniformes : deux couleurs
  de province en paramètre du générateur (dix provinces, Stirland par défaut). `src/empire.js` : grades, institutions,
  dix emplois du temps, profils de combat et sens individualisés, besoins, formations, hiérarchie, groupes,
  infrastructures, logistique, machines, événements, relations, service selon la météo.
- **Règles** (`src/garnisons.js`, pur, tables remplaçables pour d'autres factions organisées) : répartition garde,
  repos, réserve, patrouille ; défense minimale ; priorité des chemins ; cinq types de sortie (effectif, rayon, durée) ;
  compositions, commandant en tête, aucun spécialiste d'office ; vitesses à pied et monté par terrain ; chaîne d'alerte
  (témoin, transmission, réception, mobilisation, trajet) ; sept niveaux d'urgence ; partage des moyens.
- **Simulation** (`populations.js`). Chaque jour, chaque garnison forme ses sorties avec ce qu'elle a vraiment : les
  hommes et les chevaux quittent la garnison au départ, y reviennent au retour, moins les pertes. Une garnison de moins
  de six hommes ne sort pas. Tempête : seules les rondes essentielles. Alerte élevée ou siège : tout le monde aux murs.
  Les raids de la simulation deviennent des incidents ; sans témoin ou sans garnison à portée, ils restent inconnus ;
  sinon la réserve part, à cheval si l'écurie le permet, et peut arriver trop tard. Anciennes sauvegardes : les
  patrouilles d'avant rentrent, les écuries sont déduites des lieux une fois.
- **Mesures.** 197 garnisons, 3 673 hommes ; un jour ordinaire : environ 170 sorties, 19 % des hommes dehors, de 3 à
  8 sorties montées. Sur 120 jours simulés loin du joueur : 60 incidents consignés, 29 restés inconnus, 10 secourus,
  21 où les secours sont arrivés trop tard.
- **En jeu.** Une sortie se montre telle que sa garnison l'a formée (composition, commandant en tête, à cheval si elle
  est montée), seulement pendant ses heures de service, sur sa route ; elle est neutre envers le joueur.
- **Écarts assumés.** La simulation avance au jour : une sortie part et rentre dans la journée, les escortes et
  expéditions de plusieurs jours restent les armées du commandement existant. Les garnisons sont tenues par secteur
  (chef-lieu), pas lieu par lieu ; les plafonds par type de lieu sont des bornes de contrôle. Les montures sont comptées,
  pas suivies une à une. Cor, cloche et feu d'alarme sont calculables mais la simulation n'emploie que le messager.

Suspendu (B08) : la lecture commune des événements est le réseau des nouvelles ; inventaire dans `docs/lecture-evenements.md`, aucun code.

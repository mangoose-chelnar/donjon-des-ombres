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
| Sauvegardes | Trois stockages, 28 clés de `G.flags`, états provisoires | forte | 2 |
| Populations et effectifs | Quatre comptes d'habitants, trois comptes de combattants | forte | 2 |
| PNJ | Cinq fabriques d'habitants, cinq listes de noms | forte | 3 |
| Localités et sites | Cinq registres de lieux sans index commun | moyenne | 3 |
| Souterrains | Trois générateurs de plans, deux systèmes de morts | moyenne | 4 |
| Intérieurs | Quatre générateurs | moyenne | 4 |
| Bâtiments | Six fabriques de pièces, deux palettes | moyenne | 4 |
| Routes | Graphe de surface, chemins ruraux, réseau souterrain séparés | moyenne | 5 |
| Bestiaire | Catalogue unique, mais listes de bandes ailleurs | faible | 5 |
| Combat | Escarmouche dans `game.js`, formations dans `batailles.js` | forte | 6 |
| Dialogues | Moteur commun, mais textes de service hors moteur | moyenne | au fil de l'eau |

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

## 3. Sauvegardes

**Constat.** Trois stockages : `localStorage` (partie, copie précédente, populations),
IndexedDB (`stockage.js`, registres découpés par localité), disque du serveur local
(`/__sauvegarde/populations`). `SAVE_VERSION = 4`, une migration (`MIGRATIONS[3]`).
`G.flags` porte 28 clés : `dyn`, `bivouac`, `donjons`, `dead`, `lieuxRemarquables`,
`sitesRuraux`, `rurauxObserves`, `ruralInteriors`, `guerreActions`, `guerreCache`,
`dangersSouterrains`, `abris`, `alerts`, `foyersEco` (ancien format), etc. La guerre
souterraine vit dans l'état des populations, avec un état provisoire (`guerreCache`) quand
celui-ci n'est pas chargé — défaut rencontré puis corrigé (chargement sous terre).

**Cible.** Un état versionné décrit par un schéma : qui écrit quelle clé, dans quel stockage,
avec quelle migration ; aucun état provisoire reconstruit à vide.

**Travaux.**
- Écrire le schéma (`docs/` + `tools/verifier-sauvegarde.mjs` : clés inconnues, clés orphelines).
- Supprimer `foyersEco` après migration vers `dyn`.
- Supprimer `guerreCache` une fois la province toujours chargée avant la zone.
- Étendre `tools/reprise-sauvegarde.mjs` : une sauvegarde prise sous terre, une avec bivouac
  et blessures.

## 4. Populations et effectifs

**Constat.** Habitants : `s.pop` (données de la province), `gamePop(s)` (échelle de jeu),
`t.pop` (économie, modifiée par la démographie), registre des dynasties (personnes réelles
des lieux connus). Combattants : `populations.js` / `strategie/monde.js` (hordes, camps,
patrouilles), `guerre-souterraine.js` (garnisons par emplacements), `batailles.js`
(formations), `defense-localites.js`. Les garnisons souterraines ne sortent pas du même
registre que les hordes de surface.

**Cible.** Une source d'effectifs par camp et par lieu ; les modules (hordes, garnisons,
batailles, défense) y prennent et y rendent leurs troupes.

**Travaux.**
- Tableau de correspondance des quatre comptes d'habitants et test d'écart (lot 2).
- Rattacher les garnisons souterraines au grand livre des populations (`ledger`) — à lire :
  `strategie/monde.js` gère déjà `raidSouterrain` et `signalSouterrain`.

## 5. PNJ

**Constat.** Cinq fabriques : foyers et registre (`foyers.js`, `dynasties.js`), postes publics
(`metiers.js` `fonctionsPubliques`), tenanciers et gardes (`province.js`, 8 rôles),
habitants des sites ruraux (`sites-ruraux.js` `pnjRural`), habitants des cités souterraines
(`cites-souterraines.js`). Cinq listes de noms : `foyers.js`, `dynasties.js`, `metiers.js`,
`province.js`, `sites-ruraux.js`. Apparence : `personnages.js` + `apparence.js` pour tous
ceux que `habiller` traite ; à lire pour les PNJ ruraux et des cités. Comportement :
`people.js` pour les bourgs, `sites-ruraux-vie.js` pour les sites.

**Cible.** Une identité commune (identifiant stable, nom, peuple, fonction), une apparence
commune (`apparenceDe`), un emploi du temps commun paramétré par la fonction.

**Travaux.**
- Module `src/noms.js` unique. Attention : les noms sont tirés par hachage dans ces listes ;
  fusionner change les noms affichés des PNJ non enregistrés. À faire avec migration.
- Faire passer `pnjRural` et les PNJ des cités par `habiller` et `METIERS`.
- Bouvier et porcher : fonctions à ajouter à `METIERS` (aujourd'hui seulement dans les
  recettes rurales).

## 6. Localités et sites isolés

**Constat.** Cinq registres : localités (`content/stirland-localites.js`, `DB.province`),
sites ruraux (1 671+ sites, `sites-ruraux.js`), lieux remarquables (`lieux-remarquables.js`),
cités souterraines (`cites-souterraines.js`), camps et sites de campagne (`populations.js`).
Chacun a sa recherche (`settlement`, `siteRural`, `lieuRemarquable`, `citeSouterraine`,
`sitesIn`) et son test d'emprise ; `terrain.js` les interroge un par un (c'est ce cumul qui
a empêché le bétail d'apparaître).

**Cible.** Un registre territorial : identifiant, type, position, rayon d'emprise, parent ;
une seule recherche spatiale et un seul test d'emprise.

**Travaux.** `src/territoire.js` en façade au-dessus des cinq registres (sans les fusionner),
puis remplacement progressif des tests d'emprise de `terrain.js`.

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

## 10. Routes et chemins

**Constat.** Graphe de surface dans `province.js` (`routes`, `journey`, diligences, bateaux),
arêtes de l'économie (`economie.js`), chemins ruraux (`cheminsRuraux`), réseau souterrain
(`RESEAUX`, `GRAPHE_SOUTERRAIN`), tracé au sol dans `terrain.js`, recherche de chemin
tactique à part (`terrain-tactique.js`, légitime).

**Cible.** Un graphe de circulation de référence (surface, chemins, souterrain) ; l'économie,
les convois, les voyages et la guerre le lisent.

**Travaux.** Vérifier que les arêtes de l'économie sont celles de `province.js` (à lire), y
rattacher les chemins ruraux, puis les seuils souterrains.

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

**Cible.** Une source de connaissances alimentée par les autres systèmes ; les services
restent des actions, mais ce qu'ils disent vient de la même source.

**Travaux.** Faire lire `rumeurAuberge` et les nouvelles d'étal dans `dialogue-nouvelles.js`.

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

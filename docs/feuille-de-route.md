# Stirland — feuille de route commune : tableau de suivi

Cible : version jouable 1.0.0. Feuille de route reçue le 01/01/2027 (106 lots : A01–A70 moteur, assets, gameplay ;
B01–B36 dialogue et IA maître du jeu). Ce fichier est le tableau de suivi commun : une ligne par lot **audité**.
Les lots absents du tableau sont « À AUDITER » : leur état n'a pas été contrôlé dans le code.

Statuts : FAIT (intégré et vérifié) · PARTIEL · À FAIRE · BLOQUÉ · À AUDITER.
Règles : un seul lot actif par chantier ; auditer avant de développer ; une seule source par donnée ; détail près du
joueur, agrégat ailleurs ; fin de lot = tests ciblés, suite globale, essai en jeu, sauvegarde relue, documentation.

## Chantier A

| ID | Lot | Statut | Branche | Tests | Reste à faire / limites |
| --- | --- | --- | --- | --- | --- |
| A01 | Tours de garde, matériel de bivouac | FAIT | main | `test-nuit` N06, N07, N10, N11 ; essai en jeu (11 nuits : collines, forêt claire, marais ; clair, pluie, orage, hiver ; avec et sans matériel) | Gardes à plusieurs vérifiées par les tests de règles seulement (la partie neuve n'a qu'un personnage). Pas de terrain « montagne » ni « plaine » trouvé autour des trois lieux essayés. |
| A02 | Repos nocturne des voyageurs, patrouilles, caravanes | FAIT | main | `test-nuit` N12 ; essais en jeu : convois et patrouilles immobiles la nuit et retrouvés au matin, bandes nocturnes mesurées à minuit, voyageurs hébergés puis repartis, camp visible | La reprise des voyageurs au matin ne survit ni à une sauvegarde ni à un changement de zone. |
| A03 | Éclairage nocturne, auberges, relèves du guet | FAIT | main | `test-nuit` N01, N04, N09, N14, N15 ; essais en jeu à Wurtbad : guet, fenêtres, salle d'auberge à quatre heures, logis et postes des gens de la nuit | Clients debout ; mêmes habitués dans toutes les auberges d'une ville ; pas d'intérieur pour la maison à la lanterne. |
| A04 | Convois attaquables, secourables, escortables | FAIT | main | `test-convois-joueur` (8), `test-transport` ; essai en jeu : dialogue, escorte acceptée, attaque, secours, pillage, réputation, bilan des stocks | Paiement à la livraison et attraction des bandes vérifiés par les tests seulement. Détournement, combat réel contre l'escorte et convois militaires : non faits (voir `consolidation-v1.md`). |
| A05 | Fatigue en combat tactique | FAIT | main | `test-fatigue-combat` (6) ; essai en jeu en vue ordinaire et en vue tactique | L'IA tactique ignore l'essoufflement ; pas d'ordre « reprendre son souffle » ; les déplacements tactiques ne coûtent pas de souffle. |
| A06 | Audit sauvegardes, performances, doublons | FAIT | main | Essais en jeu : relecture en surface et sous terre, trente jours rattrapés, tailles de sauvegarde aux jours 3 et 31, images par seconde dans six types de lieux ; `reprise-sauvegarde` ; suite globale | Audit fait, trois points ouverts : stockage local à environ 3 Mo au jour 31 (limite habituelle vers 5 Mo) — à traiter avant A69 ; dix-huit noms exportés homonymes non contrôlés un à un ; aucune mesure sur carte graphique. |
| A07 | Pack orques | FAIT | main | `test-pack-orques` (7) ; essai en jeu : sept modèles à l'échelle, tir et sort à distance, mort ; rendus des poses | Compositions fixes (pas de tirage de modules en jeu) ; pas de niveau de détail réduit ; pas de sort propre au chaman (A43) ; non vu sur carte graphique. |
| A08 | Pack gobelins | FAIT | main | `test-pack-gobelins` (8), `test-pack-orques` (7) ; essai en jeu : douze modèles à l'échelle, tirs et sort à distance, mort ; rendus des poses | Compositions fixes ; pas de niveau de détail réduit ; pas de sort propre au chaman (A43) ; donjons et souterrains n'emploient pas encore les nouveaux types ; non vu sur carte graphique. |
| A09 | Pack trolls, ogres, géants | PARTIEL | main | idem | Trois trolls. Aucun ogre, aucun géant. |
| A10 | Pack morts-vivants | PARTIEL | main | idem | Neuf squelettes, une goule. Aucun zombie ni revenant distinct. |
| A11 | Pack hommes-rats | À FAIRE | | idem | Aucun modèle trouvé (seulement le rat animal). |
| A12 | Pack hommes-bêtes | À FAIRE | | idem | Aucun modèle trouvé. |
| A13 | Pack démons | À FAIRE | | idem | Aucun modèle trouvé. |
| A14 | Pack soldats impériaux | PARTIEL | main | idem | Garde, milicien, chevalier. Manquent cavalerie et officiers ; pas de garde de caravane au bestiaire (voir A04). |
| A40 | Campements ennemis : guetteurs, rondes, relèves | PARTIEL | main | `test-camp-brigands` | Rôles et alerte faits ; rondes, relèves, défense organisée, embuscades en attente du chantier tactique. |
| A54 | Compétences de voyage et de survie | PARTIEL | main | `test-transport`, `test-deplacement` | Équitation, orientation, survie, dressage, marchandage branchés ; Commandement non utilisé. |
| A59 | Deck de bivouac enrichi | PARTIEL | main | `test-bivouac` | Cartes de voyage, de montures et de matériel (33 cartes) ; cartes de métiers à auditer. |

## Chantier B

Non audité depuis cette session (lots livrés par une autre session sur la même branche : IA de parole V2, lots 1 à 4).

| ID | Lot | Statut | Branche | Tests | Reste à faire / limites |
| --- | --- | --- | --- | --- | --- |
| B01 | Consolidation des dialogues | FAIT (en revue) | PR 12 | `banc:dialogues`, suites de dialogue | Textes d'étal et guérisseurs hors moteur ; pas de sujet « loger pour la nuit ». |
| B02 | Compétences et carrières dans les dialogues | FAIT (en revue) | PR 13 | `test:competences-dialogue`, `test-social` | Règles d'assistance, de blessures et d'interprète validées le 01/01/2027. |
| B03 | Mémoire, engagements et relations (0.0.73) | VALIDÉ (PR ouverte) | PR 14 | `test:memoire-relations` (B03.11), `test-social`, `test-missions` | Hébergement et aide matérielle non proposés (pas de stock réel à lire) ; voir `docs/b03-memoire-relations.md`. |
| B04 | Dialogues selon métier, peuple et rang (0.0.74) | VALIDÉ (PR ouverte) | PR 15 | `test:voix-pnj`, `banc:dialogues` | Héros sans sexe enregistré (adresse au masculin) ; voir `docs/b04-voix-pnj.md`. |
| B05 | Réactions aux événements du monde (0.0.75) | VALIDÉ (PR ouverte) | PR 16 | `test:reactions-monde`, `banc:dialogues` | Décisions politiques non simulées (dépendance documentée) ; voir `docs/b05-reactions-monde.md`. |
| B06 | Ce que le PNJ sait et accepte de révéler (0.0.76) | VALIDÉ (PR ouverte) | PR 17 | `test:savoir-pnj` | Camps et bandes d'abord ; missions secrètes de nobles non simulées ; voir `docs/b06-savoir-revelation.md`. |
| B07 | Choix contextuels, relances, mots-clés et texte libre (0.0.77) | FAIT (en revue) | PR 18 | `test:choix-contextuels`, `test:dialogues-choix`, `banc:dialogues` | Répliques scénarisées d'information hors moteur ; voir `docs/b07-choix-contextuels.md`. |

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
| A02 | Repos nocturne des voyageurs, patrouilles, caravanes | PARTIEL | main | `test-nuit` N12 ; essai en jeu : 12 convois immobiles la nuit, 27 patrouilles au bivouac, retrouvés au même endroit le matin (écart 0) | Voyageurs de la route : figurants proches du joueur, non conservés d'un jour à l'autre (ceux sans gîte campent et repartent à l'aube tant que le joueur reste là). Bandes nocturnes : continuité vérifiée par la règle, pas mesurée en jeu. Patrouilles et bandes au repos ne sont pas dessinées en camp. |
| A03 | Éclairage nocturne, auberges, relèves du guet | PARTIEL | main | `test-nuit` N01, N04, N09, N14, N15 ; essai en jeu à Wurtbad (guet à 12 h, 22 h 05, 2 h ; fenêtres à cinq heures) | Intérieur des auberges non repeuplé le soir (seulement plus d'habitants qui s'y attardent). Gens de la nuit : figurants, sans foyer. Pas d'établissement dédié. |
| A04 | Convois attaquables, secourables, escortables | FAIT | main | `test-convois-joueur` (8), `test-transport` ; essai en jeu : dialogue, escorte acceptée, attaque, secours, pillage, réputation, bilan des stocks | Paiement à la livraison et attraction des bandes vérifiés par les tests seulement. Détournement, combat réel contre l'escorte et convois militaires : non faits (voir `consolidation-v1.md`). |
| A05 | Fatigue en combat tactique | FAIT | main | `test-fatigue-combat` (6) ; essai en jeu en vue ordinaire et en vue tactique | L'IA tactique ignore l'essoufflement ; pas d'ordre « reprendre son souffle » ; les déplacements tactiques ne coûtent pas de souffle. |
| A06 | Audit sauvegardes, performances, doublons | PARTIEL | main | Essais en jeu : sauvegarde et relecture en surface et sous terre, images par seconde de jour et de nuit ; `reprise-sauvegarde` ; suite globale | Audit limité aux lots A01 à A05. Modules antérieurs, longues parties et vraie carte graphique non audités. |
| A07 | Pack orques | PARTIEL | main | Inventaire des fichiers de `assets/models` (aucun contrôle visuel) | Trois modèles (éclaireur, guerrier, pillard). Manquent archers, chefs, chamans. |
| A08 | Pack gobelins | PARTIEL | main | idem | Gobelins, hobgobelins et snotlings : trois modèles chacun (éclaireur, guerrier, pillard). Manquent archers et chamans. |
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

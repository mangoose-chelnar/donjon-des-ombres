# Stirland — feuille de route commune : tableau de suivi

Cible : version jouable 1.0.0. Feuille de route reçue le 01/01/2027 (106 lots : A01–A70 moteur, assets, gameplay ;
B01–B36 dialogue et IA maître du jeu). Ce fichier est le tableau de suivi commun : une ligne par lot **audité**.
Les lots absents du tableau sont « À AUDITER » : leur état n'a pas été contrôlé dans le code.

Statuts : FAIT (intégré et vérifié) · PARTIEL · À FAIRE · BLOQUÉ · À AUDITER. Pour les packs : V1 livrée (technique :
modèles, bestiaire, données, tests, jeu) puis V2 qualitative (modèles distinctifs, animations, comportements, sons,
équilibrage).
Règles : un seul lot actif par chantier ; auditer avant de développer ; une seule source par donnée ; détail près du
joueur, agrégat ailleurs ; fin de lot = tests ciblés, suite globale, essai en jeu, sauvegarde relue, documentation.

## Chantier A

| ID | Lot | Statut | Branche | Tests | Reste à faire / limites | V2 qualitative |
| --- | --- | --- | --- | --- | --- | --- |
| A01 | Tours de garde, matériel de bivouac | FAIT | main | `test-nuit` N06, N07, N10, N11 ; essai en jeu (11 nuits : collines, forêt claire, marais ; clair, pluie, orage, hiver ; avec et sans matériel) | Gardes à plusieurs vérifiées par les tests de règles seulement (la partie neuve n'a qu'un personnage). Pas de terrain « montagne » ni « plaine » trouvé autour des trois lieux essayés. | — |
| A02 | Repos nocturne des voyageurs, patrouilles, caravanes | FAIT | main | `test-nuit` N12 ; essais en jeu : convois et patrouilles immobiles la nuit et retrouvés au matin, bandes nocturnes mesurées à minuit, voyageurs hébergés puis repartis, camp visible | La reprise des voyageurs au matin ne survit ni à une sauvegarde ni à un changement de zone. | — |
| A03 | Éclairage nocturne, auberges, relèves du guet | FAIT | main | `test-nuit` N01, N04, N09, N14, N15 ; essais en jeu à Wurtbad : guet, fenêtres, salle d'auberge à quatre heures, logis et postes des gens de la nuit | Clients debout ; mêmes habitués dans toutes les auberges d'une ville ; pas d'intérieur pour la maison à la lanterne. | — |
| A04 | Convois attaquables, secourables, escortables | FAIT | main | `test-convois-joueur` (8), `test-transport` ; essai en jeu : dialogue, escorte acceptée, attaque, secours, pillage, réputation, bilan des stocks | Paiement à la livraison et attraction des bandes vérifiés par les tests seulement. Détournement, combat réel contre l'escorte et convois militaires : non faits (voir `consolidation-v1.md`). | — |
| A05 | Fatigue en combat tactique | FAIT | main | `test-fatigue-combat` (6) ; essai en jeu en vue ordinaire et en vue tactique | L'IA tactique ignore l'essoufflement ; pas d'ordre « reprendre son souffle » ; les déplacements tactiques ne coûtent pas de souffle. | — |
| A06 | Audit sauvegardes, performances, doublons | FAIT | main | Essais en jeu : relecture en surface et sous terre, trente jours rattrapés, tailles de sauvegarde aux jours 3 et 31, images par seconde dans six types de lieux ; `reprise-sauvegarde` ; suite globale | Audit fait, trois points ouverts : stockage local à environ 3 Mo au jour 31 (limite habituelle vers 5 Mo) — à traiter avant A69 ; dix-huit noms exportés homonymes non contrôlés un à un ; aucune mesure sur carte graphique. | — |
| A07 | Pack orques | V1 livrée | main | `test-pack-orques` (7) ; essai en jeu : sept modèles à l'échelle, tir et sort à distance, mort ; rendus des poses | Compositions fixes (pas de tirage de modules en jeu) ; pas de niveau de détail réduit ; pas de sort propre au chaman (A43) ; non vu sur carte graphique. | À planifier : têtes et armes propres aux rôles, tirage de modules, niveau de détail réduit, sort du chaman, sons, équilibrage |
| A08 | Pack gobelins | V1 livrée | main | `test-pack-gobelins` (8), `test-pack-orques` (7) ; essai en jeu : douze modèles à l'échelle, tirs et sort à distance, mort ; rendus des poses | Compositions fixes ; pas de niveau de détail réduit ; pas de sort propre au chaman (A43) ; donjons et souterrains n'emploient pas encore les nouveaux types ; non vu sur carte graphique. | À planifier : mêmes points que A07 |
| A09 | Pack trolls, ogres, géants | V1 livrée | main | `test-pack-grands` (6) ; essai en jeu : sept modèles à l'échelle, contact, mort | Ogres et géants dérivés du corps du troll (traits conservés) ; géants non placés dans le monde (A30, A44) ni équilibrés (A66) ; pas de niveau de détail réduit. | À planifier : ogres et géants redessinés (traits du troll conservés), placement dans le monde, équilibrage |
| A10 | Pack morts-vivants | V1 livrée | main | `test-pack-morts-vivants` (8) ; 86 suites ; essais en jeu : créatures, cycle du zombie, sort à distance, mort, nécromancien en tête d'une bande réelle. Après corrections : tour des 32 lieux sans erreur, donjon avec sauvegarde et rechargement sous terre sans erreur, ancienne sauvegarde v3 conforme. Page : 184 fichiers servis conformes au dépôt ; menu et création du personnage vus dans la visionneuse ; **rendu 3D dans la visionneuse non validé** | Corps de brigands recolorés (armes et allure d'origine) ; du cahier des charges, habitats, tactiques, perception par sens, effondrement et événements sont renvoyés à A28, A38, A39, A41 et B15–B22 ; huit archétypes sur seize. | À planifier : corps propres (non dérivés des brigands), huit archétypes restants, animations spécifiques, tactiques, perception, effondrement, habitats, événements, sons, équilibrage |
| A11 | Pack hommes-rats | V1 livrée | main | `test-pack-hommes-rats` (9) ; suite complète ; essais en jeu : les seize créatures alignées, esclave blessé qui rompt (9 → 17 m) quand le moine et la vermine viennent au contact, guerrier mourant qui fuit, tir à 22 m et sort à 15 m qui blessent, mort animée, portée réduite le jour en surface ; sous terre : boyaux à deux niveaux, esclaves, coureurs d'égout et rat-ogre rencontrés au second niveau, sauvegarde et rechargement sous terre à l'identique ; tour des 32 lieux sans erreur, ancienne sauvegarde v3 conforme | Un seul corps de base (le ratier), décliné par carrure, posture, pelage et équipement : oreilles rondes, jambes fléchies mais non digitigrades. Aucune bande d'hommes-rats n'existe en surface : le seigneur en tête de bande n'a donc pas pu être vérifié en jeu. Couardise : seule la fiche (seuil de fuite) est lue par le moteur tactique ; surnombre, clans, trahison, société souterraine, patrouilles, réserves et raids sont enregistrés et renvoyés à A29, A32, A33, A38, A39 et au chantier B. | À planifier : base anatomique refaite (museau long, jambes digitigrades, oreilles), animations propres (course à quatre pattes, fuite), tir de mitraille et nuée de peste, maître de meute et ses bêtes, sons, équilibrage |
| A12 | Pack hommes-bêtes | V1 clôturée | main | `test-pack-hommes-betes` (15) ; suite complète ; **observé en jeu** : seize créatures, neuf familles ; corps à corps, tir, sort, mort ; ungor mourant qui fuit, gor qui tient ; harde réelle en forêt menée par un wargor, par un seigneur des bêtes une fois grossie à 38 têtes ; **cycle journalier** : gor, chien du Chaos et minotaure n'engagent pas à midi et engagent la nuit à la même distance, la harpie fait l'inverse ; **météo** : sous forte pluie de nuit le gor n'engage plus à 28 m, le razorgor si ; dans la tempête la harpie n'engage plus à 30 m, le gor engage toujours à 14 m ; deux razorgors errants trouvés en terre de harde ; caverne tenue par un seigneur minotaure, sauvegardée et rechargée ; empreintes des 196 fichiers servis identiques au dépôt ; tour des lieux, donjon, ancienne sauvegarde | Modèles provisoires (voir V2). Non observé en jeu : la canicule (aucune journée assez chaude dans les 160 jours sondés), le cygor et le ghorgon errants (fréquence vérifiée par test seulement), le razorgor dans une grande harde (seuls six membres se sont montrés pendant l'essai). Une bande plafonne à douze membres et à quarante créatures par zone. Dans une partie en cours, le chef d'une caverne non encore vidée peut devenir un seigneur minotaure (une sur trois). **Rendu 3D de la page : non validé.** | Maillages anatomiques détaillés ; animations par famille ; vol de la harpie ; charge du minotaure et du razorgor ; frénésie, instinct primal ; embuscades forestières ; domination et succession ; migration, division, fusion ; ressources et besoins ; pierres des hardes, habitats modulaires ; sons, variantes, équipements |
| A13 | Pack démons | OUVERT — audit fait | main | — | Existant : trois modèles et trois créatures (faucheuse, oracle, forgeron), faction tactique, infatigables, vulnérables au sacré ; aucune faction dans la simulation, aucun habitat, aucune animation de mort. Audit dans `docs/consolidation-v1.md`. | — |
| A14 | Pack soldats impériaux | PARTIEL | main | idem | Garde, milicien, chevalier. Manquent cavalerie et officiers ; pas de garde de caravane au bestiaire (voir A04). | — |
| A40 | Campements ennemis : guetteurs, rondes, relèves | PARTIEL | main | `test-camp-brigands` | Rôles et alerte faits ; rondes, relèves, défense organisée, embuscades en attente du chantier tactique. | — |
| A54 | Compétences de voyage et de survie | PARTIEL | main | `test-transport`, `test-deplacement` | Équitation, orientation, survie, dressage, marchandage branchés ; Commandement non utilisé. | — |
| A59 | Deck de bivouac enrichi | PARTIEL | main | `test-bivouac` | Cartes de voyage, de montures et de matériel (33 cartes) ; cartes de métiers à auditer. | — |

## Chantier B

Non audité depuis cette session (lots livrés par une autre session sur la même branche : IA de parole V2, lots 1 à 4).

## Anomalies

Voir `docs/anomalies.md`. ANO-001 (chantier B) : la page refuse `assets/ia/comprendre.bin` (erreur 415).

## Compléments demandés sur des lots livrés

| Complément | État | Tests | Limites | Suite |
|---|---|---|---|---|
| Météo locale — socle commun (`src/weather.js`) et A01, A02, A03 | V1 livrée | `test-meteo` (13) ; suite complète ; essais en jeu : cycle d'une journée, temps lu ailleurs dans le monde, montée en altitude, temps imposés, bivouac, sauvegarde et rechargement à l'identique ; tour des lieux, donjon, ancienne sauvegarde | Brouillard de plaine sous le tableau en automne ; enneigement estimé, non accumulé ; aucun effet encore sur voyageurs, convois et bandes hors du joueur | A35 (combat), A67 (rendu), B05 (PNJ), transport, agriculture, faune, hordes : interfaces prêtes (`effetsMeteo`, `SENSIBILITES`, `risquesDuLieu`) |
| Paquets de modèles par famille | Fait | Chargement sans fichiers .glb : 22 créatures de toutes les familles avec leur modèle | — | — |

## Contrôle de la page

- **Fichiers servis** : 193, le compte attendu après la scission des paquets (anciens `pack-creatures*.json` retirés).
- **Rendu 3D dans la visionneuse : non validé.** Deux essais avec l'outil de contrôle : le premier (A10) a affiché le
  menu et la création du personnage sans aller jusqu'au monde ; le second (après la météo) n'a pas obtenu de contexte
  WebGL dans le navigateur de l'outil. C'est une limite de l'outil, pas un constat sur la page ; seul un essai sur un
  vrai navigateur peut valider ce point. Contrôle de remplacement, qui ne le remplace pas : le dépôt servi sans fichiers
  `.glb`, comme sur la page, charge les 22 créatures essayées de toutes les familles depuis les paquets, sans erreur.


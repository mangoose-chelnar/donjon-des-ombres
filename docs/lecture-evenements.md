# Lecture des événements du monde (B08, cadrage 0.0.78 : réduit à la documentation)

B08 devait créer une « interface commune de lecture des événements du monde, avec identifiants et provenance ». L'audit
du 02/01/2027 montre qu'elle existe déjà : c'est le réseau des nouvelles de B05 (`src/dialogue-nouvelles.js`). B08 n'ajoute
donc aucun code ; cette page dit où chaque événement naît et qui le lit. Le chantier B est suspendu après B07.

Règle : un nouveau lecteur d'événements passe par `militaryFact`, `economicFact` ou le registre des nouvelles (`records`,
`suivis`), jamais par un second journal.

## Les journaux du moteur

| Journal | Gestionnaire | Capacité | Identifiant | Date et lieu | Lecteur côté dialogues |
| --- | --- | --- | --- | --- | --- |
| `S.events` (militaire) | `strategie/monde.js`, `populations.js` | 700 | aucun propre (id de bande ou de horde dans certains) | jour, secteur de 16 km | `militaryFact` (table `EVENT`) |
| `eco.events` (économie) | `economie.js`, `transport.js` | 500 | id du convoi | jour, localité ou route | `economicFact` (`ECONOMIE_RACONTEE`) |
| `w.events` (sous-sol) | `guerre-souterraine.js` | 100 | aucun | jour, nœud | `signalLocalSousSol` (une phrase du guet) |
| `F.eco.journal` (foyers) | `foyers-economie.js` | par foyer | aucun | jour | `dialogues.js` : vente, emprunt |
| `reg.journal` (dynasties) | `dynasties.js` | 60 par lieu | aucun | jour, lieu | aucun |
| `flags.politique.actes` | `politique.js` | 400 | unique, idempotent | jour, lieu, x, z | `actesConnus`, via le réseau |
| `dialogueNews.records` | `dialogue-nouvelles.js` | 120 | `evt:`, `eco:`, `fin:`, `acte:` | jour, transit daté par lieu, porteur, source | c'est la lecture commune |

Identifiant d'un fait militaire : `evt:<jour>:<secteur>:<type>:<id de bande ou faction>`. Fait économique :
`eco:<jour>:<type>:<convoi ou localité>`. Fin d'épisode : `fin:<clé de suivi>:<jour>`.

## Types d'événements (compte mesuré sur vingt jours de partie réelle, départ à Wurtbad)

| Type | Compte | Raconté ? |
| --- | --- | --- |
| raid_reussi, raid_repousse, affrontement, horde_formee, mobilisation_empire | 58, 27, 81, 35, 2 | oui |
| camp_detruit, camp_evacue, escarmouche | 0, 2, 0 | oui, et clôt les suivis (B05) et les savoirs d'enquête (B06) ; rare en jeu (A40) |
| camp_deplace, camp_rattache, repaire_fonde, spot_dormant, spot_disparu | 4, 17, 1, 14, 1 | non ; B06 lit l'état courant des camps |
| alerte_imperiale, recrutement_empire, rivalite_clans, regroupement, retour_garnison | 147, 12, 2, 0, 0 | non (l'alerte passe par l'état des localités) |
| migration_faune | 808 | non ; remplit le journal (ANO-002) |
| livraison, perte_convoi, penurie, convoi_bloque, route_modifiee | 1334, 28, 0, 0, 0 | oui |
| convoi_pille, convoi_secouru | selon le joueur (A04) | oui |
| depart_convoi, raid_abstrait, reparation, convoi_immobilise, convoi_devie | 1363, 55, 11, 23, 0 | non |
| sous-sol : signal, combat, siege, prise, recrutement, incursions | 42, 39, 11, 2, 4, 2 | un signal du guet seulement |

N'existent pas dans le moteur : justice et crimes, témoins (qui a vu quoi), événements météo (la météo est un état),
rencontres du joueur hors missions et actes.

## Dépendances du chantier A

- A40 (rondes, relèves, défense organisée, embuscades) : rend rares les fins de camps et les niveaux garde, notable et
  contrebandier de B06.
- A14 (cavalerie, officiers) : les alertes et recrutements impériaux n'ont pas encore de personnages.
- Gardes informés par les patrouilles réelles (principe validé après B06) : audit préalable des données de patrouille.
- ANO-002 : saturation des journaux.

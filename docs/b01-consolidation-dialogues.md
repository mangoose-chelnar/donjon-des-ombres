# B01 : consolidation des dialogues

Le but est d'avoir un seul moteur de dialogue, fiable, rapide et extensible, avant l'IA maître du jeu. C'est une
consolidation de l'existant : rien n'a été réécrit. Le banc permanent `npm run banc:dialogues`
(`tools/test-banc-dialogues.mjs`) vérifie chaque point ci-dessous. Il tourne aussi dans la CI et dans `npm run test:tout`.

## B01.01 Inventaire

| Rôle | Module | Décide ? |
| --- | --- | --- |
| Moteur de réponse (sujet, fait, attitude, texte) | `dialogues.js` (`answer`, `dire`, `relance`) | **oui, seul** |
| Attitude (franc, prudent, rumeur, refus, déformé) | `dialogue-reseau.js` et `dialogue-poids.js` (8→12→5, figé) | partie du moteur |
| Sujets, packs, fournisseurs de faits | `dialogue-registre.js`, `dialogue-contenu.js`, `decouvertes.js` | non (données) |
| Contexte : faits du lieu, nouvelles, horizon | `dialogue-province.js`, `dialogue-nouvelles.js`, `dialogue-horizon.js`, `dialogue-social.js` (voisinage) | non (lecture) |
| Choix proposés (4 au plus) et relances | `dialogue-choix.js` | non (présentation) |
| Missions et actes sociaux | `dialogue-missions.js`, `dialogue-influence.js`, `social.js`, `competences-sociales.js` | règles du moteur |
| Caractère et initiative des PNJ | `pnj-initiative.js`, `pnj.js` | lecture |
| Compréhension d'une question tapée | `comprendre.js` et `assets/ia/comprendre.bin` (4,3 Mo) | non : oriente vers un sujet |
| Reformulation | `parole-modele.js`, `parole-worker.js` et `assets/ia/parole.bin` (19,1 Mo) | non : redit, sinon la phrase du moteur |
| Aiguillage de l'interface | `dialogue-ia.js` (`sujetPour`, `intentionDe`, `parler`), `ui.js` | non |
| Hors moteur, conservés | dialogues scénarisés à services (`content/base.js`), textes d'étal (`marches.js`), soigneurs | services |

Les modèles pèsent 23,4 Mo au total, sous la limite de 40 Mo.

## Changements

- **B01.02 Chemins redondants.**
  - Les rumeurs de la tournée d'auberge et de la nuit (`rumeurAuberge`) lisaient l'économie des localités voisines, donc un état omniscient. Elles passent maintenant par les faits de la salle (`makeDialogueContext`), avec le même contrat que les conversations.
  - Supprimés : les exports morts (`LIEN`, `ACTES_SOCIAUX`, `apport`, `TYPES_INITIATIVE`) et un import en double.
- **B01.03 Chemin commun.** Bouton, mot-clé et phrase tapée aboutissent à `answer()`. Une phrase tapée passe d'abord par `sujetPour`, dans cet ordre :
  - une expression-clé exacte de deux mots ou plus ;
  - sinon, le réseau, limité aux sujets appris ;
  - sinon, les mots-clés.

  Des expressions ont été ajoutées au sujet « métier » (« que faites-vous dans la vie »…).
- **B01.04 Intentions.** Un acte n'est joué que si l'intention est nette et qu'il y a un enjeu identifié. Les sujets ajoutés ne masquent pas une intention.
- **B01.07 Répétitions.** Reposer la même question le même jour ne relance plus le tirage d'attitude : ni refus levé à force d'insister, ni sens changé. À partir de la troisième fois, le PNJ le fait remarquer (« Je vous l'ai déjà dit. »). Le lendemain, la question est neuve. Les relances restent disponibles.
- **B01.09 Modules.** Un pack enregistré après le chargement du réseau reçoit son prototype à la première question, sans réentraînement. Chaque sujet se joint par son intitulé.
- **B01.10 Chargement.** Le modèle de parole (environ 90 Mo en mémoire) ne se charge qu'à la première conversation. Le réseau de compréhension se charge en 30 ms et classe une question en 0,2 ms.
- **B01.11 Sauvegardes.** Le seul ajout est `m.dits` (optionnel, remis à zéro chaque jour). Une ancienne sauvegarde se relit.

## Jeux de tests (banc)

| Situation | Vérifié |
| --- | --- |
| Question sur un métier | réponse au vrai métier, par bouton, mot-clé ou phrase |
| Lieu éloigné | limité à l'horizon : un fermier prudent n'indique pas ce que seul le marchand connaît |
| Événement récent | connu et dit avec sa certitude, ou ignorance justifiée ; nouvelle périmée oubliée |
| Secret | refusé à un inconnu, même en insistant |
| Rumeur, ouï-dire | jamais dit comme certain |
| Question ambiguë | demande de précision, sans fait, sans carte, sans acte |
| Question répétée | même sens, remarque à la troisième fois, question neuve le lendemain |
| Intention sociale incertaine | aucun acte, 0 faux positif sur 148 questions ordinaires |
| Nouveau module | sujets utilisables sans réentraîner, sans capter les autres questions |
| IA indisponible | réponse immédiate, dialogue classique complet |
| Critères | un seul appel du moteur (`ui.js`), 3 à 5 choix, faits inventés refusés, modèles sous 40 Mo |

## Reste à faire

- Les textes d'étal (`marches.js`) et les soigneurs parlent encore hors du moteur. Ce sont des services, sans fait de la simulation.
- Aucun sujet ne couvre l'hébergement de nuit (« une chambre pour la nuit ? »). Il faudra l'ajouter avec la vie nocturne.

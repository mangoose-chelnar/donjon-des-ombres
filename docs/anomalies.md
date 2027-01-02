# Anomalies ouvertes

Une anomalie par défaut constaté hors du lot en cours. Chantier destinataire, constat, reproduction, état.

## ANO-001 — La page refuse `assets/ia/comprendre.bin` (erreur HTTP 415)

- **Destinataire** : chantier B (dialogue et IA maître du jeu). **Ouverte** le 01/01/2027 par le chantier A, lot A10.
- **Constat.** Dans la visionneuse de la page, la requête vers `assets/ia/comprendre.bin` reçoit « 415 Unsupported Media
  Type ». Le fichier est bien servi par la page (4 278 904 octets, type déclaré `application/gltf-buffer`) ; c'est son
  type qui est refusé au chargement. `assets/ia/parole.bin` (19 Mo, même type) n'a pas été demandé pendant l'essai : son
  sort est inconnu.
- **Conséquence probable.** Sur la page, le modèle de compréhension n'est pas chargé : la saisie libre du dialogue
  retombe sur son repli, ou échoue. Non vérifié en dialogue.
- **Reproduction.** Ouvrir les fichiers servis dans la visionneuse (outil de contrôle de la page), attendre le menu :
  l'erreur apparaît dans la console. En local (`node serveur.js`), le fichier se charge normalement.
- **Pistes, non essayées.** Servir les poids sous une extension admise (par exemple `.json` en base64, comme les paquets de
  modèles), ou les découper ; vérifier aussi `parole.bin`.
- **État** : ouverte, non corrigée par le chantier A.

## ANO-002 — Les journaux d'événements du monde sont saturés en moins de vingt jours

- **Destinataire** : chantier A (simulation du monde). **Ouverte** le 02/01/2027 par le chantier B, cadrage B08 (0.0.78).
- **Constat.** Partie réelle, départ à Wurtbad, vingt jours joués : le journal militaire (`S.events`, 700 entrées,
  `strategie/monde.js`) est plein, dont 406 migrations de faune ; le journal économique (`eco.events`, 500 entrées,
  `economie.js`) est plein, dont 489 départs et livraisons ordinaires. Les événements plus anciens sont perdus.
- **Conséquence.** Aucune pour les dialogues actuels : le réseau des nouvelles (B05) recopie chaque jour les faits
  racontables avec leur identifiant. Un lecteur futur de l'histoire du monde (maître du jeu) n'aurait que quelques jours.
- **Pistes, non essayées.** Tenir les événements fréquents et sans portée (migrations, départs) hors du journal, par
  leurs seuls compteurs, ou donner un plafond par type. Cela touche la simulation : à décider par le chantier A.
- **État** : ouverte.

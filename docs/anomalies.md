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

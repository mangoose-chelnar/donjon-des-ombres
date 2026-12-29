# Règles d'évolution du Donjon des Ombres

## Dialogues : une composante de chaque système de jeu
Pour toute évolution significative du monde, de la simulation, des PNJ, des métiers,
des factions, des lieux, des objets, des quêtes ou de leurs services :
1. Déterminer ce que les habitants peuvent en savoir, selon leur métier, leur
   localisation, leur confiance, la date et leur source. Ne pas confondre état
   omniscient du simulateur et savoir d'un personnage.
2. Enrichir un sujet existant ou enregistrer un pack de dialogue (voir
   `extensions/README.md`) ; utiliser les données réelles du module, jamais un
   événement fictif présenté comme un fait de la simulation.
3. Prévoir ignorance, prudence, rumeurs et secrets si pertinents. Préserver la
   compatibilité des sauvegardes et les services existants.
4. Ajouter un test de contenu/accès et inscrire la modification dans
   `docs/dialogues-evolutions.md`. Si l'évolution n'a réellement aucun effet sur
   les conversations, ajouter une ligne motivée « Aucun impact dialogue : … ».
5. Exécuter `npm run test:dialogues`, `npm run test:dialogues-extensibles`,
   `npm run test:dialogues-sociaux`, `npm run test:cartographie`,
   `npm run verifier:dialogues` et, pour les sources provinciales,
   `npm run test:dialogues-province`. Le contrôle de diff s'exécute avec
   `npm run verifier:dialogues -- --base <commit-de-base>`.

Les poids neuronaux restent figés en jeu. Les extensions sont du code de confiance ;
leurs fournisseurs doivent lire l'état sans le modifier. Ne pas ajouter de secret
concernant un donjon, un PNJ ou une quête aux faits publics.

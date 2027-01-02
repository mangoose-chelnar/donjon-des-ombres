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

## Consolidation : une seule source par domaine
Les systèmes restent modulaires, mais partagent des données de référence communes. L'état
des lieux et l'ordre des travaux sont dans `docs/consolidation-v1.md`. À chaque évolution :
1. Vérifier si une fonctionnalité équivalente existe déjà (chercher dans `src/`, `content/`
   et `docs/consolidation-v1.md` avant d'écrire un module).
2. Enrichir ou remplacer l'existant plutôt que créer un système parallèle. Ne jamais
   recopier une donnée de référence (prix, effectifs, noms, palettes, identifiants) :
   l'importer depuis sa source.
3. Migrer les anciennes données ; une sauvegarde antérieure doit se relire
   (`node tools/reprise-sauvegarde.mjs`, serveur local lancé).
4. Supprimer le code et les assets devenus obsolètes, après avoir vérifié que plus rien
   n'y renvoie.
5. Contrôler les sauvegardes et les performances : `npm run test:tout` lance toutes les
   suites du dépôt (aucune ne doit être oubliée), puis tour des lieux en jeu.
6. Enrichir les dialogues si nécessaire (règles ci-dessus).
7. Tester les interactions entre modules : un module nouveau se vérifie en jeu avec ceux
   qu'il touche (repos, combat, sauvegarde et rechargement sous terre comme en surface),
   pas seulement par ses tests propres.
8. Mettre à jour la ligne du domaine dans `docs/consolidation-v1.md`.

## Dialogue : orientation (parole V2 et suivantes)
1. Les dialogues classiques (sujets, mots-clés, boutons) restent le fonctionnement principal ;
   la saisie libre est un complément.
2. Les actes se résolvent par les compétences sociales existantes (Charme, Marchandage,
   Intimidation, Corruption, Commandement, Commérage, Intuition ; `src/competences-sociales.js`).
3. Une phrase tapée ne déclenche un acte que si l'intention est nette ; au moindre doute,
   dialogue classique, sans jet de compétence.
4. Le moteur décide seul ; le modèle de parole (V1 et contrôle de fidélité `sensGarde`) ne fait
   que redire, et la phrase du moteur reste en cas de doute.
5. Ne pas agrandir les réseaux ni multiplier les entraînements pour couvrir toutes les
   formulations : IA locale, légère et rapide. Les efforts vont à la richesse des interactions,
   aux conséquences des compétences, à la personnalité et à la mémoire des PNJ.

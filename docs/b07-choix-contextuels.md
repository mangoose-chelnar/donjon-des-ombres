# B07 : choix contextuels, relances, mots-clés et texte libre (0.0.77)

Feuille de route : « Validation des 3 à 5 choix contextuels, relances comprises, mots-clés et texte libre facultatif. »

## Ce qui a changé

- **Un seul assemblage de l'écran** : `ecranDialogue` (`dialogue-choix.js`). `ui.js` affiche ses boutons tels quels, et
  les tests comptent les mêmes.
  - Un choix contextuel est un service scénarisé, un choix de mission ou de tiers, le service personnel, une relance ou
    un sujet proposé.
  - La navigation (« Convaincre… », « Autres sujets… », « Mot-clé… », « Relire », pages, « Au revoir ») ne compte pas,
    pas plus que les sous-menus.
- **Nombre de choix**
  - Un habitant ordinaire a 4 choix, un enfant 3 (`MAX_CHOIX`).
  - La 5e place (`MAX_ECRAN`) ne sert qu'à garder au moins un choix de conversation quand les services occupent les
    autres places. L'aubergiste garde ainsi ses 4 services et une question : les rumeurs, sa spécialité.
  - Quand une seule place reste, elle va au sujet du métier plutôt qu'à « Comment va la journée ? ».
- **Rien n'est supprimé**
  - Services, missions et service personnel sont toujours affichés.
  - Une longue liste de services se pagine, quatre par page (moins si une mission ou le service personnel prend de la
    place).
  - Le menu des soins n'est plus coupé à six actes.
  - La liste des diligences du relais, qui pouvait dépasser cinq boutons, se pagine aussi.
- **Relances**
  - Deux au plus, comprises dans le compte.
  - Jamais après un refus : une relance demandée quand même ne rend rien. « Où exactement ? » ne montre pas un secret
    devant un inconnu (B06).
  - Elles cèdent la place aux missions et aux tiers.
- **Aucun choix artificiel** : s'il n'y a pas assez de sujets, l'écran n'est pas rempli.

## Vérifié

- `npm run test:choix-contextuels` :
  - les 81 métiers, adulte et enfant, dans 7 situations : 1 134 écrans ;
  - les PNJ scénarisés (aubergiste, marchand, forgeron, relais, intendant, meunier, ferme) : tous leurs services
    accessibles, avec la conversation gardée ;
  - le cumul de services, mission, service personnel et relances ;
  - 9 actes de soins sur 3 pages ;
  - une conversation après un refus B06 : aucune relance, et les 4 actes de B02 par « Convaincre… » ;
  - une mission avec parole donnée, puis acceptée ;
  - une enquête B06 avec confidence et relances ;
  - six métiers joués aux boutons seuls, où chaque sujet a un bouton et un mot-clé donne la même réponse que son bouton ;
  - la stabilité à la réouverture et après sauvegarde relue.
- Essai en jeu à Wurtbad, en comptant les boutons réellement affichés :
  - 72 PNJ distincts, à l'accueil, après une réponse et après une relance : 182 écrans, tous entre 3 et 5 (48 à 3 pour
    les enfants, 132 à 4, 2 à 5) ;
  - le menu de la sage-femme devant une compagnie blessée : 9 actes sur 3 pages, avec la conversation gardée à chaque
    page ;
  - mêmes choix après une sauvegarde relue ;
  - aucune erreur de page.

## Limites

- Les répliques scénarisées d'information sont gardées telles quelles : « Quelles sont les rumeurs ? » d'Otto et « Où
  mènent les routes ? » de l'aubergiste. Elles donnent un texte fixe, hors du moteur : ni ignorance, ni mémoire, ni
  source.
- Dans le cas extrême d'une mission à trois choix, du service personnel et d'un service scénarisé en même temps, l'écran
  est plein (5). La conversation reste alors par « Autres sujets… » seulement. Je n'ai pas vu ce cas en jeu.
- Le comptage en jeu couvre Wurtbad. Les PNJ scénarisés de Leicheberg sont vérifiés par le test, à partir de leur vrai
  contenu (`content/base.js`).

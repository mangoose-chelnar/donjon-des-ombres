# B05 : réactions aux événements du monde (0.0.75)

Les PNJ réagissent aux événements réellement simulés : économie, situation militaire, politique lue par les sources
existantes. Le moteur décide, la voix (B04) habille, le modèle de parole ne voit pas la réaction. Aucun gestionnaire
parallèle : tout est lu dans `economie.js`, `transport.js`, `populations.js`, `strategie/monde.js`, `politique-sources.js`.

## Ce qui a changé

| Élément | Où | Changement |
| --- | --- | --- |
| Table des événements militaires | `dialogue-nouvelles.js` (`EVENT`, `FACTION`) | Une seule table ; `dialogue-province.js` l'importe (la sienne, à qui manquait « camp évacué », est supprimée). |
| Événements économiques | `dialogue-nouvelles.js` (`economicFact`) | En plus des pénuries : perte de convoi, convoi bloqué, pillé, dégagé, route fermée ; une livraison n'est racontée que si elle clôt une nouvelle (convoi bloqué ou en pertes). Pas de chiffre : la quantité reste dans l'économie. |
| Fin d'un événement | `dialogue-nouvelles.js` (`finDe`) | La fin est une nouvelle (`fin:<id>`, champ `fins`) partie du lieu où elle se constate : disette finie (`enDisette`), route rouverte (tronçon rouvert), convoi dégagé ou arrivé, camp détruit ou évacué (clôt la bande qui en venait). Elle voyage comme les autres. |
| Épisodes suivis | `dialogue-nouvelles.js` (`suivis`) | Un épisode ouvert (lieu en disette, tronçon fermé, convoi bloqué ou en pertes, bande) est suivi par ses identifiants existants, avec ceux des nouvelles qui en ont parlé, jusqu'à sa fin réelle : la fin part du lieu concerné même si ces nouvelles ont expiré du réseau. Borné (200 épisodes, 240 jours sans nouvelle) ; aucune nouvelle n'est conservée au-delà de sa durée. |
| Savoir du PNJ | `dialogues.js` (`availableFact`) | Une fin reçue clôt la nouvelle ; sans elle, la dernière information reste, avec sa date (l'absence de nouvelle n'est pas une fin). |
| Patrouilles | `dialogue-province.js` | Observation locale des patrouilles réelles (`S.patrols`) qui partent du lieu ou y viennent. |
| Prix | `economie.js` (`prixEquilibre`, `enDisette`) | Le prix d'équilibre est celui que l'économie fixe quand le stock égale le besoin (même formule). Une seule définition de la disette. |
| Réactions | `dialogue-reactions.js` | Une phrase d'attitude, à part du texte (`reaction`), affichée à la suite dans le panneau. |

## Règles validées

1. **Une réaction n'est jamais un fait.** Elle suit un fait connu (franc, prudent, rumeur), jamais un refus, une
   ignorance ou une déformation ; ni nom, ni lieu, ni nombre, ni date, ni cause ; elle n'entre ni dans le contrat de faits,
   ni dans le journal des nouvelles, ni dans la mémoire B03.
2. **Une crainte reste une crainte.** L'avenir se dit en opinion ou en inquiétude ; sur une rumeur, conditionnel
   (« Si c'est vrai, … »).
3. **La fin voyage comme une nouvelle** ; sur place le PNJ suit l'état réel, au loin il garde sa dernière information datée.
4. **Une phrase ne change rien au monde** : ni prix, ni stocks, ni effectifs, ni patrouilles, ni relations, ni chances,
   ni décisions ; aucune mission créée ; l'initiative des PNJ est inchangée.
5. **Pas de réaction systématique** : au plus une phrase, seulement si l'événement touche un enjeu (environ une fois sur
   deux, moins au loin, plus après un service, jamais devant une compagnie dont il se méfie) ; sinon indifférence,
   rarement dite (« Ça ne me regarde guère »). Fixe pour un PNJ, un fait et un jour ; pas redite un autre jour ; une
   nouvelle information authentique a sa propre réaction le même jour.
6. **Enjeux par profil** (`ENJEUX`), complétés par les objectifs existants de `caractere()` (nourrir les siens, protéger
   le bourg, obtenir réparation, faire affaire). Ton selon les traits existants (prudent : inquiet ; hardi ou rancunier :
   ferme), registre de la voix B04.

Prix : sous 80 % du prix d'équilibre, bon marché ; au-dessus de 125 %, cher ; entre les deux (bornes incluses), rien.
Sans prix d'équilibre exploitable, aucune appréciation. Ces seuils ne servent qu'aux dialogues.

## Dépendances politiques manquantes

Le moteur ne simule ni décisions des autorités (décrets, taxes, levées ordonnées), ni conflits territoriaux, ni
changements de seigneur ou d'allégeance, ni rivalités locales entre notables. B05 ne réagit donc qu'à ce qui existe :
intérêts divergents sur le grain entre localités, guerre de l'Empire contre les bandes hostiles proches, actes de la
compagnie. Quand un gestionnaire politique existera, il suffira d'enregistrer ses relations par
`registerSourcePolitique` et d'ajouter leur type à `enjeuDe` ; aucun système parallèle n'a été créé.

## Tests

`npm run test:reactions-monde` : même événement et plusieurs profils ; PNJ indifférent ; information ancienne gardée
jusqu'à son actualisation ; propagation de la fin (disette, camp, convoi) ; incertitude conservée ; aucune réaction
n'ajoute de fait (ni chiffre, ni nom) ; réseau des nouvelles sans effet sur stocks, convois et effectifs ; stabilité après
sauvegarde et rechargement ; seuils de prix ; relation B03 et registre B04.

Essai en jeu (Wurtbad, partie neuve) : un convoi réel pillé (transport.js) et une perte de convoi de l'économie entrent
dans le réseau et arrivent à Wurtbad par la route, de seconde main, avec leur provenance ; les stocks, prix, convois et
garnisons sont identiques avant et après une trentaine de réponses ; la réaction d'un marchand au pain bon marché est la
même après sauvegarde relue.

## Limites

- Seuls les PNJ matérialisés près de la compagnie réagissent.
- Un épisode sans nouvelle depuis 240 jours (bande jamais revue, convoi perdu de vue) n'est plus suivi ; au-delà de 200 épisodes ouverts, les plus anciens sont oubliés.
- Une pénurie n'est signalée par l'économie qu'au premier jour puis tous les quatorze jours ; le réseau ne reconstitue pas
  les semaines passées après une longue absence (inchangé).
- Limites du réseau : 120 nouvelles, 40 lieux par nouvelle, 4 étapes ; l'économie garde ses 500 derniers événements.
- Correctif B04 au passage : le cadre soutenu « Je puis vous dire ceci : » ne subordonne plus la phrase (« que aucun
  nouvel arrivage signalé » n'était pas français).

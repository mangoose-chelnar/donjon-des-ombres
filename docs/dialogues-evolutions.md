# Journal d'évolution du dialogue

À compléter à chaque évolution substantielle du code de jeu ou du contenu.
Noter les sujets, professions, sources réelles, restrictions, tests et limites.
Si aucun enrichissement n'est pertinent, motiver explicitement la décision
avec une ligne commençant par « Aucun impact dialogue : ».
Le vérificateur de diff exige une modification de ce journal ; il ne remplace
pas la revue du contenu ni le contrôle de plausibilité.

## V2 — dialogue extensible

| Système | Sujets nouveaux | Sources |
| --- | --- | --- |
| Économie | production, artisanat, convois | terroir, stocks et prix, livraisons |
| Transports | diligence, navigation | lignes, horaires, tarifs et ports |
| Conséquences de guerre | reconstruction, réfugiés | dégâts, chantiers, accueil et blessés |
| Exploration | lieux, souterrains, relief | lieux proches, indices prudents, terrain |
| Institutions | garnison, localité, traditions | secteur, population, catalogue magique |

25 sujets (12 anciens + 13 nouveaux), 16 profils (13 anciens + 3 nouveaux :
herboriste, cartographe, chirurgien). Les trois nouveaux profils sont reconnus
si le métier apparaît dans le monde ou une extension ; cette version ne modifie
pas leur génération. Les lieux souterrains ne livrent ni carte, ni butin, ni
composition des monstres. Le menu privilégie les spécialités connues du PNJ.

Tests : moteur/mémoire, extension de verrerie de test (sujet, métier, source
sans modification du moteur), validation atomique, isolation des erreurs,
dates, raccord réel à la province. Le contrôle automatique est syntaxique
et documentaire ; il ne garantit pas à lui seul la qualité des dialogues.

Les échanges de rumeurs entre PNJ, dialogues libres et quêtes personnelles
complexes ne sont pas ajoutés par cette évolution.

## Bâtiments isolés et ruines ouverts à la visite

Granges des champs, abris à bêtes, écuries, entrepôts et maisons incendiées ont désormais une porte
et un intérieur. Aucun impact dialogue : ces lieux n'ont pas d'occupant qui parle, et les sujets
« Travaux et reconstruction » et « Réfugiés et blessés » couvrent déjà les maisons incendiées.

## Allure des habitants hors de vue

Hors du champ de vue, un habitant en retard sur son emploi du temps presse le pas (jusqu'à ×3).
Aucun impact dialogue : ni son activité annoncée ni ce qu'il sait ne changent.

## Commerces par métier, cartes et indications des habitants

Les boutiques ont un métier (épicerie, boulangerie, boucherie, tailleur, apothicaire, armurerie,
librairie) et une place logique dans le bourg. Impact dialogue : interroger un habitant sur
« Commerce et vivres » lui fait indiquer les enseignes de son bourg, et sur « Routes et voyages »
les localités voisines ; les deux sont notés sur la carte (`indications` dans `src/carte.js`,
branché dans `askDialogue`). L'habitant ne livre que ce qui touche son bourg et ses routes.

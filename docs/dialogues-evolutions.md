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

## V3 — société, mémoire et courrier

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Routes / sécurité / économie | Diffusion des événements militaires et pénuries par colis de nouvelles datés | Vrais marchés, tronçons économiques, longueurs, risques, fermetures ; porteurs abstraits non visibles |
| Habitants | Sujet « Vos connaissances » | Jusqu'à cinq relations stables par PNJ, métier et proximité du lieu d'apparition ; elles ne constituent pas une généalogie |
| Réputation | Sujet « Ce qu’on dit de nous » | Service de ration réellement rendu ; rapporté après un jour, seulement aux connaissances locales |
| Mémoire | Conversations locales, noms des témoins, dates, oubli | Deux nouvelles/jour/bourg déjà visité et généré, jusqu'à 100 bourgs traités par jour ; les autres restent agrégés |

Le courrier est sauvegardé avec la province (délai, provenance, qualité, trajet,
arrivées). 120 nouvelles simultanées maximum, 40 localités par nouvelle,
4 relais, validité 10–18 jours. Le porteur abstrait marche à 22 km/jour
sur route sans risque, le risque rallonge le délai et réduit la fiabilité ;
une fermeture économique retarde réellement le passage. Pas d'accès instantané
aux événements distants par l'ancien calcul analytique.

La mémoire sociale est sauvegardée avec la partie ; maximum 100 localités
et 16 rapports chacune, sans propagation secrète ni retransmission circulaire
des conversations locales. Confiance personnelle et réputation indirecte
restent distinctes. Les événements directement observables sur place
(commerce, chantiers, faune, menaces) restent disponibles indépendamment
du courrier. Les rumeurs de sauvegardes V2 déjà mémorisées ne sont pas
effacées brutalement : elles expirent normalement.

27 sujets, six packs, 16 profils. Tests : délai réel, fermeture, isolement,
dégradation, expiration, sérialisation, contacts, aide, secrets et échanges
autonomes ; test provincial pour le raccordement. Les rencontres entre
personnages ne sont pas animées, la généalogie et la propagation de la réputation
entre villes restent à faire.

Interface : la réponse et le journal montrent une provenance et l'ancienneté
de la nouvelle, ainsi que le degré d'assurance exprimé par le PNJ.
Les propos déformés n'affichent pas leur source interne ; aucune note de
fiabilité numérique ni vérité cachée n'est révélée.

## V4 — cartes mentales et cartographie interactive

- Profil stable de hardiesse (cinq seuils entre ×0,4 et ×2,5, définissant
  six niveaux, dont téméraire) et horizon selon métier.
- Graphe des vrais lieux, routes et liaisons fluviales ; coût selon
  type de route, métier et hardiesse. Il ne prétend pas simuler des voyages
  antérieurs : niveau 3 au plus hors du lieu de rencontre, sauf provenance
  effective d'un voyageur. Les voyageurs exposent leur départ/destination.
- Nouveau sujet « Quels lieux connaissez-vous ? », réponses sur les
  localités accessibles dans l'horizon. Reposer la question propose une
  autre localité. Refus, ignorance et déformation ne révèlent rien sur la carte.
- Un renseignement accepté ne révèle jamais un lieu comme visité ;
  le niveau 1–2 indique une zone arrondie, le niveau 3 une position connue.
  Le nom du témoin et la date sont conservés. Une meilleure indication
  remplace la précédente, une moins bonne ne la dégrade pas.
- La carte du monde masque les données non connues. Suppression de la rumeur
  omnisciente sur le site remarquable le plus proche. La carte et l'ancienne
  découverte par déplacement restent compatibles. Le voyage rapide est
  strictement réservé aux lieux visités.
- Kit Canvas original : parchemin, grain, rose des vents, signes de localités,
  routes et relief exploré, calques, zoom et déplacement, marqueurs de ports
  et relais visités. Mini-carte : cadre, zoom molette, routes réelles, rivières,
  enseignes connues et ennemis proches en poursuite ; les cellules de donjon
  inconnues ne donnent plus les portes ou murs de façon systématique.
- Limites : les horizons sont calculés à la demande ; pas d'itinéraires
  quotidiens autonomes supplémentaires, pas d'origine ancienne simulée,
  pas de carte hors route des forestiers, pas de propagation des annotations
  entre joueurs. Les transports ne sont pas un suivi en temps réel.
  Calques économie et armées non exposés (pas de données omniscientes).

Contrôles : `npm run test:cartographie` (horizon, accès, provenance, géométrie,
persistance et rendu Canvas simulé), essais provinciaux, non-régression des
dialogues et de la magie. Aucun asset externe ajouté.

## Départ seul et compagnons à recruter

Les quatre héros sont des PNJ scénarisés de Leicheberg tant qu'ils ne sont pas engagés. Impact
dialogue : chacun a un texte propre (`recrue_<classe>` dans `content/base.js`) qui dit pourquoi il
cherche un engagement et propose sa solde ; il n'offre plus rien une fois engagé, et annonce quand
la compagnie est au complet. Ils ne passent pas par les sujets des habitants et ne livrent aucun
fait de la simulation. Test : `node tools/test-recrues.mjs`.

## IA du combat local (temps réel)
- Nouveau module déterministe `src/combat-ia.js` : les rôles sont déduits des
  caractéristiques du bestiaire (armure, portée, vitesse, dégâts, taille), les
  groupes partagent les mêmes alertes uniquement s'ils sont alliés. Le rapport
  de force, la santé, le moral, les pertes et le motif modulent les décisions.
- La réservation des positions d'engagement est commune aux deux vues ; six
  attaquants au maximum par cible, places de réserve séparées, tirs en retrait,
  flancs et repli. Terrain, pente, visibilité, couverture et alliés sur la
  ligne de tir affectent le choix. A* reste disponible en mode tactique.
- Nouveau sujet « Comportement des ennemis » : gardes, forestiers, voyageurs
  peuvent décrire les habitudes de la faction déjà signalée dans leur canton ;
  aucun emplacement ou effectif exact n'est divulgué. Les PNJ ignorants
  continuent de passer par le filtre de compétence/confiance/mémoire.
- Contrôles : `npm run test:combat-ia`, notamment 24 unités pendant 600
  images, test de couloir, rôles, cibles, moral, tirs et séparation ;
  `npm run test:dialogues-extensibles`. Pas d'apprentissage en jeu,
  de munitions limitées ou d'ordres collectifs complexes à ce stade.

## Vocations, professions et arbres (première étape)

Catalogue, moteur de progression et fenêtre « Carrière ». Aucun impact dialogue à cette étape : les
mentors des épreuves d'admission ne sont pas encore des personnages (l'épreuve passe par la scène de
secours du moteur), et aucun habitant ne parle des professions. À relier quand les mentors seront
placés dans le monde : sujet « métier » des habitants et dialogues des mentors.

## Combat V2 : commandement collectif
- Le meneur est choisi parmi les membres vivants et disponibles selon leur
  puissance et discipline, puis conservé tant qu'il peut tenir ce rôle.
  La perte du chef peut provoquer un rassemblement bref ; les morts-vivants
  ne subissent pas de déroute ordinaire. Les conditions de rupture dépendent
  de la santé, du rapport de force, des pertes et du but.
- Les escortes protègent les tireurs en se plaçant côté adversaire, à un
  emplacement distinct. Le front défensif tient un point commun ; les bandes
  opportunistes peuvent attendre à couvert hors vue, harceler ou se replier
  ensemble. Les renforts sont les membres alliés déjà présents à proximité,
  jamais des créatures créées pour le combat. Les positions sont réservées.
- Les informations relatives aux chefs et regroupements enrichissent le sujet
  « Comportement des ennemis », uniquement pour les factions déjà signalées
  dans le canton, avec filtrage normal des métiers et de la connaissance.
- Tests : `npm run test:combat-commandement`, ajouté au workflow. La suite
  inclut succession, deux escortes, discipline, embuscade locale, défense
  ancrée, renforts, absence de chevauchement en simulation.
- Limites : commandement local sans état persistant, ordres calculés et non
  transmis par messagers, pas de perception du bruit ni d'animation dédiée ;
  le modèle neuronal n'est pas entraîné ni utilisé pour ces décisions.

## Atelier des batailles V1
Aucun impact dialogue : le banc hors jeu utilise des scénarios fictifs
indépendants de la province et ne produit aucun événement que les PNJ
pourraient connaître. Toute future intégration au monde devra publier
les nouvelles de batailles avec leurs sources, dates et délais habituels.
Documentation : `docs/batailles.md` ; tests : `npm run test:batailles`.

## Races et création par profession

Quatre races et dix-neuf professions initiales à la création. Aucun impact dialogue : les habitants
ne réagissent pas encore à la race ni au métier du personnage ; à relier avec la réputation.

## Filière des sorciers : cinq professions (cahier des carrières V1.2)

Apprenti sorcier, puis sorciers du premier au quatrième degré ; cahier de la magie en version 0.2
(document seul). Aucun impact dialogue à cette étape : les maîtres sorciers ne sont pas encore des
personnages, et la suspicion magique, qui passera par les dialogues, n'est pas codée.

## Pas de niveaux, Blessures et blessures critiques

Refonte des règles de combat (complément V1.3 du cahier des carrières). Impact dialogue limité :
les soins du prêtre referment maintenant aussi les blessures critiques (service existant
« Demander des soins »). Les habitants ne commentent pas encore les blessés de la compagnie ; à
relier au sujet « Réfugiés et blessés » quand la médecine (branche L-MED) sera branchée.

## Portes, guet et chemin de ronde ; végétation réglée sur la fluidité

Impact dialogue : les gardes en faction aux grandes portes disent les heures de fermeture et le
péage de nuit (texte fixe, interaction « Parler au garde ») ; le contrôle aux portes parle par le
journal. Ils ne passent pas par les sujets des habitants. Végétation : aucun impact dialogue.

## Habitants : âge, sexe, condition, emplois du temps

Chaque habitant a un profil (âge, sexe, condition) qui règle sa journée et son allure. Impact
dialogue : le titre affiché s'accorde et dit l'âge (« Aïeule », « Apprentie boulangère ») ; pour que
les profils professionnels des dialogues continuent de reconnaître le métier, `profileOf`
(`src/dialogues.js`) lit aussi le métier d'origine (`npc.metier`, `npc.job`). L'activité annoncée
(« joue à la marelle », « fait la sieste ») vient du nouvel emploi du temps. Les sujets ne tiennent
pas encore compte de l'âge : un enfant répond comme un adulte de son métier d'origine. À corriger.

## Familles, société, démographie V2

Ce que les habitants savent : chacun connaît son foyer (ceux qui vivent sous son toit, leur âge,
leur occupation, un deuil récent, l'état de la maison). Rien de ce savoir n'est omniscient : il ne
porte que sur son propre foyer (`prochesDe`).

- Sujet « Vos proches » : la réponse nomme les membres réels du foyer ; la prudence reste (un
  habitant méfiant et peu lié refuse) ; un noble ruiné ne dit pas sa gêne.
- Enfants : ils ne répondent que sur leur journée, leur famille, leur absence de métier ; pour
  tout le reste (commerce, sécurité, routes, aide…), ignorance dite avec leurs mots et renvoi à
  un parent réel du foyer. Ils ne confient pas de tâche.
- Adolescents : ce qu'ils savent est toujours rapporté (« On m'a dit que… »), jamais affirmé.
- Relations : ceux d'un même foyer sont les premiers contacts (`contactsOf`, lien « famille ») ;
  les membres absents (à naître, trop jeunes, morts) n'en sont pas.
- Tests : `tools/test-foyers.mjs` (D01 à D04). La note « un enfant répond comme un adulte » de la
  section précédente est levée.
- Sauvegardes : les noms des habitants générés changent avec cette version ; la mémoire de
  dialogue d'un ancien habitant reste attachée à son identifiant.

## Économie des foyers (V3, étape 1)

Ce que les habitants savent : l'état de leur propre maison, tiré de son économie réelle. Sujet
« Vos proches » : gêne ou prospérité selon l'aisance du jour, vente récente (« Il a fallu vendre
une bête »), faim, mendicité ; la dette et le nom du créancier ne se disent qu'en confiance
(affinité ou franchise suffisante). Sujet « Le quotidien » : une maison qui a faim le dit (adulte
comme enfant). Personne ne connaît les comptes d'un autre foyer. Test : `tools/test-foyers-economie.mjs`
(E12). Sauvegardes : nouvel état `flags.foyersEco`, absent des anciennes parties et créé à la
première visite d'un lieu.

## Dynasties (V4) : identités permanentes, mariages, héritages, migrations

Ce que les habitants savent : leur parenté réelle. Sujet « Vos proches » : ceux de la maison nommés
par leur lien généalogique (y compris gendre, bru, pupille), les proches établis dans d'autres
maisons du lieu (« Ma fille Anna vit chez les Weber »), un mort récent nommé par son lien, et le
fait d'être venu d'ailleurs pour un foyer migrant. Nul ne connaît la parenté ni les comptes d'une
autre famille. L'identifiant d'un habitant est désormais permanent (`pid`) : sa mémoire de dialogue
le suit s'il se marie, change de nom, de métier ou de lieu ; celle des habitants déjà rencontrés
est rattachée à leur nouvel identifiant à la création du registre. Tests : `tools/test-dynasties.mjs`
(G15) et `tools/test-foyers.mjs`. Les faits démographiques (mariages, décès, départs) restent dans
le journal du registre : ils ne sont pas encore des nouvelles que les habitants colportent.

## Régulation, mobilité sociale, lien avec la province (V5)

Impact dialogue limité au sujet « Vos proches » : un parent parti chercher de l'ouvrage au loin est
nommé comme tel (et non comme un mort). Les faits nouveaux du registre (embauche, apprentissage,
aumône, travaux, anoblissement, construction, exode) restent dans son journal : les habitants ne
les colportent pas encore. Aucun impact dialogue : stockage IndexedDB, laboratoire démographique,
contrôle syntaxique, renvoi des effectifs agrégés à l'économie provinciale (les sujets « commerce »
lisent toujours les prix et stocks réels, qui en découlent).

## Clôture du chantier démographique

Aucun impact dialogue : corrections ciblées (mortalité et natalité en temps de disette, colons
bornés par ce que le lieu peut porter, aide limitée dans l'année, réparation d'un registre abîmé à
la lecture d'une sauvegarde). Principe retenu : simuler finement ce que le joueur peut observer,
simplifier ce qui se passe au loin, conserver les conséquences importantes.

## Pack PNJ V3 : personnages articulés

Impact dialogue : le portrait affiché pendant la conversation est tiré de l'apparence réelle de
l'habitant ou du voyageur (peau, cheveux, barbe, coiffe, couleur de l'habit). Aucun changement de
contenu ni d'accès aux sujets.

## Architecture V2 — volumes de maisons et toitures

Aucun impact dialogue : les formes, pignons et détails de granges sont uniquement visuels ; aucun métier, service, lieu, événement, propriétaire ni secret nouveau. Les accès et identités demeurent ceux du plan existant ; les sujets locaux, de production et de reconstruction gardent leurs sources.

## Pack PNJ V3.1 : métiers et fonctions

Impact dialogue : un personnage particulier porte désormais une fonction (`npc.fonction`), d'où
`profession()` tire son profil de connaissances : l'aubergiste sait les rumeurs et les routes,
l'apothicaire et le libraire répondent en érudits, le garde et le capitaine sur la sécurité, le
colporteur et le changeur sur le commerce, le batelier et le débardeur sur l'eau. Les fonctions
déjà reconnues par leur titre gardent leur profil ; aucune connaissance nouvelle n'est créée, seuls
les profils existants sont attribués. Test : `tools/test-metiers.mjs` (M09). Le portrait de
dialogue suit l'allure de la fonction.

## Interface des dialogues — choix contextuels

Quatre questions directes au maximum (le budget diminue en présence de choix
scénarisés ou de services). Elles sont classées par métier, âge, vie quotidienne,
connaissances déjà mémorisées, situation locale, pénurie et service personnel.
Les questions déjà traitées cèdent leur place aux autres, à l'exception d'un
service encore actif. Un enfant ne voit que des questions personnelles ; toute
question saisie librement garde les règles d'ignorance existantes.
Les autres sujets sont regroupés par thèmes, six par page, et les mots-clés
restent accessibles. Tous les sujets précédemment proposés aux adultes restent
consultables. Les boutons de commerce, quête et recrutement ne sont jamais
supprimés : ils restent directement visibles après une réponse générale ;
« Relire » revient au texte scénarisé sans le réinitialiser. Aucun fait nouveau n'est appris par l'affichage du menu ; seules
les questions effectivement posées déclenchent les fournisseurs et les règles
de mémoire habituelles. Les seuls signaux locaux utilisés sont les services
visibles (relais/port), la disette, les fêtes et les signalements publics.
Aucune modification de la sauvegarde, des poids du réseau ni des réponses.
Tests : `npm run test:dialogues-choix` (classement, regroupement, menu,
mots-clés et choix scénarisés).

## Accueil des enfants

Un enfant n'ouvre plus la conversation comme un adulte (« Que puis-je pour vous ? ») : il salue avec ses mots. Test : `tools/test-foyers.mjs` (D01).

## Pack PNJ V3.2 : tenues dynamiques

Aucun impact dialogue sur le contenu : la tenue suit le moment (travail, maison, office, fête, pluie, froid, nuit, deuil, alerte, faim). Le portrait de dialogue suit la tenue du moment. Le deuil et la faim affichés viennent du registre et de l'économie du foyer, que les sujets « Vos proches » et « Le quotidien » disent déjà.


### Densification rurale V1
Le pack `ruraux` propose « Fermes et ateliers isolés » : métier et rayon
de connaissance, modulé par la hardiesse, limitent l'accès aux sites publics.
Un travailleur local connaît sa dépendance et le prix du marché de rattachement
si le simulateur existe. Aucun secret ni événement inventé. Les enfants n'ont
pas accès au sujet ; les autres peuvent ignorer, déformer ou refuser via le
moteur existant. Les sites ne sont cartographiés qu'après découverte sur place.
Tests : `npm run test:sites-ruraux`.

## Peuples de l'Empire : nains, halfelins, elfes

Impact dialogue : l'accueil dépend du peuple (bourru chez les nains, chaleureux chez les halfelins,
distant chez les elfes) ; le titre dit le peuple ; les âges cités (« Vos proches », enfants) sont
ceux du peuple. Les connaissances restent celles du métier et de la fonction : aucun savoir propre
à un peuple n'est encore attribué. Test : `tools/test-peuples.mjs` (P10).

### Vie rurale V2
Le sujet existant `sites_ruraux` donne maintenant le rattachement au marché, le
logement (sur place, village ou chambrée), la phase de la journée, un raid
récent et une ronde passée. Seul le représentant du site témoigne directement ;
les autres habitants conservent leur horizon et les nouvelles militaires
nomment le site effectivement attribué puis suivent le courrier existant.
La carte conserve uniquement le dernier état observé, pas l'état omniscient.
Les profils souterrains génériques n'annoncent aucun secret. Tests :
`test:vie-rurale`, `test:vie-rurale-province`.

## Pack PNJ V3.3 : vie collective (premier volet)

Aucun impact dialogue : seuls changent l'endroit où l'on se tient sur la place et au temple, et la direction du regard. Un habitant se tourne vers le voyageur quand il s'approche, comme avant, mais de plus près (4,5 m).

## Pack PNJ V3.4 : fonctions et métiers placés dans le jeu

Ce que savent les nouveaux personnages : ce que leur fonction leur fait connaître, et pas davantage.
Chaque fonction a un profil de connaissances existant, un horizon (le messager et le négociant
savent loin, le fossoyeur et le tonnelier près) et des sujets proposés d'abord (le bailli : sécurité,
localité, garnison ; le percepteur : commerce, production ; le fossoyeur : religion, localité,
rumeurs ; la sage-femme : famille, localité, réfugiés). Les habitants tirent désormais ces sujets et
cet horizon de la fonction de leur métier. Le contrebandier a le profil d'un voyageur : il ne révèle
rien de plus qu'un autre, et aucun secret n'est ajouté aux faits publics. Aucun fait nouveau n'est
créé : seuls changent l'ordre des questions et la portée de ce qu'un personnage peut savoir.
Tests : `tools/test-metiers.mjs` (M11, M13, M14).

## Marchés et étals

Ce qu'on apprend à un étal : le prix du jour, l'abondance ou la rareté, et le convoi attendu ou
parti — tirés des stocks, des prix et des convois réels de la localité. Ce sont des informations
publiques de marché (ce que tout client voit et entend) ; aucun secret n'y entre. L'étal parle par
le journal, pas par les sujets des habitants ; les marchands présents gardent leur profil de
dialogue. Test : `tools/test-marches.mjs` (C05, C06).

### Ateliers modulaires V4
Le mobilier n'ajoute ni marchandises ni services fictifs. Lorsqu'un poste public a effectivement
été placé, son titulaire connaît le nom de son poste dans le sujet **métier** (aucun choix ajouté).
L'examen donne le nom du titulaire, mais pas sa présence ni des prix inventés. Le poste reste
soumis aux horaires et alertes de la fonction existante. Les stations dont le placement échoue
ne sont pas annoncées ; aucun nouveau fait provincial. Tests : `npm run test:ateliers`.

### Souterrains V3
Même sujet **souterrains**, même indice oral conditionné à l'horizon et à la confiance.
Artisans, forestiers et gardes donnent un conseil général sur les dalles fissurées et les
passages étroits ; ils ne connaissent ni le tracé, ni la présence réelle d'un piège, ni
l'occupant ou le trésor. Aucun lieu nouveau n'est annoncé. Les états des pièges sont
privés au joueur. Les anciennes visites gardent leur description. Tests :
`npm run test:souterrains-v3`, suites de dialogue existantes.

## Souterrains V3 : dégâts des dalles à l'échelle des Blessures

Aucun impact dialogue : les dégâts d'une dalle instable sont ramenés à l'échelle des Blessures (1 à 3 au lieu de 4 à 8), comme les sorts.

### Réseaux souterrains V1
Le sujet **souterrains** existant prend en compte l'existence réelle d'une liaison sous
le lieu évoqué. Seuls gardes, artisans, forestiers et érudits peuvent rapporter une
tradition de passages plus longs, sans certitude, coordonnées, débouché, occupation,
ni information omnisciente. Aucun choix supplémentaire. Aucun renseignement en dehors
des sites fournis à l'horizon du PNJ. Tests : `test:reseaux` et suites dialogue.

## Bivouac et services d'auberge

L'aubergiste propose « Les services de la maison… » : ration, repas, bain, tournée, armes, et
parfois un vieux routier. La tournée ne dit que l'état réel des localités voisines connu par les
charretiers (pénurie de plus de deux jours, dégâts, convoi attendu vers ici) ; sinon l'aubergiste
dit ne rien savoir. Aucun secret de donjon, de PNJ ou de quête. Le bivouac lui-même n'a pas
d'effet sur les conversations. Test : `tools/test-bivouac.mjs` (B11).

## Défense locale et cités souterraines V1
- Le raid stratégique conserve sa cible (rurale **ou** urbaine). Pour une cible urbaine, la destination est inscrite dans l'événement et la perte économique n'est comptée qu'une fois ; un raid repoussé ne détruit pas de stock. Les événements urbains alimentent un registre léger par localité, persistant dans l'état provincial.
- Les signaux confirmés du canton et les raids récents alimentent le guet, les portes et les barricades existantes. Un signal régional n'est pas présenté comme un pillage local ; état de combat en direct et occupation ne sont pas simulés. Les barricades sont remises à jour à l'entrée dans la zone.
- Les sujets existants sécurité/garnison lisent uniquement les incidents locaux et le signal du canton, sans ajouter de sujets au menu. Les habitants nains peuvent décrire leur propre cité dans les sujets souterrains/garnison ; les gens de la surface ne connaissent pas automatiquement le réseau.
- Dix cités (cinq naines habitées, trois repaires d'hommes-rats, une nécropole, une citadelle de brigands), deux niveaux chacune, branchées sur des galeries existantes. Géométrie, modules, personnages et monstres déjà présents dans le projet ; aucune nouvelle économie ni population provinciale. Pas de nouveau chemin dans les donjons déjà générés. Les ennemis tués restent morts au repos ; les zones se reconstruisent à la lecture par identifiant stable. Le temps provincial suit le lieu de rattachement lorsque disponible.
- Limites : plans de base réutilisés, pas de commerce souterrain, pas de sièges ni de guerre entre cités, pas de nouveaux modèles, pas de carte ou d'indication publique des accès. Seuil d'alerte 40 et durée deux jours : choix de réglage V1.
- Tests : `npm run test:defense-cites`, vérification des seuils, destinations, accès réciproques, construction 3D, PNJ et types de monstres.

## Médecine

Les habitants qui soignent (rebouteux, sage-femme, herboriste, apothicaire, chirurgien-barbier)
proposent « Demander des soins… » en plus de la conversation : panser, opérer selon leur art,
vendre des pansements. Ils ne disent que ce qu'ils voient — l'état des blessés devant eux — et
renvoient au chirurgien ou au prêtre ce qui les dépasse. Le guet des portes indique le
chirurgien-barbier dans les villes. Aucun secret. Test : `tools/test-medecine.mjs` (M06).

## Guerre souterraine V2
- Un registre provincial versionné pour 73 galeries et 10 cités : propriétaire, emplacements de garnison (6 ou 24), réserves bornées, ordres et incidents récents. Les conquêtes ne se propagent que par les liaisons existantes ; les pertes, transferts et recrutements sont comptés une seule fois. La population civile n'est pas simulée. La zone occupée par le joueur ne change pas de garnison au milieu de l'exploration.
- Nains : reconquête des voies, mines et cités d'origine ; hommes-rats : expansion opportuniste ; peaux-vertes : mines et voies ; morts-vivants : cryptes et passages anciens ; brigands : refuges et galeries. Les cités peuvent subir un blocus (leurs réserves s'épuisent, sorties et attrition) et être prises si la garnison est vaincue. Recrutement limité aux réserves de la cité native, qui peuvent se reconstituer lentement en paix.
- Le plan ne change pas : la garnison est remplacée selon l'occupant réel lors de l'entrée. Les civils nains ne sont visibles que tant que leur cité est tenue par les nains. Les gardes nains utilisent les personnages articulés existants. Un emplacement de renfort reçoit un identifiant nouveau ; une mort du joueur est retirée du registre exactement une fois. Les morts de V1 sont importés une fois. La sauvegarde provinciale fait autorité ; la copie du joueur sert au premier rendu avant la réponse du serveur.
- Les signaux du guet n'apparaissent que si une garnison de surface existe ; un débouché peut être condamné trois jours à l'entrée, jamais à la sortie. Les incursions hostiles proches d'un débouché (3,5 km au maximum, délai minimal 28 jours par galerie) alimentent le journal de raids existant. Une attaque réussie retire une fois 4,5 % du stock du marché ciblé, une attaque repoussée ne retire aucun stock ; les pertes souterraines sont prises sur la garnison existante. Pas de nouvelle armée impériale créée par ce module ni de pertes impériales fictives.
- Dialogues : sujets existants de sécurité/garnison/souterrains. Seuls les occupants nains parlent d'un combat ou siège de leur propre cité/galerie ; la surface reçoit les signaux confirmés du guet et les nouvelles du raid, à partir de la localité réellement touchée, par courriers. Aucun accès révélé par ces faits, aucun nouveau sujet ajouté.
- Limites : sièges et incursions résolus à l'échelle stratégique (aucun combat entre PNJ représenté), passages condamnés par une règle d'accès (pas de mur 3D supplémentaire), pas de simulation de civils, pas de commerce souterrain ni carte stratégique dédiée. Valeurs et fréquences de V2 expérimentales.
- Vérification : `npm run test:guerre-souterraine` : bilan sur un an, graphes/connectivité, conquête et verrou de zone active, migration d'anciens morts, rechargement du registre JSON, rendu des galeries et des cités, raid économique unique, dialogue local. Les poids neuronaux restent inchangés.

## Architecture naine V1 — surface, massif et halles souterraines
- Quinze lieux existants reçoivent une architecture originale : trois forteresses de montagne, trois comptoirs miniers, trois vigies, deux bastions ruinés et quatre bastions de surface. Aucun identifiant, position de site, graine de donjon ou réseau n'est modifié. Les noms historiques et les anciennes sauvegardes sont conservés.
- Les plans prennent la pente réelle pour orienter le portail vers l'aval ; la cour est taillée dans le versant, l'approche suit une rampe de pente longitudinale maximale de 25 %, les semelles compensent les différences de niveau. Les collisions couvrent aussi les parcelles voisines ; les plantes et cultures ne sont pas générées sur les ouvrages. Les portails remplacent les trappes des sites équipés d'un donjon. Les retours utilisent une position libre de la cour.
- Les cités naines reçoivent des traverses monumentales, statues et équipements miniers issus des mêmes modules, sans changer les cases des garnisons ou les accès. Les mines et l'architecture sont des décors jouables ; pas d'ascenseur fonctionnel, gouffre traversable ou lac souterrain dans cette version.
- Dialogue : le sujet existant `lieux` signale l'architecture visible du lieu connu, sans révéler l'entrée souterraine, le propriétaire ou la garnison. L'examen du site décrit les ouvrages effectivement présents. Pas de nouveau choix ni d'annonce dans les villages hors horizon.
- Tests : `test:architecture-naine`, `test:guerre-souterraine`, `test:reseaux`, suites de dialogue. Le générateur `exporter:architecture-naine` exporte 18 modules et 5 assemblages glTF avec recettes JSON. Les modèles et recettes originaux sont CC0.
- Limites : approche locale de 27 m, pas de nouveau chemin provincial jusqu'aux routes éloignées, pas de population supplémentaire ni d'activité économique naine créée. Les forteresses constituent les façades et avant-cours des donjons existants, pas des forteresses entièrement visitables étage par étage en extérieur.

## Province et guerre souterraine chargées sous terre

Aucun impact dialogue : la province (et la guerre souterraine) se charge et avance aussi quand la compagnie est sous terre ; auparavant, une partie reprise dans une galerie ou une cité ne la chargeait pas.

## Animaux domestiques et enclos en murets (étables, porcheries)
- Deux nouveaux types de sites ruraux : `etable` (Bouvier) et `porcherie` (Porcher), avec enclos en murets de pierre sèche. La `bergerie` existante est ré-enclosée en murets (au lieu de clôtures bois).
- Le sujet existant `sites_ruraux` connaît les nouveaux mots (« étable », « porcherie ») ; les filtres par rôle (paysan, forestier) incluent les nouveaux types. Aucun nouveau sujet au menu.
- Le bétail (moutons, cochons, vaches, taureau + jeunes au printemps) est matérielisé autour des sites d'élevage ; le PNJ du site peut en parler via le sujet existant, sans fait inventé : seuls l'état réel du site (actif/sinistré) et sa localisation sont exposés.
- Tests : `test:sites-ruraux`, `test:vie-rurale`, `test:vie-rurale-rendu`, `test:dialogues`, `verifier:dialogues`.

## Vie pastorale : aléas du troupeau, transhumance, murets enrichis
- Aléa quotidien du bétail (~1 % par site d'élevage et par jour) : naissance, maladie bénigne, production (lait, laine). État agrégé par site dans `sim.rural` (naissances comptées, dernière maladie, production cumulée), jamais individuel. Hooké dans le cycle journalier (`daySteps`).
- Transhumance : en été, bergers et bouviers (bergerie, étable) montent aux estives. `horaireRural` et `logementRural` prennent la saison en compte : le PNJ loge au chalet d'altitude et garde le troupeau dehors le jour. Le dialogue du PNJ reflète ce changement via le sujet existant `sites_ruraux` (le libellé d'horaire change, aucun fait inventé).
- Murets des champs enrichis : moellons en assises décalées, hauteur variable, pierres de chant, pierres descellées (terrain.js).
- Tests : `test:sites-ruraux`, `test:vie-rurale`, `test:vie-rurale-province`, `test:vie-rurale-rendu`, `test:dialogues`, `test:dialogues-province`, `verifier:dialogues`.

## Bétail visible et proies hors de la menace du bivouac

Aucun impact dialogue : le bétail apparaît désormais autour des sites d’élevage (un test d’emprise l’en empêchait), et le gibier comme le bétail ne comptent plus dans ce qui rôde autour du bivouac.

## Consolidation V1, lot 1

Aucun impact dialogue : retrait de modèles et de code inutilisés, prix de base des étals importés de la simulation, règles de consolidation dans `AGENTS.md`, état des lieux dans `docs/consolidation-v1.md`.

## Consolidation V1, lot 2 : sauvegardes et effectifs

Aucun impact dialogue : format de sauvegarde et comptabilité des combattants. La garnison annoncée par les habitants est un peu plus faible quand une patrouille est dehors, ce qui est exact.

## Registre territorial et moulins (lot 3A, début du 3B)

Le meunier parle de son moulin tel qu'il est : « tant que la Stir coule » près d'un cours d'eau,
« tant que le vent souffle » ailleurs — d'après la règle commune (`src/moulins.js`), qui lit la
géographie réelle. Le registre territorial (`lieuConnuDe`) dit ce qu'un habitant peut savoir
d'un lieu : dans son horizon, jamais les souterrains. Il n'ajoute aucun fait aux dialogues
existants. Tests : `tools/test-territoire.mjs` (T08, T09).

## Lot 3B : composition commune, terrain sur le registre, relief, installations

Aucun impact dialogue : la composition des fermes, hameaux et moulins, le test d'emprise du terrain, le relief et le référencement des campements ne changent ni ce que savent les habitants ni leurs services. Les tenanciers des lieux-dits sont inchangés (même empreinte).

## Campements placés, bivouac de la compagnie localisé

Aucun impact dialogue : les campements gagnent tous un emplacement (les rumeurs et rapports de sécurité lisent les mêmes effectifs par secteur) ; la position du dernier bivouac n'est connue d'aucun habitant.

## Lot 3C : référentiel commun des PNJ

Les ouvriers des sites ruraux portent désormais une fonction du référentiel (`METIERS`) : leur
horizon et leurs sujets en découlent (bouvier 14 km, porcher 10 km, maraîcher 12 km ; métier,
production, nature, localité, commerce). Le maraîcher des foyers suit la même fonction au lieu
de celle du fermier. Rien d'autre ne change dans ce que disent les habitants : mêmes noms, mêmes
mémoires de dialogue. Les sentinelles et les réfugiés ont une fiche mais pas de conversation
nouvelle. Test : `tools/test-pnj.mjs` (P05).

## Rendu végétation V1

Aucun impact dialogue : seuls les niveaux de détail graphiques, les lots instanciés
et la qualité adaptative changent. Les espèces, leur position, leurs collisions et
les informations accessibles aux PNJ restent identiques.

## Rendu végétation V2

Aucun impact dialogue : fondu visuel et filtrage des images uniquement ;
positions, rencontres, collisions et informations de la province inchangées.

## Rendu terrain V3

Aucun impact dialogue : seul l'ordre de chargement des parcelles et la limite
visuelle temporaire changent. Les lieux, populations et connaissances restent identiques.

## Rendu lumière V4

Aucun impact dialogue : éclairage et ombres de contact extérieures uniquement,
sans changement de collision, visibilité tactique, météo réelle ou connaissance.

## Rendu sol V5

Aucun impact dialogue : les éléments bas sont exclusivement des décorations
visuelles, sans récolte, collision, économie ou connaissance nouvelle.

## Rendu architecture V6

Aucun impact dialogue : visibilité graphique des détails seulement, sans
changement de lieu, accès, collision, connaissance ou état de la population.

## Rendu horizon V7

Aucun impact dialogue : les silhouettes lointaines se fondent dans le décor
sans découvrir un lieu, annoncer un nom, créer un PNJ, une collision ou modifier
les connaissances. Les annonces déjà existantes des sommets sont conservées.

## Coefficients de déplacement consignés

Aucun impact dialogue : décision de conception notée dans `docs/consolidation-v1.md`, non réalisée.

## Végétation : plus de trame de points

Aucun impact dialogue : chaque arbre change de représentation d'un coup, à son propre seuil, au lieu d'un fondu tramé visible à l'arrêt.

## Flou des lointains ; mouchetis des arbres corrigé

Aucun impact dialogue : passe de rendu (flou progressif au loin) et correction d'un tirage calculé au pixel dans le nuanceur de la végétation.

## Végétation : seuil propre à chaque arbre, hystérésis, fondu étroit, modèles accordés

Aucun impact dialogue : transitions de niveau de détail des arbres (rendu seulement).

## Correctif graphique V7.1
Aucun impact dialogue : raccord atmosphérique et précision des UV répétées,
sans effet sur la simulation, les accès ou la découverte.

## Rendu V7.2
Aucun impact dialogue : géométrie végétale fixe, élimination des lots hors champ et flou adaptatif, sans effet sur la simulation.

## Flou des lointains coupé par défaut

Aucun impact dialogue : réglage de rendu (le flou masquait le lointain ; il reste disponible par `api.flou(true)`).

## Construction commune (lot 4A) : une palette, une fabrique de pièces, les maisons des sites isolés par le moteur des villes

Aucun impact dialogue : les sites ruraux gardent leurs identifiants, leurs portes, leurs intérieurs et leurs habitants ; seul l'aspect extérieur de leurs maisons change (celui du pays).

## Architecture V3 : peuples des sites ruraux, états délabré et abandonné, raccords

- Sites ruraux tenus par des halfelins (95) ou des nains (44) : leur habitant porte ce peuple (`pnjRural().race`), tiré
  de l'implantation. Les conversations existantes par peuple s'appliquent (accueil halfelin de `dialogues.js`) ; aucun
  fait nouveau n'est ajouté aux sujets, aucun secret. Contrôle : `test-construction.mjs` C08 (le peuple de l'habitant est
  celui du site), `test-pnj.mjs` (nom inchangé).
- Aucun impact dialogue pour le reste : aspect des bâtiments (fonction, aisance, délabré, abandonné), niveau de détail,
  raccords au sol. Les états viennent des dégâts et de la pénurie que les habitants commentent déjà.

## Habitat fonctionnel V1

Aucun impact dialogue : les services, titulaires, métiers et sujets existants
sont conservés ; seules la taille des locaux et la répartition des pièces et
du mobilier changent.

## Parole libre : modèle de parole du jeu

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Question tapée au clavier | Un transformeur de 9,5 millions de paramètres, entraîné pour le jeu (`parole-modele.js`, poids `assets/ia/parole.bin`), redit avec la voix du personnage la réponse choisie par le moteur | Il ne reçoit que cette réponse, le profil visible (métier, peuple, âge, lien, titre) et la question ; jamais l'état du simulateur ni un fait refusé |
| Noms et nombres | Masqués avant le modèle, remis après ; une fente absente ne peut pas être produite | Le modèle ne peut ni inventer ni écorcher un nom ou un chiffre |
| Contrôle | Confiance du modèle (log-probabilité moyenne, seuil `SEUIL`), information perdue, mot inconnu du vocabulaire, métier, nombre ou créature que le moteur n'a pas dits, répétition, sortie du rôle : jusqu'à trois tirages, puis la réponse du moteur | Contrôle lexical et de confiance : une tournure maladroite peut passer ; hors sujet, c'est le plus souvent la réponse du moteur qui s'affiche |

Le sujet, le ton (franc, prudent, rumeur, refus…) et la mémoire restent ceux du moteur : la question tapée est d'abord
reconnue par `topicOf`, comme avant. Poids figés, calcul dans un worker, aucun appel réseau autre que le fichier des
poids. Sauvegardes inchangées. Exemples d'entraînement tirés des vraies réponses du moteur dans la province
(`tools/parole/`), reformulés hors jeu par Gemma 4 E2B (Apache 2.0). Tests : `npm run test:parole`.

## Compréhension des questions tapées

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Question tapée | Un réseau de 2,1 millions de paramètres (`comprendre.js`, poids `assets/ia/comprendre.bin`) choisit le sujet du moteur, même sans ses mots-clés : 72 % de questions reformulées reconnues contre 36 % | S'il hésite, `topicOf` décide, comme avant ; le sujet reste traité par le moteur, avec ses connaissances, ses refus et sa mémoire |
| Intentions | Mission (vers le sujet `aide`), salutation (vers `quotidien`) ; négociation, adieu, remerciement, menace et hors sujet reconnus mais encore sans réponse propre | Les actes de négociation viendront avec le générateur de quêtes |
| Packs ajoutés | Prototype tiré de l'intitulé, des alias et des mots ; ne l'emporte jamais sur les mots-clés | Une dizaine de questions d'exemple et 30 s d'entraînement le mettent au niveau des autres sujets |

Aucun fait nouveau n'est exposé : le réseau ne fait qu'orienter vers un sujet existant. Poids figés, sauvegardes
inchangées. Tests : `npm run test:comprendre`, mesures : `node tools/parole/audit/comprendre.mjs --modele assets/ia/comprendre.bin`.

## Dialogue à choix d'abord : relances et réponses variées

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Choix proposés | Restent le mode par défaut : 3 à 5 questions selon le métier, l'horizon, la mémoire, la confiance et les événements (`choixDialogue`), sans passer par le réseau de compréhension | Inchangé |
| Relances | Après une réponse franche, prudente, rumeur ou déformée, les sujets qui la prolongent passent en tête avec une question de suite (« C'est de quel côté ? », « Faut-il s'en inquiéter ? ») ; rien après un refus ou une ignorance, ni pour un sujet déjà abordé | Ce sont des sujets existants : mêmes connaissances, mêmes refus ; les relances d'enquête, de quête et de négociation viendront avec le contrat de faits |
| Réponse à une question déjà posée | Le modèle de parole varie la formulation de la réponse du moteur, avec le même contrôle et le même repli | Seulement à partir de la 2e fois : la 1re réponse reste immédiate |

Les trois modes (choix, mots-clés, question libre) passent par le même `answer` du moteur. Toutes les actions
(services, rations, quêtes) restent accessibles par les choix, sans clavier. Sauvegardes inchangées.
Test : `tools/test-dialogues-choix.mjs`.


## Contrat de faits et relances d'enquête

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Contrat de faits | Deux champs optionnels : `lieu` et `temoin` ; la certitude (observé, rapporté, rumeur, périmé, erroné) est déduite de `hops`, `quality`, `ttl`, `temoin` et du ton de la réponse | Aucun registre nouveau : `normalizeFact` borne les champs, les fournisseurs existants restent valides tels quels |
| « Qui vous l'a dit ? » | Le PNJ cite la source du fait (ou dit l'avoir vu), avec la date relative, et précise « ça a pu changer » pour une rumeur ou un fait périmé | Refus si le fait est confidentiel et la confiance basse, ou si le PNJ est peu honnête ; une version déformée reste vague (« tout le monde le dit ») |
| « Pouvez-vous préciser ? » | Seulement après une réponse prudente, rumeur ou déformée : donne le détail du fait (ou sa version déformée) | Rien au-delà du `detail` du fait ; refusé pour un secret |
| « Où exactement ? » | Indication de carte approximative (niveau ≤ 2) ou texte `lieu` | Jamais après une version déformée |
| « Qui d'autre pourrait savoir ? » | Oriente vers un proche du PNJ (`contactsOf`) plus compétent sur le sujet, sinon vers un métier | Jamais vers soi-même ; aussi après « je ne sais pas » |

Les relances ne portent que sur la dernière réponse du jour, ne se répètent pas, et occupent au plus 2 des
3 à 5 choix. Le modèle de parole ne fait que reformuler leur texte. Mémoire du PNJ : `dernier` et `relances`
(optionnels, les anciennes sauvegardes se relisent). Test : `npm run test:dialogues-relances`.

## Agriculture et paysages ruraux V1
Aucun impact dialogue : les cultures et la saison sont déjà décrites par le
terroir existant. Ce lot change le rendu et le point de travail des paysans, sans modifier production, lieux,
connaissances, événements ni sauvegardes.

## Emprises : les dépendances ne se posent plus sur une auberge agrandie

Aucun impact dialogue : correction de placement (granges et entrepôts chevauchaient 287 auberges agrandies) ; aucune maison de service ni aucun habitant n'est déplacé.

## Déplacements et fatigue V1

- Les compagnons disent leur fatigue au journal quand leur état se dégrade (`remarque` de `fatigue.js`) : ce sont leurs
  propres sensations, pas un savoir sur le monde. Contrôle : `test-deplacement.mjs` D09.
- Aucun impact dialogue pour les habitants et les voyageurs dans cette V1 : leur savoir sur l'état des routes (boue,
  voies abandonnées) existe déjà et n'est pas modifié. Les commentaires de voyageurs sur la fatigue viendront avec
  l'extension aux groupes.

## Voyage et logistique V2, lots 1 à 3 : haltes, charge, cartes de voyage

- Les vieux routiers des auberges enseignent désormais aussi trois cartes de voyage (« Passes du marais », « Trace dans
  la neige », « Onguent des marcheurs ») : c'est le mécanisme existant (`routierDe`, sujet « services de la maison »),
  dont le tirage porte sur toutes les cartes de rencontre. Ce savoir est celui d'un voyageur, pas un fait de la
  simulation ; aucun secret. Contrôle : `test-deplacement.mjs` D12 (les cartes de rencontre sont dans ce tirage),
  `test-bivouac.mjs` B11.
- Aucun impact dialogue pour les haltes, les pauses repas et la charge : ce sont des gestes de la compagnie.
- Quêtes : rien d'ajouté dans ce lot.

## Pack Brigands et Campements V1

Aucun impact dialogue : aspect et comportement des brigands dans leurs camps. Ce que les habitants savent des camps
(rumeurs, constats de patrouille) vient toujours des effectifs et des événements de la simulation, inchangés.

## Voyage et logistique V2, lot 4 : montures et animaux de transport

- Le maître de relais (`groom`, `content/base.js`) propose « Les écuries : bêtes, harnais, pension… » ; le forgeron
  (`smith`) propose de ferrer. Chacun parle de ce qu'il vend : l'offre vient de la taille du lieu (`offreEcurie`), les
  prix de `prixAnimal`, la pension due de `coutPension` — des données réelles du module, aucun événement inventé, aucun
  secret. Contrôle de contenu et d'accès : `test-montures.mjs` M10 (écuries chez le maître de relais, ferrage chez le
  forgeron, rien chez l'aubergiste) et M08.
- Quêtes : rien d'ajouté dans ce lot (escortes, convois et livraisons viendront avec les véhicules et les caravanes).

## Missions, négociation et politique (lot 2)

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| « Besoin d'aide ? » | Un commanditaire propose une vraie mission (raison, prix, délai, conditions, approches possibles) ; sinon un habitant oriente vers celui qui en a une, s'il le connaît ; sinon la réponse ordinaire (petit service de ration) reste | Gestionnaire `missions.js` ; il faut un fait connu du PNJ (contrat de faits, champ `ref`) ou un besoin réel, et des moyens. La plupart des habitants n'ont pas de mission |
| Traquer une bande | Après un pillage (défense locale) ou un raid du canton, la garde, un notable, un marchand, un aubergiste, ou un paysan ou artisan du lieu frappé | Accomplie quand la bande n'existe plus et que la compagnie l'a combattue ; prise par d'autres si elle disparaît sans elle |
| Négocier des vivres | Disette ici et voisin qui a du grain (économie) : un marchand, un aubergiste, un notable ou un prêtre envoie négocier | Accomplie à l'arrivée au village voisin ; la livraison passe par l'économie (`livraisonConvenue`) ; sans objet si la disette cesse |
| Négociation | Prix, délai, avance, conditions : une fois chacun ; réponse selon les moyens, l'urgence, la confiance, la prudence et la réputation connue | Jamais au-delà des moyens ; pas de délai si c'est urgent ; pas d'avance à un inconnu |
| « Qui tient le pays ? » (pack `politique`) | Rivalités, alliances, intérêts divergents selon le rang et l'horizon ; secrets réservés aux membres | Sources : économie (querelle du grain), stratégie (guerre contre les bandes proches), packs |
| « Ce qu'on dit de nous » | Les actes de la compagnie (missions réussies ou manquées) se savent sur place, puis à 20 km par jour | Journal `politique.actes`, idempotent |

Interface : 3 choix de mission au plus (accepter, négocier…, refuser ; puis rendre compte, renoncer), le total reste
de 3 à 5. Les missions acceptées sont au journal. Sauvegardes : `missions`, `politique`, `arrivees`, `coupsContre`
s'ajoutent, tous optionnels. Test : `npm run test:missions`.

## Initiative des PNJ, quêtes à étapes et nouvelles portées (lot 3)

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Caractère et objectifs | Traits (sociable, honnête, prudent, hardi, ambitieux, rancunier) et objectifs du moment (protéger le bourg, nourrir les siens, obtenir réparation, faire affaire, garder ses secrets) | Personnalité de la mémoire, hardiesse, métier, aisance, faits connus ; calculés à la demande pour les seuls PNJ présents (`pnj-initiative.js`) |
| Initiative | Un habitant proche peut interpeller la compagnie : avertissement, demande d'aide, mission, reconnaissance (avec prime d'une garde ou d'un notable), menace, proposition commerciale | Au plus un par lieu et par jour, trois PNJ examinés, jamais en combat ni panneau ouvert ; une mission ou une prime passe par le gestionnaire des missions |
| Agir sans quête | Une bande détruite par la compagnie entre dans la réputation (acte « spontané ») ; une mission qui la visait se règle d'elle-même et le commanditaire paie 60 %, une fois | Les coups portés sont comptés par bande (`coupsContre`) ; la bande doit avoir disparu dans la simulation |
| Butin volé | Quête à deux étapes (trouver le receleur par un habitant bien informé, puis racheter ou reprendre le butin), information incomplète, rivale de la traque de la garde : traiter avec les brigands fâche le capitaine | Choix de tiers (au plus 2) dans le dialogue d'un autre habitant ; prix du rachat tiré de l'offre |
| Nouvelles | Portées par un convoi marchand qui emprunte le tronçon, la patrouille qui fait ce trajet (sécurité), le messager d'un relais à l'autre (nouvelles urgentes), sinon des voyageurs qui ne passent pas tous les jours ; la source dit le porteur | Réseau existant (`dialogue-nouvelles.js`) ; les actes de la compagnie y partent de leur lieu, la réputation suit ce réseau (le repli à 20 km/jour ne sert que sans réseau) |

Interface : les choix de mission ou de tiers remplacent les relances, le total reste de 3 à 5. Sauvegardes :
`initiatives`, `primes`, `appliques` et les étapes des offres s'ajoutent, tous optionnels. Corpus : `tools/parole/entrees-actes.mjs`
(réponses réelles des nouveaux actes, dans `tools/parole/corpus-v2/`), sans réentraîner. Test : `npm run test:initiative`.

## Interactions sociales et résolutions sans combat (lot 4)

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Actes sociaux | Persuader, marchander, intimider, mentir, glisser quelques pièces, rassurer, donner sa parole, accuser preuve à l'appui, en appeler à l'autorité, proposer un compromis | `src/social.js` : la chance (5 à 95 %) vient de la caractéristique de carrière (SOC, CD, INT, FM) et de son plan d'avancement, des gains de carrière reliés (`carrieres/jeu.js` : persuasion, marchandage, tromperie, intimidation, autorité), des savoir-faire de la carrière, de la carrure, de l'armure et de l'arme pour intimider, du rang social tiré de la carrière, et côté PNJ du caractère, de la confiance, de la réputation connue et des parjures passés |
| Qui parle | Chaque acte affiche le meilleur orateur et sa chance ; quand l'écart entre membres atteint 10 points, un bouton « Orateur : … » permet de choisir | Les morts ne parlent pas ; aucun membre n'est inventé |
| Issues | Réussite nette, réussite, demi-succès, échec ; chaque enjeu ne se tente qu'une fois | Le dé est tiré par le moteur ; un acte ne révèle qu'un fait que le PNJ sait, une somme dans ses moyens |
| Enjeux reconnus | Prix d'une offre de mission, parole donnée (avance et échéance), fait refusé ou gardé, faux compte rendu (« c'est fait »), patrouille demandée à la garde ou au bourgmestre contre une bande traquée, receleur dénoncé, compromis entre la garde et la marchande rivales | Au plus quatre actes par conversation, derrière un seul bouton « Convaincre… » : la conversation garde 3 à 5 choix |
| Suites durables | Un mensonge est démenti par le monde (bande toujours vivante, mission non tenue, faux mandat) ; une parole est tenue ou trahie à l'échéance ; une menace laisse une rancune. Affinité, réputation du village (et de la faction des brigands si on les dénonce), dette du payé indu ; le PNJ trompé vient menacer la compagnie | `bilanSocial` à chaque conversation ; effets idempotents par identifiant ; la réputation passe par le journal des actes et donc par le réseau des nouvelles |
| Résolutions sans combat | La patrouille demandée est une vraie patrouille de la simulation (`demanderPatrouille` : signalement et escarmouche) ; si la bande tombe, la traque compte, payée à moitié (30 % en demi-succès) ; la preuve fait saisir le butin, ce qui clôt l'étape de rachat | La simulation décide des pertes ; aucune issue n'est écrite par le dialogue |

Corrections après relecture : la chance lit la valeur acquise (profil de départ et gains achetés), jamais le plan
d'avancement ; les savoir-faire permanents de toutes les carrières suivies comptent (`knowHowIds`, barème
`SAVOIRS_SOCIAUX`) ; un fait obtenu par pression repasse par le contrat de faits (`revelerFait` : même phrase, même
journal, même provenance et même certitude qu'une réponse ; un secret ne sort en entier que sur une réussite nette, une
menace peut faire déformer) ; une tentative par enjeu et par PNJ (`tentes`), retentable après 7 jours avec une pénalité,
sans contournement par l'orateur ou le lendemain ; les affaires non réglées (promesses en cours, mensonges ni démentis
ni couverts, dettes, menaces) restent dans `flags.social`, hors de la mémoire bornée des PNJ, et une dette se rembourse ;
l'estimation est qualitative par défaut (très difficile à très favorable), le pourcentage et les principaux modificateurs
s'affichent en mode détaillé (bouton « Détail des chances », préférence locale). La matrice des compétences et de leurs
usages est produite depuis le code : `docs/matrice-competences.md`.

Interface : bouton « Convaincre… » dans la conversation, quand un enjeu existe ; au plus quatre actes, l'orateur et Retour.
Sauvegardes : `flags.social` (mensonges, promesses, parjures, dettes) et `memoire.social` (menaces, faits obtenus), tous
optionnels ; les anciennes parties se relisent sans migration. Corpus : `tools/parole/entrees-actes.mjs` y ajoute les actes
sociaux joués par la compagnie du jeu (`corpus-v2/`), sans réentraîner. Test : `npm run test:social`.

## Parole V2 : fidélité au moteur

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Compétences sociales | Les actes se lisent sous un nom de compétence (Charme, Marchandage, Intimidation, Corruption, Commandement, Savoir ; Commérage pour « Qui d’autre ? », Intuition pour la retenue) ; le PNJ oppose Calme, Intuition ou Évaluation selon son caractère, avec les poids des règles V1 (un bonus par métier attend une décision d’équilibrage) | `src/competences-sociales.js` ; rien de nouveau n'est acheté ni stocké : caractéristique acquise, talents et savoir-faire existants |
| Degrés | Six nuances, de la réussite exceptionnelle (une faveur de plus) à l'échec catastrophique (conversation rompue pour la journée, scandale si l'on a menacé, acheté ou trompé la garde ou un notable) | Les quatre issues du lot 4 en restent la lecture courte, aux mêmes seuils |
| Phrases tapées (complément) | Les dialogues classiques et les mots-clés restent la règle. Une phrase tapée ne joue un acte social que si l'intention est nette (réseau très sûr, ou réseau et indice sûr d'accord) et qu'un seul enjeu s'y prête (ou celui de la mission en cours) ; sinon, dialogue classique, sans jet | Réseau de compréhension existant, réentraîné avec neuf intentions sociales, même taille ; le modèle de parole ne fait que redire |
| Répliques | Contrôle du sens : noms, nombres et métier redits, négations, ouï-dire, repères de lieu, de temps et de météo gardés, aucune phrase ni presque aucun mot ajouté, aucun mot tiré contre l'avis du modèle ; sinon, la phrase du moteur | Banc indépendant : 1,1 % de répliques fausses affichées, contre 19,5 % au départ (`tools/parole/audit/README.md`) |
| Rumeurs | Un nom de lieu en tête d'un fait rapporté garde sa majuscule (« On m’a dit que Wolfsbach… ») | `minusculeInitiale` (`src/dialogues.js`) |

Le modèle de parole livré reste la V1 : réentraîné puis affiné sur le corpus V2 (actes sociaux et degrés), il reformulait
davantage mais une réplique acceptée sur trois restait fautive. Tests : `npm run test:parole-fidelite`, `npm run test:social`.

### Réunion avec la base (transports, vie nocturne, bivouac V2)
- Les sujets ajoutés depuis l'entraînement (montures, signalements) ne décident plus seuls. Ils passent par les mots-clés,
  et le réseau est relu parmi ses classes apprises. Ils ne masquent plus une intention sociale.
- Oppositions des PNJ : les poids des règles V1 sont rétablis à l'identique, y compris −20 pour intimider la garde.
  Aucun bonus de métier n'est ajouté sans décision d'équilibrage.

## Compétences et aventure V1

| Système | Enrichissement | Sources et limites |
| --- | --- | --- |
| Lieux remarquables | Sept lectures selon la compagnie : âge (érudition), facture naine, ce qui dort dessous (observation), qui le hante (érudition ou formation religieuse ou arcanique), second accès (infiltration ou escalade), ce qu'on voit d'une tour ou d'un refuge, traces alentour (pistage) | Patine du lieu, souterrain du lieu et ses monstres, groupes réels de la simulation ; demi-succès incomplet ou faux (noté incertain), échec retentable le lendemain ou par un autre compagnon |
| Carnet des découvertes | Journal (« Découvertes de la compagnie »), repères sur la carte (pointillés si incertain), correction d'une lecture fausse par une meilleure | `flags.decouvertes`, optionnel ; l'exactitude n'est jamais montrée |
| Contrat de faits | Une découverte signalée à un habitant devient un fait de ce lieu (ouï-dire de la compagnie, nouvelle si c'est un camp), dans son sujet et dans le sujet « Ce que des voyageurs ont signalé » | Pack `decouvertes` (`src/decouvertes.js`) ; rien n'est connu avant d'être dit ; une lecture fausse se répète, mais ne porte aucune référence et ne fait lever aucune mission |
| Quêtes | Un camp signalé à la garde ou à un notable fait proposer une traque ; signaler le repaire d'une traque acceptée rend l'appel à l'autorité plus sûr (+20) et la patrouille plus forte | Modèle `traque_bande` existant ; la bande doit exister dans la simulation |
| Confidence ou ignorance | Un compagnon attentif sent si le PNJ retient ce qu'il sait (on peut le convaincre) ou n'y a pas accès | Mémoire réelle du PNJ ; aucun indice sans œil exercé |
| Enquête | Un enquêteur de la compagnie (enquête, commérage, contacts) obtient un nom de plus à « Qui d'autre pourrait savoir ? » | Contacts réels du voisinage |

Effets continus sans test pendant la marche : fatigue (Marche, Infatigable, Résistance climatique), discrétion face aux
monstres (Pas silencieux, Ombre, Marche silencieuse ; la compagnie se repère à son membre le plus bruyant), portée de
découverte (Vue perçante), repérage à distance d'un lieu (une fois par lieu et par jour), pièges sentis sous terre (Sens du
danger). Bivouac : un savoir-faire acquis ouvre une carte de classe (pistage, pièges, formations) ; cueillette au
fourrage, sens du danger au guet, abri amélioré, camp bien monté. Test : `node tools/test-competences-aventure.mjs`.
Matrice : `docs/matrice-competences.md`, avec la nature de chaque usage (registre `src/competences-usages.js`, vérifié).

### Réunion avec transports, vie nocturne et bivouac V2
- Les deux ajouts au dialogue coexistent : 12 packs (transports et découvertes) et 33 sujets (montures et signalements).
- Fatigue de marche : Survie extrême (transports) neutralise la météo. Résistance climatique ne s'y ajoute donc pas une
  seconde fois. Les talents de marche et l'équitation s'appliquent tous les deux.
- Traces et horizon se relisent un autre jour, parce que les groupes bougent. L'expérience n'est donnée qu'à la première
  lecture réussie.
- L'effectif annoncé suit le groupe réel : quelques-uns, une demi-douzaine, une dizaine, une vingtaine ou plusieurs dizaines.
- La discrétion est recalculée à chaque changement de zone.
- L'entrée par le second accès ne vaut que pour cette descente. Elle se perd en ressortant, ou en revenant par un autre chemin.

## Pack Montures et Transport V1 : modèles et bêtes visibles

Aucun impact dialogue : modèles, animations et affichage des bêtes de la compagnie. Les services d'écurie et de ferrage
ont été inscrits au lot 4.

## Cavaliers, attelages et véhicules

- Un nouveau voyageur de la route : le postillon (fonction `postillon`, déjà au référentiel des métiers), qui mène une
  diligence sur les grandes voies. Il parle comme les autres voyageurs : d'où il vient, où il va, l'état de la voie qu'il
  suit (`state` du tronçon réel). Aucun fait nouveau, aucun secret. Contrôle : `test-montures.mjs` M12.
- Chariots embourbés ou abandonnés : un constat au journal, tiré de l'état réel de la voie ; les habitants n'en disent
  rien de plus que ce qu'ils savaient déjà de l'état des routes.
- Aucun impact dialogue pour les cavaliers visibles et les bêtes d'écurie.

## Échelle du Mouvement : 8 m/s de base

Aucun impact dialogue : réglage de la vitesse de marche de la compagnie.

## Convois économiques : bêtes de trait du pack

Aucun impact dialogue : aspect de l'attelage des convois ; ce que dit le marchand (marchandise, origine, destination) est inchangé.

## Transports : bêtes et écuries, convois immobilisés

- Pack `betes-et-convois` (`dialogue-contenu.js`). Sujet « Bêtes et écuries » : qui vend des bêtes ici, d'après la taille
  réelle du lieu et la présence d'un relais (`offreEcurie`) ; là où il n'y a pas d'écurie, on le dit. Compétents :
  voyageurs, aubergistes, marchands, paysans, artisans, gardes.
- Nouvelle d'un convoi embourbé : tirée des convois réels de l'économie (`haltUntil`), connue seulement dans la localité
  qui l'attend ; ailleurs on n'en sait rien. Aucun secret.
- Contrôle de contenu et d'accès : `test-transport.mjs` T06 ; `test-dialogues-extensibles.mjs` (onze packs, trente-deux
  sujets, « acheter un cheval » → montures).

## Vie nocturne : gens de la nuit, voyageurs nocturnes

- Gens de la nuit (rôle `nightfolk`, `content/base.js`) : chacun parle de ce qu'il voit de sa place ; « Que se dit-il,
  ce soir ? » rend l'état réel des localités voisines (`rumeurAuberge`, comme à l'auberge) ou rien. Leur horizon est
  décrit par métier (`METIERS_DE_NUIT.monde`) : une courtisane n'a pas celui d'une fille de compagnie. Ce qu'ils
  rapportent est une rumeur, non un fait sûr ; aucun secret de donjon, de PNJ ou de quête. Personnages adultes, rien
  d'explicite.
- Voyageurs : la nuit, seuls contrebandiers, messagers et patrouilles ; ils disent pourquoi ils sont dehors. À la brune,
  les autres disent où ils dormiront, d'après ce que leur destination offre réellement (auberge, relais, temple).
- Contrôle de contenu et d'accès : `test-nuit.mjs` N01, N02 et N09.

## B01 : consolidation des dialogues
- Rumeurs d'auberge et de nuit : elles lisent les faits de la salle (contrat commun), jamais l'état omniscient des voisins.
- Une question reposée le même jour garde l'attitude et le fait de la première réponse. Dès la troisième fois : « Je vous l'ai déjà dit. »
- Une expression-clé exacte prime sur le réseau de compréhension. Le sujet « métier » a reçu des expressions.
- Un pack enregistré tard reçoit son prototype à la première question. Le modèle de parole se charge à la première conversation.
- Banc permanent : `npm run banc:dialogues`. Détail dans `docs/b01-consolidation-dialogues.md`.

## B02 : compétences et carrières dans les dialogues
- Douze domaines sociaux raccordés aux actes et aux talents existants (Tromperie, Négociation, Interrogatoire et Étiquette s'ajoutent aux noms).
- « Qui prend la parole ? » : chaque compagnon, avec l'estimation du moteur.
- Assistance d'un compagnon qualifié : +10.
- Interprète du peuple du PNJ, et orateur blessé : −10.
- Relance « question de connaisseur » ouverte par les savoir-faire acquis (`SPECIALITES`) : le fait tel que le PNJ le sait, jamais un secret devant un inconnu.
- Détail dans `docs/b02-competences-dialogue.md`.

## B03 : mémoire, engagements et relations
- Registre des relations (`src/memoire.js`) par identifiant permanent : l'affinité survit à l'éviction de la conversation et au déménagement.
- Accueil selon le souvenir le plus marquant ; rappel d'une parole à échéance, d'une réparation due, d'un doute.
- Nouveaux enjeux : réparer une parole rompue, avouer un mensonge, renégocier un délai, demander un service dû.
- Relation en mots dans le panneau, jamais en chiffres. Ouï-dire chez les proches, le lendemain au plus tôt ; le confidentiel ne circule pas.
- Aucun fait nouveau n'entre au contrat de faits : un mensonge reste une déclaration. Détail dans `docs/b03-memoire-relations.md`.

## B04 : voix selon métier, peuple et rang
- Registre des voix (`src/dialogue-voix.js`) : 13 profils, quelques particularités de métier, quatre peuples, tempérament et mémoire (B03).
- Accueil, ouï-dire, prudence, refus et ignorance prennent la voix du PNJ ; le fait, son doute, ses négations et sa source restent ceux du moteur.
- Le rang de l'orateur ne change que la formule d'adresse. Sujets du métier en tête des suggestions (métier lu aussi dans le titre).
- Détail dans `docs/b04-voix-pnj.md`.
## Vie nocturne, second lot : guet, voyageurs au bivouac, matériel

- Gardes : ce qu'ils disent faire suit leur quart réel (« vient prendre la relève », « dort, son quart fini », « fait sa
  ronde de nuit ») ; c'est leur propre activité, connue d'eux seuls, sans secret.
- Voyageurs : « bivouaque au bord du chemin, et repartira à l'aube vers … » ou « la nuit l'a surpris » — leur propre
  situation, d'après ce que leur destination offre réellement.
- Convois : l'invite dit « au bivouac » quand le convoi campe.
- Aucun impact dialogue : matériel de bivouac (objets de boutique, décrits par leur fiche), rythmes des factions (placement
  des groupes entre deux pas, sans fait nouveau), fenêtres et lanternes (décor).
- Contrôle : `test-nuit.mjs` N12 et N14.

## Convois : attaqués, pillés, dégagés ; marchand de convoi

- Marchand d'un convoi (rôle `convoyeur`) : dit son chargement réel, son origine, sa destination, son escorte et son
  état (en route, au bivouac, immobilisé après une attaque). Il ne sait rien d'autre que le dialogue ordinaire.
- Fournisseur `convois_frappes` : à la destination seulement — un convoi attendu a été pillé (connu le lendemain, quatre
  jours), ou un convoi attaqué a été dégagé. On ne dit pas par qui : cela relève de la réputation, pas d'un fait public.
- Fournisseur `embourbes` : distingue désormais les convois embourbés des convois attaqués.
- Contrôle de contenu et d'accès : `test-convois-joueur.mjs` C08.

- Aucun impact dialogue : fatigue en combat (A05) — règle de combat sur le souffle et l'endurance existants, sans fait nouveau.

- Aucun impact dialogue : fin de A02 et A03 — camps visibles, reprise des voyageurs, salle d'auberge peuplée des habitants existants (mêmes identités et mêmes dialogues), logis des gens de la nuit. Aucun fait nouveau.

- Aucun impact dialogue : pack orques (A07) — nouveaux types d'une faction déjà nommée ; aucun fait nouveau pour les habitants.

- Aucun impact dialogue : pack gobelins (A08) — nouveaux types de factions déjà nommées ; aucun fait nouveau pour les habitants.

- Aucun impact dialogue : pack trolls, ogres et géants (A09) — créatures nouvelles sans fait associé ; aucune n'est encore placée dans le monde hors des bandes d'orques.

- Aucun impact dialogue : pack morts-vivants (A10) — créatures d'une faction déjà nommée ; aucun fait nouveau pour les habitants.
- Aucun impact dialogue : pack hommes-rats (A11) — créatures d'une faction souterraine déjà nommée ; aucun fait nouveau en surface pour les habitants, qui n'en savent pas plus qu'avant. Ce qu'ils en disent, taisent ou nient relève du chantier B.
- Météo locale (socle, A01–A03) : le sujet existant du temps qu'il fait lit toujours le libellé du temps réel du lieu (`weatherDialogue`), désormais local et plus varié (ciel partagé, grésil, brouillard, tempête, blizzard). Aucun fait nouveau n'est donné aux habitants : prévisions empiriques, signes reconnus selon le métier et l'horizon relèvent de B05 ; `meteoA`, `effetsMeteo` et `risquesDuLieu` leur sont ouverts en lecture.
- Aucun impact dialogue : pack hommes-bêtes (A12) — créatures d'une faction déjà nommée et déjà présente dans les bois ; aucun fait nouveau pour les habitants. Ce qu'ils savent des hardes, de leurs chefs et de leurs pierres relève du chantier B.
- Aucun impact dialogue : pack démons du Chaos (A13) — aucune faction nouvelle dans la simulation, aucun fait donné aux habitants ; les noms des Puissances et l'existence des démons restent hors des faits publics. Ce qu'un prêtre, un répurgateur ou un cultiste en sait relève du chantier B.
- Aucun impact dialogue : soldats impériaux, patrouilles et alertes (A14) — les signalements que lisent les dialogues viennent toujours de ce que patrouilles et garnisons ont réellement vu (`patrolReport`), ni plus ni moins ; les champs de patrouille déjà lus (origine, destination, effectif) sont conservés. Ce qu'un garde dit de ses rondes, d'une alerte reçue ou de secours arrivés trop tard relève du chantier B : `etatMilitaire()` lui est ouvert en lecture.


### B04, correctif de revue : formules situées

- Les refus et accueils qui évoquent un lieu, une activité ou une situation ne sont dits que si le contexte du moteur le justifie
  (`CONDITIONS` : travail, salle, secret). L’aubergiste ne dit « Ce qui se dit dans ma salle ne sort pas d’ici. » que pour une
  confidence reçue chez lui, à son poste ; sinon, refus générique du registre.
- Test : `test-voix-pnj` vérifie que toute formule située porte une condition, qu’aucune n’est permise sans contexte, et, par le
  moteur (`answer`), qu’un aubergiste refusant un fait vu de ses yeux, ou hors de son auberge, ne parle pas de sa salle.

## B05 : réactions aux événements du monde (0.0.75)

- Réseau des nouvelles : événements économiques déjà enregistrés (pertes, blocages, pillages, convois dégagés, routes
  fermées) et fins d'événements (`fin:<id>`) qui voyagent comme les autres ; patrouilles réelles vues sur place.
- Réactions (`dialogue-reactions.js`) : une phrase d'attitude selon l'enjeu du profil et les objectifs existants, le
  tempérament, la relation (B03) et le registre (B04) ; jamais un fait, au conditionnel sur une rumeur, rien ne change
  dans le monde. Accès : seulement après un fait que le PNJ connaît.
- Test : `test-reactions-monde`. Détail : `docs/b05-reactions-monde.md`.

### B05, correctif de revue : fins après expiration

- Une fin d'événement ne dépend plus de la présence de la nouvelle initiale : les épisodes ouverts (disette, route fermée,
  convoi, bande) sont suivis par leurs identifiants jusqu'à leur fin réelle (`suivis` dans `dialogueNews`), puis clos.
- Tests : disette et route plus longues que leur nouvelle, convoi dégagé et camp détruit tardifs, PNJ éloigné, sauvegarde
  relue en plein épisode, partie antérieure sans suivi.

## B06 : ce que le PNJ sait et accepte de révéler (0.0.76)

- Objets d'enquête (`enquetes.js`, réutilisable), avec un premier type : les camps (`enquetes-camps.js`, pack
  « enquetes » sur le sujet « Sécurité »).
- Niveaux de précision d'un même camp réel : traces (hommes des bois du secteur), secteur des recherches (garnison, après
  un rapport de patrouille), rapport (autorité du secteur, après une alerte réelle), emplacement (contrebandier proche,
  éligible mais pas forcément informé).
- Le tirage est déterministe, la date est réelle, le secret est gradué (0,3, 0,5, 0,8 et 0,85), et ces faits ne sont
  jamais des nouvelles.
- Moteur :
  - un fait d'enquête est déjà propre au PNJ ;
  - une fin reçue (B05) clôt ce qu'on savait du camp ;
  - un fait clos ne se révèle plus ;
  - « Où exactement ? » n'est jamais plus précis que le savoir, ni ne montre un secret devant un inconnu ;
  - « Qui d'autre pourrait savoir ? » oriente vers un métier mieux placé.
- Confidence : elle est notée au journal et sur la carte (`decouvertes.js`, type « piste »), avec la position et la
  précision connues du PNJ, jamais la position réelle.
- `verifier-dialogues` : un pack peut n'enrichir que des sujets existants.
- Test : `test-savoir-pnj`. Détail : `docs/b06-savoir-revelation.md`.

## B07 : choix contextuels (0.0.77)

- L'écran principal est assemblé par `ecranDialogue` (`dialogue-choix.js`), que `ui.js` affiche et que les tests
  comptent.
- Un habitant a 4 choix, un enfant 3. La 5e place garde la conversation quand des services occupent les autres places.
- Les relances (deux au plus) sont comprises dans le compte, et aucune n'est proposée après un refus.
- Les listes de services se paginent : soins, diligences du relais. Rien n'est supprimé, aucun choix n'est inventé.
- Aucune réponse, connaissance ni sauvegarde ne change.
- Test : `test-choix-contextuels`. Détail : `docs/b07-choix-contextuels.md`.

## B08 : lecture des événements du monde (0.0.78)

- Cadrage prudent, réduit à la documentation (`docs/lecture-evenements.md`) ; aucun code. Chantier B suspendu après B07.

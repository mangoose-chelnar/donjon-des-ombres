# Dialogue et mémoire des habitants — v1

## Utilisation

Approcher un PNJ et appuyer sur E comme auparavant. Les services existants
(commerce, auberge, soins, transports et quêtes scénarisées) restent accessibles.
Les boutons de conversation et le champ de mot-clé sont complémentaires ;
le champ reconnaît des synonymes français, pas des questions libres au sens d'un LLM.
Les 12 sujets : quotidien, métier, proches, commerce, routes, sécurité,
nature, rumeurs, religion, magie, aide et relation.

Les PNJ parlent de leur activité, de leur métier, de la météo et des fêtes.
Leur compétence varie selon 13 profils professionnels. Les proches, la sociabilité,
l'honnêteté et la prudence sont générés de façon stable à partir de leur identité.
Cela ne constitue pas encore une simulation de généalogie.

## Connaissances

L'adaptateur consulte la vraie économie, les routes, les fêtes, le calendrier,
les lieux remarquables proches, la faune et les événements militaires.
Il ne donne pas les faits provinciaux indiscriminément : compétence,
localisation, ancienneté, fiabilité et délai de transmission limitent l'accès.

Les événements circulent de manière analytique le long du graphe des cantons
reliés par route, jusqu'à trois relais. Deux jours simulés par relais ;
la qualité initiale .98 diminue de .19 par relais. Ce n'est pas encore une
transmission par chaque voyageur ou convoi physiquement modélisé.
L'information peut être omise, déformée ou rapportée comme incertaine ;
l'absence d'information engendre une réponse d'ignorance.
Les sources ne sont pas toutes des témoignages oculaires.

## Réseau neuronal

Le MLP partagé 8–12–5 (tanh/softmax, 173 paramètres) choisit entre parler
franchement, rester prudent, rapporter une rumeur, refuser ou déformer.
Les entrées normalisées : qualité, sociabilité, confiance, fatigue,
secret, honnêteté, répétition et urgence. Les secrets et les témoignages
indirects sont aussi protégés par des règles du moteur.
Le réseau n'invente pas les événements ni le texte : les réponses sont
assemblées à partir des informations accessibles et des formulations prévues.

Entraînement reproductible hors jeu : node tools/apprendre-dialogue.mjs
95 000 exemples synthétiques, 4 000 de validation distincts : 90,25 % de
concordance avec le comportement cible. Ce score ne mesure pas une qualité
de dialogue humaine. Les poids sont figés, sans API externe.

## Persistance

G.flags.dialogues contient les identités rencontrées, traits, visites par jour,
confiance, demandes, savoirs appris et dernières rumeurs entendues.
Le format accompagne la sauvegarde existante, initialisation paresseuse
pour les anciennes parties. Mémoire bornée à 1 200 PNJ rencontrés, 12 faits
par PNJ, 40 nouvelles dans le journal ; anciennes entrées évincées si nécessaire.
Les voyageurs éphémères sont distingués par lieu, jour, nom et identifiant.
La confiance ne progresse pas en rouvrant incessamment un dialogue.

Une première demande personnelle teste le système : en période de pénurie,
certains habitants demandent une ration pour leur foyer. La demande expire
après trois jours, le don consomme réellement une ration et améliore la relation
avec cet habitant ; pas de récompense répétable. Le journal affiche les services
acceptés et les nouvelles entendues. Aucun PNJ n'est converti en distributeur
de quêtes systématique.

## Tests

- npm run test:dialogues : réseau, professions, mots-clés, mémoire, sérialisation,
  oubli, propagation, ignorance, demande personnelle et absence de double don.
- npm run test:dialogues-province : données réelles de la province, avec une
  pénurie et un raid injectés dans une simulation isolée pour vérifier le lien.
- npm run test:magie : non-régression du moteur de magie.

Pas de test graphique complet dans cette livraison. Pas de génération de
dialogue libre ni d'apprentissage en jeu. La mémoire sociale est centrée sur
le joueur ; généalogie, relations entre habitants, échanges physiques de
rumeurs, quêtes multi-étapes et résolution autonome des besoins restent à faire.

## V2 — enrichissement continu

Les 12 sujets initiaux et le réseau neuronal restent compatibles. Cinq packs
fournissent 13 sujets supplémentaires, soit 25, et trois profils supplémentaires,
soit 16. Le choix « Connaissances et spécialités » expose les spécialités pertinentes ; les
mots-clés permettent aussi de demander un sujet moins familier au personnage.

Un pack enregistre ses sujets, alias, compétences et fournisseurs de faits
dans `src/dialogue-registre.js`. Les sources des cinq packs de base sont dans
`src/dialogue-contenu.js`. Une extension peut déclarer une clé `dialogue`
dans son objet exporté ; voir `extensions/README.md`. Le moteur neuronal
n'a pas besoin d'être réentraîné pour recevoir un nouveau sujet.

Les fournisseurs sont bornés, leurs données validées, leurs erreurs isolées ;
les fournisseurs nouveaux hors sujet ne sont pas appelés sur une question
ciblée. Les faits contiennent source, qualité, date, durée de validité,
niveau de secret et description courte/détaillée. La mémoire et les règles
de connaissance restent communes aux packs.

Le contrat `AGENTS.md` et le journal `docs/dialogues-evolutions.md` imposent
d'examiner l'impact dialogue à chaque évolution. Le contrôle est automatisable
via `npm run verifier:dialogues -- --base <commit>`. Il vérifie la présence
d'une adaptation ou d'une justification, pas la qualité littéraire.

## V3 — des habitants qui se connaissent

Deux nouveaux sujets : « Vos connaissances » et « Ce qu’on dit de nous ».
Les voisins, collègues et connaissances sont déterminés par le métier,
la proximité de la position de départ et un lien stable, parmi les PNJ
réellement matérialisés. Ils ne connaissent pas l'intégralité de la province.
Un service rendu peut être rapporté à une connaissance le lendemain ;
il n'améliore pas automatiquement sa confiance personnelle.

Les actualités provinciales sont transportées sur les véritables tronçons
du réseau économique. Un trajet est mémorisé avant l'arrivée, prend un
ou plusieurs jours, dépend du risque et attend la réouverture d'une route.
La qualité diminue au fil des relais ; la date et la source sont conservées.
Les porteurs sont des agents agrégés, non des voyageurs visibles existants :
il ne s'agit pas encore de conversations animées sur les routes.
Le courrier vit et se sauvegarde avec le simulateur de populations.

Une couche individuelle garde les échanges de voisinage dans la sauvegarde
de partie. Les nouvelles de chaque bourg visité, déjà généré, peuvent être
partagées par des résidents dont le métier correspond à la nouvelle, à raison
de deux nouvelles maximum par bourg et par jour. Un habitant reçoit les rapports
de ses connaissances à partir du lendemain. Les secrets ne sont pas
retransmis et un rapport local n'est pas réémis indéfiniment. Pour limiter
la taille et le coût, le suivi porte sur 100 bourgs et 16 rapports par bourg.
Aucun nouveau personnage n'est créé par cette couche.

Tests supplémentaires : `npm run test:dialogues-sociaux`. Les relations
familiales, la mémoire individuelle exhaustive de tous les habitants,
les conversations visuelles et la réputation interurbaine ne sont pas simulées.

## V4 — horizon de connaissance

Le sujet « Quels lieux connaissez-vous ? » utilise `dialogue-horizon.js`.
La hardiesse stable module le budget de connaissance, le métier pondère les
tronçons, et le batelier peut exploiter les lignes fluviales existantes.
Une connaissance de route n'est pas assimilée à une visite personnelle.
Les cartes mentales sont recalculées à la demande. Les renseignements
transmis à la compagnie sont persistants, avec source, date et précision.
Voir `docs/cartographie.md` pour la carte du joueur.

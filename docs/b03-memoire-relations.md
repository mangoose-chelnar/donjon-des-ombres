# B03 : mémoire, engagements et relations (0.0.73)

Objectif : un PNJ se souvient de la compagnie, de ce qu'elle a promis, de ce qu'elle lui doit et de ce qu'il lui doit,
sans simuler les 100 000 habitants. Seules les personnes rencontrées et les engagements réels sont suivis.
Aucun réseau neuronal n'a été modifié ni réentraîné.

## B03.01 Audit : qui tient quoi (avant, après)

| Mémoire | Avant B03 | Propriétaire après B03 | Remarque |
| --- | --- | --- | --- |
| Conversation (questions posées, réponses du jour, faits appris, personnalité) | `flags.dialogues.npcs` (`dialogues.js`), évincée au-delà de 1200 | inchangé : c'est la mémoire **immédiate** | reste bornée à 1200 |
| Affinité | `m.affinity` dans la mémoire de conversation, **perdue à l'éviction** | registre des relations `flags.dialogues.relations` (`memoire.js`) | la mémoire de conversation en garde une copie de lecture, resynchronisée |
| Confiance « conversationnelle » | dérivée (`confiance(m)`) | inchangée, dérivée | la confiance **dans la parole** est une dimension distincte (B03.06) |
| Familles, identités, décès | dynasties (`dynasties.js`, `pid` permanents, `reg.morts`) | inchangé | lu par `mondeMissions().mort` |
| Contrat de faits, nouvelles | `dialogues.js`, `dialogue-nouvelles.js`, `dialogue-social.js` | inchangé | un mensonge n'y entre jamais |
| Réputation locale et provinciale | `politique.js` (journal d'actes, propagation par les nouvelles) | inchangé | c'est le canal provincial de la transmission |
| Relations politiques, loyautés | `politique.js` | inchangé | |
| Missions, historique | `missions.js` | inchangé | chaque issue laisse un souvenir au commanditaire |
| Promesses, mensonges, dettes d'argent de la compagnie | `flags.social` (`social.js`) | inchangé, **étendu** (états, renégociation, réparation, aveu) | |
| Faveurs que les PNJ doivent à la compagnie | absent | `flags.dialogues.relations.faveurs` (`memoire.js`) | |
| Caractère « rancunier » | calculé dans `pnj-initiative.js` | `temperament()` de `memoire.js`, réutilisé par `caractere()` | doublon supprimé |

Doublons supprimés : l'affinité n'a plus qu'un propriétaire ; le tirage « rancunier » n'est plus recopié ; les cinq
autres dimensions ne sont pas stockées, elles se lisent dans les souvenirs.

## B03.02 Quatre niveaux

- **Immédiate** : la conversation en cours (mémoire de conversation, remise à zéro chaque jour).
- **Courte** (1 à 7 jours), **moyenne** (7 à 90 jours), **durable** (permanente) : la durée d'un souvenir dépend de son
  importance (`EVENEMENTS[type].poids`, renforcée à chaque répétition) et du tempérament de la personne (un rancunier retient
  les torts, un reconnaissant les bienfaits). Une simple visite est courte ; un mensonge découvert est durable.

## Référentiel des événements mémorables (`EVENEMENTS`, `src/memoire.js`)

rencontre, aide, signalement, mission accomplie, mission échouée, promesse tenue, tenue en retard, rompue, délai accordé,
réparation, mensonge découvert, aveu, menace, pot-de-vin (confidentiel), dette remboursée, faveur rendue, présentation,
rupture ; et leurs versions par ouï-dire (aide sue, service su, parole rompue sue, mensonge su, menace sue).
Chaque entrée donne son importance, son effet sur les dimensions, la phrase du PNJ, la faveur qu'elle crée, et sa
version transmise.

## B03.03 Engagements

Les promesses restent dans `social.js` : id, auteur (la compagnie), bénéficiaire (`npc`), objet, date (`jour`), échéance,
conditions, témoins, lieu, mission, état. États : proposé (l'enjeu offert), accepté, en cours, respecté, partiellement
respecté (tenu après l'échéance), rompu, renégocié, annulé (le commanditaire n'en a plus besoin), devenu impossible
(le bénéficiaire est mort). Migration : « tenue » devient « respecté », « trahie » devient « rompu ».
Le PNJ rappelle une parole à deux jours de l'échéance, accepte un délai une fois (Négociation, acte « compromis » :
la moitié du délai d'origine, un jour sur un demi-succès), et demande réparation d'une parole rompue (rendre l'avance ou
cinq couronnes, et s'excuser). Le dédommagement atténue la rancune sans l'effacer : le souvenir de la parole rompue
reste, et avec lui la méfiance.

## B03.04 Dettes et faveurs

- Argent que la compagnie doit : `social.js` (`dettes`), remboursable sans jet.
- Ce que le PNJ doit : faveurs de six types (argent, service, reconnaissance, moral, politique, faveur). Créées par une
  mission accomplie (reconnaissance), une ration donnée (moral), une dénonciation du receleur à la garde (politique),
  une réussite exceptionnelle (faveur).
- « Demander un service », dès le lendemain, selon ce que la personne a vraiment : une remise de 10 % pendant sept jours
  sur ses propres marchandises seulement (marchand, aubergiste ; la boutique ouverte depuis sa conversation, `api.prixAchat(prix, vendeur)`), un fait qu'elle retenait (contrat de faits),
  une intervention qui entre au journal de réputation (garde, notable), une présentation à l'un de ses proches.
  Non proposés : l'hébergement et l'aide matérielle, faute de stock ou de logis réel à lire pour une personne.

## B03.05 Mensonges

Un mensonge est une déclaration de la compagnie (`social.js`), jamais un fait. Non découvert, il peut être mis en doute
(recoupements : le PNJ le dit), démenti par le monde (preuve), avoué (le PNJ en veut moins, l'argent obtenu est dû).
Un mensonge grave (il a payé sur un faux compte rendu) rompt la relation : plus d'acte social avant remboursement ou
réparation. Trois paroles trahies ou mensonges découverts : la parole de la compagnie ne vaut plus rien (l'enjeu
« donner sa parole » n'est plus proposé). La découverte vient du monde (bande toujours active, mission échouée, mandat
imaginaire) ; les proches l'apprennent par ouï-dire.

## B03.06 Six dimensions

Affinité (tenue), confiance dans la parole, respect, crainte, gratitude, rancune (lues dans les souvenirs). Elles ne sont
jamais chiffrées : le panneau de dialogue dit « Konrad Brandt se fie à votre parole, vous en veut. ». Les chances des
actes sociaux ne changent pas (aucun rééquilibrage).

## B03.07 Transmission

Un événement marquant passe aux proches du PNJ (`contactsOf` : famille, métier, voisins) par ouï-dire, le lendemain pour
la famille, un ou deux jours plus tard pour les autres, en nombre limité selon le porteur (aubergiste 5, marchand 4,
garde 4, prêtre 3, notable 3, brigand 3, autre 2). Au-delà du voisinage, la réputation publique voyage avec les nouvelles
(`politique.js`, 20 km par jour). Un pot-de-vin ne circule pas ; une rumeur ne se retransmet pas.

## B03.08 et B03.09 Oubli et ce qui ne s'oublie pas

L'oubli tient compte de l'âge, de l'importance, de la répétition, du caractère, des suites et des nouvelles rencontres
(16 souvenirs par personne). Un souvenir important oublié laisse un résumé (la moitié de son poids). Ne s'effacent jamais :
une dette impayée, une promesse active ou rompue sans réparation, une mission ouverte, un mensonge encore découvrable,
une faveur due, une rupture. Ils restent chez leurs gestionnaires ; le registre les lit (`enSuspens`) pour garder les
souvenirs qui s'y rapportent et la relation elle-même (registre borné à 4000 personnes).

## B03.10 Identité permanente

La clé est l'identifiant permanent (`pid` des dynasties) : la relation suit la personne qui déménage, change de métier
ou de foyer, vieillit, change de faction, et survit à la sauvegarde et à l'éviction de la conversation. Au décès, la
relation est close, ses engagements deviennent impossibles, rien n'est donné aux héritiers ; la dette d'argent reste due.

## B03.11 Vérifications (`npm run test:memoire-relations`)

Principe : les personnages ont une mémoire, pas une connaissance omnisciente ; ils ne se souviennent que de ce qu'ils ont
vécu, appris ou entendu. Un ouï-dire est daté du jour où il arrive : avant ce jour, il ne pèse sur rien (dimensions,
accueil, lecture), y compris après sauvegarde et rechargement, et l'oubli ne le supprime pas d'avance. Registre saturé :
une relation avec une promesse ou une dette en cours n'est jamais retirée.


Retour après 30 jours, promesse tenue et rompue, réparation, délai renégocié, dette remboursée, mensonge découvert et
transmis le lendemain, aveu, menteur récidiviste, migration et changement de métier, changement d'orateur, pot-de-vin non
transmis, ancienne sauvegarde, grande mémoire (1500 personnes, 3000 relations) sans perte d'engagement actif, décès.

## Intégration

- Dialogues : accueil (« Je me souviens de vous : vous avez tenu parole. »), rappel d'une parole, doute, relation en mots.
- Quêtes : missions, promesses et faveurs ; effets `souvenir` et `rupture` dans `appliquerEffets` (idempotents).
- Nouvelles : ouï-dire local, réputation provinciale inchangée.

## Règles nouvelles à valider

Validées le 01/01/2027 : une parole tenue en retard rend +0,1 d'affinité ; une réparation coûte l'avance (5 couronnes au
moins), rend +0,1 d'affinité, et n'efface ni la méfiance ni la rancune ; un aveu coûte −0,15 au lieu de −0,5 ; une promesse
dont le bénéficiaire est mort ou dont l'affaire est devenue sans objet ne compte pas comme trahie ; la remise d'une faveur
vaut 10 % pendant sept jours, chez le vendeur qui l'accorde.

# Matrice des compétences

Fichier produit par `node tools/matrice-competences.mjs` : ne pas l'éditer à la main. Les usages sont relevés dans le
code ; une case vide veut dire qu'aucun module n'exploite encore la compétence. Le test `test-matrice-competences`
vérifie que ce fichier suit le code. Aucune compétence nouvelle n'est créée par les lots : on relie d'abord celles-ci.

Bilan : 14 caractéristiques, 24 branches, 240 talents dont 43 reliés à un module,
47 savoir-faire dont 41 reliés, 38 carrières.

## Usages par nature

Passif : un bonus permanent sur un test ou une règle. Action volontaire : le joueur choisit de faire (examiner, convaincre,
soigner). Effet continu : il s'applique de lui-même, en marchant ou en restant discret, sans test pendant la marche.
Bivouac : une carte ou une tâche de la nuit. Registre : `src/competences-usages.js`, vérifié contre le code.

| Nature | Compétence (ancrage, talent, savoir-faire ou caractéristique) | Module | Ce qu'elle change |
| --- | --- | --- | --- |
| passif | toucherMelee | game.js | toucher en mêlée |
| passif | toucherTir | game.js | toucher à distance |
| passif | degatsMelee | game.js | dégâts en mêlée |
| passif | defense | game.js | esquive des coups |
| passif | reduction | game.js | dégâts reçus |
| passif | prixAchat | game.js | prix chez les marchands |
| action volontaire | L-MED-01 | medecine.js | premiers soins |
| action volontaire | persuasion | social.js | persuader, rassurer, s’engager, accuser, compromis |
| action volontaire | marchandage | social.js | marchander |
| action volontaire | tromperie | social.js | mentir, corrompre |
| action volontaire | intimidation | social.js | intimider |
| action volontaire | autorite | social.js | en appeler à l’autorité |
| effet continu | vue | competences-terrain.js | portée de découverte des lieux |
| effet continu | perception | competences-terrain.js | repérage à distance, lecture des lieux, retenue d’un PNJ |
| action volontaire | recherche | competences-terrain.js | lecture des lieux et des traces |
| effet continu | danger | game.js | pièges sentis sous terre ; guet de la nuit |
| effet continu | fatigueMarche | competences-terrain.js | fatigue de marche |
| effet continu | fatigueMeteo | competences-terrain.js | fatigue par mauvais temps |
| effet continu | bruit | competences-terrain.js | portée de détection des monstres |
| effet continu | bruitNature | competences-terrain.js | idem, hors des bourgs |
| action volontaire | histoire | competences-terrain.js | âge d’un lieu, ses habitants |
| action volontaire | ruines | competences-terrain.js | lieux anciens et ruines |
| action volontaire | archives | competences-terrain.js | âge d’un lieu |
| bivouac | cueillette | competences-terrain.js | fourrage de la nuit |
| bivouac | reposCamp | competences-terrain.js | repos en camp naturel |
| action volontaire | F-PIS-04 | competences-terrain.js | lire les traces (lieux, carte « Pistes relevées ») |
| action volontaire | R-FUR-05 | competences-terrain.js | repérer un second accès |
| action volontaire | F-MOB-02 | competences-terrain.js | repérer un second accès (escalade) |
| bivouac | PISTAGE_BASE | competences-terrain.js | carte « Pistes relevées », traces, repérage |
| bivouac | PIEGES_BASE | competences-terrain.js | carte « Collets posés » |
| action volontaire | CHASSE_BASE | competences-terrain.js | lire les traces |
| bivouac | RECOLTE_BASE | competences-terrain.js | fourrage de la nuit |
| bivouac | CAMP_BASE | competences-terrain.js | qualité du camp |
| action volontaire | MATERIAUX_BASE | competences-terrain.js | facture d’un ouvrage |
| action volontaire | ATELIER_BASE | competences-terrain.js | facture d’un ouvrage |
| action volontaire | LECTURE_BASE | competences-terrain.js | âge d’un lieu |
| action volontaire | ARCHIVES_BASE | competences-terrain.js | âge d’un lieu |
| action volontaire | RECHERCHE_BASE | competences-terrain.js | âge d’un lieu |
| action volontaire | ENQUETE_BASE | competences-terrain.js | enquête de voisinage (relance « Qui d’autre ? ») |
| action volontaire | COMMÉRAGE_BASE | competences-terrain.js | enquête de voisinage |
| action volontaire | CONTACTS_BASE | competences-terrain.js | enquête de voisinage |
| bivouac | FORMATION_RELIGIEUSE | competences-terrain.js | carte « Prière à Sigmar » ; reconnaître les habitants d’un souterrain |
| bivouac | FORMATION_ARCANIQUE | competences-terrain.js | carte « Étude du grimoire » ; reconnaître les habitants d’un souterrain |
| action volontaire | I | competences-terrain.js | perception : repérage, lectures, traces |
| action volontaire | INT | competences-terrain.js | érudition : âge, facture, habitants |

## Caractéristiques

La fiche du jeu garde sept caractéristiques (`CC CT F E Ag Int FM`). Le moteur de carrières en suit quatorze, sur 100 ;
`VERS_JEU` (src/carrieres/jeu.js) ajoute les gains achetés à celles de la fiche. Les tests sociaux lisent la valeur
acquise (`valeur` : profil de départ et gains achetés), jamais le potentiel du plan d'avancement.

| Id | Caractéristique | Fiche du jeu | Modules qui l'utilisent | Nature |
| --- | --- | --- | --- | --- |
| M | Mouvement | — | **aucun** | — |
| CC | Capacité de combat | `CC` | combat et jeu | passif (fiche) |
| CT | Capacité de tir | `CT` | combat et jeu | passif (fiche) |
| F | Force | `F` | combat et jeu, conversation (actes sociaux) | passif (fiche) |
| E | Endurance | `E` | combat et jeu | passif (fiche) |
| B | Blessures | — | **aucun** | — |
| I | Initiative | `Ag` | combat et jeu | action volontaire |
| A | Attaques | — | **aucun** | — |
| DEX | Dextérité | — | **aucun** | — |
| CD | Commandement | — | conversation (actes sociaux) | — |
| INT | Intelligence | `Int` | combat et jeu, conversation (actes sociaux) | action volontaire |
| CL | Calme | — | **aucun** | — |
| FM | Force mentale | `FM` | magie (sorts du jeu), conversation (actes sociaux) | — |
| SOC | Sociabilité | — | conversation (actes sociaux) | — |

## Compétences sociales (noms de jeu)

Les noms sous lesquels le joueur lit ses chances (`src/competences-sociales.js`). Aucune n'est stockée ni achetée :
chacune regroupe la caractéristique acquise, les talents de l'ancrage et les savoir-faire ci-dessus. Le PNJ oppose la
sienne. Six degrés de réussite et d'échec : réussite exceptionnelle, bonne réussite, réussite de justesse, échec de justesse, échec, échec catastrophique.

| Compétence | Actes du moteur | Usage | Le PNJ oppose |
| --- | --- | --- | --- |
| Charme | persuader, rassurer, engager | sympathie, persuasion, parole donnée | Intuition |
| Tromperie | mentir | mensonges et ruses (talents de tromperie, comédie, couverture) | Intuition |
| Marchandage | marchander | prix, récompenses, contrats | Évaluation |
| Négociation | compromis | compromis et résolution des conflits | — |
| Intimidation | intimider | menaces, pression | Calme |
| Corruption | corrompre | acheter une complaisance ou un silence | — |
| Commandement | autorite | en appeler à l’autorité, obtenir des hommes | — |
| Interrogatoire | accuser | confronter un témoignage, preuve à l’appui | — |
| Savoir | — | questions de spécialiste (médecine, histoire, théologie…) : relance « En connaisseur » | — |
| Commérage | — | trouver qui d’autre sait (relance « Qui d’autre pourrait savoir ? ») | — |
| Intuition | — | sentir si un PNJ retient ce qu’il sait ou n’en sait rien | — |
| Étiquette | — | le rang de l’orateur face à celui du PNJ (carrière), dans chaque acte | — |

Assistance : un autre compagnon conscient, présent et qualifié pour l'acte (talent relié ou savoir-faire) ajoute 10
points au plus, non cumulables. Un orateur sous la moitié de ses Blessures perd 10 points. Langue et peuple sont
distincts : la différence culturelle (−5) tient à l'orateur, même traduit ; parler la langue du PNJ (peuple d'origine
ou talent Linguistique L-ERU-03) vaut +5 ; un PNJ qui ignore le reikspiel exige un interprète.

## Spécialités en conversation

Un savoir-faire ou un talent acquis ouvre la relance « question de connaisseur » sur les sujets de la spécialité : le PNJ
dit le fait tel qu'il le sait, sans secret devant un inconnu (`SPECIALITES`, `src/competences-sociales.js`).

| Spécialité | Savoir-faire | Talents et ancrages | Sujets du dialogue |
| --- | --- | --- | --- |
| médecine | SOINS_BASE, DIAGNOSTIC_BASE | L-MED-01 | refugies, reconstruction |
| histoire | LECTURE_BASE, ARCHIVES_BASE, RECHERCHE_BASE | histoire, archives, ruines | lieux, traditions, souterrains, localite |
| théologie | FORMATION_RELIGIEUSE, COMMANDEMENT_CULTE | — | religion, traditions |
| magie | FORMATION_ARCANIQUE, ALCHIMIE_BASE, REACTIFS_BASE | — | magie, souterrains |
| commerce | COMMERCE_BASE, NEGOCIATION_BASE, GESTION_BASE | — | commerce, convois, production |
| pistage | PISTAGE_BASE, CHASSE_BASE, BESTIAIRE_BASE | F-PIS-04 | nature, signalements |
| survie | ORIENTATION_BASE, CAMP_BASE, RECOLTE_BASE | — | routes, relief, orientation, sites_ruraux |
| artisanat | ATELIER_BASE, REPARATION_BASE, MATERIAUX_BASE | — | artisanat, production, reconstruction |
| armes et métaux | MATERIAUX_BASE, ARMES_COURANTES, ENTRETIEN_ARC | — | artisanat, garnison |
| choses militaires | PATROUILLE, COMMANDEMENT_UNITE, ORDRE_MARTIAL, FORMATION_MARTIALE, CONTRATS_MILITAIRES | — | garnison, tactiques, securite |
| la rue | CONTACTS_BASE, CONTRATS_DISCRETS, ESCAMOTAGE_BASE, COMMÉRAGE_BASE | — | rumeurs, relations_locales, reputation_locale |
| bêtes | DRESSAGE_BASE, SOINS_ANIMAUX_BASE, EQUITATION_BASE | — | montures |

## Savoir-faire permanents

Acquis en entrant dans une carrière et gardés ensuite (`knowHowIds`). Entre parenthèses, l'appoint aux actes sociaux.

| Savoir-faire | Ce qu'il ouvre (catalogue) | Carrières qui le donnent | Usage | Nature |
| --- | --- | --- | --- | --- |
| ARMES_COURANTES | maniement de lames, masses et armes courantes. | G-MER, G-GLA, G-GAR, G-SER, G-CHE, G-MAI, G-CAP | competences-sociales.js | passif |
| ARMES_TIR | accès aux armes de tir compatibles et leur entretien ordinaire. | G-ARC, F-CHA, F-GIB, F-ECL | — | — |
| ARMES_LEGERES | maniement des armes légères. | R-DUE, R-ASS | — | — |
| CONTRATS_MILITAIRES | accès aux contrats militaires scriptés, selon réputation. | G-MER, G-CAP | competences-sociales.js conversation (actes sociaux) (engager +5) | action volontaire |
| CONTRATS_DISCRETS | accès aux contrats de renseignement/escorte clandestine scriptés. | R-ASS | competences-sociales.js | passif |
| ARENES | inscription aux arènes autorisées. | G-GLA | — | — |
| PATROUILLE | missions de garde et de surveillance. | G-GAR, F-GIB, F-ECL | competences-sociales.js combat et jeu conversation (actes sociaux) (autorite +5, accuser +5) | action volontaire |
| COMMANDEMENT_UNITE | accès aux ordres de base destinés aux alliés recrutés. | G-SER, G-CAP | competences-sociales.js combat et jeu conversation (actes sociaux) (intimider +5, autorite +5) | action volontaire |
| EQUITATION_BASE | utilisation des montures ordinaires, sans bonus d'équitation. | G-CHE, F-ANI | competences-sociales.js combat et jeu | passif |
| ORDRE_MARTIAL | accès aux interlocuteurs de l'ordre si affiliation confirmée. | G-CHE | competences-sociales.js conversation (actes sociaux) (autorite +10) | action volontaire |
| FORMATION_MARTIALE | possibilité d'enseigner une manœuvre de base aux PNJ prévus. | G-MAI | competences-sociales.js | passif |
| ENTRETIEN_ARC | entretien simple d'arcs et accessoires. | G-ARC | competences-sociales.js | passif |
| CHASSE_BASE | action Chasser de niveau élémentaire. | F-CHA, F-GIB, F-TRA | competences-sociales.js competences-terrain.js | action volontaire |
| DEPECAGE_BASE | collecte normale de ressources animales. | F-CHA | — | — |
| PIEGES_BASE | accès aux pièges ludiques simples et recettes découvertes. | F-TRP, F-TRA | competences-terrain.js | bivouac |
| RECOLTE_BASE | récolte ordinaire de plantes/matériaux. | F-TRP | competences-sociales.js competences-terrain.js | bivouac |
| CAMP_BASE | installation de camp dans les zones autorisées. | F-VYG, F-GUI | competences-sociales.js competences-terrain.js | bivouac |
| ORIENTATION_BASE | consultation de la carte et des repères ordinaires. | F-VYG, F-PIS, F-GUI | competences-sociales.js combat et jeu | passif |
| PISTAGE_BASE | action Pister de niveau élémentaire. | F-PIS, F-ECL, F-GUI | competences-sociales.js competences-terrain.js | bivouac |
| BESTIAIRE_BASE | consultation des entrées déjà découvertes du bestiaire. | F-TRA | competences-sociales.js | passif |
| DRESSAGE_BASE | ordres simples d'animaux. | F-ANI | competences-sociales.js combat et jeu | passif |
| SOINS_ANIMAUX_BASE | soin simple d'animal, test INT et consommable. | F-ANI | competences-sociales.js | passif |
| ESCAMOTAGE_BASE | action fictive Escamoter de niveau élémentaire. | R-VOL | competences-sociales.js | passif |
| SERRURES_BASE | action d'ouverture de serrure simple du jeu avec outil. | R-VOL | — | — |
| COMEDIE_BASE | dialogues et activités de représentation. | R-CHA | conversation (actes sociaux) (mentir +10, rassurer +5) | action volontaire |
| NEGOCIATION_BASE | dialogues ordinaires de négociation. | R-CHA, R-NEG | competences-sociales.js conversation (actes sociaux) (marchander +10, persuader +5, compromis +10) | action volontaire |
| COMMERCE_BASE | accès aux transactions de marchands autorisés. | R-CNT, R-NEG | competences-sociales.js conversation (actes sociaux) (marchander +5) | action volontaire |
| CONTACTS_BASE | un emplacement de contact de base (non cumulatif). | R-CNT, R-ESP, R-NEG | competences-sociales.js competences-terrain.js conversation (actes sociaux) (compromis +5) | action volontaire |
| ENQUETE_BASE | action Examiner un indice scénarisé. | R-ENQ, R-ESP | competences-terrain.js conversation (actes sociaux) (accuser +10) | action volontaire |
| COMMÉRAGE_BASE | accès aux rumeurs locales. | R-ENQ | competences-sociales.js competences-terrain.js conversation (actes sociaux) (rassurer +5) | action volontaire |
| DUELS | droit de solliciter un duel lorsqu'autorisé par le scénario. | R-DUE | conversation (actes sociaux) (intimider +5) | action volontaire |
| COUVERTURE_BASE | accès aux déguisements autorisés, sans bonus. | R-ESP | conversation (actes sociaux) (mentir +5) | action volontaire |
| LECTURE_BASE | lecture des documents courants. | L-SCR, L-MED, L-ALC, L-OCC, L-NOV, L-ARC, L-INT, L-MYS, L-SO1, L-SO2, L-SO4, L-OFF | competences-sociales.js competences-terrain.js conversation (actes sociaux) (accuser +5) | action volontaire |
| ECRITURE_BASE | rédaction ordinaire de documents. | L-SCR | — | — |
| ARCHIVES_BASE | consultation d'archives accessibles. | L-SCR, L-ARC | competences-sociales.js competences-terrain.js conversation (actes sociaux) (accuser +5) | action volontaire |
| SOINS_BASE | premiers soins simples, avec kit et limite une fois/cible/scène. | L-MED | competences-sociales.js | passif |
| DIAGNOSTIC_BASE | examen médical fictif de base. | L-MED | competences-sociales.js | passif |
| ALCHIMIE_BASE | fabrication de préparations communes à partir des recettes connues. | L-ALC | competences-sociales.js | passif |
| REACTIFS_BASE | identification de réactifs communs. | L-ALC | competences-sociales.js | passif |
| ATELIER_BASE | utilisation d'établi. | L-ART, L-INT | competences-sociales.js competences-terrain.js | action volontaire |
| REPARATION_BASE | réparation ordinaire avec matériaux. | L-ART | competences-sociales.js | passif |
| MATERIAUX_BASE | reconnaissance de matériaux communs. | L-ART | competences-sociales.js competences-terrain.js | action volontaire |
| FORMATION_ARCANIQUE | condition permanente d'accès aux talents magiques avancés. | L-OCC, L-MYS, L-SO1, L-SO2, L-SO4 | carrières (effets, magie) carrières (règles) competences-sociales.js competences-terrain.js | bivouac |
| FORMATION_RELIGIEUSE | condition permanente d'accès aux prières avancées. | L-NOV, L-OFF | carrières (effets, magie) carrières (règles) competences-sociales.js competences-terrain.js conversation (actes sociaux) (rassurer +10, engager +5) | bivouac |
| RECHERCHE_BASE | consultation et recherche documentaire simple. | L-ARC, L-MYS, L-SO2, L-SO4 | competences-sociales.js competences-terrain.js | action volontaire |
| GESTION_BASE | accès aux actions d'intendance et comptabilité scriptées. | L-INT | competences-sociales.js conversation (actes sociaux) (marchander +5) | action volontaire |
| COMMANDEMENT_CULTE | accès aux ordres et cérémonies d'une organisation alliée. | L-OFF | competences-sociales.js conversation (actes sociaux) (autorite +5) | action volontaire |

## À relier par thème (lot suivant)

| Thème | Branches concernées | Talents encore sans usage | Savoir-faire concernés |
| --- | --- | --- | --- |
| exploration | F-MOB Mobilité et exploration ; F-SUR Survie et nature ; F-PIS Pistage et perception | 17 talents sans usage (F-PIS-02 Ouïe fine, F-PIS-07 Piste ancienne, F-PIS-08 Contre-pistage, F-PIS-09 Instinct du pisteur, F-SUR-02 Feu de camp, F-SUR-03 Pêche…) | ORIENTATION_BASE, CAMP_BASE, RECOLTE_BASE, PISTAGE_BASE |
| enquête | L-ERU Érudition et connaissances ; R-RES Réseaux et commerce ; F-PIS Pistage et perception | 18 talents sans usage (F-PIS-02 Ouïe fine, F-PIS-07 Piste ancienne, F-PIS-08 Contre-pistage, F-PIS-09 Instinct du pisteur, R-RES-01 Commérage, R-RES-03 Connaissance des rues…) | ENQUETE_BASE, ARCHIVES_BASE, LECTURE_BASE, RECHERCHE_BASE, COMMÉRAGE_BASE, CONTACTS_BASE |
| infiltration | R-FUR Furtivité et infiltration ; R-VOL Vol et manipulation ; R-EVA Agilité et évasion | 27 talents sans usage (R-FUR-01 Discrétion, R-FUR-02 Dissimulation, R-FUR-04 Camouflage urbain, R-FUR-06 Filature, R-FUR-07 Dissimulation avancée, R-FUR-08 Contre-filature…) | COUVERTURE_BASE, SERRURES_BASE, ESCAMOTAGE_BASE, CONTRATS_DISCRETS |
| voyage | F-MOB Mobilité et exploration ; F-ANI Animaux et dressage ; F-SUR Survie et nature | 23 talents sans usage (F-SUR-02 Feu de camp, F-SUR-03 Pêche, F-SUR-04 Orientation, F-SUR-05 Herboristerie, F-SUR-08 Survie extrême, F-SUR-09 Autonomie…) | EQUITATION_BASE, ORIENTATION_BASE, CAMP_BASE, DRESSAGE_BASE, SOINS_ANIMAUX_BASE |
| lieux remarquables | L-ERU Érudition et connaissances ; L-MAG Magie et occultisme ; L-THE Théologie et éloquence ; L-ART Artisanat et ingénierie ; F-PIS Pistage et perception | 38 talents sans usage (F-PIS-02 Ouïe fine, F-PIS-07 Piste ancienne, F-PIS-08 Contre-pistage, F-PIS-09 Instinct du pisteur, L-ERU-01 Lecture et écriture, L-ERU-04 Cartographie…) | ARCHIVES_BASE, LECTURE_BASE, MATERIAUX_BASE, RECHERCHE_BASE |

## Systèmes voisins (hors catalogue des carrières)

Le bivouac a ses tâches et ses cartes, liées à la classe du jeu (`cls`) ou au rang de la compagnie, sans test de
compétence ; les PNJ ont leurs propres compétences de savoir (`skillFor`, par métier), qui ne concernent pas la compagnie.
Ces systèmes ne sont pas recopiés : les lots suivants les relient au catalogue (par exemple une carte de forestier
ouverte par la vocation F plutôt que par la classe, une tâche qui profite d'un talent de survie).

| Élément | Accès | Effet |
| --- | --- | --- |
| tâche « Guet » | par défaut : soldat, filou | Moins de risques, et l’on n’est pas surpris. |
| tâche « Feu et cuisine » | par défaut : au choix | Chacun récupère une Blessure de plus. |
| tâche « Soins » | par défaut : pretresse | Les blessures se referment plus vite. |
| tâche « Entretien des armes » | par défaut : brisefer | Premier coup du lendemain plus rude. |
| tâche « Fourrage » | par défaut : forestier | Une chance de trouver de quoi manger. |
| tâche « Étude » | par défaut : sorcier, lettre | Un peu d’expérience pour celui qui étudie. |
| carte « Ragoût du soir » | de base | Un vrai repas chaud. Chacun récupère deux Blessures de plus. |
| carte « Veillée d’armes » | de base | On répète les passes d’armes. +5 pour toucher demain. |
| carte « Départ avant l’aube » | de base | On lève le camp tôt : deux heures gagnées. |
| carte « Feu éteint » | de base | Ni feu ni bruit. Aucun bonus, mais presque aucun risque. |
| carte « Histoires au coin du feu » | de base | On se raconte la route. Le bivouac rapporte davantage d’expérience. |
| carte « Affûtage » | de base | Lames et pointes refaites. +1 aux dégâts du premier coup de chacun. |
| carte « Grand feu » | rang de la compagnie 1 | Un feu clair : on dort chaud, la fatigue s’efface. Mais on le voit de loin. |
| carte « Pistes relevées » | classe du jeu : forestier | On lit le terrain alentour : un lieu des environs est repéré. |
| carte « Collets posés » | classe du jeu : forestier | Du gibier au matin : une ration, si la chance s’en mêle. |
| carte « Prière à Sigmar » | classe du jeu : pretresse | Les blessures légères se referment dans la nuit. |
| carte « Veille du brise-fer » | classe du jeu : brisefer | Le nain ne dort que d’un œil. Aucune surprise possible cette nuit. |
| carte « Étude du grimoire » | classe du jeu : sorcier | Le sorcier étudie : sa réserve de magie est pleine au matin, et il gagne en savoir. |
| carte « Tours de garde serrés » | rang de la compagnie 3 | Relèves courtes, tous dorment un peu moins mais bien. +5 pour toucher, aucune surprise. |
| carte « Festin de route » | rang de la compagnie 2 | On mange comme à la ville : trois Blessures de plus, fatigue effacée. |
| carte « Abri de branchages » | rang de la compagnie 2 | Une hutte montée à la hâte : la pluie et le froid ne comptent plus. |
| carte « Camp dissimulé » | apprise en chemin | Appris d’un braconnier. Le camp ne se voit pas à dix pas, et l’on n’y est jamais surpris. |
| carte « Tisane des bois » | apprise en chemin | Recette d’une herboriste. Une Blessure de plus pour chacun, et la fatigue s’efface. |
| carte « Pas cadencé » | classe du jeu : soldat | Le soldat règle le pas de tous. Demain, la route fatigue moins. |
| carte « Marche forcée » | rang de la compagnie 2 | On partira d’un pas vif et on le tiendra : la compagnie va plus vite demain. |
| carte « Charges réparties » | de base | On refait les sacs : chacun porte ce qu’il peut, et un peu mieux. |
| carte « Lever tard » | de base | On laisse le soleil monter. La nuit repose davantage, mais la journée commence tard. |
| carte « Itinéraire reconnu » | classe du jeu : forestier | Le forestier a repéré les passages : bois et collines se traversent mieux demain. |
| carte « Pas des montagnes » | classe du jeu : brisefer | Le nain mène la marche : lent, régulier, sans une halte de trop. La route fatigue moins, la montagne aussi. |
| carte « Passes du marais » | apprise en chemin | Appris d’un tourbier : où poser le pied, où ne pas le poser. |
| carte « Trace dans la neige » | apprise en chemin | Appris d’un charbonnier des hauts : on ouvre la trace à tour de rôle. |
| carte « Onguent des marcheurs » | apprise en chemin | Recette d’un colporteur : pieds graissés, courroies refaites. La nuit repose davantage. |
| carte « Camp dressé » | de base | Tentes tendues, rigoles creusées : on dort comme sous un toit. |
| carte « Veillée sous la laine » | de base | Roulés dans les couvertures, au plus près des braises. |
| carte « Fil tendu » | de base | Les clochettes posées avec soin, loin du feu : nul n’approche sans bruit. |
| carte « Bâts et courroies » | de base | Avec de bonnes sangles, la charge se porte mieux. |
| carte « Bêtes bouchonnées » | de base | On étrille, on vérifie les fers et les sangles. Demain, la route pèse moins à tout le monde. |
| carte « Bâts équilibrés » | de base | La charge est refaite bête par bête : elles portent davantage. |
| carte « Vieux chants de marche » | apprise en chemin | Appris d’un routier. La compagnie repart d’un bon pas : deux heures gagnées, +3 pour toucher. |

## Talents par branche

### G-ARM Maîtrise des armes

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| G-ARM-01 | Maniement | P | +5 pp aux attaques avec armes courantes. | toucherMelee +5 | combat et jeu | passif |
| G-ARM-02 | Coup précis | P | +2 pp aux critiques de mêlée. | — | — | — |
| G-ARM-03 | Coup puissant | P | +5% dégâts de mêlée. | degatsMelee +5 | combat et jeu | passif |
| G-ARM-04 | Désarmement | A | Test CC opposé à CC ; succès : arme tenue indisponible jusqu'à fin du prochain tour adverse. | — | — | — |
| G-ARM-05 | Spécialisation | C | Choisir une famille d'armes de mêlée ; +5 pp attaque avec cette famille. | — | — | — |
| G-ARM-06 | Feinte | A | Test CC ; succès : cible exposée 2 tours. | — | — | — |
| G-ARM-07 | Ambidextrie | P | Réduit de 10 pp le malus de main secondaire, sans ajouter d'action. | — | — | — |
| G-ARM-08 | Brise-garde | A | Attaque de mêlée réussie : ignore 25% de la protection de la cible. | — | — | — |
| G-ARM-09 | Enchaînement | A | Deux attaques de mêlée sur la même cible, chacune à -10 pp ; pas de réaction ni attaque supplémentaire déclenchée. | — | — | — |
| G-ARM-10 | Maître d'armes | P | +10% dégâts et +3 pp critiques avec la famille choisie au rang 5. | — | — | — |

### G-DEF Défense et protection

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| G-DEF-01 | Garde | P | +5 pp aux tests de défense de mêlée. | defense +5 | combat et jeu | passif |
| G-DEF-02 | Parade | A | Réaction : test CC à une attaque de mêlée réussie, annule cette attaque si succès. | — | — | — |
| G-DEF-03 | Esquive | A | Réaction : test I, annule une attaque évitable si succès. | — | — | — |
| G-DEF-04 | Bouclier | P | +10 pp aux parades lorsque équipé d'un bouclier. | — | — | — |
| G-DEF-05 | Protection | A | Un allié adjacent devient protégé pendant 2 tours. | — | — | — |
| G-DEF-06 | Riposte | A | Réaction : après échec d'une attaque ennemie de mêlée, attaque immédiate à -10 pp. | — | — | — |
| G-DEF-07 | Garde renforcée | P | +5 pp au test de garde et réduction de 5% des dégâts physiques reçus. | defense +5, reduction +5 | combat et jeu | passif |
| G-DEF-08 | Interception | A | Réaction : recevoir à la place d'un allié adjacent une attaque simple, avec -20% dégâts reçus. | — | — | — |
| G-DEF-09 | Dernier rempart | P | Une fois par repos long, une attaque non massive qui mettrait à 0 B laisse à 1 B. | — | — | — |
| G-DEF-10 | Bastion | A | Pendant 2 tours, soi et alliés adjacents sont protégés ; soi subit -15% dégâts physiques supplémentaires. | — | — | — |

### G-PUI Puissance physique

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| G-PUI-01 | Robustesse | P | +5 pp aux tests d'effort et d'endurance physique. | — | — | — |
| G-PUI-02 | Effort | P | Capacité de charge +10%. | — | — | — |
| G-PUI-03 | Endurance | P | Épuisement physique accumulé -10%. | — | — | — |
| G-PUI-04 | Charge | A | Se déplacer jusqu'à M puis attaquer en mêlée, +10% dégâts si déplacement préalable. | — | — | — |
| G-PUI-05 | Lutte | A | Test F (F×10 pour d100) opposé à F : cible immobilisée 1 tour. | — | — | — |
| G-PUI-06 | Renversement | A | Test F opposé à F ; succès : cible ralentie et exposée 1 tour. | — | — | — |
| G-PUI-07 | Force maîtrisée | P | +10 pp aux tests de déplacement d'objets lourds ; +5% dégâts armes lourdes. | — | — | — |
| G-PUI-08 | Impact brutal | A | Attaque d'arme lourde, +15% dégâts, cible ralentie 1 tour si succès. | — | — | — |
| G-PUI-09 | Assaut dévastateur | A | Attaque de mêlée à -10 pp, +25% dégâts sur succès. | — | — | — |
| G-PUI-10 | Force herculéenne | P | Capacité de charge +20% supplémentaire et +5 pp aux tests de lutte. | — | — | — |

### G-TIR Combat à distance

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| G-TIR-01 | Visée | P | +5 pp aux tests de tir. | toucherTir +5 | combat et jeu | passif |
| G-TIR-02 | Rechargement | P | Temps de rechargement -15%, sans supprimer une action minimale. | — | — | — |
| G-TIR-03 | Tir précis | P | +3 pp critiques à distance. | — | — | — |
| G-TIR-04 | Tir rapide | A | Recharger puis tirer dans la même action à -15 pp ; recharge 4 tours. | — | — | — |
| G-TIR-05 | Arme spécialisée | C | Choisir arcs, arbalètes ou projectiles ; +5 pp sur cette famille. | — | — | — |
| G-TIR-06 | Tir lointain | P | Portée efficace +15%. | — | — | — |
| G-TIR-07 | Tir mobile | P | Réduit de 10 pp le malus de tir après déplacement. | — | — | — |
| G-TIR-08 | Tir pénétrant | A | Attaque à distance ignorant 25% de la protection physique. | — | — | — |
| G-TIR-09 | Tir d'élite | A | Attaque à distance +10 pp, +5 pp critiques ; nécessite absence de déplacement depuis le début du tour. | — | — | — |
| G-TIR-10 | Maître tireur | P | +10% dégâts et +3 pp critiques avec la famille choisie au rang 5. | — | — | — |

### G-TAC Tactique et commandement

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| G-TAC-01 | Vigilance | P | +5 pp détection d'embuscades. | — | — | — |
| G-TAC-02 | Observation | U | Action Évaluer : révèle armure approximative et statut visible d'un adversaire. | — | — | — |
| G-TAC-03 | Formation | P | +5 pp défense si adjacent à un allié non incapacitant. | — | — | — |
| G-TAC-04 | Coordination | A | Un allié gagne +10 pp à sa prochaine attaque avant la fin du prochain tour. | — | — | — |
| G-TAC-05 | Commandement | P | +10 pp tests CD pour ordonner ou rallier. | autorite +10, intimidation +5 | conversation (actes sociaux) | action volontaire |
| G-TAC-06 | Ralliement | A | Test CD ; retire terrifié à un allié à portée. | — | — | — |
| G-TAC-07 | Anticipation | P | +10 pp aux tests d'initiative en début de combat. | — | — | — |
| G-TAC-08 | Contre-tactique | A | Test CD opposé à CD de l'ennemi ; annule un bonus de formation visible, 2 tours. | — | — | — |
| G-TAC-09 | Meneur de guerre | A | Alliés à portée : +5 pp attaque et défense 2 tours. | — | — | — |
| G-TAC-10 | Stratège | P | Une fois par combat, début de premier tour : déplacement gratuit de M/2 (arrondi inférieur, min 1) pour soi et un allié. | — | — | — |

### G-DIS Discipline et résistance

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| G-DIS-01 | Sang-froid | P | +5 pp aux tests CL contre la peur. | — | — | — |
| G-DIS-02 | Courage | P | Durée de terrifié -1 tour (minimum 1). | — | — | — |
| G-DIS-03 | Résistance | P | +5 pp aux tests E×10 contre fatigue physique. | — | — | — |
| G-DIS-04 | Tolérance à la douleur | P | Réduit de 5 pp les malus de blessure sur les tests. | — | — | — |
| G-DIS-05 | Résistance aux toxines | P | +10 pp aux tests de résistance aux toxines fictives. | — | — | — |
| G-DIS-06 | Récupération | P | +10% récupération de fatigue lors d'un repos normal. | — | — | — |
| G-DIS-07 | Volonté de fer | P | +10 pp aux tests FM contre contrôle mental. | — | — | — |
| G-DIS-08 | Intrépidité | P | Une fois par combat, ignore la première application de terrifié. | — | — | — |
| G-DIS-09 | Ténacité | A | Retire ralenti et exposé de soi ; recharge 5 tours. | — | — | — |
| G-DIS-10 | Indomptable | P | Une fois par repos long, relance un test CL ou FM raté ; le second résultat est définitif. | — | — | — |

### F-CHA Chasse et tir

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| F-CHA-01 | Chasseur | U | Action Chasser : test CT en zone giboyeuse, ressources selon faune locale, une fois par étape. | — | — | — |
| F-CHA-02 | Visée naturelle | P | +5 pp tir à l'arc en terrain naturel. | — | — | — |
| F-CHA-03 | Approche | P | +10 pp approche discrète de créatures non alertées. | — | — | — |
| F-CHA-04 | Tir silencieux | P | Bruit de tir à l'arc -20% dans le calcul d'alerte. | — | — | — |
| F-CHA-05 | Dépeçage | P | Rendement des ressources animales +20%, arrondi selon le système de loot. | — | — | — |
| F-CHA-06 | Tir ciblé | A | Tir réussi : cible ralentie 2 tours. | — | — | — |
| F-CHA-07 | Chasse au gros gibier | P | +10 pp aux tests de chasse sur grande créature. | — | — | — |
| F-CHA-08 | Traque des monstres | U | Action Étudier créature : test INT, révèle une résistance ou vulnérabilité connue. | — | — | — |
| F-CHA-09 | Tir fatal | A | Tir contre une cible non alertée : +20% dégâts si succès, recharge 5 tours. | — | — | — |
| F-CHA-10 | Maître chasseur | P | +10% dégâts à distance contre bêtes et rendement de chasse +15% supplémentaire. | — | — | — |

### F-PIS Pistage et perception

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| F-PIS-01 | Observation | P | +5 pp aux tests de perception. | perception +5 | competences-terrain.js, conversation (actes sociaux) | effet continu |
| F-PIS-02 | Ouïe fine | P | Portée de détection sonore +15%. | — | — | — |
| F-PIS-03 | Vue perçante | P | Portée de détection visuelle +15%. | vue +15 | competences-terrain.js | effet continu |
| F-PIS-04 | Lecture des traces | U | Action Pister : test I, affiche direction et fraîcheur des indices accessibles. | — | competences-sociales.js, competences-terrain.js, competences-usages.js | action volontaire |
| F-PIS-05 | Recherche | P | +10 pp tests de recherche en extérieur. | recherche +10 | competences-terrain.js, conversation (actes sociaux) | action volontaire |
| F-PIS-06 | Sens du danger | P | +10 pp détection d'embuscades et dangers naturels. | danger +10 | competences-terrain.js, combat et jeu | effet continu |
| F-PIS-07 | Piste ancienne | P | Réduit de 15 pp le malus de piste ancienne. | — | — | — |
| F-PIS-08 | Contre-pistage | A | Test I en exploration : réduit de 25% la progression des poursuivants pendant une étape. | — | — | — |
| F-PIS-09 | Instinct du pisteur | P | Une fois par scène, relance un test de pistage raté. | — | — | — |
| F-PIS-10 | Traqueur suprême | P | +10 pp pistage et accès à un indice supplémentaire lors d'une réussite critique de recherche. | recherche +10 | competences-terrain.js, conversation (actes sociaux) | action volontaire |

### F-SUR Survie et nature

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| F-SUR-01 | Cueillette | U | Action Récolter : test INT, ressources végétales selon biome et saison. | cueillette +1 | competences-terrain.js | bivouac |
| F-SUR-02 | Feu de camp | U | Action Installer camp si matériel et lieu valides ; permet un repos normal. | — | — | — |
| F-SUR-03 | Pêche | U | Action Pêcher si eau et outil valides : test DEX, ressources locales. | — | — | — |
| F-SUR-04 | Orientation | P | +10 pp pour éviter de s'égarer en nature. | — | — | — |
| F-SUR-05 | Herboristerie | U | Identifier et récolter les catégories de plantes médicinales du jeu. | — | — | — |
| F-SUR-06 | Résistance climatique | P | Fatigue provenant de la météo -20%. | fatigueMeteo +20 | competences-terrain.js | effet continu |
| F-SUR-07 | Abri amélioré | P | Repos en camp naturel : +1 B récupérée si repos autorisé. | reposCamp +1 | competences-terrain.js | bivouac |
| F-SUR-08 | Survie extrême | P | +10 pp contre risques climatiques ou d'épuisement. | — | — | — |
| F-SUR-09 | Autonomie | P | Consommation de provisions en voyage -20%. | — | — | — |
| F-SUR-10 | Maître de la nature | P | Une fois par étape, première récolte naturelle réussie : +1 unité commune si disponible. | — | — | — |

### F-MOB Mobilité et exploration

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| F-MOB-01 | Marche | P | Fatigue de déplacement en extérieur -10%. | fatigueMarche +10 | competences-terrain.js | effet continu |
| F-MOB-02 | Escalade | U | Action Escalader avec test F×10 ou DEX selon obstacle ; équipement requis si dangereux. | — | competences-terrain.js, competences-usages.js | action volontaire |
| F-MOB-03 | Natation | U | Action Nager dans les passages autorisés ; +5 pp au test de traversée. | — | — | — |
| F-MOB-04 | Franchissement | P | +10 pp tests d'obstacles naturels. | — | — | — |
| F-MOB-05 | Course | A | Déplacement maximal +2 cases ce tour ; pas d'attaque supplémentaire. | — | — | — |
| F-MOB-06 | Marche silencieuse | P | Bruit de déplacement en terrain naturel -20%. | bruitNature +20 | competences-terrain.js | effet continu |
| F-MOB-07 | Terrain difficile | P | Réduit de 1 case la pénalité de mouvement liée au terrain. | — | — | — |
| F-MOB-08 | Infatigable | P | Fatigue de voyage -15% supplémentaire. | fatigueMarche +15 | competences-terrain.js | effet continu |
| F-MOB-09 | Passage invisible | A | Test DEX : permet de traverser une zone naturelle surveillée sans accroître l'alerte si succès. | — | — | — |
| F-MOB-10 | Voyageur infatigable | P | Vitesse de voyage en terrain naturel +15%, sans franchir les zones interdites. | — | — | — |

### F-PIE Pièges et embuscades

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| F-PIE-01 | Collets | U | Débloque les recettes et actions de petits pièges de chasse du jeu. | — | — | — |
| F-PIE-02 | Détection | P | +10 pp aux tests de détection de pièges. | — | — | — |
| F-PIE-03 | Désamorçage | U | Action Désactiver piège détecté, test DEX avec outils requis. | — | — | — |
| F-PIE-04 | Camouflage | P | +10 pp pour dissimuler ses pièges en milieu naturel. | — | — | — |
| F-PIE-05 | Piège spécialisé | C | Choisir une catégorie de pièges du jeu ; +10 pp installation. | — | — | — |
| F-PIE-06 | Embuscade | P | Première attaque en combat depuis une position non détectée : +5 pp. | — | — | — |
| F-PIE-07 | Immobilisation | U | Débloque les pièges ludiques infligeant immobilisé 1 tour. | — | — | — |
| F-PIE-08 | Piège complexe | P | +10 pp désactivation des pièges complexes, avec outils adaptés. | — | — | — |
| F-PIE-09 | Zone piégée | P | Capacité maximale de pièges actifs personnels +1, dans les limites de la carte. | — | — | — |
| F-PIE-10 | Maître trappeur | P | Pièges de la catégorie choisie : +15% efficacité (dégâts OU durée ; durée +1 tour au maximum). | — | — | — |

### F-ANI Animaux et dressage

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| F-ANI-01 | Soins animaliers | U | Action Soigner animal apprivoisé : consomme un soin, test INT, restaure 1 B. | — | — | — |
| F-ANI-02 | Affinité animale | P | +10 pp interactions pacifiques avec animaux. | — | — | — |
| F-ANI-03 | Dressage | U | Apprendre un ordre de base à un animal compatible par entraînement. | — | — | — |
| F-ANI-04 | Équitation | U | Utiliser les montures autorisées et +5 pp tests de contrôle de monture. | — | — | — |
| F-ANI-05 | Apaisement | A | Test SOC sur bête non hostile ou effrayée : réduit son agitation d'un niveau. | — | — | — |
| F-ANI-06 | Compagnon animal | U | Permet de recruter et gérer un compagnon compatible, maximum un actif. | — | — | — |
| F-ANI-07 | Dressage avancé | U | Débloque les ordres Garder, Rapporter, Suivre à distance. | — | — | — |
| F-ANI-08 | Coordination animale | A | Compagnon en portée gagne +10 pp à sa prochaine action avant fin du prochain tour. | — | — | — |
| F-ANI-09 | Lien animal | P | +10 pp tests pour rappeler ou rassurer le compagnon. | — | — | — |
| F-ANI-10 | Maître des bêtes | P | Compagnon actif reçoit +10% B max et +5 pp aux actions commandées. | — | — | — |

### R-FUR Furtivité et infiltration

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| R-FUR-01 | Discrétion | P | +5 pp tests de furtivité. | — | — | — |
| R-FUR-02 | Dissimulation | P | +10 pp pour se cacher à couvert. | — | — | — |
| R-FUR-03 | Pas silencieux | P | Bruit de déplacement -15%. | bruit +15 | competences-terrain.js | effet continu |
| R-FUR-04 | Camouflage urbain | P | +10 pp furtivité en milieu urbain. | — | — | — |
| R-FUR-05 | Infiltration | U | Action Repérer passage discret : révèle les voies prévues pour infiltration dans la zone. | — | competences-terrain.js, competences-usages.js | action volontaire |
| R-FUR-06 | Filature | P | +10 pp pour suivre un PNJ sans alerter. | — | — | — |
| R-FUR-07 | Dissimulation avancée | P | Portée de détection ennemie contre soi -10% lorsqu'on est caché. | — | — | — |
| R-FUR-08 | Contre-filature | A | Test I en exploration : révèle un poursuivant actif détectable. | — | — | — |
| R-FUR-09 | Présence effacée | P | Une fois par scène, un échec de furtivité non critique peut être relancé. | — | — | — |
| R-FUR-10 | Ombre | P | +10 pp furtivité et bruit -10% supplémentaire tant que non détecté. | bruit +10 | competences-terrain.js | effet continu |

### R-VOL Vol et manipulation

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| R-VOL-01 | Escamotage | U | Action Escamoter un objet autorisé par le scénario : test DEX. | — | — | — |
| R-VOL-02 | Crochetage | U | Interagir avec serrure simple du jeu, test DEX et outil de crochetage. | — | — | — |
| R-VOL-03 | Vol à la tire | U | Action de vol fictive sur PNJ éligible : test DEX ; alerte/réputation si échec. | — | — | — |
| R-VOL-04 | Évaluation | P | +10 pp identification de valeur des objets et butins. | — | — | — |
| R-VOL-05 | Serrures complexes | U | Autorise les serrures de difficulté intermédiaire dans le jeu. | — | — | — |
| R-VOL-06 | Fouille experte | P | +10 pp aux tests de fouille de contenants. | — | — | — |
| R-VOL-07 | Coffres renforcés | U | Autorise les serrures difficiles sauf verrou scénaristique. | — | — | — |
| R-VOL-08 | Dextérité supérieure | P | +10 pp tests DEX des interactions de précision. | — | — | — |
| R-VOL-09 | Vol magistral | P | Une fois par scène, relance un test raté d'escamotage ou d'ouverture. | — | — | — |
| R-VOL-10 | Maître voleur | P | +10 pp aux tests de serrures et de vol du jeu ; temps d'interaction -20%. | — | — | — |

### R-TRO Tromperie et influence

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| R-TRO-01 | Baratin | P | +5 pp sur dialogues de persuasion trompeuse. | tromperie +5 | conversation (actes sociaux) | action volontaire |
| R-TRO-02 | Comédie | U | Débloque dialogues de performance et diversion sociale. | — | — | — |
| R-TRO-03 | Charme | P | +5 pp sur persuasion pacifique. | persuasion +5 | conversation (actes sociaux) | action volontaire |
| R-TRO-04 | Déguisement | U | Équiper une identité de couverture prévue par le scénario ; test SOC. | — | — | — |
| R-TRO-05 | Imitation | P | +10 pp lorsque déguisement cohérent avec le rôle. | — | — | — |
| R-TRO-06 | Bluff | A | Dialogue : test SOC opposé à INT ; réduit le soupçon d'un cran si scénario autorise. | tromperie +5 | conversation (actes sociaux) | action volontaire |
| R-TRO-07 | Fausse identité | U | Maintenir un identifiant de couverture persistant parmi ceux autorisés. | — | — | — |
| R-TRO-08 | Manipulation | P | +10 pp sur dialogues d'influence non coercitive. | — | — | — |
| R-TRO-09 | Imposture | P | Une fois par scène sociale, relance un jet de couverture raté. | — | — | — |
| R-TRO-10 | Maître manipulateur | P | +10 pp tromperie, débloque options de négociation experte scriptées. | tromperie +10 | conversation (actes sociaux) | action volontaire |

### R-COM Combat opportuniste

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| R-COM-01 | Arme légère | P | +5 pp attaques aux armes légères. | — | — | — |
| R-COM-02 | Coup bas | A | Attaque légère réussie : cible exposée 1 tour. | — | — | — |
| R-COM-03 | Attaque surprise | P | +10% dégâts contre cible non alertée, première attaque du combat. | — | — | — |
| R-COM-04 | Étourdissement | A | Attaque légère à -15 pp ; succès puis test E adverse raté : étourdi 1 tour. | — | — | — |
| R-COM-05 | Frappe ciblée | P | +3 pp critiques avec arme légère. | — | — | — |
| R-COM-06 | Feinte sournoise | A | Test CC opposé à I : cible exposée 2 tours. | — | — | — |
| R-COM-07 | Exploitation des failles | P | +10% dégâts contre cible exposée. | — | — | — |
| R-COM-08 | Contre-attaque | A | Réaction : après échec d'une attaque ennemie de mêlée, frappe légère à -5 pp. | — | — | — |
| R-COM-09 | Attaque opportuniste | A | Attaque légère sur cible exposée ou immobilisée : +20% dégâts, recharge 5 tours. | — | — | — |
| R-COM-10 | Duelliste des ombres | P | +5 pp attaque et défense avec arme légère en duel contre un seul ennemi adjacent. | — | — | — |

### R-RES Réseaux et commerce

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| R-RES-01 | Commérage | U | Action Rumeurs : accès aux indices sociaux existants, une fois par PNJ et scène. | — | — | — |
| R-RES-02 | Marchandage | P | Prix d'achat marchand -5%, prix de vente +5%, marge anti-arbitrage obligatoire. | prixAchat -5, marchandage +5 | combat et jeu, conversation (actes sociaux) | passif, action volontaire |
| R-RES-03 | Connaissance des rues | P | +10 pp recherche de lieux et interlocuteurs urbains. | — | — | — |
| R-RES-04 | Corruption | U | Débloque les dialogues de transaction douteuse prévus par le scénario, sans garantie de succès. | — | — | — |
| R-RES-05 | Receleurs | U | Accès aux PNJ receleurs éligibles, selon faction et réputation. | — | — | — |
| R-RES-06 | Contacts | U | Débloque un emplacement de contact, recruté par quête ou dialogue. | — | — | — |
| R-RES-07 | Informateurs | P | +10 pp vérification de rumeurs auprès de contacts. | — | — | — |
| R-RES-08 | Marché clandestin | U | Accès au catalogue clandestin scripté, selon réputation. | — | — | — |
| R-RES-09 | Réseau influent | P | Coût en monnaie des informations auprès de contacts -15%. | — | — | — |
| R-RES-10 | Maître des réseaux | P | Emplacement de contact +2 et +5 pp négociation avec contacts actifs. | marchandage +5 | conversation (actes sociaux) | action volontaire |

### R-EVA Agilité et évasion

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| R-EVA-01 | Souplesse | P | +5 pp tests de manœuvre DEX. | — | — | — |
| R-EVA-02 | Acrobaties | U | Action Franchir par acrobatie sur les obstacles compatibles ; test DEX. | — | — | — |
| R-EVA-03 | Esquive | A | Réaction : test I annule une attaque évitable si succès, groupe Esquive commun. | — | — | — |
| R-EVA-04 | Réflexes | P | +10 pp initiative au début d'un combat. | — | — | — |
| R-EVA-05 | Fuite | A | Se déplacer jusqu'à M sans déclencher de réaction de désengagement, recharge 4 tours. | — | — | — |
| R-EVA-06 | Escalade urbaine | P | +10 pp escalade de structures urbaines. | — | — | — |
| R-EVA-07 | Dégagement | A | Test DEX : retire immobilisé de soi si la source physique le permet. | — | — | — |
| R-EVA-08 | Évasion complexe | P | +10 pp évasion de contraintes physiques prévues par le jeu. | — | — | — |
| R-EVA-09 | Insaisissable | P | Une fois par combat, +15 pp sur la première tentative de fuite. | — | — | — |
| R-EVA-10 | Roi de l'évasion | P | +5 pp esquive et +1 M lors de l'action Fuite uniquement. | — | — | — |

### L-ERU Érudition et connaissances

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| L-ERU-01 | Lecture et écriture | U | Accès à la lecture et rédaction des documents courants. | — | — | — |
| L-ERU-02 | Histoire | P | +10 pp sur tests de connaissance historique. | histoire +10 | competences-terrain.js | action volontaire |
| L-ERU-03 | Linguistique | C | Choisir une langue du monde disponible ; apprendre cette langue. | — | conversation (actes sociaux) | passif |
| L-ERU-04 | Cartographie | U | Action Cartographier : révèle les informations cartographiques prévues pour une zone explorée. | — | — | — |
| L-ERU-05 | Recherche | P | +10 pp recherche dans livres et archives. | archives +10 | competences-terrain.js | action volontaire |
| L-ERU-06 | Déchiffrement | U | Action Déchiffrer les textes compatibles, test INT et langue requise. | — | — | — |
| L-ERU-07 | Expertise | C | Choisir une discipline savante ; +10 pp tests de connaissance correspondants. | — | — | — |
| L-ERU-08 | Savoirs anciens | P | +10 pp tests de connaissance des ruines et objets anciens. | ruines +10 | competences-terrain.js | action volontaire |
| L-ERU-09 | Savoir interdit | U | Accès aux documents occultes autorisés par scénario, tests FM de risque conservés. | — | — | — |
| L-ERU-10 | Grand érudit | P | Une fois par scène, relance un test INT de connaissance raté. | — | — | — |

### L-MED Médecine et soins

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| L-MED-01 | Premiers soins | U | Action Soigner : consomme un pansement du jeu, test DEX, +1 B ; une fois par cible/scène. | — | competences-sociales.js, competences-usages.js, soins | action volontaire |
| L-MED-02 | Diagnostic | U | Action Examiner : test INT révèle les statuts médicaux du jeu. | — | — | — |
| L-MED-03 | Traumatologie | P | +1 B aux premiers soins réussis. | — | soins | passif |
| L-MED-04 | Pharmacologie | P | +10 pp à l'identification des médicaments fictifs. | — | — | — |
| L-MED-05 | Chirurgie | U | Débloque les soins avancés en lieu équipé ; test DEX, matériaux consommés. | — | soins | passif |
| L-MED-06 | Traitement des maladies | U | Débloque les traitements des maladies du jeu, recettes et délais requis. | — | — | — |
| L-MED-07 | Soins avancés | P | +10% efficacité des consommables de soin appliqués à un allié. | — | — | — |
| L-MED-08 | Chirurgie complexe | P | +10 pp aux tests de soins chirurgicaux fictifs. | — | soins | passif |
| L-MED-09 | Sauvetage critique | A | Une fois par repos long, stabilise un allié à 0 B encore secourable et lui rend 1 B, avec kit. | — | — | — |
| L-MED-10 | Maître médecin | P | +10 pp tests de soins et +1 B aux premiers soins réussis, en respectant le plafond de la cible. | — | soins | passif |

### L-ALC Alchimie et préparations

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| L-ALC-01 | Identification | U | Action Identifier les réactifs fictifs, test INT. | — | — | — |
| L-ALC-02 | Préparations | U | Débloque recettes de mélanges alchimiques communs du jeu. | — | — | — |
| L-ALC-03 | Extraction | P | Rendement des réactifs alchimiques +10%. | — | — | — |
| L-ALC-04 | Chimie | P | +10 pp tests de fabrication alchimique. | — | — | — |
| L-ALC-05 | Antidotes | U | Débloque recettes d'antidotes fictifs contre statuts toxiques. | — | — | — |
| L-ALC-06 | Distillation | P | Temps de fabrication alchimique -15%. | — | — | — |
| L-ALC-07 | Préparations rares | U | Débloque recettes de qualité rare autorisées et découvertes. | — | — | — |
| L-ALC-08 | Transmutation | U | Débloque recettes fantastiques de transformation de matériaux, selon coût et niveau. | — | — | — |
| L-ALC-09 | Élixirs supérieurs | P | +10% durée des consommables bénéfiques fabriqués, maximum +1 tour. | — | — | — |
| L-ALC-10 | Grand alchimiste | P | Une fois par repos long, sur fabrication réussie, restitue 1 unité d'un ingrédient commun consommé. | — | — | — |

### L-ART Artisanat et ingénierie

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| L-ART-01 | Outils | U | Utiliser les établis et outils de base compatibles. | — | — | — |
| L-ART-02 | Réparation | U | Restaurer la durabilité d'un objet réparable, matériaux et test requis. | — | — | — |
| L-ART-03 | Matériaux | P | +10 pp tests d'identification des matériaux. | — | — | — |
| L-ART-04 | Fabrication | U | Débloque fabrication de biens communs à partir des recettes découvertes. | — | — | — |
| L-ART-05 | Métallurgie | U | Débloque les recettes de transformation des métaux du jeu. | — | — | — |
| L-ART-06 | Mécanismes | U | Fabriquer/réparer les mécanismes simples prévus par le catalogue. | — | — | — |
| L-ART-07 | Ingénierie | C | Choisir une spécialité de matériau ; +10 pp aux tests de fabrication correspondants. | — | — | — |
| L-ART-08 | Perfectionnement | P | Durabilité +10% à la création d'objets de la spécialité. | — | — | — |
| L-ART-09 | Invention | U | Débloque les recettes avancées d'ingénierie découvertes, sans les inventer automatiquement. | — | — | — |
| L-ART-10 | Maître ingénieur | P | Temps fabrication/réparation -20% dans la spécialité ; +5 pp qualité. | — | — | — |

### L-MAG Magie et occultisme (rang de branche lu par : carrières (effets, magie))

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| L-MAG-01 | Sensibilité magique | P | +5 pp tests pour reconnaître manifestations magiques. | — | — | — |
| L-MAG-02 | Détection magique | U | Action Examiner aura : test INT, révèle aura prévue par le scénario. | — | — | — |
| L-MAG-03 | Méditation | P | Récupération de concentration au repos court +1 RC, une fois par repos long. | — | — | — |
| L-MAG-04 | Langage mystique | U | FORMATION_ARCANIQUE requise ; utiliser grimoires et formules accessibles. | — | — | — |
| L-MAG-05 | Incantation | U | FORMATION_ARCANIQUE ; débloque sorts élémentaires du catalogue après apprentissage de chacun. | — | magie (sorts) | passif |
| L-MAG-06 | Concentration | P | +10 pp tests pour maintenir une incantation. | — | — | — |
| L-MAG-07 | Maîtrise des sorts | P | +5 pp tests de lancement de sorts connus. | — | magie (sorts) | passif |
| L-MAG-08 | Enchantement | U | Débloque recettes d'enchantements fictifs, avec FORMATION_ARCANIQUE et composants. | — | — | — |
| L-MAG-09 | Rituels avancés | U | Débloque les rituels avancés découverts ; temps, lieu et composants requis. | — | — | — |
| L-MAG-10 | Maîtrise arcanique | P | Une fois par combat, premier sort réussi coûte 1 RC de moins, minimum 1. | — | — | — |

### L-THE Théologie et éloquence (rang de branche lu par : carrières (effets, magie))

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
| L-THE-01 | Connaissance des cultes | P | +10 pp sur tests de connaissance religieuse. | — | — | — |
| L-THE-02 | Rituels | U | Participer aux rites sociaux et cérémonies accessibles, sans pouvoir surnaturel. | — | — | — |
| L-THE-03 | Éloquence | P | +5 pp discours de persuasion pacifique. | persuasion +5 | conversation (actes sociaux) | action volontaire |
| L-THE-04 | Consolation | A | Test SOC : allié gagne +10 pp au prochain test contre peur de la scène. | — | — | — |
| L-THE-05 | Liturgie | U | FORMATION_RELIGIEUSE requise ; débloque les prières surnaturelles connues du catalogue. | — | magie (sorts) | passif |
| L-THE-06 | Protection spirituelle | A | 2 RC ; un allié gagne +10 pp résistance aux effets spirituels 2 tours. | — | — | — |
| L-THE-07 | Résistance spirituelle | P | +10 pp résistance à la peur et influence surnaturelle. | — | magie (sorts) | passif |
| L-THE-08 | Exorcisme | A | 2 RC ; test FM opposé à source surnaturelle, retire un statut de possession si règles le permettent ; 1/repos long. | — | — | — |
| L-THE-09 | Autorité religieuse | U | Débloque dialogues d'autorité auprès des institutions alliées selon réputation. | autorite +10 | conversation (actes sociaux) | action volontaire |
| L-THE-10 | Maître théologien | P | Une fois par combat, première prière réussie coûte 1 RC de moins, minimum 1. | — | — | — |

# B02 : compétences et carrières dans les dialogues

Dans les conversations, ce que la compagnie peut faire dépend de ce que ses membres ont réellement acquis. Sont pris en
compte les caractéristiques achetées, les talents appris et les savoir-faire gardés de chaque carrière. B02 n'ajoute
aucun référentiel ni aucune compétence à acheter. Le moteur de règles résout les actes avec ses six degrés. Le test
`npm run test:competences-dialogue` couvre ce lot, et `docs/matrice-competences.md` se régénère seul.

| Sous-étape | Réalisation |
| --- | --- |
| B02.01–03 | La matrice est générée et vérifiée par les tests : 42 talents reliés sur 240, 41 savoir-faire sur 47 (29 avant). Les talents sans usage sont listés par thème. |
| B02.04 | La chance se calcule sur les acquis réels. Un talent prévu par la carrière mais non appris ne compte pas, et le test le vérifie. |
| B02.05, B02.2 | Douze domaines sociaux, chacun relié à un acte du moteur ou à une relance : Charme (persuader, rassurer, donner sa parole), Tromperie (mentir), Marchandage (marchander), Négociation (compromis), Intimidation, Corruption, Commandement (autorité), Interrogatoire (accuser preuve à l'appui), Savoir (questions de connaisseur), Commérage (« Qui d'autre ? »), Intuition (retenue), Étiquette (le rang de l'orateur face à celui du PNJ). |
| B02.06 | Le PNJ oppose son Calme, son Intuition ou son Évaluation, avec les poids de la V1. Sa confiance, sa réputation et son caractère comptent aussi. |
| B02.07 | « Qui prend la parole ? » : dès que la compagnie compte plus d'un membre, chaque compagnon apparaît avec l'estimation du moteur (« Possible », « Difficile »…), et le pourcentage s'affiche en mode « Chance indicative ». |
| B02.08 | Assistance : un autre compagnon conscient, présent et réellement qualifié pour l'acte, par un talent relié ou un savoir-faire, donne +10 au plus. Ce bonus n'est pas cumulable. |
| B02.09, B02.3 | Question de connaisseur : un savoir-faire ou un talent acquis ouvre une relance sur les sujets de sa spécialité (médecine, histoire, théologie, magie, commerce, pistage, survie, artisanat, armes et métaux, choses militaires, la rue, bêtes). Le PNJ dit alors le fait tel qu'il le sait, et démêle une version déformée. Il ne livre jamais un secret à un inconnu, ni plus que ce qu'il sait. |
| B02.10 | Langues et peuples sont distincts. La langue se sait par le peuple d'origine ou par le talent existant Linguistique (L-ERU-03, avec la langue choisie). Parler la langue du PNJ vaut +5. La différence culturelle (−5) dépend de l'orateur, même s'il passe par un traducteur. Un PNJ qui ne parle pas le reikspiel exige un interprète : sans lui, −30 ; avec lui, −5. |
| B02.5 | État physique : un orateur sous 50 % de ses Blessures maximales perd 10 points. L'équipement compte déjà pour intimider. |
| B02.4 | Carrières : le rang vient de la carrière, et les spécialités viennent des savoir-faire, gardés après une reconversion (vérifié par le test). |
| B02.11 | Les résultats passent par les effets existants : missions, affinité, réputation, dettes, mensonges et promesses. |
| B02.12 | La matrice décrit les domaines, l'assistance et les spécialités. Elle est régénérée et contrôlée par `test:matrice-competences`. |

Les trois règles nouvelles (assistance, blessures, interprète) ont été validées par Chelnar le 1er janvier, avec les
précisions ci-dessus.

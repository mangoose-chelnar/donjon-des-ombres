# B04 : dialogues selon métier, peuple et rang (0.0.74)

Le moteur donne au PNJ son savoir, son histoire et son identité ; la voix lui donne une manière de dire. Elle ne change
jamais ce qui est dit : un PNJ ne sait que ce qu'il a vécu, constaté ou appris par une source identifiable, et le moteur
peut toujours expliquer pourquoi il le dit. Aucun réseau n'est modifié, aucune chance ne change.

## Audit (avant B04)

| Formule | Où | Avant | Après |
| --- | --- | --- | --- |
| Accueil | `dialogues.js` (`accueil`) | quatre phrases en dur selon le peuple | `accueilVoix` (`dialogue-voix.js`) |
| Ouï-dire, prudence, refus | `dialogues.js` (`dire`) | un seul cadre pour tous | `cadreVoix`, le cadre du moteur reste le repli |
| Ignorance | `dialogues.js` (`answer`) | « Je n'en sais rien de sûr. » | `ignoranceVoix` + le même renvoi vers qui sait |
| Mise en minuscule d'un fait | `dialogues.js` | ici | `dialogue-voix.js`, réexporté (une source) |
| Sujets du métier | `dialogue-choix.js` | seulement si `npc.fonction` | métier lu aussi dans le titre (`fonctionDe`) |
| Rang de l'orateur | `social.js` (`rangDe`, B02) | chances seulement | aussi la formule d'adresse (`ctx.orateur`) ; chances inchangées |
| Langue, culture, Étiquette | `social.js` (B02) | inchangé | inchangé |

## Composition (sans multiplier les phrases écrites)

| Dimension | Source | Influence |
| --- | --- | --- |
| Métier | 13 profils (`VOIX`) + 15 particularités (`PARTICULARITES`, clés de `METIERS`) | accueil, refus, sujets en tête |
| Rang du PNJ | foyer (noble, bourgeois, peuple, marginal) | registre : soutenu, courant, familier |
| Peuple | `PEUPLES_VOIX` : humains, nains, elfes, halfelins | quelques tournures, chez une part seulement des gens de ce peuple (pas de caricature) ; les elfes montent d'un registre |
| Tempérament | personnalité de la mémoire de conversation | chaleureux : un mot aimable de plus ; froid : une seule phrase |
| Mémoire (B03) | registre des relations | familier (« mon ami », « content de vous revoir ») ; méfiant (sec, sans politesse) |
| Rang de l'orateur | compagnon choisi (`rangDe`) | Messire, Maître, l'ami… selon le registre du PNJ |
| Situation | contexte de la conversation | inchangé (heure, pénurie, fête, etc.) |

Un PNJ garde sa voix d'une rencontre à l'autre (tirages stables sur son identifiant), varie ses tournures (jour, visite),
et la retrouve après une sauvegarde relue. Ajouter un peuple : déclarer ses usages dans `PEUPLES_VOIX`, sans autre code.

## Règles de fidélité

- Le fait est repris tel quel (détail ou forme courte du moteur) ; la voix n'en change que le cadre.
- Un ouï-dire garde une marque de doute et une réserve (« pas certain », « rien n'est sûr ») ; un fait sûr n'en reçoit pas.
- Un refus reste négatif ; une ignorance reste une ignorance et renvoie vers qui sait, comme avant.
- Une formule qui évoque un lieu, une activité ou une situation (« ma salle », « le fer n’attend pas », « les affaires ») porte une
  condition `si` et n’est dite que si le moteur l’établit (`CONDITIONS` dans `dialogue-voix.js`) :
  - `travail` : le PNJ est à son poste (son activité du moment, `npc.doing`, n’est ni le repos, ni le repas, ni l’office) ;
  - `salle` : l’aubergiste est à son poste et tient le fait de seconde main, de ceux qui passent chez lui (voyageurs, relais, « ce qu’on raconte ») ;
  - `secret` : le fait est confidentiel (secret ≥ 0,5).
  Sinon la voix prend une formule neutre de son profil, ou le refus générique de son registre. Un refus ne crée donc pas de contexte absent.
- Aucune formule n'ajoute un fait, une certitude, une promesse, une menace ou une décision (vérifié sur toutes les formules).
- Le modèle de parole reçoit la phrase du moteur déjà dite dans la voix du PNJ, et reste sous `sensGarde`.

## Exemple : un même fait

« Une bande de brigands a été signalée sur la route du nord », de seconde main :
- artisan : « Une bande de brigands a été signalée sur la route du nord, à ce qu'on raconte. Je n'en suis pas sûr. »
- noble : « Il se dit qu'une bande de brigands a été signalée sur la route du nord. Rien n'est certain. »
- nain : « Bah ! On m'a dit qu'une bande de brigands a été signalée sur la route du nord. Je n'en suis pas certain. »
- mendiant : « J'ai entendu dire qu'une bande de brigands a été signalée sur la route du nord. J'en mettrais pas ma main au feu. »

## Tests (`npm run test:voix-pnj`)

Un même fait par quatre profils ; deux forgerons de tempéraments opposés ; un même PNJ avant et après une trahison ou un
service ; changement d'orateur et de rang (adresse seulement, chances et faits identiques, source conservée) ; changement
de métier sans perte de mémoire ; négations, incertitudes et repères conservés ; stabilité après sauvegarde relue ;
aucune formule qui promette, menace ou décide.

## Limites

- Les héros n'ont pas de sexe enregistré : l'adresse est au masculin, sauf si `sexe: 'femme'` est renseigné.
- Les héros de départ sont tous de rang « peuple » : les adresses « Messire » et « Maître » ne se voient qu'avec un
  orateur noble ou bourgeois (vérifié par les tests).

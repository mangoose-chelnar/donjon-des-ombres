# B06 : ce que le PNJ sait et accepte de révéler (0.0.76)

Règle fondatrice : un PNJ ne sait que ce qu'il a vécu, constaté ou appris par une source identifiable, et le moteur doit
toujours pouvoir expliquer pourquoi. B06 l'applique aux objets cachés, en commençant par les camps et les bandes.

## Architecture

- `src/enquetes.js` : le noyau, réutilisable. Un type d'objet d'enquête déclare ses objets réels (lus dans leur
  gestionnaire) et ses niveaux de précision. Pour chaque niveau, il déclare :
  - le métier qui peut le connaître ;
  - la condition vérifiable dans la simulation ;
  - le tirage déterministe propre au PNJ et à l'objet ;
  - la date, le rayon, le secret et la provenance.

  Le noyau fournit aussi :
  - `closDe`, qui clôt ce qu'on savait d'un objet quand la nouvelle de sa fin est reçue ;
  - `pisteDe`, qui donne ce que la compagnie note au journal et sur la carte ;
  - `rangPossible`, qui sert à orienter l'enquête vers un métier.
- `src/enquetes-camps.js` : le premier type d'objet, les camps de `populations.js`. C'est un pack de dialogue
  (« enquetes ») qui enrichit le sujet « Sécurité », sans sujet propre.
- Il n'y a pas de second gestionnaire. Le savoir acquis vit dans la mémoire ordinaire du PNJ (`m.knowledge`, sauvegardée).
  Le fournisseur lit l'état sans le modifier. Les disparitions, affaires criminelles, ruines et intrigues se déclareront de
  la même façon (`declarerEnquete`).

## Sept dimensions, séparées

| Dimension | Champ |
| --- | --- |
| Fait | `ref.objet` et `ref.id` (le camp réel) |
| Précision | `ref.niveau`, `ref.rang` et `ref.rayon` |
| Provenance | `source` (dite au joueur) et `ref.raison` (la justification du moteur) |
| Date | `day` : le jour de l'observation ou du rapport |
| Certitude | `certitude()` du moteur : observé, rapporté, périmé… |
| Confidentialité | `secret` |
| Volonté de le dire | la décision du moteur : confiance, relation B03, actes sociaux B02 |

## Niveaux pour un camp

| Niveau | Qui | Condition réelle | Acquisition | Date | Rayon | Secret |
| --- | --- | --- | --- | --- | --- | --- |
| Rumeur | Tout habitant | Menace du canton (fait existant) | Inchangée | Du jour | aucun | 0,1 |
| Traces | Bûcheron, charbonnier, scieur, éclaireur, berger, chasseur | Le camp est dans son secteur de travail (même secteur, ou à 5 km au plus) | Trois indices (un feu, des passages, des coupes). Chacun a sa chance par période de 14 jours (0,55 pour un éclaireur, 0,4 pour les autres), au plus tôt 3 jours après l'installation | Jour de la découverte | 3 km | 0,3 |
| Secteur | Garde, sergent, officier, vétéran, sentinelle, patrouilleur, milicien, recrue | Le secteur du camp est le sien ou un voisin, avec un renseignement de patrouille (`intel` ≥ 3) postérieur à l'installation | Toujours pour les chefs ; 7 chances sur 10 pour les autres gardes | Jour du dernier rapport | 1,5 km | 0,5 |
| Rapport | Bourgmestre, bailli, seigneur, intendant, noble | Le secteur du camp est le sien, et la garnison a réellement donné l'alerte (`alerte_imperiale`) contre cette faction depuis l'installation | Toujours : le rapport est reçu | Jour du rapport | 1,5 km | 0,8 |
| Emplacement | Contrebandier | Il vit à 6 km au plus, et le camp est installé depuis au moins 7 jours | C'est une condition d'éligibilité. Le tirage donne 0,55 pour des brigands (raison : le commerce) et 0,3 pour les autres (raison : les sentiers) | Renouvelée chaque semaine | exact | 0,85 |

- Aucune condition de rang n'est ajoutée : l'Étiquette et les actes existants jouent.
- Un contrebandier n'est jamais désigné par « Qui d'autre pourrait savoir ? ».

## Règles validées et leur mise en œuvre

1. **Aucun savoir sans raison réelle et vérifiable.** Chaque niveau a sa condition dans la simulation et sa raison
   (`ref.raison`). Le tirage est déterministe : même PNJ, même camp, même emplacement, même résultat.
2. **Une compétence révèle ce qui est caché, jamais ce qui est inconnu.** `revelerFait` ne rend qu'un fait présent et non
   clos dans la mémoire du PNJ. Sur un ignorant, même une réussite exceptionnelle ne rend rien. Les chances ne changent pas.
3. **Ni la répétition ni l'insistance n'ajoutent rien.**
   - La certitude suit la meilleure source d'origine.
   - Une même nouvelle reçue de dix voisins ne donne qu'un savoir, toujours une rumeur.
   - Une question répétée le même jour donne la même réponse.
   - « Où exactement ? » rend au mieux la zone connue, avec au moins 1,5 km, et refuse un secret devant un inconnu.
4. **Seule la rumeur circule.** Les faits d'enquête ne sont jamais des nouvelles : ils ne vont ni au réseau, ni au
   bouche-à-oreille, ni au journal des nouvelles. Redite par la compagnie, une confidence reste un ouï-dire de seconde
   main, qui ne court pas le pays.
5. **Le savoir suit le camp réel, avec sa date.**
   - L'identifiant du fait contient l'emplacement. Un camp déplacé laisse donc l'ancien savoir à l'ancienne position,
     jamais corrigé. La certitude devient « périmé » avec l'âge.
   - Un camp détruit ou évacué ne produit plus rien. Ce qu'un PNJ en savait n'est clos que lorsqu'il a reçu la nouvelle
     de la fin (B05).

Confidentialité : le secret protège le réseau public. Il n'empêche pas une confidence autorisée d'être notée :
- une réponse franche, prudente ou de seconde main, ou un acte social réussi, se note au journal de la compagnie et sur
  sa carte (`decouvertes.js`, type « piste ») ;
- la note garde la position et la précision que le PNJ connaît : franc, son rayon (150 m au moins) ; prudent, au moins le
  double et au moins 1,5 km ;
- une version déformée ne donne rien ;
- une piste n'est jamais tenue pour exacte, et ne lève aucune mission.

## Autres points

- Orientation de l'enquête : « Qui d'autre pourrait savoir ? » propose d'abord un proche dont le métier donnerait un niveau
  plus précis. C'est une supposition, jamais une garantie.
- L'Intuition fonctionne comme avant, sur un refus ou une réponse prudente.
- Priorité : sur « Sécurité », un PNJ parle d'abord de ce qu'il sait d'un camp, avant les nouvelles générales.
- Mémoire : un savoir d'enquête ne cède pas sa place à une nouvelle de passage (limite de 12 faits).
- Sauvegarde : `depuis`, le jour d'installation, est noté quand un camp reçoit son emplacement. Un camp d'une ancienne
  sauvegarde n'en a pas : il est tenu pour installé de longue date.

## Limites

- Le savoir est évalué quand on parle au PNJ. Ses déplacements ne sont pas simulés un par un. Sa date est celle de
  l'observation ou du rapport, ou, pour les traces et l'emplacement, celle de sa dernière observation connue.
- Le renseignement de patrouille est tenu par secteur et par faction, pas par camp. Le garde connaît le secteur de
  recherche de chaque camp de cette faction dans ce secteur.
- Il n'y a pas de missions secrètes de nobles dans la simulation : le rapport ne couvre que la garnison (dépendance
  notée dès B05).
- Tous les bourgs n'ont pas de contrebandier : ils sont dans les lieux de 1 000 habitants ou plus.
- Une piste confiée à la compagnie et redite à la garde ne lui donne pas la position exacte pour une traque : c'est un
  ouï-dire, jamais tenu pour exact.
- Les chances de découverte (0,55, 0,4, 0,7, 0,55 et 0,3) sont des paramètres de contenu nouveaux, à revoir au besoin.
  Elles ne touchent pas l'équilibrage des compétences.

## Essai en jeu (Stirland, 9e jour)

- Le monde compte 48 camps. Les patrouilles en ont signalé 2, dans 15 secteurs renseignés.
- Aucune localité de 1 000 habitants ou plus n'est à moins de 13 km d'un camp. Seules 3 localités sur 396 sont à moins de
  6 km d'un camp.
- À Krähwinkel et Holzenberg, deux hameaux du secteur d'un camp de brigands signalé, trois bergers ont trouvé des traces,
  et chacun des deux bergers de Krähwinkel un indice différent :
  - un berger le dit prudemment, puis franchement après une réussite nette en Charme (« au nord-ouest, à 6 km d'ici
    environ ») ;
  - la piste est notée au journal et sur la carte avec un rayon de 3 km, à 370 m et 595 m du camp réel ;
  - un fermier ignorant ne révèle rien, même sur une réussite nette ;
  - après une sauvegarde relue, les savoirs, les actions et les phrases sont identiques.
- Ni le monde (camps, emplacements, renseignement, alertes) ni les nouvelles ne sont modifiés.
- Aucune erreur de page.
- Garde, notable et contrebandier ne sont vérifiés que par les tests : dans cette partie, aucun bourg qui en a n'est assez
  près d'un camp signalé. Avec les conditions validées (secteur ou voisin, propre secteur, 6 km), ces niveaux seront rares
  en jeu. Piste possible, à valider : le garde d'une localité dont une patrouille a réellement traversé le secteur du
  camp.

## Tests

`npm run test:savoir-pnj` couvre :
- les six PNJ du cadrage ;
- l'éligibilité sans acquisition automatique ;
- deux contrebandiers et deux forestiers qui ne savent pas la même chose ;
- les sept dimensions et les coefficients de confidentialité ;
- le refus du secret, puis sa révélation selon l'issue ;
- une réussite exceptionnelle face à un ignorant ;
- la répétition et l'insistance ;
- l'absence de fuite vers les nouvelles ;
- le camp détruit et le PNJ qui n'a pas reçu la nouvelle ;
- le camp déplacé, les traces anciennes et le rapport dépassé ;
- la piste notée avec la seule précision connue ;
- l'orientation de l'enquête ;
- la sauvegarde relue et l'ancienne sauvegarde.

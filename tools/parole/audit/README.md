# Laboratoire de la parole

Mesures de référence de la V1, à rejouer pour chaque modèle candidat.

```sh
node tools/parole/audit/comprendre.mjs [--modele assets/ia/comprendre.bin] [--detail]   # questions reformulées : mots-clés 51/142, avec le réseau 102/142
node tools/parole/entrees.mjs 60 /tmp/val.json 101        # situations nouvelles (graine jamais utilisée à l'entraînement)
node tools/parole/audit/evaluer.mjs assets/ia/parole.bin /tmp/val.json 150 /tmp/eval.json
```

V1 (9,5 M), 150 situations : 99 répliques acceptées (22 recopies, 48 reformulations correctes, 29 fautives
après relecture), 51 replis, latence médiane 1,3 s et p90 2,7 s sur un Xeon 2,1 GHz, chargement 0,55 s.

## Banc V2 (parole V2 : fidélité au moteur)

267 situations tirées des lieux réservés (`../reserve.mjs`) avec les questions de l'audit, jamais vues par les modèles
V2 (la V1 a été entraînée avant la réserve et a pu voir ces lieux, ce qui la favorise). Chaque version est mesurée avec
son propre contrôle. Les répliques reformulées de toutes les versions ont été relues ensemble, à l'aveugle (`juger.mjs`,
notes dans `banc-v2/`) : fautive si le sens change, si un fait, un nom, un métier ou la certitude se perd ou s'ajoute, ou
si la phrase est incompréhensible. Une recopie exacte compte fidèle.

| Version | Acceptées | dont recopies | Fautives | Fautives / acceptées | Répliques fausses affichées (sur 267) |
| --- | --- | --- | --- | --- | --- |
| V1, contrôle V1 (départ) | 102 | 8 | 52 | 51 % | 19,5 % |
| V1, premier contrôle V2 | 61 | 8 | 15 | 25 % | 5,6 % |
| V2 entraînée de zéro, premier contrôle V2 | 124 | 34 | 51 | 41 % | 19,1 % |
| V2 affinée depuis la V1, contrôle final | 88 | 19 | 28 | 32 % | 10,5 % |
| **V1, contrôle final (livrée)** | **50** | **8** | **3** | **6 %** | **1,1 %** |

Ailleurs, c'est la phrase du moteur qui s'affiche. La relecture de la V1 est plus sévère ici que celle de la première
mesure (29 fautives sur 99) : un nom propre perdu ou un « il faut » devenu « je dois » comptent désormais comme fautes.
Le modèle V2 affiné (actes sociaux et degrés appris) n'est pas livré : il reformule plus, mais une réplique sur trois
reste fautive. Priorité à la fidélité. Reproduire : voir `../README.md` (banc d'essai) et
`INIT=<modele-v1.pt> LR=3e-4 python tools/parole/entrainer.py …` après `preparer.mjs … <jetons.json de la V1>`.

Compréhension (réseau livré, `comprendre.bin` V2) : sujets 103/142 (V1 : 102/142) ; intentions du jeu 12/13 (V1 : 10/13) ;
intentions sociales sur un jeu écrit à part (`intentions-sociales-2.json`) : 20/35 reconnues par le réseau, dont 14/35
assez nettes pour jouer un acte avec la règle du jeu (réseau sûr à 75 %, ou réseau et indice d'accord ; V1 : 0/35, les
classes n'existaient pas) ; aucune question ordinaire prise pour un acte social (0/148). Le reste suit le dialogue
classique, sans jet : c'est voulu.

Après réunion avec la base (sujets ajoutés sans entraînement : montures, signalements) : leurs prototypes, tirés de
l'intitulé et des mots, attiraient des questions sans rapport (« du travail pour nous ? » lue comme montures), et le
jeu de sujets tombait à 92/139. Un prototype ajouté ne décide plus seul : il passe par les mots-clés, et le réseau est
relu parmi les classes apprises. Sujets 100/139 (V1 : 98/139, même règle). Intentions sociales nettes : 12/35, toujours
0 faux positif sur 148. La baisse de 14 à 12 vient de la masse prise par les nouveaux prototypes ; elle va dans le
sens de la prudence.

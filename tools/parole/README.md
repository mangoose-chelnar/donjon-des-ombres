# Modèle de parole

Un petit transformeur, entraîné pour ce jeu seulement, qui fait parler les habitants avec leurs mots quand on leur
tape une question (« Parler librement… »). Poids : `assets/ia/parole.bin`. Code du réseau : `src/parole-modele.js`,
exécuté dans un worker (`src/parole-worker.js`) et appelé par `src/dialogue-ia.js`.

## Ce qu'il fait, et ce qu'il ne fait pas

Le moteur de dialogue choisit toujours la réponse : ce que l'habitant sait, ce qu'il tait, s'il est franc ou s'il
répète une rumeur. Le modèle reçoit cette réponse, le profil visible du personnage (métier, peuple, âge, lien avec la
compagnie, titre) et la question, puis la redit. Les noms propres et les nombres lui sont masqués (`@1`, `#1`…) et
remis ensuite : il ne peut ni les écorcher ni en inventer. Sa réplique passe un contrôle (`validerReplique`) ; refusée
trois fois, ou trop lente, c'est la réponse du moteur qui s'affiche. Depuis la V2, le contrôle vérifie aussi le sens
(`sensGarde`) : chaque nom et chaque nombre du moteur est redit, les négations, le ouï-dire et les repères de lieu et de
temps sont gardés, et la réplique n'ajoute presque rien ; au moindre doute, la phrase du moteur reste. Le contrôle écarte aussi les répliques où le
modèle hésite (log-probabilité moyenne par jeton sous `SEUIL`), les mots absents de son vocabulaire, les métiers,
nombres et créatures que le moteur n'a pas dits, et les répétitions. Il ne converse pas sur n'importe quel sujet :
hors sujet, c'est presque toujours la réponse du moteur qui s'affiche.

| Réglage | Valeur |
| --- | --- |
| Architecture | décodeur, 7 couches, largeur 320, 5 têtes, contexte 224 jetons |
| Paramètres | 9,5 millions (38 Mo en mémoire, 19 Mo sur disque en float16) |
| Vocabulaire | environ 2 600 jetons BPE appris sur le corpus du jeu |
| Données (version actuelle) | 10 900 exemples, dont 1 700 reformulés par le professeur ; meilleure validation à la 5e époque |
| Version livrée | V1 : le modèle V2 (réentraîné, puis affiné sur les actes sociaux et leurs degrés) n'a pas battu la V1 en fidélité sur le banc indépendant (`audit/README.md`) |

## Refaire le modèle (V2)

Il faut Node et Python avec PyTorch (`pip install torch numpy`). Tout se fait sur la machine, sans service extérieur.
Environ un lieu sur cinq est réservé au banc d'essai (`reserve.mjs`) : les générateurs le sautent.

```sh
D=/tmp/parole; mkdir -p $D
for g in 7 11 23 37; do node tools/parole/entrees.mjs 300 $D/entrees-$g.json $g; done             # vraies réponses du moteur
for g in 7 11 23 37; do node tools/parole/entrees-actes.mjs 70 $D/entrees-actes-v2-$g.json $g; done  # actes V2, degrés compris
node tools/parole/choisir.mjs $D                                                                   # tous.json
cp tools/parole/corpus-v2/maitre-v1.jsonl $D/maitre.jsonl                                          # reformulations du professeur (V1)
cp tools/parole/questions.json $D/ && node tools/parole/preparer.mjs $D 3000                      # jetons ; le contrôle complet trie le professeur
python tools/parole/entrainer.py $D/jetons.json $D/modele.pt 60                                  # une heure sur 4 cœurs
python tools/parole/exporter.py $D/modele.pt $D/jetons.json assets/ia/parole.bin
npm run test:parole && npm run test:parole-fidelite
```

`entrees.mjs` injecte de vrais types d'événements (raids, pénuries, dégâts) dans une simulation isolée, comme
`test-dialogues-province`, pour que les réponses couvrent tous les cas. Les exemples « copie » apprennent au modèle à
redire fidèlement ; les exemples « libre » à reformuler. `maitre-v1.jsonl` garde les reformulations que Gemma 4 E2B
(Apache 2.0, par Ollama) a produites pour la V1, sans les lieux réservés ; `preparer.mjs` ne garde que celles qui
passent le contrôle du sens. `professeur.mjs` et `professeur-lancer.mjs` permettent d'en produire d'autres si un
Ollama local est disponible ; ni le jeu ni le réentraînement ne l'exigent.

La validation de l'entraînement tient à part des groupes entiers (même réponse du moteur, noms et nombres effacés) :
aucune quasi-copie d'un exemple appris n'y figure.

## Actes de dialogue (corpus V2)

`node tools/parole/entrees-actes.mjs <lieux> <sortie.json> <graine>` produit de vraies réponses du moteur pour les
actes ajoutés en V2 : relances, offres et négociations de missions, initiative des PNJ, sujet « politique », actes
sociaux (persuader, marchander, intimider, mentir, corrompre, rassurer, s'engager…) avec leur compétence et leur degré,
et intentions tapées sans enjeu. Le modèle V2 lit l'acte et le degré dans son étiquette (`etiquette`) ; il les exprime,
il ne les choisit pas.

## Banc d'essai indépendant

```sh
node tools/parole/entrees.mjs 80 /tmp/banc/entrees-banc.json 101 banc       # lieux réservés, questions de l'audit
node tools/parole/entrees-actes.mjs 80 /tmp/banc/actes-banc.json 101 banc
node tools/parole/audit/banc.mjs preparer /tmp/banc/entrees-banc.json /tmp/banc/actes-banc.json /tmp/banc/banc.json
node tools/parole/audit/banc.mjs mesurer /tmp/banc/banc.json assets/ia/parole.bin src/parole-modele.js /tmp/banc/v2.json
```

« mesurer » charge le module de parole donné, contrôle compris : une version précédente se mesure avec son propre code
(`git show <commit>:src/parole-modele.js`). Résultats et relecture à l'aveugle : `audit/README.md`.

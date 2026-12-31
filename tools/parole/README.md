# Modèle de parole

Un petit transformeur, entraîné pour ce jeu seulement, qui fait parler les habitants avec leurs mots quand on leur
tape une question (« Parler librement… »). Poids : `assets/ia/parole.bin`. Code du réseau : `src/parole-modele.js`,
exécuté dans un worker (`src/parole-worker.js`) et appelé par `src/dialogue-ia.js`.

## Ce qu'il fait, et ce qu'il ne fait pas

Le moteur de dialogue choisit toujours la réponse : ce que l'habitant sait, ce qu'il tait, s'il est franc ou s'il
répète une rumeur. Le modèle reçoit cette réponse, le profil visible du personnage (métier, peuple, âge, lien avec la
compagnie, titre) et la question, puis la redit. Les noms propres et les nombres lui sont masqués (`@1`, `#1`…) et
remis ensuite : il ne peut ni les écorcher ni en inventer. Sa réplique passe un contrôle (`validerReplique`) ; refusée
trois fois, ou trop lente, c'est la réponse du moteur qui s'affiche. Le contrôle écarte aussi les répliques où le
modèle hésite (log-probabilité moyenne par jeton sous `SEUIL`), les mots absents de son vocabulaire, les métiers,
nombres et créatures que le moteur n'a pas dits, et les répétitions. Il ne converse pas sur n'importe quel sujet :
hors sujet, c'est presque toujours la réponse du moteur qui s'affiche.

| Réglage | Valeur |
| --- | --- |
| Architecture | décodeur, 7 couches, largeur 320, 5 têtes, contexte 224 jetons |
| Paramètres | 9,5 millions (38 Mo en mémoire, 19 Mo sur disque en float16) |
| Vocabulaire | environ 2 600 jetons BPE appris sur le corpus du jeu |
| Données (version actuelle) | 10 900 exemples, dont 1 700 reformulés par le professeur ; meilleure validation à la 5e époque |

## Refaire le modèle

Il faut Node, Python avec PyTorch (`pip install torch numpy`) et, pour le professeur, [Ollama](https://ollama.com)
avec Gemma 4 E2B (licence Apache 2.0) enregistré sous le nom `gemma4e2b`. Le professeur ne sert qu'à fabriquer les
exemples : le jeu ne l'embarque pas.

```sh
D=/tmp/parole; mkdir -p $D
for g in 7 11 23 37; do node tools/parole/entrees.mjs 300 $D/entrees-$g.json $g; done   # vraies réponses du moteur
cp tools/parole/corpus-v2/*.json $D/                                                  # actes V2 (relances, missions, initiative, politique)
node tools/parole/choisir.mjs $D                                                       # tous.json et un choix varié (choix.json)
node tools/parole/professeur-lancer.mjs $D/choix.json $D/maitre.jsonl 4               # reformulations validées
cp tools/parole/questions.json $D/ && node tools/parole/preparer.mjs $D 3000          # jetons
python tools/parole/entrainer.py $D/jetons.json $D/modele.pt 50                      # minutes d'entraînement
python tools/parole/exporter.py $D/modele.pt $D/jetons.json assets/ia/parole.bin
npm run test:parole
```

`entrees.mjs` injecte de vrais types d'événements (raids, pénuries, dégâts) dans une simulation isolée, comme
`test-dialogues-province`, pour que les réponses couvrent tous les cas. Les exemples « copie » apprennent au modèle à
redire fidèlement ; les exemples « libre », issus du professeur, à reformuler.

## Corpus V2 (actes de dialogue)

`node tools/parole/entrees-actes.mjs <lieux> <sortie.json> <graine>` produit de vraies réponses du moteur pour les
actes ajoutés en V2 : relances, offres et négociations de missions, initiative des PNJ, sujet « politique », et (lot 4) actes sociaux joués par la compagnie du jeu (persuader, marchander, intimider, mentir, corrompre, rassurer, s’engager), avec leurs réussites, demi-succès et refus.
Les fichiers sont gardés dans `corpus-v2/` et s'ajoutent au corpus à la prochaine version du modèle, sans changer
sa taille. Le modèle livré n'est pas réentraîné à chaque lot.

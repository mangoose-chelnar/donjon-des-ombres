# Réseau de compréhension

Reconnaît le sujet ou l'intention d'une question tapée (« C'est quoi votre gagne-pain ? » → `metier`), même sans les
mots-clés du jeu. Code : `src/comprendre.js` ; poids : `assets/ia/comprendre.bin` (4,3 Mo, float16). Appelé par
`sujetDeQuestion` (`src/dialogue-ia.js`) quand le joueur tape une question ; s'il hésite, `topicOf` (mots-clés) décide.

| Réglage | Valeur |
| --- | --- |
| Entrée | n-grammes de caractères (3 à 5), mots et paires de mots, hachés sur 32 768 cases (`traits.py` = `traits()`) |
| Réseau | sac de traits (64), couche cachée 192 (tanh), plongement normé 128, cosinus contre un prototype par classe |
| Paramètres | 2,1 millions ; 0,13 ms par question dans Node |
| Classes | les sujets du moteur de dialogue, plus mission, négociation, salutation, adieu, remerciement, menace, hors sujet |

Un sujet ajouté par un pack après l'entraînement reçoit un prototype tiré de son intitulé, de ses alias et de ses mots
(`completerSujets`) ; il ne l'emporte jamais sur les mots-clés. Pour qu'il profite pleinement du réseau, ajoutez une
dizaine de questions d'exemple et relancez l'entraînement : 30 secondes, pas de réentraînement du modèle de parole.

## Refaire le réseau

```sh
node tools/parole/comprendre/paraphraser.mjs tools/parole/comprendre/paraphrases.jsonl 8 4   # professeur (Ollama, gemma4e2b)
node tools/parole/comprendre/corpus.mjs tools/parole/comprendre/paraphrases.jsonl /tmp/corpus.json
python tools/parole/comprendre/entrainer.py /tmp/corpus.json /tmp/comprendre.pt 30
python tools/parole/comprendre/exporter.py /tmp/comprendre.pt assets/ia/comprendre.bin
node tools/parole/audit/comprendre.mjs --modele assets/ia/comprendre.bin && npm run test:comprendre
```

`paraphrases.jsonl` garde les 4 360 phrases produites par Gemma 4 E2B (Apache 2.0) ; les jeux de test de
`tools/parole/audit/` en sont exclus. Le quatrième argument d'`entrainer.py` tient des classes hors entraînement, pour
mesurer ce que vaut un sujet nouveau.

## Mesures (jeux de test écrits à la main, 142 questions sur les sujets, 13 intentions)

| Méthode | Sujets reconnus | Intentions |
| --- | --- | --- |
| Mots-clés seuls (`topicOf`) | 51/142 (36 %) | aucune |
| Règle du jeu : réseau, puis mots-clés | 102/142 (72 %) ; 66 à 72 % selon la graine | 10/13 |
| Sujets jamais vus à l'entraînement (4 tenus à part, 16 questions) | 11/16, contre 9/16 aux mots-clés | |

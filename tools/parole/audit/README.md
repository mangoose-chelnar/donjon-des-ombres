# Laboratoire de la parole

Mesures de référence de la V1, à rejouer pour chaque modèle candidat.

```sh
node tools/parole/audit/comprendre.mjs [--modele assets/ia/comprendre.bin] [--detail]   # questions reformulées : mots-clés 51/142, avec le réseau 102/142
node tools/parole/entrees.mjs 60 /tmp/val.json 101        # situations nouvelles (graine jamais utilisée à l'entraînement)
node tools/parole/audit/evaluer.mjs assets/ia/parole.bin /tmp/val.json 150 /tmp/eval.json
```

V1 (9,5 M), 150 situations : 99 répliques acceptées (22 recopies, 48 reformulations correctes, 29 fautives
après relecture), 51 replis, latence médiane 1,3 s et p90 2,7 s sur un Xeon 2,1 GHz, chargement 0,55 s.

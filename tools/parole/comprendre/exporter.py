# Exporte le réseau de compréhension pour le navigateur : en-tête JSON puis poids en float16.
# Usage : python exporter.py modele.pt sortie.bin
import json, struct, sys, os
import torch
sys.path.insert(0, os.path.dirname(__file__))
from traits import SEAUX

pt, dst = sys.argv[1:3]
M = torch.load(pt, map_location='cpu'); E = M['etat']
# Les classes tenues hors entraînement ne sont pas exportées : le jeu leur calcule un prototype (completerSujets)
garde = [i for i, c in enumerate(M['classes']) if c not in set(M.get('hors', []))]
noms = {'sac': 'sac.weight', 'c1.w': 'c1.weight', 'c1.b': 'c1.bias', 'c2.w': 'c2.weight', 'c2.b': 'c2.bias', 'proto': 'proto'}
tenseurs, blocs, debut = {}, [], 0
for court, long in noms.items():
    t = E[long].float()
    if court == 'proto': t = torch.nn.functional.normalize(t[garde], dim=-1)
    a = t.half().numpy().tobytes(); tenseurs[court] = [debut, list(t.shape)]; blocs.append(a); debut += len(a)
tete = json.dumps({'config': {'seaux': SEAUX, 'd': E['sac.weight'].shape[1], 'h': E['c1.weight'].shape[0], 'e': E['c2.weight'].shape[0], 'echelle': 20.0},
                   'classes': [M['classes'][i] for i in garde], 'hors': M.get('hors', []), 'tenseurs': tenseurs}, ensure_ascii=False).encode()
tete += b' ' * ((8 - (4 + len(tete)) % 8) % 8)
with open(dst, 'wb') as f:
    f.write(struct.pack('<I', len(tete))); f.write(tete)
    for a in blocs: f.write(a)
print(dst, round(os.path.getsize(dst) / 1e6, 1), 'Mo')

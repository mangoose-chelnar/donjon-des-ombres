# Écrit assets/ia/parole.bin : en-tête JSON (config, vocabulaire, fusions, mots communs, tenseurs) puis poids en float16.
#   python tools/parole/exporter.py /tmp/ia/modele.pt /tmp/ia/jetons.json assets/ia/parole.bin
import json, struct, sys
import numpy as np, torch
pt, jetons, dst = sys.argv[1:4]
E = torch.load(pt, map_location='cpu'); etat, cfg = E['etat'], E['config']; J = json.load(open(jetons))
noms = {'wte.weight': 'wte', 'wpe.weight': 'wpe', 'lnf.weight': 'lnf.g', 'lnf.bias': 'lnf.b'}
for k in etat:
    if k.startswith('h.'):
        _, l, part, kind = k.split('.')
        noms[k] = f'h{l}.' + {'ln1': 'ln1', 'ln2': 'ln2', 'qkv': 'qkv', 'proj': 'proj', 'fc': 'fc', 'fc2': 'fc2'}[part] + '.' + ({'weight': 'g', 'bias': 'b'} if part.startswith('ln') else {'weight': 'w', 'bias': 'b'})[kind]
tenseurs, morceaux, pos = {}, [], 0
for k, v in etat.items():
    a = v.float().numpy().astype(np.float16).ravel(); tenseurs[noms[k]] = [pos, list(v.shape)]; morceaux.append(a); pos += a.size
tete = json.dumps({'config': {**cfg, 'V': len(J['vocab']), 'etiquette': 2}, 'vocab': J['vocab'], 'fusions': J['fusions'], 'communs': J['communs'], 'metiers': J.get('metiers', []), 'tenseurs': tenseurs}, ensure_ascii=False).encode()
pad = (8 - (4 + len(tete)) % 8) % 8
with open(dst, 'wb') as f:
    f.write(struct.pack('<I', len(tete))); f.write(tete); f.write(b' ' * pad)
    for a in morceaux: f.write(a.tobytes())
print(dst, round((4 + len(tete) + pad + 2 * pos) / 1e6, 1), 'Mo,', pos, 'paramètres')

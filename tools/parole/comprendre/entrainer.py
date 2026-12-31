# Réseau de compréhension : sac de n-grammes de caractères et de mots (hachés), deux couches, plongement normé,
# comparé par cosinus à un prototype par classe. Un sujet nouveau peut recevoir un prototype calculé depuis
# quelques exemples, sans réentraîner (voir src/comprendre.js).
# Usage : python entrainer.py corpus.json modele.pt [époques=30] [classes tenues hors entraînement, séparées par des virgules]
import json, sys, random, math
import torch, torch.nn as nn, torch.nn.functional as F
sys.path.insert(0, __import__('os').path.dirname(__file__))
from traits import traits, SEAUX

class Encodeur(nn.Module):
    def __init__(s, n_classes, d=64, h=192, e=128):
        super().__init__()
        s.sac = nn.EmbeddingBag(SEAUX, d, mode='mean')
        s.c1 = nn.Linear(d, h); s.c2 = nn.Linear(h, e)
        s.proto = nn.Parameter(torch.randn(n_classes, e) * 0.1)
        s.echelle = 20.0
    def plonger(s, ids, offs):
        x = s.sac(ids, offs)
        return F.normalize(s.c2(torch.tanh(s.c1(x))), dim=-1)
    def forward(s, ids, offs):
        return s.echelle * s.plonger(ids, offs) @ F.normalize(s.proto, dim=-1).T

def lot(phrases):
    ids, offs = [], []
    for p in phrases:
        offs.append(len(ids)); ids.extend(traits(p))
    return torch.tensor(ids, dtype=torch.long), torch.tensor(offs, dtype=torch.long)

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    epoques = int(sys.argv[3]) if len(sys.argv) > 3 else 30
    hors = set(sys.argv[4].split(',')) if len(sys.argv) > 4 and sys.argv[4] else set()
    C = json.load(open(src)); classes = C['classes']
    ex = [(p, classes.index(c)) for p, c in C['exemples'] if c not in hors]
    graine = int(__import__('os').environ.get('GRAINE', 1)); random.seed(graine); torch.manual_seed(graine); random.shuffle(ex)
    nv = max(1, len(ex) // 10); val, tr = ex[:nv], ex[nv:]
    m = Encodeur(len(classes)); opt = torch.optim.AdamW(m.parameters(), lr=3e-3, weight_decay=1e-4)
    B = 64; meilleur = 0
    for ep in range(epoques):
        m.train(); random.shuffle(tr); perte = 0
        for i in range(0, len(tr), B):
            b = tr[i:i + B]
            # Bruit : on retire au hasard un mot sur six, pour ne pas dépendre d'un seul mot-clé
            ph = [' '.join(w for w in p.split() if random.random() > 1 / 6) or p for p, _ in b]
            ids, offs = lot(ph); y = torch.tensor([c for _, c in b])
            l = F.cross_entropy(m(ids, offs), y, label_smoothing=0.05)
            opt.zero_grad(); l.backward(); opt.step(); perte += l.item() * len(b)
        m.eval()
        with torch.no_grad():
            ids, offs = lot([p for p, _ in val]); acc = (m(ids, offs).argmax(-1) == torch.tensor([c for _, c in val])).float().mean().item()
        print(f'époque {ep + 1} perte {perte / len(tr):.3f} validation {acc:.3f}', flush=True)
        if acc >= meilleur:
            meilleur = acc; torch.save({'classes': classes, 'hors': sorted(hors), 'etat': m.state_dict()}, dst)
    print('meilleure validation', round(meilleur, 3))

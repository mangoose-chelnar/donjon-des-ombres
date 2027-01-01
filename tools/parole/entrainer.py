# Entraînement du modèle de parole (voir tools/parole/README.md). Demande PyTorch ; sur processeur, compter une heure.
#   python tools/parole/entrainer.py /tmp/ia/jetons.json /tmp/ia/modele.pt [minutes]
import json, math, random, sys, time
import torch, torch.nn as nn, torch.nn.functional as F

CONFIG = dict(d=320, L=7, H=5, ff=1280, ctx=224)

class Bloc(nn.Module):
    def __init__(s, d, H, ff, p):
        super().__init__(); s.H = H
        s.ln1, s.ln2 = nn.LayerNorm(d), nn.LayerNorm(d)
        s.qkv, s.proj = nn.Linear(d, 3 * d), nn.Linear(d, d)
        s.fc, s.fc2 = nn.Linear(d, ff), nn.Linear(ff, d)
        s.drop = nn.Dropout(p)
    def forward(s, x):
        B, T, d = x.shape
        q, k, v = s.qkv(s.ln1(x)).split(d, 2)
        f = lambda t: t.view(B, T, s.H, d // s.H).transpose(1, 2)
        a = F.scaled_dot_product_attention(f(q), f(k), f(v), is_causal=True, dropout_p=s.drop.p if s.training else 0)
        x = x + s.drop(s.proj(a.transpose(1, 2).reshape(B, T, d)))
        return x + s.drop(s.fc2(F.gelu(s.fc(s.ln2(x)), approximate='tanh')))

class Parole(nn.Module):
    def __init__(s, V, d, L, H, ff, ctx, p=0.1):
        super().__init__()
        s.wte, s.wpe = nn.Embedding(V, d), nn.Embedding(ctx, d)
        s.h = nn.ModuleList(Bloc(d, H, ff, p) for _ in range(L))
        s.lnf, s.drop = nn.LayerNorm(d), nn.Dropout(p)
        for m in s.modules():
            if isinstance(m, (nn.Linear, nn.Embedding)): nn.init.normal_(m.weight, 0, 0.02)
            if isinstance(m, nn.Linear): nn.init.zeros_(m.bias)
        for b in s.h: nn.init.normal_(b.proj.weight, 0, 0.02 / math.sqrt(2 * L)); nn.init.normal_(b.fc2.weight, 0, 0.02 / math.sqrt(2 * L))
    def forward(s, idx):
        x = s.drop(s.wte(idx) + s.wpe(torch.arange(idx.shape[1])))
        for b in s.h: x = b(x)
        return s.lnf(x) @ s.wte.weight.T

def lots(seqs, n_jetons, melange=True):
    ordre = sorted(range(len(seqs)), key=lambda i: len(seqs[i][0]) + len(seqs[i][1]) + random.random() * 6)
    groupes, g, lg = [], [], 0
    for i in ordre:
        l = len(seqs[i][0]) + len(seqs[i][1])
        if g and max(lg, l) * (len(g) + 1) > n_jetons: groupes.append(g); g, lg = [], 0
        g.append(i); lg = max(lg, l)
    if g: groupes.append(g)
    if melange: random.shuffle(groupes)
    for g in groupes:
        T = max(len(seqs[i][0]) + len(seqs[i][1]) for i in g)
        x = torch.zeros(len(g), T - 1, dtype=torch.long); y = torch.full((len(g), T - 1), -100, dtype=torch.long)
        for r, i in enumerate(g):
            s, t = seqs[i]; z = torch.tensor(s + t)
            x[r, :len(z) - 1] = z[:-1]; y[r, len(s) - 1:len(z) - 1] = z[len(s):]  # perte sur la réplique seulement
        yield x, y

def main():
    src, dst = sys.argv[1], sys.argv[2]; minutes = float(sys.argv[3]) if len(sys.argv) > 3 else 60
    random.seed(1); torch.manual_seed(1); torch.set_num_threads(int(sys.argv[4]) if len(sys.argv) > 4 else 4)
    D = json.load(open(src)); seqs = [(q['s'], q['t'], q['mode'], q.get('g', str(i))) for i, q in enumerate(D['seqs']) if len(q['s']) + len(q['t']) <= CONFIG['ctx']]
    # Validation par groupes entiers (même réponse du moteur, noms et nombres effacés) : pas de quasi-doublon des deux côtés
    groupes = sorted(set(g for *_, g in seqs)); random.shuffle(groupes); tenus = set(groupes[:max(1, len(groupes) // 25)])
    val = [(s, t) for s, t, m, g in seqs if g in tenus]; reste = [(s, t, m) for s, t, m, g in seqs if g not in tenus]
    train = [(s, t) for s, t, m in reste]
    # Les reformulations du professeur sont plus rares que les copies : elles comptent double
    train += [(s, t) for s, t, m in reste if m == 'libre']
    M = Parole(len(D['vocab']), **CONFIG)
    # Affinage : INIT=<modele.pt> reprend un modèle au même vocabulaire (preparer.mjs … <jetons.json du modèle>), LR plus bas
    import os
    if os.environ.get('INIT'): M.load_state_dict(torch.load(os.environ['INIT'], map_location='cpu')['etat'])
    LR = float(os.environ.get('LR', 1e-3)); print('paramètres', sum(p.numel() for p in M.parameters()), 'exemples', len(train), 'validation', len(val), flush=True)
    opt = torch.optim.AdamW(M.parameters(), lr=LR, betas=(0.9, 0.98), weight_decay=0.05)
    fin, t0, pas, meilleur = time.time() + minutes * 60, time.time(), 0, 9e9
    total = None
    def evaluer():
        M.eval(); n = l = 0
        with torch.no_grad():
            for x, y in lots(val, 4096, False): l += F.cross_entropy(M(x).flatten(0, 1), y.flatten(), ignore_index=-100, reduction='sum').item(); n += (y != -100).sum().item()
        M.train(); return l / n
    epoque = 0
    while time.time() < fin:
        epoque += 1
        for x, y in lots(train, 3072):
            avance = min(1, (time.time() - t0) / (minutes * 60))
            for g in opt.param_groups: g['lr'] = LR * min(1, (pas + 1) / 150) * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * avance)))
            loss = F.cross_entropy(M(x).flatten(0, 1), y.flatten(), ignore_index=-100)
            opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(M.parameters(), 1.0); opt.step(); pas += 1
            if pas % 50 == 0: print(f'pas {pas} époque {epoque} perte {loss.item():.3f} {time.time() - t0:.0f}s', flush=True)
            if time.time() > fin: break
        v = evaluer(); print(f'== époque {epoque} validation {v:.3f} ({math.exp(v):.2f})', flush=True)
        if v < meilleur: meilleur = v; torch.save({'config': CONFIG, 'etat': M.state_dict()}, dst)
    print('meilleure validation', meilleur)

if __name__ == '__main__': main()

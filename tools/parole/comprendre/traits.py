# Traits d'une phrase : n-grammes de caractères (3 à 5) des mots bordés d'espaces, mots et paires de mots,
# hachés FNV-1a sur SEAUX cases. Doit rester identique à traits() dans src/comprendre.js (vérifié par le test).
import re, unicodedata
SEAUX = 1 << 15

def normaliser(s):
    s = str(s).replace("'", ' ').replace('\u2019', ' ').replace('\u0153', 'oe').replace('\u0152', 'oe')
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()
    return ' '.join(re.findall(r'[a-z0-9]+', s))

def fnv(t):
    h = 2166136261
    for o in t.encode('utf-8'):
        h ^= o; h = (h * 16777619) & 0xffffffff
    return h % SEAUX

def traits(phrase):
    mots = normaliser(phrase).split()
    out = []
    for w in mots:
        out.append(fnv('m:' + w))
        b = ' ' + w + ' '
        for n in (3, 4, 5):
            for i in range(len(b) - n + 1):
                out.append(fnv('c:' + b[i:i + n]))
    for a, b in zip(mots, mots[1:]):
        out.append(fnv('b:' + a + ' ' + b))
    return out or [0]

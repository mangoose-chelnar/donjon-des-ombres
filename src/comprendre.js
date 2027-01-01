// Compréhension des questions tapées : un petit réseau figé (assets/ia/comprendre.bin) qui reconnaît le sujet ou
// l'intention d'une phrase, même formulée sans les mots-clés du jeu. Module pur : pas de DOM, pas de réseau.
// Les traits doivent rester identiques à tools/parole/comprendre/traits.py.
export const SEAUX = 1 << 15;

export function normaliser(s) {
  return String(s ?? '').replace(/['’]/g, ' ').replace(/[œŒ]/g, 'oe').normalize('NFD').replace(/[^\x00-\x7f]/g, '').toLowerCase().match(/[a-z0-9]+/g)?.join(' ') ?? '';
}
const encodeur = new TextEncoder();
function fnv(t) { let h = 2166136261; for (const o of encodeur.encode(t)) { h ^= o; h = Math.imul(h, 16777619) >>> 0; } return h % SEAUX; }
export function traits(phrase) {
  const mots = normaliser(phrase).split(' ').filter(Boolean), out = [];
  for (const w of mots) { out.push(fnv('m:' + w)); const b = ' ' + w + ' '; for (const n of [3, 4, 5]) for (let i = 0; i + n <= b.length; i++) out.push(fnv('c:' + b.slice(i, i + n))); }
  for (let i = 0; i + 1 < mots.length; i++) out.push(fnv('b:' + mots[i] + ' ' + mots[i + 1]));
  return out.length ? out : [0];
}

const F16 = (() => { const t = new Float32Array(65536); for (let h = 0; h < 65536; h++) { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; t[h] = e === 0 ? s * f * 2 ** -24 : e === 31 ? (f ? NaN : s * Infinity) : s * (1 + f / 1024) * 2 ** (e - 15); } return t; })();

export class Comprehension {
  constructor(tete, T) {
    this.c = tete.config; this.T = T; this.classes = [...tete.classes];
    this.ajoutees = new Set(); const { e } = this.c; this.protos = this.classes.map((_, k) => T.proto.subarray(k * e, (k + 1) * e));
  }
  plonger(phrase) {
    const { d, h, e } = this.c, T = this.T, ids = traits(phrase), x = new Float32Array(d), y = new Float32Array(h), z = new Float32Array(e);
    for (const i of ids) for (let j = 0; j < d; j++) x[j] += T.sac[i * d + j];
    for (let j = 0; j < d; j++) x[j] /= ids.length;
    for (let i = 0; i < h; i++) { let s = T['c1.b'][i]; for (let j = 0; j < d; j++) s += T['c1.w'][i * d + j] * x[j]; y[i] = Math.tanh(s); }
    let n = 0; for (let i = 0; i < e; i++) { let s = T['c2.b'][i]; for (let j = 0; j < h; j++) s += T['c2.w'][i * h + j] * y[j]; z[i] = s; n += s * s; }
    n = Math.sqrt(n) || 1; for (let i = 0; i < e; i++) z[i] /= n; return z;
  }
  // Rend les classes triées, avec leur probabilité
  classer(phrase) {
    const z = this.plonger(phrase), k = this.c.echelle, sc = this.protos.map((p) => { let s = 0; for (let i = 0; i < z.length; i++) s += p[i] * z[i]; return k * s; });
    const m = Math.max(...sc), w = sc.map((s) => Math.exp(s - m)), Z = w.reduce((a, b) => a + b, 0);
    return this.classes.map((classe, i) => ({ classe, p: w[i] / Z })).sort((a, b) => b.p - a.p);
  }
  // Sujet nouveau (pack de dialogue, province) : prototype tiré de quelques questions d'exemple, sans réentraîner
  ajouterClasse(id, exemples) {
    const e = this.c.e, p = new Float32Array(e); for (const q of exemples) { const z = this.plonger(q); for (let i = 0; i < e; i++) p[i] += z[i]; }
    let n = 0; for (let i = 0; i < e; i++) n += p[i] * p[i]; n = Math.sqrt(n) || 1; for (let i = 0; i < e; i++) p[i] /= n;
    const k = this.classes.indexOf(id); if (k >= 0) this.protos[k] = p; else { this.classes.push(id); this.protos.push(p); }
    this.ajoutees.add(id);
  }
}

// Sujets connus du moteur mais absents de l'entraînement (pack ajouté depuis) : prototype tiré de l'intitulé, des alias et des mots
export function completerSujets(modele, topics) {
  for (const [id, t] of Object.entries(topics)) if (!modele.classes.includes(id)) modele.ajouterClasse(id, [t.label, ...(t.aliases || []), t.words].filter(Boolean));
  return modele;
}

export function lireComprehension(buffer) {
  const v = new DataView(buffer), n = v.getUint32(0, true), tete = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), base = 4 + n, T = {};
  for (const [nom, [debut, forme]] of Object.entries(tete.tenseurs)) { const k = forme.reduce((a, b) => a * b, 1), src = new Uint16Array(buffer.slice(base + debut, base + debut + 2 * k)), out = new Float32Array(k); for (let i = 0; i < k; i++) out[i] = F16[src[i]]; T[nom] = out; }
  return new Comprehension(tete, T);
}

// Ce que le jeu fait de la classe reconnue : un sujet du moteur de dialogue, ou null (on garde la recherche par mots-clés)
export const VERS_SUJET = { salutation: 'quotidien', mission: 'aide' };
export const SEUIL_SUJET = 0.45;
// motscles : le sujet trouvé par topicOf. Un sujet ajouté sans entraînement (prototype tiré de son intitulé) reste
// moins sûr que les mots-clés : il ne l'emporte jamais sur eux, et les mots-clés qui le désignent passent en premier.
export function sujetCompris(modele, question, sujets, motscles = null) {
  if (motscles && modele.ajoutees.has(motscles)) return motscles;
  // Un prototype ajouté ne décide jamais seul : on écarte ces classes et l'on relit les classes apprises entre elles
  const L = modele.classer(question), apprises = L.filter((x) => !modele.ajoutees.has(x.classe)), Z = apprises.reduce((t, x) => t + x.p, 0) || 1, a = apprises[0] && { ...apprises[0], p: apprises[0].p / Z };
  if (!a || a.p < SEUIL_SUJET) return null;
  const s = VERS_SUJET[a.classe] ?? a.classe; return sujets.has(s) ? s : null;
}

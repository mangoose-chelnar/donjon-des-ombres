// Modèle de parole du Donjon des Ombres : un petit transformeur (environ 9 millions de paramètres), entraîné pour ce jeu
// seulement (tools/parole/). Il ne fait qu'une chose : redire avec la voix d'un habitant ce que le moteur de dialogue a
// décidé de dire. Noms propres et nombres lui sont masqués (@1, #1…) et remis ensuite : il ne peut ni les écorcher ni en
// inventer. Aucun accès au jeu ici : ce module sert au navigateur (dans un worker), à la préparation et aux tests.

export const BALISES = ['<pad>', '<inc>', '<p>', '<t>', '<m>', '<s>', '<q>', '<r>', '<f>'];
export const FENTES = ['@N', '@L', '@1', '@2', '@3', '@4', '@5', '@6', '#1', '#2', '#3', '#4'];
export const LIMITES = { question: 120, reponse: 420, jetons: 64, contexte: 224 };
// Noms que tout habitant de l'Empire peut prononcer sans que le moteur les ait fournis
export const NOMS_COMMUNS = new Set('sigmar ulric morr taal rhya shallya verena ranald manann myrmidia empire stirland vieux monde reikland sylvanie comte électeur dieu dieux dame messire monsieur madame seigneur'.split(' '));

const ATOMES = new RegExp('(' + [...BALISES, ...FENTES].map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')');
const MOTS = / ?[\p{L}\p{M}]+|\d| ?[^\s\p{L}\p{M}\d]/gu;
const bas = (s) => s.toLocaleLowerCase('fr');
export const sansGuillemets = (s) => String(s ?? '').replace(/^\s*[«"“]\s*/, '').replace(/\s*[»"”]\s*$/, '').trim();

// --------------------------------------------------------------------------- Jetons (BPE)
export class Jetons {
  constructor({ vocab, fusions }) {
    this.vocab = vocab; this.id = new Map(vocab.map((t, i) => [t, i])); this.rang = new Map(fusions.map((f, i) => [f, i])); this.cache = new Map();
  }
  mot(m) { // un mot, espace de tête notée ▁, découpé par les fusions apprises
    let c = this.cache.get(m); if (c) return c;
    let p = [...m.replace(/^ /, '▁')];
    for (;;) { let best = -1, r = Infinity; for (let i = 0; i < p.length - 1; i++) { const k = this.rang.get(p[i] + ' ' + p[i + 1]); if (k !== undefined && k < r) { r = k; best = i; } } if (best < 0) break; p.splice(best, 2, p[best] + p[best + 1]); }
    c = p.map((t) => this.id.get(t) ?? 1); if (this.cache.size < 20000) this.cache.set(m, c); return c;
  }
  encode(texte) { const out = []; for (const morceau of String(texte).split(ATOMES)) { if (!morceau) continue; if (BALISES.includes(morceau) || FENTES.includes(morceau)) { out.push(this.id.get(morceau)); continue; } for (const m of morceau.match(MOTS) || []) out.push(...this.mot(m)); } return out; }
  // Les fentes sont codées sans leur espace de tête : on la remet, sauf après une apostrophe ou une parenthèse
  decode(ids) { return ids.map((i) => this.vocab[i] ?? '').join('').replace(/▁/g, ' ').replace(/(?<=[^\s'’(«-])(?=@[NL1-6]|#[1-4])/gu, ' '); }
}

// --------------------------------------------------------------------------- Masquage des noms et des nombres
// communs : mots que la langue écrit sans majuscule (un mot capitalisé qui n'y est pas est un nom propre)
export function masquer({ npc = {}, ctx = {}, question = '', reponse = {} }, communs) {
  const carte = new Map(), inverse = new Map(); let a = 0, n = 0;
  const poser = (fente, valeur) => { if (!inverse.has(valeur)) { inverse.set(valeur, fente); carte.set(fente, valeur); } return inverse.get(valeur); };
  const remplacer = (texte) => {
    let t = ' ' + texte + ' ';
    const echap = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (npc.name) { t = t.replace(new RegExp('(?<![\\p{L}])' + echap(npc.name) + '(?![\\p{L}])', 'gu'), () => poser('@N', npc.name)); for (const part of String(npc.name).split(/\s+/).slice(0, 1)) if (String(npc.name).includes(' ') && part.length >= 3 && /^\p{Lu}/u.test(part) && !communs.has(bas(part))) t = t.replace(new RegExp('(?<![\\p{L}@])' + echap(part) + '(?![\\p{L}])', 'gu'), () => poser('@N', npc.name)); }
    if (ctx.placeName) t = t.replace(new RegExp('(?<![\\p{L}])' + echap(ctx.placeName) + '(?![\\p{L}])', 'gu'), () => poser('@L', ctx.placeName));
    t = t.replace(/\d+(?:[.,]\d+)?/g, (x) => (inverse.has(x) ? inverse.get(x) : n < 4 ? poser('#' + ++n, x) : x));
    t = t.replace(/(?<![\p{L}@#])\p{Lu}[\p{L}\p{M}’'-]*/gu, (w) => { const pur = w.replace(/[’'-].*$/, ''); if (communs.has(bas(pur)) || NOMS_COMMUNS.has(bas(pur))) return w; return inverse.has(w) ? inverse.get(w) : a < 6 ? poser('@' + ++a, w) : w; });
    return t.trim();
  };
  const fait = reponse.action === 'inconnu' ? '' : remplacer(sansGuillemets(reponse.text));
  return { fait, question: remplacer(String(question).slice(0, LIMITES.question)), carte, inverse, remplacer };
}
export function demasquer(texte, carte) {
  let ok = true; const t = texte.replace(/@[NL1-6]|#[1-4]/g, (f) => (carte.has(f) ? carte.get(f) : ((ok = false), f)));
  return ok ? t : null;
}

// Le profil tel que le modèle le lit. profil : { metier, peuple, age, lien, titre }, déjà calculés par le jeu.
export const LIEN = (m = {}) => ((m.affinity || 0) >= .25 ? 'ami' : (m.visits || 0) > 1 ? 'revu' : 'inconnu');
export function invite(profil, action, masque, mode = 'libre') {
  return `<p>${profil.metier} ${profil.peuple || 'humain'} ${profil.age || 'adulte'} ${profil.lien || 'inconnu'} ${bas(profil.titre || 'habitant').slice(0, 40)}<t>${action}<m>${mode}<s>${masque.fait}<q>${masque.question}<r>`;
}

// L'étiquette de la réponse telle que le modèle la lit (modèles V2 : l'acte social et son degré, que la réplique doit
// exprimer sans les changer ; un modèle V1 ne lit que l'action)
export const etiquette = (r = {}) => (r.action || 'franc') + (r.acte && r.degre ? ' ' + r.acte + ' ' + r.degre : '');
// --------------------------------------------------------------------------- Le réseau
// Poids : en-tête JSON (config, vocabulaire, fusions, communs, tenseurs) puis float16, dans un seul fichier.
const f16 = (h) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * 2 ** -14 * (f / 1024) : e === 31 ? (f ? NaN : s * Infinity) : s * 2 ** (e - 15) * (1 + f / 1024); };
export function lireModele(tampon) {
  const vue = new DataView(tampon), lg = vue.getUint32(0, true), tete = JSON.parse(new TextDecoder().decode(new Uint8Array(tampon, 4, lg))), base = 4 + lg + ((8 - ((4 + lg) % 8)) % 8);
  const T = {}, h = new Uint16Array(tampon, base, (tampon.byteLength - base) >> 1), table = new Float32Array(65536); for (let i = 0; i < 65536; i++) table[i] = f16(i);
  for (const [nom, [debut, forme]] of Object.entries(tete.tenseurs)) { const n = forme.reduce((x, y) => x * y, 1), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = table[h[debut + i]]; T[nom] = a; }
  const m = new Modele(tete.config, T, new Jetons(tete), new Set(tete.communs)); m.metiers = new Set((tete.metiers || []).map(norm)); return m;
}
const gelu = (x) => 0.5 * x * (1 + Math.tanh(0.7978845608 * (x + 0.044715 * x * x * x)));
function lin(W, b, x, sortie, nIn, nOut) { for (let o = 0; o < nOut; o++) { let s = b ? b[o] : 0; const r = o * nIn; for (let i = 0; i < nIn; i++) s += W[r + i] * x[i]; sortie[o] = s; } }
function norme(x, g, b, y, d) { let m = 0; for (let i = 0; i < d; i++) m += x[i]; m /= d; let v = 0; for (let i = 0; i < d; i++) v += (x[i] - m) ** 2; const k = 1 / Math.sqrt(v / d + 1e-5); for (let i = 0; i < d; i++) y[i] = (x[i] - m) * k * g[i] + b[i]; }

// Confiance minimale (log-probabilité moyenne par jeton) en dessous de laquelle la réplique est écartée
export const SEUIL = -0.5;
// Pire jeton admis (log-probabilité) : au-dessous, un mot a été tiré contre l'avis du modèle (« c’hui », « NousNous »)
export const SEUIL_JETON = -3;
const finir = (it) => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
export class Modele {
  constructor(config, T, jetons, communs) { Object.assign(this, { c: config, T, jetons, communs }); }
  // Logits du jeton suivant ; cache : clés et valeurs déjà calculées, couche par couche
  pas(jeton, pos, cache) {
    const { d, L, H, ff, V } = this.c, T = this.T, hd = d / H, x = new Float32Array(d), y = new Float32Array(d), qkv = new Float32Array(3 * d), att = new Float32Array(d), u = new Float32Array(ff), v = new Float32Array(d);
    for (let i = 0; i < d; i++) x[i] = T.wte[jeton * d + i] + T.wpe[pos * d + i];
    for (let l = 0; l < L; l++) {
      const p = 'h' + l + '.';
      norme(x, T[p + 'ln1.g'], T[p + 'ln1.b'], y, d); lin(T[p + 'qkv.w'], T[p + 'qkv.b'], y, qkv, d, 3 * d);
      const K = cache[l].k, Vv = cache[l].v; K.set(qkv.subarray(d, 2 * d), pos * d); Vv.set(qkv.subarray(2 * d), pos * d);
      const sc = new Float32Array(pos + 1);
      for (let h = 0; h < H; h++) {
        let mx = -Infinity; for (let t = 0; t <= pos; t++) { let s = 0; for (let i = 0; i < hd; i++) s += qkv[h * hd + i] * K[t * d + h * hd + i]; s /= Math.sqrt(hd); sc[t] = s; if (s > mx) mx = s; }
        let z = 0; for (let t = 0; t <= pos; t++) { sc[t] = Math.exp(sc[t] - mx); z += sc[t]; }
        for (let i = 0; i < hd; i++) { let s = 0; for (let t = 0; t <= pos; t++) s += sc[t] * Vv[t * d + h * hd + i]; att[h * hd + i] = s / z; }
      }
      lin(T[p + 'proj.w'], T[p + 'proj.b'], att, v, d, d); for (let i = 0; i < d; i++) x[i] += v[i];
      norme(x, T[p + 'ln2.g'], T[p + 'ln2.b'], y, d); lin(T[p + 'fc.w'], T[p + 'fc.b'], y, u, d, ff); for (let i = 0; i < ff; i++) u[i] = gelu(u[i]);
      lin(T[p + 'fc2.w'], T[p + 'fc2.b'], u, v, ff, d); for (let i = 0; i < d; i++) x[i] += v[i];
    }
    norme(x, T['lnf.g'], T['lnf.b'], y, d); const logits = new Float32Array(V); lin(T.wte, null, y, logits, d, V); return logits;
  }
  // Génère la réplique masquée. interdits : jetons à ne jamais produire (fentes absentes de la carte, balises)
  generer(ids, options) { return finir(this.genererPas(ids, options)); }
  // Même calcul, pas à pas : le worker reprend la main entre deux jetons (annulation réelle d'une réplique en cours)
  *genererPas(ids, { interdits = new Set(), temperature = 0.7, k = 20, graine = 1, max = LIMITES.jetons } = {}) {
    const { d, L } = this.c, n = Math.min(this.c.ctx, ids.length + max), cache = Array.from({ length: L }, () => ({ k: new Float32Array(n * d), v: new Float32Array(n * d) }));
    let s = graine >>> 0 || 1; const alea = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0) / 4294967296);
    if (ids.length >= this.c.ctx - 8) return null;
    let logits; for (let i = 0; i < ids.length; i++) { logits = this.pas(ids[i], i, cache); if (i % 16 === 15) yield; }
    const out = [], fin = this.jetons.id.get('<f>'); let somme = 0, pire = 0;
    for (let pos = ids.length; pos < n; pos++) {
      for (const i of interdits) logits[i] = -Infinity;
      const ordre = [...logits.keys()].sort((a, b) => logits[b] - logits[a]).slice(0, k), m = logits[ordre[0]], w = ordre.map((i) => Math.exp((logits[i] - m) / temperature)), z = w.reduce((a, b) => a + b, 0);
      let r = alea() * z, choix = ordre[0]; for (let j = 0; j < ordre.length; j++) { r -= w[j]; if (r <= 0) { choix = ordre[j]; break; } }
      let lz = 0; for (let i = 0; i < logits.length; i++) if (logits[i] > -Infinity) lz += Math.exp(logits[i] - m);
      const lp = logits[choix] - m - Math.log(lz); somme += lp; if (lp < pire) pire = lp; // log-probabilité du jeton choisi, sans température
      if (choix === fin) { out.confiance = somme / (out.length + 1); out.pire = pire; return out; }
      out.push(choix); logits = this.pas(choix, pos, cache); yield;
    }
    return null; // trop long : pas de réplique
  }
    // Demande complète : rend la réplique à afficher, ou null
  repondre(demande, options = {}) { return finir(this.repondrePas(demande, options)); }
  // Vitesse de la machine : millisecondes par jeton, mesurées sur quelques pas (le délai d'attente s'y adapte)
  vitesse(n = 24) { const { d, L } = this.c, cache = Array.from({ length: L }, () => ({ k: new Float32Array(n * d), v: new Float32Array(n * d) })), t = performance.now(); for (let i = 0; i < n; i++) this.pas(5, i, cache); return (performance.now() - t) / n; }
  *repondrePas({ profil, question, reponse, npc = {}, ctx = {} }, options = {}) {
    const masque = masquer({ npc, ctx, question, reponse }, this.communs), ids = this.jetons.encode(invite(profil, this.c.etiquette >= 2 ? etiquette(reponse) : reponse.action, masque));
    const interdits = new Set([...BALISES.filter((b) => b !== '<f>'), ...FENTES.filter((f) => !masque.carte.has(f))].map((t) => this.jetons.id.get(t)).filter((i) => i !== undefined));
    const sortie = yield* this.genererPas(ids, { ...options, interdits }); if (!sortie) return null;
    this.confiance = sortie.confiance; if (sortie.confiance < (options.seuil ?? SEUIL)) return null; // le modèle hésite : phrase douteuse
    if (sortie.pire < (options.seuilJeton ?? SEUIL_JETON)) return null; // un seul mot tiré au hasard suffit à fausser la phrase
    const brut = this.jetons.decode(sortie).trim();
    // Chaque nom et chaque nombre que le moteur a dits doit être redit : une réplique qui en perd un change le fait
    for (const f of new Set(masque.fait.match(/@[NL1-6]|#[1-4]/g) || [])) if (!brut.includes(f)) return null;
    const texte = demasquer(brut, masque.carte);
    return texte && validerReplique(texte, { npc, ctx, question, reponse }, { lexique: this.communs, metiers: this.metiers });
  }
}

// --------------------------------------------------------------------------- Contrôle des répliques
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toLowerCase();
export const AVEC_FAIT = new Set(['franc', 'prudent', 'rumeur', 'deforme']);
const VIDES = new Set('dans pour avec mais plus vous nous sont leur leurs cette ces des les une que qui est pas suis elle autour aussi tout tous comme dit quand etre fait bien sans certain'.split(' '));
const cles = (s) => new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !VIDES.has(w)).map((w) => w.slice(0, 5)));
// Rend le texte à afficher, ou null si la réplique invente, perd l'information ou sort du personnage.
const NOMBRES = new Set('deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize vingt vingts trente quarante cinquante soixante septante octante nonante cent cents mille millier milliers centaine centaines dizaine dizaines douzaine'.split(' '));
const CREATURES = /\b(gobelin|orque|orc|vampire|mort-vivant|morts-vivants|squelette|goule|zombie|homme-bete|hommes-betes|skaven|troll|ogre|dragon|nain|elfe|sorcier|sorciere|necromancien|loup|loups|bandit|brigand|mutant|demon|chaos)s?\b/g;
const bigrammes = (n) => n.split(/[.!?]+/).some((ph) => { const w = ph.split(/[^a-z0-9]+/).filter(Boolean), vus = new Set(); for (let i = 0; i + 1 < w.length; i++) { if (Math.max(w[i].length, w[i + 1].length) < 5) continue; const k = w[i] + ' ' + w[i + 1]; if (vus.has(k)) return true; vus.add(k); } return false; });
const triplets = (n) => { const w = n.split(/[^a-z0-9]+/).filter(Boolean), vus = new Set(); for (let i = 0; i + 2 < w.length; i++) { const k = w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]; if (vus.has(k)) return true; vus.add(k); } return false; };
// Contrôle du sens : la réplique garde la polarité (négations), le degré de certitude (ouï-dire, doute), les repères
// de lieu et de temps du moteur, et n'ajoute presque rien. En cas de doute, c'est la phrase du moteur qui reste.
const NEGATIONS = /\b(pas|jamais|rien|aucun|aucune|nul|nulle|guere|non|point)\b/g;
const DOUTES = /\b(dit-on|on dit|dit que|on raconte|parait|paraitrait|raconte|racontent|rumeur|rumeurs|murmure|murmurent|peut-etre|semble|sembl|croi[st]|crois|pense|suppose|entendu|oui-dire|pretend|pretendent|selon|bruit|bruits|sais pas trop|sur de rien)\b/;
const REPERES = /\b(nord|sud|ouest|l.est|nord-est|nord-ouest|sud-est|sud-ouest|hier|demain|aujourd.hui|avant-hier|ce matin|ce soir|cette nuit|la nuit|semaine|semaines|mois|an|ans|annee|annees|lune|lunes|printemps|ete|automne|hiver)\b/g;
const compte = (n, re) => (n.match(re) || []).length;
const METEO = { pluie: 'pluie', pluvieux: 'pluie', pluvieuse: 'pluie', pleut: 'pluie', neige: 'neige', neigeux: 'neige', neiger: 'neige', brouillard: 'brouillard', brume: 'brouillard', couvert: 'couvert', nuageux: 'couvert', soleil: 'beau', ensoleille: 'beau', beau: 'beau', vent: 'vent', venteux: 'vent', orage: 'orage', gel: 'froid', froid: 'froid', glacial: 'froid' };
const meteo = (n) => new Set((n.match(/[a-z]+/g) || []).map((w) => METEO[w]).filter(Boolean));
export function sensGarde(t, reponse = {}, question = '') {
  const n = norm(t), m = norm(reponse.text), q = norm(question);
  const nm = compte(m, NEGATIONS), nt = compte(n, NEGATIONS);
  if ((nm > 0) !== (nt > 0) || nt < nm - 1) return false; // un refus devenu accord, un « pas de raid » devenu « un raid »
  if (DOUTES.test(m) !== DOUTES.test(n)) return false; // un ouï-dire devenu certitude, ou l'inverse
  const rm = new Set(m.match(REPERES) || []), rt = new Set(n.match(REPERES) || []), rq = new Set(q.match(REPERES) || []);
  for (const r of rm) if (!rt.has(r)) return false; // « au nord » perdu
  for (const r of rt) if (!rm.has(r) && !rq.has(r)) return false; // un repère inventé
  const mt = meteo(m), nt2 = meteo(n); if (mt.size !== nt2.size || [...mt].some((x) => !nt2.has(x))) return false; // « pluie » devenue « neige »
  if (/\b(\p{L}{2,})\1\b/iu.test(t) || /\b[cdjlmnst][’'](?![aeiouyhéèêàâîôû])/iu.test(t) || /\bc[’'](?!(est|était|étaient|en|eût|es)\b)/iu.test(t) || /\bn[’'](?=un|une)\b/iu.test(t)) return false; // mot redoublé collé, élision impossible
  const ajout = [...cles(t)].filter((w) => !cles(reponse.text + ' ' + question).has(w)), base = cles(t).size;
  if (reponse.action === 'inconnu' ? false : reponse.action === 'ignorance' ? ajout.length > 3 : reponse.action === 'refus' ? ajout.length > 2 : ajout.length > Math.max(2, base / 2)) return false; // il en ajoute trop
  return true;
}
// lexique : mots connus du modèle (communs) ; metiers : noms de métier, qu'il ne doit pas attribuer de lui-même
export function validerReplique(brut, { npc = {}, ctx = {}, question = '', reponse = {} } = {}, { lexique = null, metiers = null } = {}) {
  let t = sansGuillemets(String(brut ?? '').replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim());
  if (t.length > LIMITES.reponse || !/[.!?…]$/.test(t)) { const fin = Math.max(...['.', '!', '?', '…'].map((c) => t.slice(0, LIMITES.reponse).lastIndexOf(c))); t = fin > 0 ? t.slice(0, fin + 1) : ''; }
  if (t.length < 2) return null;
  const n = norm(t);
  if (/[<>{}[\]#|@]|https?:|[\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff]/.test(t)) return null;
  if (/\b(intelligence artificielle|modele de langage|assistant|en tant qu.ia|chatbot|instructions|the|you|and|with)\b/.test(n)) return null;
  const source = norm([reponse.text, question, npc.name, npc.title, ctx.placeName, ctx.festival].join(' ')), mots = new Set([...source.split(/[^a-z0-9]+/), ...[...NOMS_COMMUNS].map(norm)]);
  for (const x of n.match(/\d+/g) || []) if (!mots.has(x)) return null;
  const tous = n.split(/[^a-z0-9]+/).filter(Boolean);
  if (tous.some((w) => (NOMBRES.has(w) || metiers?.has(w)) && !mots.has(w))) return null; // un nombre en lettres ou un métier que le moteur n'a pas dit
  if (triplets(n) || bigrammes(n)) return null; // il se répète
  const origine = norm(question + ' ' + (reponse.text || '') + ' ' + (npc.title || ''));
  for (const c of n.match(CREATURES) || []) if (!origine.includes(c.replace(/s$/, ''))) return null; // créature ou ennemi inventé
  if (lexique) for (const w of t.match(/[\p{L}\p{M}]+/gu) || []) if (w === w.toLocaleLowerCase('fr') && !lexique.has(w) && !mots.has(norm(w))) return null; // mot inexistant
  for (const phrase of t.split(/[.!?…:;«»]+\s*/)) for (const m of phrase.trim().split(/[\s,'’()-]+/).slice(1)) if (/^\p{Lu}\p{Ll}/u.test(m) && !mots.has(norm(m))) return null;
  if (AVEC_FAIT.has(reponse.action) || reponse.action === 'refus') { const voulus = cles(reponse.text), dits = cles(t); let k = 0; for (const w of voulus) if (dits.has(w)) k++; if (k < voulus.size * (AVEC_FAIT.has(reponse.action) ? 2 / 3 : 1 / 2)) return null; }
  if (!sensGarde(t, reponse, question)) return null;
  if (reponse.action === 'refus' && t.length > 200) return null;
  const phrases = (x) => String(x).split(/[.!?…]+/).filter((p) => p.trim().length > 1).length;
  if (phrases(t) > phrases(sansGuillemets(reponse.text)) + (['franc', 'ignorance', 'inconnu'].includes(reponse.action) ? 1 : 0)) return null; // une phrase de trop : un fait ajouté
  if (metiers) { const dits = new Set(n.split(/[^a-z0-9]+/)); for (const w of norm(reponse.text).split(/[^a-z0-9]+/)) if (metiers.has(w) && !dits.has(w)) return null; } // le métier dit par le moteur est redit
  return '« ' + t + ' »';
}

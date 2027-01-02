// Parole libre : le modèle de parole du jeu (parole-modele.js, poids dans assets/ia/) met en mots, dans un worker, la
// réponse que le moteur de dialogue a déjà décidée. Il ne reçoit que cette réponse et le profil visible du personnage,
// jamais l'état du simulateur ni un fait refusé, et ne modifie rien dans la partie. Sans modèle (fichier absent, jeu en
// fichier unique, navigateur sans worker), ou si la réplique est refusée par le contrôle, la réponse du moteur reste.
import { profession, topicOf, expressionDe } from './dialogues.js';
import { TOPICS } from './dialogue-registre.js';
import { lireComprehension, completerSujets, sujetCompris } from './comprendre.js';

// Délai d'attente adapté à la machine : mesuré au chargement (millisecondes par jeton). Une réplique demande environ
// 150 jetons (invite et réponse) ; au-delà de 40 ms par jeton, l'attente gênerait : la phrase du moteur s'affiche seule.
export const delaiPour = (ms) => (!(ms > 0) ? 9000 : ms > 40 ? 0 : Math.round(Math.min(9000, Math.max(3000, ms * 450))));
let DELAI = 9000;
let worker = null, charge = null, disponible = false, suivant = 1;
const attentes = new Map();
export const iaDisponible = () => disponible;
export const profilIA = (npc, m = {}) => ({ metier: profession(npc), peuple: npc.race || 'humain', age: npc.age === 'enfant' || npc.age === 'adolescent' ? npc.age : 'adulte', lien: (m.affinity || 0) >= .25 ? 'ami' : (m.visits || 0) > 1 ? 'revu' : 'inconnu', titre: npc.title || 'habitant' });

export function chargerIA(url) {
  if (charge) return charge;
  charge = new Promise((fini) => {
    // Jeu en fichier unique (import.meta.url absent) ou navigateur sans worker de module : pas de parole libre
    try { url ??= new URL('../assets/ia/parole.bin', import.meta.url).href; worker = new Worker(new URL('./parole-worker.js', import.meta.url), { type: 'module' }); } catch (e) { return fini(false); }
    worker.onmessage = ({ data }) => {
      if (data.type === 'pret') { DELAI = delaiPour(data.msParJeton); disponible = DELAI > 0; if (!disponible) { worker.terminate(); worker = null; } fini(disponible); }
      else if (data.type === 'erreur') { worker.terminate(); worker = null; fini(false); }
      else if (data.type === 'reponse') { attentes.get(data.id)?.(data.texte); attentes.delete(data.id); }
    };
    worker.onerror = () => { disponible = false; fini(false); };
    worker.postMessage({ type: 'charger', url });
  });
  return charge;
}

// Compréhension : un petit réseau (comprendre.js) reconnaît le sujet d'une question tapée, même sans les mots-clés
// du jeu. Un sujet ajouté par un pack après l'entraînement reçoit un prototype tiré de son intitulé et de ses alias.
let comprehension = null, chargeComp = null;
export function chargerComprehension(url) {
  if (chargeComp) return chargeComp;
  chargeComp = (async () => {
    try {
      url ??= new URL('../assets/ia/comprendre.bin', import.meta.url).href;
      const r = await fetch(url); if (!r.ok) return false;
      comprehension = completerSujets(lireComprehension(await r.arrayBuffer()), TOPICS); return true;
    } catch (e) { return false; }
  })();
  return chargeComp;
}
// Sujet du moteur de dialogue que vise la question, ou null (la recherche par mots-clés reste alors la règle)
// Intention sociale d'une phrase tapée (convaincre, mentir, menacer…) : le réseau la reconnaît, le moteur la résout avec
// les compétences de la compagnie. Sous le seuil, la phrase reste une question ordinaire.
export const INTENTIONS_SOCIALES = { persuader: 'persuader', mentir: 'mentir', corrompre: 'corrompre', rassurer: 'rassurer', engager: 'engager', accuser: 'accuser', autorite: 'autorite', menace: 'intimider', negociation: 'marchander' };
export const SEUIL_INTENTION = 0.75;
// Repli par mots : des indices sûrs (jurer, preuve, pièces contre un silence…), retenus seulement si le réseau ne reconnaît
// pas nettement autre chose (la classe doit figurer dans ses trois premiers choix, ou le réseau hésiter).
const sansAccent = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const INDICES = [
  ['engager', /\b(jur\w*|promet\w*|promis|promesse|parole d.honneur|ma parole|serment|m.engage|nous engageons|garant\w*)\b/],
  ['accuser', /\b(preuves?|coupable|culpabilite|complices?|complicite|recel\w*|accus\w*|denonc\w*|traitre|escroc|voleur)\b/],
  ['corrompre', /\b(pieces?|couronnes?|bourse|argent|pourboire|pot-de-vin|graisser|dedommag\w*)\b.*\b(silence|yeux|oubli\w*|discret\w*|discretion|tai\w*|parl\w*|renseign\w*|passer|pour vous|a vous)\b|\b(silence|yeux|oubli\w*|discretion|tai\w*)\b.*\b(pieces?|couronnes?|bourse|argent)\b/],
  ['menace', /\b(sinon|regrett\w*|gare a|cass\w*|tuer|saigner|fach\w*|derniere fois|deux fois)\b/],
  ['autorite', /\b(gardes?|milice|soldats?|patrouille|hommes d.armes|renforts?|guet|bailli|capitaine|sergent)\b.*\b(doi\w*|faut|envoy\w*|preven\w*|ordonn\w*|rassembl\w*|appel\w*|faites|intervenir|agir)\b|\b(envoy\w*|preven\w*|ordonn\w*|rassembl\w*|appel\w*|faites venir)\b.*\b(gardes?|milice|soldats?|patrouille|hommes|guet|bailli|autorites)\b/],
  ['rassurer', /^[^?]*\b(crain\w*|peur|inquiet\w*|calm\w*|rassur\w*|proteg\w*|aucun mal|pas de mal|secret|ne risque\w*|rien a craindre)\b[^?]*$/],
  ['persuader', /^[^?]*\b(raison\w*|interet|convain\w*|reflechi\w*|bon sens|sense|sage|y gagner|gagner a)\b[^?]*$/],
  ['mentir', /\b(de la part d\w*|envoyes? par|mandat\w*|au nom du|ordre signe|nous attend\w*|m.attend\w*|autorisation du|permission du)\b/],
];
export function intentionParMots(question) { const n = sansAccent(question); for (const [c, re] of INDICES) if (re.test(n)) return c; return null; }
// La saisie libre reste un complément : un acte social ne part que si l'intention est nette — le réseau très sûr de
// lui, ou le réseau et un indice sûr d'accord. Au moindre doute, la phrase reste une question ordinaire (aucun jet).
export function intentionDe(modele, question) {
  const L = modele ? modele.classer(question).filter((x) => !modele.ajoutees?.has(x.classe)) : [], [a] = L, c = intentionParMots(question); // un sujet ajouté sans entraînement ne masque pas l'intention (probabilités brutes, seuils inchangés)
  if (!modele) return c ? { acte: INTENTIONS_SOCIALES[c], p: 0, par: 'mots' } : null; // jeu sans réseau : les indices sûrs seuls
  if (!a || !INTENTIONS_SOCIALES[a.classe]) return null;
  if (a.p >= SEUIL_INTENTION) return { acte: INTENTIONS_SOCIALES[a.classe], p: a.p, par: 'reseau' };
  return c === a.classe && a.p >= 0.45 ? { acte: INTENTIONS_SOCIALES[c], p: a.p, par: 'reseau et mots' } : null;
}
export const intentionDeQuestion = (question) => intentionDe(aJour(), question);
// Un pack enregistré après le chargement (province, module) reçoit son prototype à la première question : pas de réentraînement
let nSujets = 0; const aJour = () => { const n = Object.keys(TOPICS).length; if (comprehension && n !== nSujets) { completerSujets(comprehension, TOPICS); nSujets = n; } return comprehension; };
// Le sujet d'une question tapée : expression-clé exacte, sinon le réseau (sujets appris), sinon null (mots-clés du moteur)
export const sujetPour = (modele, question) => expressionDe(question) ?? (modele ? sujetCompris(modele, question, new Set(Object.keys(TOPICS)), topicOf(question)) : null);
export const sujetDeQuestion = (question) => sujetPour(aJour(), question);

// Rend la réplique reformulée, ou null (pas de modèle, délai dépassé, réplique refusée, conversation interrompue)
export function parler({ npc, memoire, ctx = {}, question, reponse }, { signal } = {}) {
  if (!disponible || !worker || !reponse?.text) return Promise.resolve(null);
  const id = suivant++, demande = { profil: profilIA(npc, memoire), question: String(question).slice(0, 120), reponse: { action: reponse.action || 'franc', text: reponse.text }, npc: { name: npc.name, title: npc.title }, ctx: { placeName: ctx.placeName, festival: ctx.festival } };
  return new Promise((fini) => {
    const fin = (t) => { clearTimeout(minuterie); attentes.delete(id); fini(t || null); }, lache = () => { worker?.postMessage({ type: 'annuler', id }); fin(null); }, minuterie = setTimeout(lache, DELAI);
    if (signal?.aborted) return lache();
    signal?.addEventListener('abort', lache, { once: true });
    attentes.set(id, fin); worker.postMessage({ type: 'parler', id, demande, graine: id * 7919 + (ctx.day || 0) });
  });
}

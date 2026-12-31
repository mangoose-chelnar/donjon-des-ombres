// Parole libre : le modèle de parole du jeu (parole-modele.js, poids dans assets/ia/) met en mots, dans un worker, la
// réponse que le moteur de dialogue a déjà décidée. Il ne reçoit que cette réponse et le profil visible du personnage,
// jamais l'état du simulateur ni un fait refusé, et ne modifie rien dans la partie. Sans modèle (fichier absent, jeu en
// fichier unique, navigateur sans worker), ou si la réplique est refusée par le contrôle, la réponse du moteur reste.
import { profession, topicOf } from './dialogues.js';
import { TOPICS } from './dialogue-registre.js';
import { lireComprehension, completerSujets, sujetCompris } from './comprendre.js';

const DELAI = 9000;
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
      if (data.type === 'pret') { disponible = true; fini(true); }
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
export const sujetDeQuestion = (question) => (comprehension ? sujetCompris(comprehension, question, new Set(Object.keys(TOPICS)), topicOf(question)) : null);

// Rend la réplique reformulée, ou null (pas de modèle, délai dépassé, réplique refusée, conversation interrompue)
export function parler({ npc, memoire, ctx = {}, question, reponse }, { signal } = {}) {
  if (!disponible || !worker || !reponse?.text) return Promise.resolve(null);
  const id = suivant++, demande = { profil: profilIA(npc, memoire), question: String(question).slice(0, 120), reponse: { action: reponse.action || 'franc', text: reponse.text }, npc: { name: npc.name, title: npc.title }, ctx: { placeName: ctx.placeName, festival: ctx.festival } };
  return new Promise((fini) => {
    const fin = (t) => { clearTimeout(minuterie); attentes.delete(id); fini(t || null); }, minuterie = setTimeout(() => fin(null), DELAI);
    signal?.addEventListener('abort', () => fin(null), { once: true });
    attentes.set(id, fin); worker.postMessage({ type: 'parler', id, demande, graine: id * 7919 + (ctx.day || 0) });
  });
}

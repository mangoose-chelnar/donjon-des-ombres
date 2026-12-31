// Parole libre : un petit modèle de langue local (Ollama, derrière serveur.js) met en mots ce que le moteur de dialogue
// a déjà décidé. Il ne reçoit que la réplique autorisée (`answer`) et l'identité visible du personnage : ni l'état du
// simulateur, ni les secrets, ni les faits refusés. Il ne modifie rien dans la partie. Sans modèle, trop lent ou hors
// sujet : la réplique du moteur est gardée telle quelle.
import { profession } from './dialogues.js';

export const LIMITES = { question: 120, reponse: 420, tours: 3, delai: 25000 };
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toLowerCase();
const nu = (s) => String(s ?? '').replace(/^\s*[«"“]\s*/, '').replace(/\s*[»"”]\s*$/, '').trim();

// Noms que tout habitant de l'Empire peut prononcer sans que le moteur les ait fournis
const NOMS_COMMUNS = 'sigmar ulric morr taal rhya shallya verena ranald manann myrmidia empire stirland vieux monde reikland sylvanie comte electeur dieu dieux dame messire monsieur madame seigneur'.split(' ');
const MANIERE = {
  aubergiste: 'jovial, bavard, curieux des voyageurs', marchand: 'affable, attentif à son intérêt', paysan: 'simple, terre à terre, las',
  forestier: 'taiseux, précis', artisan: 'direct, fier de son ouvrage', garde: 'bref, méfiant, militaire', pretre: 'grave, invoque les dieux',
  batelier: 'railleur, parle du fleuve', voyageur: 'cordial, pressé', notable: 'poli, distant, soucieux de l’ordre', erudit: 'précis, un peu hautain', mendiant: 'plaintif, rusé',
};
const PEUPLE = { nain: 'nain bourru, avare de mots', halfelin: 'halfelin chaleureux, parle volontiers de nourriture', elfe: 'elfe distant et mesuré' };
const CONSIGNE = {
  franc: 'Tu en es sûr et tu le dis sans détour.', prudent: 'Tu restes vague et prudent.', rumeur: 'Tu l’as seulement entendu dire et tu précises que tu n’en es pas certain.',
  deforme: 'Tu répètes des bruits exagérés, sans les garantir.', refus: 'Tu refuses d’en parler, sans expliquer ce que tu caches.',
  ignorance: 'Tu n’en sais rien et tu le reconnais. N’invente aucune information.', inconnu: 'Tu n’as aucune information là-dessus. Réagis en une phrase à ce qu’on te dit, selon ton caractère, sans rien affirmer sur le monde.',
};

const AVEC_FAIT = new Set(['franc', 'prudent', 'rumeur', 'deforme']);
const VIDES = new Set('dans pour avec mais plus vous nous sont leur leurs cette ces des les une que qui est pas suis elle autour aussi tout tous comme dit quand etre fait bien sans suis certain'.split(' '));
const cles = (s) => new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !VIDES.has(w)).map((w) => w.slice(0, 5)));

// Messages envoyés au modèle. `reponse` est le résultat du moteur : c'est la seule source de faits.
export function construireMessages({ npc, memoire = {}, ctx = {}, question, reponse, echanges = [] }) {
  const role = profession(npc), age = npc.age === 'enfant' ? 'enfant : mots simples, phrases courtes' : npc.age === 'adolescent' ? 'adolescent' : null;
  const maniere = [age, PEUPLE[npc.race], !age && MANIERE[role]].filter(Boolean).join(' ; ') || 'ordinaire, méfiant envers les étrangers';
  const lien = (memoire.affinity || 0) >= .25 ? 'Tu apprécies ces voyageurs, qui t’ont aidé.' : (memoire.visits || 0) > 1 ? 'Tu as déjà croisé ces voyageurs.' : 'Tu rencontres ces voyageurs pour la première fois.';
  const system = [
    `Tu joues ${npc.name}, ${String(npc.title || 'habitant').toLowerCase()}${ctx.placeName ? ' à ' + ctx.placeName : ''}, dans le Stirland, province de l’Empire du Vieux Monde (Warhammer Fantasy).`,
    `Caractère : ${maniere}. ${lien}`,
    'Règles : réponds en français, à la première personne, en vouvoyant, en une à trois phrases courtes. Donne seulement les paroles du personnage, sans guillemets, sans didascalie ni liste.',
    'Tout ce que tu sais se trouve dans « Ce que tu sais ». N’ajoute aucun nom, lieu, nombre, événement ni promesse. Si la question porte sur autre chose, dis que tu l’ignores. Tu n’es jamais un assistant ni une machine.',
  ].join('\n');
  const messages = [{ role: 'system', content: system }];
  for (const e of echanges.slice(-LIMITES.tours)) messages.push({ role: 'user', content: 'Un voyageur te dit : « ' + e.question + ' »' }, { role: 'assistant', content: nu(e.texte) });
  // Le fait à dire passe en dernier, tout près de la question : un petit modèle oublie ce qui est loin
  const sait = reponse.action === 'inconnu' ? 'rien de précis à ce sujet' : nu(reponse.text);
  messages.push({ role: 'user', content: `Un voyageur te dit : « ${String(question).slice(0, LIMITES.question)} »\nCe que tu sais : ${sait}\n${CONSIGNE[reponse.action] || CONSIGNE.franc}${AVEC_FAIT.has(reponse.action) ? ' Ta réponse doit contenir cette information, dite avec tes mots.' : ''}\nParoles de ${npc.name} :` });
  return messages;
}

// Contrôle de la réplique : rend le texte à afficher, ou null si le modèle est sorti de son rôle.
export function validerReplique(brut, { npc = {}, ctx = {}, question = '', reponse = {} } = {}) {
  let t = String(brut ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim();
  t = nu(nu(t).replace(new RegExp('^' + String(npc.name || '\u0000').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*', 'i'), ''));
  if (t.length > LIMITES.reponse || !/[.!?…]$/.test(t)) { const fin = Math.max(...['.', '!', '?', '…'].map((c) => t.slice(0, LIMITES.reponse).lastIndexOf(c))); t = fin > 0 ? t.slice(0, fin + 1) : ''; } // coupé à la dernière phrase entière
  if (t.length < 2) return null;
  const n = norm(t);
  if (/[<>{}[\]#|]|https?:|[\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff]/.test(t)) return null;
  if (/\b(intelligence artificielle|modele de langage|assistant|en tant qu.ia|chatbot|ce que tu sais|attitude :|instructions|the|you|and|with)\b/.test(n)) return null;
  // Rien d'inventé : chaque nombre et chaque nom propre vient du moteur, de la question ou du décor commun
  const source = norm([reponse.text, question, npc.name, npc.title, ctx.placeName, ctx.festival].join(' ')), mots = new Set([...source.split(/[^a-z0-9]+/), ...NOMS_COMMUNS]);
  for (const x of n.match(/\d+/g) || []) if (!mots.has(x)) return null;
  for (const phrase of t.split(/[.!?…:;«»]+\s*/)) for (const m of phrase.trim().split(/[\s,'’()-]+/).slice(1)) if (/^\p{Lu}\p{Ll}/u.test(m) && !mots.has(norm(m))) return null;
  // L'information du moteur doit s'y retrouver : au moins un tiers de ses mots porteurs
  if (AVEC_FAIT.has(reponse.action)) { const voulus = cles(reponse.text), dits = cles(t); let k = 0; for (const w of voulus) if (dits.has(w)) k++; if (k < voulus.size / 3) return null; }
  // Un refus ou une ignorance ne se change pas en confidence
  if (reponse.action === 'refus' && t.length > 200) return null;
  return '« ' + t + ' »';
}

// --------------------------------------------------------------------------- Liaison avec serveur.js
let etat = null; // { disponible, modele } ; null : pas encore demandé
export const iaDisponible = () => !!etat?.disponible;
export async function detecterIA(appel = globalThis.fetch) {
  try { const r = await appel('/__ia', { cache: 'no-store', signal: AbortSignal.timeout(5000) }); etat = r.ok ? await r.json() : { disponible: false }; } catch (e) { etat = { disponible: false }; } // serveur sans relais (PowerShell, Python, fichier unique)
  return etat;
}
export async function parler(demande, { appel = globalThis.fetch, signal } = {}) {
  try {
    const limite = AbortSignal.timeout(LIMITES.delai);
    const r = await appel('/__ia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: construireMessages(demande) }), signal: signal ? AbortSignal.any([signal, limite]) : limite });
    return r.ok ? validerReplique((await r.json()).texte, demande) : null;
  } catch (e) { return null; }
}

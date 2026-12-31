// Consigne du modèle professeur (Gemma 4 E2B, licence Apache 2.0, servi par Ollama). Il ne sert qu'à fabriquer les
// exemples d'entraînement ; le jeu ne l'embarque pas. Ses répliques passent le même contrôle que celles du jeu.
import { profession } from '../../src/dialogues.js';
export { validerReplique } from '../../src/parole-modele.js';
const LIMITES = { question: 120, tours: 3 };
const nu = (s) => String(s ?? '').replace(/^\s*[«"“]\s*/, '').replace(/\s*[»"”]\s*$/, '').trim();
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

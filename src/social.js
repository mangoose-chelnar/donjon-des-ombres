// Interactions sociales : persuader, marchander, intimider, mentir, corrompre, accuser, rassurer, s'engager.
// Pas de simulateur social : un acte se joue dans une conversation, sur un enjeu précis que le moteur connaît déjà
// (une offre de mission, un fait refusé, un recours à l'autorité, une accusation étayée). La chance de réussite vient
// des personnages de la compagnie — caractéristiques et gains de carrière, talents reliés, équipement, rang social —
// et du PNJ — caractère, confiance, loyauté, réputation connue de la compagnie. Quatre issues : réussite nette,
// réussite, réussite partielle, échec. Les suites durables (mensonge découvert, promesse tenue ou non, intimidation)
// passent par la mémoire du PNJ, la réputation (politique) et le réseau des nouvelles. Rien n'est inventé : un acte
// ne débloque qu'un fait que le PNJ sait, une somme dans ses moyens, une issue que le monde constate.
import { progressionDe, effet, CLASSE_METIER } from './carrieres/jeu.js';
import { valeur, carriere } from './carrieres/moteur.js';
import { caractere } from './pnj-initiative.js';
import { confiance } from './dialogues.js';
import { reputationConnue, entite } from './politique.js';
import { stableNumber } from './dialogue-horizon.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ACTES_SOCIAUX = ['persuader', 'marchander', 'intimider', 'mentir', 'corrompre', 'accuser', 'rassurer', 'engager'];
export const LIBELLES_SOCIAUX = { persuader: 'Persuader', marchander: 'Marchander', intimider: 'Intimider', mentir: 'Mentir', corrompre: 'Glisser quelques pièces', accuser: 'Accuser, preuve à l’appui', rassurer: 'Rassurer', engager: 'Donner sa parole', autorite: 'En appeler à l’autorité', compromis: 'Proposer un compromis' };
// Rang social d'un personnage de la compagnie, d'après sa carrière (pas de nouveau registre : les carrières existent)
const RANG_CARRIERE = { 'G-CHE': 'notable', 'G-CAP': 'notable', 'L-OFF': 'notable', 'L-INT': 'notable', 'R-NEG': 'bourgeois', 'L-ARC': 'bourgeois', 'L-MED': 'bourgeois', 'L-SCR': 'bourgeois', 'G-SER': 'bourgeois', 'R-CHA': 'marginal', 'R-VOL': 'marginal', 'R-CNT': 'marginal', 'R-ASS': 'marginal' };
const RANG_PNJ = { notable: 'notable', pretre: 'bourgeois', marchand: 'bourgeois', garde: 'peuple', aubergiste: 'peuple', artisan: 'peuple', paysan: 'peuple', habitant: 'peuple', mendiant: 'marginal' };
const ORDRE_RANG = ['marginal', 'peuple', 'bourgeois', 'notable'];
export const rangDe = (ch) => { const p = progressionDe(ch); return RANG_CARRIERE[p.currentCareerId] || (carriere(p)?.tier === 'A' ? 'bourgeois' : 'peuple'); };
// Ce qui compte pour chaque acte : la caractéristique de carrière (sur 100), le talent relié, et des appoints
const BASE = {
  persuader: { stat: 'SOC', ancrage: 'persuasion' }, marchander: { stat: 'SOC', ancrage: 'marchandage' }, rassurer: { stat: 'SOC', ancrage: 'persuasion', aussi: 'FM' },
  intimider: { stat: 'CD', ancrage: 'intimidation', force: true }, mentir: { stat: 'SOC', ancrage: 'tromperie', aussi: 'INT' }, corrompre: { stat: 'SOC', ancrage: 'tromperie' },
  accuser: { stat: 'INT', ancrage: 'persuasion', aussi: 'CD' }, engager: { stat: 'CD', ancrage: 'persuasion' }, autorite: { stat: 'CD', ancrage: 'autorite' }, compromis: { stat: 'SOC', ancrage: 'persuasion', aussi: 'INT' },
};
// La caractéristique, plus ce que la carrière y exerce (son plan d'avancement) et ses savoir-faire reliés
const SAVOIRS = { FORMATION_RELIGIEUSE: { persuader: 5, rassurer: 10, engager: 5 }, CONTRATS_MILITAIRES: { marchander: 10, engager: 5 }, PATROUILLE: { intimider: 5, autorite: 5, accuser: 5 }, LECTURE_BASE: { accuser: 5, mentir: 5 } };
const val = (ch, k) => { const p = progressionDe(ch); return valeur(p, k) + Math.round((carriere(p)?.plan?.[k] || 0) / 2); };
const savoir = (ch, acte) => (carriere(progressionDe(ch))?.knowHow || []).reduce((s, k) => s + (SAVOIRS[k]?.[acte] || 0), 0);

// La part d'un personnage : ce qu'il apporte à cet acte (sans le PNJ)
export function apport(ch, acte, { arme = null, armure = null } = {}) {
  const B = BASE[acte]; if (!B || !ch) return 0;
  let v = val(ch, B.stat); if (B.aussi) v = Math.round((v * 2 + val(ch, B.aussi)) / 3);
  v += effet(ch, B.ancrage) + savoir(ch, acte);
  if (B.force) v += Math.max(0, (ch.stats?.F ?? 30) - 30) / 2 + (armure?.def || 0) * 5 + (arme ? 5 : 0); // carrure, armure, arme au clair
  return Math.round(v);
}
// La chance de réussite (5 à 95) de ce personnage face à ce PNJ. c : { npc, role, m, ctx, monde, flags }
export function chance(ch, acte, c, opts = {}) {
  const K = caractere(c.npc, c.m, c), T = K.traits, conf = confiance(c.m), rangN = ORDRE_RANG.indexOf(RANG_PNJ[K.role] || 'peuple'), rangC = ORDRE_RANG.indexOf(rangDe(ch));
  const rep = reputationConnue(c.flags?.politique || { actes: [] }, { jour: c.ctx.day, lieu: c.ctx.placeId, nouvelles: c.monde?.nouvelles ?? null, horizonKm: 10 }, entite('village', c.ctx.placeId)).valeur;
  let v = apport(ch, acte, opts) + 10; // un test « assez difficile » : la conversation n'est pas acquise
  v += { persuader: conf * 25 + rep * 30 - T.prudent * 15 + (rangC - rangN) * 5, marchander: conf * 10 - T.ambitieux * 20, rassurer: conf * 20 + (1 - T.hardi) * 10,
    intimider: -T.hardi * 35 - (K.role === 'garde' ? 20 : 0) + (rangC - rangN) * 5, mentir: -T.prudent * 20 - (c.skill?.(opts.sujet || 'rumeurs') ?? .5) * 15,
    corrompre: (1 - T.honnete) * 40 - 20 + Math.min(20, (opts.somme || 0) / 2), accuser: (opts.preuve ? 25 : -25) + rep * 20, engager: rep * 30 + conf * 20 - (c.flags?.social?.parjures || 0) * 15,
    autorite: (rangC - rangN) * 10 + rep * 30 + (K.role === 'garde' || K.role === 'notable' ? 10 : -20), compromis: conf * 20 + rep * 20 }[acte] ?? 0;
  if (ch.race && c.npc.race && !new RegExp(c.npc.race, 'i').test(ch.race) && c.npc.race !== 'humain') v -= 5; // entre peuples, on se méfie un peu
  return Math.round(clamp(v, 5, 95));
}
// Qui parle le mieux pour cet acte ; et si le choix compte (écart d'au moins 10 points), on le propose au joueur
export function orateurs(party, acte, c, opts = {}) {
  return (party || []).map((ch, i) => (ch && (ch.hp ?? 1) > 0 ? { i, nom: ch.name, chance: chance(ch, acte, c, { ...opts, arme: opts.arme?.(ch), armure: opts.armure?.(ch) }) } : null)).filter(Boolean).sort((a, b) => b.chance - a.chance);
}
export const choixCompte = (L) => L.length > 1 && L[0].chance - L.at(-1).chance >= 10;

// Le jet : nette (marge ≥ 20), réussite, partielle (raté de 10 au plus), échec
export function issue(chanceV, d100) { return d100 <= chanceV - 20 ? 'nette' : d100 <= chanceV ? 'reussite' : d100 <= chanceV + 10 ? 'partielle' : 'echec'; }
export const reussi = (i) => i === 'nette' || i === 'reussite';

// --- Suites durables : mensonges, promesses, intimidations (état de la compagnie, borné) ---
export function etatSocial(flags) { if (!flags.social || flags.social.v !== 1) flags.social = { v: 1, mensonges: [], promesses: [], parjures: 0 }; return flags.social; }
// Un mensonge retenu : ce qui a été affirmé, à qui, et comment le monde peut le démentir (`verif` : { type, ... })
export function noterMensonge(state, m) { if (state.mensonges.some((x) => x.id === m.id)) return false; state.mensonges.push(m); if (state.mensonges.length > 40) state.mensonges.shift(); return true; }
export function noterPromesse(state, p) { if (state.promesses.some((x) => x.id === p.id)) return false; state.promesses.push({ ...p, etat: 'en_cours' }); if (state.promesses.length > 40) state.promesses.shift(); return true; }
// Le monde dément-il un mensonge ? (ce qui est vérifiable seulement) ; découvert aussi, parfois, par recoupement
export function dementi(mx, monde, jour) {
  if (mx.verif?.type === 'bande_detruite') { const b = monde.bande?.(mx.verif.spot); return !!b && !b.fini && stableNumber(mx.id + ':' + jour) < .35; } // tant qu'elle court, la vérité finit par revenir
  if (mx.verif?.type === 'mission') { const o = monde.offre?.(mx.verif.mission); return !!o && ['echouee', 'expiree'].includes(o.statut); }
  if (mx.verif?.type === 'mandat') return stableNumber(mx.id + ':' + jour) < .12 + .03 * Math.max(0, jour - mx.jour); // un mandat imaginaire finit par se savoir
  return false;
}
// Au fil des jours : mensonges démentis, promesses tenues ou trahies → effets (affinité, réputation), une fois chacun
export function bilanSocial(flags, monde, jour) {
  const S = etatSocial(flags), effets = [];
  for (const mx of S.mensonges) {
    if (mx.decouvert || !dementi(mx, monde, jour)) continue;
    mx.decouvert = jour; S.parjures++;
    effets.push({ type: 'affinite', npc: mx.npc, delta: -.5, id: mx.id + ':decouvert' }, { type: 'reputation', niveau: 'village', ref: mx.lieu, delta: -.08, raison: 'a menti à ' + mx.nom, id: mx.id + ':rep' });
    if (mx.paye) effets.push({ type: 'dette', npc: mx.npc, montant: mx.paye, id: mx.id + ':dette' });
  }
  for (const p of S.promesses) {
    if (p.etat !== 'en_cours') continue;
    const o = monde.offre?.(p.mission), tenue = o?.statut === 'accomplie' && (o.fin ?? jour) <= p.echeance, trahie = jour > p.echeance || (o && ['echouee', 'expiree', 'refusee'].includes(o.statut));
    if (tenue) { p.etat = 'tenue'; effets.push({ type: 'affinite', npc: p.npc, delta: .15, id: p.id + ':tenue' }, { type: 'reputation', niveau: 'village', ref: p.lieu, delta: .05, raison: 'a tenu parole', id: p.id + ':rep' }); }
    else if (trahie) { p.etat = 'trahie'; S.parjures++; effets.push({ type: 'affinite', npc: p.npc, delta: -.4, id: p.id + ':trahie' }, { type: 'reputation', niveau: 'village', ref: p.lieu, delta: -.06, raison: 'n’a pas tenu parole', id: p.id + ':rep' }); }
  }
  return effets;
}

// Interactions sociales : persuader, marchander, intimider, mentir, corrompre, accuser, rassurer, s'engager.
// Pas de simulateur social : un acte se joue dans une conversation, sur un enjeu précis que le moteur connaît déjà
// (une offre de mission, un fait refusé, un recours à l'autorité, une accusation étayée). La chance de réussite vient
// des personnages de la compagnie — caractéristiques et gains de carrière, talents reliés, équipement, rang social —
// et du PNJ — caractère, confiance, loyauté, réputation connue de la compagnie. Quatre issues : réussite nette,
// réussite, réussite partielle, échec. Les suites durables (mensonge découvert, promesse tenue ou non, intimidation)
// passent par la mémoire du PNJ, la réputation (politique) et le réseau des nouvelles. Rien n'est inventé : un acte
// ne débloque qu'un fait que le PNJ sait, une somme dans ses moyens, une issue que le monde constate.
import { progressionDe, effet, blessuresMax } from './carrieres/jeu.js';
import { valeur, carriere } from './carrieres/moteur.js';
import { caractere } from './pnj-initiative.js';
import { confiance } from './dialogues.js';
import { reputationConnue, entite } from './politique.js';
import { stableNumber } from './dialogue-horizon.js';
import { nomCompetence, opposition, degre } from './competences-sociales.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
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
// La caractéristique réellement acquise (profil de départ + gains achetés, `valeur`), jamais le potentiel du plan.
// Les savoir-faire comptent tous : ceux de chaque carrière suivie restent acquis (`knowHowIds`, permanents).
// Barème des savoir-faire existants qui servent en conversation (aucun nouveau n'est créé ; voir docs/matrice-competences.md)
export const SAVOIRS_SOCIAUX = {
  NEGOCIATION_BASE: { marchander: 10, persuader: 5, compromis: 10 }, COMMERCE_BASE: { marchander: 5 }, CONTACTS_BASE: { compromis: 5 },
  COMEDIE_BASE: { mentir: 10, rassurer: 5 }, COUVERTURE_BASE: { mentir: 5 }, 'COMMÉRAGE_BASE': { rassurer: 5 }, ENQUETE_BASE: { accuser: 10 },
  LECTURE_BASE: { accuser: 5 }, ARCHIVES_BASE: { accuser: 5 }, FORMATION_RELIGIEUSE: { rassurer: 10, engager: 5 }, COMMANDEMENT_CULTE: { autorite: 5 },
  CONTRATS_MILITAIRES: { engager: 5 }, PATROUILLE: { autorite: 5, accuser: 5 }, COMMANDEMENT_UNITE: { intimider: 5, autorite: 5 }, ORDRE_MARTIAL: { autorite: 10 },
  DUELS: { intimider: 5 }, GESTION_BASE: { marchander: 5 },
};
const val = (ch, k) => valeur(progressionDe(ch), k);
const savoirs = (ch, acte) => (progressionDe(ch).knowHowIds || []).filter((k) => SAVOIRS_SOCIAUX[k]?.[acte]).map((k) => ({ lib: k.toLowerCase().replace(/_/g, ' '), v: SAVOIRS_SOCIAUX[k][acte] }));
const NOMS = { SOC: 'Sociabilité', CD: 'Commandement', INT: 'Intelligence', FM: 'Force mentale' };

// La part d'un personnage : ce qu'il apporte à cet acte (sans le PNJ), détaillée
function apportDetail(ch, acte, { arme = null, armure = null } = {}) {
  const B = BASE[acte]; if (!B || !ch) return [];
  const st = B.aussi ? Math.round((val(ch, B.stat) * 2 + val(ch, B.aussi)) / 3) : val(ch, B.stat), out = [{ lib: (nomCompetence(acte) ? nomCompetence(acte) + ' : ' : '') + NOMS[B.stat].toLowerCase() + (B.aussi ? ' et ' + NOMS[B.aussi].toLowerCase() : ''), v: st }];
  const t = effet(ch, B.ancrage); if (t) out.push({ lib: 'talents (' + B.ancrage + ')', v: t });
  out.push(...savoirs(ch, acte));
  if (B.force) { const f = Math.max(0, (ch.stats?.F ?? 30) - 30) / 2; if (f) out.push({ lib: 'carrure', v: Math.round(f) }); if (armure?.def) out.push({ lib: 'armure', v: armure.def * 5 }); if (arme) out.push({ lib: 'arme au clair', v: 5 }); }
  return out;
}
// La chance de réussite (5 à 95) et ses modificateurs nommés. c : { npc, role, m, ctx, monde, flags }
export function detailChance(ch, acte, c, opts = {}) {
  const K = caractere(c.npc, c.m, c), T = K.traits, conf = confiance(c.m), rangN = ORDRE_RANG.indexOf(RANG_PNJ[K.role] || 'peuple'), rangC = ORDRE_RANG.indexOf(rangDe(ch)), dr = rangC - rangN;
  const rep = reputationConnue(c.flags?.politique || { actes: [] }, { jour: c.ctx.day, lieu: c.ctx.placeId, nouvelles: c.monde?.nouvelles ?? null, horizonKm: 10 }, entite('village', c.ctx.placeId)).valeur;
  const L = [...apportDetail(ch, acte, opts), { lib: 'difficulté ordinaire', v: 10 }], add = (lib, v) => { v = Math.round(v); if (v) L.push({ lib, v }); };
  const oppose = () => { const o = opposition(acte, T, K.role); if (o) add(o.lib, o.v); }; // la compétence que le PNJ oppose
  const parj = c.flags?.social?.parjures || 0, garde = K.role === 'garde', autor = garde || K.role === 'notable';
  ({
    persuader: () => { add('confiance', conf * 25); add('réputation', rep * 30); oppose(); add('étiquette : rang', dr * 5); },
    marchander: () => { add('confiance', conf * 10); oppose(); },
    rassurer: () => { add('confiance', conf * 20); add('crainte du PNJ', (1 - T.hardi) * 10); },
    intimider: () => { oppose(); if (garde) add('c’est la garde', -20); add('étiquette : rang', dr * 5); },
    mentir: () => { oppose(); add('ce qu’il sait du sujet', -(c.skill?.(opts.sujet || 'rumeurs') ?? .5) * 15); },
    corrompre: () => { add('honnêteté du PNJ', (1 - T.honnete) * 40 - 20); add('somme offerte', Math.min(20, (opts.somme || 0) / 2)); },
    accuser: () => { add(opts.preuve ? 'preuve en main' : 'sans preuve', opts.preuve ? 25 : -25); add('réputation', rep * 20); },
    engager: () => { add('réputation', rep * 30); add('confiance', conf * 20); add('paroles trahies', -parj * 15); },
    autorite: () => { add('étiquette : rang', dr * 10); add('réputation', rep * 30); add(autor ? 'il a autorité' : 'sans autorité', autor ? 10 : -20); },
    compromis: () => { add('confiance', conf * 20); add('réputation', rep * 20); },
  })[acte]?.();
  // Peuple et langue sont distincts : la différence culturelle tient à qui parle, même traduit ; la langue se sait (peuple
  // d'origine, ou talent Linguistique et la langue choisie). Un PNJ qui ne parle pas le reikspiel exige un interprète.
  if (ch.race && c.npc.race && !memePeuple(ch, c.npc.race) && c.npc.race !== 'humain') add('différence culturelle', -5);
  { const L = langueDe(c.npc); if (L && !langues(ch).has(L)) { if (c.npc.reikspiel === false) add(opts.interprete ? 'par un interprète' : 'ne se comprennent pas', opts.interprete ? -5 : -30); }
    else if (L && c.npc.race !== 'humain' && !memePeuple(ch, c.npc.race)) add('parle sa langue', 5); }
  { const Bm = blessuresMax(ch); if (Bm > 0 && (ch.hp ?? Bm) < Bm / 2) add('état physique : blessé', -10); } // mal en point, on convainc moins bien
  if (opts.aide) add('aide de ' + opts.aide, 10); // un compagnon qualifié appuie l'orateur
  if (opts.repaire && acte === 'autorite') add('repaire localisé', 20); // la compagnie sait où la bande se terre
  if (opts.repris) add('déjà tenté', -10 * opts.repris);
  return { chance: Math.round(clamp(L.reduce((s, x) => s + x.v, 0), 5, 95)), mods: L };
}
export const chance = (ch, acte, c, opts = {}) => detailChance(ch, acte, c, opts).chance;
// L'estimation montrée par défaut (le pourcentage reste en mode détaillé)
export const estimation = (p) => (p <= 20 ? 'très difficile' : p <= 40 ? 'difficile' : p <= 60 ? 'possible' : p <= 80 ? 'favorable' : 'très favorable');
// Qui parle le mieux pour cet acte ; et si le choix compte (écart d'au moins 10 points), on le propose au joueur
// Assistance : un autre compagnon conscient, présent et qualifié pour cet acte (talent relié ou savoir-faire) appuie l'orateur ; +10 au plus, un seul compte
export function aideDe(party, i, acte) {
  const B = BASE[acte]; if (!B) return null;
  const L = (party || []).filter((ch, k) => k !== i && ch && !ch.mort && !ch.absent && (ch.hp ?? 1) > 0 && (effet(ch, B.ancrage) > 0 || savoirs(ch, acte).length > 0)); // conscient, présent, réellement qualifié
  return L.sort((a, b) => val(b, B.stat) - val(a, B.stat))[0]?.name || null;
}
// Langues : celle du peuple d'origine, le reikspiel de l'Empire, et celle choisie avec le talent Linguistique (L-ERU-03)
const LANGUE_PEUPLE = { nain: 'khazalid', elfe: 'eltharin', halfling: 'halfling', humain: 'reikspiel' };
const sansAccent = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const peupleDe = (race) => Object.keys(LANGUE_PEUPLE).find((k) => new RegExp('^' + k, 'i').test(sansAccent(race))) || null;
const memePeuple = (ch, race) => peupleDe(ch.race) === peupleDe(race);
export const langueDe = (npc) => LANGUE_PEUPLE[peupleDe(npc?.race) || 'humain'];
export function langues(ch) { const p = progressionDe(ch), L = new Set(['reikspiel']), n = LANGUE_PEUPLE[peupleDe(ch?.race)]; if (n) L.add(n);
  const choisie = (p.learnedTalentIds || []).includes('L-ERU-03') && p.choicesByTalent?.['L-ERU-03']; if (choisie) L.add(Object.values(LANGUE_PEUPLE).find((x) => sansAccent(choisie).includes(x)) || sansAccent(choisie)); return L; }
// Interprète : un compagnon conscient qui sait la langue du PNJ (par son peuple ou par Linguistique). Il traduit ; il
// n'efface pas la différence culturelle.
export const interpreteDe = (party, npc) => { const L = langueDe(npc); return !!L && (party || []).some((ch) => ch && !ch.mort && !ch.absent && (ch.hp ?? 1) > 0 && langues(ch).has(L)); };
export function orateurs(party, acte, c, opts = {}) {
  const interprete = interpreteDe(party, c.npc);
  return (party || []).map((ch, i) => { if (!ch || (ch.hp ?? 1) <= 0) return null; const d = detailChance(ch, acte, c, { ...opts, arme: opts.arme?.(ch), armure: opts.armure?.(ch), aide: aideDe(party, i, acte), interprete }); return { i, nom: ch.name, chance: d.chance, mods: d.mods }; }).filter(Boolean).sort((a, b) => b.chance - a.chance);
}
export const choixCompte = (L) => L.length > 1 && L[0].chance - L.at(-1).chance >= 10;

// Le jet : nette (marge ≥ 20), réussite, partielle (raté de 10 au plus), échec
export function issue(chanceV, d100) { return d100 <= chanceV - 20 ? 'nette' : d100 <= chanceV ? 'reussite' : d100 <= chanceV + 10 ? 'partielle' : 'echec'; }
export const reussi = (i) => i === 'nette' || i === 'reussite';
export { degre }; // six degrés, dont ces quatre issues sont la lecture courte (competences-sociales.js)

// --- Suites durables : mensonges, promesses, intimidations (état de la compagnie, borné) ---
export function etatSocial(flags) { if (!flags.social || flags.social.v !== 1) flags.social = { v: 1, mensonges: [], promesses: [], parjures: 0 }; const S = flags.social; S.dettes ??= {}; S.menaces ??= {}; S.tentes ??= {}; S.rompus ??= {}; return S; }
// Borne : seules les affaires réglées sont oubliées (les plus anciennes d'abord) ; une promesse en cours, un mensonge non
// démenti et pas encore couvert, une dette restent tant qu'ils ne sont pas réglés, quelle que soit la mémoire des PNJ.
const MAX_REGLES = 40, regle = { mensonges: (x) => !!x.decouvert || !!x.couvert, promesses: (x) => x.etat !== 'en_cours' };
function borner(S, k) { const L = S[k], r = L.filter(regle[k]); for (let n = r.length - MAX_REGLES; n > 0; n--) L.splice(L.indexOf(r.shift()), 1); }
// Un mensonge retenu : ce qui a été affirmé, à qui, et comment le monde peut le démentir (`verif` : { type, ... })
export function noterMensonge(state, m) { if (state.mensonges.some((x) => x.id === m.id)) return false; state.mensonges.push(m); borner(state, 'mensonges'); return true; }
export function noterPromesse(state, p) { if (state.promesses.some((x) => x.id === p.id)) return false; state.promesses.push({ ...p, etat: 'en_cours' }); borner(state, 'promesses'); return true; }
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
    if (mx.decouvert || mx.couvert) continue;
    if (mx.verif?.type === 'bande_detruite' && monde.bande?.(mx.verif.spot)?.fini) { mx.couvert = jour; continue; } // devenu vrai : plus rien à démentir
    if (!dementi(mx, monde, jour)) continue;
    mx.decouvert = jour; S.parjures++;
    effets.push({ type: 'affinite', npc: mx.npc, delta: -.5, id: mx.id + ':decouvert' }, { type: 'reputation', niveau: 'village', ref: mx.lieu, delta: -.08, raison: 'a menti à ' + mx.nom, id: mx.id + ':rep' });
    if (mx.paye) effets.push({ type: 'dette', npc: mx.npc, montant: mx.paye, id: mx.id + ':dette' });
  }
  for (const p of S.promesses) {
    if (p.etat !== 'en_cours') continue;
    const o = monde.offre?.(p.mission), faux = o?.cru && S.mensonges.find((x) => x.mission === o.id || x.id === o.id + ':faux');
    // Une mission « accomplie » sur un faux compte rendu ne tient parole que si le monde le rend vrai à temps
    const tenue = o?.statut === 'accomplie' && (o.fin ?? jour) <= p.echeance && (!faux || (faux.couvert && faux.couvert <= p.echeance)), trahieFaux = faux?.decouvert || (faux && !faux.couvert && jour > p.echeance), trahie = trahieFaux || (!faux && (jour > p.echeance || (o && ['echouee', 'expiree', 'refusee'].includes(o.statut))));
    if (tenue) { p.etat = 'tenue'; effets.push({ type: 'affinite', npc: p.npc, delta: .15, id: p.id + ':tenue' }, { type: 'reputation', niveau: 'village', ref: p.lieu, delta: .05, raison: 'a tenu parole', id: p.id + ':rep' }); }
    else if (trahie) { p.etat = 'trahie'; S.parjures++; effets.push({ type: 'affinite', npc: p.npc, delta: -.4, id: p.id + ':trahie' }, { type: 'reputation', niveau: 'village', ref: p.lieu, delta: -.06, raison: 'n’a pas tenu parole', id: p.id + ':rep' }); }
  }
  borner(S, 'mensonges'); borner(S, 'promesses');
  return effets;
}

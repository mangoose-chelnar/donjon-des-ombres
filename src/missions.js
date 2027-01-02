// Gestionnaire des missions : la seule source des offres, accords, échéances, issues et récompenses.
// Le dialogue ne fait que lui demander : « ce PNJ a-t-il une mission à proposer ? », « que répond-il à cette
// demande ? ». Il n'invente jamais une mission, une somme ou une issue. Le gestionnaire lui-même ne décide pas
// de la réalité : une mission naît d'un fait que le commanditaire connaît (contrat de faits du dialogue) ou d'un
// besoin réel, et s'achève quand le monde le montre (campement détruit, lieu visité, nouvelles arrivées…), lu par
// des résolveurs. Il rend des effets (or, réputation, affinité, économie) que le jeu applique par les gestionnaires
// concernés. Identifiants persistants et déterministes : une même origine ne donne jamais deux missions, une
// récompense n'est jamais payée deux fois.
import { stableNumber } from './dialogue-horizon.js';

export const STATUTS = ['proposee', 'acceptee', 'accomplie', 'echouee', 'expiree', 'prise_par_autres', 'sans_objet', 'refusee'];
export const OUVERTES = new Set(['proposee', 'acceptee']);
export const APPROCHES = ['combat', 'enquete', 'negociation', 'infiltration', 'diplomatie'];
export const DEMANDES = ['prix', 'delai', 'avance', 'conditions'];
// Ce qu'un commanditaire peut mettre sur la table, en couronnes, selon son état (avant l'aisance propre du PNJ)
export const BOURSE = { notable: 420, marchand: 220, garde: 160, pretre: 120, aubergiste: 110, artisan: 80, batelier: 70, paysan: 45, forestier: 40, herboriste: 40, habitant: 30, voyageur: 25, enfant: 0 };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const tirage = (id, k) => stableNumber(id + ':' + k);

const MODELES = new Map();
// Un modèle : { id, nom, approches, commanditaires (rôles), depuis(c) → null | origine, resolu?(offre, monde), obsolete?(offre, monde) }
// `depuis` reçoit { npc, role, m, ctx, faits, monde } et ne lit que ce que le PNJ sait ; elle rend
// { cle, raison, objectif, texte, base, urgence, jours, concurrence, conditions, consequences, nature? }.
export function registerMissionModel(M) {
  if (!M?.id || !/^[a-z][a-z0-9_]{1,40}$/.test(M.id) || typeof M.depuis !== 'function') throw Error('Modèle de mission invalide');
  if (MODELES.has(M.id)) throw Error('Modèle de mission en double : ' + M.id);
  if (!Array.isArray(M.approches) || !M.approches.length || M.approches.some((a) => !APPROCHES.includes(a))) throw Error('Approches invalides : ' + M.id);
  MODELES.set(M.id, M);
}
export const modelesMission = () => [...MODELES.keys()];

export function etatMissions(flags) { if (!flags.missions || flags.missions.v !== 1) flags.missions = { v: 1, offres: {}, payees: {} }; return flags.missions; }
export const offreOuverteDe = (state, sponsorId) => Object.values(state.offres).find((o) => o.commanditaire.id === sponsorId && OUVERTES.has(o.statut)) || null;
export const missionsActives = (state) => Object.values(state.offres).filter((o) => o.statut === 'acceptee');

// Ce que ce commanditaire peut payer : son état, son aisance, et les malheurs du lieu
export function moyensDe(npc, role, ctx = {}) { const a = Number.isFinite(npc?.aisance) ? clamp(npc.aisance / 2, .2, 2) : 1; return Math.round((BOURSE[role] ?? 30) * a * (ctx.sinistre ? .7 : 1)); }

// Fait vieillir les offres : échéance dépassée, ou le monde a réglé l'affaire sans la compagnie. Rend les effets.
export function avancer(state, monde) {
  const effets = [];
  for (const o of Object.values(state.offres)) {
    if (!OUVERTES.has(o.statut)) continue;
    const M = MODELES.get(o.modele);
    // La compagnie a fait le travail sans avoir accepté : l'affaire est réglée, le commanditaire le saura et paiera en partie
    if (o.statut === 'proposee' && M?.resolu?.(o, monde)) { o.statut = 'accomplie'; o.fin = monde.jour; o.sansAccord = true; o.du = Math.round(o.prix * .6); effets.push(...consequences(o, 'succes')); continue; }
    if (M?.obsolete?.(o, monde)) { o.statut = o.statut === 'acceptee' ? 'prise_par_autres' : 'sans_objet'; o.fin = monde.jour; continue; } // un autre groupe, ou le cours des choses
    if (monde.jour > o.echeance) {
      const engagee = o.statut === 'acceptee'; o.statut = engagee ? 'echouee' : 'expiree'; o.fin = monde.jour;
      if (engagee) effets.push(...consequences(o, 'echec'), { type: 'affinite', npc: o.commanditaire.id, delta: -.25, id: o.id + ':echec' });
    }
  }
  return effets;
}

// Le PNJ a-t-il une mission ? Seulement s'il a une raison (un fait qu'il connaît ou un besoin réel), les moyens de
// payer, et pas déjà une offre ouverte. La plupart des habitants n'en ont pas.
// La meilleure mission que ce PNJ pourrait proposer, sans rien créer (l'initiative s'en sert pour décider d'aborder)
export function candidatMission(state, c) {
  const { npc, role } = c;
  const moyens = moyensDe(npc, role, c.ctx), choix = [];
  for (const M of MODELES.values()) {
    if (M.commanditaires && !M.commanditaires.includes(role)) continue;
    let o = null; try { o = M.depuis(c); } catch { o = null; }
    if (!o?.cle) continue;
    const id = 'mission:' + M.id + ':' + o.cle;
    if (state.offres[id]) continue; // déjà proposée, prise, refusée ou finie : jamais en double
    const nature = o.nature || null, prix = nature ? 0 : Math.round(Math.min(o.base, moyens * .8));
    if (!nature && prix < 10) continue; // pas les moyens : il n'en parlera pas comme d'une offre
    choix.push({ M, o, id, prix });
  }
  if (!choix.length) return null;
  choix.sort((a, b) => b.o.urgence - a.o.urgence || a.id.localeCompare(b.id));
  return { ...choix[0], moyens };
}
export function proposer(state, c) {
  const { npc, role } = c, sponsor = npc.id;
  const ouverte = offreOuverteDe(state, sponsor); if (ouverte) return ouverte;
  const best = candidatMission(state, c); if (!best) return null;
  const { M, o, id, prix, moyens } = best, jour = c.ctx.day;
  const offre = state.offres[id] = {
    id, modele: M.id, nom: o.nom || M.nom, statut: 'proposee', jour,
    commanditaire: { id: sponsor, nom: npc.name, titre: npc.title || '', lieu: c.ctx.placeId, lieuNom: c.ctx.placeName, role },
    raison: o.raison, objectif: o.objectif || {}, texte: o.texte, approches: o.approches || M.approches,
    prix, moyens, nature: o.nature || null, avance: 0, echeance: jour + (o.jours ?? 5), urgente: o.urgence >= .75,
    conditions: o.conditions || [], consequences: o.consequences || {}, demandes: {}, connaissance: o.connaissance || null,
    // Étapes (quêtes à plusieurs temps) et voies de résolution ; rivales : missions aux intérêts contraires (même objet)
    etapes: (o.etapes || []).map((e) => ({ id: e.id, dit: e.dit, fait: false })), rivales: [],
  };
  for (const r of Object.values(state.offres)) if (r !== offre && OUVERTES.has(r.statut) && o.objet && r.objet === o.objet) { r.rivales.push(id); offre.rivales.push(r.id); }
  offre.objet = o.objet || null;
  return offre;
}

// Négociation d'un point : le commanditaire répond selon ses moyens, l'urgence, sa confiance et la réputation connue.
// Une seule fois par point : marchander deux fois la même chose ne change rien.
export function negocier(state, id, demande, { confiance = .4, reputation = 0, prudence = .5 } = {}) {
  const o = state.offres[id]; if (!o || o.statut !== 'proposee' || !DEMANDES.includes(demande)) return { issue: 'impossible' };
  if (o.demandes[demande]) return { issue: 'deja', offre: o };
  const envie = clamp(.35 + (o.urgente ? .25 : 0) + confiance * .35 + reputation * .3 - prudence * .2), r = tirage(o.id, demande);
  let issue = 'refus', detail = {};
  if (demande === 'prix') {
    if (o.nature) issue = 'refus';
    else { const vise = Math.round(o.prix * 1.3), plafond = o.moyens; if (vise <= plafond && r < envie) { issue = 'accord'; detail.avant = o.prix; o.prix = vise; } else if (o.prix < plafond && r < envie + .25) { issue = 'contre'; detail.avant = o.prix; o.prix = Math.min(plafond, Math.round(o.prix * 1.12)); } }
  } else if (demande === 'delai') {
    if (o.urgente) issue = 'refus'; else if (r < envie + .2) { issue = 'accord'; detail.avant = o.echeance; o.echeance += Math.max(2, Math.round((o.echeance - o.jour) * .5)); }
  } else if (demande === 'avance') {
    if (o.nature || confiance < .45) issue = 'refus'; else if (r < envie) { issue = 'accord'; o.avance = Math.round(o.prix * .3); }
  } else if (demande === 'conditions') {
    const libre = o.conditions.filter((k) => k.negociable); if (libre.length && r < envie + .1) { issue = 'accord'; detail.levee = libre[0].id; o.conditions = o.conditions.filter((k) => k !== libre[0]); }
  }
  o.demandes[demande] = issue;
  const effets = issue === 'refus' && confiance < .35 ? [{ type: 'affinite', npc: o.commanditaire.id, delta: -.05, id: o.id + ':agace:' + demande }] : [];
  return { issue, offre: o, detail, effets };
}

export function accepter(state, id, jour) {
  const o = state.offres[id]; if (!o || o.statut !== 'proposee') return { ok: false, effets: [] };
  o.statut = 'acceptee'; o.accepte = jour;
  const effets = o.avance > 0 ? [{ type: 'or', montant: o.avance, id: o.id + ':avance' }] : [];
  return { ok: true, offre: o, effets };
}
export function refuser(state, id, jour) { const o = state.offres[id]; if (!o || o.statut !== 'proposee') return false; o.statut = 'refusee'; o.fin = jour; return true; }
export function renoncer(state, id, jour) {
  const o = state.offres[id]; if (!o || o.statut !== 'acceptee') return { ok: false, effets: [] };
  o.statut = 'echouee'; o.fin = jour;
  return { ok: true, effets: [...consequences(o, 'echec'), { type: 'affinite', npc: o.commanditaire.id, delta: -.2, id: o.id + ':renonce' }] };
}
// Rendre compte au commanditaire : le résolveur du modèle lit le monde ; payé une seule fois
export function rendreCompte(state, id, monde) {
  const o = state.offres[id]; if (!o || o.statut !== 'acceptee') return { ok: false, effets: [] };
  const M = MODELES.get(o.modele); if (!M?.resolu?.(o, monde)) return { ok: false, effets: [], encore: true };
  o.statut = 'accomplie'; o.fin = monde.jour;
  const effets = [];
  const part = M.part?.(o, monde) ?? 1, du = Math.max(0, Math.round(o.prix * part) - o.avance); o.paye = du; // part : travail partagé (une patrouille appelée…)
  if (!state.payees[o.id]) { state.payees[o.id] = monde.jour; if (du > 0) effets.push({ type: 'or', montant: du, id: o.id + ':solde' }); if (o.nature) effets.push({ type: 'objet', objet: o.nature, id: o.id + ':nature' }); }
  effets.push(...consequences(o, 'succes'), { type: 'affinite', npc: o.commanditaire.id, delta: .3, id: o.id + ':merci' });
  return { ok: true, offre: o, effets };
}
// Conséquences déclarées par le modèle : { succes: [effets], echec: [effets] } ; chaque effet a un identifiant stable
// Chaque issue laisse aussi un souvenir au commanditaire (memoire.js) : une affaire réglée, ou pas
const SOUVENIR_ISSUE = { succes: 'mission_accomplie', echec: 'mission_echouee' };
function consequences(o, cas) { return [...(o.consequences[cas] || []).map((e, i) => ({ ...e, id: o.id + ':' + cas + ':' + i })), ...(SOUVENIR_ISSUE[cas] && o.commanditaire?.id ? [{ type: 'souvenir', npc: o.commanditaire.id, evenement: SOUVENIR_ISSUE[cas], ref: o.id, id: o.id + ':' + cas + ':souvenir' }] : [])]; }

// Applique des effets par les gestionnaires concernés. `appliquer` : { or(n), objet(id), affinite(npc, d), reputation(acte), economie(effet), souvenir(e), rupture(e) }.
// Idempotent : un effet déjà appliqué (même identifiant) ne l'est plus.
export function appliquerEffets(state, effets, appliquer) {
  state.appliques ??= {}; let n = 0;
  for (const e of effets || []) {
    if (!e?.id || state.appliques[e.id]) continue;
    const f = { or: () => appliquer.or?.(e.montant), objet: () => appliquer.objet?.(e.objet), affinite: () => appliquer.affinite?.(e.npc, e.delta), reputation: () => appliquer.reputation?.(e), economie: () => appliquer.economie?.(e), securite: () => appliquer.securite?.(e), dette: () => appliquer.dette?.(e), souvenir: () => appliquer.souvenir?.(e), rupture: () => appliquer.rupture?.(e) }[e.type];
    if (!f) continue; f(); state.appliques[e.id] = 1; n++;
  }
  const cles = Object.keys(state.appliques); if (cles.length > 600) for (const k of cles.slice(0, cles.length - 600)) delete state.appliques[k];
  return n;
}

// Mission connue d'un PNJ qui n'en est pas le commanditaire : s'il connaît ce dernier (même lieu, contact), il l'oriente
export function missionDeConnaissance(state, npc, contacts, placeId) {
  const ids = new Set((contacts || []).map((c) => c.id));
  return Object.values(state.offres).find((o) => o.statut === 'proposee' && o.commanditaire.lieu === placeId && o.commanditaire.id !== npc.id && ids.has(o.commanditaire.id)) || null;
}

// Le commanditaire paie ce qu'il doit pour un travail fait sans accord (une fois)
export function solderSansAccord(state, id, jour) {
  const o = state.offres[id]; if (!o?.sansAccord || state.payees[o.id]) return { ok: false, effets: [] };
  state.payees[o.id] = jour; const effets = [];
  if (o.du > 0) effets.push({ type: 'or', montant: o.du, id: o.id + ':du' });
  effets.push({ type: 'affinite', npc: o.commanditaire.id, delta: .25, id: o.id + ':merci' });
  return { ok: true, offre: o, effets };
}
// Une étape faite (par un acte de dialogue d'un tiers, ou constatée dans le monde)
export function franchirEtape(state, id, etape, jour) { const o = state.offres[id], e = o?.etapes?.find((x) => x.id === etape); if (!e || e.fait || o.statut !== 'acceptee') return false; e.fait = jour; return true; }
export const etapeFaite = (o, id) => !!o?.etapes?.find((x) => x.id === id)?.fait;
// Actes qu'un tiers (pas le commanditaire) peut offrir pour une mission en cours : un indicateur, un intermédiaire…
export function actesTiers(state, c) {
  const out = [];
  for (const o of missionsActives(state)) { const M = MODELES.get(o.modele); for (const a of M?.tiers?.(o, c) || []) out.push({ ...a, mission: o.id }); }
  return out.slice(0, 2);
}
export function acteTiers(state, c, id, acte) {
  const o = state.offres[id], M = o && MODELES.get(o.modele); if (!M?.acteTiers || o.statut !== 'acceptee') return null;
  return M.acteTiers(o, c, acte, { franchir: (e) => franchirEtape(state, id, e, c.ctx.day) });
}
// Prime pour un acte spontané (sans mission) : une fois par acte, dans la limite des moyens
export function prime(state, cle, montant, npcId) { state.primes ??= {}; if (state.primes[cle]) return []; state.primes[cle] = 1; return montant > 0 ? [{ type: 'or', montant, id: 'prime:' + cle }, { type: 'affinite', npc: npcId, delta: .2, id: 'prime:' + cle + ':merci' }] : []; }

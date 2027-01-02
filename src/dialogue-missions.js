// Actes de dialogue des missions : solliciter, négocier (prix, délai, avance, conditions), accepter, refuser,
// rendre compte, renoncer. Ce module ne fait que relier la conversation au gestionnaire des missions et à la
// politique : chaque texte dit ce que le gestionnaire a décidé, rien de plus. Les effets (or, réputation, affinité,
// économie) sont appliqués par les gestionnaires concernés, une seule fois chacun.
import { etatMissions, avancer, proposer, negocier, accepter, refuser, renoncer, rendreCompte, offreOuverteDe, missionDeConnaissance, appliquerEffets, DEMANDES, solderSansAccord, actesTiers, acteTiers, OUVERTES } from './missions.js';
import './missions-modeles.js';
import { etatPolitique, inscrire, entite, reputationConnue } from './politique.js';
import { getMemory, profession, skillFor, confiance, stateOf } from './dialogues.js';
import { ajuster, retenir, transmettre, relation } from './memoire.js';
import { horizon } from './dialogue-horizon.js';
import { enPenurie, voisinAbondant, livraisonConvenue, GOODS } from './economie-province.js';
import { convoiExpose, sortDuConvoi, primeEscorte } from './transport.js';
function decrireConvoi(econ, cv) { if (!cv) return null; const nom = (id) => econ.settlements.find((t) => t.id === id)?.nom || id, c = econ.convoys.find((q) => q.id === cv.id), prix = econ.settlements.find((t) => t.id === cv.vers)?.prix?.[cv.bien] ?? GOODS[cv.bien].base; return { ...cv, deNom: nom(cv.de), versNom: nom(cv.vers), bienNom: GOODS[cv.bien].nom.toLowerCase(), prime: primeEscorte(c, prix), attaque: c?.attaque != null }; }

const q = (s) => '« ' + s + ' »';
export const LIBELLES = { accepter: 'Accepter la mission', negocier: 'Négocier…', refuser: 'Refuser', compte: 'Rendre compte', renoncer: 'Renoncer à la mission', prix: 'Demander davantage', delai: 'Demander plus de temps', avance: 'Demander une avance', conditions: 'Discuter des conditions' };
const APPROCHE = { combat: 'par les armes', enquete: 'en enquêtant', negociation: 'en négociant', infiltration: 'en s’infiltrant', diplomatie: 'par la diplomatie' };

// Le monde tel que les missions le lisent : uniquement des lectures des gestionnaires (simulation, économie, journal)
export function mondeMissions({ jour, sim = null, econ = null, flags = {}, x = null, z = null }) {
  return {
    jour, x, z, nouvelles: sim?.dialogueNews ?? null,
    bande: (id) => { const p = sim?.spots?.find((s) => s.id === id); if (!p) return null; return { fini: !(p.pop > 0) || !['actif', undefined].includes(p.status), coups: flags.coupsContre?.[id] || 0, faction: p.faction }; },
    abondance: (id) => voisinAbondant(econ, id),
    penurie: (id) => enPenurie(econ, id),
    arrivee: (id) => flags.arrivees?.[id],
    mort: (pid) => Object.values(flags.dyn?.lieux || {}).some((reg) => !!reg?.morts?.[pid]), // registres des dynasties : une promesse faite à un mort devient impossible
    /* convois réels de l'économie (transport.js) : celui qu'un marchand du lieu voudrait voir escorté, son sort, et le dernier jour où la compagnie marchait avec lui */
    convoiExpose: (lieu) => decrireConvoi(econ, convoiExpose(econ, lieu, (seg) => { const e = econ?.edges?.find((x) => x.id === seg); return e ? Math.min(.95, (e.risk || 0) + (e.manualRisk || 0)) : 0; })),
    convoiEnRoute: (id) => { const c = econ?.convoys?.find((q) => q.id === id && q.status === 'route'); if (!c) return null; const e = econ.edges?.find((x) => x.id === c.path?.[c.index]?.id); return decrireConvoi(econ, { id: c.id, de: c.from, vers: c.to, bien: c.good, lots: c.qty, risque: Math.max(e ? (e.risk || 0) + (e.manualRisk || 0) : 0, c.attaque != null ? .5 : 0), etapes: Math.max(1, (c.path?.length || 1) - (c.index || 0)) }); },
    convoi: (id) => sortDuConvoi(econ, id),
    escorte: (id) => flags.escortes?.[id] ?? null,
  };
}

function contexte(flags, npc, ctx, monde) {
  const role = profession(npc), { m } = getMemory(flags.dialogues ?? (flags.dialogues = { v: 1, npcs: {}, heard: [], serial: 0 }), npc, ctx);
  return { npc, role, m, ctx, monde, skill: (t) => skillFor(npc, t) };
}
const prixDit = (o) => o.nature ? 'Je n’ai pas d’argent, mais je vous donnerai ' + o.nature + '.' : 'Je peux offrir ' + o.prix + ' couronnes' + (o.avance ? ', dont ' + o.avance + ' d’avance' : '') + '.';
const delaiDit = (o, jour) => { const j = o.echeance - jour; return j <= 0 ? 'C’est pour aujourd’hui.' : 'Il faudrait que ce soit fait d’ici ' + j + ' jour' + (j > 1 ? 's' : '') + '.'; };
export function texteOffre(o, jour) {
  const voies = o.approches.slice(0, 3).map((a) => APPROCHE[a]).filter(Boolean);
  return q(o.texte + ' ' + prixDit(o) + ' ' + delaiDit(o, jour) + (o.conditions.length ? ' Une chose : ' + o.conditions.map((c) => c.dit.toLowerCase()).join(' ; ') + '.' : '')) + (voies.length > 1 ? ' (On peut s’y prendre ' + voies.slice(0, -1).join(', ') + ' ou ' + voies.at(-1) + '.)' : '');
}

// Applique des effets par les gestionnaires concernés ; `jeu` : { or(n), objet(id), econ, lieuXZ(id) }
export function appliquer(flags, effets, jeu, ctx, npc) {
  const pol = etatPolitique(flags), st = etatMissions(flags);
  return appliquerEffets(st, effets, {
    or: (n) => jeu.or?.(n),
    objet: (id) => jeu.objet?.(id),
    affinite: (id, d) => ajuster(stateOf(flags), id === npc?.id ? npc : id, d, ctx.day), // le registre des relations (memoire.js) ; la mémoire de conversation en reçoit la valeur
    // Un souvenir (référentiel EVENEMENTS) : retenu par le PNJ concerné, puis répété à ses proches par ouï-dire
    souvenir: (e) => { const D = stateOf(flags), qui = e.npc === npc?.id ? npc : (ctx.roster || []).find((n) => n.id === e.npc) || e.npc; retenir(D, qui, e.evenement, { jour: ctx.day, ref: e.ref });
      if (typeof qui === 'object') transmettre(D, qui, e.evenement, { jour: ctx.day, roster: ctx.roster || [], role: profession(qui), ref: e.ref }); },
    rupture: (e) => { const r = relation(stateOf(flags), e.npc, ctx.day); if (r && r.rupture == null) { r.rupture = ctx.day; r.ruptureRef = e.ref; } }, // mensonge grave : plus d'acte social avec lui avant réparation
    reputation: (e) => { const p = jeu.lieuXZ?.(e.ref) || {}; inscrire(pol, { id: e.id, entite: entite(e.niveau, e.ref), delta: e.delta, jour: ctx.day, x: p.x ?? null, z: p.z ?? null, lieu: ['village', 'ville'].includes(e.niveau) ? e.ref : ctx.placeId, raison: e.raison }); },
    economie: (e) => { if (e.action === 'livraison') livraisonConvenue(jeu.econ, e.de, e.vers, e.bien, e.qte); },
    securite: (e) => jeu.securite?.(e), // une patrouille demandée : la simulation la fait venir (patrolReport)
    dette: (e) => { const S = (flags.social ??= { v: 1, mensonges: [], promesses: [], parjures: 0 }); (S.dettes ??= {})[e.npc] = (S.dettes[e.npc] || 0) + e.montant; },
  });
}

// « Avez-vous du travail pour nous ? » — le commanditaire propose (ou rappelle) sa mission ; sinon on oriente vers
// celui qui en a une, si on le connaît ; sinon on n'invente rien et le dialogue garde sa réponse ordinaire.
export function solliciter(flags, npc, ctx, monde, { contacts = [], jeu = {} } = {}) {
  const st = etatMissions(flags), c = contexte(flags, npc, ctx, monde);
  appliquer(flags, avancer(st, monde), jeu, ctx, npc);
  const fin = Object.values(st.offres).find((o) => o.commanditaire.id === npc.id && ['prise_par_autres', 'echouee', 'sans_objet'].includes(o.statut) && o.fin != null && !o.dite);
  if (fin) { fin.dite = true; return { action: 'franc', mission: null, text: q({ prise_par_autres: 'L’affaire est réglée : d’autres s’en sont chargés avant vous.', echouee: 'Le délai est passé. Je ne compte plus sur vous pour cette affaire.', sans_objet: 'Finalement, je n’ai plus besoin de vous : les choses se sont arrangées.' }[fin.statut]) }; }
  // Travail fait sans accord : le commanditaire paie ce qu'il doit, une fois
  const fait = Object.values(st.offres).find((x) => x.commanditaire.id === npc.id && x.sansAccord && !st.payees[x.id]);
  if (fait) { const r = solderSansAccord(st, fait.id, ctx.day); appliquer(flags, r.effets, jeu, ctx, npc); return { action: 'franc', mission: null, text: q('On m’a dit que c’est vous qui avez réglé cette affaire, sans même que je vous le demande. ' + (fait.du ? 'Voici ' + fait.du + ' couronnes : c’est la moindre des choses.' : 'Merci.')) }; }
  const o = proposer(st, c);
  if (o?.statut === 'acceptee') return { action: 'franc', mission: o.id, text: q('Alors, cette affaire ? ' + delaiDit(o, ctx.day)) };
  if (o) return { action: 'franc', mission: o.id, text: texteOffre(o, ctx.day) };
  const autre = missionDeConnaissance(st, npc, contacts, ctx.placeId);
  if (autre) return { action: 'prudent', mission: null, text: q('Moi, non. Mais ' + autre.commanditaire.nom + (autre.commanditaire.titre ? ', ' + autre.commanditaire.titre.toLowerCase() + ',' : '') + ' cherche des gens : ' + autre.raison.charAt(0).toLowerCase() + autre.raison.slice(1)) };
  return null;
}

// Les choix d'une mission (3 au plus), pour garder 3 à 5 choix en tout
export function choixMission(flags, id, menu = 'main') {
  const o = etatMissions(flags).offres[id]; if (!o) return [];
  if (o.statut === 'proposee' && menu === 'nego') return DEMANDES.filter((d) => !o.demandes[d] && (d !== 'conditions' || o.conditions.some((k) => k.negociable)) && !(o.nature && ['prix', 'avance'].includes(d))).map((d) => ({ id: d, label: LIBELLES[d] }));
  if (o.statut === 'proposee') return [{ id: 'accepter', label: LIBELLES.accepter }, ...(DEMANDES.some((d) => !o.demandes[d]) ? [{ id: 'negocier', label: LIBELLES.negocier }] : []), { id: 'refuser', label: LIBELLES.refuser }];
  if (o.statut === 'acceptee') return [{ id: 'compte', label: LIBELLES.compte }, { id: 'renoncer', label: LIBELLES.renoncer }];
  return [];
}

// Un acte sur la mission ; rend le texte du commanditaire (ce que le gestionnaire a décidé)
export function acteMission(flags, npc, ctx, monde, id, acte, jeu = {}) {
  const st = etatMissions(flags), o = st.offres[id]; if (!o) return { text: q('De quoi parlez-vous ?') };
  const { m } = getMemory(flags.dialogues, npc, ctx), pol = flags.politique || { actes: [] };
  const H = horizon(npc, profession(npc)).km, rep = reputationConnue(pol, { x: monde.x ?? null, z: monde.z ?? null, jour: ctx.day, horizonKm: H, lieu: ctx.placeId, nouvelles: monde.nouvelles ?? null }, entite('village', ctx.placeId)).valeur;
  if (DEMANDES.includes(acte)) {
    const r = negocier(st, id, acte, { confiance: confiance(m), reputation: rep, prudence: m.personality?.caution ?? .5 });
    appliquer(flags, r.effets, jeu, ctx, npc);
    const T = {
      prix: { accord: 'Soit, ' + o.prix + ' couronnes. Mais pas un sou de plus.', contre: 'Je ne peux pas aller jusque-là. Disons ' + o.prix + ' couronnes.', refus: o.nature ? 'Je n’ai rien d’autre à offrir.' : 'C’est mon dernier mot : ' + o.prix + ' couronnes.' },
      delai: { accord: 'Bon. ' + delaiDit(o, ctx.day), refus: o.urgente ? 'Impossible : il faut que ce soit fait vite.' : 'Non, le temps presse aussi pour moi.' },
      avance: { accord: 'Voici ' + o.avance + ' couronnes d’avance, quand vous accepterez. Le reste à votre retour.', refus: 'Je ne paie qu’une fois le travail fait. Je ne vous connais pas assez.' },
      conditions: { accord: 'Faites comme vous l’entendez sur ce point.', refus: 'Non, j’y tiens.' },
    }[acte];
    return { text: q(T[r.issue] || T.refus), issue: r.issue, menu: 'nego' };
  }
  if (acte === 'accepter') { const r = accepter(st, id, ctx.day); appliquer(flags, r.effets, jeu, ctx, npc); return { text: q('Marché conclu. ' + (o.avance ? 'Voici votre avance. ' : '') + 'Revenez me voir quand ce sera fait.'), accepte: r.ok }; }
  if (acte === 'refuser') { refuser(st, id, ctx.day); return { text: q('Tant pis. Je trouverai quelqu’un d’autre.') }; }
  if (acte === 'renoncer') { const r = renoncer(st, id, ctx.day); appliquer(flags, r.effets, jeu, ctx, npc); return { text: q('Je vois. J’aurais préféré le savoir plus tôt.') }; }
  if (acte === 'compte') {
    const r = rendreCompte(st, id, monde);
    if (!r.ok) return { text: q('Ce n’est pas encore fait, à ce que je sais. ' + delaiDit(o, ctx.day)) };
    appliquer(flags, r.effets, jeu, ctx, npc);
    return { text: q('C’est donc fait ! ' + (o.nature ? 'Voici ' + o.nature + ', comme promis.' : 'Voici ' + (o.prix - o.avance) + ' couronnes, comme convenu.') + ' On s’en souviendra, ici.'), fini: true };
  }
  return { text: q('Hm ?') };
}
export { offreOuverteDe, etatMissions };

// Actes de tiers pour une mission en cours (un indicateur, un intermédiaire) : au plus deux choix
export function choixTiers(flags, npc, ctx, monde, bourse = 0) { return actesTiers(etatMissions(flags), { ...contexte(flags, npc, ctx, monde), bourse }).map((a) => ({ id: a.mission + '|' + a.id, label: a.label })); }
export function acteDeTiers(flags, npc, ctx, monde, cle, jeu = {}, bourse = 0) {
  const [id, acte] = String(cle).split('|'), st = etatMissions(flags), r = acteTiers(st, { ...contexte(flags, npc, ctx, monde), bourse }, id, acte);
  if (!r) return { text: q('Je ne vois pas de quoi vous parlez.') };
  const effets = [...(r.effets || [])];
  // Intérêts contraires : les commanditaires des missions rivales l'apprennent et le prennent mal
  if (r.rivalite) for (const rid of st.offres[id]?.rivales || []) { const x = st.offres[rid]; if (x && OUVERTES.has(x.statut)) effets.push({ type: 'affinite', npc: x.commanditaire.id, delta: -.2, id: id + ':rival:' + rid }); }
  appliquer(flags, effets, jeu, ctx, npc);
  return { text: q(r.text) };
}
// Un acte de la compagnie sans mission (une bande détruite…) : il entre dans la réputation, part par le réseau des
// nouvelles, et les missions qui le visaient se règlent d'elles-mêmes (le commanditaire paiera en partie).
export function acteSpontane(flags, a, jeu = {}) {
  if (a?.type !== 'bande_detruite' || !a.spot) return false;
  const pol = etatPolitique(flags), p = jeu.lieuXZ?.(a.lieu) || {};
  return inscrire(pol, { id: 'spont:bande:' + a.spot, entite: entite('village', a.lieu), delta: .12, jour: a.jour, x: p.x ?? null, z: p.z ?? null, lieu: a.lieu, spontane: true, raison: 'a détruit une bande de ' + (a.faction === 'brigands' ? 'brigands' : 'pillards') + ' qui menaçait le bourg' });
}

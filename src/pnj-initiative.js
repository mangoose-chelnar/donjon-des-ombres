// Caractère, objectifs et initiative des PNJ. Rien n'est simulé pour la population entière : tout se calcule à la
// demande, pour les quelques habitants matérialisés près de la compagnie, à partir de ce qui existe déjà — personnalité
// de la mémoire de dialogue, hardiesse et horizon, métier, aisance, faits connus (contrat de faits), missions, actes
// de la compagnie et leur réputation. L'initiative ne décide de rien dans le monde : elle choisit si un PNJ a une
// raison d'aborder la compagnie, et ce qu'il lui dit ; les suites (mission, prime…) passent par les gestionnaires.
import { getMemory, profession, skillFor, confiance } from './dialogues.js';
import { hardiesse, stableNumber } from './dialogue-horizon.js';
import { etatMissions, candidatMission, OUVERTES, prime } from './missions.js';
import { faitsSurs } from './missions-modeles.js';
import { actesConnus } from './politique.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const TYPES_INITIATIVE = ['avertissement', 'demande_aide', 'reconnaissance', 'menace', 'proposition_commerciale', 'mission'];
export const DELAI_PNJ = 3; // jours avant qu'un même PNJ revienne vers la compagnie pour la même raison

// Le caractère : traits stables (personnalité de la mémoire, hardiesse, métier) et objectifs du moment (situation réelle)
export function caractere(npc, m, c) {
  const P = m?.personality || {}, role = c.role || profession(npc), h = hardiesse(npc), r = (k) => stableNumber((npc.id || npc.name) + ':' + k);
  const traits = { sociable: P.social ?? .5, honnete: P.honesty ?? .6, prudent: P.caution ?? .5, hardi: h,
    ambitieux: clamp(.2 + r('ambition') * .5 + (['marchand', 'notable'].includes(role) ? .25 : 0)), rancunier: clamp(.15 + r('rancune') * .6) };
  const f = (pred) => faitsSurs(c, pred)[0] || null, ici = c.ctx?.placeId, O = [];
  const pillage = f((x) => x.ref.type === 'defense' && x.ref.etat === 'pillee'), menace = f((x) => x.topic === 'securite' && (x.urgency ?? 0) >= .7), disette = f((x) => x.ref.type === 'marche' && x.ref.penurie);
  if (disette && (npc.aisance ?? 1) <= 1) O.push({ id: 'nourrir_les_siens', poids: .8, fait: disette.id });
  if (role === 'garde' && (pillage || menace)) O.push({ id: 'proteger_le_bourg', poids: .9, fait: (pillage || menace).id });
  if (pillage && ['paysan', 'artisan', 'marchand', 'aubergiste'].includes(role) && traits.hardi > .45) O.push({ id: 'obtenir_reparation', poids: .5 + traits.rancunier * .3, fait: pillage.id });
  if (role === 'marchand') O.push({ id: 'faire_affaire', poids: .45 + traits.ambitieux * .4 + (disette ? .1 : 0) });
  if (traits.honnete < .4) O.push({ id: 'garder_ses_secrets', poids: .4 });
  return { role, traits, objectifs: O.sort((a, b) => b.poids - a.poids), ici };
}

// Une raison d'aborder la compagnie ? Rend la meilleure (ou null). c : { npc, role, m, ctx, monde, skill, flags }
export function initiativeDe(flags, npc, c) {
  const m = c.m, j = c.ctx.day, deja = (m.initiatives ??= {}), recent = (k) => deja[k] != null && j - deja[k] < DELAI_PNJ;
  const K = caractere(npc, m, c), T = K.traits, aff = m.affinity || 0, conf = confiance(m), st = etatMissions(flags), out = [];
  // Avertissement : un danger sûr et pressant ; il faut être sociable, ou bien disposé envers la compagnie
  const danger = faitsSurs(c, (f) => f.topic === 'securite' && (f.urgency ?? 0) >= .7 && (f.secret ?? 0) < .3)[0];
  if (danger && !deja['avert:' + danger.id] && (T.sociable > .45 || aff > .1)) out.push({ type: 'avertissement', score: .55 + (danger.urgency ?? .7) * .3 + T.sociable * .1, cle: 'avert:' + danger.id, fait: danger.id, text: 'Attendez ! ' + danger.short + ' Soyez sur vos gardes.' });
  // Demande d'aide ou mission : seulement si le gestionnaire des missions a vraiment quelque chose (sans rien créer)
  const ouverte = Object.values(st.offres).find((o) => o.commanditaire.id === npc.id && OUVERTES.has(o.statut));
  const cand = !ouverte && candidatMission(st, c);
  if (cand && !recent('mission')) { const urgent = cand.o.urgence >= .75; out.push({ type: urgent ? 'demande_aide' : 'mission', score: urgent ? .92 : .45 + T.ambitieux * .2, cle: 'mission', text: urgent ? 'Vous ! Vous avez l’air de savoir vous battre. J’ai besoin d’aide, et vite.' : 'Vous cherchez du travail ? J’aurais peut-être quelque chose pour vous.', suite: 'mission' }); }
  // Reconnaissance : un acte de la compagnie qui a servi son lieu, connu de lui ; une garde ou un notable verse une prime
  const ou = { x: c.monde?.x ?? null, z: c.monde?.z ?? null, jour: j, horizonKm: 10, lieu: c.ctx.placeId, nouvelles: c.monde?.nouvelles ?? null };
  const acte = actesConnus(flags.politique, ou).find((a) => a.delta > 0 && a.entite === 'village:' + c.ctx.placeId && !deja['merci:' + a.id]);
  if (acte) { const paie = ['garde', 'notable'].includes(K.role) && acte.spontane; out.push({ type: 'reconnaissance', score: .6 + aff * .2 + T.sociable * .1, cle: 'merci:' + acte.id, acte: acte.id, text: 'C’est vous, la compagnie qui ' + acte.raison + ' ? Merci. ' + (paie ? 'Le bourg vous doit bien une récompense.' : 'On ne l’oubliera pas.'), prime: paie ? { cle: acte.id, montant: Math.min(40, Math.round(20 + acte.delta * 100)) } : null }); }
  // Menace : la compagnie a fait du tort ici (réputation, mission manquée chez lui) et il ne craint pas grand-chose
  const tort = actesConnus(flags.politique, ou).find((a) => a.delta < 0 && a.entite === 'village:' + c.ctx.placeId), manque = Object.values(st.offres).find((o) => o.commanditaire.id === npc.id && o.statut === 'echouee');
  const dupe = (flags.social?.mensonges || []).find((x) => x.npc === npc.id && x.decouvert), menace = flags.social?.menaces?.[npc.id]; // tenu hors de la mémoire du PNJ, bornée
  if (dupe && !recent('menace') && aff <= 0) out.push({ type: 'menace', score: .7 + T.rancunier * .2, cle: 'menace', text: 'Menteurs ! ' + (dupe.paye ? 'Rendez-moi mes ' + dupe.paye + ' couronnes, ou toute la contrée saura qui vous êtes.' : 'Je sais maintenant ce que valent vos paroles.') });
  else if ((tort || manque || (menace != null && j - menace < 10)) && !recent('menace') && T.prudent < .45 && T.hardi > .5 && aff <= 0) out.push({ type: 'menace', score: .5 + T.rancunier * .3, cle: 'menace', text: manque ? 'Vous avez du culot de revenir. Vous m’aviez donné votre parole.' : menace != null ? 'Je n’ai pas oublié vos menaces. Ici, on se serre les coudes.' : 'On sait ce que vous avez fait. Ne traînez pas ici.' });
  // Proposition commerciale : un marchand quand le marché est bien fourni (économie réelle), à des clients qui ont de quoi
  const marche = faitsSurs(c, (f) => f.ref.type === 'marche' && !f.ref.penurie)[0];
  if (K.role === 'marchand' && marche && (c.bourse ?? 0) >= 20 && !recent('commerce') && T.sociable > .35) out.push({ type: 'proposition_commerciale', score: .35 + T.ambitieux * .3, cle: 'commerce', text: 'Les étals sont bien garnis en ce moment, et mes prix sont honnêtes. Venez voir, avant les autres.' });
  if (!out.length) return null;
  out.sort((a, b) => b.score - a.score || a.type.localeCompare(b.type));
  return { ...out[0], npc: npc.id, nom: npc.name, objectifs: K.objectifs.map((o) => o.id) };
}

// Parmi les PNJ proches (déjà matérialisés), au plus un aborde la compagnie, au plus une fois par lieu et par jour
export function choisirInitiative(flags, candidats, ctxDe) {
  const I = (flags.initiatives ??= {}), jour = candidats[0] && ctxDe(candidats[0]).ctx.day;
  const L = []; for (const n of candidats.slice(0, 8)) { const c = ctxDe(n); if (I[c.ctx.placeId] === c.ctx.day) return null; const r = initiativeDe(flags, n, c); if (r) L.push({ r, n, c }); }
  if (!L.length) return null;
  L.sort((a, b) => b.r.score - a.r.score); const best = L[0];
  I[best.c.ctx.placeId] = jour; best.c.m.initiatives[best.r.cle] = jour;
  return { ...best.r, pnj: best.n };
}
// Effets d'une initiative quand la compagnie lui répond (prime d'une reconnaissance)
export function effetsInitiative(flags, r) { return r?.prime ? prime(etatMissions(flags), r.prime.cle, r.prime.montant, r.npc) : []; }
export { getMemory, skillFor };

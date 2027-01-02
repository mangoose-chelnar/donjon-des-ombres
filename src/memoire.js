// Mémoire des relations (B03) : ce qu'un PNJ retient de la compagnie, personne par personne, au-delà de la conversation.
// Registre sérialisé dans l'état des dialogues (flags.dialogues.relations), clé = identifiant permanent de la personne
// (pid des dynasties, ou identifiant stable du PNJ) : il survit au déménagement, au changement de métier, au mariage,
// au vieillissement, à la faction, à la sauvegarde, et à l'éviction de la mémoire de conversation (bornée à 1200).
// Seules les personnes rencontrées sont suivies : rien n'est simulé pour la population entière.
// Propriétaires (sans doublon) : l'affinité est tenue ici (la mémoire de conversation en garde une copie de lecture) ;
// les cinq autres dimensions se lisent dans les souvenirs ; les promesses, mensonges et dettes d'argent de la compagnie
// restent dans social.js, les missions dans missions.js, la réputation publique dans politique.js. Ce module les lit
// (pour ne jamais oublier ce qui n'est pas réglé), il ne les modifie pas.
import { stableNumber } from './dialogue-horizon.js';
import { contactsOf } from './dialogue-social.js';

const clamp = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
export const DIMENSIONS = ['affinite', 'confiance', 'respect', 'crainte', 'gratitude', 'rancune'];
// Quatre niveaux : la conversation en cours (mémoire de conversation : questions posées, réponses données, remise à zéro
// chaque jour), puis des souvenirs courts, moyens ou durables selon leur importance et le caractère du PNJ.
export const NIVEAUX = { immediate: { de: 0, a: 0 }, courte: { de: 1, a: 7 }, moyenne: { de: 7, a: 90 }, durable: { de: 90, a: Infinity } };
// Référentiel des événements mémorables. poids : importance (0 à 1) ; dims : ce qu'ils pèsent sur les cinq dimensions
// lues dans les souvenirs (l'affinité garde les effets déjà réglés par les actes) ; dit : le résumé dans la bouche du PNJ ;
// faveur : ce que le PNJ doit ensuite à la compagnie ; su : la version qui circule chez ses proches ; confidentiel : ne circule pas.
export const EVENEMENTS = {
  rencontre: { poids: .08, dims: {}, dit: 'nous nous sommes déjà parlé' },
  aide: { poids: .45, dims: { gratitude: .4, confiance: .1 }, dit: 'vous m’avez aidé quand il manquait des vivres', faveur: 'moral', su: 'aide_sue' },
  signalement: { poids: .25, dims: { gratitude: .15, respect: .05 }, dit: 'vous nous avez prévenus d’un danger' },
  mission_accomplie: { poids: .6, dims: { gratitude: .35, respect: .25, confiance: .15 }, dit: 'vous avez réglé l’affaire que je vous avais confiée', faveur: 'reconnaissance', su: 'service_su' },
  mission_echouee: { poids: .5, dims: { confiance: -.2, rancune: .15 }, dit: 'vous n’avez pas réglé l’affaire convenue' },
  promesse_tenue: { poids: .55, dims: { confiance: .3, respect: .15 }, dit: 'vous avez tenu parole' },
  promesse_partielle: { poids: .45, dims: { confiance: -.05 }, dit: 'vous avez tenu parole, mais en retard' },
  promesse_rompue: { poids: .75, dims: { confiance: -.45, rancune: .35 }, dit: 'vous n’avez pas tenu parole', su: 'parole_rompue_sue' },
  delai_accorde: { poids: .3, dims: { confiance: -.05 }, dit: 'je vous ai accordé un délai' },
  reparation: { poids: .5, dims: { rancune: -.15, respect: .05 }, dit: 'vous avez dédommagé, sans que j’oublie' }, // le tort reste en mémoire : méfiance et rancune s'atténuent, ne s'effacent pas
  mensonge_decouvert: { poids: .8, dims: { confiance: -.55, rancune: .3, respect: -.15 }, dit: 'vous m’avez menti', su: 'mensonge_su' },
  aveu: { poids: .5, dims: { confiance: -.15, respect: .1, rancune: .05 }, dit: 'vous avez reconnu m’avoir menti' },
  menace: { poids: .6, dims: { crainte: .4, rancune: .2, respect: -.05 }, dit: 'vous m’avez menacé', su: 'menace_sue' },
  pot_de_vin: { poids: .35, dims: { respect: -.15 }, dit: 'vous avez voulu m’acheter', confidentiel: true },
  dette_remboursee: { poids: .5, dims: { confiance: .25, respect: .1, rancune: -.2 }, dit: 'vous avez payé ce que vous deviez' },
  faveur_rendue: { poids: .3, dims: { gratitude: -.25 }, dit: 'je vous ai rendu service à mon tour' },
  presentation: { poids: .3, dims: { confiance: .1 }, dit: 'on vous a recommandé à moi' },
  rupture: { poids: .6, dims: { rancune: .3, respect: -.1 }, dit: 'notre dernière conversation a mal fini' },
  // Par ouï-dire (transmis par les proches) : plus faibles, jamais retransmis
  aide_sue: { poids: .25, dims: { gratitude: .1 }, dit: 'on m’a dit que vous aviez aidé quelqu’un d’ici', ouiDire: true },
  service_su: { poids: .3, dims: { respect: .15 }, dit: 'on m’a dit que vous aviez rendu service à quelqu’un d’ici', ouiDire: true },
  parole_rompue_sue: { poids: .35, dims: { confiance: -.2 }, dit: 'on m’a dit que vous n’aviez pas tenu parole à quelqu’un d’ici', ouiDire: true },
  mensonge_su: { poids: .4, dims: { confiance: -.25 }, dit: 'on m’a dit que vous aviez menti à quelqu’un d’ici', ouiDire: true },
  menace_sue: { poids: .35, dims: { crainte: .15, rancune: .05 }, dit: 'on m’a dit que vous aviez menacé quelqu’un d’ici', ouiDire: true },
};
export const TYPES_FAVEUR = ['argent', 'service', 'reconnaissance', 'moral', 'politique', 'faveur'];
// Les porteurs : qui répète quoi à combien de proches, et en combien de jours (jamais le jour même). Au-delà du
// voisinage, la réputation publique (politique.js) voyage avec les nouvelles, à sa vitesse.
export const PORTEURS = { famille: { delai: 1 }, aubergiste: { portee: 5, delai: 1 }, marchand: { portee: 4, delai: 1 }, garde: { portee: 4, delai: 1 }, pretre: { portee: 3, delai: 2 }, notable: { portee: 3, delai: 2 }, brigand: { portee: 3, delai: 2 }, autre: { portee: 2, delai: 2 } };
const MAX_SOUVENIRS = 16, MAX_RELATIONS = 4000;

export function registre(D) { const R = (D.relations ??= { v: 1, pnj: {}, faveurs: [] }); R.pnj ??= {}; R.faveurs ??= []; return R; }
// Le caractère qui règle l'oubli : les mêmes tirages que le caractère du PNJ (pnj-initiative.js)
export const temperament = (id) => ({ rancunier: clamp(.15 + stableNumber(id + ':rancune') * .6, 0, 1), reconnaissant: clamp(.2 + stableNumber(id + ':gratitude') * .6, 0, 1) });
// La relation d'une personne (créée à la première rencontre ; une ancienne partie reprend l'affinité de la conversation)
export function relation(D, npc, jour = 0) {
  const id = typeof npc === 'string' ? npc : npc?.id; if (!id) return null;
  const G = registre(D); let r = G.pnj[id];
  if (!r) r = G.pnj[id] = { nom: npc?.name || D.npcs?.['p:' + id]?.name || null, premier: jour, vu: jour, affinite: D.npcs?.['p:' + id]?.affinity || 0, souvenirs: [], resumes: {} };
  if (npc?.name) r.nom = npc.name; if (npc?.foyer?.id) r.foyer = npc.foyer.id; // le foyer actuel (un héritier se reconnaît à lui)
  return r;
}
export const relationLue = (D, id) => D?.relations?.pnj?.[id] || null;
// L'affinité : un seul propriétaire ; la mémoire de conversation (si elle existe encore) en reçoit la valeur
export function ajuster(D, npc, delta, jour = 0) {
  const r = relation(D, npc, jour); if (!r) return null;
  r.affinite = clamp(r.affinite + delta); const m = D.npcs?.['p:' + (typeof npc === 'string' ? npc : npc.id)]; if (m) m.affinity = r.affinite;
  return r.affinite;
}

// Durée d'un souvenir selon son importance et le caractère : un rancunier retient les torts, un reconnaissant les bienfaits
function duree(s, T) {
  const E = EVENEMENTS[s.type] || EVENEMENTS.rencontre, tort = (E.dims.rancune || 0) > 0 || (E.dims.confiance || 0) < 0 || (E.dims.crainte || 0) > 0;
  const k = s.poids * (.6 + (tort ? T.rancunier : T.reconnaissant)); // répété, un souvenir pèse plus (s.poids monte)
  return k >= .6 ? Infinity : k >= .2 ? Math.round(7 + (k - .2) / .4 * 83) : Math.max(1, Math.round(1 + k / .2 * 6));
}
export function niveauDe(s, id) { const d = duree(s, temperament(id)); return d === Infinity ? 'durable' : d > 7 ? 'moyenne' : 'courte'; }

// Retenir un événement. Répété, il se renforce au lieu de s'empiler ; rend le souvenir (ou null si rien à retenir).
export function retenir(D, npc, type, { jour = 0, ref = null, detail = null } = {}) {
  const E = EVENEMENTS[type]; if (!E) return null; const r = relation(D, npc, jour); if (!r) return null;
  const s0 = r.souvenirs.find((s) => s.type === type && (s.ref ?? null) === (ref ?? null));
  if (s0) { if (s0.dernier === jour && type === 'rencontre') return s0; s0.n++; s0.poids = Math.min(1, s0.poids + .1); s0.dernier = Math.max(s0.dernier, jour); return s0; }
  const s = { type, jour, dernier: jour, poids: E.poids, n: 1, ...(ref ? { ref } : {}), ...(detail ? { detail } : {}) };
  r.souvenirs.push(s);
  if (E.faveur && !E.ouiDire) noterFaveur(D, { id: 'fav:' + type + ':' + (typeof npc === 'string' ? npc : npc.id) + ':' + (ref || jour), npc: typeof npc === 'string' ? npc : npc.id, type: E.faveur, jour });
  return s;
}

// Ce qui ne s'oublie pas tant que ce n'est pas réglé : lu chez leurs gestionnaires (jamais modifié ici)
const ACTIFS = new Set(['accepte', 'en_cours', 'renegocie']);
export function enSuspens(flags, id) {
  const S = flags.social || {}, O = flags.missions?.offres || {}, F = flags.dialogues?.relations?.faveurs || [], out = new Set();
  for (const p of S.promesses || []) if (p.npc === id && (ACTIFS.has(p.etat) || (p.etat === 'rompu' && p.repare == null))) out.add(p.id); // promesse en cours, ou conflit non réglé
  for (const m of S.mensonges || []) if (m.npc === id && m.decouvert == null && m.couvert == null && m.avoue == null) out.add(m.id); // mensonge encore découvrable
  if ((S.dettes?.[id] || 0) > 0) out.add('dette:' + id);
  for (const f of F) if (f.npc === id && f.etat === 'due') out.add(f.id);
  for (const o of Object.values(O)) if (o.commanditaire?.id === id && ['proposee', 'acceptee'].includes(o.statut)) out.add(o.id);
  if (flags.dialogues?.relations?.pnj?.[id]?.rupture != null) out.add('rupture:' + id);
  return out;
}
// L'oubli progressif : l'âge, l'importance, la répétition (poids), le caractère, les suites (en suspens : gardé) et les
// nouvelles rencontres (place limitée). Un souvenir important oublié laisse un résumé ; un souvenir anodin disparaît.
export function vieillir(flags, id, jour) {
  const D = flags.dialogues, r = relationLue(D, id); if (!r) return null;
  const T = temperament(id), garde = enSuspens(flags, id), resumer = (s) => { if (s.poids < .3) return; const x = (r.resumes[s.type] ??= { n: 0, premier: s.jour, dernier: s.dernier }); x.n += s.n; x.dernier = Math.max(x.dernier, s.dernier); };
  const lie = (s) => !!s.ref && garde.has(s.ref);
  r.souvenirs = r.souvenirs.filter((s) => { if (s.jour > jour || lie(s) || jour - s.dernier <= duree(s, T)) return true; resumer(s); return false; });
  if (r.souvenirs.length > MAX_SOUVENIRS) { const L = r.souvenirs.filter((s) => !lie(s) && s.jour <= jour).sort((a, b) => a.poids - b.poids || a.dernier - b.dernier);
    for (const s of L.slice(0, r.souvenirs.length - MAX_SOUVENIRS)) { resumer(s); r.souvenirs.splice(r.souvenirs.indexOf(s), 1); } }
  return r;
}
// Les cinq dimensions lues dans les souvenirs (un souvenir s'estompe vers la moitié de son poids avant de s'effacer ;
// un résumé en garde la moitié) ; l'affinité est la valeur tenue. Aucun chiffre n'est montré au joueur.
export function dimensions(r, jour, id = '') {
  const T = temperament(id), v = { affinite: r?.affinite || 0, confiance: 0, respect: 0, crainte: 0, gratitude: 0, rancune: 0 };
  if (!r) return v;
  for (const s of r.souvenirs) { if (s.jour > jour) continue; const d = duree(s, T), f = d === Infinity ? 1 : 1 - .5 * Math.min(1, (jour - s.dernier) / d), E = EVENEMENTS[s.type];
    for (const k in E.dims) v[k] += E.dims[k] * f * Math.min(1.5, 1 + (s.n - 1) * .25); }
  for (const t in r.resumes) { const E = EVENEMENTS[t]; for (const k in E.dims) v[k] += E.dims[k] * .5 * Math.min(2, r.resumes[t].n); }
  for (const k of DIMENSIONS) v[k] = k === 'affinite' ? clamp(v[k]) : ['crainte', 'gratitude', 'rancune'].includes(k) ? clamp(v[k], 0, 1) : clamp(v[k]);
  return v;
}
// La relation en mots (jamais de valeur chiffrée)
const MOTS = { affinite: ['vous apprécie', 'ne vous aime guère'], confiance: ['se fie à votre parole', 'doute de votre parole'], respect: ['vous respecte', 'vous méprise un peu'], crainte: ['vous craint'], gratitude: ['vous est reconnaissant'], rancune: ['vous en veut'] };
export function lecture(r, jour, id = '') {
  if (!r) return [];
  const v = dimensions(r, jour, id), out = [];
  for (const k of DIMENSIONS) { const x = v[k]; if (x >= .25) out.push(MOTS[k][0]); else if (x <= -.25 && MOTS[k][1]) out.push(MOTS[k][1]); }
  return out;
}
// Ce que le PNJ se rappelle en vous revoyant : le souvenir vivant le plus important (ou un résumé), pas une simple visite
export function reconnaissance(r, jour, id = '') {
  if (!r) return null;
  const T = temperament(id), frais = (s) => s.jour <= jour && (!!s.ref || jour - s.dernier <= duree(s, T)); // ce qui a passé sa durée est oublié, même avant le ménage
  const vivants = r.souvenirs.filter((s) => frais(s) && s.type !== 'rencontre').sort((a, b) => b.poids - a.poids || b.dernier - a.dernier);
  const s = vivants[0], res = Object.entries(r.resumes).sort((a, b) => EVENEMENTS[b[0]].poids - EVENEMENTS[a[0]].poids)[0];
  const t = s?.type || res?.[0]; if (!t) return r.souvenirs.some((x) => x.type === 'rencontre' && x.jour < jour && frais(x)) ? 'Nous nous sommes déjà vus, je crois.' : null;
  const dit = EVENEMENTS[t].dit; return (EVENEMENTS[t].ouiDire ? 'Je sais qui vous êtes : ' : 'Je me souviens de vous : ') + dit + '.';
}

// Transmission par les porteurs : les proches (famille, métier, voisins) l'apprennent un jour ou deux plus tard,
// par ouï-dire ; un événement confidentiel ne circule pas, une rumeur ne se retransmet pas.
export function transmettre(D, npc, type, { jour = 0, roster = [], role = 'autre', ref = null } = {}) {
  const E = EVENEMENTS[type]; if (!E?.su || E.confidentiel || E.ouiDire || !npc?.id) return [];
  const P = PORTEURS[role] || PORTEURS.autre, C = contactsOf(npc, roster), out = [];
  for (const c of C) {
    if (c.kind !== 'famille' && (out.filter((x) => x.kind !== 'famille').length >= P.portee || c.strength < .45)) continue;
    const delai = c.kind === 'famille' ? PORTEURS.famille.delai : P.delai, s = retenir(D, { id: c.id, name: c.name }, E.su, { jour: jour + delai, ref: ref ? ref + ':su' : null });
    if (s) out.push({ id: c.id, kind: c.kind, jour: jour + delai });
  }
  return out;
}

// --- Faveurs : ce qu'un PNJ doit à la compagnie (argent, service, reconnaissance, moral, politique, faveur) ---
// Une faveur due ne s'oublie jamais ; rendue, elle reste au journal, borné.
export function noterFaveur(D, f) {
  const F = registre(D).faveurs; if (!TYPES_FAVEUR.includes(f.type) || F.some((x) => x.id === f.id)) return null;
  const x = { ...f, etat: 'due' }; F.push(x);
  const rendues = F.filter((y) => y.etat !== 'due'); for (let n = rendues.length - 60; n > 0; n--) F.splice(F.indexOf(rendues.shift()), 1);
  return x;
}
export const faveursDues = (D, id) => (D?.relations?.faveurs || []).filter((f) => f.npc === id && f.etat === 'due');
// Rendre une faveur : le service effectivement rendu est noté (une remise dure sept jours, chez ce vendeur seulement)
export function rendreFaveur(D, id, service, jour) {
  const f = faveursDues(D, id)[0]; if (!f) return null;
  f.etat = 'rendue'; f.rendue = jour; f.service = service; retenir(D, id, 'faveur_rendue', { jour, ref: f.id });
  return f;
}
export const remiseDe = (D, vendeur, jour) => !vendeur ? 0 : Math.max(0, ...(D?.relations?.faveurs || []).filter((f) => f.npc === vendeur && f.service?.type === 'remise' && jour <= f.service.jusqu).map((f) => f.service.taux));

// --- Décès, borne ---
// Au décès, la relation est close : rien n'est transmis aux héritiers. Leurs proches sauront seulement ce qui reste dû.
export function deces(D, id, jour) { const r = relationLue(D, id); if (r && r.mort == null) r.mort = jour; return r; }
export const foyerDe = (D, id) => relationLue(D, id)?.foyer || null;
// Borne du registre : on oublie d'abord les simples rencontres anciennes, jamais une relation avec quelque chose en suspens
export function borner(flags, jour) {
  const P = registre(flags.dialogues).pnj, ids = Object.keys(P); if (ids.length <= MAX_RELATIONS) return 0;
  const poids = (r) => r.souvenirs.reduce((s, x) => Math.max(s, x.poids), 0) + Object.keys(r.resumes).length * .3;
  const L = ids.filter((id) => !enSuspens(flags, id).size).sort((a, b) => poids(P[a]) - poids(P[b]) || P[a].vu - P[b].vu);
  let n = 0; for (const id of L.slice(0, ids.length - MAX_RELATIONS)) { delete P[id]; n++; }
  return n;
}

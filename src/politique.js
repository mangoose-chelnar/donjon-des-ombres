// Coordonnées en kilomètres (celles de l’économie provinciale).
// Politique : niveaux, réputation publique, loyauté et relations entre puissances. Module pur, sans simulation sociale.
// Il ne décide d'aucun événement : il tient la réputation de la compagnie (journal d'actes datés et situés), et lit
// les relations (alliances, rivalités, intérêts divergents) que lui fournissent des sources enregistrées — dérivées de
// l'économie, de la stratégie, ou données par un pack de province. Chaque PNJ n'en connaît que ce que son horizon
// (distance, rang, délai des nouvelles) lui permet de savoir.
// Distinctions : réputation publique (ici) ≠ relation personnelle (affinité dans la mémoire du PNJ, dialogues.js)
// ≠ confiance (dialogues.js, `confiance`) ≠ loyauté (`loyaute`, ce qu'un PNJ doit à une puissance).
export const NIVEAUX = ['individu', 'famille', 'guilde', 'village', 'ville', 'faction', 'province', 'empire'];
// Distance (km) jusqu'où l'on parle des affaires d'un niveau ; au-delà, seuls ceux dont l'horizon porte plus loin en savent quelque chose
export const PORTEE = { individu: 1, famille: 2, guilde: 20, village: 12, ville: 40, faction: 80, province: 250, empire: 800 };
export const VITESSE_NOUVELLES = 20; // km par jour : un acte se sait d'abord sur place, puis de proche en proche
// Le niveau le plus haut dont un métier suit les affaires (un cran au-dessus : seulement par ouï-dire)
export const RANG_POLITIQUE = { notable: 'province', pretre: 'province', marchand: 'province', garde: 'faction', aubergiste: 'ville', artisan: 'ville', batelier: 'ville', voyageur: 'province', paysan: 'village', forestier: 'village', herboriste: 'village', habitant: 'village', enfant: 'famille' };
const clamp = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
const rangDe = (niveau) => Math.max(0, NIVEAUX.indexOf(niveau));
export const entite = (niveau, ref = niveau) => { if (!NIVEAUX.includes(niveau)) throw Error('Niveau politique inconnu : ' + niveau); return niveau + ':' + ref; };
export const niveauDe = (id) => String(id).split(':')[0];

// Les puissances auxquelles un PNJ appartient, de la plus proche à la plus large (identifiants à l'échelle du monde)
export function entitesDe(npc, ou = {}) {
  const out = [];
  if (npc?.pid || npc?.id) out.push(entite('individu', npc.pid || npc.id));
  if (npc?.foyer || npc?.famille) out.push(entite('famille', npc.foyer || npc.famille));
  if (npc?.guilde) out.push(entite('guilde', npc.guilde));
  if (ou.id) out.push(entite(ou.ville ? 'ville' : 'village', ou.id));
  if (npc?.faction) out.push(entite('faction', npc.faction));
  out.push(entite('province', ou.province || 'stirland'), entite('empire'));
  return out;
}

// Loyauté d'un PNJ envers une puissance (0 à 1) : ce qu'il lui doit par son état, pas ce qu'il pense de la compagnie
export function loyaute(npc, id, role = 'habitant', ou = {}) {
  const siens = entitesDe(npc, ou); if (!siens.includes(id)) return 0;
  const n = niveauDe(id), base = { individu: 1, famille: .85, guilde: .6, village: .65, ville: .6, faction: .7, province: .45, empire: .5 }[n] ?? .4;
  const devoir = role === 'garde' && ['village', 'ville', 'province', 'empire'].includes(n) ? .25 : role === 'notable' && ['province', 'empire'].includes(n) ? .3 : role === 'pretre' && n === 'empire' ? .15 : 0;
  return clamp(base + devoir, 0, 1);
}

// --- Réputation publique : un journal d'actes (idempotent par identifiant), lu à la demande ---
export function etatPolitique(flags) { if (!flags.politique || flags.politique.v !== 1) flags.politique = { v: 1, actes: [] }; return flags.politique; }
export function inscrire(state, a) {
  if (!a || typeof a.id !== 'string' || typeof a.entite !== 'string' || !Number.isFinite(a.delta) || !Number.isInteger(a.jour)) throw Error('Acte politique invalide');
  if (state.actes.some((x) => x.id === a.id)) return false; // une même mission ne compte jamais deux fois
  state.actes.push({ id: a.id, entite: a.entite, delta: clamp(a.delta, -.5, .5), jour: a.jour, x: a.x ?? null, z: a.z ?? null, lieu: a.lieu ?? null, spontane: !!a.spontane || undefined, raison: String(a.raison || '').slice(0, 160) });
  if (state.actes.length > 400) state.actes.shift();
  return true;
}
export const reputationPublique = (state, id) => clamp(state.actes.filter((a) => a.entite === id).reduce((s, a) => s + a.delta, 0));
// Une nouvelle est arrivée : sur place, ou portée jusqu'ici par le réseau des nouvelles (marchands, patrouilles,
// messagers, voyageurs). Sans ce réseau (essais, provinces sans routes), repli sur la distance et VITESSE_NOUVELLES.
const arrive = (a, { x = null, z = null, jour, horizonKm = 10, lieu = null, nouvelles = null }) => { if (a.jour > jour) return false;
  if (nouvelles && lieu) { if (a.lieu === lieu) return true; const at = nouvelles.records?.['acte:' + a.id]?.at?.[lieu]; return !!at && at.day <= jour; } const km = a.x == null || x == null ? 0 : Math.hypot(a.x - x, a.z - z); return km <= Math.max(horizonKm, PORTEE[niveauDe(a.entite)] ?? 10) && (jour - a.jour) * VITESSE_NOUVELLES >= km; };
// Les actes de la compagnie dont la nouvelle a pu parvenir à ce PNJ (les plus récents d'abord)
export const actesConnus = (state, ou) => (state?.actes || []).filter((a) => arrive(a, ou)).sort((a, b) => b.jour - a.jour);
// Ce qu'un PNJ sait de la réputation de la compagnie auprès d'une puissance : seulement les actes dont la nouvelle a pu lui parvenir
export function reputationConnue(state, ou, id) {
  const L = (state?.actes || []).filter((a) => a.entite === id && arrive(a, ou)); // la nouvelle doit être arrivée
  return { valeur: clamp(L.reduce((s, a) => s + a.delta, 0)), actes: L.length };
}

// --- Relations entre puissances : fournies par des sources (packs, économie, stratégie), jamais inventées ici ---
const SOURCES = new Map();
export function registerSourcePolitique(src) { if (!src?.id || typeof src.read !== 'function') throw Error('Source politique invalide'); if (SOURCES.has(src.id)) throw Error('Source politique en double : ' + src.id); SOURCES.set(src.id, src); }
export const sourcesPolitiques = () => [...SOURCES.keys()];
const TYPES = ['alliance', 'rivalite', 'interet'];
function valider(r, src) {
  if (!r || typeof r.id !== 'string' || !TYPES.includes(r.type) || !NIVEAUX.includes(r.niveau) || typeof r.a !== 'string' || typeof r.b !== 'string' || typeof r.detail !== 'string') return null;
  return { id: src + ':' + r.id, type: r.type, niveau: r.niveau, a: r.a, b: r.b, objet: String(r.objet || '').slice(0, 60), x: r.x ?? null, z: r.z ?? null, secret: clamp(r.secret ?? .1, 0, 1), detail: r.detail.slice(0, 300), short: String(r.short || r.detail).slice(0, 200), jour: r.jour ?? null, membres: Array.isArray(r.membres) ? r.membres.slice(0, 8) : [] };
}
export function relations(monde) { const out = []; for (const [id, s] of SOURCES) { let L = []; try { L = s.read(monde) || []; } catch { L = []; } for (const r of L) { const v = valider(r, id); if (v) out.push(v); } } return out; }
// Ce qu'un PNJ sait des relations : niveau compatible avec son rang, à portée de son horizon ; un secret seulement s'il est d'un des deux camps
export function relationsConnues(monde, npc, { role = 'habitant', x = null, z = null, horizonKm = 10, ou = {} } = {}) {
  const rang = rangDe(RANG_POLITIQUE[role] || 'village'), siens = new Set(entitesDe(npc, ou)), out = [];
  for (const r of relations(monde)) {
    const n = rangDe(r.niveau); if (n > rang + 1) continue;
    const km = r.x == null || x == null ? 0 : Math.hypot(r.x - x, r.z - z); // coordonnées en km
    if (km > Math.max(horizonKm, PORTEE[r.niveau])) continue;
    const proches = [...siens].filter((e) => ['individu', 'famille', 'guilde'].includes(niveauDe(e))); // être du village ne met pas dans le secret du conseil
    const dedans = proches.some((e) => e === r.a || e === r.b || r.membres.includes(e));
    if (r.secret > .5 && !dedans) continue;
    out.push({ ...r, ouiDire: n > rang, dedans });
  }
  return out;
}
// Les mêmes, dans le contrat de faits du dialogue (sujet « politique ») : la confidentialité passe aux règles de réponse
export function faitsPolitiques(monde, npc, opts = {}) {
  const jour = opts.jour ?? 0;
  return relationsConnues(monde, npc, opts).slice(0, 6).map((r) => ({ id: 'pol:' + r.id, topic: 'politique', day: r.jour ?? jour, quality: r.ouiDire ? .55 : .85, hops: r.ouiDire ? 2 : r.dedans ? 0 : 1, ttl: 20, source: r.ouiDire ? 'on-dit' : r.dedans ? 'les affaires de la maison' : 'ce qui se dit en ville', secret: r.secret, detail: r.detail, short: r.short, news: false, urgency: r.type === 'rivalite' ? .5 : .3, ref: { type: 'relation', relation: r.id, nature: r.type, niveau: r.niveau, a: r.a, b: r.b } }));
}

// Un acte de la compagnie sous la forme d'une nouvelle, pour le réseau des nouvelles (il part de son lieu)
export const nouvelleDActe = (a) => ({ lieu: a.lieu, fact: { id: 'acte:' + a.id, topic: 'reputation_locale', day: a.jour, news: true, hops: 0, quality: .9, source: 'ce qu’on raconte', ttl: 40, secret: 0, urgency: a.delta < 0 ? .5 : .4,
  detail: 'On raconte qu’une compagnie ' + a.raison + '.', short: 'On parle d’une compagnie qui ' + a.raison + '.' } });

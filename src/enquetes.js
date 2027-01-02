// B06 — Noyau des enquêtes (sans dépendance au moteur de dialogue, qui l'importe). Ce que chaque PNJ peut savoir d'un objet réel caché, comment il le sait, avec quelle précision, et ce qu'il accepte
// d'en dire. Pas de second gestionnaire de connaissances : ce module ne fait que lire la simulation et rendre des faits
// au contrat de faits (dialogue-registre.js) ; le savoir acquis vit dans la mémoire ordinaire du PNJ (dialogues.js).
//
// Architecture réutilisable : un type d'objet d'enquête (camp, plus tard disparition, affaire criminelle, ruine, intrigue)
// déclare ses objets réels (lus dans leur gestionnaire) et ses niveaux de précision. Chaque niveau dit :
//   - qui peut le connaître (métier) et à quelle condition vérifiable dans la simulation (lieu de travail, rapport reçu,
//     distance, ancienneté) ;
//   - s'il est acquis : tirage déterministe propre à ce PNJ et à cet objet (jamais le hasard du moment, jamais le réseau
//     neuronal), d'où une connaissance justifiable et stable d'une partie à l'autre ;
//   - sa date (le jour de l'observation ou du rapport), sa précision (rayon), sa provenance, sa confidentialité.
// Les sept dimensions restent séparées : fait (ref.id), précision (ref.niveau, ref.rayon), provenance (source, ref.raison),
// date (day), certitude (certitude() du moteur), confidentialité (secret), volonté de le dire (décision du moteur).
//
// Règles (cadrage validé) : aucun niveau sans raison réelle ; une compétence ne dépasse jamais le savoir ; ni la
// répétition ni l'insistance n'ajoutent rien ; seule la rumeur circule (ces faits ne sont jamais des nouvelles) ; le savoir
// suit l'objet réel avec sa date (un objet déplacé laisse l'ancien savoir à l'ancienne position, jamais corrigé).
import { stableNumber } from './dialogue-horizon.js';

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Tirage déterministe : le même PNJ, le même objet, le même indice donnent toujours le même résultat
export const tirage = (...k) => stableNumber(k.join('|'));
// Décalage entre le jour de la simulation et celui du dialogue (même règle que le réseau des nouvelles, B05)
export const jourDialogue = (sim, day, j) => (sim.day0 ?? (day - sim.day)) + j;
// Identité stable d'un PNJ pour les tirages (les voyageurs éphémères n'ont pas de savoir d'enquête)
export const idPnj = (npc) => (npc?.role === 'traveller' ? null : npc?.id || null);
// Ce que fait le PNJ : sa fonction (métiers.js) quand il en a une, sinon ce que disent son titre et son métier d'origine
export const fonctionDe = (npc) => npc?.fonction || norm([npc?.title, npc?.metier, npc?.job].filter(Boolean).join(' '));

const TYPES = new Map();
// def : { topic, objets(ctx) → [{ id, site, gx, gz, depuis (jour du dialogue), ... }], niveaux: { nom: { rang, rayon, secret,
//   qualite, ttl, temoin, metiers(fonction) → bool, savoir(npc, ctx, o, id) → { jour, source, raison, gx, gz, indice? } | null,
//   texte(o, s, ctx) → { detail, short, distorted?, court } } } }
export function declarerEnquete(type, def) {
  if (TYPES.has(type)) throw new Error('Enquête en double : ' + type);
  TYPES.set(type, def); return def;
}
export const typesEnquete = () => [...TYPES.keys()];
// Le rang le plus précis qu'un PNJ de ce métier pourrait connaître pour ce type (0 : la rumeur seulement). Sert à orienter
// l'enquête vers un métier, jamais à garantir qu'il sait.
export function rangPossible(type, npc) {
  const def = TYPES.get(type), f = fonctionDe(npc); if (!def || !f) return 0;
  return Math.max(0, ...Object.values(def.niveaux).filter((n) => !n.cache && n.metiers(f, npc)).map((n) => n.rang));
}
// Les faits que ce PNJ détient, pour chaque type déclaré ; rien pour un voyageur ou un enfant
export function savoirsEnquete(type, ctx) {
  const def = TYPES.get(type), npc = ctx.npc, id = idPnj(npc); if (!def || !id || npc.age === 'enfant' || !ctx.here || !ctx.sim) return [];
  const f = fonctionDe(npc), niveaux = Object.entries(def.niveaux).filter(([, n]) => n.metiers(f, npc)); if (!niveaux.length) return [];
  const out = [];
  for (const o of def.objets(ctx)) for (const [nom, n] of niveaux) {
    for (const s of [].concat(n.savoir(npc, ctx, o, id) || [])) {
      if (!Number.isInteger(s.jour) || s.jour > ctx.day || ctx.day - s.jour > n.ttl) continue;
      const t = n.texte(o, s, ctx), rayon = n.rayon;
      out.push({ key: type + ':' + o.id + ':' + nom + ':' + o.site + (s.indice ? ':' + s.indice : ''), topic: def.topic, day: s.jour, quality: n.qualite, ttl: n.ttl, hops: 0, temoin: n.temoin || undefined,
        source: s.source, secret: n.secret, urgency: .3, news: false, detail: t.detail, short: t.short, distorted: t.distorted,
        ref: { type: 'enquete', objet: type, id: o.id, niveau: nom, rang: n.rang, gx: Math.round(s.gx), gz: Math.round(s.gz), rayon, raison: s.raison || null, court: t.court } });
    }
  }
  return out;
}
// Fait d'enquête closé par une fin reçue : le camp détruit ou évacué, dont la nouvelle est parvenue à ce PNJ (B05), clôt
// ce qu'il en savait jusque-là. Sans la nouvelle, il garde son savoir, daté.
const FINS = { camp: ['camp_detruit', 'camp_evacue'] };
export function closDe(knowledge) {
  const ids = new Set(knowledge.flatMap((k) => k.fins || [])), fins = new Map();
  for (const k of knowledge) { const R = k.ref; if (R?.type === 'militaire' && R.bande != null) for (const [t, evts] of Object.entries(FINS)) if (evts.includes(R.evt)) { const c = t + ':' + R.bande; fins.set(c, Math.max(fins.get(c) ?? -Infinity, k.day)); } }
  return (f) => ids.has(f.id) || (f.ref?.type === 'enquete' && fins.has(f.ref.objet + ':' + f.ref.id) && f.day <= fins.get(f.ref.objet + ':' + f.ref.id));
}
// Ce que la compagnie note dans son journal et sur sa carte quand un PNJ lui confie un fait d'enquête : la position et la
// précision qu'il connaît, jamais la position réelle (ni maintenant, ni plus tard). Une réponse prudente ou de seconde main
// est notée plus largement ; une version déformée ne mène nulle part.
export function pisteDe(fact, action, npc, precis = action === 'franc') {
  const R = fact?.ref; if (R?.type !== 'enquete' || !['franc', 'prudent', 'rumeur'].includes(action) || !Number.isFinite(R.gx)) return null;
  const rayon = precis ? Math.max(R.rayon, 150) : Math.max(1500, R.rayon * 2);
  return { cle: 'pnj:' + fact.id, type: 'piste', topic: fact.topic, texte: (npc?.name ? npc.name + (npc.title ? ', ' + String(npc.title).toLowerCase() : '') + ' : ' : '') + fact.detail.replace(/^« | »$/g, ''),
    court: R.court, gx: R.gx, gz: R.gz, rayon, certitude: 'incertain', exact: false, ouidire: true, vu: fact.day, ref: { type: 'enquete', spot: R.id, niveau: R.niveau } };
}


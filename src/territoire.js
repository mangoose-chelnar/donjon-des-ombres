// Registre territorial commun. Il RÉFÉRENCE les lieux existants sans les recréer : localités (Atlas et lieux-dits),
// sites ruraux, lieux remarquables, galeries et cités souterraines. Chaque lieu y a la même fiche — identifiant permanent
// (celui de son registre d'origine, inchangé), type et sous-type, famille, position, emprise, rattachement, accès,
// activité économique, profil architectural, conditions de découverte — et une seule recherche spatiale.
// L'état (actif, menacé, endommagé, abandonné, détruit) se lit à la demande dans la simulation : il n'est pas stocké ici.
import { DB } from './registry.js';
import { riverNear } from './rivers.js';
import { SITES_RURAUX, TYPES_RURAUX } from './sites-ruraux.js';
import { LIEUX } from './lieux-remarquables.js';
import { RESEAUX, liensDuSite } from './reseaux-souterrains.js';
import { CITES } from './cites-souterraines.js';
import { architectureNaine } from './architecture-naine-recettes.js';
import { SCALE } from './scale.js';
import { natureMoulin, REGLES_MOULIN, moulinEn } from './moulins.js';

export const FAMILLES = { habitat: 'Habitat', agriculture: 'Agriculture', industrie: 'Industrie', transport: 'Transport', militaire: 'Militaire', religion: 'Religion', exploration: 'Exploration', souterrain: 'Souterrains' };
// Le catalogue des types : famille, nom, et le générateur qui construit le lieu aujourd'hui (pour la fusion des générateurs)
export const TYPES_LIEUX = {
  ville: { famille: 'habitat', nom: 'Ville', generateur: 'province' }, bourg: { famille: 'habitat', nom: 'Bourg', generateur: 'province' }, village: { famille: 'habitat', nom: 'Village', generateur: 'province' },
  hameau: { famille: 'habitat', nom: 'Hameau', generateur: 'province | sites-ruraux' }, ferme: { famille: 'habitat', nom: 'Ferme', generateur: 'province | sites-ruraux' }, manoir: { famille: 'habitat', nom: 'Manoir', generateur: 'lieux-remarquables' },
  bergerie: { famille: 'agriculture', nom: 'Bergerie', generateur: 'sites-ruraux' }, etable: { famille: 'agriculture', nom: 'Étable', generateur: 'sites-ruraux' }, porcherie: { famille: 'agriculture', nom: 'Porcherie', generateur: 'sites-ruraux' }, verger: { famille: 'agriculture', nom: 'Verger', generateur: 'sites-ruraux' },
  moulin: { famille: 'industrie', nom: 'Moulin', generateur: 'province | sites-ruraux' }, mine: { famille: 'industrie', nom: 'Mine', generateur: 'sites-ruraux' }, carriere: { famille: 'industrie', nom: 'Carrière', generateur: 'sites-ruraux' }, scierie: { famille: 'industrie', nom: 'Scierie', generateur: 'sites-ruraux' }, charbonniere: { famille: 'industrie', nom: 'Charbonnière', generateur: 'sites-ruraux' },
  relais: { famille: 'transport', nom: 'Relais', generateur: 'sites-ruraux' }, quai: { famille: 'transport', nom: 'Quai', generateur: 'lieux-remarquables' }, poste: { famille: 'transport', nom: 'Poste-frontière', generateur: 'province' },
  chateau: { famille: 'militaire', nom: 'Château', generateur: 'province' }, forteresse: { famille: 'militaire', nom: 'Forteresse', generateur: 'architecture-naine' }, tour: { famille: 'militaire', nom: 'Tour', generateur: 'lieux-remarquables | architecture-naine' }, refuge: { famille: 'militaire', nom: 'Refuge', generateur: 'lieux-remarquables | architecture-naine' },
  monastere: { famille: 'religion', nom: 'Monastère', generateur: 'province' }, chapelle: { famille: 'religion', nom: 'Chapelle', generateur: 'lieux-remarquables' },
  arbre: { famille: 'exploration', nom: 'Arbre remarquable' }, cristal: { famille: 'exploration', nom: 'Cristaux' }, dolmen: { famille: 'exploration', nom: 'Dolmen' }, gibet: { famille: 'exploration', nom: 'Gibet' }, menhirs: { famille: 'exploration', nom: 'Menhirs' }, observatoire: { famille: 'exploration', nom: 'Observatoire' }, petrifie: { famille: 'exploration', nom: 'Bois pétrifié' }, pierres: { famille: 'exploration', nom: 'Pierres levées' }, tumulus: { famille: 'exploration', nom: 'Tumulus' },
  galerie: { famille: 'souterrain', nom: 'Galerie', generateur: 'reseaux-souterrains' }, cite: { famille: 'souterrain', nom: 'Cité souterraine', generateur: 'cites-souterraines' },
};
for (const k of ['arbre', 'cristal', 'dolmen', 'gibet', 'menhirs', 'observatoire', 'petrifie', 'pierres', 'tumulus']) TYPES_LIEUX[k].generateur = 'lieux-remarquables';
const TYPE_LOCALITE = { farm: 'ferme', hamlet: 'hameau', mill: 'moulin', monastery: 'monastere', castle: 'chateau' };
// La règle des moulins (à eau près d'un cours d'eau, à vent ailleurs) est dans moulins.js : la même pour tous les générateurs
export { natureMoulin, REGLES_MOULIN, moulinEn };
const fleuve = (gx, gz, s) => { const r = riverNear(gx, gz); return s?.port ? 'port' : r && r.d - r.w / 2 <= 120 ? (r.name || 'cours d’eau') : null; };

let REG = null, GRILLE = null; const CELL = 4000, cle = (gx, gz) => Math.floor(gx / CELL) + ',' + Math.floor(gz / CELL);
function construire() { const L = [], P = DB.province, degres = new Map(); for (const e of P.edges || []) for (const s of [e.a, e.b]) { const d = degres.get(s.id) || { n: 0, grande: false }; d.n++; if (e.cls === 'grande' || e.cls === 'route') d.grande = true; degres.set(s.id, d); }
  for (const s of P.list) { const jeu = Math.max(4, Math.round(s.pop * SCALE)), type = s.gate ? 'poste' : TYPE_LOCALITE[s.type] || (jeu >= 1000 ? 'ville' : jeu >= 250 ? 'bourg' : 'village'), d = degres.get(s.id);
    L.push({ id: s.id, source: 'localite', type, sousType: type === 'moulin' ? natureMoulin(s.gx, s.gz) : s.relay ? 'relais de poste' : s.port ? 'port' : null, famille: TYPES_LIEUX[type].famille, nom: s.name, gx: s.gx, gz: s.gz, alt: null, r: null, rattachement: s.parent || null,
      acces: { route: d ? (d.grande ? 'route' : 'chemin') : null, voies: d?.n || 0, fleuve: fleuve(s.gx, s.gz, s), souterrain: [] }, activite: { noeudEconomique: !s.gate, habitants: s.pop }, profil: { peuple: 'humain' }, decouverte: { mode: s.type ? 'approche ou ouï-dire' : 'carte', cle: 'visited' }, ref: s }); }
  for (const s of SITES_RURAUX) { const T = TYPES_RURAUX[s.type]; L.push({ id: s.id, source: 'rural', type: s.type, sousType: s.type === 'moulin' ? natureMoulin(s.gx, s.gz) : null, famille: TYPES_LIEUX[s.type]?.famille || 'agriculture', nom: s.name, gx: s.gx, gz: s.gz, alt: null, r: s.r, rattachement: s.parent || null,
      acces: { route: s.rx != null ? 'chemin' : null, voies: s.rx != null ? 1 : 0, fleuve: fleuve(s.gx, s.gz), souterrain: [] }, activite: { bien: T?.bien || null, metier: T?.metier || null, noeudEconomique: false }, profil: { peuple: 'humain' }, decouverte: { mode: 'approche', cle: 'sitesRuraux' }, ref: s }); }
  for (const s of LIEUX) { const nain = architectureNaine(s), liens = liensDuSite(s.id); L.push({ id: s.id, source: 'remarquable', type: s.type, sousType: nain ? nain.type : null, famille: TYPES_LIEUX[s.type]?.famille || 'exploration', nom: s.name, gx: s.gx, gz: s.gz, alt: s.alt ?? null, r: s.r, rattachement: s.proche || null,
      acces: { route: null, voies: 0, fleuve: s.type === 'quai' ? 'quai' : fleuve(s.gx, s.gz), souterrain: liens.map((e) => e.id) }, activite: null, profil: { peuple: nain ? 'nain' : 'humain' }, decouverte: { mode: 'approche, pistes ou ouï-dire', cle: 'lieuxRemarquables' }, ref: s }); }
  const parId = new Map(L.map((r) => [r.id, r]));
  for (const e of RESEAUX) { const a = parId.get(e.a), b = parId.get(e.b); L.push({ id: e.id, source: 'galerie', type: 'galerie', sousType: e.p, famille: 'souterrain', nom: `Galerie ${a?.nom?.split(' · ')[0] || e.a} – ${b?.nom?.split(' · ')[0] || e.b}`, gx: a && b ? (a.gx + b.gx) / 2 : a?.gx ?? 0, gz: a && b ? (a.gz + b.gz) / 2 : a?.gz ?? 0, alt: null, r: 0, rattachement: a?.rattachement || null,
      acces: { route: null, voies: 0, fleuve: null, souterrain: [e.a, e.b] }, activite: null, profil: { peuple: e.p === 'voie' ? 'nain' : e.p === 'boyau' ? 'skaven' : 'divers' }, decouverte: { mode: 'descente', cle: 'reseauxSouterrains' }, ref: e }); }
  for (const c of CITES) { const g = RESEAUX.find((e) => e.id === c.edge), a = g && parId.get(g.a); L.push({ id: c.id, source: 'cite', type: 'cite', sousType: c.type, famille: 'souterrain', nom: c.name, gx: a?.gx ?? 0, gz: a?.gz ?? 0, alt: null, r: 0, rattachement: c.anchor || null,
      acces: { route: null, voies: 0, fleuve: null, souterrain: [c.edge] }, activite: null, profil: { peuple: c.type === 'voie' || c.civil ? 'nain' : c.type === 'boyau' ? 'skaven' : 'divers' }, decouverte: { mode: 'descente', cle: 'reseauxSouterrains' }, ref: c }); }
  REG = new Map(); GRILLE = new Map(); const doublons = []; for (const r of L) { if (REG.has(r.id)) doublons.push(r.id); REG.set(r.id, r); if (r.famille === 'souterrain') continue; const k = cle(r.gx, r.gz); if (!GRILLE.has(k)) GRILLE.set(k, []); GRILLE.get(k).push(r); }
  REG.doublons = doublons; return REG; }
const reg = () => REG || construire();
export const reinitialiserTerritoire = () => { REG = null; GRILLE = null; };
export const lieuxDuTerritoire = () => [...reg().values()];
export const lieu = (id) => reg().get(id) || null;
export const identifiantsEnDouble = () => reg().doublons;
// Les lieux de surface dans un rayon, du plus proche au plus lointain. filtre : (fiche) => booléen
export function lieuxProches(gx, gz, rayon = 1000, filtre = null) { reg(); const out = [], n = Math.ceil(rayon / CELL), cx = Math.floor(gx / CELL), cz = Math.floor(gz / CELL);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const r of GRILLE.get((cx + i) + ',' + (cz + j)) || []) { const d = Math.hypot(r.gx - gx, r.gz - gz); if (d <= rayon && (!filtre || filtre(r))) out.push({ d, lieu: r }); } return out.sort((a, b) => a.d - b.d); }
// L'emprise d'un lieu, en mètres. Les localités la tiennent de leur plan (province.js) : il est passé par l'appelant,
// pour ne pas le calculer pour toute la province.
export const emprise = (r, planDe = null) => r.r ?? (r.source === 'localite' && planDe ? (r.r = planDe(r.ref)) : r.source === 'localite' ? Math.max(30, Math.min(420, 22 * Math.sqrt(Math.max(4, r.ref.pop * SCALE) / 6))) : 0);
// Un seul test d'emprise pour tous les registres : les lieux dont l'emprise (plus une marge) couvre ce point
export const lieuxSurPoint = (gx, gz, marge = 0, planDe = null) => lieuxProches(gx, gz, 600 + marge, (r) => true).filter((x) => x.d <= emprise(x.lieu, planDe) + marge).map((x) => x.lieu);
// L'état d'un lieu, lu dans la simulation (jamais stocké ici). sim : { province (état des populations), alerte(gx,gz) }
export const ETATS = ['actif', 'menacé', 'endommagé', 'abandonné', 'détruit'];
export function etatLieu(r, sim = {}) { const S = sim.province; if (!r) return null;
  if (r.source === 'rural') { const d = S?.rural?.[r.id]?.damage || 0; return d >= 0.95 ? 'détruit' : d >= 0.78 ? 'abandonné' : d >= 0.06 ? 'endommagé' : menace(r, sim) ? 'menacé' : 'actif'; }
  if (r.source === 'localite') { const t = S?.economie?.settlements?.find((q) => q.id === r.id), d = t?.damage || 0; return d >= 0.95 ? 'détruit' : d >= 0.78 ? 'abandonné' : d >= 0.06 ? 'endommagé' : menace(r, sim) || (t?.shortageDays || 0) > 6 ? 'menacé' : 'actif'; }
  if (r.source === 'galerie' || r.source === 'cite') { const n = S?.guerreSouterraine?.nodes?.[r.id]; if (!n) return 'actif'; const vivants = (n.slots || []).some((x) => x !== null), w = S.guerreSouterraine; return !vivants && n.owner === 'libre' ? 'abandonné' : (n.siege && w.day - n.siege.jour <= 7) || w.day - (n.alerte ?? -100) <= 3 ? 'menacé' : 'actif'; }
  return /ruine/.test(r.sousType || '') ? 'abandonné' : menace(r, sim) ? 'menacé' : 'actif'; }
const menace = (r, sim) => !!sim.alerte && sim.alerte(r.gx, r.gz) >= 25;
// Le joueur connaît-il ce lieu ? Lit les clés existantes de l'état, sans en créer de nouvelle.
export function lieuConnuDuJoueur(r, flags = {}) { if (!r) return false; if (r.source === 'localite') return !!flags.visited?.[r.id] || !!flags.carte?.lieux?.[r.id]; if (r.source === 'rural') return flags.sitesRuraux?.[r.id] !== undefined; if (r.source === 'remarquable') return !!flags.lieuxRemarquables?.[r.id]; if (r.source === 'galerie') return !!flags.reseauxSouterrains?.[r.id]?.decouvert; if (r.source === 'cite') return !!flags.reseauxSouterrains?.[r.ref.edge]?.decouvert; return false; }
// Ce qu'un habitant peut savoir d'un lieu : il faut qu'il soit dans son horizon (km), et que le lieu ne soit pas caché sous terre
export function lieuConnuDe(r, depuis, horizonKm) { if (!r || !depuis) return false; if (r.famille === 'souterrain') return false; const km = Math.hypot(r.gx - depuis.gx, r.gz - depuis.gz) / 1000; return km <= horizonKm * (r.source === 'localite' && !r.ref.type ? 1 : r.rattachement === depuis.id ? 1 : 0.5); }
export function bilanTerritoire() { const par = {}; for (const r of reg().values()) { const f = (par[r.famille] ??= { total: 0, types: {} }); f.total++; const k = r.type + (r.sousType && r.type === 'moulin' ? ' à ' + r.sousType : ''); f.types[k] = (f.types[k] || 0) + 1; } return { lieux: reg().size, familles: par, doublons: reg().doublons.length }; }

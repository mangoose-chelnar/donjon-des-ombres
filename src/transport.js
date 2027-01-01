// Transport : ce que sont les convois qui circulent déjà dans l'économie, et ce qui peut leur arriver sur la route.
// Règles pures. Rien n'est créé ici : ni marchandise, ni soldat, ni bête — on lit les convois de l'économie
// (economie.js : origine, destination, bien, quantité, escorte, itinéraire) et on leur donne une fonction, une fiche,
// et des aléas de route tirés de l'état réel des voies. Leur retard ou leur perte pèse sur la destination par les
// mécanismes existants (stocks non livrés, pénurie, prix).
import { passageVehicule, EQUIPAGES } from './montures.js';
export const VIVRES = ['grain', 'farine', 'pain', 'viande'];
export const FONCTIONS = { commerce: 'convoi marchand', caravane: 'caravane', ravitaillement: 'convoi de ravitaillement', secours: 'convoi de secours' };
export const REGLES_TRANSPORT = { caravane: { etapes: 4, lots: 100 }, secours: { degats: 0.15 }, immobilisation: { jours: [1, 2] }, arrivage: 1 /* jours pendant lesquels un arrivage se voit au marché */ };
const hsh = (s) => { let h = 2166136261; for (const k of String(s)) { h ^= k.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
// La fonction d'un convoi, d'après ce qu'il porte et où il va. dest : la localité de l'économie (pénurie, dégâts) ;
// militaire : la destination est-elle en alerte ou tenue par une garnison (lu par l'appelant dans la défense locale)
export function fonctionConvoi(c, { dest = null, militaire = false } = {}) { const vivres = VIVRES.includes(c.good), R = REGLES_TRANSPORT; if (vivres && dest && ((dest.shortageDays || 0) > 0 || (dest.damage || 0) >= R.secours.degats)) return 'secours'; if (militaire && (vivres || c.good === 'outils')) return 'ravitaillement'; if ((c.path?.length || 0) >= R.caravane.etapes && (c.originalQty || c.qty) >= R.caravane.lots) return 'caravane'; return 'commerce'; }
// L'équipage qui convient à cette fonction (montures.js : EQUIPAGES) : le chariot des caravanes et du ravitaillement, la charrette sinon
export const equipageDeFonction = (f) => (f === 'caravane' ? EQUIPAGES.convoi : f === 'ravitaillement' || f === 'secours' ? EQUIPAGES.ravitaillement : EQUIPAGES.charretier);
export const statutConvoi = (c, jour) => ((c.haltUntil || 0) > jour ? 'immobilisé' : (c.wait || 0) > 0 ? 'retardé' : 'en route');
// La fiche d'un convoi : origine, destination, fonction, chargement, escorte, itinéraire, état
export function ficheConvoi(c, { jour = 0, nom = (id) => id, dest = null, militaire = false } = {}) { const fonction = fonctionConvoi(c, { dest, militaire }); return { id: c.id, fonction, fonctionNom: FONCTIONS[fonction], origine: c.from, origineNom: nom(c.from), destination: c.to, destinationNom: nom(c.to), chargement: { bien: c.good, lots: +(+c.qty).toFixed(1), aDepart: +(c.originalQty ?? c.qty).toFixed(1) }, escorte: c.escort || 0, itineraire: { etapes: c.path?.length || 0, etape: c.index || 0, troncons: (c.path || []).map((p) => p.id) }, depart: c.depart ?? null, statut: statutConvoi(c, jour), pertes: +((c.originalQty ?? c.qty) - c.qty).toFixed(1) }; }
// Aléas de route du jour : sur une voie boueuse, un véhicule chargé peut s'embourber un jour ou deux. voie(idTroncon) rend
// { tier, w, surf, state } (la voie réelle) ou null. Rend les événements ; marque c.haltUntil (lu par le transit de l'économie).
export function aleasDeRoute(eco, voie) { const out = []; for (const c of eco.convoys || []) { if (c.status !== 'route' || (c.haltUntil || 0) > eco.day) continue; const seg = c.path?.[c.index]; if (!seg) continue; const v = voie(seg.id); if (!v) continue; const P = passageVehicule((c.originalQty || c.qty) >= REGLES_TRANSPORT.caravane.lots ? 'chariot' : 'charrette', { voie: { ...v, w: Math.max(v.w ?? 3, 2.6) } }); /* le réseau marchand passe partout où l'économie l'a tracé : on ne juge ici que l'état de la voie */
    if (P.passe && P.risque > 0 && hsh(c.id + ':' + eco.day + ':boue') < P.risque) { const [a, b] = REGLES_TRANSPORT.immobilisation.jours, jours = a + Math.floor(hsh(c.id + ':' + eco.day + ':duree') * (b - a + 1)); c.haltUntil = eco.day + jours; out.push({ type: 'convoi_immobilise', convoi: c.id, route: seg.id, jours, cause: 'boue', bien: c.good, destination: c.to }); } } return out; }
// Ce qu'un marché a vu arriver ou partir récemment (pour montrer le déchargement) : d'après les événements réels de l'économie
export function mouvementsDuMarche(eco, lieu, jour = eco?.day ?? 0) { const ev = (eco?.events || []).filter((e) => jour - e.jour <= REGLES_TRANSPORT.arrivage && jour >= e.jour); return { arrivages: ev.filter((e) => e.type === 'livraison' && e.localite === lieu).map((e) => ({ bien: e.bien, lots: e.quantite, convoi: e.convoi })), departs: ev.filter((e) => e.type === 'depart_convoi' && e.origine === lieu).map((e) => ({ bien: e.bien, lots: e.quantite, convoi: e.convoi, vers: e.destination })) }; }
// Ce que la disparition ou le retard d'un convoi coûte à sa destination : la part de son besoin qui n'arrive pas
export function manqueALaDestination(c, dest) { if (!dest) return null; const stock = dest.stock?.[c.good] ?? 0; return { bien: c.good, lots: +(+c.qty).toFixed(1), stock: +(+stock).toFixed(1), critique: VIVRES.includes(c.good) && ((dest.shortageDays || 0) > 0 || stock < c.qty) }; }

// --- Le joueur et les convois. Tout passe par le convoi réel de l'économie : ce qui est perdu va au registre des pertes
// (jamais de marchandise créée ni comptée deux fois), ce qui arrive entre au stock de la destination par le transit.
export const REGLES_CONVOI = {
  attaque: { tranche: 20 /* minutes de jeu entre deux pertes */, part: 0.06 /* du chargement par tranche */, immobilise: 1 /* jours */ },
  secours: { prime: 0.1 /* de la valeur sauvée */, min: 6, max: 90, reputation: 0.08 },
  pillage: { emporte: 0.35 /* ce que la compagnie peut emporter */, reputation: -0.35, rationsParLot: 2, max: 24 /* rations */ },
  escorte: { base: 0.12 /* de la valeur, par étape restante */, min: 12, max: 150, gardes: 3 /* ce que la compagnie vaut, en gardes de caravane */, portee: 320 /* mètres : être « avec » le convoi */ },
};
const noter = (eco, type, data) => { eco.events.push({ jour: eco.day, type, ...data }); if (eco.events.length > 500) eco.events.shift(); eco.counters[type] = (eco.counters[type] || 0) + 1; };
const convoiDe = (eco, id) => (eco?.convoys || []).find((c) => c.id === id && c.status === 'route') || null;
export const valeurConvoi = (c, prix = 1) => Math.round((c?.qty || 0) * prix);
// Où en est un convoi : en route, livré (l'économie l'a noté), ou perdu de vue. Sert aux missions.
export function sortDuConvoi(eco, id) { const c = convoiDe(eco, id); if (c) return { enRoute: true, lots: c.qty, vers: c.to, immobilise: (c.haltUntil || 0) > eco.day }; const l = (eco?.events || []).find((e) => e.type === 'livraison' && e.convoi === id); if (l) return { livre: true, jour: l.jour, lieu: l.localite, lots: l.quantite }; return (eco?.events || []).some((e) => e.type === 'convoi_pille' && e.convoi === id) ? { perdu: true } : { inconnu: true }; }
// Une attaque en cours : une part du chargement est perdue, le convoi ne repart pas avant le lendemain
export function attaquerConvoi(eco, id, { part = REGLES_CONVOI.attaque.part, par = 'inconnus' } = {}) { const c = convoiDe(eco, id); if (!c || c.qty <= 0) return null; const perdu = c.qty * Math.min(1, part); c.qty -= perdu; eco.ledger[c.good].perdu += perdu; c.haltUntil = Math.max(c.haltUntil || 0, eco.day + REGLES_CONVOI.attaque.immobilise); c.attaque = eco.day; noter(eco, 'perte_convoi', { convoi: id, bien: c.good, quantite: +perdu.toFixed(1), cause: 'attaque', par }); return { perdu, reste: c.qty }; }
// Les assaillants sont repoussés : le convoi repart ; rend ce qui a été sauvé (pour la prime, payée une fois)
export function secourirConvoi(eco, id, prix = 1) { const c = convoiDe(eco, id); if (!c || c.attaque == null || c.secouru) return null; c.secouru = eco.day; c.haltUntil = 0; noter(eco, 'convoi_secouru', { convoi: id, localite: c.to, bien: c.good, quantite: +c.qty.toFixed(1) }); const R = REGLES_CONVOI.secours; return { sauve: c.qty, prime: Math.max(R.min, Math.min(R.max, Math.round(valeurConvoi(c, prix) * R.prime))), vers: c.to, de: c.from }; }
// La compagnie pille le convoi : il n'arrivera pas. Ce qu'elle emporte et ce qui est gâché sortent tous deux du commerce.
export function pillerConvoi(eco, id) { const c = convoiDe(eco, id); if (!c) return null; const R = REGLES_CONVOI.pillage, lots = c.qty, pris = lots * R.emporte; eco.ledger[c.good].perdu += lots; c.qty = 0; c.status = 'pille'; eco.convoys = eco.convoys.filter((x) => x !== c); noter(eco, 'convoi_pille', { convoi: id, localite: c.to, origine: c.from, bien: c.good, quantite: +lots.toFixed(1), par: 'compagnie' }); return { bien: c.good, lots, pris, rations: VIVRES.includes(c.good) ? Math.min(R.max, Math.round(pris * R.rationsParLot)) : 0, vers: c.to, de: c.from, escorte: c.escort || 0 }; }
// La compagnie marche avec le convoi : elle compte comme des gardes de caravane tant qu'elle est là (le transit lit escorteJoueur)
export function escorterConvoi(eco, id, presente) { const c = convoiDe(eco, id); if (!c) return false; c.escorteJoueur = presente ? REGLES_CONVOI.escorte.gardes : 0; if (presente) c.escorteVue = eco.day; return true; }
export function primeEscorte(c, prix = 1) { const R = REGLES_CONVOI.escorte, etapes = Math.max(1, (c.path?.length || 1) - (c.index || 0)); return Math.max(R.min, Math.min(R.max, Math.round(valeurConvoi(c, prix) * R.base * Math.min(3, etapes)))); }
// Un convoi qu'un marchand du lieu voudrait voir escorté : il part d'ici ou y vient, par une route dangereuse ou après une attaque
export function convoiExpose(eco, lieu, risque = () => 0) { let best = null; for (const c of eco?.convoys || []) { if (c.status !== 'route' || (c.from !== lieu && c.to !== lieu) || c.escorteJoueur) continue; const seg = c.path?.[c.index], r = Math.max(seg ? risque(seg.id) : 0, c.attaque != null ? 0.5 : 0); if (r < 0.15) continue; if (!best || r > best.risque) best = { id: c.id, de: c.from, vers: c.to, bien: c.good, lots: c.qty, risque: r, etapes: Math.max(1, (c.path?.length || 1) - (c.index || 0)) }; } return best; }

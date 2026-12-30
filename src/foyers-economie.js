// Économie des foyers. Module pur. Les foyers ne forment PAS une seconde économie : la production, les stocks, les prix
// et la couverture alimentaire restent ceux de la simulation provinciale (src/economie.js), agrégés par localité. Cette
// couche RÉPARTIT ces conditions réelles entre les maisons : chacune a ses revenus (au prix du jour), ses dépenses (le
// panier du jour), son épargne, ses dettes et son patrimoine. Elle ne crée ni ne détruit aucune denrée et ne touche à
// aucun stock : elle lit la localité (prix, couverture, dégâts) et n'écrit que dans l'état des foyers. L'argent prêté
// passe d'un foyer à un autre du même lieu ; il n'est pas créé.
import { ageDe, present, vivant } from './foyers.js';

const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const BASE = { grain: 2, pain: 5, viande: 7, bois: 3, outils: 14 }; // prix de base des denrées (ceux de GOODS)
const TERRE = ['Fermier', 'Vigneron', 'Maraîchère', 'Bergère'], ATELIER = ['Tisserande', 'Apprenti', 'Cordonnier', 'Tailleur', 'Potier', 'Boulangère', 'Scieur', 'Tanneur', 'Charpentier', 'Tonnelier'], NEGOCE = ['Marchande', 'Fripier', 'Colporteur', 'Négociant'];
// Gain d'une journée de travail, en couronnes, aux conditions ordinaires
const GAIN = { Journalier: 1.0, 'Bûcheron': 1.3, Charbonnier: 1.2, Carrier: 1.3, Mineur: 1.4, Batelier: 1.4, 'Pêcheur': 1.2, Charretier: 1.4, 'Lavandière': 0.9, "Porteuse d'eau": 0.8, Servante: 0.8, Garde: 1.5, Milicien: 1.2, Scribe: 2.6, Palefrenier: 1.1, Postillon: 1.5, Mendiant: 0.3, 'Sage-femme': 1.1, Fossoyeur: 0.9 };
/* Réglages de l'économie des foyers (modifiables) */
export const REGLES = { gage: 1.1, rapportEmbauche: 0.45, reserveVille: 30, placesParAtelier: 2, arpentsParValet: 8, joursAide: 90 }; /* joursAide : l'aide (travaux, aumône) passe un mauvais moment, elle n'entretient pas la misère à vie — au plus tant de jours par an et par maison */
export const VALEUR = { betail: 15, outils: 10, terres: 40, atelier: 150 }; // prix de vente du patrimoine
const SEUILS = [8, 95, 420]; // richesse par bouche : misère < 6 ≤ modeste < 70 ≤ aisé < 320 ≤ riche

// État initial d'un foyer, tiré de son aisance de départ et de son métier. Tableau compact pour la sauvegarde.
export function etatInitial(F) { const u = (k) => hsh(F.id, 900 + k), a = F.aisance, noble = F.rang === 'noble', m = F.metier;
  return { ep: Math.round([4, 60, 260, 2600][a] * (0.6 + 0.8 * u(1))), de: 0, cr: null, // épargne, dette, créancier
    terres: noble ? 30 + Math.round(u(2) * 50) : TERRE.includes(m) ? [0, 2, 6, 14][a] + (a ? Math.round(u(2) * 2) : 0) : 0, betail: noble ? 6 : TERRE.includes(m) ? [0, 1, 4, 10][a] : 0,
    outils: m === 'Mendiant' || noble ? 0 : [1, 2, 3, 4][a], atelier: (ATELIER.includes(m) || NEGOCE.includes(m)) && a >= 2 && F.rang !== 'marginal' ? 1 : 0, // (les modestes louent leur échoppe)
    faim: 0, ai: a, mob: 0, mis: 0, jour: null, impots: 0, journal: [], parti: null }; }

const bouchesDe = (F, an) => F.membres.filter((m) => vivant(m, an) && an >= m.ne && !m.horsChamp);
const part = (m, an) => { const a = ageDe(m, an); return a < 4 ? 0.3 : a < 13 ? 0.55 : a >= 60 ? 0.8 : 1; };
export const richesse = (E) => E.ep - E.de + E.terres * VALEUR.terres + E.betail * VALEUR.betail + E.outils * VALEUR.outils + E.atelier * VALEUR.atelier;

// Revenu d'une journée. L : la localité, lue dans la simulation provinciale { prix, couverture, degats, saison }.
export function revenuDuJour(F, E, L, an) { const cap = 1 - (L.degats || 0) * 0.7, cov = L.couverture ?? 1, rel = (k) => (L.prix?.[k] ?? BASE[k]) / BASE[k]; let total = 0, terre = 0;
  const ouvrage = clamp(cap - (1 - cov) * 0.5, 0.25, 1) * (L.pression ?? 1); /* l'ouvrage se fait rare quand le lieu est sinistré, affamé, ou qu'il y a plus de bras que d'emplois */
  if (F.rang === 'noble') { terre = E.terres * 0.2 * cap * Math.sqrt(rel('grain')); total += terre + (F.membres.some((m) => ['justice', 'commandement', 'administration'].includes(m.charge) && present(m, an)) ? 4 : 0) + E.atelier * 2.4 * ouvrage; } /* un anobli garde ses affaires, tenues par des commis */
  for (const m of F.membres) { if (!present(m, an) || F.rang === 'noble') continue; const a = ageDe(m, an), job = m.metier || (m.lien === 'enfant' || m.lien === 'pupille' ? (m.place ? F.metier : 'Journalier') : null); if (!job || a < 13 || m.emploi) continue; /* un adolescent non placé dans la maison se loue au-dehors ; l'embauché est payé par son patron (voir jourDesFoyers) */
    const force = a < 18 ? 0.3 : a >= 74 || (a >= 60 && m.sante !== 'robuste') ? 0 : a >= 60 ? 0.6 : 1; if (!force) continue; let g;
    if (TERRE.includes(job)) { const g0 = m.lien === 'chef' || !F.membres.some((o) => o.lien === 'chef' && TERRE.includes(o.metier || '') && present(o, an)) ? (E.terres * 0.42 + E.betail * 0.14) * cap * Math.sqrt(rel('grain')) : 0.5 * ouvrage; terre += g0; g = g0 + (E.terres ? 0 : (g0 ? 0.6 : 1) * ouvrage); } // sans terre : on se loue
    else if (ATELIER.includes(job)) g = 1.7 * ouvrage * (E.outils ? 1 : 0.5) * (E.atelier ? 1.25 : 1);
    else if (NEGOCE.includes(job)) g = 1.9 * ouvrage * (E.atelier ? 1.4 : 1);
    else if (job === 'Mendiant') g = 0.3 * cov;
    else g = (GAIN[job] ?? 1) * (['Garde', 'Milicien', 'Scribe'].includes(job) ? 1 : ouvrage) * (m.sergent ? 1.5 : 1);
    total += g * force; }
  return { total, terre }; }

// Dépense d'une journée : le même panier pour tous, au prix du jour ; l'aisance règle la viande et le superflu.
export function depenseDuJour(F, E, L, an) { const rel = (k) => (L.prix?.[k] ?? BASE[k]) / BASE[k], n = bouchesDe(F, an).reduce((s, m) => s + part(m, an), 0), hiver = L.saison === 'hiver' ? 2 : 1;
  const vital = n * (0.42 * rel('pain') + 0.1 * hiver * rel('bois')), confort = n * ([0, 0.1, 0.3, 0.6][E.ai] * rel('viande') + [0.03, 0.1, 0.3, 1.2][E.ai] * rel('outils')) + (F.membres.some((m) => m.lien === 'domestique' && present(m, an)) ? 0.8 : 0);
  return { vital, confort, bouches: n }; }

// Un jour de la vie économique des foyers d'un lieu. foyers : ceux du lieu ; etats : { [id]: état } ; L : la localité ;
// ctx : { jour, an, voisins: [{ id, nom, couverture, prixPain }] }. Ne modifie que `etats`. Renvoie les faits du jour.
export function jourDesFoyers(foyers, etats, L, ctx) { const faits = [], an = ctx.an, note = (F, E, type, plus = {}) => { const f = { jour: ctx.jour, type, foyer: F.id, nom: F.nom, ...plus }; E.journal.push(f); if (E.journal.length > 6) E.journal.shift(); faits.push(f); };
  const vivants = foyers.filter((F) => etats[F.id] && !etats[F.id].parti && bouchesDe(F, an).length);
  /* Embauche réelle : un patron (atelier, grande terre) paie un gage au membre d'un foyer pauvre ; l'argent passe de l'un à l'autre, et l'ouvrage fait rapporte au patron un peu plus qu'il ne coûte. */
  const gages = {}, cap0 = 1 - (L.degats || 0) * 0.7, ouv = clamp(cap0 - (1 - (L.couverture ?? 1)) * 0.5, 0.25, 1);
  for (const F of vivants) for (const m of F.membres) { if (!m.emploi) continue; const P = etats[m.emploi], a = ageDe(m, an); if (!P || P.parti || P.ep < 8 || !present(m, an) || a < 13 || a >= 66) { delete m.emploi; delete m.apprentiDe; continue; } const g = (a < 18 ? 0.45 : REGLES.gage) * ouv; P.ep -= g; gages[m.emploi] = (gages[m.emploi] || 0) + g * REGLES.rapportEmbauche; gages[F.id] = (gages[F.id] || 0) + g; }
  for (const F of vivants) { const E = etats[F.id], R = revenuDuJour(F, E, L, an), D = depenseDuJour(F, E, L, an); E.jour = ctx.jour; R.total += gages[F.id] || 0;
    const taille = R.total * (F.rang === 'bourgeois' ? 0.1 : F.rang === 'noble' ? 0.04 : 0.06), dime = R.terre * 0.1, impot = taille + dime; if (ctx.caisse) { ctx.caisse.ville += taille; ctx.caisse.temple += dime; } /* la taille va à la ville, la dîme au temple : elles reviennent en travaux et en aumônes */
    const interet = E.de * 0.0009; let reste = E.ep + R.total - impot; E.impots += impot;
    /* aumône du temple et travaux de la ville, pour les maisons qui n'ont plus rien : payés par les caisses, tant qu'il y reste de quoi */
    if (Math.floor(ctx.jour / 400) !== E.aideAn) { E.aideAn = Math.floor(ctx.jour / 400); E.aideJours = 0; }
    if (ctx.caisse && reste < D.vital && !E.betail && !E.terres && !E.atelier && F.rang !== 'noble' && (E.aideJours || 0) < REGLES.joursAide) { const manque = D.vital - reste; E.aideJours = (E.aideJours || 0) + 1;
      if (E.mis >= 10 && ctx.caisse.ville > manque * 1.2 + REGLES.reserveVille) { const q = manque * 1.2; ctx.caisse.ville -= q; reste += q; if (!E.aide || ctx.jour - E.aide > 60) { E.aide = ctx.jour; note(F, E, 'travaux'); } }
      else if (ctx.caisse.temple > manque) { ctx.caisse.temple -= manque; reste += manque; if (!E.aide || ctx.jour - E.aide > 60) { E.aide = ctx.jour; note(F, E, 'aumone'); } } }
    // le créancier touche ses intérêts : l'argent passe d'une maison à l'autre
    if (interet > 0) { const C = etats[E.cr]; const paye = Math.min(interet, Math.max(0, reste)); reste -= paye; if (C && !C.parti) C.ep += paye; E.de += interet - paye; }
    let besoin = D.vital + (reste - D.vital > D.confort * 4 ? D.confort : Math.max(0, Math.min(D.confort, (reste - D.vital) * 0.25)));
    if (reste < D.vital) { // l'argent manque pour manger : vendre, puis emprunter
      const manque = () => D.vital * 20 - reste; // on cherche trois semaines de pain
      for (const b of ['betail', 'outils', 'terres', 'atelier']) { if (reste >= D.vital) break; if (b === 'outils' && E.outils <= 1) continue; /* on ne vend pas son dernier outil : c'est son gagne-pain */ while (E[b] > 0 && manque() > 0 && (b === 'betail' || b === 'outils' || manque() > VALEUR[b] * 0.3)) { E[b]--; if (ctx.domaine && (b === 'terres' || b === 'atelier')) ctx.domaine[b]++; /* la terre ne disparaît pas : elle va au domaine du lieu, où d'autres la rachèteront */ reste += VALEUR[b] * (L.couverture < 0.9 ? 0.7 : 1); note(F, E, 'vente', { bien: b }); if (b !== 'betail') break; } }
      if (reste < D.vital) { const plafond = 40 + R.total * 150, preteur = vivants.filter((G) => G !== F && etats[G.id].ep > 60 && etats[G.id].ai >= 2).sort((a, b) => etats[b.id].ep - etats[a.id].ep)[0];
        if (preteur && E.de < plafond && (!E.cr || E.cr === preteur.id || E.de < 1)) { const q = Math.min(plafond - E.de, D.vital * 14, etats[preteur.id].ep - 40); if (q > 0.5) { etats[preteur.id].ep -= q; reste += q; if (E.de < 1) note(F, E, 'emprunt', { creancier: preteur.nom, montant: Math.round(q) }); E.de += q; E.cr = preteur.id; } } }
      besoin = Math.min(D.vital, Math.max(0, reste)); }
    // la faim : ce que la bourse ne paie pas, et la disette du lieu, qui frappe d'abord les plus pauvres
    const nourri = clamp(besoin / D.vital, 0, 1) * clamp((L.couverture ?? 1) + [0, 0.05, 0.15, 0.3][E.ai], 0, 1);
    E.faim = clamp(E.faim + (nourri < 0.97 ? (1 - nourri) * 0.02 : -0.02), 0, 1); E.ep = reste - besoin;
    { const reserve = D.vital * [30, 60, 90, 400][E.ai]; if (E.ep > reserve) E.ep -= (E.ep - reserve) * [0.012, 0.012, 0.008, 0.004][E.ai]; } // train de vie : au-delà de deux mois de réserve, on dépense (fêtes, dots, aumônes, réparations)
    // faillite : une dette que rien ne pourra rembourser s'éteint ; le créancier saisit ce qui reste et perd le surplus
    if (E.de > 80 + R.total * 400) { const C = etats[E.cr]; if (C && !C.parti) for (const b of ['terres', 'betail', 'atelier']) { C[b] += E[b]; E[b] = 0; } note(F, E, 'faillite', { perdu: Math.round(E.de) }); E.de = 0; E.cr = null; }
    // remboursement : un foyer qui se refait rend ce qu'il doit
    if (E.de > 0 && E.ep > D.vital * 30) { const q = Math.min(E.de, (E.ep - D.vital * 30) * 0.2), C = etats[E.cr]; E.ep -= q; E.de -= q; if (C && !C.parti) C.ep += q; if (E.de < 0.5) { E.de = 0; E.cr = null; note(F, E, 'quitte'); } }
    // investissement : un foyer aisé rachète bêtes, terre, outils — auprès de personne en particulier, au prix du jour
    if (ctx.jour % 30 === Math.floor(hsh(F.id, 3) * 30) && E.de < 1) { const marge = E.ep - D.vital * 90; if (TERRE.includes(F.metier) && E.terres < 24 && marge > VALEUR.terres * (E.terres < 3 ? 1.2 : 3) && (!ctx.domaine || ctx.domaine.terres > 0)) { if (ctx.domaine) ctx.domaine.terres--; E.terres++; E.ep -= VALEUR.terres; note(F, E, 'achat', { bien: 'terres' }); } else if (!E.atelier && (ATELIER.includes(F.metier) || NEGOCE.includes(F.metier)) && marge > VALEUR.atelier) { if (ctx.domaine?.atelier > 0) ctx.domaine.atelier--; E.atelier = 1; E.ep -= VALEUR.atelier; note(F, E, 'achat', { bien: 'atelier' }); } else if ((E.outils < 1 || (E.outils < 2 && E.ai >= 1)) && F.metier !== 'Mendiant' && F.rang !== 'noble' && (marge > VALEUR.outils || (E.outils < 1 && E.ep > VALEUR.outils * 1.5))) { E.outils++; E.ep -= VALEUR.outils; } }
    // mobilité : l'aisance suit la richesse par bouche, avec une marge pour ne pas osciller
    if (ctx.jour % 10 === Math.floor(hsh(F.id, 4) * 10)) { const r = richesse(E) / Math.max(1, D.bouches), cible = r < SEUILS[0] ? 0 : r < SEUILS[1] ? 1 : r < SEUILS[2] ? 2 : 3;
      const sens = cible < E.ai && r < [0, SEUILS[0], SEUILS[1], SEUILS[2]][E.ai] * 0.75 ? -1 : cible > E.ai && r > SEUILS[E.ai] * 1.35 ? 1 : 0; E.mob = sens && Math.sign(E.mob || 0) === sens ? E.mob + sens : sens; // il faut que cela dure : six contrôles de suite, soit deux mois
      if (E.mob <= -6) { E.ai--; E.mob = 0; note(F, E, 'ruine', { vers: E.ai }); } else if (E.mob >= 6) { E.ai++; E.mob = 0; note(F, E, 'essor', { vers: E.ai }); } }
    // misère durable : mendicité, puis départ vers un lieu mieux pourvu, s'il en est un de connu
    const perdu = E.ep < D.vital && E.faim > 0.25 && !E.betail && !E.terres && !E.atelier; E.mis = perdu ? E.mis + 1 : Math.max(0, E.mis - 2);
    if (E.mis === 20 && F.metier !== 'Mendiant') note(F, E, 'mendicite');
    if (E.mis >= 130 && F.rang !== 'noble' && hsh(F.id, 7) < 0.6 && (E.mis - 130) % 30 === 0) { const v = (ctx.voisins || []).filter((q) => q.couverture > (L.couverture ?? 1) + 0.05 || (q.couverture >= 0.97 && q.prixPain < (L.prix?.pain ?? BASE.pain) * 0.85)).sort((a, b) => b.couverture - a.couverture || a.prixPain - b.prixPain).slice(0, 3).sort((a, b) => hsh(F.id + a.id, 8) - hsh(F.id + b.id, 8))[0]; if (v) { /* pas tous au même endroit */ E.parti = { jour: ctx.jour, vers: v.id, nom: v.nom }; note(F, E, 'depart', { vers: v.nom }); for (const G of vivants) if (etats[G.id].cr === F.id) etats[G.id].cr = null; } } }
  return faits; }

// Détresse d'un lieu : part de ses foyers connus dans la misère, mendiants ou partis. De 0 à 1.
export function detresse(foyers, etats) { const L = foyers.filter((F) => etats[F.id]); if (!L.length) return 0; return L.filter((F) => { const E = etats[F.id]; return E.parti || E.mis >= 20 || (E.ai === 0 && E.faim > 0.3); }).length / L.length; }
export const mendie = (E) => !!E && !E.parti && E.mis >= 20;
// Somme de l'argent des foyers d'un lieu (épargnes) : sert aux tests de conservation
export const masse = (etats) => Object.values(etats).reduce((s, E) => s + E.ep, 0);

// Installation : les états de départ sont tirés, puis les foyers vivent huit mois aux conditions ordinaires, sans voisins
// (donc sans départ). Ce qu'on voit à la première visite est un équilibre, pas un tirage ; les journaux repartent à zéro.
export function installer(foyers, etats, an = 2522) { const L = { prix: { ...BASE, viande: 7 }, couverture: 1, degats: 0, saison: 'été' };
  for (const F of foyers) etats[F.id] ??= etatInitial(F); for (let d = -240; d < 0; d++) jourDesFoyers(foyers, etats, { ...L, saison: d < -120 ? 'hiver' : 'été' }, { jour: d + 240, an, voisins: [] });
  for (const F of foyers) { const E = etats[F.id]; E.journal = []; E.impots = 0; E.jour = null; E.mob = 0; E.mis = Math.min(E.mis, 20); } return etats; }

/* Embauche (une fois par mois) : chaque patron — un atelier, ou une terre trop grande pour ses bras — prend des gens des
   foyers les plus pauvres ; les adolescents y entrent en apprentissage et y apprennent le métier. foyers : ceux du lieu. */
export function embaucher(foyers, etats, an) { const faits = [], actifs = (F) => F.membres.filter((m) => { const a = ageDe(m, an); return present(m, an) && a >= 16 && a < 60 && !m.emploi && m.lien !== 'domestique'; });
  const pris = {}; for (const F of foyers) for (const m of F.membres) if (m.emploi) pris[m.emploi] = (pris[m.emploi] || 0) + 1;
  const patrons = foyers.filter((F) => { const E = etats[F.id]; return E && !E.parti && E.ep > 40 && (E.atelier > 0 || E.terres >= REGLES.arpentsParValet); }).map((F) => { const E = etats[F.id]; return { F, places: E.atelier * REGLES.placesParAtelier + Math.max(0, Math.floor(E.terres / REGLES.arpentsParValet) - actifs(F).length) - (pris[F.id] || 0) }; }).filter((p) => p.places > 0).sort((a, b) => etats[b.F.id].ep - etats[a.F.id].ep);
  const pauvres = foyers.filter((F) => { const E = etats[F.id]; return E && !E.parti && E.ai === 0 && F.rang !== 'noble' && !F.institution; }).sort((a, b) => etats[b.id].mis - etats[a.id].mis || etats[a.id].ep - etats[b.id].ep);
  for (const p of patrons) for (const F of pauvres) { if (p.places <= 0) break; if (F === p.F) continue; const m = F.membres.filter((o) => { const a = ageDe(o, an); return present(o, an) && a >= 13 && a < 60 && !o.emploi && o.lien !== 'chef' || (o.lien === 'chef' && a < 60 && !o.emploi && (!o.metier || o.metier === 'Mendiant' || o.metier === 'Journalier')); }).sort((a, b) => b.ne - a.ne)[0]; if (!m) continue;
    m.emploi = p.F.id; m.depuis = an; if (p.F.metier && etats[p.F.id].atelier) m.apprentiDe = p.F.metier; p.places--; faits.push({ type: 'embauche', pid: m.pid, nom: `${m.prenom} ${m.nom}`, chez: p.F.nom, metier: m.apprentiDe || null }); }
  /* le métier s'apprend : deux ans chez un maître, et l'on sait son métier */
  for (const F of foyers) for (const m of F.membres) if (m.emploi && m.apprentiDe && an - (m.depuis ?? an) >= 2 && ageDe(m, an) >= 16 && m.metier !== m.apprentiDe) { m.metier = m.apprentiDe; faits.push({ type: 'metier_appris', pid: m.pid, nom: `${m.prenom} ${m.nom}`, metier: m.metier }); }
  return faits; }

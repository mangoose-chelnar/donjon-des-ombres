// Familles, société, démographie. Module pur (aucun import) : les foyers d'un lieu sont tirés de son identité, donc
// stables d'une visite et d'une partie à l'autre. On génère les foyers AVANT les individus : un nom, un rang, une aisance,
// un métier de maison, puis ses membres (chef, conjoint, enfants, aïeul, domestique), avec leur année de naissance. L'âge
// se déduit de la date : les enfants grandissent, les apprentis s'établissent, les anciens meurent, des enfants naissent.
// Le rang (noble, bourgeois, peuple, marginal) et l'aisance (misère, modeste, aisé, riche) sont deux choses distinctes.

import { apparenceDe, peupleDe, ageDuPeuple } from './apparence.js';
export { ageDuPeuple };
export const AN0 = 2522, JOURS_AN = 400;
export const anDe = (jour) => AN0 + jour / JOURS_AN; // jour : jours écoulés depuis le début de la partie
export const RANGS = ['marginal', 'peuple', 'bourgeois', 'noble'], AISANCES = ['misère', 'modeste', 'aisé', 'riche'];
export const TAILLE = { enfant: 1.15, adolescent: 1.55, adulte: 1.76, ancien: 1.66 };

const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
const PH = ['Albrecht', 'Bruno', 'Dieter', 'Emil', 'Fritz', 'Gerhard', 'Hans', 'Heinrich', 'Jorg', 'Karl', 'Lothar', 'Lukas', 'Manfred', 'Oskar', 'Rolf', 'Udo', 'Werner', 'Konrad', 'Matthias', 'Wilhelm', 'Stefan', 'Gunther', 'Anton', 'Ludwig'];
const PF = ['Anna', 'Berta', 'Clara', 'Elsa', 'Frieda', 'Gisela', 'Greta', 'Hilda', 'Ilse', 'Katrin', 'Marta', 'Ottilie', 'Sigrid', 'Ulrike', 'Liesel', 'Hedwig', 'Margit', 'Trude', 'Johanna', 'Elke', 'Brunhilde', 'Lotte'];
const NOMS = ['Baumann', 'Brauer', 'Fischer', 'Hoffmann', 'Kessler', 'Krüger', 'Lang', 'Müller', 'Richter', 'Schäfer', 'Schmied', 'Vogel', 'Weber', 'Zimmermann', 'Holzer', 'Steiner', 'Wirth', 'Kohl', 'Becker', 'Schreiber', 'Keller', 'Wagner', 'Brandt', 'Huber', 'Koch', 'Lehmann'];
const NOMS_NOBLES = ['von Auerbach', 'von Halstedt', 'von Kreutzen', 'von Raukov', 'von Stolpe', 'von Wallenrode', 'von Dunkelberg', 'von Erlach'];

// Le même métier, dit pour un homme et pour une femme (la clé est celle de JOBS, dans people.js)
export const GENRE = { Fermier: ['Fermier', 'Fermière'], 'Bergère': ['Berger', 'Bergère'], Journalier: ['Journalier', 'Journalière'], Vigneron: ['Vigneron', 'Vigneronne'], 'Maraîchère': ['Maraîcher', 'Maraîchère'],
  'Bûcheron': ['Bûcheron', 'Bûcheronne'], Charretier: ['Charretier', 'Charretière'], Charbonnier: ['Charbonnier', 'Charbonnière'], Carrier: ['Carrier', 'Carrière'], Mineur: ['Mineur', 'Mineuse'], Batelier: ['Batelier', 'Batelière'], 'Pêcheur': ['Pêcheur', 'Pêcheuse'], Colporteur: ['Colporteur', 'Colporteuse'],
  'Lavandière': ['Blanchisseur', 'Lavandière'], "Porteuse d'eau": ["Porteur d'eau", "Porteuse d'eau"], Tisserande: ['Tisserand', 'Tisserande'], Apprenti: ['Compagnon', 'Ouvrière'], Servante: ['Valet', 'Servante'], Cordonnier: ['Cordonnier', 'Cordonnière'], Tailleur: ['Tailleur', 'Couturière'], Potier: ['Potier', 'Potière'], Scribe: ['Scribe', 'Scribe'],
  Marchande: ['Marchand', 'Marchande'], Fripier: ['Fripier', 'Fripière'], 'Boulangère': ['Boulanger', 'Boulangère'], Garde: ['Garde', 'Garde'], Milicien: ['Milicien', 'Milicienne'], Mendiant: ['Mendiant', 'Mendiante'], Palefrenier: ['Palefrenier', 'Palefrenière'], Postillon: ['Postillon', 'Postillon'],
  Scieur: ['Scieur', 'Scieuse'], Tanneur: ['Tanneur', 'Tanneuse'], Charpentier: ['Charpentier', 'Charpentière'], Tonnelier: ['Tonnelier', 'Tonnelière'], 'Négociant': ['Négociant', 'Négociante'], 'Sage-femme': ['Accoucheur', 'Sage-femme'], Fossoyeur: ['Fossoyeur', 'Fossoyeuse'] };
const ARMES = ['Garde', 'Milicien'], NOTABLES = ['Marchande', 'Scribe', 'Tailleur', 'Fripier', 'Boulangère'], ATELIER = ['Tisserande', 'Apprenti', 'Cordonnier', 'Tailleur', 'Potier', 'Boulangère', 'Scieur', 'Tanneur', 'Charpentier', 'Tonnelier'];
// Ce que fait le conjoint quand il ne partage pas le métier de la maison
const APPOINT = { homme: ['Journalier', 'Charretier', 'Colporteur'], femme: ['Tisserande', 'Lavandière', 'Marchande', 'Maraîchère'] };
// Métier → tenue des packs PNJ, et accessoire tenu en main (pack V2)
const TENUE = { Fermier: 'paysan', Journalier: 'paysan', Vigneron: 'paysan', 'Maraîchère': 'paysan', 'Bergère': 'berger', 'Bûcheron': 'bucheron', Charbonnier: 'bucheron', Carrier: 'mineur', Mineur: 'mineur', Marchande: 'marchand', Fripier: 'marchand', Colporteur: 'marchand', 'Boulangère': 'boulanger',
  Scribe: 'scribe', 'Lavandière': 'lavandiere', Tailleur: 'tailleur', 'Pêcheur': 'pecheur', Batelier: 'pecheur', Servante: 'servante', Potier: 'potier', "Porteuse d'eau": 'porteur_eau', Charretier: 'charretier', Postillon: 'charretier', Cordonnier: 'cordonnier', Milicien: 'milicien' };
export const ACCESSOIRE = { berger: 'baton_berger', lavandiere: 'linge', porteur_eau: 'seau', scribe: 'registre', tailleur: 'etoffe', pecheur: 'panier', charretier: 'sacoche', servante: 'balai', cordonnier: 'marteau', potier: 'panier', milicien: 'lance', hallebardier: 'hallebarde', sergent: 'lance', patrouilleur: 'lanterne' };
const V1 = ['civil', 'paysan', 'bucheron', 'mineur', 'marchand', 'boulanger', 'boucher', 'forgeron', 'herboriste', 'cartographe', 'pretre', 'garde', 'lancier', 'officier'], V2 = ['sergent', 'patrouilleur', 'lavandiere', 'tailleur', 'pecheur', 'hallebardier', 'arbaletrier', 'servante', 'aubergiste', 'milicien', 'berger', 'potier', 'porteur_eau', 'scribe', 'charretier', 'cordonnier'];
// Accessoires (pa_) et pièces de tenue (pt_) des packs PNJ ; les corps pn_ ont été retirés du dépôt (remplacés par src/personnages.js)
/* Seuls les accessoires viennent encore de fichiers (pack V2) ; les personnages sont construits par src/personnages.js */
export const PNJ_MODELS = ['houe', 'fourche', 'panier', 'baton_berger', 'hache', 'pioche', 'marteau', 'etoffe', 'pelote', 'pain', 'balai', 'linge', 'seau', 'registre', 'bourse', 'sacoche', 'rame', 'canne', 'jouet_cheval', 'chope', 'lanterne', 'livre', 'fiole', 'fagot', 'faux'].map((a) => `pa_${a}`);

const pris = (liste, cle, k, deja) => { const d = Math.floor(hsh(cle, k) * liste.length); for (let i = 0; i < liste.length; i++) { const v = liste[(d + i) % liste.length]; if (!deja.includes(v)) return v; } return liste[d]; };

// Les foyers d'un lieu. zid : identité du lieu ; quota : nombre d'habitants à montrer ; lots : maisons habitables
// ({ wealth: 'poor'|'mid'|'rich'|null }) ; metiers : métiers du lieu ; ville, temple : ce que le lieu offre.
// Renvoie { foyers, presents (les quota premiers habitants visibles au début), avenir (enfants trop jeunes ou à naître) }.
export function genererFoyers({ zid, quota, lots, metiers, ville, temple }) {
  const foyers = [], presents = [], avenir = []; let i = 0;
  while (presents.length < quota && i < quota * 2 + 4) { const cle = `${zid}:f${i}`, u = (k) => hsh(cle, k), lot = lots.length ? Math.floor(u(1) * lots.length) : -1, w = lots[lot]?.wealth || null;
    let metier = metiers[Math.floor(u(2) * metiers.length)] || 'Journalier';
    const garde = ARMES.includes(metier), chambree = garde && u(3) < 0.3;
    // rang et aisance : deux tirages distincts
    let rang = metier === 'Mendiant' ? 'marginal' : garde ? 'peuple' : ville ? (w === 'rich' ? (u(4) < 0.3 ? 'noble' : 'bourgeois') : w === 'mid' ? (NOTABLES.includes(metier) || u(4) < 0.25 ? 'bourgeois' : 'peuple') : 'peuple') : u(4) < 0.03 ? 'noble' : 'peuple';
    let aisance = rang === 'marginal' ? 0 : garde ? 1 : ville ? (w === 'rich' ? (u(5) < 0.45 ? 2 : 3) : w === 'mid' ? (u(5) < 0.65 ? 1 : 2) : u(5) < 0.6 ? 0 : 1) : u(5) < 0.25 ? 0 : u(5) < 0.75 ? 1 : u(5) < 0.95 ? 2 : 3;
    if (rang === 'bourgeois' && !NOTABLES.includes(metier) && !ATELIER.includes(metier)) metier = [...NOTABLES, ...ATELIER.filter((x) => x !== 'Apprenti')][Math.floor(u(32) * 9)]; // un bourgeois tient boutique ou atelier
    if (rang === 'noble') aisance = u(6) < 0.25 ? 1 : Math.max(2, aisance); // noblesse ruinée : le rang reste, pas l'argent
    if (rang === 'bourgeois' && aisance < 1) aisance = 1;
    const nom = rang === 'noble' ? NOMS_NOBLES[Math.floor(u(7) * NOMS_NOBLES.length)] : NOMS[Math.floor(u(7) * NOMS.length)];
    const F = { id: cle, nom, rang, aisance, metier: rang === 'noble' ? null : metier, lot, ville: !!ville, temple: !!temple, chambree, membres: [] }, prenoms = [];
    const ajoute = (lien, sexe, age, plus = {}) => { const k = 100 + F.membres.length * 13, prenom = pris(sexe === 'femme' ? PF : PH, cle, k, prenoms); prenoms.push(prenom);
      const vie = Math.max(age + 1.3 + 9 * hsh(cle, k + 1), 56 + 30 * hsh(cle, k + 2)); // durée de vie : on est vivant au début de la partie
      const m = { fid: cle, lien, sexe, prenom, nom: plus.nom || nom, ne: AN0 - age - hsh(cle, k + 3), terme: 0, sante: hsh(cle, k + 4) < 0.55 ? 'robuste' : 'fragile', metier: null, ...plus }; m.terme = m.ne + vie; F.membres.push(m); return m; };
    if (chambree) { // chambrée du guet : de jeunes soldats sans famille
      F.nom = 'chambrée du guet'; for (let k = 0, n = 2 + Math.floor(u(8) * 2); k < n; k++) ajoute(k ? 'camarade' : 'chef', u(9 + k) < 0.82 ? 'homme' : 'femme', 17 + Math.floor(u(12 + k) * 14), { metier, nom: NOMS[Math.floor(u(15 + k) * NOMS.length)] });
    } else {
      const sx = u(8) < (garde ? 0.85 : 0.76) ? 'homme' : 'femme', autre = sx === 'homme' ? 'femme' : 'homme', ageChef = (garde ? 24 : 23) + Math.floor(u(9) * (garde ? 38 : 36));
      const charge = rang === 'noble' ? ['terres', 'justice', 'commandement', 'administration'][Math.floor(u(10) * 4)] : null;
      const chef = ajoute('chef', sx, ageChef, { metier: F.metier, charge });
      const conjoint = ageChef > 23 && u(11) < 0.8 ? ajoute('conjoint', autre, Math.max(19, ageChef + Math.round((sx === 'homme' ? -1 : 1) * (u(12) * 9 - 2))), { metier: rang === 'noble' ? null : garde || u(13) < 0.45 ? APPOINT[autre][Math.floor(u(14) * APPOINT[autre].length)] : F.metier === 'Mendiant' ? 'Mendiant' : F.metier, charge: rang === 'noble' ? 'maison' : null }) : null;
      if (conjoint) { const mere = sx === 'femme' ? chef : conjoint, ageMere = AN0 - mere.ne, n = [0, 1, 1, 2, 2, 3, 3, 4, 5][Math.floor(u(15) * 9)]; let a = ageMere - 19 - Math.floor(u(16) * 5);
        for (let k = 0; k < n && a > -6; k++) { if (ageMere - a <= 44) { const s = u(20 + k) < 0.5 ? 'homme' : 'femme';
          if (a < 20) ajoute('enfant', s, a, { instruction: rang === 'noble' && aisance >= 2 ? 'precepteur' : temple && (aisance >= 2 || (aisance === 1 && u(30 + k) < 0.3)) ? 'temple' : null, place: u(40 + k) < 0.7 }); // place : en apprentissage dans la maison
          else if (k === 0 && u(26) < 0.3 && rang !== 'noble') ajoute('enfant', s, a, { metier: F.metier, place: true }); } // un aîné resté pour reprendre la maison
          a -= 2 + Math.floor(u(50 + k) * 4); } }
      if (u(17) < 0.3) { const a = ageChef + 21 + Math.floor(u(18) * 12); if (a >= 55) ajoute('aieul', u(19) < 0.42 ? 'homme' : 'femme', a, { metier: F.metier, charge: rang === 'noble' ? 'retraite' : null }); }
      if (aisance >= 2 && rang !== 'peuple' ? u(27) < 0.75 : aisance >= 3) ajoute('domestique', u(28) < 0.3 ? 'homme' : 'femme', 15 + Math.floor(u(29) * 34), { metier: 'Servante', nom: NOMS[Math.floor(u(31) * NOMS.length)] });
    }
    if (garde) for (const m of F.membres) if (m.metier === metier) m.sergent = AN0 - m.ne >= 30 && hsh(cle, 60 + F.membres.indexOf(m)) < 0.14;
    F.membres.forEach((m, k) => { m.rang = F.rang; m.cle = `${cle}:m${k}`; });
    for (const m of F.membres) { if (AN0 - m.ne >= 4) { if (presents.length < quota) presents.push(m); else m.horsChamp = true; } else avenir.push(m); }
    foyers.push(F); i++; }
  return { foyers, presents, avenir: avenir.filter((m) => !m.horsChamp) };
}

export const aisanceDe = (F) => F.eco?.ai ?? F.aisance; // l'aisance du jour (économie des foyers), sinon celle de départ
export const ageDe = (m, an) => Math.floor(an - m.ne);
export const trancheDe = (age) => (age < 13 ? 'enfant' : age < 18 ? 'adolescent' : age < 60 ? 'adulte' : 'ancien');
export const vivant = (m, an) => an < m.terme, present = (m, an) => vivant(m, an) && an - m.ne >= 4 && !m.horsChamp;
const metierDit = (job, f) => (GENRE[job]?.[f] || job).toLowerCase();

// Ce qu'est un membre à une date : âge, tranche, titre, métier exercé, tenue. F : son foyer.
export function profilDe(m, F, an) { const ans = ageDe(m, an), age = trancheDe(ans), f = m.sexe === 'femme' ? 1 : 0, noble = F.rang === 'noble', garde = ARMES.includes(m.metier || '');
  const ais = aisanceDe(F), cond = ['pauvre', 'commun', 'bourgeois', noble ? 'noble' : 'bourgeois'][ais]; // la tenue suit la fortune du jour : un marchand ruiné perd ses beaux habits
  let job = null, title, tenue = 'civil', grade = null, accessoire = null;
  if (age === 'enfant') title = f ? 'Fillette' : 'Garçon';
  else if (age === 'adolescent') { if (noble) title = f ? 'Demoiselle' : 'Damoiseau'; else if (garde && ans >= 16) { job = m.metier; grade = 'recrue'; title = 'Recrue du guet'; } else if (m.lien === 'domestique') { job = 'Servante'; title = f ? 'Petite servante' : 'Jeune valet'; } else if (m.place && F.metier && F.metier !== 'Mendiant') { job = F.metier; title = `${f ? 'Apprentie' : 'Apprenti'} ${metierDit(F.metier === 'Apprenti' ? 'Tisserande' : F.metier, f)}`; } else title = f ? 'Jeune fille' : 'Jeune homme'; }
  else if (noble) { const c = m.charge; job = null; title = age === 'ancien' && c !== 'terres' && c !== 'justice' ? (f ? 'Douairière' : 'Vieux seigneur') : c === 'justice' ? 'Juge seigneurial' : c === 'commandement' ? (f ? 'Dame capitaine de la milice' : 'Capitaine de la milice') : c === 'administration' ? (f ? 'Échevine' : 'Échevin') : c === 'terres' ? (f ? 'Dame du domaine' : 'Seigneur du domaine') : f ? 'Dame' : 'Sieur'; }
  else if (garde && (age === 'adulte' || (m.sante === 'robuste' && ans < 66))) { job = m.metier; grade = m.sergent ? 'sergent' : ans < 21 ? 'recrue' : ans >= 45 ? 'veteran' : 'soldat'; title = grade === 'sergent' ? 'Sergent du guet' : grade === 'recrue' ? 'Recrue du guet' : grade === 'veteran' ? (m.metier === 'Milicien' ? 'Vétéran de la milice' : 'Vétéran du guet') : GENRE[m.metier][f]; }
  else if (age === 'ancien') { const actif = m.metier && m.sante === 'robuste' && ans < 74 && m.metier !== 'Mendiant'; job = actif ? m.metier : m.metier === 'Mendiant' ? 'Mendiant' : null; title = actif ? `${f ? 'Vieille' : 'Vieux'} ${metierDit(m.metier, f)}` : m.metier === 'Mendiant' ? GENRE.Mendiant[f] : f ? 'Aïeule' : 'Aïeul'; }
  else { job = m.metier || F.metier; title = !job ? (f ? 'Ménagère' : 'Homme de peine') : F.rang === 'bourgeois' && m.lien === 'chef' && ATELIER.includes(job) ? `${f ? 'Maîtresse' : 'Maître'} ${metierDit(job === 'Apprenti' ? 'Tisserande' : job, f)}` : GENRE[job]?.[f] || job; }
  if (age === 'adulte' && job) tenue = grade ? (grade === 'sergent' ? 'sergent' : m.metier === 'Milicien' ? ['milicien', 'lancier', 'hallebardier'][Math.floor(hsh(m.cle, 5) * 3)] : ['garde', 'patrouilleur', 'arbaletrier', 'hallebardier'][Math.floor(hsh(m.cle, 5) * 4)]) : TENUE[job] || 'civil';
  if (age === 'adulte' && noble && m.charge === 'commandement') tenue = 'officier';
  accessoire = age === 'ancien' && m.sante === 'fragile' ? 'canne' : age === 'enfant' && ais >= 2 && hsh(m.cle, 6) < 0.5 ? 'jouet_cheval' : ACCESSOIRE[tenue] || null;
  const pieces = age !== 'adulte' && age !== 'ancien' ? [] : [job && ATELIER.includes(job) || tenue === 'servante' ? 'tablier' : null, f && m.lien !== 'enfant' && !grade && !noble ? 'coiffe' : null, (noble && ais >= 2) || grade === 'veteran' || grade === 'sergent' ? 'cape' : null].filter(Boolean).map((p) => `pt_${cond}_${p}`);
  const race = m.race || 'humain', PE = peupleDe(race); if (race !== 'humain') title = `${title} ${PE.nom[f]}`; /* le peuple se dit dans le titre : « Potier nain », « Boulangère halfeline » */
  return { race, ansDits: ageDuPeuple(ans, race), ans, age, sexe: m.sexe, rang: F.rang, aisance: ais, job, grade, title, name: `${m.prenom} ${m.nom}`, metier: noble ? 'noble' : m.metier || F.metier || '', h: TAILLE[age] * (age === 'enfant' ? 0.78 + 0.035 * Math.min(12, ans) * 0.75 : 1) * (f && age !== 'enfant' ? 0.96 : 1) * PE.taille,
    art: { kind: 'perso', spec: apparenceDe(m.pid || m.cle, m.sexe, ans, { rang: F.rang, aisance: ais, metier: age === 'enfant' ? null : job, grade, lien: m.lien, sante: m.sante, saison: horloge.saison, race }) }, cond, tenue, accessoire, pieces }; } /* l'allure : décrite par src/apparence.js, construite par src/personnages.js */

// Qui tire l'eau aujourd'hui : le domestique s'il y en a un ; sinon, à tour de rôle, ceux de la maison qui le peuvent
// (ni trop jeunes ni trop vieux, ni soldats, ni nobles) — d'abord ceux qui ne travaillent pas au-dehors.
export function corveeDuJour(F, jour, an) { const la = F.membres.filter((m) => present(m, an)), dom = la.filter((m) => m.lien === 'domestique' && ageDe(m, an) >= 12); if (dom.length) return dom[jour % dom.length].cle;
  if (F.rang === 'noble') return null; const peut = la.filter((m) => { const a = ageDe(m, an); return a >= 8 && (a < 66 || m.sante === 'robuste') && a < 76 && !ARMES.includes(m.metier || ''); });
  const libres = peut.filter((m) => { const a = ageDe(m, an); return a < 18 || a >= 60 || !m.metier || ATELIER.includes(m.metier); }), L = libres.length ? libres : peut; return L.length ? L[(jour + Math.floor(hsh(F.id, 9) * 7)) % L.length].cle : null; }

// Besoin du foyer : bouches à nourrir par bras qui travaillent. Règle la longueur de la journée de ses adultes (en heures).
export function effortDe(F, an) { const la = F.membres.filter((m) => present(m, an) || (vivant(m, an) && an - m.ne >= 0)), bras = la.filter((m) => { const a = ageDe(m, an); return a >= 14 && (a < 60 || (m.sante === 'robuste' && a < 74)) && (m.metier || F.metier); }).length || 1;
  return Math.max(-0.6, Math.min(1.2, (la.length / bras - 1.6) * 0.7 + [0.5, 0, -0.4, -0.6][aisanceDe(F)])); }

const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
export const ansDits = (a) => (a < 1 ? 'au berceau' : a < 20 ? `${NOMBRES[a]} an${a > 1 ? 's' : ''}` : `${a} ans`);
// Les proches d'un membre, tels qu'il les nomme : [{ m, lien: 'mon mari', vivant, ans, occupation }]
export function prochesDe(m, F, an) { const moi = m.lien, out = [];
  for (const o of F.membres) { if (o === m) continue; const f = o.sexe === 'femme', l = o.lien; let lien;
    if (F.chambree) lien = 'mon camarade de chambrée';
    else if (moi === 'domestique') lien = l === 'chef' ? (f ? 'ma maîtresse' : 'mon maître') : l === 'conjoint' ? (f ? "l'épouse de mon maître" : "l'époux de ma maîtresse") : l === 'enfant' ? (f ? 'la fille de la maison' : 'le fils de la maison') : l === 'aieul' ? (f ? 'la vieille dame' : 'le vieux monsieur') : 'un autre domestique';
    else if (l === 'domestique') lien = f ? 'notre servante' : 'notre valet';
    else if (moi === 'chef') lien = l === 'conjoint' ? (f ? 'ma femme' : 'mon mari') : l === 'enfant' ? (f ? 'ma fille' : 'mon fils') : f ? 'ma mère' : 'mon père';
    else if (moi === 'conjoint') lien = l === 'chef' ? (f ? 'ma femme' : 'mon mari') : l === 'enfant' ? (f ? 'ma fille' : 'mon fils') : f ? 'ma belle-mère' : 'mon beau-père';
    else if (moi === 'enfant') lien = l === 'enfant' ? (f ? 'ma sœur' : 'mon frère') : l === 'aieul' ? (f ? 'ma grand-mère' : 'mon grand-père') : f ? 'ma mère' : 'mon père';
    else lien = l === 'chef' ? (f ? 'ma fille' : 'mon fils') : l === 'conjoint' ? (f ? 'ma bru' : 'mon gendre') : l === 'enfant' ? (f ? 'ma petite-fille' : 'mon petit-fils') : f ? 'ma sœur' : 'mon frère';
    const ans = ageDe(o, an); if (ans < 0) continue; const p = profilDe(o, F, an);
    out.push({ m: o, lien, vivant: vivant(o, an), mortDepuis: an - o.terme, ans, occupation: p.age === 'enfant' ? (ans < 4 ? 'encore tout petit' : ansDits(ans)) : p.title.toLowerCase() }); }
  return out; }

// L'horloge du monde (l'année en cours), tenue à jour par le jeu ; et l'application d'un profil à un habitant du lieu.
export const horloge = { an: AN0, saison: null };
export function appliquer(n, an = horloge.an) { const m = n.membre, F = n.foyer; if (!m || !F) return n; const p = profilDe(m, F, an);
  Object.assign(n, { name: p.name, title: p.title, age: p.age, ans: p.ans, ansDits: p.ansDits, sexe: p.sexe, rang: p.rang, aisance: p.aisance, job: p.job, grade: p.grade, metier: p.metier, h: p.h, art: p.art, absent: !present(m, an) || !!F.eco?.parti, face: p.art.spec.portrait, race: p.race }); return n; } // (foyer parti chercher fortune ailleurs : absent)

export { PH as PRENOMS_H, PF as PRENOMS_F, NOMS_NOBLES };

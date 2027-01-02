// Garnisons, patrouilles, cavalerie et alertes de l'Empire (lot A14 et ses deux compléments). Règles pures : ce module ne
// crée aucun soldat. Il dit, pour une garnison réelle et ses effectifs du jour, qui peut sortir, où, combien de temps, et
// ce qu'une alerte reçue peut mobiliser. La simulation (populations.js) applique ces décisions à ses propres effectifs.
// Architecture commune aux futures factions organisées : les tables REGLES peuvent être remplacées (troisième argument).
// Toutes les valeurs sont des propositions d'équilibrage, adaptées à l'échelle de la carte.
export const REGLES = {
  /* plafonds indicatifs par lieu (effectif total, soldats dehors, cavaliers) : des bornes de contrôle, jamais des quotas */
  plafonds: { hameau: [4, 0, 0], petit_village: [12, 3, 0], grand_village: [30, 6, 2], bourg: [80, 16, 6], petite_ville: [200, 40, 20], grande_ville: [800, 160, 80], capitale: [3000, 600, 300], tour_de_guet: [12, 4, 2], fortin: [50, 10, 8], forteresse: [500, 100, 100], commanderie: [150, 60, 150] },
  repartition: { garde: 0.35, repos: 0.25, reserve: 0.2, patrouille: 0.2 },
  defenseMinimale: 2,                                   /* hommes qui ne quittent jamais les murs */
  indisponibles: 0.05,                                  /* malades et blessés ordinaires */
  chemins: { chaussee: 100, grande: 80, militaire: 75, route: 65, chemin: 40, agricole: 20, forestier: 10, sentier: 5, abandonnee: 0, hors: 0 },
  priorite: { commerce: 0.25, strategie: 0.25, frequentation: 0.15, menace: 0.2, attente: 0.1, sensible: 0.05 },
  types: { /* effectif [min, max], rayon par chemin (m), durée (h), monté */
    municipale: { nom: 'garde municipale', n: [2, 4], rayon: [300, 1000], duree: [2, 6] },
    villageoise: { nom: 'patrouille villageoise', n: [2, 4], rayon: [1000, 3000], duree: [2, 4] },
    pedestre: { nom: 'patrouille pédestre', n: [4, 8], rayon: [3000, 8000], duree: [4, 8] },
    lourde: { nom: 'patrouille lourde', n: [8, 15], rayon: [5000, 12000], duree: [6, 12] },
    montee: { nom: 'patrouille montée', n: [3, 8], rayon: [10000, 25000], duree: [4, 10], monte: true },
    intervention: { nom: 'intervention', n: [3, 30], rayon: [0, 40000], duree: [1, 24] },
  },
  missionsMontees: { messager: [1, 2, 20, 60], eclaireurs: [2, 4, 10, 30], garde_routiere: [3, 6, 10, 25], pistoliers: [4, 8, 15, 30], escorteurs: [4, 8, 0, 0], chevaliers: [4, 12, 10, 25], reiksguard: [6, 20, 0, 0], loup_blanc: [4, 12, 10, 25], demigriffons: [2, 6, 10, 20] }, /* effectif min, max ; rayon min, max (km) */
  compositions: { /* commandant en tête ; les rangs manquants sont tenus par les derniers de la liste */
    municipale: ['garde', 'garde'], villageoise: ['milicien', 'milicien', 'garde'],
    route_commerciale: ['sergent', 'epeiste', 'hallebardier', 'lancier', 'arbaletrier'],
    route_dangereuse: ['sergent', 'hallebardier', 'epeiste', 'lancier', 'hallebardier', 'epeiste', 'arbaletrier', 'arquebusier'],
    reconnaissance: ['eclaireur', 'eclaireur', 'archer'],
    montee: ['pistolier', 'patrouilleur', 'patrouilleur', 'patrouilleur'],
    escorte: ['sergent', 'epeiste', 'hallebardier', 'lancier', 'epeiste', 'hallebardier', 'lancier', 'arbaletrier', 'arbaletrier', 'arquebusier'],
    surnaturelle: ['sergent', 'hallebardier', 'epeiste', 'hallebardier', 'arbaletrier'],
  },
  specialistes: ['pretre_sigmar', 'repurgateur', 'sorcier'],   /* jamais d'office : seulement contre une menace surnaturelle, et s'il y en a un */
  vitesses: { /* km/h : à pied, monté */ grande: [4.5, 10], route: [4, 8], plaine: [3.5, 7], chemin_forestier: [3, 5], foret: [2, 1.5], montagne: [1.8, 1.2], marais: [1.5, 0.8], boue: [2.5, 2.5] },
  interditMonte: [],                                     /* terrains où une monture ne passe pas du tout (aucun pour l'instant : forêt, marais et montagne ralentissent) */
  urgences: [ /* niveau : nom, soldats [min, max] */ ['normal', 0, 0], ['vigilance', 1, 3], ['incident', 3, 6], ['danger', 5, 12], ['urgence', 10, 30], ['critique', 20, 100], ['catastrophe', 100, 1000]],
  reponse: { gravite: 0.3, civils: 0.25, strategie: 0.2, urgence: 0.15, fiabilite: 0.1 },
  communications: { cri: [30, 100], cor: [300, 1000], cloche: [500, 2000], feu: [5000, 30000] }, /* portée en mètres ; un signal simple dit « alerte », pas le détail */
  transmission: { mobilisation: 20, depart: 10 },        /* minutes : rassembler la troupe ; temps qu'un témoin met à partir */
  suspension: { tempete: 0.8, pluie: 0.75 },             /* vent ou pluie au-delà desquels on ne sort que l'essentiel */
};
const entre = (v, a, b) => Math.max(a, Math.min(b, v));
// Qui est où, ce jour : garde, repos, réserve, patrouille. Jamais deux affectations pour un homme ; la défense d'abord.
// g : { effectif, blesses, montes (cavaliers parmi l'effectif), chevaux (montures valides), siege }
export function disponibilite(g, R = REGLES) { const total = Math.max(0, Math.floor(g.effectif || 0)), indispo = Math.min(total, Math.floor(g.blesses || 0) + Math.round(total * R.indisponibles)), dispo = total - indispo, rep = R.repartition;
  const garde = Math.min(dispo, Math.max(R.defenseMinimale, Math.ceil(dispo * rep.garde))); let reste = dispo - garde; const repos = Math.min(reste, Math.floor(dispo * rep.repos)); reste -= repos; const reserve = Math.min(reste, Math.floor(dispo * rep.reserve)); reste -= reserve;
  const patrouille = g.siege ? 0 : reste, montes = Math.min(Math.floor(g.montes || 0), Math.floor(g.chevaux || 0), dispo); /* pas de cavalier sans monture */
  return { total, indisponibles: indispo, disponibles: dispo, garde: garde + (g.siege ? reste : 0), repos, reserve, patrouille, cavaliers: montes, cavaliersDehors: g.siege ? 0 : Math.min(montes, Math.floor(montes * (rep.patrouille + rep.reserve))) }; }
export const prioriteChemin = (classe, R = REGLES) => R.chemins[classe] ?? 0;
// Priorité du jour d'un chemin (0 à 100) : une priorité élevée ne crée aucun soldat, elle ordonne les missions possibles.
// c : { classe, commerce 0..1, strategie 0..1, frequentation 0..1, menace 0..1, attente (jours depuis le dernier passage), sensible 0..1, distance (m), meteo 0..1 }
export function prioriteDynamique(c, R = REGLES) { const P = R.priorite, base = prioriteChemin(c.classe, R) / 100; if (base <= 0) return 0;
  const v = P.commerce * (c.commerce ?? base) + P.strategie * (c.strategie ?? base) + P.frequentation * (c.frequentation ?? base) + P.menace * (c.menace ?? 0) + P.attente * entre((c.attente ?? 3) / 7, 0, 1) + P.sensible * (c.sensible ?? 0);
  return +(100 * v * (1 - 0.3 * entre((c.distance || 0) / 25000, 0, 1)) * (1 - 0.4 * (c.meteo || 0))).toFixed(1); }
// La mission qu'un chemin appelle, selon ce que la garnison peut réellement fournir ; null si le groupe minimal manque.
export function missionPour(chemin, moyens, ctx = {}, R = REGLES) { const T = R.types, lg = chemin.longueur || 0, dang = (chemin.menace || 0) > 0.5;
  const essai = (cle, n) => { const t = T[cle]; if (n < t.n[0]) return null; if (t.monte && (moyens.cavaliers || 0) < t.n[0]) return null; const eff = Math.min(t.n[1], n, t.monte ? moyens.cavaliers : n), rayon = Math.round(Math.min(t.rayon[1], Math.max(t.rayon[0], lg))), duree = +entre(2 * rayon / 1000 / (t.monte ? R.vitesses.route[1] : R.vitesses.route[0]) + 0.5, t.duree[0], t.duree[1]).toFixed(1);
    /* l'aller, le retour et la halte doivent tenir dans la durée : sinon on va moins loin */ const portee = Math.round((t.duree[1] - 0.5) / 2 * (t.monte ? R.vitesses.route[1] : R.vitesses.route[0]) * 1000); return { type: cle, nom: t.nom, n: eff, monte: !!t.monte, rayon: Math.min(rayon, portee, lg || rayon), duree }; };
  if (ctx.essentielSeulement) return prioriteChemin(chemin.classe, R) >= 65 || chemin.urbain ? essai(chemin.urbain ? 'municipale' : 'villageoise', moyens.patrouille) : null;
  if (chemin.urbain) return essai('municipale', moyens.patrouille);
  const p = prioriteChemin(chemin.classe, R); if (p <= 0) return null;
  if (p >= 65 && lg > 8000) { const m = essai('montee', moyens.patrouille); if (m) return m; }
  if (dang) return essai('lourde', moyens.patrouille) || essai('pedestre', moyens.patrouille);
  return (p >= 40 ? essai('pedestre', moyens.patrouille) : null) || essai('villageoise', moyens.patrouille); }
// Composition d'une sortie : commandant en tête, pas de spécialiste d'office
export function composition(mission, ctx = {}, R = REGLES) { const C = R.compositions, cle = mission.type === 'municipale' ? 'municipale' : mission.type === 'villageoise' ? 'villageoise' : mission.monte ? 'montee' : ctx.surnaturel ? 'surnaturelle' : mission.type === 'lourde' || ctx.dangereuse ? 'route_dangereuse' : mission.escorte ? 'escorte' : mission.reconnaissance ? 'reconnaissance' : 'route_commerciale', L = C[cle], out = [];
  for (let k = 0; k < mission.n; k++) out.push(L[Math.min(k, L.length - 1) === L.length - 1 && k >= L.length ? 1 + (k % (L.length - 1)) : k]); if (ctx.surnaturel && ctx.specialiste && R.specialistes.includes(ctx.specialiste) && out.length > 1) out[out.length - 1] = ctx.specialiste; return out; }
// Plan du jour d'une garnison : des missions prises dans l'ordre des priorités, tant qu'il reste des hommes de patrouille.
// chemins : [{ id, classe, longueur (m), urbain, menace, attente, … }] ; ctx : { nuit, tempete, pluie, siege, surnaturel, specialiste }
export function planifier(garnison, chemins, ctx = {}, R = REGLES) { const D = disponibilite({ ...garnison, siege: ctx.siege }, R), out = []; if (D.patrouille <= 0 || !chemins.length) return { disponibilite: D, missions: out };
  const essentiel = !!ctx.tempete || !!ctx.nuit, moyens = { patrouille: D.patrouille, cavaliers: essentiel ? 0 : D.cavaliersDehors };
  const L = chemins.map((c) => ({ c, p: c.urbain ? 50 : prioriteDynamique({ ...c, meteo: ctx.pluie ? 0.5 : 0 }, R) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p || String(a.c.id).localeCompare(String(b.c.id)));
  for (const { c, p } of L) { if (moyens.patrouille < 2) break; const m = missionPour(c, moyens, { essentielSeulement: essentiel }, R); if (!m) continue; moyens.patrouille -= m.n; if (m.monte) moyens.cavaliers -= m.n; out.push({ ...m, chemin: c.id, priorite: p, composition: composition(m, { surnaturel: ctx.surnaturel, specialiste: ctx.specialiste, dangereuse: (c.menace || 0) > 0.5 }, R) }); }
  return { disponibilite: D, missions: out }; }
// --- Déplacements et délais ---
export const vitesse = (terrain, monte, meteo = {}, R = REGLES) => { const v = (R.vitesses[meteo.boue && !['foret', 'montagne', 'marais'].includes(terrain) ? 'boue' : terrain] || R.vitesses.plaine)[monte ? 1 : 0]; return +(v * (meteo.neige ? 0.7 : 1) * (meteo.tempete ? 0.8 : 1)).toFixed(2); };
// troncons : [{ terrain, km }] → heures ; Infinity si une monture ne passe pas
export function tempsTrajet(troncons, monte, meteo = {}, R = REGLES) { let h = 0; for (const t of troncons) { if (monte && R.interditMonte.includes(t.terrain)) return Infinity; h += t.km / vitesse(t.terrain, monte, meteo, R); } return +h.toFixed(3); }
// Délai total (minutes) : transmission de l'alerte + mobilisation + trajet
export const delaiIntervention = ({ transmission = 0, mobilisation = REGLES.transmission.mobilisation, troncons = [] }, monte, meteo = {}, R = REGLES) => Math.round(transmission + mobilisation + tempsTrajet(troncons, monte, meteo, R) * 60);
// --- Chaîne d'alerte ---
// Un incident n'est connu d'une garnison que s'il y a un témoin, et seulement après la transmission. Rien d'instantané.
// moyen : 'cloche', 'cor', 'feu' (portée limitée, alerte sans détail), 'messager' (à pied ou monté, détail complet)
export function transmission({ moyen = 'messager', distance = 0, monte = false, terrain = 'route', meteo = {} } = {}, R = REGLES) { if (moyen === 'messager') return { recu: true, minutes: Math.round(R.transmission.depart + distance / 1000 / vitesse(terrain, monte, meteo, R) * 60), detail: true };
  const portee = R.communications[moyen]; if (!portee) return { recu: false, minutes: Infinity, detail: false }; const max = portee[1] * (meteo.tempete ? 0.4 : meteo.brouillard && moyen === 'feu' ? 0.2 : 1); return { recu: distance <= max, minutes: distance <= max ? 2 : Infinity, detail: false }; }
export function signaler(registre, inc, R = REGLES) { /* inc : { id, jour, minute, lieu, secteur, gravite 0..6, temoin, moyen, distance (m vers la garnison), monte, duree (min que dure l'incident), civils, strategie, fiabilite } */
  const t = inc.temoin ? transmission({ moyen: inc.moyen || 'messager', distance: inc.distance || 0, monte: !!inc.monte, terrain: inc.terrain || 'route', meteo: inc.meteo || {} }, R) : { recu: false, minutes: Infinity, detail: false };
  const fiche = { id: inc.id, jour: inc.jour, minute: inc.minute ?? 0, lieu: inc.lieu ?? null, secteur: inc.secteur ?? null, gravite: entre(inc.gravite ?? 1, 0, 6), duree: inc.duree ?? 180, civils: inc.civils ?? 0.5, strategie: inc.strategie ?? 0.3, fiabilite: t.detail ? (inc.fiabilite ?? 0.8) : 0.4, distance: inc.distance || 0, terrain: inc.terrain || 'route', connu: t.recu, recuA: t.recu ? (inc.minute ?? 0) + t.minutes : null, etat: t.recu ? 'signalé' : 'inconnu', reponse: null };
  (registre.liste ||= []).push(fiche); return fiche; }
export const urgenceDe = (gravite, R = REGLES) => { const u = R.urgences[entre(Math.round(gravite), 0, 6)]; return { niveau: entre(Math.round(gravite), 0, 6), nom: u[0], soldats: [u[1], u[2]] }; };
const poids = (i, R) => { const W = R.reponse; return W.gravite * i.gravite / 6 + W.civils * i.civils + W.strategie * i.strategie + W.urgence * entre(1 - (i.duree || 180) / 720, 0, 1) + W.fiabilite * i.fiabilite; };
// Répondre aux incidents connus avec ce qu'une garnison a vraiment : la réserve, puis les patrouilles qu'on détourne ; la
// défense ne bouge pas. Plusieurs urgences se partagent les moyens, sans qu'un homme soit compté deux fois.
// garnison : { effectif, blesses, montes, chevaux, patrouilles: [{ id, n, monte }] } ; renvoie les décisions, ne modifie que les fiches.
export function repondre(incidents, garnison, ctx = {}, R = REGLES) { const D = disponibilite(garnison, R); let reserve = D.reserve, cav = Math.min(D.cavaliers, reserve); const dehors = (garnison.patrouilles || []).map((p) => ({ ...p })), out = [];
  for (const i of incidents.filter((x) => x.connu && x.etat === 'signalé').sort((a, b) => poids(b, R) - poids(a, R) || String(a.id).localeCompare(String(b.id)))) { const U = urgenceDe(i.gravite, R); let besoin = U.soldats[0], voulu = U.soldats[1]; if (besoin <= 0) { i.etat = 'classé'; continue; }
    const monte = cav >= Math.min(3, besoin), pris = Math.min(voulu, monte ? cav : reserve), detournees = []; let n = pris; if (monte) cav -= pris; reserve -= pris;
    for (const p of dehors) { if (n >= besoin) break; if (p.pris) continue; p.pris = true; detournees.push(p.id); n += p.n; }
    if (n < Math.min(besoin, 2)) { i.etat = n > 0 ? 'différé' : 'sans moyens'; reserve += pris; if (monte) cav += pris; for (const id of detournees) dehors.find((p) => p.id === id).pris = false; out.push({ incident: i.id, envoyes: 0, etat: i.etat, demandeRenfort: true }); continue; }
    const troncons = [{ terrain: i.terrain, km: i.distance / 1000 }], delai = delaiIntervention({ troncons }, monte, ctx.meteo || {}, R), arrivee = i.recuA + delai, tard = arrivee > i.minute + i.duree;
    i.etat = 'intervention'; i.reponse = { envoyes: n, deLaReserve: pris, detournees, monte, depart: i.recuA + R.transmission.mobilisation, arrivee, tropTard: tard, suffisant: n >= besoin }; out.push({ incident: i.id, ...i.reponse, etat: i.etat, demandeRenfort: n < besoin }); }
  return { decisions: out, reserveRestante: reserve, cavaliersRestants: cav, defense: D.garde }; }
// Classe de lieu d'après le rang de la simulation (1 à 4) et le nombre d'habitants, pour lire les plafonds
export const classeDeLieu = (rang, pop = 0) => (rang >= 4 ? (pop > 3000 ? 'grande_ville' : 'petite_ville') : rang === 3 ? 'bourg' : rang === 2 ? 'grand_village' : pop < 40 ? 'hameau' : 'petit_village');
// Montures d'une garnison neuve, selon son lieu : rien dans les villages ; jamais plus que le plafond ni que le sixième de l'effectif
export const chevauxInitiaux = (rang, effectif, R = REGLES) => Math.min(R.plafonds[classeDeLieu(rang)][2], Math.floor(effectif / 6));

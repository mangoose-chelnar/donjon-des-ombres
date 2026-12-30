// Noms des personnages : la source unique. Module pur. Deux choses y vivent :
//  1. les TIRAGES historiques — les listes exactes dans lesquelles chaque générateur a toujours tiré. Elles ne changent
//     pas : un personnage déjà créé garde son nom, dans les parties en cours comme dans les nouvelles.
//  2. le fonds commun par peuple — l'union de ces listes, pour tout personnage d'un genre nouveau (nomPour).
// Ajouter un nom : dans le fonds commun, jamais au milieu d'un tirage historique (cela décalerait les noms existants).
export const TIRAGES = {
  foyers: { homme: ['Albrecht', 'Bruno', 'Dieter', 'Emil', 'Fritz', 'Gerhard', 'Hans', 'Heinrich', 'Jorg', 'Karl', 'Lothar', 'Lukas', 'Manfred', 'Oskar', 'Rolf', 'Udo', 'Werner', 'Konrad', 'Matthias', 'Wilhelm', 'Stefan', 'Gunther', 'Anton', 'Ludwig'], femme: ['Anna', 'Berta', 'Clara', 'Elsa', 'Frieda', 'Gisela', 'Greta', 'Hilda', 'Ilse', 'Katrin', 'Marta', 'Ottilie', 'Sigrid', 'Ulrike', 'Liesel', 'Hedwig', 'Margit', 'Trude', 'Johanna', 'Elke', 'Brunhilde', 'Lotte'], famille: ['Baumann', 'Brauer', 'Fischer', 'Hoffmann', 'Kessler', 'Krüger', 'Lang', 'Müller', 'Richter', 'Schäfer', 'Schmied', 'Vogel', 'Weber', 'Zimmermann', 'Holzer', 'Steiner', 'Wirth', 'Kohl', 'Becker', 'Schreiber', 'Keller', 'Wagner', 'Brandt', 'Huber', 'Koch', 'Lehmann'], noble: ['von Auerbach', 'von Halstedt', 'von Kreutzen', 'von Raukov', 'von Stolpe', 'von Wallenrode', 'von Dunkelberg', 'von Erlach'] }, /* habitants des foyers et registres */
  province: { prenom: ['Albrecht', 'Bruno', 'Dieter', 'Emil', 'Fritz', 'Gerhard', 'Hans', 'Jorg', 'Karl', 'Lothar', 'Manfred', 'Oskar', 'Rolf', 'Udo', 'Werner', 'Anna', 'Berta', 'Clara', 'Elsa', 'Frieda', 'Gisela', 'Hilda', 'Ilse', 'Katrin', 'Marta', 'Ottilie', 'Sigrid', 'Ulrike'], famille: ['Baumann', 'Brauer', 'Fischer', 'Hoffmann', 'Kessler', 'Krüger', 'Lang', 'Müller', 'Richter', 'Schäfer', 'Schmied', 'Vogel', 'Weber', 'Zimmermann', 'Holzer', 'Steiner', 'Wirth', 'Kohl'] }, /* tenanciers, lieux-dits (« Ferme Vogel ») */
  postes: { ...{ homme: ['Albrecht', 'Bruno', 'Dieter', 'Emil', 'Gerhard', 'Konrad', 'Lothar', 'Matthias', 'Oskar', 'Rolf', 'Udo', 'Werner', 'Wilhelm', 'Anton'], femme: ['Anna', 'Berta', 'Clara', 'Elsa', 'Frieda', 'Gisela', 'Hilda', 'Katrin', 'Marta', 'Ottilie', 'Sigrid', 'Ulrike'] }, famille: ['Adler', 'Bergmann', 'Dorn', 'Eckhardt', 'Falk', 'Grimm', 'Haas', 'Jäger', 'Kraus', 'Lorenz', 'Moser', 'Nagel', 'Pohl', 'Reuter', 'Stark', 'Voss'] }, /* titulaires des fonctions publiques */
  colons: { famille: ['Altmann', 'Bauer', 'Decker', 'Engel', 'Frank', 'Gruber', 'Hartmann', 'Jung', 'Kaiser', 'Lindner', 'Maurer', 'Neumann', 'Pfeiffer', 'Roth', 'Sommer', 'Winter'] }, /* familles venues s'installer */
  ruraux: { prenom: ['Hans','Elsa','Marta','Otto','Grete','Lukas','Berta','Konrad'] }, /* ouvriers des sites ruraux */
  cites: { homme: ['Borin', 'Dorek', 'Ordin', 'Marn'], femme: ['Dagna', 'Runa', 'Bera', 'Sivra'], famille: ['Ferclair', 'Brunroc', 'Griseveine', 'Pierrehaute'] }, /* nains des cités souterraines */
};
// Noms propres aux autres peuples de l'Empire (prénoms, noms de famille, métiers habituels)
export const NOMS_PEUPLES = {
  nain: { homme: ['Bruni', 'Harek', 'Skorri', 'Dagfin', 'Ketil', 'Orm', 'Hrolf', 'Gunnar', 'Thorgrim', 'Eskil'], femme: ['Dagny', 'Yrsa', 'Gudrun', 'Hilde', 'Sigrun', 'Asta', 'Ragna', 'Thyra'], nom: ['Pierreforge', 'Martelroc', 'Barbe-de-Fer', 'Cœur-d’Enclume', 'Rochenoire', 'Poing-de-Bronze', 'Vieilleveine'], metiers: ['Potier', 'Cordonnier', 'Carrier', 'Mineur', 'Marchande', 'Garde'] },
  halfelin: { homme: ['Pim', 'Odo', 'Hugo', 'Bertin', 'Lubin', 'Tobie', 'Gaspard', 'Fulbert'], femme: ['Lila', 'Rosie', 'Capucine', 'Perrine', 'Margot', 'Ninon', 'Prune', 'Colombe'], nom: ['Bonnepoêle', 'Tourtefine', 'Vertpré', 'Rondelet', 'Grasbouillon', 'Doucemie', 'Courtepaille', 'Belle-Miche'], metiers: ['Boulangère', 'Maraîchère', 'Fermier', 'Servante', 'Marchande', 'Tisserande', 'Tailleur'] },
  elfe: { homme: ['Caradan', 'Thalien', 'Eorlin', 'Ilmar', 'Faelan', 'Aerendir'], femme: ['Aelis', 'Ilwen', 'Maelys', 'Sylwen', 'Nimriel', 'Elora'], nom: ['des Saules', 'Feuille-d’Argent', 'du Val-Brumeux', 'Chant-du-Soir', 'de la Haute-Futaie'], metiers: ['Marchande', 'Scribe', 'Tailleur'] } };
const union = (...L) => [...new Set(L.flat())];
// Prénoms reconnus comme féminins (pour dire le sexe d'un personnage nommé à la main)
export const PRENOMS_FEMININS = ['Anna', 'Berta', 'Clara', 'Elsa', 'Frieda', 'Gisela', 'Greta', 'Hilda', 'Ilse', 'Katrin', 'Marta', 'Ottilie', 'Sigrid', 'Ulrike', 'Liesel', 'Hedwig', 'Margit', 'Trude', 'Johanna', 'Elke', 'Brunhilde', 'Lotte', 'Dietlinde', 'Frida', 'Jutta', 'Lene', 'Notburga', 'Petra', 'Elsbeth'];
// Le fonds commun : par peuple, tous les prénoms et noms connus. Les régions du Stirland partagent le même fonds ; une
// région pourra y ajouter les siens (REGIONS) sans toucher aux tirages.
export const FONDS = {
  humain: { homme: union(TIRAGES.foyers.homme, TIRAGES.postes.homme, TIRAGES.province.prenom.filter((p) => !TIRAGES.foyers.femme.includes(p))), femme: union(TIRAGES.foyers.femme, TIRAGES.postes.femme), famille: union(TIRAGES.foyers.famille, TIRAGES.province.famille, TIRAGES.postes.famille, TIRAGES.colons.famille), noble: TIRAGES.foyers.noble },
  nain: { homme: union(NOMS_PEUPLES.nain.homme, TIRAGES.cites.homme), femme: union(NOMS_PEUPLES.nain.femme, TIRAGES.cites.femme), famille: union(NOMS_PEUPLES.nain.nom, TIRAGES.cites.famille) },
  halfelin: { homme: NOMS_PEUPLES.halfelin.homme, femme: NOMS_PEUPLES.halfelin.femme, famille: NOMS_PEUPLES.halfelin.nom },
  elfe: { homme: NOMS_PEUPLES.elfe.homme, femme: NOMS_PEUPLES.elfe.femme, famille: NOMS_PEUPLES.elfe.nom },
};
export const REGIONS = {}; /* region → { peuple: { homme, femme, famille } } : noms ajoutés au fonds pour cette région */
const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
// Un nom pour un personnage nouveau : stable pour une clé donnée. o : { cle, peuple, sexe, region, noble }
export function nomPour(o = {}) { const peuple = FONDS[o.peuple] ? o.peuple : 'humain', F = FONDS[peuple], R = REGIONS[o.region]?.[peuple] || {}, sexe = o.sexe === 'femme' ? 'femme' : 'homme', P = union(F[sexe], R[sexe] || []), N = o.noble && F.noble ? F.noble : union(F.famille, R.famille || []), cle = String(o.cle || '');
  const prenom = P[Math.floor(hsh(cle, 201) * P.length)], famille = N[Math.floor(hsh(cle, 202) * N.length)]; return { prenom, famille, nom: prenom + ' ' + famille, peuple, sexe }; }

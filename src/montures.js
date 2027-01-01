// Montures et animaux de transport. Règles pures : elles s'appuient sur le déplacement (deplacement.js), la fatigue
// (fatigue.js) et la charge (charge.js), sans mécanisme à part. Pas d'élevage ni de soins quotidiens : une bête se
// nourrit en route (on compte ses rations au bivouac), se repose avec la compagnie, et attend dehors quand on descend.
// M : Mouvement ; E : Endurance (0 à 100) ; sante : Blessures ; bat : ce qu'elle porte avec un bât (unités de charge.js) ;
// trait : ce qu'elle tire (en charges d'attelage) ; cavalier : qui peut la monter ('tous', 'petits' : nains et halfelins,
// null) ; terrains : part du Mouvement gardée sur un terrain (1 si absent) ; emplois : à quoi elle sert.
import { TERRAINS, terrainDeVoie } from './deplacement.js';
export const ANIMAUX = {
  cheval_selle: { nom: 'cheval de selle', M: 8, E: 40, sante: 14, bat: 60, trait: 1, cavalier: 'tous', prix: 150, emplois: ['selle'], terrains: { foret_dense: 0.7, marais: 0.6, montagne: 0.55, pierrier: 0.7, neige: 0.8 } },
  cheval_voyage: { nom: 'cheval de voyage', M: 7, E: 55, sante: 15, bat: 75, trait: 1, cavalier: 'tous', prix: 110, emplois: ['selle', 'bat'], terrains: { foret_dense: 0.75, marais: 0.65, montagne: 0.6, pierrier: 0.75, neige: 0.85 } },
  destrier: { nom: 'destrier', M: 8, E: 50, sante: 22, bat: 70, trait: 1, cavalier: 'tous', prix: 520, emplois: ['selle', 'guerre'], terrains: { foret_dense: 0.65, marais: 0.5, montagne: 0.5, pierrier: 0.65, neige: 0.75 } },
  cheval_trait: { nom: 'cheval de trait', M: 6, E: 60, sante: 20, bat: 120, trait: 3, cavalier: 'tous', prix: 95, emplois: ['trait', 'bat'], terrains: { foret_dense: 0.7, marais: 0.55, montagne: 0.5, pierrier: 0.6, neige: 0.8 } },
  poney: { nom: 'poney', M: 6, E: 50, sante: 11, bat: 55, trait: 1, cavalier: 'petits', prix: 45, emplois: ['selle', 'bat'], terrains: { foret_dense: 0.85, marais: 0.7, montagne: 0.8, pierrier: 0.85, neige: 0.85 } },
  mule: { nom: 'mule', M: 6, E: 65, sante: 14, bat: 110, trait: 2, cavalier: 'tous', prix: 55, emplois: ['bat', 'selle'], terrains: { foret_dense: 0.9, marais: 0.75, montagne: 0.95, pierrier: 0.95, neige: 0.85 } },
  ane: { nom: 'âne', M: 5, E: 55, sante: 10, bat: 70, trait: 1, cavalier: 'petits', prix: 22, emplois: ['bat'], terrains: { foret_dense: 0.9, marais: 0.7, montagne: 0.9, pierrier: 0.9, neige: 0.8 } },
  boeuf: { nom: 'bœuf', M: 4, E: 70, sante: 24, bat: 90, trait: 4, cavalier: null, prix: 48, emplois: ['trait'], terrains: { foret_dense: 0.7, marais: 0.7, montagne: 0.5, pierrier: 0.6, neige: 0.75 } },
};
// Les quatre familles : montures individuelles, animaux de bât, animaux de traction, montures militaires
export const FAMILLES_ANIMAUX = { selle: 'monture individuelle', bat: 'animal de bât', trait: 'animal de traction', guerre: 'monture militaire' };
export const famillesDe = (type) => (ANIMAUX[type]?.emplois || []).map((e) => FAMILLES_ANIMAUX[e]);
// Équipements modulaires : ce qu'il faut pour chaque emploi, et ce que chacun apporte. poids : porté par la bête.
export const HARNACHEMENTS = {
  selle: { nom: 'selle', prix: 14, poids: 6, pour: 'selle', dit: 'Sans selle, on monte mal et l’on s’épuise.' },
  bride: { nom: 'bride', prix: 4, poids: 0.5, pour: 'selle', dit: 'Sans bride, la bête va où elle veut.' },
  sacoches: { nom: 'sacoches', prix: 8, poids: 1.5, bat: 18, dit: 'Une monture sellée porte aussi un peu des sacs.' },
  bat: { nom: 'bât', prix: 10, poids: 5, pour: 'bat', dit: 'Avec un bât, la bête porte sa pleine charge.' },
  couverture: { nom: 'couverture', prix: 5, poids: 2, froid: true, dit: 'La bête souffre moins du froid et de la pluie.' },
  harnais: { nom: 'harnais', prix: 16, poids: 7, pour: 'trait', dit: 'Pour atteler à une charrette ou à un chariot.' },
  barde: { nom: 'barde de cuir', prix: 60, poids: 14, sante: 6, dit: 'Protège une monture de guerre ; elle pèse son poids.' },
};
// Véhicules (préparés pour les convois et les caravanes) : charge utile, attelage demandé, part du Mouvement, routes seules
export const VEHICULES = { charrette: { nom: 'charrette', charge: 300, attelage: 1, mouvement: 0.8, prix: 40, routeSeule: true }, chariot: { nom: 'chariot', charge: 900, attelage: 3, mouvement: 0.7, prix: 110, routeSeule: true }, diligence: { nom: 'diligence', charge: 400, attelage: 4, mouvement: 1, prix: 400, routeSeule: true } };
export const REGLES_MONTURES = { sansBat: 0.35 /* part de la charge sans bât */, sansSelle: { fatigueCavalier: 1, vitesse: 0.85 }, cavalier: { poids: 75, fatigue: 0.35 /* ce que coûte la route à qui est en selle */, sansEquitation: 0.55 /* à qui n'a jamais appris à monter */ }, dressage: 0.9 /* les bêtes se fatiguent moins quand quelqu'un sait les mener */, vitesseMax: 24 /* m/s : une compagnie montée ne galope pas d'un bout à l'autre du pays */, pension: 2 /* couronnes par bête et par jour */, ferrage: { prix: 6, jours: 30, fatigue: 0.12 }, revente: 0.6, max: 12, ration: 0.5 /* ration par bête et par nuit hors pâture */ };
let seq = 0; const hsh = (s) => { let h = 2166136261; for (const k of String(s)) { h ^= k.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const NOMS = ['Grise', 'Brunet', 'Morgane', 'Têtu', 'Fauvette', 'Roussin', 'Blanchet', 'Bayard', 'Noiraud', 'Pataud', 'Cendre', 'Vaillant'];
export const creerEcurie = () => ({ betes: [], n: 0 });
// Une bête : { id, type, nom, equip: [], e (endurance, 0 à 100), ferree (jour de fin), garde (où elle attend : null ou { zone, lieu, depuis }) }
export function acquerir(ecurie, type, cle = '') { const A = ANIMAUX[type]; if (!A || ecurie.betes.length >= REGLES_MONTURES.max) return null; const id = 'b' + (++ecurie.n), b = { id, type, nom: NOMS[hsh(cle + id + type) % NOMS.length], equip: [], e: 100, ferree: null, garde: null }; ecurie.betes.push(b); return b; }
export function ceder(ecurie, id) { const i = ecurie.betes.findIndex((b) => b.id === id); return i >= 0 ? ecurie.betes.splice(i, 1)[0] : null; }
export const prixRevente = (b) => Math.round(ANIMAUX[b.type].prix * REGLES_MONTURES.revente + b.equip.reduce((a, k) => a + HARNACHEMENTS[k].prix * 0.5, 0));
export function harnacher(b, k) { if (!HARNACHEMENTS[k] || b.equip.includes(k)) return false; b.equip.push(k); return true; }
const a = (b, k) => b.equip.includes(k), presentes = (ecurie) => (ecurie?.betes || []).filter((b) => !b.garde);
// Peut-elle porter ce cavalier ? (les petites bêtes ne portent que nains et halfelins)
export function peutPorter(b, cavalier) { const A = ANIMAUX[b.type]; if (!A.cavalier) return false; const r = String(cavalier?.race || '').toLowerCase(), petit = r.startsWith('nain') || r.startsWith('half'); return A.cavalier === 'tous' || petit; }
// Ce qu'elle porte de sacs : sa charge de bât (toute avec un bât, une part sans), ou ses sacoches si elle est montée
export function chargeUtile(b, montee) { const A = ANIMAUX[b.type]; return montee ? (a(b, 'sacoches') ? HARNACHEMENTS.sacoches.bat : 0) : Math.round(A.bat * (a(b, 'bat') ? 1 : REGLES_MONTURES.sansBat)) + (a(b, 'sacoches') ? HARNACHEMENTS.sacoches.bat : 0); }
// Qui monte quoi, et ce que portent les bêtes. Automatique : les bêtes de selle vont d'abord aux plus lents ; une bête qui
// n'est pas montée porte les sacs. membres : [{ nom, race, M }] (les valides) ; rend { cavaliers: { nom: idBete },
// monte (tous en selle), mixte, bat (charge que les bêtes prennent), parBete }.
export function organiser(ecurie, membres) { const libres = presentes(ecurie).filter((b) => ANIMAUX[b.type].cavalier && !a(b, 'bat')) /* une bête bâtée porte les sacs : on ne la monte pas */.sort((x, y) => (ANIMAUX[y.type].emplois[0] === 'selle') - (ANIMAUX[x.type].emplois[0] === 'selle') || ANIMAUX[y.type].M - ANIMAUX[x.type].M), cavaliers = {}, prises = new Set();
  /* on ne monte que si chacun a sa bête : sinon la compagnie va au pas des piétons, et les bêtes portent */
  const petit = (m) => /^(nain|half)/.test(String(m.race || '').toLowerCase()), ordre = [...membres].sort((x, y) => petit(y) - petit(x) || x.M - y.M), essai = {}; let complet = membres.length > 0; /* nains et halfelins choisissent d'abord : ils prennent les petites bêtes et laissent les chevaux aux autres */
  for (const m of ordre) { const b = (petit(m) && libres.find((q) => !prises.has(q.id) && ANIMAUX[q.type].cavalier === 'petits')) || libres.find((q) => !prises.has(q.id) && peutPorter(q, m)); if (!b) { complet = false; break; } prises.add(b.id); essai[m.nom] = b.id; }
  if (complet) Object.assign(cavaliers, essai); else prises.clear();
  const parBete = presentes(ecurie).map((b) => ({ id: b.id, type: b.type, montee: prises.has(b.id), porte: chargeUtile(b, prises.has(b.id)) }));
  return { cavaliers, monte: complet, mixte: !complet && presentes(ecurie).length > 0, bat: parBete.reduce((s, q) => s + q.porte, 0), parBete }; }
// Le Mouvement de la compagnie : montée, celui de ses bêtes (la plus lente sur ce terrain) ; à pied ou mixte, celui des
// marcheurs — les bêtes suivent au pas. terrainId : pour l'adaptation des bêtes.
export function mouvementCompagnie(ecurie, membres, plan, terrainId) { const pied = membres.length ? membres.reduce((s, m) => s + m.M, 0) / membres.length : 4; if (!plan?.monte) return { M: pied, monte: false };
  const betes = Object.values(plan.cavaliers).map((id) => ecurie.betes.find((b) => b.id === id)), M = Math.min(...betes.map((b) => ANIMAUX[b.type].M * (ANIMAUX[b.type].terrains[terrainId] ?? 1) * (a(b, 'selle') && a(b, 'bride') ? 1 : REGLES_MONTURES.sansSelle.vitesse) * (a(b, 'barde') ? 0.9 : 1)));
  return { M: Math.max(pied, M), monte: true }; /* une monture ne rend jamais plus lent qu'à pied : au pire on la mène par la bride */ }
// Ce que la route coûte à une bête : comme pour un personnage (fatigue.js), d'après son Endurance et ce qu'elle porte
export function profilBete(b, { montee = false, porte = 0, jour = 0 } = {}) { const A = ANIMAUX[b.type], poids = b.equip.reduce((s, k) => s + HARNACHEMENTS[k].poids, 0) + (montee ? REGLES_MONTURES.cavalier.poids : 0) + porte, plein = A.bat + (montee ? REGLES_MONTURES.cavalier.poids * 0.4 : 0); return { E: A.E, charge: Math.max(0, poids / plein - 0.8) * 0.5 - (b.ferree != null && b.ferree >= jour ? REGLES_MONTURES.ferrage.fatigue : 0), couverture: a(b, 'couverture') }; }
// Les rations que les bêtes mangent au bivouac : rien en pâture (plaine, prairie, champs), une part ailleurs
export const rationsBetes = (ecurie, pature) => (pature ? 0 : Math.ceil(presentes(ecurie).length * REGLES_MONTURES.ration));
// Garde : les bêtes attendent dehors pendant qu'on descend, ou restent en pension à l'écurie
export function laisser(ecurie, ou, jour, pension = false) { let n = 0; for (const b of ecurie.betes) if (!b.garde) { b.garde = { ...ou, depuis: jour, pension }; n++; } return n; }
export function reprendre(ecurie, filtre = () => true) { let n = 0, du = 0; for (const b of ecurie.betes) if (b.garde && filtre(b.garde)) { n++; b.garde = null; } return { n, du }; }
export const coutPension = (ecurie, lieu, jour) => ecurie.betes.filter((b) => b.garde?.pension && b.garde.lieu === lieu).reduce((s, b) => s + Math.max(1, jour - b.garde.depuis) * REGLES_MONTURES.pension, 0);
// Ce qu'une écurie a à vendre, d'après la taille du lieu (un hameau n'a pas de destrier) : stable d'un jour à l'autre
export function offreEcurie(lieu = {}) { const pop = lieu.pop || 0, relais = !!lieu.relais, u = (k) => (hsh(String(lieu.id) + k) % 100) / 100, L = []; if (pop >= 60 || relais) L.push('ane', 'mule'); if (pop >= 150 || relais) L.push('poney', 'cheval_voyage', 'cheval_trait'); if (pop >= 400 || relais) L.push('cheval_selle', 'boeuf'); if (pop >= 2500 && u('destrier') < 0.6) L.push('destrier'); return L; }
// Le prix demandé : le prix de base, un peu plus cher loin des villes (peu de bêtes à vendre), un peu moins sur un relais
export const prixAnimal = (type, lieu = {}) => Math.round(ANIMAUX[type].prix * ((lieu.pop || 0) < 200 ? 1.15 : (lieu.pop || 0) >= 2500 ? 0.95 : 1) * (lieu.relais ? 0.97 : 1));

// Formations de marche : la place de chacun derrière celui qui mène, en mètres (x : écart latéral, z : distance en arrière).
// n : nombre de places ; e : échelle des intervalles. Sert aux bêtes de la compagnie aujourd'hui ; aux caravanes, aux
// patrouilles montées et aux colonnes demain.
export const FORMATIONS = {
  cavalier_isole: { nom: 'cavalier isolé', dit: 'Une bête de main suit à la longe.', place: (i) => ({ x: 1.4, z: 2.6 + i * 2.8 }) },
  compagnie_montee: { nom: 'compagnie montée', dit: 'Deux de front ; les bêtes de bât ferment la marche.', place: (i) => ({ x: i % 2 ? 1.3 : -1.3, z: 3.2 + Math.floor(i / 2) * 3 }) },
  groupe_mixte: { nom: 'groupe mixte', dit: 'Les marcheurs devant, les bêtes en file derrière eux.', place: (i) => ({ x: i % 2 ? 0.7 : -0.7, z: 3 + i * 2.6 }) },
  caravane: { nom: 'caravane', dit: 'En file sur la route, un garde tous les quatre.', place: (i) => ((i + 1) % 5 === 0 ? { x: 2.4, z: 4 + (i - 1) * 3.6, garde: true } : { x: 0, z: 4 + i * 3.6 }) },
  colonne_militaire: { nom: 'colonne militaire', dit: 'Par quatre, rangs serrés.', place: (i) => ({ x: (i % 4 - 1.5) * 1.5, z: 3 + Math.floor(i / 4) * 2.8 }) },
};
export function formation(type, n, e = 1) { const F = FORMATIONS[type] || FORMATIONS.groupe_mixte; return Array.from({ length: Math.max(0, n) }, (_, i) => { const p = F.place(i); return { ...p, x: p.x * e, z: p.z * e }; }); }
// La formation d'une troupe d'après ce qu'elle est (pour les groupes de la simulation, plus tard)
export const formationDe = ({ montes = 0, pietons = 0, betes = 0, militaire = false, convoi = false } = {}) => (convoi ? 'caravane' : militaire ? 'colonne_militaire' : montes && !pietons ? (montes === 1 ? 'cavalier_isole' : 'compagnie_montee') : 'groupe_mixte');

// --- Véhicules sur les voies. Un véhicule ne passe pas partout comme un piéton : il lui faut une voie assez large, une
// pente qu'il peut gravir, un pont ou un gué praticable. Sa vitesse reprend le coefficient de la voie (deplacement.js),
// la part de Mouvement du véhicule, et ce que l'état de la route retire. largeur : voie minimale (mètres).
export const REGLES_VEHICULES = { largeur: { charrette: 2, chariot: 2.6, diligence: 2.6 }, pente: { charrette: 0.22, chariot: 0.15, diligence: 0.15 }, gue: { charrette: 0.5, chariot: 0, diligence: 0 }, boue: { charrette: 0.7, chariot: 0.5, diligence: 0.55 }, abandonnee: { charrette: 0.6, chariot: 0, diligence: 0 }, horsVoie: { charrette: { plaine: 0.5, prairie: 0.5, champ: 0.4 } }, embourbe: 0.15 /* risque par étape sur voie boueuse, pour un chariot chargé */ };
// o : { voie: { w, tier, surf, state } ou null, terrain (id hors voie), pente (valeur absolue), gue, pont }.
// Rend { passe, vitesse (coefficient sur le Mouvement de l'attelage), raison, risque }.
export function passageVehicule(type, o = {}) { const V = VEHICULES[type], R = REGLES_VEHICULES; if (!V) return { passe: false, vitesse: 0, raison: 'véhicule inconnu' }; const non = (raison) => ({ passe: false, vitesse: 0, raison });
  if (!o.voie) { const k = R.horsVoie[type]?.[o.terrain]; if (!k || o.gue) return non(o.terrain === 'foret_dense' || o.terrain === 'foret_claire' ? 'pas de passage sous les arbres' : o.terrain === 'marais' ? 'le marais l’engloutirait' : o.terrain === 'montagne' || o.terrain === 'pierrier' ? 'la pente et la pierraille l’arrêtent' : 'il lui faut un chemin'); if ((o.pente || 0) > R.pente[type]) return non('pente trop forte'); return { passe: true, vitesse: +(k * V.mouvement).toFixed(3), raison: 'à travers champs, au pas', risque: 0 }; }
  if ((o.voie.w ?? 3) < R.largeur[type]) return non('voie trop étroite'); if ((o.pente || 0) > R.pente[type]) return non('pente trop forte'); if (o.gue && !o.pont && !R.gue[type]) return non('gué impraticable : il faut un pont');
  const terrain = terrainDeVoie(o.voie), base = TERRAINS[terrain].vitesse; let k = 1, raison = TERRAINS[terrain].nom, risque = 0; if (o.voie.state === 'abandonnée') { if (!R.abandonnee[type]) return non('voie abandonnée, défoncée'); k *= R.abandonnee[type]; raison += ', voie abandonnée'; } else if (o.voie.state === 'boueuse' && !TERRAINS[terrain].dur) { k *= R.boue[type]; raison += ', boue'; risque = type === 'charrette' ? R.embourbe / 2 : R.embourbe; }
  if (o.gue && !o.pont) { k *= R.gue[type]; raison += ', gué'; } if ((o.pente || 0) > 0.06) k *= Math.max(0.5, 1 - (o.pente - 0.06) * 2.5);
  return { passe: true, vitesse: +(base * V.mouvement * k).toFixed(3), raison, risque }; }
// L'attelage qu'il faut à un véhicule, et son Mouvement : celui de la bête la plus lente, tant qu'elles suffisent à tirer
export function attelage(type, betes = []) { const V = VEHICULES[type]; if (!V) return { ok: false, M: 0, manque: 0 }; const tire = betes.reduce((s, t) => s + (ANIMAUX[t]?.trait || 0), 0), ok = betes.length > 0 && tire >= V.attelage; return { ok, tire, manque: Math.max(0, V.attelage - tire), M: ok ? Math.min(...betes.map((t) => ANIMAUX[t].M)) : 0 }; }
// Qui va monté ou en voiture sur les routes (voyageurs, patrouilles, convois) : la bête, son harnachement, le véhicule
export const EQUIPAGES = { messager: { bete: 'cheval_selle', equip: ['selle', 'bride'], allure: 'run' }, eclaireur: { bete: 'cheval_voyage', equip: ['selle', 'bride', 'sacoches'] }, patrouilleur: { bete: 'cheval_voyage', equip: ['selle', 'bride'] }, marchand: { bete: 'mule', equip: ['selle', 'bride', 'sacoches'] }, charretier: { vehicule: 'charrette', betes: ['cheval_trait'] }, postillon: { vehicule: 'diligence', betes: ['cheval_trait', 'cheval_trait', 'cheval_voyage', 'cheval_voyage'] }, convoi: { vehicule: 'chariot', betes: ['boeuf', 'boeuf'] }, ravitaillement: { vehicule: 'chariot', betes: ['cheval_trait', 'cheval_trait', 'cheval_trait'] } };
// Niveau de détail d'une bête : une bascule nette avec zone morte, propre à chaque bête (pas de fondu, pas de clignotement)
export const LOD_MONTURES = { loin: 46, pres: 36, decalage: 5 };
export function lodMonture(distance, actuel, decalage = 0) { const d = distance - decalage * LOD_MONTURES.decalage; return actuel ? (d < LOD_MONTURES.pres ? 0 : 1) : (d > LOD_MONTURES.loin ? 1 : 0); }

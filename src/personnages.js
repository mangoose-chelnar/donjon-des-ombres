// Personnages articulés (pack PNJ Stirland V3). Un squelette humanoïde commun — bassin, colonne, poitrine, cou, tête,
// bras, avant-bras, mains, cuisses, jambes, pieds — porte des pièces rigides taillées à la demande : quatorze
// morphologies, visages, coiffures, barbes, vêtements interchangeables, équipement du guet. Tout est construit ici, sans
// fichier de modèle : la description vient de src/apparence.js. Les animations sont des poses calculées sur le squelette
// (marche, repos, gestes de métier, gestes d'armes), et trois niveaux de détail allègent les foules.
import * as THREE from '../vendor/three.module.min.js';
import { MORPHOLOGIES, LIVREE, peupleDe } from './apparence.js';

const geos = new Map(), mats = new Map();
// Tronc de pyramide : base (lb × pb) en bas, sommet (lh × ph) en haut, hauteur h. bas = true : l'origine est en haut (un
// membre qui pend) ; sinon elle est en bas (une pièce posée).
function tronc(lb, pb, lh, ph, h, bas = false) { const k = [lb, pb, lh, ph, h, bas].map((v) => (typeof v === 'number' ? v.toFixed(3) : v)).join(); let g = geos.get(k); if (g) return g;
  g = new THREE.BoxGeometry(1, 1, 1); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const haut = P.getY(i) > 0; P.setXYZ(i, P.getX(i) * (haut ? lh : lb), (P.getY(i) + (bas ? -0.5 : 0.5)) * h, P.getZ(i) * (haut ? ph : pb)); }
  g.computeVertexNormals(); geos.set(k, g); return g; }
const mat = (c) => { let m = mats.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: new THREE.Color(c) }); mats.set(c, m); } return m; };
const fonce = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const DISTANCES = [24, 62]; // au-delà : détails cachés ; plus loin : silhouette
export const regard = { x: 0, z: 0, actif: false }; // d'où l'on regarde (tenu à jour par le jeu) : règle le niveau de détail
export const compteur = { construits: 0 };

export function creerPersonnage(S, h = 1.76, prop = null) { compteur.construits++;
  const M0 = MORPHOLOGIES[S.morphologie] || MORPHOLOGIES.adulte_homme_moyen, PE = peupleDe(S.race), M = [M0[0], M0[1] * PE.carrure, M0[2] * PE.hanches, M0[3] * PE.membres, M0[4] * PE.tete, M0[5], M0[6] + PE.ventre], [, carrure, hanches, membres, kTete, voute, ventre] = M, /* le peuple (nain, halfelin, elfe) déforme la morphologie de base */ T = S.tenue || {}, V = S.visage || {}, enfant = S.age === 'enfant', femme = S.sexe === 'femme';
  const obj = new THREE.Group(), corps = new THREE.Group(); obj.add(corps); corps.scale.setScalar(h);
  const os = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const piece = (o, geo, c, x = 0, y = 0, z = 0, d = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.userData.d = d; o.add(m); return m; };
  // --- mesures (en fractions de la taille)
  const ht = 0.135 * kTete * (V.hauteur || 1), lt = 0.115 * kTete * (V.largeur || 1), pt = 0.125 * kTete, cou = enfant ? 0.018 : 0.028, yCou = 1 - ht - cou, yHanche = (enfant ? 0.455 : 0.5) * PE.jambes, torse = yCou - yHanche;
  const lEp = 0.27 * carrure, lTa = 0.2 * (carrure * 0.55 + hanches * 0.45) + ventre * 0.035, lHa = 0.225 * hanches, pTo = 0.125 + ventre * 0.05, lc = 0.088 * membres, lj = 0.07 * membres, lb = 0.062 * membres, la = 0.052 * membres;
  const Lc = yHanche * 0.47, Lj = yHanche * 0.45, Lp = yHanche * 0.08, Lb = torse * 0.47, La = torse * 0.42, hB = torse * 0.2, hA = torse * 0.36, hP = torse * 0.44;
  const peau = S.peau, haut = T.haut || '#7a6a52', bas = T.bas || '#5e5444', jupe0 = (T.pieces || []).find((p) => /^(jupe|robe)/.test(p)), jupe = jupe0 === 'robe' ? 'jupe' : jupe0, /* une robe d'homme (prêtre, moine, greffier) se taille comme une jupe longue */ jambes = jupe ? (T.chemise || '#cfc6ae') : bas, chauss = T.chaussures === 'nus' ? peau : T.chaussures === 'sabots' ? '#8a6a44' : T.cuir || '#3a2a1c', manches = T.brasNus ? peau : (T.pieces || []).includes('tablier') ? (T.chemise || haut) : haut;
  // --- squelette et corps
  const B = {}; B.bassin = os(corps, 0, yHanche, 0); piece(B.bassin, tronc(lHa, pTo * 0.95, lTa, pTo * 0.9, hB), jupe ? bas : (T.pieces || []).includes('tunique') ? haut : bas);
  B.colonne = os(B.bassin, 0, hB, 0); piece(B.colonne, tronc(lTa, pTo * 0.9 + ventre * 0.03, (lTa + lEp) / 2, pTo, hA), haut);
  B.poitrine = os(B.colonne, 0, hA, 0); piece(B.poitrine, tronc((lTa + lEp) / 2, pTo, lEp, pTo * (femme && !enfant ? 1.04 : 0.96), hP), haut);
  B.cou = os(B.poitrine, 0, hP, 0); piece(B.cou, tronc(lt * 0.5, pt * 0.5, lt * 0.46, pt * 0.46, cou + 0.01), peau, 0, -0.005, 0, 1);
  B.tete = os(B.cou, 0, cou, 0); piece(B.tete, tronc(lt * (V.machoire || 1) * 0.86, pt * 0.9, lt, pt, ht), peau);
  for (const [c, sx] of [['g', -1], ['d', 1]]) { B['cuisse_' + c] = os(B.bassin, sx * lHa * 0.27, 0.005, 0); piece(B['cuisse_' + c], tronc(lj * 1.02, lj * 1.05, lc, lc * 1.05, Lc, true), jupe ? bas : jambes); /* sous une jupe, la cuisse en a la couleur : assise, l'étoffe couvre les genoux */
    B['jambe_' + c] = os(B['cuisse_' + c], 0, -Lc, 0); piece(B['jambe_' + c], tronc(lj * 0.72, lj * 0.78, lj, lj * 1.02, Lj, true), jupe === 'jupe' ? bas : T.chaussures === 'bottes' && !jupe ? fonce(chauss, 1) : jambes);
    B['pied_' + c] = os(B['jambe_' + c], 0, -Lj, 0); piece(B['pied_' + c], tronc(lj * 0.86 * (S.pieds ? 1.3 : 1), lj * 2.1 * (S.pieds ? 1.25 : 1), lj * 0.8, lj * 1.5, Lp, true), chauss, 0, 0, lj * 0.45, S.pieds ? 0 : 1); if (S.pieds) piece(B['pied_' + c], tronc(lj * 0.6, lj * 0.9, lj * 0.5, lj * 0.7, 0.012), S.cheveux, 0, 0.002, lj * 0.75, 1); /* les grands pieds velus des halfelins */
    B['bras_' + c] = os(B.poitrine, sx * (lEp / 2 + lb * 0.42), hP - 0.012, 0); piece(B['bras_' + c], tronc(lb * 0.84, lb * 0.86, lb * 1.06, lb * 1.06, Lb, true), haut);
    B['avant_' + c] = os(B['bras_' + c], 0, -Lb, 0); piece(B['avant_' + c], tronc(la * 0.8, la * 0.8, la, la, La, true), manches);
    B['main_' + c] = os(B['avant_' + c], 0, -La, 0); piece(B['main_' + c], tronc(la * 0.7, la * 0.5, la * 0.86, la * 0.62, 0.05, true), peau, 0, 0, 0, 1); }
  // --- visage
  { const z = pt / 2, e = lt * 0.2 * (V.ecart || 1), yO = ht * 0.56; for (const sx of [-1, 1]) { piece(B.tete, tronc(lt * 0.13, 0.006, lt * 0.13, 0.006, ht * 0.07), V.yeux || '#2a2018', sx * e, yO, z, 1); if (V.sourcils || !femme) piece(B.tete, tronc(lt * 0.2, 0.006, lt * 0.2, 0.006, ht * 0.035), fonce(S.cheveux || '#3a2a1a', 0.8), sx * e, yO + ht * 0.11, z, 1); }
    piece(B.tete, tronc(lt * 0.14 * (V.nez || 1), ht * 0.13 * (V.nez || 1), lt * 0.09, ht * 0.05, ht * 0.2), fonce(peau, 0.93), 0, ht * 0.36, z + 0.004, 1); piece(B.tete, tronc(lt * 0.3, 0.005, lt * 0.3, 0.005, ht * 0.03), '#7a3a34', 0, ht * 0.2, z, 1);
    if (S.oreilles) for (const sx of [-1, 1]) piece(B.tete, tronc(0.012, pt * 0.2, 0.004, pt * 0.05, ht * 0.34), peau, sx * (lt / 2 + 0.006), ht * 0.42, -pt * 0.06, 0).rotation.z = -sx * 0.5; /* oreilles en pointe */
    if (T.cicatrice) piece(B.tete, tronc(0.006, 0.005, 0.006, 0.005, ht * 0.34), '#8a4a44', lt * 0.3, ht * 0.3, z, 1);
    const b = S.barbe, cb = S.cheveux; if (b === 'moustache' || b === 'bouc' || b === 'pleine' || b === 'longue') piece(B.tete, tronc(lt * 0.42, 0.012, lt * 0.36, 0.012, ht * 0.06), cb, 0, ht * 0.24, z + 0.004, 1);
    if (b === 'bouc') piece(B.tete, tronc(lt * 0.2, 0.02, lt * 0.3, 0.02, ht * 0.2), cb, 0, -ht * 0.04, z, 1);
    if (b === 'courte' || b === 'collier') piece(B.tete, tronc(lt * 0.8, pt * 0.6, lt * 0.92, pt * 0.7, ht * 0.22), cb, 0, -ht * 0.02, pt * 0.2, 1);
    if (b === 'pleine' || b === 'longue') piece(B.tete, tronc(lt * 0.6, pt * 0.5, lt * 0.96, pt * 0.72, ht * (b === 'longue' ? 0.62 : 0.36)), cb, 0, -ht * (b === 'longue' ? 0.36 : 0.12), pt * 0.2, 0);
    if (b === 'favoris') for (const sx of [-1, 1]) piece(B.tete, tronc(0.012, pt * 0.3, 0.012, pt * 0.3, ht * 0.4), cb, sx * lt * 0.5, ht * 0.1, pt * 0.1, 1); }
  // --- cheveux et coiffe
  { const c = S.cheveux, co = T.coiffe, cache = co === 'capuchon' || co === 'casque' || co === 'plumet', voile = co === 'coiffe' || co === 'atour', st = S.coiffure, e = 0.012;
    if (T.bandage) piece(B.tete, tronc(lt + 0.02, pt + 0.02, lt + 0.02, pt + 0.02, ht * 0.16), '#e4dcc8', 0, ht * 0.62, 0, 0);
    const calotte = (hh, col = c, d = 0) => piece(B.tete, tronc(lt + e * 2, pt + e * 2, lt * 0.94 + e, pt * 0.94 + e, ht * hh), col, 0, ht * (1 - hh) + 0.004, -e * 0.3, d), nuque = (bas, col = c, lz = 1) => piece(B.tete, tronc(lt * 0.9 * lz, 0.03, lt + e * 2, 0.034, ht * (1 - bas) - ht * 0.2), col, 0, ht * bas, -pt / 2 - 0.004, 0);
    if (!cache && !voile) { if (st === 'calvitie' || st === 'tonsure') { nuque(0.25); for (const sx of [-1, 1]) piece(B.tete, tronc(0.014, pt * 0.7, 0.014, pt * 0.8, ht * 0.3), c, sx * (lt / 2 + 0.004), ht * 0.42, -pt * 0.08, 1); if (st === 'tonsure') piece(B.tete, tronc(lt * 0.9, 0.014, lt * 0.9, 0.014, ht * 0.14), c, 0, ht * 0.84, pt / 2, 1); }
      else if (st === 'boucles') { calotte(0.36); nuque(0.22); for (const [bx, bz] of [[-0.3, 0.3], [0.3, 0.3], [-0.42, -0.1], [0.42, -0.1], [0, 0.42], [0, -0.3]]) piece(B.tete, tronc(lt * 0.34, pt * 0.34, lt * 0.26, pt * 0.26, ht * 0.16), c, bx * lt, ht * 0.92, bz * pt, 1); for (const sx of [-1, 1]) piece(B.tete, tronc(0.016, pt * 0.6, 0.02, pt * 0.7, ht * 0.34), c, sx * (lt / 2 + 0.006), ht * 0.42, -pt * 0.05, 0); }
      else { calotte(st === 'ras' ? 0.2 : 0.34); if (st !== 'ras') nuque(st === 'court' || st === 'bol' || st === 'chignon' || st === 'couronne' ? 0.34 : st === 'long' ? -0.75 : -0.1); if (st === 'bol') piece(B.tete, tronc(lt * 0.96, 0.014, lt * 0.96, 0.014, ht * 0.16), c, 0, ht * 0.7, pt / 2 + 0.002, 1); } }
    if (!cache) { if (st === 'chignon') piece(B.tete, tronc(lt * 0.5, pt * 0.42, lt * 0.44, pt * 0.36, ht * 0.4), c, 0, ht * 0.62, -pt * 0.62, voile ? 1 : 0); if (st === 'queue' || st === 'tresse') piece(B.tete, tronc(0.022, 0.022, 0.034, 0.03, ht * 1.3), c, 0, -ht * 0.75, -pt / 2 - 0.02, 1);
      if (st === 'deux-tresses') for (const sx of [-1, 1]) piece(B.tete, tronc(0.02, 0.02, 0.03, 0.028, ht * 1.1), c, sx * lt * 0.52, -ht * 0.6, pt * 0.12, 1); if (st === 'couronne' && !voile) piece(B.tete, tronc(lt + 0.04, pt + 0.04, lt + 0.036, pt + 0.036, ht * 0.14), fonce(c, 0.88), 0, ht * 0.74, 0, 1); }
    const cc = T.coiffeCouleur || '#b8ae94';
    if (co === 'coiffe') { calotte(0.44, cc); nuque(0.2, cc); for (const sx of [-1, 1]) piece(B.tete, tronc(0.012, pt * 0.8, 0.012, pt * 0.9, ht * 0.5), cc, sx * (lt / 2 + 0.008), ht * 0.3, -pt * 0.04, 1); }
    if (co === 'bonnet') calotte(0.4, cc);
    if (co === 'calotte') calotte(0.24, cc);
    if (co === 'toque') { calotte(0.3, cc); piece(B.tete, tronc(lt * 0.9, pt * 0.9, lt * 1.25, pt * 1.25, ht * 0.62), cc, 0, ht * 0.96, 0, 0); }
    if (co === 'feutre') { piece(B.tete, tronc(lt * 2.0, pt * 1.9, lt * 2.0, pt * 1.9, 0.014), cc, 0, ht * 0.84, 0, 0); piece(B.tete, tronc(lt * 1.04, pt * 1.04, lt * 0.86, pt * 0.86, ht * 0.42), cc, 0, ht * 0.85, 0, 0); }
    if (co === 'plumet') { piece(B.tete, tronc(lt + 0.03, pt + 0.03, lt * 0.7, pt * 0.7, ht * 0.5), cc, 0, ht * 0.58, 0, 0); piece(B.tete, tronc(lt + 0.07, pt + 0.07, lt + 0.07, pt + 0.07, 0.012), cc, 0, ht * 0.58, 0, 0); piece(B.tete, tronc(0.02, 0.05, 0.05, 0.1, ht * 0.7), '#a02a2a', 0, ht * 1.05, -pt * 0.1, 0); }
    if (co === 'paille') { piece(B.tete, tronc(lt * 2.2, pt * 2.1, lt * 2.2, pt * 2.1, 0.014), cc, 0, ht * 0.86, 0, 0); piece(B.tete, tronc(lt * 1.02, pt * 1.02, lt * 0.8, pt * 0.8, ht * 0.34), cc, 0, ht * 0.87, 0, 0); }
    if (co === 'capuchon') { piece(B.tete, tronc(lt + 0.05, pt + 0.04, lt * 0.8, pt * 0.8, ht * 1.12), cc, 0, -0.01, -0.02, 0); piece(B.tete, tronc(lEp * 1.08, pTo * 1.25, lt * 1.2, pt * 1.1, 0.07), cc, 0, -cou - 0.05, 0, 0); piece(B.tete, tronc(lt * 0.86, 0.01, lt * 0.8, 0.01, ht * 0.62), fonce(peau, 0.9), 0, ht * 0.16, pt / 2 + 0.012, 1); }
    if (co === 'casque') { piece(B.tete, tronc(lt + 0.03, pt + 0.03, lt * 0.7, pt * 0.7, ht * 0.5), cc, 0, ht * 0.58, 0, 0); piece(B.tete, tronc(lt + 0.07, pt + 0.07, lt + 0.07, pt + 0.07, 0.012), cc, 0, ht * 0.58, 0, 0); piece(B.tete, tronc(0.014, 0.012, 0.014, 0.012, ht * 0.3), cc, 0, ht * 0.3, pt / 2 + 0.008, 1); }
    if (co === 'beret') { piece(B.tete, tronc(lt * 1.5, pt * 1.45, lt * 1.2, pt * 1.2, ht * 0.16), cc, lt * 0.08, ht * 0.9, 0, 0); piece(B.tete, tronc(0.01, 0.01, 0.022, 0.006, ht * 0.5), '#e8e0c8', lt * 0.5, ht * 1.0, -pt * 0.2, 1); }
    if (co === 'atour') { piece(B.tete, tronc(lt * 1.04, pt * 1.04, lt * 0.5, pt * 0.5, ht * 0.7), cc, 0, ht * 0.7, -pt * 0.1, 0); piece(B.tete, tronc(lt * 1.3, 0.008, lt * 0.6, 0.008, ht * 1.5), '#ece6d6', 0, -ht * 0.4, -pt * 0.56, 1); nuque(0.3, '#ece6d6'); } }
  // --- vêtements portés par-dessus le corps
  const P = T.pieces || [], cuir = T.cuir || '#5a4028';
  const robe = jupe ? piece(B.bassin, tronc(lHa * (jupe === 'jupe' ? 1.62 : 1.45), pTo * (jupe === 'jupe' ? 2.25 : 1.9), lTa * 1.04, pTo * 0.98, jupe === 'jupe' ? yHanche - 0.045 : Lc * 1.05, true), bas, 0, hB * 0.9, 0) : null;
  if (P.includes('tunique')) piece(B.bassin, tronc(lHa * 1.34, pTo * 1.5, lTa * 1.03, pTo * 0.97, Lc * 0.62, true), haut, 0, hB * 0.6, 0);
  if (P.includes('pourpoint')) piece(B.bassin, tronc(lHa * 1.14, pTo * 1.2, lTa * 1.03, pTo * 0.97, Lc * 0.24, true), haut, 0, hB * 0.6, 0);
  piece(B.colonne, tronc(lTa * 1.06, pTo * 1.0, lTa * 1.06, pTo * 1.0, 0.022), cuir, 0, 0.004, 0, 1); // ceinture
  if (P.includes('bourse')) piece(B.colonne, tronc(0.035, 0.03, 0.03, 0.026, 0.05, true), fonce(cuir, 1.3), lTa * 0.5, 0.004, pTo * 0.3, 1);
  if (P.includes('tablier')) piece(B.colonne, tronc(lHa * 1.0, 0.008, lTa * 0.72, 0.008, hA * 0.75 + Lc * 0.8, true), T.tablierCouleur || '#b8ae94', 0, hA * 0.75, pTo * 0.5 + (jupe ? 0.03 : 0.012), 0);
  if (P.includes('cape')) piece(B.poitrine, tronc(lEp * 1.25, 0.012, lEp * 1.02, 0.012, hP + hA + hB + Lc * 0.75, true), T.capeCouleur || '#4a4a44', 0, hP - 0.004, -pTo / 2 - 0.016, 0).rotation.x = 0.05;
  if (P.includes('tabard')) { for (const sz of [1, -1]) piece(B.poitrine, tronc(lTa * 0.86, 0.008, lEp * 0.8, 0.008, hP + hA + hB * 1.6, true), LIVREE.tunique, 0, hP - 0.01, sz * (pTo / 2 + 0.01), 0); piece(B.poitrine, tronc(lTa * 0.3, 0.004, lTa * 0.3, 0.004, hP * 0.7, true), LIVREE.parement, 0, hP * 0.8, pTo / 2 + 0.016, 1); }
  if (P.includes('cuirasse')) piece(B.poitrine, tronc((lTa + lEp) / 2 * 1.06, pTo * 1.16, lEp * 1.04, pTo * 1.12, hP * 0.92), LIVREE.acier, 0, 0.004, 0, 0);
  if (P.includes('echarpe')) piece(B.colonne, tronc(lTa * 1.1, pTo * 1.06, lTa * 1.1, pTo * 1.06, 0.035), '#9a2a2a', 0, 0.03, 0, 1);
  if (P.includes('galon')) piece(B.poitrine, tronc(lEp * 0.7, pTo * 1.02, lEp * 0.76, pTo * 1.02, 0.016), T.galonCouleur || '#c8a040', 0, hP - 0.02, 0, 1);
  if (T.embleme) piece(B.poitrine, tronc(0.05, 0.006, 0.05, 0.006, 0.06), T.embleme, 0, hP * 0.4, pTo / 2 + (P.includes('cuirasse') ? 0.022 : 0.008), 0); /* emblème sur la poitrine (marteau de Sigmar, marque de guilde) */
  if (P.includes('chaine')) { piece(B.poitrine, tronc(lEp * 0.5, 0.006, lEp * 0.82, 0.006, hP * 0.42), '#c8a040', 0, hP * 0.5, pTo / 2 + 0.007, 0); piece(B.poitrine, tronc(lEp * 0.38, 0.008, lEp * 0.7, 0.008, hP * 0.36), haut, 0, hP * 0.58, pTo / 2 + 0.009, 1); } /* chaîne de charge */
  if (P.includes('corde')) piece(B.colonne, tronc(0.014, 0.014, 0.014, 0.014, 0.2, true), '#d8cca8', lTa * 0.3, 0.01, pTo * 0.52, 1);
  if (P.includes('baluchon')) piece(B.poitrine, tronc(lEp * 0.8, pTo * 0.9, lEp * 0.66, pTo * 0.7, hP * 0.95), '#8a7a5c', 0, -hP * 0.1, -pTo * 0.95, 0); /* ballot sur le dos */
  if (P.includes('sacoche')) piece(B.colonne, tronc(0.07, 0.03, 0.07, 0.03, 0.08, true), '#5a4028', -lTa * 0.55, 0.0, pTo * 0.1, 1);
  if (P.includes('haillons')) for (const sx of [-1, 1]) piece(B.bassin, tronc(0.03, 0.006, 0.05, 0.006, 0.09, true), fonce(haut, 0.7), sx * lHa * 0.3, -0.02, pTo * 0.55, 1);
  if (T.suie) piece(B.tete, tronc(lt * 0.5, 0.004, lt * 0.5, 0.004, ht * 0.12), '#4a4038', -lt * 0.12, ht * 0.4, pt / 2 + 0.002, 1);
  if (P.includes('gilet')) for (const sx of [-1, 1]) piece(B.poitrine, tronc(lTa * 0.3, 0.008, lEp * 0.36, 0.008, hP + hA * 0.8, true), T.giletCouleur || '#a8442e', sx * lEp * 0.28, hP - 0.012, pTo / 2 + 0.008, 0); /* gilet ouvert des halfelins */
  if (P.includes('ceinturon')) { piece(B.colonne, tronc(lTa * 1.1, pTo * 1.05, lTa * 1.1, pTo * 1.05, 0.045), '#3a2a1c', 0, -0.006, 0, 0); piece(B.colonne, tronc(0.05, 0.008, 0.05, 0.008, 0.05), '#c8a040', 0, -0.008, pTo * 0.53, 1); } /* large ceinturon à boucle des nains */
  if (P.includes('brassard')) piece(B.bras_g, tronc(lb * 1.16, lb * 1.16, lb * 1.16, lb * 1.16, 0.03, true), '#1e1c1a', 0, -Lb * 0.3, 0, 0); /* brassard de deuil */
  if (P.includes('ruban')) { piece(B.poitrine, tronc(lEp * 0.6, pTo * 1.03, lEp * 0.66, pTo * 1.03, 0.014), T.rubanCouleur || '#b03a3a', 0, hP - 0.03, 0, 1); piece(B.tete, tronc(lt + 0.03, pt + 0.03, lt + 0.03, pt + 0.03, ht * 0.07), T.rubanCouleur || '#b03a3a', 0, ht * 0.7, 0, 1); } /* rubans de fête */
  if (T.rapiece) piece(B.colonne, tronc(0.04, 0.004, 0.04, 0.004, 0.045), fonce(haut, 0.72), lTa * 0.18, hA * 0.3, pTo / 2 + 0.006, 1);
  if (T.bouclier) { const bo = piece(B.avant_g, tronc(0.13, 0.012, 0.17, 0.012, 0.22, true), LIVREE.tunique, -la * 0.75, 0.05, 0, 0); bo.rotation.y = Math.PI / 2; piece(bo, tronc(0.05, 0.006, 0.05, 0.006, 0.05), LIVREE.parement, 0, -0.13, 0.008, 1); }
  let hampe = null, droite = false;
  // --- ce que tient la main droite : l'accessoire du pack s'il est chargé, sinon une hampe ou un bâton taillé ici
  if (T.accessoire) { const long = /lance|hallebarde/.test(T.accessoire), q = !long && prop && prop('pa_' + T.accessoire); /* les armes d'hast sont taillées ici : tenues droites, à la bonne longueur */
    if (q) { q.scale.setScalar(1 / h); q.traverse((o) => { if (o.isMesh) { o.userData.d = 1; if (o.material && o.material.metalness === 1) { o.material = o.material.clone(); o.material.metalness = 0; o.material.roughness = 0.9; } } }); q.position.set(0, -0.02, 0.01); B.main_d.add(q); }
    else { hampe = os(B.main_d, 0, -0.02, 0.02); droite = long; piece(hampe, tronc(0.014, 0.014, 0.014, 0.014, long ? 1.18 : /canne|baton/.test(T.accessoire) ? 0.52 : 0.3), '#6a4a2a', 0, long ? -0.5 : /canne|baton/.test(T.accessoire) ? -0.47 : -0.12, 0, 0); if (long) { piece(hampe, tronc(0.03, 0.008, 0.004, 0.004, 0.12), LIVREE.acier, 0, 0.68, 0, 0); if (T.accessoire === 'hallebarde') piece(hampe, tronc(0.09, 0.006, 0.05, 0.006, 0.07), LIVREE.acier, 0.03, 0.6, 0, 1); } } }
  // --- silhouette lointaine : trois blocs, un seul regard suffit
  const bloc = new THREE.Group(); bloc.visible = false; corps.add(bloc); { const m = (g, c, y) => { const q = new THREE.Mesh(g, mat(c)); q.position.y = y; bloc.add(q); };
    m(tronc(lHa * (jupe ? 1.7 : 1.05), pTo * (jupe ? 2 : 1), lTa, pTo, yHanche), jupe ? bas : jambes === bas ? bas : jambes, 0); m(tronc(lTa, pTo, lEp * 1.25, pTo, torse), P.includes('tabard') ? LIVREE.tunique : haut, yHanche); m(tronc(lt, pt, lt, pt, ht + cou), T.coiffe && T.coiffe !== 'paille' ? (T.coiffeCouleur || peau) : S.cheveux && !/calvitie|ras/.test(S.coiffure) ? S.cheveux : peau, yCou); }
  const details = []; corps.traverse((o) => { if (o.isMesh && o.userData.d === 1) details.push(o); }); const os0 = [B.bassin];

  // --- animation : des poses visées, que le squelette rejoint en douceur
  const A = { cg: 0, cd: 0, jg: 0, jd: 0, bg: 0, bd: 0, zg: 0, zd: 0, ag: 0, ad: 0, tx: 0, ty: 0, hx: 0, y: 0 }, C = { ...A };
  let mode = 'idle', geste = 'repos', t = Math.random() * 6, coup = 0, mort = false, chute = 0, lod = 0, saut = 0; const vieux = S.age === 'ancien', pas = (jupe ? 0.3 : 0.52) * (vieux ? 0.62 : 1), tenu = /lance|hallebarde/.test(T.accessoire || ''), canne = T.accessoire === 'canne';
  const viser = (dt) => { const s = Math.sin(t), c = Math.cos(t); for (const k in A) A[k] = 0; A.tx = voute; A.hx = -voute * 0.5;
    if (mode === 'walk' || mode === 'run') { const k = mode === 'run' ? 1.5 : 1; A.cg = -pas * k * s; A.cd = pas * k * s; A.jg = Math.max(0, c) * 0.75 * k * (jupe ? 0.5 : 1); A.jd = Math.max(0, -c) * 0.75 * k * (jupe ? 0.5 : 1); A.bg = 0.42 * k * s; A.bd = tenu ? -0.25 : canne ? -0.3 - 0.25 * s : -0.42 * k * s; A.ag = -0.2 - (mode === 'run' ? 0.7 : 0); A.ad = tenu ? -1.1 : -0.2 - (mode === 'run' ? 0.7 : 0); A.y = Math.abs(s) * (enfant ? 0.016 : 0.009); A.tx += mode === 'run' ? 0.14 : 0.03; }
    else switch (geste) {
      case 'marteler': { const u = (Math.sin(t * 1.3) + 1) / 2; A.bd = -1.9 + 1.5 * u * u; A.ad = -0.9 + 0.5 * u; A.bg = -0.5; A.ag = -0.9; A.tx += 0.16 + 0.06 * u; break; }
      case 'balayer': A.bg = -0.65 + 0.2 * s; A.bd = -0.65 - 0.2 * s; A.ag = A.ad = -0.5; A.ty = 0.3 * s; A.tx += 0.2; break;
      case 'biner': { const u = (Math.sin(t * 0.9) + 1) / 2; A.tx += 0.45 + 0.25 * u; A.bg = A.bd = -1.3 + 0.8 * u; A.ag = A.ad = -0.5; A.jg = A.jd = 0.2; A.cg = A.cd = -0.25; break; }
      case 'laver': A.tx += 0.75; A.bg = -1.1 + 0.25 * s; A.bd = -1.1 - 0.25 * s; A.ag = A.ad = -0.4; A.cg = A.cd = -0.5; A.jg = A.jd = 0.6; A.y = -0.03; break;
      case 'porter': A.bg = A.bd = -0.35; A.ag = A.ad = -1.25; A.zg = 0.12; A.zd = -0.12; A.tx -= 0.05; break;
      case 'mendier': A.tx += 0.22; A.hx = 0.2; A.bd = -0.9; A.ad = -0.7 + 0.08 * s; A.zd = -0.1; break;
      case 'garde': A.bd = -0.2; A.ad = tenu ? -1.25 : -0.1; A.bg = 0.05; A.hx += 0.04 * Math.sin(t * 0.3); A.ty = 0.12 * Math.sin(t * 0.17); break;
      case 'exercice': { const u = Math.max(0, Math.sin(t * 1.1)); A.bd = -0.4 - 1.0 * u; A.ad = -1.2 + 0.9 * u; A.bg = -0.6 - 0.5 * u; A.ag = -0.9 + 0.5 * u; A.cg = -0.5 * u; A.cd = 0.35 * u; A.jd = 0.2 * u; A.tx += 0.18 * u; break; }
      case 'prier': A.tx += 0.28; A.hx = 0.3; A.bg = A.bd = -0.55; A.ag = A.ad = -1.7; A.zg = 0.25; A.zd = -0.25; break;
      case 'parler': { const u = Math.sin(t * 0.8), w = Math.sin(t * 1.7); A.bd = -0.5 - 0.3 * Math.max(0, u); A.ad = -0.9 - 0.4 * Math.max(0, w); A.bg = u < -0.4 ? -0.4 : 0.03; A.ag = u < -0.4 ? -0.8 : -0.1; A.hx = 0.05 * w; A.ty = 0.1 * u; break; }
      case 'assis': A.cg = A.cd = -1.45; A.jg = A.jd = 1.4; A.y = -Lc * 0.92; A.bg = A.bd = -0.35; A.ag = A.ad = -0.9 + 0.06 * s; A.tx += 0.06; break;
      case 'jouer': { const u = Math.abs(Math.sin(t * 2.2)); A.y = u * 0.05; A.bg = -1.6 * u; A.bd = -1.2 * (1 - u); A.cg = -0.5 * u; A.jd = 0.6 * u; break; }
      case 'danser': A.y = Math.abs(s) * 0.03; A.ty = 0.5 * s; A.bg = -2.2 + 0.3 * c; A.bd = -2.2 - 0.3 * c; A.zg = 0.4; A.zd = -0.4; A.cg = -0.3 * Math.max(0, s); A.cd = -0.3 * Math.max(0, -s); break;
      default: A.bg = 0.03 * s; A.bd = tenu ? -0.2 : canne ? -0.35 : -0.03 * s; A.ad = tenu ? -1.25 : canne ? -0.5 : -0.08; A.ag = -0.08; A.tx += 0.012 * Math.sin(t * 0.7); }
    if (coup > 0) { const u = Math.sin(coup / 0.35 * Math.PI); A.bd = -2.3 * u; A.ad = -0.4; A.tx += 0.2 * u; }
    const k = Math.min(1, dt * 9); for (const q in A) C[q] += (A[q] - C[q]) * k; };
  const appliquer = () => { B.cuisse_g.rotation.x = C.cg; B.cuisse_d.rotation.x = C.cd; B.jambe_g.rotation.x = C.jg; B.jambe_d.rotation.x = C.jd; B.bras_g.rotation.x = C.bg; B.bras_d.rotation.x = C.bd; B.bras_g.rotation.z = -C.zg - 0.03; B.bras_d.rotation.z = -C.zd + 0.03; B.avant_g.rotation.x = C.ag; B.avant_d.rotation.x = C.ad; B.colonne.rotation.x = C.tx * 0.6; B.poitrine.rotation.x = C.tx * 0.4; B.colonne.rotation.y = C.ty; B.cou.rotation.x = C.hx; os0[0].position.y = yHanche + C.y;
    if (robe) robe.rotation.x = (C.cg + C.cd) / 2 * 0.3; /* la jupe suit les cuisses quand on s'assied */ if (hampe && droite) hampe.rotation.x = -(C.bd + C.ad + C.tx) + (geste === 'exercice' && mode === 'idle' ? 1.3 : 0); /* l'arme d'hast reste droite, quoi que fasse le bras ; à l'exercice, on la pointe */ };
  viser(1); appliquer();
  const niveau = (n) => { if (n === lod) return; lod = n; for (const o of details) o.visible = n === 0; const loin = n === 2; bloc.visible = loin; B.bassin.visible = !loin; };
  return { obj, isModel: true, estPersonnage: true, aspect: 0.5, deathTime: 2.2, os: B,
    pose(k) { if (mort) return; if (k === 'attack') coup = 0.35; else if (k !== 'hit') mode = k === 'walk' || k === 'run' ? k : 'idle'; },
    activite(g) { geste = g || 'repos'; }, geste: () => geste, niveau, lod: () => lod,
    face(yaw) { obj.rotation.y = yaw; },
    die() { mort = true; },
    update(dt, light, hurt, dying) { if (mort) { chute = Math.min(1, chute + dt * 2.2); corps.rotation.x = -1.45 * chute; corps.position.y = 0.12 * chute * h; if (dying !== undefined && dying < 0.6) obj.position.y -= dt * 1.5; return; }
      if (regard.actif) { const d = Math.hypot(obj.position.x - regard.x, obj.position.z - regard.z); niveau(d > DISTANCES[1] * (lod === 2 ? 0.9 : 1) ? 2 : d > DISTANCES[0] * (lod >= 1 ? 0.9 : 1) ? 1 : 0); }
      const marche = mode === 'walk' || mode === 'run'; if (lod === 2) { if (marche) { saut += dt * 8; bloc.position.y = Math.abs(Math.sin(saut)) * 0.012; } return; } // au loin : la silhouette suffit
      coup = Math.max(0, coup - dt); t += dt * (marche ? (mode === 'run' ? 11 : 7.2) * (vieux ? 0.72 : enfant ? 1.15 : 1) : 2.2); viser(dt); appliquer(); },
  }; }

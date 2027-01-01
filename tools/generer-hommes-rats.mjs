// Pack hommes-rats (feuille de route A11). Base anatomique : le ratier des cryptes du Bestiaire des Landres v0.1 (CC0) —
// museau, oreilles, queue articulée (trois os), griffes, jambes fléchies — sur le squelette de seize os commun, plus la
// queue. Chaque archétype en est tiré par les outils communs (pack-modulaire.mjs) : morphologie (carrure, maigreur,
// taille), posture durable (dos voûté, tête en avant, queue), pelage par clan, équipement propre. Le rat géant vient du
// rat de la faune, le rat-ogre du même corps de ratier, massif. Les sources (assets/packs/hommes-rats-source) ne sont
// jamais modifiées.   node tools/generer-hommes-rats.mjs   écrit assets/models/hr_<role>.glb, la fiche et src/hommes-rats-modeles.js
import { writeFileSync, mkdirSync } from 'node:fs';
import { root, lire, composer, deriver, BASE, matiereCommune } from './pack-modulaire.mjs';
// Pelages et étoffes de clan. malepierre : ce qui luit.
const ROUGE = [0.1, 0.02, 0.018], VERT = [0.045, 0.06, 0.03], NOIR = [0.024, 0.024, 0.03], BRONZE = [0.09, 0.06, 0.03], GRIS = [0.07, 0.07, 0.075];
const PEAUX = {
  galeux: { skin: [0.12, 0.1, 0.085], skin_dark: [0.05, 0.04, 0.034], cloth: [0.05, 0.04, 0.03], eye: [0.3, 0.06, 0.03], scar: [0.14, 0.04, 0.04] },
  brun: { skin: [0.075, 0.055, 0.04], skin_dark: [0.03, 0.022, 0.016], cloth: ROUGE, eye: [0.38, 0.05, 0.03] },
  roux: { skin: [0.1, 0.055, 0.03], skin_dark: [0.04, 0.022, 0.012], cloth: ROUGE, eye: [0.38, 0.05, 0.03] },
  noir: { skin: [0.052, 0.048, 0.05], skin_dark: [0.02, 0.019, 0.02], cloth: NOIR, leather: [0.015, 0.014, 0.014], eye: [0.42, 0.04, 0.03] },
  ombre: { skin: [0.07, 0.07, 0.082], skin_dark: [0.028, 0.028, 0.034], cloth: NOIR, leather: [0.014, 0.014, 0.016], iron: [0.03, 0.032, 0.036], eye: [0.5, 0.06, 0.03] },
  peste: { skin: [0.075, 0.082, 0.05], skin_dark: [0.03, 0.034, 0.02], cloth: VERT, laine: [0.035, 0.045, 0.025], eye: [0.5, 0.45, 0.1], scar: [0.16, 0.13, 0.04] },
  cendre: { skin: [0.09, 0.088, 0.082], skin_dark: [0.036, 0.035, 0.033], cloth: BRONZE, eye: [0.38, 0.05, 0.03] },
  blanc: { skin: [0.3, 0.29, 0.27], skin_dark: [0.13, 0.12, 0.11], cloth: GRIS, fourrure: [0.06, 0.06, 0.066], leather: [0.045, 0.045, 0.05], laine: [0.05, 0.05, 0.055], eye: [0.55, 0.05, 0.04] },
  pale: { skin: [0.17, 0.13, 0.11], skin_dark: [0.07, 0.05, 0.042], cloth: ROUGE, eye: [0.4, 0.05, 0.03], scar: [0.16, 0.03, 0.03] },
};
// Postures et morphologies. La base : dos voûté, tête portée en avant, queue relevée.
const P = (dos, tete, plus = {}) => ({ spine: [dos, 0, 0], head: [tete, 0, 0], ...plus });
const MAIGRE = { spine: { s: [0.86, 0.98, 0.8] }, 'upper_arm.L': { s: [0.78, 1, 0.78] }, 'upper_arm.R': { s: [0.78, 1, 0.78] }, 'thigh.L': { s: [0.8, 1, 0.8] }, 'thigh.R': { s: [0.8, 1, 0.8] } };
const FORT = { spine: { s: [1.2, 1.06, 1.22] }, 'upper_arm.L': { s: [1.22, 1.04, 1.22] }, 'upper_arm.R': { s: [1.22, 1.04, 1.22] }, 'forearm.L': { s: [1.12, 1, 1.12] }, 'forearm.R': { s: [1.12, 1, 1.12] }, 'thigh.L': { s: [1.12, 1, 1.12] }, 'thigh.R': { s: [1.12, 1, 1.12] }, head: { s: [0.94, 0.94, 0.94] } };
const ELANCE = { spine: { s: [0.88, 1.04, 0.84] }, 'upper_arm.L': { s: [0.84, 1.06, 0.84] }, 'upper_arm.R': { s: [0.84, 1.06, 0.84] }, 'forearm.L': { s: [0.9, 1.08, 0.9] }, 'forearm.R': { s: [0.9, 1.08, 0.9] }, 'thigh.L': { s: [0.86, 1.04, 0.86] }, 'thigh.R': { s: [0.86, 1.04, 0.86] } };
const OGRE = { pelvis: { t: [0, 0.02, 0] }, spine: { s: [1.55, 1.22, 1.6] }, head: { s: [0.62, 0.64, 0.62] }, 'upper_arm.L': { s: [1.25, 1.12, 1.25] }, 'upper_arm.R': { s: [1.25, 1.12, 1.25] }, 'forearm.L': { s: [1.3, 1.2, 1.3] }, 'forearm.R': { s: [1.3, 1.2, 1.3] }, 'hand.L': { s: [1.3, 1.3, 1.3] }, 'hand.R': { s: [1.3, 1.3, 1.3] }, 'thigh.L': { s: [1.3, 0.96, 1.3] }, 'thigh.R': { s: [1.3, 0.96, 1.3] } };
const GLOW = { malepierre: [0.15, 0.9, 0.2] };
// cle, nom, archétype, clan, priorité ; tout vient du même corps
const D0 = { source: 'ratier', corps: 'ratier_des_cryptes_mesh', modules: [], neuf: [], clips: ['death'] };
const PACK = [
  { ...D0, cle: 'esclave', nom: 'Esclave', archetype: 'esclave', clan: 'aucun', prio: 'P0', peau: 'galeux', echelle: 0.86, morpho: MAIGRE, posture: P(24, -16, { 'upper_arm.L': [-8, 0, 0], 'upper_arm.R': [-8, 0, 0] }), sans: ['iron', 'leather'], neuf: ['pique', 'chaines', 'guenilles'] },
  { ...D0, cle: 'guerrier', nom: 'Guerrier des clans', archetype: 'guerrier', clan: 'guerre', prio: 'P0', peau: 'brun', echelle: 1, posture: P(12, -8), neuf: ['epee', 'targe', 'guenilles'], clips: ['roar', 'death'] },
  { ...D0, cle: 'vermine', nom: 'Vermine de choc', archetype: 'vermine', clan: 'guerre', prio: 'P0', peau: 'noir', echelle: 1.16, morpho: FORT, posture: P(5, -3), neuf: ['hallebarde', 'plastron'], clips: ['roar', 'death'] },
  { ...D0, cle: 'coureur', nom: 'Coureur nocturne', archetype: 'coureur', clan: 'ombres', prio: 'P1', peau: 'cendre', echelle: 0.94, morpho: MAIGRE, posture: P(18, -12), sans: ['iron'], neuf: ['lame_d', 'capuche'] },
  { ...D0, cle: 'egoutier', nom: 'Coureur d’égout', archetype: 'egoutier', clan: 'ombres', prio: 'P1', peau: 'ombre', echelle: 0.96, morpho: ELANCE, posture: P(20, -14), sans: ['iron'], neuf: ['lame_d', 'lame_g', 'capuche', 'guenilles'] },
  { ...D0, cle: 'assassin', nom: 'Assassin', archetype: 'assassin', clan: 'ombres', prio: 'P1', peau: 'noir', echelle: 1.02, morpho: ELANCE, posture: P(14, -10, { 'upper_arm.L': [-20, 0, 12], 'upper_arm.R': [-20, 0, -12] }), sans: ['iron'], neuf: ['lame_d', 'lame_g', 'capuche'], clips: ['death'] },
  { ...D0, cle: 'moine', nom: 'Moine de la peste', archetype: 'moine', clan: 'peste', prio: 'P1', peau: 'peste', echelle: 1.0, posture: P(20, -12), sans: ['iron'], neuf: ['lame_d', 'linceul'], clips: ['roar', 'death'] },
  { ...D0, cle: 'maitre_meute', nom: 'Maître de meute', archetype: 'maitre_meute', clan: 'betes', prio: 'P1', peau: 'roux', echelle: 1.08, morpho: FORT, posture: P(10, -6), neuf: ['fouet', 'guenilles'], clips: ['roar', 'death'] },
  { ...D0, cle: 'seigneur', nom: 'Seigneur de guerre', archetype: 'seigneur', clan: 'guerre', prio: 'P2', peau: 'noir', echelle: 1.24, morpho: FORT, posture: P(3, -2), neuf: ['hallebarde', 'plastron', 'cape', 'banniere'], clips: ['roar', 'death'] },
  { ...D0, cle: 'prophete', nom: 'Prophète gris', archetype: 'prophete', clan: 'prophetes', prio: 'P2', peau: 'blanc', echelle: 1.1, posture: P(14, -8), sans: ['iron'], neuf: ['baton', 'cornes', 'cape', 'guenilles'], lueur: { eye: [0.5, 0.9, 0.2] }, clips: ['cast', 'roar', 'death'] },
  { ...D0, cle: 'technomage', nom: 'Technomage', archetype: 'technomage', clan: 'machines', prio: 'P2', peau: 'cendre', echelle: 1.0, posture: P(16, -10), neuf: ['baton', 'generateur', 'guenilles'], lueur: GLOW, clips: ['cast', 'death'] },
  { ...D0, cle: 'tireur', nom: 'Tireur au long fusil', archetype: 'tireur', clan: 'machines', prio: 'P3', peau: 'brun', echelle: 0.98, posture: P(12, -8), neuf: ['fusil', 'guenilles'], lueur: GLOW, clips: ['shoot', 'death'] },
  { ...D0, cle: 'mitrailleur', nom: 'Servant de mitraille', archetype: 'mitrailleur', clan: 'machines', prio: 'P3', peau: 'cendre', echelle: 1.02, posture: P(14, -8), neuf: ['mitraille', 'generateur'], lueur: GLOW, clips: ['shoot', 'death'] },
  { ...D0, cle: 'encenseur', nom: 'Encenseur à peste', archetype: 'encenseur', clan: 'peste', prio: 'P3', peau: 'peste', echelle: 1.04, posture: P(16, -10, { 'upper_arm.R': [-30, 0, -10] }), sans: ['iron'], neuf: ['encensoir', 'linceul'], lueur: GLOW, clips: ['roar', 'death'] },
  { ...D0, cle: 'rat_ogre', nom: 'Rat-ogre', archetype: 'rat_ogre', clan: 'betes', prio: 'P0', peau: 'pale', echelle: 1.55, morpho: OGRE, posture: P(20, -14, { 'upper_arm.L': [-14, 0, 14], 'upper_arm.R': [-14, 0, -14], 'forearm.L': [-16, 0, 0], 'forearm.R': [-16, 0, 0] }), sans: ['leather'], clips: ['roar', 'death'] },
];
const SOURCES = { ratier: lire(root + 'assets/packs/hommes-rats-source/ratier_des_cryptes.glb') };
const fiche = PACK.map((D) => ({ ...composer(D.cle, { role: D.archetype, ...D }, { sources: SOURCES, peaux: PEAUX, prefixe: 'hr_', rig: 'rig_homme_rat', outil: 'tools/generer-hommes-rats.mjs', matiere: matiereCommune, echelleNeuf: () => (D.archetype === 'rat_ogre' ? 1.1 : 0.78) }), cle: D.cle, archetype: D.archetype, clan: D.clan, priorite: D.prio }));
// Le rat géant : le rat de la faune, la tête lourde, le poil pelé et sombre, les incisives et l'œil luisants
const RAT = lire(root + 'assets/packs/hommes-rats-source/an_rat.glb'), RB = (() => { const a = RAT.json.accessors[RAT.json.meshes[0].primitives[0].attributes.POSITION]; return { x1: a.max[0], y0: a.min[1], y1: a.max[1], z0: a.min[2], z1: a.max[2] }; })();
const rat = deriver(RAT, { nomSortie: 'hr_rat_geant', outil: 'tools/generer-hommes-rats.mjs', teinte: [0.3, 0.25, 0.22], morpho: { tete: { s: [1.28, 1.2, 1.18] }, tronc: { s: [1.08, 1.12, 1] }, queue_0: { s: [1.3, 1, 1.3] } }, palette: { bone: [0.5, 0.42, 0.26], eye: [0.5, 0.08, 0.04], scar: [0.16, 0.05, 0.05] }, lueur: { eye: [0.8, 0.1, 0.05] },
  pieces: (b, id) => { const t = id('tronc'), h = id('tete'), H = RB.y1 - RB.y0, L = RB.z1 - RB.z0; for (const s of [-1, 1]) { b('eye', h, [s * RB.x1 * 0.32, RB.y0 + H * 0.7, RB.z1 - L * 0.11], [H * 0.03, H * 0.03, H * 0.03]); b('bone', h, [s * RB.x1 * 0.08, RB.y0 + H * 0.36, RB.z1 - L * 0.015], [H * 0.022, H * 0.07, H * 0.02], { haut: 0.5, rot: [180, 0, 0] }); } for (let k = 0; k < 4; k++) b('scar', t, [(k % 2 ? 1 : -1) * RB.x1 * 0.5, RB.y0 + H * (0.62 + (k % 3) * 0.06), RB.z0 + L * (0.35 + k * 0.1)], [H * 0.015, H * 0.09, H * 0.16], { rot: [0, 0, (k % 2 ? 1 : -1) * 20] }); for (let k = 0; k < 5; k++) b('bone', t, [0, RB.y0 + H * 0.93, RB.z0 + L * (0.34 + k * 0.07)], [H * 0.02, H * 0.045, H * 0.03], { haut: 0.3 }); } });
mkdirSync(root + 'assets/packs/hommes-rats', { recursive: true });
writeFileSync(root + 'assets/packs/hommes-rats/pack.json', JSON.stringify({ nom: 'Pack hommes-rats', version: '1.0', lot: 'A11', licence: 'CC0 1.0', origine: 'Corps : ratier des cryptes, Bestiaire des Landres v0.1 (CC0) ; rat géant : rat de la Faune sauvage v0.1 (CC0) ; morphologies, postures, pelages, équipement « mod__neuf__ » et animations cast, shoot, roar, death : ce dépôt (CC0)', squelette: { nom: 'rig_homme_rat', os: 19, noms: SOURCES.ratier.json.nodes.slice(0, 19).map((n) => n.name) }, palettes: { base: BASE, peaux: PEAUX }, modeles: fiche, rat_geant: rat }, null, 1) + '\n');
writeFileSync(root + 'src/hommes-rats-modeles.js', `// Pack hommes-rats (A11) — écrit par tools/generer-hommes-rats.mjs : ne pas modifier à la main.
export const MODELES_HR = ${JSON.stringify({ ...Object.fromEntries(fiche.map((f) => [f.cle, { modele: f.id, nom: f.nom, archetype: f.archetype, clan: f.clan, taille: f.taille, hauteur: f.hauteur, animations: f.animations }])), rat_geant: { modele: rat.id, nom: 'Rat géant', archetype: 'rat_geant', clan: 'betes', animations: rat.animations } }, null, 1)};
export const artHommeRat = (cle) => { const o = MODELES_HR[cle], a = o.animations; if (a.includes('marche')) return { kind: 'model', model: o.modele, clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } }; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: a.includes('cast') ? 'cast' : a.includes('shoot') ? 'shoot' : 'attack', hit: 'hit', death: 'death' } }; };
`);
for (const f of fiche) console.log(`${f.id} : ${f.triangles} triangles, ${Math.round(f.octets / 1024)} ko, corps ${f.taille} m, ${f.animations.slice(4).join('/')}`);

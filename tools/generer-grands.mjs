// Pack trolls, ogres et géants (feuille de route A09). Les trolls viennent de l'Atelier modulaire des Peaux-Vertes v0.1
// (CC0), déjà au dépôt. Il n'existait ni ogre ni géant : ils sont tirés du même squelette de troll, dont on change la
// pose de repos de quelques os (pack-modulaire.mjs : « morpho ») — l'ogre a le ventre lourd et la tête petite, le géant
// de longues jambes, des épaules hautes et une tête réduite — et la carnation : chair terne, pas de peau verte.
// Les fichiers d'origine (assets/packs/grands-source) ne sont jamais modifiés.
//   node tools/generer-grands.mjs   écrit assets/models/pv_<famille>_<role>.glb, src/grands.js et la fiche du pack.
import { writeFileSync, mkdirSync } from 'node:fs';
import { root, lire, composer, BASE } from './pack-modulaire.mjs';
const PEAUX = { pierre: { skin: [0.07, 0.074, 0.07], skin_dark: [0.03, 0.032, 0.031] }, vase: { skin: [0.05, 0.062, 0.038], skin_dark: [0.022, 0.028, 0.018] }, tourbe: { skin: [0.06, 0.05, 0.034], skin_dark: [0.027, 0.022, 0.015] },
  chair: { skin: [0.15, 0.105, 0.078], skin_dark: [0.07, 0.046, 0.034] }, suif: { skin: [0.17, 0.14, 0.1], skin_dark: [0.08, 0.064, 0.045] }, hale: { skin: [0.12, 0.08, 0.05], skin_dark: [0.055, 0.035, 0.022] }, cendre: { skin: [0.1, 0.095, 0.085], skin_dark: [0.045, 0.043, 0.038] } };
const M = (src, ...noms) => noms.map((n) => [src, n]);
// L'ogre : ventre et torse élargis, tête et jambes proportionnellement plus petites ; le géant : jambes allongées, tête réduite
const OGRE = { spine: { s: [1.12, 1.0, 1.5] }, head: { s: [0.78, 0.8, 0.62] }, 'thigh.L': { s: [1.15, 0.9, 1.15] }, 'thigh.R': { s: [1.15, 0.9, 1.15] } };
const GEANT = { pelvis: { t: [0, 0.32, 0] }, spine: { s: [0.94, 1.12, 0.92] }, head: { s: [0.74, 0.7, 0.78] }, 'thigh.L': { s: [0.92, 1.22, 0.92] }, 'thigh.R': { s: [0.92, 1.22, 0.92] }, 'shin.L': { s: [1, 1.12, 1] }, 'shin.R': { s: [1, 1.12, 1] } };
const PACK = [
  { famille: 'troll', cle: 'guerrier', nom: 'Troll de pierre', source: 'guerrier', modules: M('guerrier', 'mod__armor__fer', 'mod__head__brut', 'mod__helmet__casque', 'mod__shield__rond', 'mod__weapon__hache'), neuf: [], peau: 'pierre', echelle: 1, clips: ['roar', 'death'], role: 'mêlée, bouclier' },
  { famille: 'troll', cle: 'pillard', nom: 'Troll des cols', source: 'pillard', modules: M('pillard', 'mod__armor__os', 'mod__gear__trophees', 'mod__head__crocs', 'mod__shield__planche', 'mod__weapon__massue'), neuf: [], peau: 'tourbe', echelle: 1.03, clips: ['roar', 'death'], role: 'mêlée, pavois' },
  { famille: 'troll', cle: 'eclaireur', nom: 'Troll des marais', source: 'eclaireur', modules: M('eclaireur', 'mod__armor__cuir', 'mod__gear__sac', 'mod__head__cicatrice', 'mod__helmet__capuche', 'mod__weapon__lance'), neuf: [], peau: 'vase', echelle: 0.97, clips: ['roar', 'death'], role: 'lance' },
  { famille: 'ogre', cle: 'brute', nom: 'Ogre', source: 'pillard', modules: [...M('pillard', 'mod__gear__trophees', 'mod__head__crocs', 'mod__weapon__massue'), ...M('guerrier', 'mod__armor__fer')], neuf: [], peau: 'chair', echelle: 0.98, morpho: OGRE, clips: ['roar', 'death'], role: 'mêlée lourde' },
  { famille: 'ogre', cle: 'boucher', nom: 'Ogre boucher', source: 'guerrier', modules: [...M('guerrier', 'mod__head__brut'), ...M('pillard', 'mod__armor__os', 'mod__gear__trophees')], neuf: ['couperet', 'collier'], peau: 'suif', echelle: 1.02, morpho: OGRE, clips: ['roar', 'death'], role: 'couperet à deux mains' },
  { famille: 'geant', cle: 'collines', nom: 'Géant des collines', source: 'pillard', modules: M('pillard', 'mod__head__crocs', 'mod__weapon__massue', 'mod__gear__trophees'), neuf: ['cape'], peau: 'hale', echelle: 1.42, morpho: GEANT, clips: ['roar', 'death'], role: 'massue, très grande taille' },
  { famille: 'geant', cle: 'borgne', nom: 'Géant borgne', source: 'eclaireur', modules: [...M('eclaireur', 'mod__head__cicatrice', 'mod__armor__cuir'), ...M('pillard', 'mod__weapon__massue')], neuf: ['cape', 'collier'], peau: 'cendre', echelle: 1.5, morpho: GEANT, clips: ['roar', 'death'], role: 'massue, très grande taille' },
];
const SOURCES = Object.fromEntries(['guerrier', 'pillard', 'eclaireur'].map((k) => [k, lire(root + 'assets/packs/grands-source/pv_troll_' + k + '.glb')]));
const fiche = PACK.map((D) => ({ ...composer(D.famille + '_' + D.cle, D, { sources: SOURCES, peaux: PEAUX, prefixe: 'pv_', rig: 'rig_troll', outil: 'tools/generer-grands.mjs', echelleNeuf: () => 1.28 }), famille: D.famille, cle: D.cle, emploi: D.role, morphologie: D.morpho ? Object.keys(D.morpho) : [] }));
mkdirSync(root + 'assets/packs/grands', { recursive: true });
writeFileSync(root + 'assets/packs/grands/pack.json', JSON.stringify({ nom: 'Pack trolls, ogres et géants', version: '1.0', lot: 'A09', licence: 'CC0 1.0', origine: 'Atelier modulaire des Peaux-Vertes v0.1 (CC0) pour le squelette, le corps et les modules du troll ; morphologies d’ogre et de géant, carnations, pièces « mod__neuf__ » et animations roar, death : ce dépôt (CC0)', squelette: { nom: 'rig_troll', os: 16, noms: SOURCES.guerrier.json.nodes.slice(0, 16).map((n) => n.name) }, morphologies: { ogre: OGRE, geant: GEANT }, palettes: { base: BASE, peaux: PEAUX }, modeles: fiche }, null, 1) + '\n');
writeFileSync(root + 'src/grands.js', `// Pack trolls, ogres et géants (A09) — écrit par tools/generer-grands.mjs : ne pas modifier à la main.
export const GRANDS = ${JSON.stringify(Object.fromEntries(fiche.map((f) => [f.famille + '_' + f.cle, { modele: f.id, nom: f.nom, famille: f.famille, taille: f.taille, hauteur: f.hauteur, animations: f.animations }])), null, 1)};
export const artGrand = (cle) => { const o = GRANDS[cle]; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: 'attack', hit: 'hit', death: 'death' } }; };
export const MODELES_GRANDS = ${JSON.stringify(fiche.map((f) => f.id))};
`);
for (const f of fiche) console.log(`${f.id} : ${f.triangles} triangles, ${Math.round(f.octets / 1024)} ko, corps ${f.taille} m`);

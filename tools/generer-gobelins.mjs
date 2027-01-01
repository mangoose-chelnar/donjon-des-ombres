// Pack gobelins (feuille de route A08) : gobelins, hobgobelins et snotlings. Part des neuf modèles de l'Atelier modulaire
// des Peaux-Vertes v0.1 (CC0) déjà au dépôt — trois squelettes de seize os aux mêmes noms, mêmes modules que les orques.
// Recompose ces modules avec les outils communs (pack-modulaire.mjs), ajoute l'archer et le chaman (arc, carquois,
// bâton, coiffe, collier : les pièces du pack orques, réduites à la taille de chacun), assombrit la palette et ajoute
// les animations de tir, de sort, de cri et de mort. Les fichiers d'origine (assets/packs/gobelins-source) ne sont jamais
// modifiés.   node tools/generer-gobelins.mjs   écrit assets/models/pv_<famille>_<role>.glb, src/gobelins.js et la fiche.
import { writeFileSync, mkdirSync } from 'node:fs';
import { root, lire, composer, BASE } from './pack-modulaire.mjs';
// Peaux : ternes, maladives ; jamais de vert vif
const PEAUX = { vase: { skin: [0.05, 0.064, 0.034], skin_dark: [0.022, 0.03, 0.016] }, ocre: { skin: [0.074, 0.066, 0.032], skin_dark: [0.034, 0.03, 0.015] }, cendre: { skin: [0.062, 0.068, 0.056], skin_dark: [0.027, 0.03, 0.025] }, blafarde: { skin: [0.078, 0.08, 0.062], skin_dark: [0.035, 0.037, 0.029] }, suie: { skin: [0.03, 0.038, 0.028], skin_dark: [0.013, 0.017, 0.012] } };
// Les trois familles : leur squelette, et la taille de leurs pièces nouvelles par rapport à celles d'un orque
const FAMILLES = { gobelin: { rig: 'rig_gobelin', neuf: 0.66, nom: 'gobelin' }, hobgobelin: { rig: 'rig_hobgobelin', neuf: 0.88, nom: 'hobgobelin' }, snotling: { rig: 'rig_snotling', neuf: 0.46, nom: 'snotling' } };
const M = (src, ...noms) => noms.map((n) => [src, n]);
// role → composition. source : guerrier | pillard | eclaireur de la même famille.
const ROLES = {
  guerrier: { nom: 'Guerrier', source: 'guerrier', modules: M('guerrier', 'mod__armor__fer', 'mod__head__brut', 'mod__helmet__casque', 'mod__shield__rond', 'mod__weapon__hache'), neuf: [], clips: ['roar', 'death'], role: 'mêlée, bouclier' },
  pillard: { nom: 'Pillard', source: 'pillard', modules: M('pillard', 'mod__armor__os', 'mod__gear__trophees', 'mod__head__crocs', 'mod__shield__planche', 'mod__weapon__massue'), neuf: [], clips: ['roar', 'death'], role: 'mêlée, pavois' },
  eclaireur: { nom: 'Éclaireur', source: 'eclaireur', modules: M('eclaireur', 'mod__armor__cuir', 'mod__gear__sac', 'mod__head__cicatrice', 'mod__helmet__capuche', 'mod__weapon__lance'), neuf: [], clips: ['death'], role: 'lance, reconnaissance' },
  archer: { nom: 'Archer', source: 'eclaireur', modules: M('eclaireur', 'mod__armor__cuir', 'mod__head__cicatrice', 'mod__helmet__capuche'), neuf: ['arc', 'carquois'], clips: ['shoot', 'death'], role: 'tir' },
  chaman: { nom: 'Chaman', source: 'pillard', modules: [...M('pillard', 'mod__gear__trophees'), ...M('eclaireur', 'mod__head__cicatrice')], neuf: ['baton', 'coiffe', 'collier'], clips: ['cast', 'roar', 'death'], role: 'sorts' },
};
// Ce que chaque famille aligne, avec sa teinte et sa taille
const PACK = [
  ['gobelin', 'guerrier', 'vase', 1], ['gobelin', 'pillard', 'ocre', 1], ['gobelin', 'eclaireur', 'cendre', 0.97], ['gobelin', 'archer', 'blafarde', 0.96], ['gobelin', 'chaman', 'suie', 1.02],
  ['hobgobelin', 'guerrier', 'ocre', 1], ['hobgobelin', 'pillard', 'suie', 1.02], ['hobgobelin', 'eclaireur', 'vase', 0.98], ['hobgobelin', 'archer', 'cendre', 0.98],
  ['snotling', 'guerrier', 'blafarde', 1], ['snotling', 'pillard', 'vase', 1], ['snotling', 'eclaireur', 'ocre', 0.96],
];
const SOURCES = Object.fromEntries(Object.keys(FAMILLES).map((f) => [f, Object.fromEntries(['guerrier', 'pillard', 'eclaireur'].map((k) => [k, lire(root + 'assets/packs/gobelins-source/pv_' + f + '_' + k + '.glb')]))]));
const fiche = PACK.map(([f, r, peau, echelle]) => { const F = FAMILLES[f], D = { ...ROLES[r], nom: ROLES[r].nom + ' ' + F.nom, peau, echelle }; return { ...composer(f + '_' + r, D, { sources: SOURCES[f], peaux: PEAUX, prefixe: 'pv_', rig: F.rig, outil: 'tools/generer-gobelins.mjs', echelleNeuf: () => F.neuf }), famille: f, role: r, emploi: D.role }; /* famille et rôle après la fiche : « role » y désigne l'emploi au combat */ });
mkdirSync(root + 'assets/packs/gobelins', { recursive: true });
writeFileSync(root + 'assets/packs/gobelins/pack.json', JSON.stringify({ nom: 'Pack gobelins', version: '1.0', lot: 'A08', licence: 'CC0 1.0', origine: 'Atelier modulaire des Peaux-Vertes v0.1 (CC0) pour les squelettes, les corps et les modules repris ; pièces « mod__neuf__ », palettes et animations shoot, cast, roar, death : ce dépôt (CC0)', familles: Object.fromEntries(Object.entries(FAMILLES).map(([k, F]) => [k, { squelette: F.rig, os: 16, piecesNeuves: F.neuf }])), squelette: { os: 16, noms: SOURCES.gobelin.guerrier.json.nodes.slice(0, 16).map((n) => n.name) }, emplacements: ['body', 'head', 'helmet', 'armor', 'shield', 'weapon', 'gear', 'neuf'], palettes: { base: BASE, peaux: PEAUX }, modeles: fiche }, null, 1) + '\n');
writeFileSync(root + 'src/gobelins.js', `// Pack gobelins (A08) — écrit par tools/generer-gobelins.mjs : ne pas modifier à la main.
// taille : du sol au sommet du crâne ou du casque (le jeu met le corps à l'échelle d'après elle).
export const GOBELINS = ${JSON.stringify(Object.fromEntries(fiche.map((f) => [f.famille + '_' + f.role, { modele: f.id, nom: f.nom, famille: f.famille, taille: f.taille, hauteur: f.hauteur, animations: f.animations }])), null, 1)};
// L'art d'un monstre de la famille : le modèle, sa taille de corps, et ses animations (attaque : tir pour l'archer, sort pour le chaman)
export const artGobelin = (cle) => { const o = GOBELINS[cle]; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: o.animations.includes('shoot') ? 'shoot' : o.animations.includes('cast') ? 'cast' : 'attack', hit: 'hit', death: 'death' } }; };
export const MODELES_GOBELINS = ${JSON.stringify(fiche.map((f) => f.id))};
`);
for (const f of fiche) console.log(`${f.id} : ${f.triangles} triangles, ${Math.round(f.octets / 1024)} ko, corps ${f.taille} m, ${f.animations.slice(5).join('/')}`);

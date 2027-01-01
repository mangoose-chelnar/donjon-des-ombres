// Pack orques (feuille de route A07). Part des trois orques de l'Atelier modulaire des Peaux-Vertes v0.1 (CC0) déjà au
// dépôt : même squelette de seize os, mêmes modules (corps, têtes, armures, casques, boucliers, armes, paquetage). Ce
// générateur recompose ces modules, y ajoute des pièces nouvelles faites de volumes à facettes (arc, carquois, bâton de
// chaman, coiffe, cimier, cape, couperet, bannière), assombrit la palette et ajoute des animations (tir, sort, cri, mort).
// Aucune dépendance. Les fichiers d'origine sont lus dans assets/packs/orques-source/ et ne sont jamais modifiés.
//   node tools/generer-orques.mjs        écrit assets/models/pv_orque_<role>.glb et assets/packs/orques/pack.json
// Repère : mètres, Y vers le haut, le modèle regarde vers +Z ; sa main d'arme est du côté des X positifs.
import { writeFileSync, mkdirSync } from 'node:fs';
import { root, lire, composer, BASE } from './pack-modulaire.mjs';
const PEAUX = { olive: { skin: [0.04, 0.056, 0.03], skin_dark: [0.017, 0.026, 0.014] }, cendre: { skin: [0.06, 0.068, 0.055], skin_dark: [0.026, 0.03, 0.025] }, brune: { skin: [0.075, 0.062, 0.03], skin_dark: [0.034, 0.026, 0.014] }, noire: { skin: [0.028, 0.038, 0.026], skin_dark: [0.012, 0.016, 0.012] } };

// --- les modèles du pack ---
// source : qui donne le squelette, le corps et les animations de base ; modules : [source, nom] repris tels quels ;
// neuf : pièces nouvelles ; peau : teinte ; echelle : taille ; clips : animations ajoutées
const MODELES = {
  guerrier: { nom: 'Guerrier orque', source: 'guerrier', modules: [['guerrier', 'mod__armor__fer'], ['guerrier', 'mod__head__brut'], ['guerrier', 'mod__helmet__casque'], ['guerrier', 'mod__shield__rond'], ['guerrier', 'mod__weapon__hache']], neuf: [], peau: 'olive', echelle: 1, clips: ['roar', 'death'], role: 'mêlée, bouclier' },
  pillard: { nom: 'Pillard orque', source: 'pillard', modules: [['pillard', 'mod__armor__os'], ['pillard', 'mod__gear__trophees'], ['pillard', 'mod__head__crocs'], ['pillard', 'mod__shield__planche'], ['pillard', 'mod__weapon__massue']], neuf: [], peau: 'brune', echelle: 1, clips: ['roar', 'death'], role: 'mêlée, pavois' },
  eclaireur: { nom: 'Éclaireur orque', source: 'eclaireur', modules: [['eclaireur', 'mod__armor__cuir'], ['eclaireur', 'mod__gear__sac'], ['eclaireur', 'mod__head__cicatrice'], ['eclaireur', 'mod__helmet__capuche'], ['eclaireur', 'mod__weapon__lance']], neuf: [], peau: 'cendre', echelle: 0.96, clips: ['death'], role: 'lance, reconnaissance' },
  archer: { nom: 'Archer orque', source: 'eclaireur', modules: [['eclaireur', 'mod__armor__cuir'], ['eclaireur', 'mod__head__cicatrice'], ['eclaireur', 'mod__helmet__capuche']], neuf: ['arc', 'carquois'], peau: 'cendre', echelle: 0.97, clips: ['shoot', 'death'], role: 'tir' },
  brute: { nom: 'Brute orque', source: 'pillard', modules: [['pillard', 'mod__armor__os'], ['pillard', 'mod__head__crocs'], ['pillard', 'mod__weapon__massue'], ['guerrier', 'mod__helmet__casque']], neuf: ['pointes'], peau: 'noire', echelle: 1.08, clips: ['roar', 'death'], role: 'mêlée lourde, sans bouclier' },
  chaman: { nom: 'Chaman orque', source: 'pillard', modules: [['pillard', 'mod__gear__trophees'], ['eclaireur', 'mod__head__cicatrice']], neuf: ['baton', 'coiffe', 'collier'], peau: 'cendre', echelle: 0.98, clips: ['cast', 'roar', 'death'], role: 'sorts' },
  chef: { nom: 'Chef de guerre orque', source: 'guerrier', modules: [['guerrier', 'mod__armor__fer'], ['pillard', 'mod__head__crocs'], ['pillard', 'mod__gear__trophees']], neuf: ['couperet', 'cimier', 'cape', 'banniere'], peau: 'noire', echelle: 1.16, clips: ['roar', 'death'], role: 'meneur, arme à deux mains' },
};

const SOURCES = Object.fromEntries(['guerrier', 'pillard', 'eclaireur'].map((k) => [k, lire(root + 'assets/packs/orques-source/pv_orque_' + k + '.glb')]));
const X = { sources: SOURCES, peaux: PEAUX, prefixe: 'pv_orque_', rig: 'rig_orque', outil: 'tools/generer-orques.mjs' };
const fiche = Object.entries(MODELES).map(([k, D]) => composer(k, D, X));
mkdirSync(root + 'assets/packs/orques', { recursive: true });
writeFileSync(root + 'assets/packs/orques/pack.json', JSON.stringify({ nom: 'Pack orques', version: '1.0', lot: 'A07', licence: 'CC0 1.0', origine: 'Atelier modulaire des Peaux-Vertes v0.1 (CC0) pour le squelette, le corps et les modules repris ; pièces « mod__neuf__ », palettes et animations shoot, cast, roar, death : ce dépôt (CC0)', squelette: { os: 16, noms: SOURCES.guerrier.json.nodes.slice(0, 16).map((n) => n.name) }, emplacements: ['body', 'head', 'helmet', 'armor', 'shield', 'weapon', 'gear', 'neuf'], palettes: { base: BASE, peaux: PEAUX }, modeles: fiche }, null, 1) + '\n');
// Ce que le jeu doit savoir de chaque modèle (une seule source : data.js l'importe, rien n'y est recopié à la main)
writeFileSync(root + 'src/orques.js', `// Pack orques (A07) — écrit par tools/generer-orques.mjs : ne pas modifier à la main.
// taille : du sol au sommet du crâne ou du casque (le jeu met le corps à l'échelle d'après elle, pas d'après la lance ou l'étendard).
export const ORQUES = ${JSON.stringify(Object.fromEntries(fiche.map((f) => [f.id.replace('pv_orque_', ''), { modele: f.id, nom: f.nom, taille: f.taille, hauteur: f.hauteur, animations: f.animations }])), null, 1)};
// L'art d'un monstre orque : le modèle, sa taille de corps, et ses animations (attaque : tir pour l'archer, sort pour le chaman)
export const artOrque = (role) => { const o = ORQUES[role]; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: o.animations.includes('shoot') ? 'shoot' : o.animations.includes('cast') ? 'cast' : 'attack', hit: 'hit', death: 'death' } }; };
export const MODELES_ORQUES = ${JSON.stringify(fiche.map((f) => f.id))};
`);
for (const f of fiche) console.log(`${f.id} : ${f.triangles} triangles, ${Math.round(f.octets / 1024)} ko, ${f.animations.join('/')}`);

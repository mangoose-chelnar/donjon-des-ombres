// Pack morts-vivants (feuille de route A10), d'après le cahier des charges « Les morts-vivants de Sylvanie ».
// Aucun modèle n'est redessiné : zombies, garde des cryptes, spectre, nécromancien et vampire sont tirés des corps
// humains du pack Brigands (CC0), les goules de la goule du Bestiaire des Landres (CC0), avec les outils communs
// (pack-modulaire.mjs) : carnations de mort, pièces nouvelles (cape, bâton, cimier, épaulières, collier), animations de
// mort, de sort et de cri. Les squelettes sont des corps d'homme décharnés (morphologie), à la place des squelettes
// KayKit au style de figurine ; le loup funeste reprend le loup de la faune, sans fichier nouveau. Les sources (assets/packs/morts-vivants-source) ne sont jamais modifiées.
//   node tools/generer-morts-vivants.mjs   écrit assets/models/mv_<role>.glb, la fiche du pack et src/morts-vivants-modeles.js
import { writeFileSync, mkdirSync } from 'node:fs';
import { root, lire, composer, BASE } from './pack-modulaire.mjs';
// Matériaux d'origine → palette commune
const matiere = (n) => (/^peau/.test(n) ? 'skin' : /^ombre/.test(n) ? 'skin_dark' : /^étoffe/.test(n) ? 'cloth' : /^laine/.test(n) ? 'laine' : /^cuir/.test(n) ? 'leather' : /^bois/.test(n) ? 'wood' : /^fer/.test(n) ? 'iron' : /^(orbite|creux)/.test(n) ? 'mouth' : /^(sourd blanc|yeux)/.test(n) ? 'eye' : /^(iris|cheveux)/.test(n) ? 'hair' : /^(os|dent)/.test(n) ? 'bone' : /^cicatrice/.test(n) ? 'scar' : /^accent/.test(n) ? 'cloth' : /^corde/.test(n) ? 'corde' : n);
// Carnations et tenues. Quatre composantes : la dernière est l'opacité.
const T = { laine: [0.045, 0.04, 0.034], cloth: [0.05, 0.034, 0.028] };
const PEAUX = {
  livide: { ...T, skin: [0.13, 0.14, 0.12], skin_dark: [0.06, 0.065, 0.055], eye: [0.3, 0.3, 0.26], scar: [0.09, 0.02, 0.02] },
  verdatre: { ...T, skin: [0.09, 0.11, 0.07], skin_dark: [0.04, 0.05, 0.03], eye: [0.28, 0.29, 0.2], cloth: [0.04, 0.045, 0.03], scar: [0.1, 0.02, 0.02] },
  terreuse: { ...T, skin: [0.1, 0.085, 0.065], skin_dark: [0.045, 0.038, 0.03], eye: [0.26, 0.24, 0.2], laine: [0.06, 0.045, 0.03], scar: [0.09, 0.02, 0.02] },
  os: { ...T, skin: [0.34, 0.31, 0.23], skin_dark: [0.14, 0.12, 0.085], eye: [0.012, 0.012, 0.012], hair: [0.3, 0.27, 0.2], mouth: [0.01, 0.01, 0.01], cloth: [0.04, 0.03, 0.026], laine: [0.03, 0.027, 0.024], iron: [0.06, 0.05, 0.045], scar: [0.2, 0.18, 0.13] },
  os_vieux: { ...T, skin: [0.25, 0.22, 0.15], skin_dark: [0.1, 0.085, 0.055], eye: [0.012, 0.012, 0.012], hair: [0.22, 0.19, 0.13], mouth: [0.01, 0.01, 0.01], cloth: [0.03, 0.035, 0.03], laine: [0.025, 0.03, 0.028], iron: [0.07, 0.035, 0.02], scar: [0.15, 0.13, 0.09] },
  bleme: { skin: [0.15, 0.15, 0.13], skin_dark: [0.05, 0.055, 0.05], eye: [0.5, 0.42, 0.18], cloth: [0.06, 0.05, 0.04] },
  charogne: { skin: [0.085, 0.075, 0.06], skin_dark: [0.03, 0.028, 0.022], eye: [0.45, 0.16, 0.05], cloth: [0.05, 0.03, 0.025] },
  ossements: { skin: [0.3, 0.27, 0.2], skin_dark: [0.12, 0.1, 0.07], eye: [0.08, 0.3, 0.2], iron: [0.05, 0.055, 0.06], cloth: [0.03, 0.045, 0.04], laine: [0.025, 0.03, 0.03], hair: [0.02, 0.02, 0.02], leather: [0.03, 0.025, 0.02] },
  spectre: { skin: [0.2, 0.26, 0.28, 0.5], skin_dark: [0.1, 0.13, 0.15, 0.5], cloth: [0.08, 0.11, 0.13, 0.45], laine: [0.06, 0.085, 0.1, 0.45], leather: [0.05, 0.07, 0.08, 0.45], iron: [0.14, 0.18, 0.2, 0.55], wood: [0.08, 0.1, 0.11, 0.45], eye: [0.55, 0.75, 0.8, 0.9], hair: [0.1, 0.13, 0.15, 0.45], mouth: [0.02, 0.03, 0.04, 0.6], fourrure: [0.07, 0.1, 0.12, 0.4], corde: [0.1, 0.13, 0.14, 0.45], bone: [0.25, 0.3, 0.3, 0.5] },
  necromant: { skin: [0.2, 0.17, 0.14], skin_dark: [0.09, 0.075, 0.06], cloth: [0.022, 0.018, 0.026], laine: [0.035, 0.02, 0.04], leather: [0.02, 0.018, 0.018], eye: [0.3, 0.32, 0.12], hair: [0.1, 0.1, 0.1] },
  vampire: { skin: [0.3, 0.29, 0.27], skin_dark: [0.13, 0.12, 0.12], cloth: [0.11, 0.008, 0.012], laine: [0.014, 0.012, 0.014], leather: [0.012, 0.01, 0.01], iron: [0.035, 0.035, 0.04], eye: [0.5, 0.05, 0.03], hair: [0.01, 0.01, 0.012], fourrure: [0.016, 0.012, 0.014], scar: [0.14, 0.1, 0.1] },
};
// Le squelette : un corps d'homme décharné — membres et torse amincis par la morphologie, teint d'os, orbites noires
const DECHARNE = { spine: { s: [0.82, 1, 0.72] }, head: { s: [0.94, 0.98, 0.94] }, 'upper_arm.L': { s: [0.62, 1, 0.62] }, 'upper_arm.R': { s: [0.62, 1, 0.62] }, 'forearm.L': { s: [0.8, 1, 0.8] }, 'forearm.R': { s: [0.8, 1, 0.8] }, 'thigh.L': { s: [0.66, 1, 0.66] }, 'thigh.R': { s: [0.66, 1, 0.66] }, 'shin.L': { s: [0.85, 1, 0.85] }, 'shin.R': { s: [0.85, 1, 0.85] } };
const PACK = [
  { cle: 'squelette_guerrier', nom: 'Guerrier squelette', archetype: 'squelette', source: 'brigand_pillard', corps: 'brigand_pillard', peau: 'os', echelle: 0.98, morpho: DECHARNE, clips: ['death'] },
  { cle: 'squelette_garde', nom: 'Garde des tertres', archetype: 'squelette', source: 'brigand_routier', corps: 'brigand_routier', peau: 'os_vieux', echelle: 1.03, morpho: DECHARNE, clips: ['death'] },
  { cle: 'squelette_arbaletrier', nom: 'Arbalétrier squelette', archetype: 'squelette', source: 'brigand_arbaletrier', corps: 'brigand_arbaletrier', peau: 'os', echelle: 1, morpho: DECHARNE, clips: ['death'] },
  { cle: 'squelette_acolyte', nom: 'Acolyte décharné', archetype: 'squelette', source: 'brigand_arbaletrier', corps: 'brigand_arbaletrier', peau: 'os_vieux', echelle: 1.02, morpho: DECHARNE, neuf: ['baton'], clips: ['cast', 'death'] },
  { cle: 'zombie_pillard', nom: 'Zombie', archetype: 'zombie', source: 'brigand_pillard', corps: 'brigand_pillard', peau: 'livide', echelle: 1, clips: ['death'] },
  { cle: 'zombie_eclaireuse', nom: 'Zombie', archetype: 'zombie', source: 'brigand_eclaireuse', corps: 'brigand_eclaireuse', peau: 'verdatre', echelle: 0.97, clips: ['death'] },
  { cle: 'zombie_routier', nom: 'Zombie', archetype: 'zombie', source: 'brigand_routier', corps: 'brigand_routier', peau: 'terreuse', echelle: 1.03, clips: ['death'] },
  { cle: 'goule_cryptes', nom: 'Goule des cryptes', archetype: 'goule', source: 'goule_du_bourbier', corps: 'goule_du_bourbier_mesh', peau: 'bleme', echelle: 0.92, clips: ['roar', 'death'] },
  { cle: 'goule_charnier', nom: 'Goule des charniers', archetype: 'goule', source: 'goule_du_bourbier', corps: 'goule_du_bourbier_mesh', peau: 'charogne', echelle: 1, clips: ['roar', 'death'] },
  { cle: 'garde_cryptes', nom: 'Garde des cryptes', archetype: 'garde', source: 'brigand_routier', corps: 'brigand_routier', peau: 'ossements', echelle: 1.08, clips: ['roar', 'death'] },
  { cle: 'spectre_cairns', nom: 'Spectre des cairns', archetype: 'spectre', source: 'brigand_eclaireuse', corps: 'brigand_eclaireuse', peau: 'spectre', echelle: 1.04, neuf: ['cape'], clips: ['roar', 'death'] },
  { cle: 'necromancien', nom: 'Nécromancien', archetype: 'necromancien', source: 'brigand_arbaletrier', corps: 'brigand_arbaletrier', peau: 'necromant', echelle: 0.98, neuf: ['baton', 'collier'], clips: ['cast', 'death'] },
  { cle: 'vampire', nom: 'Seigneur vampire', archetype: 'vampire', source: 'brigand_chef', corps: 'brigand_chef', peau: 'vampire', echelle: 1.08, neuf: ['cape'], clips: ['roar', 'death'] },
];
const NOMS = ['brigand_pillard', 'brigand_arbaletrier', 'brigand_routier', 'brigand_chef', 'brigand_eclaireuse', 'goule_du_bourbier'], SOURCES = Object.fromEntries(NOMS.map((k) => [k, lire(root + 'assets/packs/morts-vivants-source/' + k + '.glb')]));
const fiche = PACK.map((D) => ({ ...composer(D.cle, { modules: [], neuf: [], role: D.archetype, ...D }, { sources: SOURCES, peaux: PEAUX, prefixe: 'mv_', rig: D.archetype === 'goule' ? 'rig_goule' : 'rig_humain', outil: 'tools/generer-morts-vivants.mjs', matiere, echelleNeuf: () => (D.archetype === 'goule' ? 0.98 : 0.74) /* pièces dessinées pour un orque : réduites pour un corps d'homme */ }), cle: D.cle, archetype: D.archetype, source: D.source }));
mkdirSync(root + 'assets/packs/morts-vivants', { recursive: true });
writeFileSync(root + 'assets/packs/morts-vivants/pack.json', JSON.stringify({ nom: 'Pack morts-vivants', version: '1.0', lot: 'A10', licence: 'CC0 1.0', origine: 'Corps humains : Pack Brigands 3D Camp V1 (CC0) ; goule : Bestiaire des Landres v0.1 (CC0) ; carnations, pièces « mod__neuf__ » et animations cast, roar, death : ce dépôt (CC0). Les squelettes KayKit (CC0), au style de figurine, ne sont plus employés par le bestiaire : ils sont remplacés par des corps décharnés. Loup funeste : loup de la Faune sauvage v0.1 (CC0), teinté en jeu.', palettes: { base: BASE, peaux: PEAUX }, modeles: fiche, repris: { loup_funeste: 'an_loup' }, remplace: { squelettes_kaykit: ['skeleton_minion', 'skeleton_warrior', 'skeleton_rogue', 'skeleton_mage'] } }, null, 1) + '\n');
writeFileSync(root + 'src/morts-vivants-modeles.js', `// Pack morts-vivants (A10) — écrit par tools/generer-morts-vivants.mjs : ne pas modifier à la main.
export const MODELES_MV = ${JSON.stringify(Object.fromEntries(fiche.map((f) => [f.cle, { modele: f.id, nom: f.nom, archetype: f.archetype, taille: f.taille, hauteur: f.hauteur, animations: f.animations }])), null, 1)};
export const artMortVivant = (cle) => { const o = MODELES_MV[cle], a = o.animations; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: a.includes('run') ? 'run' : 'walk', attack: a.includes('cast') ? 'cast' : 'attack', hit: 'hit', death: 'death' } }; };
`);
for (const f of fiche) console.log(`${f.id} : ${f.triangles} triangles, ${Math.round(f.octets / 1024)} ko, corps ${f.taille} m, ${f.animations.join('/')}`);

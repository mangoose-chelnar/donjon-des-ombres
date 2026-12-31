// Une maison du moteur commun (buildings.js), rendue en quelques lots fusionnés par matériau : pour tout ce qui se
// construit hors d'une localité — sites ruraux, granges des champs.
import * as THREE from '../vendor/three.module.min.js';
import { buildBuilding } from './buildings.js';
import { fusionnerMaillages } from './construction.js';
const maillage = ({ geometrie, materiau, detail }) => { const m = new THREE.Mesh(geometrie, materiau); m.castShadow = true; m.receiveShadow = true; m.userData.archDetail = detail; m.userData.base = materiau; m.userData.toit = !!materiau.name?.startsWith('r:'); return m; };
// Réunit les lots de plusieurs maisons d'un même lieu : un lot par matériau pour tout le lieu
export const regrouperMaisons = (objets) => fusionnerMaillages(objets).map(maillage);
// sol(x, z) : la hauteur du terrain. La maison est posée au plus haut de son emprise ; un soubassement de pierre (rendu à
// part, pour le lot de pierre de l'appelant) rattrape la pente en dessous.
export function maisonFusionnee(b, { tex = () => null, arch = 'centre', y = 0, sol = null } = {}) {
  let soubassement = null;
  if (sol) { const c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0), coins = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => sol(b.x + c * u * b.w / 2 + s * v * b.d / 2, b.z - s * u * b.w / 2 + c * v * b.d / 2)), haut = Math.max(...coins), bas = Math.min(...coins); y = haut;
    if (haut - bas > 0.05) { soubassement = new THREE.BoxGeometry(b.w + 0.3, haut - bas + 0.5, b.d + 0.3); soubassement.rotateY(b.rot || 0); /* une boîte ordinaire (indexée), pour se joindre aux murets du terrain */ soubassement.translate(b.x, (haut + bas - 0.5) / 2 - 0.02, b.z); } }
  const tmp = new THREE.Group(), built = buildBuilding({ group: tmp, tex, y, arch }, b), objets = [];
  objets.push(...fusionnerMaillages([...tmp.children]).map(maillage));
  return { objets, built, y, soubassement };
}

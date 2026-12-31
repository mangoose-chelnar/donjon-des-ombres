// Construction : la base commune à tout ce qui est bâti — une palette, une fabrique de pièces, un assemblage par
// matériau, un vocabulaire d'états. Les ateliers, les souterrains, les ouvrages nains et les sites ruraux s'en servent ;
// les maisons elles-mêmes (villes, villages, fermes isolées) sont construites par buildings.js.
import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export { MATERIAUX, palette, ETATS_BATI, REGLES_ETAT, etatBati, aspectEtat } from './construction-regles.js';

// La géométrie d'une pièce, centrée sur son volume et tournée de son angle. Formes : box, cyl, cone, sphere, roof (toit à
// deux pans), wheel (roue de moulin), batiment (gabarit : murs et toit, pour l'export et les contrôles hors du jeu).
export function geometriePiece(p) {
  let g;
  if (p.shape === 'roof') { const sh = new THREE.Shape(); sh.moveTo(-p.w / 2, 0); sh.lineTo(p.w / 2, 0); sh.lineTo(0, p.h); sh.closePath(); g = new THREE.ExtrudeGeometry(sh, { depth: p.d, bevelEnabled: false }); g.translate(0, -p.h / 2, -p.d / 2); }
  else if (p.shape === 'wheel') { const parts = [new THREE.TorusGeometry(p.w / 2 - 0.23, 0.22, 6, 12)]; for (let i = 0; i < 6; i++) { const r = new THREE.BoxGeometry(p.w - 0.6, 0.18, 0.25); r.rotateZ(i * Math.PI / 6); parts.push(r); } g = unir(parts); }
  else if (p.shape === 'batiment') { const mur = new THREE.BoxGeometry(p.w, p.h, p.d), toit = geometriePiece({ shape: 'roof', w: p.w + 0.6, h: 2, d: p.d + 0.6 }); toit.translate(0, p.h / 2 + 1, 0); g = unir([mur, toit]); }
  else { g = p.shape === 'cyl' || p.shape === 'cone' ? new THREE.CylinderGeometry(p.shape === 'cone' ? 0 : 0.5, 0.5, 1, 8) : p.shape === 'sphere' ? new THREE.SphereGeometry(0.5, 8, 5) : new THREE.BoxGeometry(1, 1, 1); g.scale(p.w, p.h, p.shape === 'box' || !p.shape ? p.d : (p.d ?? p.w)); }
  if (g.index) { const a = g.toNonIndexed(); g.dispose(); g = a; }
  if (p.couche) { g.rotateX(Math.PI / 2); g.translate(0, -p.h / 2 + p.w / 2, 0); } /* un fût couché : une bille de bois */
  if (p.angle) g.rotateY(p.angle);
  return g;
}
// La même pièce posée à sa place : son pied à la hauteur y
export function poserPiece(p) { const g = geometriePiece(p); g.translate(p.x || 0, (p.y || 0) + p.h / 2, p.z || 0); return g; }
// Réunit des géométries en une seule (elles sont libérées)
export function unir(geos) { const plates = geos.map((g) => (g.index ? g.toNonIndexed() : g)); const noms = Object.keys(plates[0].attributes).filter((k) => plates.every((g) => g.attributes[k])); for (const g of plates) for (const k of Object.keys(g.attributes)) if (!noms.includes(k)) g.deleteAttribute(k); const g = mergeGeometries(plates); for (const q of new Set([...geos, ...plates])) q.dispose(); return g; }

// Fusionne les maillages d'un groupe par matériau (et à part ceux marqués « détail », que le rendu cache au loin).
// Rend [{ geometrie, materiau, detail }] ; les maillages d'origine sont libérés.
export function fusionnerMaillages(maillages) {
  const lots = new Map();
  for (const o of maillages) { if (!o.isMesh) continue; o.updateMatrix(); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const cle = o.userData.archDetail ? 'd' : 'c'; if (!lots.has(o.material)) lots.set(o.material, { c: [], d: [] }); lots.get(o.material)[cle].push(g); o.geometry.dispose(); }
  const out = []; for (const [materiau, l] of lots) for (const cle of ['c', 'd']) if (l[cle].length) { const geometrie = mergeGeometries(l[cle]); for (const q of l[cle]) q.dispose(); if (geometrie) out.push({ geometrie, materiau, detail: cle === 'd' }); }
  return out;
}

let calcine = null; export const materiauCalcine = () => (calcine ??= new THREE.MeshLambertMaterial({ color: 0x2a2622 }));

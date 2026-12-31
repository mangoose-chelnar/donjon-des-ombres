import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { PALETTE,recetteAtelier } from './atelier-metiers-recettes.js';
import { poserPiece } from './construction.js';
const mats={},cache=new Map();
export const geometrieAtelier=poserPiece; /* la fabrique commune (construction.js) */
export function modeleAtelier(id,etat='ordinaire'){
 const key=id+':'+etat;let data=cache.get(key);if(!data){const ps=recetteAtelier(id,etat);if(!ps)return null;const batches=new Map();for(const p of ps){if(!batches.has(p.mat))batches.set(p.mat,[]);batches.get(p.mat).push(geometrieAtelier(p));}data=[...batches].map(([m,gs])=>{const g=mergeGeometries(gs);gs.forEach(g=>g.dispose());return [g,m];});cache.set(key,data);}
 const group=new THREE.Group();group.name='atelier:'+id;for(const [g,m] of data){mats[m]??=new THREE.MeshLambertMaterial({color:PALETTE[m]});group.add(new THREE.Mesh(g.clone(),mats[m].clone()));}return group;
}

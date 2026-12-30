import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { PALETTE,recetteAtelier } from './atelier-metiers-recettes.js';
const mats={},cache=new Map();
export function geometrieAtelier(p){
 let g=p.shape==='cyl'||p.shape==='cone'?new THREE.CylinderGeometry(p.shape==='cone'?0:0.5,.5,1,8):p.shape==='sphere'?new THREE.SphereGeometry(.5,8,5):new THREE.BoxGeometry(1,1,1);
 if(g.index){const a=g.toNonIndexed();g.dispose();g=a;}g.scale(p.w,p.h,p.d);g.rotateY(p.angle);g.translate(p.x,p.y+p.h/2,p.z);return g;
}
export function modeleAtelier(id,etat='ordinaire'){
 const key=id+':'+etat;let data=cache.get(key);if(!data){const ps=recetteAtelier(id,etat);if(!ps)return null;const batches=new Map();for(const p of ps){if(!batches.has(p.mat))batches.set(p.mat,[]);batches.get(p.mat).push(geometrieAtelier(p));}data=[...batches].map(([m,gs])=>{const g=mergeGeometries(gs);gs.forEach(g=>g.dispose());return [g,m];});cache.set(key,data);}
 const group=new THREE.Group();group.name='atelier:'+id;for(const [g,m] of data){mats[m]??=new THREE.MeshLambertMaterial({color:PALETTE[m]});group.add(new THREE.Mesh(g.clone(),mats[m].clone()));}return group;
}

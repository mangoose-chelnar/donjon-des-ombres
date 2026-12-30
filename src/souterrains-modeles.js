import {recetteNaine} from './architecture-naine-recettes.js';
import * as THREE from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {PALETTE} from './atelier-metiers-recettes.js';
import {geometrieAtelier} from './atelier-metiers-modeles.js';
import {recetteSouterrain} from './souterrains-recettes.js';
const cache=new Map();
export function modeleSouterrain(id){
 if(!cache.has(id)){const ps=recetteSouterrain(id)||recetteNaine(id);if(!ps)return null;const batches=new Map();for(const p of ps){if(!batches.has(p.mat))batches.set(p.mat,[]);batches.get(p.mat).push(geometrieAtelier(p));}cache.set(id,[...batches].map(([m,gs])=>{const g=mergeGeometries(gs);gs.forEach(x=>x.dispose());return [g,new THREE.MeshLambertMaterial({color:PALETTE[m]})];}));}
 const obj=new THREE.Group();obj.name='souterrain:'+id;for(const [g,m] of cache.get(id))obj.add(new THREE.Mesh(g.clone(),m.clone()));return obj;
}

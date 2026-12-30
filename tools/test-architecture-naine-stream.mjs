import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {LIEUX} from '../src/lieux-remarquables.js';
import {architectureNaine} from '../src/architecture-naine-recettes.js';
import {createStreamer,planArchitectureNaine} from '../src/terrain.js';
import {initRivers} from '../src/rivers.js';
import rivers from '../content/stirland-rivieres.js';
initRivers(rivers);
const s=LIEUX.find(s=>architectureNaine(s)?.type==='forteresse'&&s.gx>360000&&s.gx<380000),p=planArchitectureNaine(s);
const mat=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true});
const mats=new Proxy({},{get:()=>mat}),group=new THREE.Group(),stream=createStreamer({gx:s.gx,gz:s.gz},group,mats,[]);
stream.update(0,0,false); // centre et premières parcelles adjacentes
for(let i=0;i<5;i++)stream.update(0,0,false);
const site=stream.remarquablesActifs().find(a=>a.id===s.id);assert.ok(site?.entree);
assert.ok(!stream.solidAt(site.entree.x,site.entree.z), 'portal blocked');
assert.ok(stream.solidAt(...p.world(p.largeur-3,5).map((v,i)=>v-(i?s.gz:s.gx))), 'tower collision missing');
for(let v=p.approche;v<2.6;v+=1){const [x,z]=p.world(0,v),lx=x-s.gx,lz=z-s.gz;assert.ok(!stream.solidAt(lx,lz), 'blocked '+v);if(v>p.approche){const prev=p.world(0,v-1);assert.ok(Math.abs(stream.heightAt(lx,lz)-stream.heightAt(prev[0]-s.gx,prev[1]-s.gz))<=.35,'slope '+v);}}
console.log({site:s.id,objects:group.children.length,portal:site.entree,alt:stream.heightAt(site.entree.x,site.entree.z)});

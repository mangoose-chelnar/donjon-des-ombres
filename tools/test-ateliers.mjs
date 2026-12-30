import assert from 'node:assert/strict';
import {MODULES,PALETTE,recetteAtelier,STATIONS} from '../src/atelier-metiers-recettes.js';
import {modeleAtelier} from '../src/atelier-metiers-modeles.js';
import {METIERS,activiteDePoste} from '../src/metiers.js';
import {stateOf,answer} from '../src/dialogues.js';
import * as THREE from '../vendor/three.module.min.js';
assert.equal(Object.keys(MODULES).length,36);
for(const id of Object.keys(MODULES))for(const etat of ['ordinaire','pauvre','aise','sinistre']){
 const p=recetteAtelier(id,etat);assert.deepEqual(p,recetteAtelier(id,etat));assert.ok(p.every(q=>q.mat in PALETTE&&[q.w,q.h,q.d].every(v=>v>0)));
 const g=modeleAtelier(id,etat);const b=new THREE.Box3().setFromObject(g);assert.ok(b.min.y>=-1e-6&&b.max.y>0&&b.max.y<=2.1);
 for(const m of g.children){assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));m.geometry.dispose();m.material.dispose();}
}
for(const f of Object.keys(STATIONS))assert.ok(METIERS[f]&&MODULES[STATIONS[f]]);
assert.equal(activiteDePoste('changeur','x',{heure:10}).at,'plaza');
assert.equal(activiteDePoste('changeur','x',{heure:22}).at,'home');
const npc={id:'x',name:'X',title:'Changeur',role:'merchant',atelierNom:'Balance de change'};
assert.match(answer(stateOf({}),npc,{day:1,place:'x',hour:10,facts:[]},'metier').text,/balance de change/);
console.log('144 combinaisons, horaires et dialogue métier OK');

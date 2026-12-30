import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {creerVegetation,creerReglageRendu,reglerRendu,observerRendu,niveauVegetation,seuilsVegetation} from '../src/rendu-vegetation.js';
const tests=[]; const test=(nom,fn)=>{fn();tests.push(nom);console.log('OK',nom);};
const s=seuilsVegetation(1);
test('hystérésis aux deux frontières, y compris au retour',()=>{
 assert.equal(niveauVegetation(23,null,s),0);
 for(let i=0;i<100;i++){assert.equal(niveauVegetation(25,0,s),0);assert.equal(niveauVegetation(23,1,s),1);assert.equal(niveauVegetation(110,1,s),1);assert.equal(niveauVegetation(100,2,s),2);}
 assert.equal(niveauVegetation(28,0,s),1);assert.equal(niveauVegetation(20,1,s),0);assert.equal(niveauVegetation(120,1,s),2);assert.equal(niveauVegetation(91,2,s),1);
});
test('qualité bornée, pas de distance détaillée de 216 m',()=>{assert.equal(seuilsVegetation(3).proche,48);assert.equal(seuilsVegetation(3).image,180);assert.equal(seuilsVegetation(NaN).proche,24)});
const advance=(r,fps,seconds)=>{for(let i=0;i<Math.round(fps*seconds);i++)observerRendu(r,1/fps);};
test('jeu fluide, pause, pic bref : aucune variation',()=>{const r=creerReglageRendu();advance(r,60,30);observerRendu(r,5);advance(r,20,2);advance(r,60,3);assert.equal(r.q,1)});
test('ralentissement soutenu : baisse, aucune remontée ni oscillation',()=>{const r=creerReglageRendu();advance(r,20,10);assert.equal(r.q,.75);advance(r,60,90);assert.equal(r.q,.75);advance(r,20,10);assert.equal(r.q,.5);advance(r,60,100);assert.equal(r.q,.5)});
test('qualité manuelle stable ; réarmement explicite',()=>{const r=creerReglageRendu();reglerRendu(r,2);advance(r,15,100);assert.equal(r.q,2);reglerRendu(r,'auto');assert.equal(r.auto,true);assert.equal(r.q,1)});
const geo=new THREE.BoxGeometry(), mat=new THREE.MeshLambertMaterial(), texture=new THREE.Texture(), group=new THREE.Group();
const mats={veg:mat,rockProp:mat,bark:mat,leaf:mat};
const missing=new Set(['absent','h_absent','chene:hi']);const bad=(sp,level)=>missing.has(sp)||missing.has(sp+':'+level);
const provider={geo:sp=>bad(sp,'mid')?null:geo,geoHi:sp=>bad(sp,'hi')?null:geo,rock:sp=>bad(sp,'rock')?null:geo,image:sp=>bad(sp,'far')?null:{tex:texture,w:1,h:1}};
const a=(x,sp='chene')=>({x,z:0,y:0,s:1,k:.4,sp});
const v=creerVegetation(group,mats,provider);
test('modèle manquant : exactement une représentation logique ; pas de NaN',()=>{
 const r=v.rebuild([a(10,'hetre'),a(150,'sapin'),a(45,'absent'),{x:50,z:0,y:0,sc:1,k:0,sp:'h_absent'}],0,0);
 assert.deepEqual([r.total,r.detaille,r.image,r.secours,r.instances,r.invalides],[4,1,1,2,5,0]);
 for(const m of group.children)assert.ok(m.instanceMatrix.array.slice(0,m.count*16).every(Number.isFinite));
});
test('LOD manquant : repli unique sur un niveau disponible',()=>{const r=v.rebuild([a(10)],0,0);assert.equal(r.simplifie,1);assert.equal(r.secours,0);assert.equal(r.instances,1)});
test('pas de perte au-delà des anciens plafonds (6501 arbres, 701 roches)',()=>{
 const items=[...Array.from({length:6501},(_,i)=>a(150+i*.001,'hetre')),...Array.from({length:701},(_,i)=>({x:40+i*.01,z:0,y:0,sc:1,k:0,sp:'r_bloc'}))];
 const r=v.rebuild(items,0,0);assert.equal(r.total,7202);assert.equal(r.image,6501);assert.equal(r.fixe,701);assert.equal(r.instances,7202);assert.ok(r.capacite>=r.instances);
 const im=group.children.find(m=>m.count===6501);assert.ok(im);assert.ok(im.instanceMatrix.array.slice(0,6501*16).every(Number.isFinite));
});
test('saison : lots recréés sans éliminer les objets ; géométrie empruntée conservée',()=>{
 let count=0;geo.addEventListener('dispose',()=>count++);
 const items=[a(120,'hetre'),a(10,'sapin'),{x:40,z:0,y:0,sc:1,k:0,sp:'r_bloc'}];v.rebuild(items,0,0);v.setSeason('hiver');const r=v.rebuild(items,0,0);assert.equal(r.instances,3);assert.equal(count,0);
});
test('libération : plus aucun lot, géométrie et matériau du cache non détruits',()=>{
 let count=0;geo.addEventListener('dispose',()=>count++);mat.addEventListener('dispose',()=>count++);v.dispose();v.dispose();assert.equal(group.children.length,0);assert.equal(count,0);
});
test('sans assets : 5501 objets de secours, même au-delà de 5000',()=>{
 const a=creerVegetation(group,mats);const r=a.rebuild(Array.from({length:5501},(_,i)=>({x:i,z:0,y:0,k:0,s:1,sp:'chene'})),0,0);assert.equal(r.secours,5501);assert.equal(r.instances,11002);a.dispose();
});
console.log(tests.length,'tests réussis');

import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {creerVegetation,creerReglageRendu,reglerRendu,observerRendu,qualiteVegetation,celluleVegetation,dilaterImposteur} from '../src/rendu-vegetation.js';
const tests=[];const test=(nom,fn)=>{fn();tests.push(nom);console.log('OK',nom);};
const advance=(r,fps,seconds)=>{for(let i=0;i<Math.round(fps*seconds);i++)observerRendu(r,1/fps);};
test('qualité bornée',()=>{assert.equal(qualiteVegetation(3),3);assert.equal(qualiteVegetation(NaN),1);assert.equal(qualiteVegetation(.1),.5);});
test('jeu fluide, pause, pic bref : aucune variation',()=>{const r=creerReglageRendu();advance(r,60,30);observerRendu(r,5);advance(r,20,2);advance(r,60,3);assert.equal(r.q,1);});
test('ralentissement soutenu : baisse sans oscillation',()=>{const r=creerReglageRendu();advance(r,20,10);assert.equal(r.q,.75);advance(r,60,90);assert.equal(r.q,.75);advance(r,20,10);assert.equal(r.q,.5);});
test('qualité manuelle stable ; réarmement explicite',()=>{const r=creerReglageRendu();reglerRendu(r,2);advance(r,15,100);assert.equal(r.q,2);reglerRendu(r,'auto');assert.equal(r.auto,true);});
const geo=new THREE.BoxGeometry(),hi=new THREE.ConeGeometry(),mat=new THREE.MeshLambertMaterial(),mats={veg:mat,rockProp:mat,bark:mat,leaf:mat};
const provider={geo:sp=>['absent','hi-only','h_absent'].includes(sp)?null:geo,geoHi:sp=>['absent','h_absent'].includes(sp)?null:hi,rock:sp=>sp==='h_absent'?null:geo,image:()=>{throw Error('une image ne doit jamais être demandée');}};
const a=(x,sp='chene',z=0)=>({x,z,y:0,s:1,k:.4,sp});
const group=new THREE.Group(),v=creerVegetation(group,mats,provider);
test('manque de modèle : repli unique 3D ou secours, indépendamment de la distance',()=>{
 const r=v.rebuild([a(10,'hetre'),a(150,'hi-only'),a(45,'absent'),a(50,'h_absent')],0,0);
 assert.deepEqual([r.total,r.simplifie,r.detaille,r.image,r.secours,r.instances,r.invalides],[4,1,1,0,2,5,0]);
 for(const m of group.children)assert.ok(m.instanceMatrix.array.slice(0,m.count*16).every(Number.isFinite));
});
test('le même sapin conserve son maillage et sa matrice de 300 m à 0 m puis au retour',()=>{
 const t=a(0,'sapin'),r=v.rebuild([t],300,0);assert.equal(r.simplifie,1);
 const mesh=group.children[0],M=Array.from(mesh.instanceMatrix.array.slice(0,16));
 assert.equal(mesh.geometry,geo);assert.ok(mesh.frustumCulled);
 for(const q of [.5,1,3]){v.setDetail(q);for(let d=300;d>=-300;d-=3){v.position(d,0);const s=v.rebuild([t],d,0);assert.equal(s.changements,0);assert.equal(s.instances,1);assert.equal(s.fondu,0);assert.equal(s.image,0);assert.equal(group.children[0],mesh);assert.equal(mesh.geometry,geo);assert.deepEqual(Array.from(mesh.instanceMatrix.array.slice(0,16)),M);}}
});
test('pas de perte au-delà des plafonds historiques (6501 arbres, 701 roches)',()=>{
 const items=[...Array.from({length:6501},(_,i)=>a(150+i*.001,'hetre')),...Array.from({length:701},(_,i)=>a(40+i*.01,'r_bloc'))];
 const r=v.rebuild(items,0,0);assert.equal(r.total,7202);assert.equal(r.simplifie,6501);assert.equal(r.fixe,701);assert.equal(r.instances,7202);
 assert.ok(r.capacite>=r.instances);assert.equal(r.triangles,7202*12);
 const im=group.children.find(m=>m.count===6501);assert.ok(im);assert.ok(im.instanceMatrix.array.slice(0,6501*16).every(Number.isFinite));
});
test('cellules absolues locales négatives, lots spatiaux avec sphères correctes et élimination au départ',()=>{
 assert.equal(celluleVegetation(-1,-1),'-1,-1');
 const t=[a(-201,'hetre'),a(0,'hetre'),a(201,'hetre')];let r=v.rebuild(t,0,0);assert.equal(r.lots,3);
 for(const m of group.children){assert.ok(m.frustumCulled&&m.boundingSphere.radius>0);}
 const avant=group.children.slice();r=v.rebuild([t[1]],0,0);assert.equal(r.lots,1);assert.ok(avant.includes(group.children[0]));
 for(let i=1;i<=100;i++){r=v.rebuild([a(i*200,'hetre')],i*200,0);assert.equal(r.lots,1);}
});
test('retrait uniquement des lots entièrement derrière la brume, tactique restaurée',()=>{
 const t=[a(0,'hetre',-40),a(0,'hetre',-400),a(0,'hetre',400)];
 v.rebuild(t,0,0);const cam=new THREE.PerspectiveCamera(60,1,.1,112000);
 v.visibilite(cam,100);assert.equal(v.stats().lotsMasques,1);assert.equal(v.stats().instancesMasquees,1);
 cam.rotation.y=Math.PI;v.visibilite(cam,100);assert.equal(v.stats().lotsMasques,1);
 v.visibilite(cam,Infinity);assert.equal(v.stats().lotsMasques,0);assert.ok(group.children.every(m=>m.visible));
});
test('saison : lots recréés sans éliminer les objets ; géométrie empruntée conservée',()=>{
 let count=0;geo.addEventListener('dispose',()=>count++);
 const items=[a(120,'hetre'),a(10,'sapin'),a(40,'r_bloc')];v.rebuild(items,0,0);v.setSeason('hiver');const r=v.rebuild(items,0,0);assert.equal(r.instances,3);assert.equal(count,0);
});
test('libération : plus aucun lot, géométrie et matériau du cache non détruits',()=>{
 let count=0;geo.addEventListener('dispose',()=>count++);mat.addEventListener('dispose',()=>count++);v.dispose();v.dispose();assert.equal(group.children.length,0);assert.equal(count,0);
});
test('sans assets : 5501 objets de secours, même au-delà de 5000',()=>{
 const a=creerVegetation(group,mats);const r=a.rebuild(Array.from({length:5501},(_,i)=>({x:i,z:0,y:0,k:0,s:1,sp:'chene'})),0,0);assert.equal(r.secours,5501);assert.equal(r.instances,11002);a.dispose();
});
test('dilatation des couleurs du générateur d’imposteurs hors jeu, sans modifier l’alpha',()=>{
 const pixels=new Uint8Array(8*2*4);pixels.set([180,80,40,255],4);pixels.set([10,130,200,192],6*4);
 const out=dilaterImposteur(pixels,8,2);for(let i=0;i<16;i++){assert.deepEqual([...out.slice(i*4,i*4+3)],i%8<4?[180,80,40]:[10,130,200]);assert.equal(out[i*4+3],pixels[i*4+3]);}
});
console.log(tests.length+' tests réussis');

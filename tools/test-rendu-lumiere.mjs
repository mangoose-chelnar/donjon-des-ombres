import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {cycleSoleil,profilLumiere,sourcesProches,hauteurTriangleSol,creerOmbres} from '../src/rendu-lumiere.js';
const tests=[];const test=(n,f)=>{f();tests.push(n);console.log('OK',n);};
const clair=h=>profilLumiere(cycleSoleil(h),{light:.4},0,1);
test('soleil continu, est-ouest, minuit sans éclairage direct',()=>{
 assert.ok(cycleSoleil(6).direction[0]<0&&cycleSoleil(18).direction[0]>0);
 assert.equal(clair(0).soleil,0);assert.equal(clair(12).soleil,1.7);
 for(let h=0;h<24;h+=.01){const a=cycleSoleil(h),b=cycleSoleil(h+.01);assert.ok(Math.abs(Math.hypot(...a.direction)-1)<1e-10);assert.ok(Math.abs(a.jour-b.jour)<.01);}
 assert.deepEqual(cycleSoleil(0),cycleSoleil(24));
});
test('nuages, phases lunaires et lisibilité sans soleil nocturne',()=>{
 assert.ok(profilLumiere(cycleSoleil(12),{light:0},.8,.7).soleil<clair(12).soleil);
 assert.ok(clair(0).diffuse>profilLumiere(cycleSoleil(0),{light:0},0,1).diffuse);
 assert.ok(profilLumiere(cycleSoleil(0),{light:0},0,1).diffuse>=.16);
 assert.equal(clair(0).feuillage,.35);
});
test('interpolation réelle des deux triangles, y compris terrain non plan',()=>{
 const a=[0,0,0, 1,2,0, 0,4,1, 1,10,1];
 assert.equal(hauteurTriangleSol(a,2,.25,.25),1.5);
 assert.equal(hauteurTriangleSol(a,2,.75,.75),6.5);
});
test('priorité des ombres, fondu et plafond',()=>{
 const src=Array.from({length:500},(_,i)=>({x:i/10,z:0,r:1}));
 const t=sourcesProches(src,0,0,52,160);assert.equal(t.length,160);assert.equal(t[0].fondu,1);assert.ok(t.at(-1).fondu<.01);
 assert.deepEqual(sourcesProches(src,0,0,52,160),t);
});
const group=new THREE.Group(), arbres=Array.from({length:250},(_,i)=>({x:(i%20)-10,z:Math.floor(i/20)-6,y:0,r:1}));
const acteurs=Array.from({length:70},(_,i)=>({x:(i%10)-5,z:Math.floor(i/10)-3,y:0,r:.6}));
let queries=0,rev=0;
const o=creerOmbres(group,{hauteur:()=>0,arbres:()=>{queries++;return arbres;},revision:()=>rev});
test('deux lots, plafonds, buffers alpha valides et stables sans déplacement',()=>{
 o.update(0,0,acteurs,clair(12),1,0);assert.deepEqual(o.stats(),{arbres:160,acteurs:48,lots:2});assert.equal(group.children.length,2);
 const mesh=group.children[0],arr=mesh.geometry.attributes.position.array.slice();
 assert.equal(mesh.geometry.attributes.color.itemSize,4);assert.equal(mesh.geometry.drawRange.count,160*108);
 assert.ok(mesh.geometry.attributes.color.array.every(Number.isFinite));
 o.update(1,0,acteurs,clair(8),1,40);assert.equal(queries,1);assert.deepEqual(mesh.geometry.attributes.position.array,arr);
 assert.ok(mesh.material.opacity<clair(12).ombreArbre+1e-6);
 rev++;o.update(1,0,acteurs,clair(12),1,80);assert.equal(queries,2);
});
test('qualité faible, disparition et libération des ressources',()=>{
 o.update(0,0,acteurs,clair(12),.5,120);assert.ok(o.stats().arbres<=60&&o.stats().acteurs<=24);
 o.visible(false);assert.ok(group.children.every(m=>!m.visible));
 o.visible(true);assert.ok(group.children.some(m=>m.visible));
 let n=0;for(const m of group.children){m.geometry.addEventListener('dispose',()=>n++);m.material.addEventListener('dispose',()=>n++);}
 o.dispose();assert.equal(n,4);assert.equal(group.children.length,0);
});
test('eau, pente raide et personnage en hauteur : pas de décalcomanie flottante',()=>{
 const g=new THREE.Group(),z=creerOmbres(g,{hauteur:(x,z)=>x<0?NaN:0,arbres:()=>[],revision:()=>0});
 z.update(0,0,[{x:-3,z:0,y:0,r:.5},{x:2,z:0,y:5,r:.5},{x:2,z:3,y:0,r:.5}],clair(12),1,0);
 assert.equal(z.stats().acteurs,1);z.dispose();
});
console.log(tests.length,'tests réussis');

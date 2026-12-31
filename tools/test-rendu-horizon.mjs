import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {planHorizon,sommetHorizon,surfaceHorizon,creerHorizon,HORIZON_FAR,BUDGET_HORIZON} from '../src/rendu-horizon.js';
const eq=(a,b)=>Math.abs(a-b)<1e-8;
const h=(x,z)=>Math.sin(x/110)*45+Math.cos(z/340)*50;
const sample=(x,z)=>[h(x,z),.4,.5,.3];
for(const [x,z] of [[0,0],[-512,-8300],[200123,-3323456],[127,65]]){
 const plan=planHorizon(x,z);
 for(let i=0;i<plan.length-1;i++){
   const a=plan[i],b=plan[i+1];
   assert.ok(a.x0>b.x0&&a.z0>b.z0&&a.x1<b.x1&&a.z1<b.z1);
   for(const xx of [a.x0,a.x1])for(let zz=a.z0;zz<=a.z1;zz+=a.pas){
     const f=sommetHorizon(a,xx,zz,sample)[0];
     if(zz%b.pas===0)assert.ok(eq(f,sample(xx,zz)[0]));
     else assert.ok(eq(f,(sample(xx,zz-a.pas)[0]+sample(xx,zz+a.pas)[0])/2));
   }
   for(const zz of [a.z0,a.z1])for(let xx=a.x0;xx<=a.x1;xx+=a.pas){
     const f=sommetHorizon(a,xx,zz,sample)[0];
     if(xx%b.pas===0)assert.ok(eq(f,sample(xx,zz)[0]));
     else assert.ok(eq(f,(sample(xx-a.pas,zz)[0]+sample(xx+a.pas,zz)[0])/2));
   }
 }
}
console.log('OK grilles emboîtées, coutures interpolées aux coordonnées absolues, y compris négatives');
const b=planHorizon(0,0)[0],hauteurs=[];
for(let j=0;j<=16;j++)for(let i=0;i<=16;i++)hauteurs.push((b.x0+i*b.pas)*2-(b.z0+j*b.pas)*.4);
for(const [x,z] of [[0,0],[44,23],[-99,456],[-512,-512],[512,512]])assert.ok(eq(surfaceHorizon([{b,hauteurs}],x,z),2*x-.4*z));
assert.equal(surfaceHorizon([{b,hauteurs}],1000,1000),null);
console.log('OK interpolation exacte du triangle portant les silhouettes et routes');
const group=new THREE.Group(),anchor={id:'a',gx:200000,gz:-3300000},p={id:'b',gx:200900,gz:-3300150};
let calls=0,disposes=0;
const horizon=creerHorizon(group,anchor,{
 haut:(x,z)=>{calls++;return h(x,z);},biome:()=>({forest:.7,marsh:0,mount:0}),
 localites:()=>[p],batiments:()=>({built:80,buildings:[{kind:'house',x:0,z:0,w:8,d:6,floors:1},{kind:'temple',x:15,z:0,w:12,d:10,h:8}],ramparts:[{kind:'pierre',pts:[[-25,-25],[25,-25],[25,25],[-25,25]]}]}),
 nains:()=>[{pieces:[{solid:true,x:p.gx+150,z:p.gz,w:12,d:6,h:10,y:0,angle:0}]}],
 routes:[{ax:650,az:-50,bx:1000,bz:-50,w:5}],
 rivieres:()=>[{ax:p.gx-100,az:p.gz+200,bx:p.gx+100,bz:p.gz+200,w:8}]
});
const opt={ciel:new THREE.Color(0xa4bccc),brume:1,jour:1,dt:.1};
function settle(x,z){
 let n=0;
 do{const before=calls;horizon.actualiser(x,z,opt);assert.ok(calls-before<=2*BUDGET_HORIZON+4);assert.ok(++n<160);}while(horizon.stats().attente);
 return n;
}
let frames=settle(0,0),s=horizon.stats();assert.equal(s.grilles,8);assert.ok(s.maisons===2&&s.murs===4&&s.ouvrages===1&&s.foret>0&&s.chemins>0&&s.cours>0);assert.ok(s.triangles<18000);
const first=horizon.root.children.slice();
for(const m of first)m.geometry.addEventListener('dispose',()=>disposes++);
const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
first[0].material.onBeforeCompile(shader);assert.ok(shader.fragmentShader.includes('horizonCiel')&&shader.fragmentShader.includes('discard'));
const before=calls;for(let i=0;i<100;i++)horizon.actualiser(1,1,opt);assert.equal(calls,before);assert.equal(horizon.stats().renouvellements,1);
horizon.actualiser(1,1,{...opt,brume:.3});assert.equal(horizon.root.visible,false);
horizon.actualiser(1,1,{...opt,tactique:true});assert.equal(horizon.root.visible,false);
horizon.actualiser(1,1,opt);assert.equal(horizon.root.visible,true);
settle(150,0);assert.ok(first.some(m=>horizon.root.children.includes(m)));assert.ok(disposes>0);
for(let i=1;i<=16;i++){settle(i*850,-i*620);assert.ok(horizon.stats().cache<=12000);assert.equal(horizon.root.children.length,9);assert.ok(horizon.stats().triangles<18000);}
const total=horizon.stats();horizon.actualiser(1e6,1e6,opt);horizon.dispose();assert.equal(group.children.length,0);assert.equal(horizon.stats().cache,0);assert.equal(horizon.stats().grilles,0);horizon.dispose();
assert.ok(HORIZON_FAR>Math.sqrt(2)*65536);
console.log({framesInitiales:frames,initial:s,apres16Deplacements:total,geometriesInitialesLiberees:disposes});
console.log('OK budgets, stabilité immobile, changement de quadrant, brouillard, tactique, disposition et annulation');

const {poidsPanorama,PROFIL_PANORAMA}=await import('../src/rendu-horizon.js');
for(const d of [200,400,679,740,1000,2200,8000,16000,60000]){
  assert.equal(poidsPanorama(d,0),0,'une plaine ne doit pas revenir verte derrière la brume');
  assert.equal(poidsPanorama(d,-100),0);
}
assert.equal(poidsPanorama(679,500),0,'aucun panorama dans les parcelles proches');
assert.ok(poidsPanorama(1500,200)>0,'silhouette de montagne visible');
assert.ok(poidsPanorama(1500,200,.5)<poidsPanorama(1500,200,1));
assert.ok(poidsPanorama(30000,2000)<poidsPanorama(1500,200));
assert.ok(PROFIL_PANORAMA.debut>Math.hypot(480,480));
console.log('OK fond de vallée invisible après la brume, relief élevé seulement, aucun retour de bande verte');

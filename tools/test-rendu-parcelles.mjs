import assert from 'node:assert/strict';
import {planParcelles,empreinteVue,couvertureVue,profondeurDisponible,adoucirBrume,cleParcelle} from '../src/rendu-parcelles.js';
const tests=[];function test(n,f){f();tests.push(n);console.log('OK',n);}
const taille=96,rayon=3,x=48,z=-48,centre={x,z,taille,rayon};
const vide=()=>false;
test('arrivée : exactement les 49 parcelles historiques, centre en premier',()=>{
 const p=planParcelles({...centre,charge:vide,all:true,vue:{yaw:0,aspect:2,far:275}});
 assert.equal(p.length,49);assert.equal(p[0].cx,0);assert.equal(p[0].cz,-1);assert.ok(p.every(v=>v.coeur));assert.equal(new Set(p.map(v=>cleParcelle(v.cx,v.cz))).size,49);
});
test('priorité de sécurité sur les frontières et dans les coordonnées négatives',()=>{
 const p=planParcelles({x:-1,z:-95,taille,rayon,charge:vide,mouvement:{x:1,z:0}});
 assert.equal(p[0].cx,-1);assert.equal(p[0].cz,-1);
 assert.equal(p.filter(v=>v.urgence).length,4);assert.ok(p.slice(0,4).every(v=>v.urgence));
});
test('priorité avant/arrière réversible et bande anticipée bornée',()=>{
 for(const dir of [-1,1]){
  const p=planParcelles({...centre,charge:(i,j)=>i===0&&j===-1,mouvement:{x:dir,z:0}});
  assert.equal(p[0].cx,dir);assert.equal(p[0].cz,-1);
  assert.ok(p.some(v=>!v.coeur&&v.cx===dir*4));assert.ok(p.every(v=>Math.max(Math.abs(v.cx),Math.abs(v.cz+1))<=4));
 }
});
test('pas de rechargement d’une parcelle existante, préchargement face caméra',()=>{
 const charge=(i,j)=>Math.max(Math.abs(i),Math.abs(j+1))<=3;
 const p=planParcelles({...centre,charge,vue:{yaw:0,fov:68,aspect:2,far:275}});
 assert.ok(p.length>0&&p.every(v=>!charge(v.cx,v.cz)));assert.ok(p.some(v=>v.cz===-5));
});
test('projection horizontale : direction de la caméra et amplitude de la visée',()=>{
 const v=empreinteVue({yaw:0,pitch:0,fov:90,aspect:1});assert.ok(Math.abs(v.xmin+1)<1e-10&&Math.abs(v.xmax-1)<1e-10);assert.equal(v.zmin,-1);assert.equal(v.zmax,0);
 const w=empreinteVue({yaw:Math.PI/2,pitch:0,fov:90,aspect:1});assert.ok(Math.abs(w.xmin+1)<1e-10&&Math.abs(w.zmax-1)<1e-10);
});
test('la brume reste devant tout terrain non chargé, sous toutes directions et inclinaisons',()=>{
 const charge=(i,j)=>Math.max(Math.abs(i),Math.abs(j+1))<=3;
 for(const yaw of Array.from({length:16},(_,i)=>i*Math.PI/8))for(const pitch of [-1.2,-.4,0,.4,1.2])for(const aspect of [.6,1,1.77,2.4]){
  const v=empreinteVue({yaw,pitch,aspect,fov:68}),d=profondeurDisponible(x,z,275,v,taille,charge);
  assert.ok(d>0&&d<=275);assert.ok(couvertureVue(x,z,d,v,taille,charge));
  if(d<274.9)assert.ok(!couvertureVue(x,z,d+.1,v,taille,charge));
 }
});
test('une parcelle manquante devant impose une distance plus courte ; récupération graduelle',()=>{
 const v=empreinteVue({yaw:0,aspect:1.6}),complet=()=>true,trou=(i,j)=>!(i===0&&j===-3);
 const a=profondeurDisponible(x,z,275,v,taille,complet),b=profondeurDisponible(x,z,275,v,taille,trou);
 assert.equal(a,275);assert.ok(b<a);assert.equal(adoucirBrume(a,b,.016),b);
 assert.equal(adoucirBrume(b,a,.1),b+4.5);assert.equal(adoucirBrume(null,a,.1),a);
});
console.log(tests.length,'tests réussis');

const {phaseTexture}=await import('../src/rendu-parcelles.js');
for(const k of [3.4,3.2,2.4,1.6])for(const x of [198912,-3381024,3276000,-4000000]){
  const a=phaseTexture(x,k),b=phaseTexture(x+96,k),fin=Math.fround(a+96/k);
  // Même phase sur le bord partagé, même si les coordonnées UV sont locales.
  const diff=fin-Math.fround(b);
  assert.ok(Math.abs(diff-Math.round(diff))<1e-5);
  assert.ok(Math.abs(a)<1&&a>=0);
  assert.ok(Math.fround(a+1/k)!==Math.fround(a+1.01/k),'un cm reste représentable');
}
console.log('OK UV locales, sans saut de phase ni perte centimétrique aux coordonnées provinciales');

import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {creerOmbres,cycleSoleil,profilLumiere} from '../src/rendu-lumiere.js';
import {createStreamer,biomeAt} from '../src/terrain.js';
import {LIEUX} from '../src/lieux-remarquables.js';
import {initRivers} from '../src/rivers.js';
import rivers from '../content/stirland-rivieres.js';
initRivers(rivers);
const s=LIEUX.find(s=>biomeAt(s.gx,s.gz).forest>.75);
assert.ok(s,'lieu forestier absent');
const mat=new THREE.MeshLambertMaterial({vertexColors:true}), geo=new THREE.BoxGeometry(), tex=new THREE.Texture();
const mats=new Proxy({},{get:()=>mat}), group=new THREE.Group();
let disposes=0;geo.addEventListener('dispose',()=>disposes++);
const stream=createStreamer({gx:s.gx,gz:s.gz},group,mats,[{ax:-70,az:0,bx:70,bz:0,w:8,surf:'terre'}],undefined,{geo:()=>geo,geoHi:()=>geo,rock:()=>geo,image:()=>({tex,w:3,h:5})});
function check(){
 const d=stream.detail(),v=d.vegetation;
 assert.ok(v.total>0);
 assert.equal(v.total,v.detaille+v.simplifie+v.image+v.fixe+v.secours+v.invalides);
 assert.equal(v.invalides,0);
 assert.equal(v.mode,'3d-fixe');assert.equal(v.image,0);assert.equal(v.changements,0);
 assert.equal(v.total+v.instancesTransition,v.instances);
 return v.total;
}
for(let i=0;i<5;i++)stream.update(0,0,false);
const before=check(), h=stream.heightAt(0,0), solid=stream.solidAt(0,0);
// Les UV du terrain effectivement construit ne doivent jamais reprendre les
// millions de mètres des coordonnées provinciales.
const solUV=stream.chunkAt(0,0).objs[0].geometry.attributes.uv.array;
assert.ok(solUV.length>0&&solUV.every(u=>Number.isFinite(u)&&Math.abs(u)<40));
console.log('UV du terrain réel bornées, max',Math.max(...solUV));
const couverture=stream.detail().couverture;
assert.ok(couverture.total>0&&couverture.total<8192&&couverture.lots<=20);
for(const x of [-10,0,10])assert.equal(stream.chunkAt(x,0).couvertureAt({gx:s.gx+x,gz:s.gz,u:0,v:.9,patch:.5}),null,'route sans végétation décorative');
console.log('Couverture forestière avec route',couverture);

const ombres=creerOmbres(group,{hauteur:stream.solOmbre,arbres:stream.arbresOmbres,revision:stream.revisionOmbres});
const soleil=profilLumiere(cycleSoleil(12),{light:.3},0,1);
ombres.update(0,0,[],soleil,1,0);const nbOmbres=ombres.stats().arbres;
assert.ok(nbOmbres>0&&nbOmbres<=160,'ombres des vrais arbres');
stream.setLight(.35);

stream.setDetail(.5);assert.equal(check(),before);
stream.setDetail(3);assert.equal(check(),before);
ombres.update(0,0,[],soleil,1,40);assert.equal(ombres.stats().arbres,nbOmbres);
stream.setSeason('hiver');assert.equal(check(),before);
assert.equal(stream.heightAt(0,0),h);assert.equal(stream.solidAt(0,0),solid);
const view={yaw:-Math.PI/2,pitch:0,fov:68,aspect:1.77,far:275};
stream.setView(view);
for(let i=0;i<12;i++){
 const x=i*16;stream.update(x,0,false);
 assert.ok(stream.chunkAt(x,0),'parcelle sous le joueur');
 const d=stream.detail();assert.ok(d.parcelles<=81);
 assert.ok(d.streaming.chargees<=4);assert.ok(d.couverture.total<8192);
 const far=stream.fogLimit(x,0,view,275,.05);assert.ok(far>.2&&far<=275);
}
check();console.log('Diagnostic streaming',stream.detail().streaming);console.log('Lots de végétation fixes',stream.detail().vegetation);
const cam=new THREE.PerspectiveCamera(68,1.77,.1,112000);
cam.position.set(176,stream.heightAt(176,0)+2,0);cam.rotation.y=-Math.PI/2;
stream.visibiliteVegetation(cam,65);
const masques=stream.detail().vegetation;assert.ok(masques.instancesMasquees>0&&masques.instancesMasquees<masques.instances);
console.log('Instances déjà dans la brume omises',masques.instancesMasquees,'/',masques.instances);
stream.visibiliteVegetation(cam,Infinity);assert.equal(stream.detail().vegetation.instancesMasquees,0);

ombres.dispose();stream.dispose();
assert.equal(group.children.length,0);
assert.equal(disposes,0);
console.log('Stream du terrain forestier : qualité, saison, déplacement et libération OK',s.id,before,'ombres',nbOmbres);

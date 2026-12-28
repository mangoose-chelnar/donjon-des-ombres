import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { DB, registerExtension } from '../src/registry.js';
import { initRivers } from '../src/rivers.js';
import { initProvince, roadPoints } from '../src/province.js';
import { initPopulations, advanceTo, savePopulations, resetPopulations } from '../src/populations.js';
import { actualiserEconomie, verifierEconomie } from '../src/economie-province.js';
import { curseurConvoi, positionSurRoute, distanceCorde, fractionVoyage } from '../src/convois-position.js';
import { convoiPosition, convoisProches, creerAttelage, updateConvois, retirerConvois, bilanConvoisVisibles } from '../src/convois.js';
import { GOODS } from '../src/economie.js';
// Cas géométriques déterministes, incl. virage, inversion et fermeture.
const simple={day:0,settings:{speed:10},edges:[{id:'a',length:5,closedUntil:0},{id:'b',length:10,closedUntil:0}]};
const c={status:'route',path:[{id:'a',from:'x',to:'y'},{id:'b',from:'y',to:'z'}],index:0,progress:0};
assert.equal(curseurConvoi(simple,c,.75).seg.id,'b');assert.equal(curseurConvoi(simple,c,.75).fraction,.25);
simple.edges[1].closedUntil=3;assert.equal(curseurConvoi(simple,c,1).blocked,true);assert.equal(curseurConvoi(simple,c,1).fraction,0);
let curve=[[0,0],[0,10],[10,10]],a=positionSurRoute(curve,.75),b=positionSurRoute(curve,.25,true);
assert.equal(a.gx,5);assert.equal(a.gz,10);assert.equal(b.gx,a.gx);assert.equal(b.gz,a.gz);assert.ok(Math.abs(a.dx+b.dx)<1e-8);
assert.equal(fractionVoyage(5*60,{day:0,day0:0}),0);assert.equal(fractionVoyage(21*60,{day:0,day0:0}),1);
const variants={};for(const k of Object.keys(GOODS)){const v=creerAttelage(k,85);let count=0;v.root.traverse(o=>{if(o.isMesh){count++;assert.ok(o.geometry.attributes.position.count>0)}});assert.equal(v.wheels.length,2);assert.equal(v.legs.length,4);const bb=new THREE.Box3().setFromObject(v.root);assert.ok(bb.max.z-bb.min.z>4);assert.ok(bb.min.y>-.1);v.animate(1,1,true);assert.notEqual(v.wheels[0].rotation.x,0);variants[k]=count;v.dispose()}
// Province réelle.
initRivers((await import('../content/stirland-rivieres.js')).default);registerExtension((await import('../content/base.js')).default);initProvince((await import('../content/stirland-localites.js')).default);
const wb=DB.province.list.find(p=>p.id==='wurtbad')??DB.province.list[0],p=initPopulations(null,{learn:false}),s=actualiserEconomie();advanceTo(0,wb.gx,wb.gz);
for(let d=1;d<=30;d++){advanceTo(d,wb.gx,wb.gz);actualiserEconomie();assert.deepEqual(verifierEconomie(),[])}
const serial=JSON.stringify(s),roads=new Map(DB.province.edges.map(e=>[[e.a.id,e.b.id].sort().join('|'),e]));
let count=0,maxDeviation=0,examples=[];
for(const convoy of s.convoys.slice(0,25)){
 const q=convoiPosition(s,convoy,.5);assert.ok(q);const pts=roadPoints(roads.get(q.route));let err=Infinity;
 for(let i=1;i<pts.length;i++)err=Math.min(err,distanceCorde(q.gx,q.gz,pts[i-1],pts[i]));
 maxDeviation=Math.max(maxDeviation,err);assert.ok(err<.001);count++;if(examples.length<3)examples.push(q);
}
assert.equal(JSON.stringify(s),serial,'le rendu ne change pas la comptabilité');
const time=(p.day0+p.day)*1440+12*60,f=fractionVoyage(time,p),target=s.convoys.find(c=>c.escort>0&&convoiPosition(s,c,f)?.moving)??s.convoys.find(c=>convoiPosition(s,c,f)?.moving),q=convoiPosition(s,target,f);assert.ok(q);
const z={place:{gx:q.gx,gz:q.gz},group:new THREE.Group(),interactables:[],heightAt:()=>0},actorFactory=()=>({obj:new THREE.Group(),face(){},pose(){},update(){}});
updateConvois(z,{time,pos:{x:0,z:0},dt:.1,light:1,economy:s,pop:p,actorFactory});
const visible=bilanConvoisVisibles(z);assert.ok(visible.some(v=>v.id===target.id));assert.ok(z.interactables.some(it=>it.convoi===target.id));assert.equal(z.economicConvoys.groups.get(target.id).actors.length,1+(target.escort??0));assert.ok(q.moving);
assert.ok(convoisProches(s,f,q.gx,q.gz,500).some(v=>v.id===target.id));
updateConvois(z,{time:time+1,pos:{x:100000,z:100000},dt:.6,light:1,economy:s,pop:p,actorFactory});assert.equal(bilanConvoisVisibles(z).length,0);assert.equal(z.interactables.length,0);retirerConvois(z);assert.equal(z.group.children.length,0);
assert.equal(JSON.stringify(s),serial);const stored=savePopulations();resetPopulations();const reopened=initPopulations(stored,{learn:false});assert.equal(JSON.stringify(reopened.economie),serial);
console.log(JSON.stringify({jours:s.day,convois:s.convoys.length,livraisons:s.counters.livraison||0,escortes:s.convoys.filter(c=>c.escort>0).length,positionsVerifiees:count,ecartMaxRouteMetres:maxDeviation,convoiVisible:visible.find(v=>v.id===target.id),variantes:variants,exemples:examples,sauvegarde:true,comptes:true,renduNonDestructif:true},null,2));

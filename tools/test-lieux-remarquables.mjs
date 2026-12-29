import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { LIEUX, lieuxParcelle, lieuxProches, lieuxConnus, decouvrirLieu, examinerLieu } from '../src/lieux-remarquables.js';
import { TYPES } from '../src/lieux-remarquables-types.js';
import { piecesDuLieu, modeleDuLieu } from '../src/lieux-remarquables-modeles.js';
import { DB, registerExtension } from '../src/registry.js';
import { initRivers } from '../src/rivers.js';
import { initProvince } from '../src/province.js';
import { createStreamer } from '../src/terrain.js';
assert.equal(LIEUX.length,300);
const counts={}, geomCounts={}, flags={};let minGap=Infinity,meshCount=0,triangles=0,maxRadius=0;
for(let i=0;i<LIEUX.length;i++){const s=LIEUX[i];counts[s.type]=(counts[s.type]||0)+1;
 const {pieces,point}=piecesDuLieu(s);assert.deepEqual(piecesDuLieu(s),{pieces,point});assert.ok(lieuxParcelle(s.gx,s.gz).includes(s));assert.ok(lieuxProches(s.gx,s.gz,10).includes(s));
 for(const p of pieces){const ext=Math.hypot(p.x,p.z)+Math.hypot(p.w,p.d)/2;assert.ok(ext<40);maxRadius=Math.max(maxRadius,ext)}
 const m=modeleDuLieu(s,48,48,()=>0);assert.ok(m.objects.length);assert.ok(m.blocks.length);assert.ok(m.blocks.every(b=>Math.hypot(m.point.x-b.x,m.point.z-b.z)>b.r+.3),s.id+' point inaccessible');
 for(const o of m.objects){assert.ok(o.geometry.attributes.position.count>0);assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));triangles+=o.geometry.attributes.position.count/3;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;assert.ok(b.min.x>0&&b.max.x<96&&b.min.z>0&&b.max.z<96);o.geometry.dispose();meshCount++}
 geomCounts[s.type]=m.objects.length;
 for(let j=i+1;j<LIEUX.length;j++)minGap=Math.min(minGap,Math.hypot(s.gx-LIEUX[j].gx,s.gz-LIEUX[j].gz));
}
for(const [type,def] of Object.entries(TYPES))assert.equal(counts[type],def.q);
assert.ok(minGap>2200);
const first=LIEUX[0];assert.equal(decouvrirLieu(flags,first.id,3),true);assert.equal(decouvrirLieu(flags,first.id,4),false);assert.equal(examinerLieu(flags,first.id,4),true);assert.equal(examinerLieu(flags,first.id,5),false);
const restored=JSON.parse(JSON.stringify(flags));assert.equal(lieuxConnus(restored).length,1);assert.equal(restored.lieuxRemarquables[first.id].jour,3);assert.equal(examinerLieu(restored,first.id,6),false);
console.log(JSON.stringify({modeles:300,types:counts,maillages:meshCount,triangles,rayonMax:+maxRadius.toFixed(2),distanceMin:Math.round(minGap),persistance:true,pointsExamenLibres:300},null,2));
// Essai du streamer réel sans GPU : modèle concret, collision, visibilité et retrait de parcelle.
initRivers((await import('../content/stirland-rivieres.js')).default);
registerExtension((await import('../content/base.js')).default);
initProvince((await import('../content/stirland-localites.js')).default);
const s=LIEUX.find(s=>s.type==='tour'),group=new THREE.Group(),mat=new THREE.MeshLambertMaterial(),mats=new Proxy({},{get:()=>mat}),anchor=DB.province.byId[s.proche];
const stream=createStreamer(anchor,group,mats,[]);
const x=s.gx-anchor.gx,z=s.gz-anchor.gz;stream.update(x,z,false);
assert.ok(stream.remarquablesActifs().some(a=>a.id===s.id));
const c=stream.chunkAt(x,z),b=c.blocks.find(b=>b.remarkable&&b.los);assert.ok(b);assert.ok(stream.solidAt(b.x,b.z));assert.ok(stream.solidAt(b.x,b.z,true));const a=stream.remarquablesActifs().find(a=>a.id===s.id);assert.ok(!stream.solidAt(a.x,a.z));stream.update(x+3000,z+3000,false);assert.ok(!stream.remarquablesActifs().some(a=>a.id===s.id));
console.log(JSON.stringify({streamerReel:true,site:s.name,collisions:true,ligneDeVue:true,retrait:true,pointLibre:true},null,2));

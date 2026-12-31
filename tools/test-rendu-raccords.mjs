import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createStreamer,biomeAt,CHUNK,RES} from '../src/terrain.js';
import {LIEUX} from '../src/lieux-remarquables.js';
import {initRivers} from '../src/rivers.js';
import rivers from '../content/stirland-rivieres.js';
initRivers(rivers);
const mat=new THREE.MeshLambertMaterial({vertexColors:true}),mats=new Proxy({},{get:()=>mat});
const lieux=[LIEUX.find(s=>biomeAt(s.gx,s.gz).forest>.75),LIEUX.find(s=>biomeAt(s.gx,s.gz).mount>.7),LIEUX.find(s=>{const b=biomeAt(s.gx,s.gz);return b.forest<.15&&b.hills<.15&&b.marsh<.15&&b.mount<.1;})].filter(Boolean);
assert.ok(lieux.length>=2);
const resume=[];
for(const s of lieux){
 const group=new THREE.Group(),stream=createStreamer(s,group,mats,[]);
 const bx=Math.floor(s.gx/CHUNK)*CHUNK-s.gx,bz=Math.floor(s.gz/CHUNK)*CHUNK-s.gz;
 stream.update(bx+.01,bz+.01,false);
 const nw=stream.chunkAt(bx-1,bz-1),ne=stream.chunkAt(bx+1,bz-1),sw=stream.chunkAt(bx-1,bz+1),se=stream.chunkAt(bx+1,bz+1);
 assert.ok(nw&&ne&&sw&&se,'les quatre parcelles au contact doivent être prêtes');
 const g=c=>c.objs[0].geometry.attributes.position;
 let max=0,points=0;
 for(const [a,b,axis] of [[nw,ne,'x'],[sw,se,'x'],[nw,sw,'z'],[ne,se,'z']]){
  const u=g(a),v=g(b);assert.equal(u.count,(RES+1)**2);assert.equal(v.count,u.count);
  for(let i=0;i<=RES;i++){
   const j=axis==='x'?i*(RES+1)+RES:RES*(RES+1)+i,k=axis==='x'?i*(RES+1):i;
   assert.equal(u.getX(j),v.getX(k));assert.equal(u.getZ(j),v.getZ(k));
   max=Math.max(max,Math.abs(u.getY(j)-v.getY(k)));points++;
  }
 }
 const signature=c=>JSON.stringify([Array.from(g(c).array),c.trees.map(({x,y,z,sp,s,sc,k})=>({x,y,z,sp,s,sc,k}))]);
 const avant=signature(se);
 stream.dispose();assert.equal(group.children.length,0);
 const group2=new THREE.Group(),retour=createStreamer(s,group2,mats,[]);
 retour.update(bx-.01,bz-.01,false);
 assert.equal(signature(retour.chunkAt(bx+1,bz+1)),avant,'le sens de chargement ne doit changer ni relief ni arbres');
 retour.dispose();assert.equal(group2.children.length,0);
 resume.push({lieu:s.id,points,ecartMaxMetres:max});
}
console.log(resume);
assert.ok(resume.every(s=>s.ecartMaxMetres<=.0001),'raccords des trois lieux de référence');

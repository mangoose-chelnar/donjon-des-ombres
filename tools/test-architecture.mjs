import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { corpsComposes,pansCroupes,FORMES_COMPOSEES } from '../src/architecture.js';
import { describeBuilding,buildBuilding } from '../src/buildings.js';
import { DB,registerExtension } from '../src/registry.js';
import { initProvince,layoutOf } from '../src/province.js';
import { initRivers } from '../src/rivers.js';
import base from '../content/base.js';
import places from '../content/stirland-localites.js';
import rivers from '../content/stirland-rivieres.js';

const eps=1e-8;
function checkCorps(V,F,D,door) {
  for(const v of V){
    assert.ok(v.w>0 && v.d>0);
    assert.ok(Math.abs(v.x)+v.w/2<=F/2+eps);
    assert.ok(Math.abs(v.z)+v.d/2<=D/2+eps);
  }
  for(let i=0;i<V.length;i++) for(let j=0;j<i;j++){
    const a=V[i],b=V[j];
    assert.ok(Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2)<=eps ||
      Math.min(a.z+a.d/2,b.z+b.d/2)-Math.max(a.z-a.d/2,b.z-b.d/2)<=eps, 'Intersection de volumes');
  }
  assert.ok(V.some(v=>Math.abs(v.z+v.d/2-door.z)<eps && Math.abs(door.x-v.x)+door.w/2<=v.w/2));
}
for(const f of FORMES_COMPOSEES)for(const w of [7,9,20])for(const d of [6,10,20])for(const m of [true,false]){
  checkCorps(corpsComposes(w,d,f,m),w,d,{x:0,z:d/2,w:1.3});
}
assert.equal(corpsComposes(5,6,'u'),null);
for(const [w,d] of [[12,5],[5,12],[8,8]]){
  const faces=pansCroupes(w,d,3); assert.equal(faces.length,4);
  const pts=faces.flat(); assert.equal(Math.max(...pts.map(v=>v[1])),3);
  assert.equal(Math.max(...pts.map(v=>v[0])),w/2); assert.equal(Math.max(...pts.map(v=>v[2])),d/2);
  for(const f of faces)for(let i=1;i<f.length-1;i++){
    const a=new THREE.Vector3(...f[0]),b=new THREE.Vector3(...f[i]),c=new THREE.Vector3(...f[i+1]);
    assert.ok(b.sub(a).cross(c.sub(a)).length()>eps);
  }
}
registerExtension(base);initRivers(rivers);initProvince(places);
const counts={},samples={}, archs={}, stats={places:0,buildings:0,changed:0};
for(const place of DB.province.list){
  const z=layoutOf(place); stats.places++;
  for(const b of z.buildings||[]){
    if(!['house','temple','keep','palace'].includes(b.kind)||b.mill)continue;
    stats.buildings++;
    const p=describeBuilding(b,z.arch), old=describeBuilding(b,z.arch,{legacy:true});
    assert.deepEqual(p.door,old.door,place.name+' '+b.id);assert.equal(p.turn,old.turn);
    if(!p.forme) {assert.deepEqual(p,old);continue;}
    stats.changed++;counts[p.forme]=(counts[p.forme]||0)+1;archs[z.arch]=(archs[z.arch]||0)+1;
    checkCorps(p.V,p.F,p.Dp,p.door);
    assert.ok(p.V.every(v=>Number.isFinite(v.sh)&&v.sh>0));
    if(['l','t','u'].includes(p.forme)){
      assert.equal(p.V[0].storeys,old.V[0].storeys);
      assert.ok(p.V.slice(1).every(v=>v.storeys===p.V[0].storeys-1));
    }
    if(!samples[p.forme])samples[p.forme]={b:{...b,sign:null},arch:z.arch,place:place.name};
  }
}
// Rendu réel de chaque forme avec Three en Node, sans dépendance de textures.
samples.croupes={b:{kind:'house',id:'essai-croupes',shape:'longere',x:0,z:0,w:13,d:7,door:'s',use:'house'},arch:'sud',place:'essai'};
for(const [forme,{b,arch}] of Object.entries(samples)){
  const group=new THREE.Group(),original=JSON.stringify(b);
  const {door,out,boxes}=buildBuilding({group,arch,y:0,tex:()=>null},b);
  assert.equal(JSON.stringify(b),original);
  assert.ok([door.x,door.z,out.x,out.z].every(Number.isFinite));
  assert.ok(Math.abs(Math.hypot(out.x-door.x,out.z-door.z)-1.4)<eps);
  assert.ok(group.children.length>0&&boxes.length>0);
  for(const mesh of group.children){
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
    assert.ok(!Array.isArray(mesh.material),'La fusion du moteur exige une matière par maillage');
  }
  const old=describeBuilding(b,arch,{legacy:true}),c=Math.cos(old.turn),s=Math.sin(old.turn);
  assert.ok(Math.abs(door.x-(b.x+old.door.x*c+old.door.z*s))<eps);
  assert.ok(Math.abs(door.z-(b.z-old.door.x*s+old.door.z*c))<eps);
  console.log(forme,samples[forme].place,group.children.length+' maillages');
}
for(const f of [...FORMES_COMPOSEES,'grange','entrepot'])assert.ok(counts[f],f+' absente de la province');
console.log(JSON.stringify({stats,counts,archs},null,2));

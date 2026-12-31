import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {DB,registerExtension} from '../src/registry.js';
import {initProvince,localRoads,layoutOf} from '../src/province.js';
import {initRivers} from '../src/rivers.js';
import {createStreamer,landUse} from '../src/terrain.js';
registerExtension((await import('../content/base.js')).default);
initRivers((await import('../content/stirland-rivieres.js')).default);
initProvince((await import('../content/stirland-localites.js')).default);
const place=DB.province.byId.wurtbad;
const flat=layoutOf(place).flat;
let found;
for(let d=flat+35;d<flat+600&&!found;d+=25)for(let a=0;a<Math.PI*2;a+=.21){
  const x=d*Math.cos(a),z=d*Math.sin(a),l=landUse(place.gx+x,place.gz+z);
  if(l?.kind==='cereale'&&l.d>12){found={x,z,l};break;}
}
assert.ok(found,'champ de céréales du vrai terroir');
const group=new THREE.Group(),mat=new THREE.MeshLambertMaterial({vertexColors:true}),geo=new THREE.BoxGeometry(),mats=new Proxy({},{get:()=>mat});
const stream=createStreamer(place,group,mats,localRoads(place),undefined,{geo:()=>geo,geoHi:()=>geo,rock:()=>geo});
const {x,z,l}=found;
const postes=stream.champsTravail();
assert.ok(postes.length>0&&postes.length<=16);
for(const p of postes){const l=landUse(place.gx+p.x,place.gz+p.z);assert.equal(l.place.id,place.id);assert.ok(l.d>=7&&!['friche','jachere'].includes(l.kind));}
const start=performance.now();
stream.update(x,z,true);
const a=stream.detail().couverture;
assert.ok(Object.entries(a.types).some(([k,n])=>k==='culture:epis'&&n>10),JSON.stringify(a));
const h=stream.heightAt(x,z),solid=stream.solidAt(x,z);
stream.setSeason('automne');stream.update(x,z,true);
const autumn=stream.detail().couverture;
assert.ok(autumn.types['culture:chaume']>10,JSON.stringify(autumn));
stream.setSeason('hiver');stream.update(x,z,true);
const winter=stream.detail().couverture;
assert.equal(winter.types['culture:epis'],undefined);assert.equal(winter.types['culture:chaume'],undefined);
assert.equal(stream.heightAt(x,z),h);assert.equal(stream.solidAt(x,z),solid);
console.log({lieu:place.name,champ:l.crop,offset:[x,z],ete:a,automne:autumn,hiver:winter,dureeMs:Math.round(performance.now()-start)});
stream.dispose();assert.equal(group.children.length,0);

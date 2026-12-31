// Les mêmes fournisseurs que le jeu, sur la vraie géographie.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {DB,registerExtension} from '../src/registry.js';
import {initProvince,localRoads,layoutOf} from '../src/province.js';
import {initRivers} from '../src/rivers.js';
import {LIEUX} from '../src/lieux-remarquables.js';
import {architectureNaine} from '../src/architecture-naine-recettes.js';
import {horizonDeProvince} from '../src/rendu-horizon-province.js';
registerExtension((await import('../content/base.js')).default);
initRivers((await import('../content/stirland-rivieres.js')).default);
initProvince((await import('../content/stirland-localites.js')).default);
const place=DB.province.byId.wurtbad;
const fort=LIEUX.find(s=>architectureNaine(s)?.type==='forteresse');
assert.ok(place&&fort);
const opt={ciel:new THREE.Color(0xa4bccc),brume:1,jour:1,dt:.1};
function run(anchor,x,z){
  const scene=new THREE.Group(),cfg=layoutOf(anchor),h=horizonDeProvince(scene,anchor,cfg,localRoads(anchor,2500));
  const stats=[],debut=performance.now();
  function avancer(px,pz){let n=0,max=0;do{h.actualiser(px,pz,opt);max=Math.max(max,h.stats().ms);assert.ok(++n<1500);}while(h.stats().attente);
    const s=h.stats();assert.equal(s.grilles,8);assert.ok(s.triangles<25000);assert.equal(h.root.children.length,9);
    for(const o of h.root.children)assert.ok(Number.isFinite(o.geometry.boundingSphere.radius));
    stats.push({n,maxMs:max,...s});}
  avancer(x,z);avancer(x+150,z+110);
  assert.ok(scene.children.length===1);h.dispose();assert.equal(scene.children.length,0);
  return {lieu:anchor.name,tempsMs:Math.round(performance.now()-debut),stats};
}
const a=run(place,0,0),p=DB.province.byId[fort.proche]||DB.province.list.reduce((a,p)=>Math.hypot(p.gx-fort.gx,p.gz-fort.gz)<Math.hypot(a.gx-fort.gx,a.gz-fort.gz)?p:a);
const b=run(p,fort.gx-p.gx+600,fort.gz-p.gz+600);
assert.ok(a.stats[0].foret>0);assert.ok(b.stats[0].ouvrages>0);
console.log(JSON.stringify({wurtbad:a,forteresse:fort.name,montagne:b},null,2));

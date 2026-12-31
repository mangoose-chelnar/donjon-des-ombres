// Exercice du constructeur réel de Wurtbad, Three sans contexte WebGL.
const gradient={addColorStop(){}},context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){}}},createElement(){return {width:32,height:32,getContext:()=>context}}};
const assert=(await import('node:assert/strict')).default;
const {DB,registerExtension}=await import('../src/registry.js'),{initProvince,resolveZone,zoneOf}=await import('../src/province.js'),{initRivers}=await import('../src/rivers.js'),{buildZone}=await import('../src/world.js');
registerExtension((await import('../content/base.js')).default);initRivers((await import('../content/stirland-rivieres.js')).default);initProvince((await import('../content/stirland-localites.js')).default);
const p=DB.province.list.find(p=>p.id==='wurtbad');resolveZone(zoneOf(p));const z=buildZone(zoneOf(p),{doors:{},chests:{},dead:{},explored:{}});
const entries=z.interactables.filter(i=>i.kind==='enter').map(i=>({x:i.x,z:i.z,to:i.to,solid:z.solidAt(i.x,i.z)}));
assert.ok(entries.length>20);
const core=z.group.children.filter(o=>o.isMesh&&!o.userData.archDetail).map(o=>[o.uuid,o.geometry.uuid,o.visible]);
const count=z.architectureLOD.stats();assert.ok(count.lots>0&&count.totalTriangles>0);
z.architectureLOD.update(0,0);const near=z.architectureLOD.stats();assert.ok(near.visibles>0&&near.visibles<near.lots);
z.architectureLOD.update(10000,10000);assert.equal(z.architectureLOD.stats().visibles,0);
assert.deepEqual(z.group.children.filter(o=>o.isMesh&&!o.userData.archDetail).map(o=>[o.uuid,o.geometry.uuid,o.visible]),core);
assert.deepEqual(z.interactables.filter(i=>i.kind==='enter').map(i=>({x:i.x,z:i.z,to:i.to,solid:z.solidAt(i.x,i.z)})),entries);
z.architectureLOD.update(0,0);const retour=z.architectureLOD.stats();assert.ok(retour.visibles<=near.visibles&&retour.visibles>=near.visibles*.8,'au retour, seuls les lots de la zone morte restent masqués');z.architectureLOD.update(0,0);assert.deepEqual(z.architectureLOD.stats(),retour);
z.stream.setDetail(.5);assert.ok(z.architectureLOD.stats().visibles<=near.visibles);
console.log({ville:p.name,entrees:entries.length,lots:count.lots,totalTriangles:count.totalTriangles,centre:near,faible:z.architectureLOD.stats()});
z.stream.dispose();assert.equal(z.architectureLOD.stats().lots,0);

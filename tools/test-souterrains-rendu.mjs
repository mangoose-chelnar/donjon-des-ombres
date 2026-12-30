const gradient={addColorStop(){}},context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){}}},createElement(){return {width:32,height:32,getContext:()=>context}}};
const {DB,registerExtension}=await import('../src/registry.js'),{buildZone}=await import('../src/world.js'),{FAMILLES_V3,zonesDuDonjon,traiterDanger}=await import('../src/donjons.js'),assert=(await import('node:assert/strict')).default;
registerExtension((await import('../content/base.js')).default);
const flags={doors:{},chests:{},dead:{},explored:{}};
let levels=0,links=0,dangers=0;
for(const type of FAMILLES_V3){
 const zones=zonesDuDonjon('essai-'+type,{type,version:3,seed:555,niveaux:3,nom:type},'surface',{x:0,z:0});Object.assign(DB.zones,zones);
 for(const id of Object.keys(zones)){const z=buildZone(id,flags);levels++;assert.ok(z.indoor);
  for(const a of z.interactables.filter(a=>a.kind==='link')){links++;assert.ok(DB.zones[a.to]);assert.ok(!z.solidAt(a.x,a.z));assert.ok(z.linkPos[a.link==='+'?'-':'+']);}
  for(const a of z.dangers){assert.ok(!z.solidAt(a.x,a.z));assert.equal(a.kind,'danger-souterrain');dangers++;}
  const a=z.dangers[0];if(a){assert.ok(traiterDanger(flags,a.key,'desarme'));const next=buildZone(id,flags);assert.ok(!next.dangers.some(d=>d.key===a.key));}
  assert.equal(z.spawns.length,z.cfg.map.join('').split('').filter(c=>z.cfg.letters[c]).length);
 }
}
console.log({levels,links,dangers});

const gradient={addColorStop(){}},context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){}}},createElement(){return {width:32,height:32,getContext:()=>context}}};
const {DB,registerExtension}=await import('../src/registry.js'),{buildZone}=await import('../src/world.js'),{RESEAUX,zoneDuReseau,zoneReseau,raccorderDonjon,marqueSite,marqueBout}=await import('../src/reseaux-souterrains.js'),{descriptionSouterrain,zonesDuDonjon,idDonjon}=await import('../src/donjons.js'),{lieuRemarquable}=await import('../src/lieux-remarquables.js'),assert=(await import('node:assert/strict')).default;
registerExtension((await import('../content/base.js')).default);
const flags={doors:{},chests:{},dead:{},explored:{}};
let scenes=0,portals=0;const dispose=z=>z.group.traverse(o=>{if(o.isMesh){o.geometry?.dispose();/* matériaux partagés : ne pas les détruire */}});
for(const e of [...new Map(RESEAUX.map(e=>[e.p,e])).values()]){
 const key=zoneReseau(e);DB.zones[key]=zoneDuReseau(e);const edge=buildZone(key,flags);scenes++;
 for(const id of [e.a,e.b]){
  const s=lieuRemarquable(id),d=descriptionSouterrain(s),all=raccorderDonjon(zonesDuDonjon(id,d,'surface',{x:0,z:0},s.proche),id,d);
  Object.assign(DB.zones,all);const site=buildZone(idDonjon(id,d.niveaux),flags);scenes++;
  const b=edge.interactables.find(q=>q.reseau===e.id&&q.vers===id),a=site.interactables.find(q=>q.reseau===e.id&&q.depuis===id);assert.ok(a&&b);assert.equal(a.to,key);assert.equal(b.to,site.id);
  for(const [z,ch] of [[edge,marqueBout(e,id)],[site,marqueSite(e,id)]]){const p=z.linkPos[ch];assert.ok(p&&Number.isFinite(p.x)&&Number.isFinite(p.z));assert.ok(!z.solidAt(p.x,p.z));portals++;}
  dispose(site);
 }
 assert.equal(edge.spawns.length,6);dispose(edge);
}
console.log({scenes,portals});

const gradient={addColorStop(){}},context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){}}},createElement(){return {width:32,height:32,getContext:()=>context}}};
const {DB,registerExtension}=await import('../src/registry.js'),{initProvince,resolveZone,zoneOf}=await import('../src/province.js'),{initRivers}=await import('../src/rivers.js'),{buildZone}=await import('../src/world.js'),assert=(await import('node:assert/strict')).default;
registerExtension((await import('../content/base.js')).default);initRivers((await import('../content/stirland-rivieres.js')).default);initProvince((await import('../content/stirland-localites.js')).default);
const flags={doors:{},chests:{},dead:{},explored:{}};
const p=DB.province.list.find(p=>p.id==='wurtbad');const cfg=resolveZone(zoneOf(p));const {fonctionsPubliques}=await import('../src/metiers.js');cfg.npcs.push(...fonctionsPubliques({zid:zoneOf(p),pop:p.pop,temple:true,plaza:cfg.plaza}));const z=buildZone(zoneOf(p),flags);
const list=Object.entries(z.ateliers);assert.ok(list.length>0,'aucun poste placé à Wurtbad');
for(const [id,a] of list){assert.ok(z.npcs.find(n=>n.id===id).atelierNom);assert.ok(z.solidAt(a.face.x,a.face.z));assert.ok(!z.solidAt(a.x,a.z));}
console.log('Wurtbad : '+list.length+' postes',list.map(([id,a])=>a.module));

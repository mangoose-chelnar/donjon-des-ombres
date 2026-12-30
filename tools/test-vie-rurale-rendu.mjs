// Exerce le vrai constructeur Three.js en Node. Images neutralisées : test
// de scène, des entrées/sorties et des acteurs, pas un test de rendu WebGL.
const gradient={addColorStop(){}},context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){}}},createElement(){return {width:32,height:32,getContext:()=>context}}};
const {DB}=await import('../src/registry.js'),{SITES_RURAUX}=await import('../src/sites-ruraux.js'),{zonesRurales}=await import('../src/sites-ruraux-interieurs.js'),{buildZone}=await import('../src/world.js'),assert=(await import('node:assert/strict')).default;
const flags={doors:{},chests:{},dead:{},explored:{}};
let count=0,npcs=0,links=0;
for(const s of [...new Map(SITES_RURAUX.map(s=>[s.type,s])).values()]){const parent={gx:s.gx,gz:s.gz};const all=zonesRurales({site:s.id,door:'0',exitTo:'surface',exitPos:{x:1,z:2}},null,2*60,()=>parent);Object.assign(DB.zones,all);const z=buildZone(Object.keys(all)[0],flags);assert.ok(z.indoor&&z.interactables.some(a=>a.kind==='exit')&&z.group.children.length);count++;npcs+=z.npcs.length;}
const mine=SITES_RURAUX.find(s=>s.type==='mine');const all=zonesRurales({site:mine.id,door:'mine',exitTo:'surface',exitPos:{x:1,z:2}},null,8*60,()=>({gx:mine.gx,gz:mine.gz}));Object.assign(DB.zones,all);for(const id of Object.keys(all)){const z=buildZone(id,flags);assert.ok(z.interactables.some(a=>a.kind==='link'));count++;npcs+=z.npcs.length;links+=z.interactables.filter(a=>a.kind==='link').length}
assert.equal(count,14);assert.equal(links,2);console.log({count,npcs,links});

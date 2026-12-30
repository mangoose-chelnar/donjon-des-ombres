import assert from 'node:assert/strict';
const gradient={addColorStop(){}},context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){}}},createElement(){return {width:32,height:32,getContext:()=>context}}};
const {DB,registerExtension}=await import('../src/registry.js'),{buildZone}=await import('../src/world.js');
registerExtension((await import('../content/base.js')).default);
const {CITES,zoneCite,zoneDeCite,raccorderCite}=await import('../src/cites-souterraines.js');
const {reseau,zoneDuReseau,zoneReseau}=await import('../src/reseaux-souterrains.js');
const {cibleLocaleRaid,consignerRaidLocal,defenseLocale}=await import('../src/defense-localites.js');
const sim={day:9,sectors:[{settlements:[{id:'a',rank:1},{id:'b',rank:3}]}]},evt={id:'h1',jour:9,secteur:0,type:'raid_reussi',faction:'orques'};
assert.equal(cibleLocaleRaid(sim,evt),'b');assert.equal(consignerRaidLocal(sim,evt,'b'),true);assert.equal(consignerRaidLocal(sim,evt,'b'),false);
assert.equal(defenseLocale(sim,'b',{}).etat,'pillee');assert.equal(defenseLocale(sim,'a',{}).alerte,false);
sim.day=12;assert.equal(defenseLocale(sim,'b',{}).alerte,false);sim.day=14;assert.equal(defenseLocale(sim,'b',{}).etat,'paisible');
assert.equal(cibleLocaleRaid(sim,{...evt,rural:'farm'}),null);
const flags={doors:{},chests:{},dead:{},explored:{}};
let scenes=0,portals=0,actors=0;
assert.equal(CITES.length,10);
for(const c of CITES){
 const e=reseau(c.edge),key=zoneReseau(e),old=zoneDuReseau(e),cfg=raccorderCite(zoneDuReseau(e),e);
 assert.equal(old.map.join('').split('').filter((v,i)=>v!==cfg.map.join('')[i]).length,1);
 DB.zones[key]=cfg;
 for(const n of [1,2])DB.zones[zoneCite(c,n)]=zoneDeCite(c,n);
 for(const id of [key,zoneCite(c,1),zoneCite(c,2)]){
  const cfg=DB.zones[id],z=buildZone(id,flags);scenes++;
  for(const [ch,l] of Object.entries(cfg.links)){const p=z.linkPos[ch];assert.ok(p&&!z.solidAt(p.x,p.z),id+' '+ch);if(DB.zones[l.to])assert.equal(DB.zones[l.to].links[l.link].to,id);portals++;}
  // Every cell is accessible from the first portal; no disconnected rooms.
  const grid=cfg.map.map(r=>r.split('')),start=Object.keys(cfg.links)[0],y=grid.findIndex(r=>r.includes(start)),x=grid[y].indexOf(start),seen=new Set([x+','+y]),q=[[x,y]];
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]])if(grid[b]?.[a]&&grid[b][a]!=='#'&&!seen.has(a+','+b)){seen.add(a+','+b);q.push([a,b]);}}
  assert.equal(q.length,grid.flat().filter(ch=>ch!=='#').length,id);
  if(id.startsWith('cite:')){assert.equal(z.npcs.length,c.civil?8:0);assert.equal(z.spawns.length,c.civil?0:12);for(const sp of z.spawns)assert.ok(DB.monsters[sp.type],sp.type);actors+=z.npcs.length+z.spawns.length;}
  z.group.traverse(o=>{if(o.isMesh)o.geometry?.dispose();});
 }
}
console.log({cites:CITES.length,scenes,portals,actors});
// Exécuter le même adaptateur économique qu'en production avec deux marchés.
const {raidsRurauxEtUrbains}=await import('../src/economie-province.js');
const {createEconomy,validate}=await import('../src/economie.js');
const settlements=['bourg-a','bourg-b'].map((id,i)=>({id,name:id,rank:3,x:i,y:0,pop:400,suitability:{ag:.5,fo:.4,ro:.2}}));
const eco=createEconomy({nom:'Test',width:1,height:1,cell_m:1,terrain:['plain'],settlements},{noeuds:settlements.map((s,i)=>({id:s.id,agglomeration:s.id,position:[i*1000,0,0]})),troncons:[]}),[a,b]=eco.settlements,raid={day:1,events:[{jour:1,id:'urban-a',secteur:0,rural:null,localite:a.id,type:'raid_reussi',faction:'brigands'},{jour:1,id:'urban-b',secteur:0,rural:null,localite:b.id,type:'raid_repousse',faction:'orques'}]};
eco.lastRaidDay=0;
raidsRurauxEtUrbains(raid,eco,()=>({id:0}));
assert.equal(a.damage,.12);assert.equal(b.damage,0);
assert.equal(eco.events.filter(e=>e.type==='raid_abstrait').length,1);
eco.lastRaidDay=0;raidsRurauxEtUrbains(raid,eco,()=>({id:0}));assert.equal(a.damage,.12);assert.deepEqual(validate(eco),[]);
const {collectDialogueFacts}=await import('../src/dialogue-registre.js');await import('../src/dialogue-contenu.js');
const local={placeId:a.id,day:1,here:{id:a.id},sim:raid,sector:{garrison:1,alert:0},npc:{role:'guard'}};
assert.ok(collectDialogueFacts(local,'garnison').some(f=>f.detail.includes('pillage récent')));
const c=CITES.find(c=>c.civil),ctx={placeId:c.id,day:1,npc:{citeSouterraine:c.id}};
assert.ok(collectDialogueFacts(ctx,'souterrains').some(f=>f.detail.includes(c.name)));
assert.ok(!collectDialogueFacts({placeId:'surface',day:1,npc:{}},'souterrains').some(f=>f.detail.includes(c.name)));
console.log('Raids urbains ciblés, sans double perte ; dialogues locaux vérifiés.');

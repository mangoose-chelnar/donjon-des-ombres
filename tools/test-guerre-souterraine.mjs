import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
const gradient={addColorStop(){}},context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){}}},createElement(){return {width:32,height:32,getContext:()=>context}}};
const {DB,registerExtension}=await import('../src/registry.js'),{buildZone}=await import('../src/world.js');
registerExtension((await import('../content/base.js')).default);
const {GRAPHE_SOUTERRAIN:G,creerGuerreSouterraine,assurerGuerre,avancerGuerre,decorerGuerre,effectifSousSol,tuerSousSol,incursionsSouterraines,surveillerSouterrains,seuilCondamne,etatSousSol}=await import('../src/guerre-souterraine.js');
const {RESEAUX,zoneDuReseau}=await import('../src/reseaux-souterrains.js'),{CITES,zoneCite,zoneDeCite,raccorderCite}=await import('../src/cites-souterraines.js');
const total=w=>Object.values(w.nodes).reduce((a,r)=>a+effectifSousSol(r),0);
const w=creerGuerreSouterraine(),initial=total(w),t0=performance.now();
for(let d=1;d<=365;d++){
 assert.equal(avancerGuerre(w,d),true);assert.equal(avancerGuerre(w,d),false);
 assert.equal(total(w),initial+w.bilan.recrues-w.bilan.pertes);
 for(const [id,r] of Object.entries(w.nodes)){assert.equal(r.slots.length,G[id].cap);assert.equal(r.owner==='libre',effectifSousSol(r)===0);assert.ok(r.reserve>=0&&r.reserve<=24);assert.ok(r.slots.every(s=>s===null||Number.isInteger(s)&&s>=0&&s<=r.serial));}
 for(const e of w.events.filter(e=>e.jour===d&&e.origine))assert.ok(G[e.node].neighbors.includes(e.origine),'conquête non adjacente');
}
assert.ok(w.bilan.prises>0&&w.bilan.sieges>0);const ms=performance.now()-t0;
const copy=JSON.parse(JSON.stringify(w));assert.deepEqual(copy,w);avancerGuerre(copy,366);avancerGuerre(w,366);assert.deepEqual(copy,w);
// Passage libre puis repeuplement réel avec nouveau numéro ; pas de double mort.
const e=RESEAUX.find(e=>e.faction==='hommes-rats'),id='reseau:'+e.id,war=creerGuerreSouterraine(),raw=zoneDuReseau(e);
const cfg=decorerGuerre(raccorderCite(zoneDuReseau(e),e),id,war);const [spawn,action]=Object.entries(cfg.guerreSpawns)[0];assert.ok(tuerSousSol(war,action.node,action.slot,action.token));assert.ok(!tuerSousSol(war,action.node,action.slot,action.token));
const again=decorerGuerre(raccorderCite(zoneDuReseau(e),e),id,war);assert.ok(!again.guerreSpawns[spawn]);assert.equal(effectifSousSol(war.nodes[e.id]),5);
const migration={day:0};assurerGuerre(migration,{dead:{[spawn]:1}});assert.equal(effectifSousSol(migration.guerreSouterraine.nodes[e.id]),5);assurerGuerre(migration,{dead:{[spawn]:1}});assert.equal(effectifSousSol(migration.guerreSouterraine.nodes[e.id]),5);
// Simulation stratégique minimale : siège suivi d'une prise, sans accès à une autre composante.
const graph={g:{id:'g',kind:'galerie',type:'mine',owner:'peaux-vertes',cap:6,neighbors:['c']},c:{id:'c',kind:'cite',type:'mine',owner:'nains',cap:24,neighbors:['g']},isolated:{id:'isolated',kind:'galerie',type:'crypte',owner:'morts-vivants',cap:6,neighbors:[]}};
const s=creerGuerreSouterraine(0,graph);s.nodes.c.slots=Array(24).fill(null);s.nodes.c.slots[0]=0;s.nodes.c.reserve=0;avancerGuerre(s,1,graph);assert.equal(s.nodes.c.owner,'peaux-vertes');assert.equal(s.nodes.isolated.owner,'morts-vivants');
// A real reinforcement fills a previously killed cell and uses a fresh identifier.
const reinforced=creerGuerreSouterraine(0,graph);const g0=reinforced.nodes.g;g0.owner='nains';g0.slots.fill(null);g0.slots[5]=0;
reinforced.nodes.c.owner='nains';avancerGuerre(reinforced,1,graph);assert.notEqual(g0.slots[0],null);assert.ok(g0.slots[0]>0);assert.equal(tuerSousSol(reinforced,'g',0,0),false);
const occupied=creerGuerreSouterraine(0,graph);const before=JSON.stringify(occupied.nodes.c);avancerGuerre(occupied,1,graph,'c');assert.equal(JSON.stringify(occupied.nodes.c),before);
// Tous les plans V2 : seuils toujours accessibles, identifiants de spawns réels, gardes visibles.
const flags={doors:{},chests:{},dead:{},explored:{}};let scenes=0,portals=0,monsters=0,guards=0;
function render(id,cfg,w){
 const actual=decorerGuerre(cfg,id,w);DB.zones[id]=actual;const z=buildZone(id,flags);scenes++;
 for(const ch of Object.keys(actual.links)){const p=z.linkPos[ch];assert.ok(p&&!z.solidAt(p.x,p.z),id+' '+ch);portals++;}
 for(const sp of z.spawns){assert.ok(actual.guerreSpawns[sp.id]);assert.ok(DB.monsters[sp.type],sp.type);}monsters+=z.spawns.length;guards+=z.npcs.filter(n=>n.souterrainNode).length;
 z.group.traverse(o=>{if(o.isMesh)o.geometry?.dispose();});
}
for(const edge of RESEAUX){const id='reseau:'+edge.id;render(id,raccorderCite(zoneDuReseau(edge),edge),w);}
for(const c of CITES)for(const level of [1,2])render(zoneCite(c,level),zoneDeCite(c,level),w);
// Capture d'une cité civile : habitants réfugiés, garnison ennemie remplacée physiquement.
const c=CITES.find(c=>c.civil),changed=creerGuerreSouterraine();changed.nodes[c.id].owner='hommes-rats';changed.nodes[c.id].slots=Array(24).fill(null);changed.nodes[c.id].slots[0]=1;changed.nodes[c.id].serial=1;
const cc=decorerGuerre(zoneDeCite(c,1),zoneCite(c,1),changed);assert.equal(cc.npcs.length,0);assert.equal(Object.keys(cc.guerreSpawns).length,1);assert.ok(Object.keys(cc.guerreSpawns)[0].endsWith(':u1'));render(zoneCite(c,1),zoneDeCite(c,1),changed);
// Surveillance réelle par la garnison, condamnation temporaire, évasion toujours possible.
const watched=creerGuerreSouterraine(),testGraph={[e.id]:G[e.id]};watched.nodes[e.id].alerte=0;let reports=0;
surveillerSouterrains(watched,()=>({id:1,garrison:20,alert:50}),()=>reports++,testGraph);assert.equal(reports,1);assert.ok(seuilCondamne(watched,e.id,e.a)||seuilCondamne(watched,e.id,e.b));
watched.day=4;assert.ok(!seuilCondamne(watched,e.id,e.a)&&!seuilCondamne(watched,e.id,e.b));
// Incursions rares, même journal d'événements et grand livre économique de surface.
const {raidSouterrain}=await import('../src/strategie/monde.js'),{raidsRurauxEtUrbains}=await import('../src/economie-province.js'),{createEconomy,validate}=await import('../src/economie.js');
const test=creerGuerreSouterraine(),inc=[];for(let day=1;day<=730;day++){test.day=day;incursionsSouterraines(test,()=>({id:'bourg-a',secteur:0,garrison:0,distance:250}),r=>inc.push({...r,day}),testGraph);}
assert.ok(inc.length>0&&inc.every(r=>r.localite==='bourg-a'));assert.ok(inc.every((r,i)=>!i||r.day-inc[i-1].day>=28));
const sim={day:1,sectors:[{id:0,alert:0,intel:{},lastReport:-100,garrison:12,settlements:[{id:'bourg-a',nom:'Bourg A'}]}],events:[],counters:{}};raidSouterrain(sim,{secteur:0,localite:'bourg-a',faction:'hommes-rats',id:'souterrain:essai',succes:true});
assert.ok(sim.events.some(e=>e.type==='raid_reussi'&&e.souterrain));assert.equal(sim.sectors[0].garrison,12);
const eco=createEconomy({nom:'Test',width:1,height:1,cell_m:1,terrain:['plain'],settlements:[{id:'bourg-a',name:'Bourg A',rank:3,x:0,y:0,pop:400,suitability:{ag:.5,fo:.4,ro:.2}}]},{noeuds:[{id:'bourg-a',agglomeration:'bourg-a',position:[0,0,0]}],troncons:[]});eco.lastRaidDay=0;
raidsRurauxEtUrbains(sim,eco,()=>({id:0}));assert.equal(eco.settlements[0].damage,.045);eco.lastRaidDay=0;raidsRurauxEtUrbains(sim,eco,()=>({id:0}));assert.equal(eco.settlements[0].damage,.045);assert.deepEqual(validate(eco),[]);
// Dialogue local du guet, sans fuite de carte stratégique.
const {collectDialogueFacts}=await import('../src/dialogue-registre.js');await import('../src/dialogue-contenu.js');
w.nodes[c.id].alerte=w.day;const local={placeId:c.id,day:w.day,npc:{citeSouterraine:c.id},war:w};
assert.ok(collectDialogueFacts(local,'garnison').some(f=>f.detail.includes('combats récents')||f.detail.includes('assiégé')));
assert.ok(!collectDialogueFacts({placeId:'bourg-a',day:w.day,npc:{},war:w},'garnison').some(f=>f.detail.includes('combats récents')));
console.log(JSON.stringify({initial,final:total(w),bilan:w.bilan,msParJour:Math.round(ms/365*100)/100,scenes,portals,monsters,guards,incursionsTest:inc.length,octets:JSON.stringify(w).length},null,2));

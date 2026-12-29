import assert from 'node:assert/strict';
import { DB, registerExtension } from '../src/registry.js';
import { initProvince, resolveZone, zoneOf } from '../src/province.js';
import { initRivers } from '../src/rivers.js';
import { initPopulations, sectorAt } from '../src/populations.js';
import { actualiserEconomie, economieState } from '../src/economie-province.js';
import { makeDialogueContext, advanceProvinceNews } from '../src/dialogue-province.js';
import { stateOf, begin, answer, availableFact, getMemory } from '../src/dialogues.js';
import base from '../content/base.js';
import localites from '../content/stirland-localites.js';
import rivieres from '../content/stirland-rivieres.js';
registerExtension(base);initRivers(rivieres);initProvince(localites);console.log('Province : '+DB.province.list.length+' lieux.');
const here=DB.province.list.find(p=>p.id==='leicheberg');assert.ok(here);
const zone=resolveZone(zoneOf(here)),npc=Object.values(DB.zones).flatMap(z=>z.npcs||[]).find(n=>n.id==='greta')||Object.values(DB.zones).flatMap(z=>z.npcs||[]).find(n=>n.role==='merchant');assert.ok(npc);
const sim=initPopulations(null,{learn:false});actualiserEconomie();console.log('Économie : '+economieState().settlements.length+' marchés.');
sim.day0=0;
const q=sectorAt(here.gx,here.gz);sim.events.push({jour:sim.day,type:'raid_reussi',secteur:q.id,faction:'gobelins',id:'essai-dialogue'});
const market=economieState().settlements.find(t=>t.id===here.id);market.foodCoverage=.5;market.shortageDays=2;
advanceProvinceNews();
const ctx=makeDialogueContext({time:600,zone:{id:zoneOf(here)}},{here:()=>here,DB,seasonDialogue:()=> 'automne'},npc);
assert.ok(ctx.shortage);assert.ok(ctx.facts.some(f=>f.topic==='commerce'&&f.detail.includes('vivres')));assert.ok(sim.dialogueNews&&Object.keys(sim.dialogueNews.records).some(id=>id.includes('essai-dialogue')));
const report=Object.values(sim.dialogueNews.records).find(r=>r.fact.id.includes('essai-dialogue'));
const seed=DB.province.list.find(p=>Object.hasOwn(report.at,p.id));assert.ok(seed);
const seeded=makeDialogueContext({time:600,zone:{id:zoneOf(seed)}},{here:()=>seed,DB},npc,'rumeurs');assert.ok(seeded.facts.some(f=>f.id.includes('essai-dialogue')));
const s=stateOf({});begin(s,npc,ctx);assert.ok(availableFact(getMemory(s,npc,ctx).m,npc,ctx,'commerce'));
const response=answer(s,npc,ctx,'commerce');console.log(JSON.stringify({localite:here.name,pnj:npc.name,faits:ctx.facts.length,action:response.action,reponse:response.text,penurie:ctx.shortage},null,2));
const {dialogueErrors}=await import('../src/dialogue-registre.js');
const {produceOf,coachLines,boatLines,gamePop}=await import('../src/province.js');
const read=(topic,place=here)=>makeDialogueContext({time:600,zone:{id:zoneOf(place)}},{here:()=>place,DB,seasonDialogue:()=> 'automne'},npc,topic).facts.filter(f=>f.topic===topic);
market.damage=.35;
assert.ok(read('reconstruction').some(f=>f.detail.includes('réparations')&&f.news));
assert.ok(read('refugies').some(f=>f.detail.includes('blessés')));
assert.ok(read('production').some(f=>f.detail.includes(produceOf(here))));
assert.ok(read('localite').some(f=>f.detail.includes(String(gamePop(here)))));
assert.ok(read('traditions').length);
const station=DB.province.list.find(p=>coachLines(p).length);
assert.ok(station);
assert.ok(read('diligence',station).some(f=>f.detail.includes(coachLines(station)[0].to.name)));
const port=DB.province.ports.find(p=>boatLines(p).length);
assert.ok(port);
assert.ok(read('navigation',port).some(f=>f.detail.includes(boatLines(port)[0].to.name)));
assert.deepEqual(dialogueErrors(),[]);
console.log('V2 : reconstruction, blessés, production, population, magie, diligence et bateau vérifiés ; aucune erreur de fournisseur.');

// Horizon réel : mêmes lieux et mêmes voies, hardiesse et métiers différents.
const cautious={id:'essai-horizon-c',name:'Hans',title:'Fermier',role:'villager',hardiesse:0};
const bold={...cautious,id:'essai-horizon-h',hardiesse:1};
const expert={...bold,id:'essai-horizon-m',title:'Marchand'};
const readH=n=>makeDialogueContext({time:600,zone:{id:zoneOf(here)}},{here:()=>here,DB},n,'orientation').facts.filter(f=>f.topic==='orientation');
const hc=readH(cautious),hh=readH(bold),hm=readH(expert);
assert.ok(hh.length>=hc.length&&hm.length>=hh.length);
assert.ok(hm.length&&hm.every(f=>DB.province.byId[f.mapHint.id]));
console.log(JSON.stringify({horizonLeicheberg:{prudent:hc.length,audacieux:hh.length,marchand:hm.length}},null,2));

// Vérifie le courrier sur le vrai graphe, avec des jours et événements de test
// isolés (on n'avance pas le simulateur militaire réel dans cet essai).
const {advanceNews,localNews}=await import('../src/dialogue-nouvelles.js');
const {saveState,loadState}=await import('../src/strategie/monde.js');
const places=DB.province.list.filter(p=>!p.gate).map(p=>({id:p.id,name:p.name,pop:p.pop,sector:sectorAt(p.gx,p.gz)?.id}));
const edge=economieState().edges.find(e=>e.a===seed.id||e.b===seed.id);assert.ok(edge);
const before=JSON.stringify(sim.dialogueNews);const restored=loadState(saveState(sim));assert.equal(JSON.stringify(restored.dialogueNews),before);
const model={day:0,day0:0,sectors:sim.sectors,events:[{jour:0,secteur:sectorAt(seed.gx,seed.gz).id,type:'raid_reussi',faction:'gobelins',id:'essai-distance'}],economie:{day:0,events:[],edges:economieState().edges}};
let n=0,elapsed=0,peakBytes=0,peakPlaces=0;
for(let d=0;d<60;d++){
 model.day=model.economie.day=d;
 if(d>0){const origin=places[d*13%places.length];model.events.push({jour:d,secteur:origin.sector,type:'raid_reussi',faction:'brigands',id:'essai-'+d});}
 const started=performance.now();advanceNews(model,d,places);elapsed+=performance.now()-started;
 for(const r of Object.values(model.dialogueNews.records)){
  assert.ok(Object.keys(r.at).length+r.transit.length<=40);
  peakPlaces=Math.max(peakPlaces,Object.keys(r.at).length);
  n=Math.max(n,...Object.values(r.at).map(a=>a.hops));
 }
 assert.ok(Object.keys(model.dialogueNews.records).length<=120);
 peakBytes=Math.max(peakBytes,Buffer.byteLength(JSON.stringify(model.dialogueNews)));
}
assert.ok(n>=1,'aucun vrai tronçon parcouru');
console.log(JSON.stringify({joursCourrier:60,troncons:economieState().edges.length,plusLongRelais:n,arrivees:model.dialogueNews.stats.arrivals,picLocalitesParNouvelle:peakPlaces,msParJour:+(elapsed/60).toFixed(2),picOctets:peakBytes,sauvegardeProvince:true},null,2));

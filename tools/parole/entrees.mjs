// Entrées d'entraînement : de vraies réponses du moteur de dialogue, pour de vrais habitants de la province.
// node tools/parole/entrees.mjs [lieux] [sortie.json] [graine]
const i=(p)=>import('../../'+p);
const {DB,registerExtension}=await i('src/registry.js'),{initProvince,resolveZone,zoneOf}=await i('src/province.js'),{initRivers}=await i('src/rivers.js'),{initPopulations,sectorAt}=await i('src/populations.js'),{actualiserEconomie,economieState}=await i('src/economie-province.js');
const D=await i('src/dialogues.js'),{makeDialogueContext,advanceProvinceNews}=await i('src/dialogue-province.js'),{choixDialogue}=await i('src/dialogue-choix.js');
registerExtension((await i('content/base.js')).default);initRivers((await i('content/stirland-rivieres.js')).default);initProvince((await i('content/stirland-localites.js')).default);
const sim=initPopulations(null,{learn:false});actualiserEconomie();sim.day0=0;
let seed=+(process.argv[4]||7);const rnd=()=>((seed=Math.imul(seed^seed>>>15,2246822507)+0x6d2b79f5>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
// Des événements réels injectés, comme dans les tests de la province : raids, pénuries, dégâts
const F=['gobelins','orques','brigands','hommes_betes','morts_vivants','hommes_rats'],T=['raid_reussi','raid_repousse','horde_formee','affrontement','camp_detruit','escarmouche','mobilisation_empire'];
for(let k=0;k<260;k++)sim.events.push({jour:sim.day-Math.floor(rnd()*8),type:pick(T),secteur:Math.floor(rnd()*sim.sectors.length),faction:pick(F),id:'ent'+k});
for(const t of economieState().settlements)if(rnd()<.3){t.foodCoverage=.4+rnd()*.4;t.shortageDays=1+Math.floor(rnd()*9);}else if(rnd()<.15)t.damage=.1+rnd()*.3;
advanceProvinceNews();
// banc (5e argument) : lieux réservés à l'évaluation et questions écrites à la main pour l'audit, jamais apprises
const banc=process.argv[5]==='banc',{lieuxPour}=await import('./reserve.mjs'),fs=await import('node:fs');
const Q=banc?(()=>{const q={};for(const f of ['comprehension.json','comprehension-2.json'])for(const [t,s] of JSON.parse(fs.readFileSync(new URL('./audit/'+f,import.meta.url),'utf8')))for(const k of String(s).split(','))(q[k==='null'?'_libre':k]??=[]).push(t);return q;})():JSON.parse(fs.readFileSync(new URL('./questions.json',import.meta.url),'utf8'));
const SAISONS=['printemps','été','automne','hiver'],METEO=['pluie','ciel couvert','beau temps','brouillard','vent froid','neige'],FETES=[null,null,null,{name:'la fête de Sigmar'},{name:'la nuit des Mystères'},{name:'le jour de Taal'}];
const out=[],L=lieuxPour(DB.province.list.filter(p=>!p.gate),banc);
for(const p of L.sort(()=>rnd()-.5).slice(0,+process.argv[2]||220)){
 let N;try{resolveZone(zoneOf(p));N=(DB.zones[zoneOf(p)]?.npcs||[]).filter(n=>n.name);}catch(e){continue;}
 const flags={},st=D.stateOf(flags),day=Math.floor(rnd()*6);
 for(const npc of N.sort(()=>rnd()-.5).slice(0,7)){
  const fete=pick(FETES),api={here:()=>p,DB,seasonDialogue:()=>pick(SAISONS),weatherDialogue:()=>pick(METEO),festival:()=>fete,nextFestival:()=>null};
  const G={time:day*1440+(6+Math.floor(rnd()*15))*60,zone:{id:zoneOf(p)},flags};
  let ctx;try{ctx=makeDialogueContext(G,api,npc,'quotidien');}catch(e){continue;}
  const s=D.begin(st,npc,ctx),m=s.m;if(rnd()<.3)m.visits=2+Math.floor(rnd()*3);if(rnd()<.15)m.affinity=.3+rnd()*.4;
  const sujets=D.topicsFor(npc,m).map(([id])=>id).filter(id=>Q[id]&&id!=='aide');
  for(const topic of [...sujets.sort(()=>rnd()-.5).slice(0,3),...(rnd()<.35?['_libre']:[])]){
   const question=pick(Q[topic]);let c,r;
   try{c=makeDialogueContext(G,api,npc,topic==='_libre'?null:topic);r=topic==='_libre'?{action:'inconnu',text:'« »'}:D.answer(st,npc,c,topic);}catch(e){continue;}
   if(!r?.text)continue;
   out.push({npc:{name:npc.name,title:npc.title,role:npc.role,age:npc.age,race:npc.race,id:npc.id,fonction:npc.fonction,metier:npc.metier,job:npc.job},memoire:{visits:m.visits,affinity:m.affinity},ctx:{placeName:c.placeName,festival:c.festival},question,reponse:{action:r.action,text:r.text},topic});
  }
 }
}
(await import('node:fs')).writeFileSync(process.argv[3]||'entrees.json',JSON.stringify(out));
const by={};for(const o of out)by[o.reponse.action]=(by[o.reponse.action]||0)+1;console.log(out.length,by,new Set(out.map(o=>o.reponse.text)).size+' réponses distinctes');

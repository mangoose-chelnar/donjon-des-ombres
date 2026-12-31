// Réseau de voisinage stable, dérivé des habitants présents dans le registre.
// Les échanges locaux sont différés d'un jour, limités et attribués à un témoin.
const MAX_TOWNS=100, MAX_REPORTS=16;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function h(s){let x=2166136261;for(const c of String(s)){x^=c.charCodeAt(0);x=Math.imul(x,16777619);}return(x>>>0)/4294967296;}
const stable=n=>n?.id&&n.name&&n.role!=='traveller';
function pair(a,b){return [a.id,b.id].sort().join('|');}
export function contactsOf(npc,roster){
 if(!stable(npc))return [];
 npc=roster.find(n=>n.id===npc.id);if(!npc)return [];
 return roster.filter(n=>stable(n)&&!n.absent&&n.id!==npc.id).map(n=>{
  const same=!!npc.title&&norm(npc.title)===norm(n.title);
  const close=Number.isFinite(npc.x)&&Number.isFinite(npc.z)&&Number.isFinite(n.x)&&Number.isFinite(n.z)&&Math.hypot(npc.x-n.x,npc.z-n.z)<28;
  const fam=!!npc.foyer&&npc.foyer.id===n.foyer?.id; // même foyer : le lien le plus fort, et les nouvelles circulent à table
  const score=(fam?.9:0)+(same?.48:0)+(close?.32:0)+h(pair(npc,n))*.45;
  return {id:n.id,name:n.name,title:n.title,kind:fam?'famille':same?'collègue':close?'voisin':'connaissance',strength:Math.min(1,score)};
 }).filter(c=>c.strength>=.28).sort((a,b)=>b.strength-a.strength||a.id.localeCompare(b.id)).slice(0,5);
}
function town(state,ctx,write=false){
 if(!state||!ctx.placeId||!ctx.roster?.length)return null;
 if(!state.social&&write)state.social={v:1,towns:{}};
 const towns=state.social?.towns;if(!towns)return null;
 let t=towns[ctx.placeId];
 if(write){
  if(!t)t=towns[ctx.placeId]={last:ctx.day,reports:[]};
  t.last=Math.max(t.last,ctx.day);t.reports=t.reports.filter(r=>ctx.day-r.day<=r.ttl);
  const keys=Object.keys(towns).sort((a,b)=>towns[b].last-towns[a].last||a.localeCompare(b));
  for(const k of keys.slice(MAX_TOWNS))if(k!==ctx.placeId)delete towns[k];
  if(Object.keys(towns).length>MAX_TOWNS)delete towns[keys.findLast(k=>k!==ctx.placeId)];
 }
 return t;
}
function record(state,npc,ctx,report){
 if(!stable(npc)||!ctx.roster?.some(n=>n.id===npc.id))return;
 const t=town(state,ctx,true);if(!t||t.reports.some(r=>r.id===report.id&&r.from===npc.id))return;
 t.reports.push({...report,from:npc.id,name:npc.name,day:ctx.day});
 if(t.reports.length>MAX_REPORTS){const i=t.reports.findIndex(r=>r.type==='news');t.reports.splice(i<0?0:i,1);}
}
export function recordAid(state,npc,ctx,service='ration'){
 record(state,npc,ctx,{id:'aide:'+npc.id+':'+ctx.day,type:'aid',service,ttl:14});
}
// Une nouvelle apprise peut être répétée à ses contacts, jamais un fait secret,
// ni une rumeur déjà transportée par le réseau de voisinage.
export function recordConversation(state,npc,ctx,fact){
 if(!fact?.news||(fact.secret??0)>.3||fact.socialRelay||fact.quality<.45||fact.day>ctx.day||ctx.day-fact.day>=fact.ttl)return;
 record(state,npc,ctx,{id:fact.id,type:'news',ttl:Math.min(5,fact.ttl-(ctx.day-fact.day)),fact:{...fact}});
}
export function socialFacts(state,npc,ctx){
 const contacts=contactsOf(npc,ctx.roster||[]),byId=new Map(contacts.map(c=>[c.id,c])),out=[];
 if(contacts.length){
  const c=contacts[0];out.push({id:'social:contact:'+npc.id+':'+c.id,topic:'relations_locales',day:ctx.day,quality:.94,ttl:20,source:'relations personnelles',hops:0,secret:.15,detail:'Je connais '+c.name+(c.title?', '+c.title:'')+'. C’est '+(c.kind==='famille'?'quelqu’un de ma maison':c.kind==='collègue'?'une personne de mon métier':c.kind==='voisin'?'quelqu’un du voisinage':'une connaissance')+'.',short:'Je connais '+c.name+'.'});
 }
 const t=town(state,ctx);if(!t)return out;
 for(const r of t.reports){
  const c=byId.get(r.from);
  if(!c||r.day>=ctx.day||ctx.day-r.day>r.ttl)continue;
  if(r.type==='aid'){
   out.push({id:r.id,topic:'reputation_locale',day:r.day,quality:.75*c.strength+.15,ttl:14,hops:1,news:false,source:r.name,secret:.1,detail:r.name+' a parlé de votre aide. '+(r.service==='prime'?'Vous avez rempli sa prime de chasse.':'Vous lui avez apporté une ration.'),short:r.name+' a apprécié votre aide.',socialRelay:true});
  }else if(r.fact&&ctx.day-r.fact.day<=r.fact.ttl){
   const f=r.fact;out.push({...f,hops:Math.min(10,(f.hops||0)+1),quality:f.quality*(.65+.2*c.strength),source:r.name+' (conversation)',socialRelay:true});
  }
 }
 return out;
}

// Le courrier alimente les conversations des habitants connus, même si le
// joueur ne parle à personne. Un budget de deux nouvelles/jour/bourg.
export function seedLocalConversations(state,ctx,facts,skillFor){
 const roster=(ctx.roster||[]).filter(stable);
 if(roster.length<2)return;
 for(const f of facts.filter(f=>f.news&&(f.secret??0)<=.3).slice(0,2)){
  const possible=roster.map(n=>({n,skill:skillFor(n,f.topic)})).filter(x=>x.skill>=.48);
  possible.sort((a,b)=>(b.skill+h(b.n.id+'|'+f.id+'|'+ctx.day)*.25)-(a.skill+h(a.n.id+'|'+f.id+'|'+ctx.day)*.25));
  const speaker=possible.find(x=>contactsOf(x.n,roster).length);
  if(speaker)recordConversation(state,speaker.n,ctx,{...f,quality:f.quality*(.45+.55*speaker.skill)});
 }
}

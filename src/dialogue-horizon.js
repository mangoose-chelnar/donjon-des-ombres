import { METIERS } from './metiers.js';
// Carte mentale : connaissance probable, pas simulation de voyages inventés.
// Les distances sont en km de jeu. Un trajet connu suit un graphe réel.
const RANGE={mendiant:3,artisan:8,paysan:10,forestier:32,aubergiste:40,garde:25,pretre:50,marchand:100,batelier:150,voyageur:120,notable:80,erudit:100,habitant:6,herboriste:30,cartographe:200,chirurgien:25};
const bearing=(a,b)=>['est','sud-est','sud','sud-ouest','ouest','nord-ouest','nord','nord-est'][(Math.round(Math.atan2(b.gz-a.gz,b.gx-a.gx)*4/Math.PI)+8)%8];
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function stableNumber(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0)/4294967296;}
export function hardiesse(npc){
 const n=Number(npc.hardiesse);
 return Number.isFinite(n)&&npc.hardiesse!=null?Math.max(0,Math.min(1,n)):stableNumber((npc.id||npc.name)+':hardiesse');
}
export function horizon(npc,role){
 const h=hardiesse(npc),factor=h<.15?.4:h<.35?.7:h<.65?1:h<.85?1.4:h<.96?1.8:2.5;
 const title=norm(npc.title),base=/berger/.test(title)?20:/veteran/.test(title)?100:/explorateur/.test(title)?200:/bucheron/.test(title)?25:/chasseur/.test(title)?40:(RANGE[role]||6),km0=METIERS[npc.fonction]?.km; // l'horizon propre à la fonction, quand elle en a un
 if(km0)return {hardiesse:h,factor,km:km0*factor,trait:h<.15?'craintif':h<.35?'timoré':h<.65?'ordinaire':h<.85?'courageux':h<.96?'audacieux':'téméraire'};
 return {hardiesse:h,factor,km:base*factor,trait:h<.15?'craintif':h<.35?'timoré':h<.65?'ordinaire':h<.85?'courageux':h<.96?'audacieux':'téméraire'};
}
function cost(e,role){
 if(e.water)return role==='batelier'?e.km*.55:Infinity;
 const grade=e.grade||1,road=['marchand','voyageur','garde','notable','aubergiste'].includes(role);
 if(role==='batelier')return e.km*2.7;
 if(['forestier','herboriste'].includes(role))return e.km*(grade>=3?1.35:.8);
 return e.km*(road?(grade>=3?.78:1.55):1);
}
export function mentalMap(npc,role,here,places,edges){
 const profile=horizon(npc,role),ids=new Map(places.map(p=>[p.id,p]));
 if(!here||!ids.has(here.id))return {...profile,known:[]};
 const adj=new Map(),add=(a,b,e)=>{if(!adj.has(a))adj.set(a,[]);adj.get(a).push({to:b,...e});};
 for(const e of edges){if(!ids.has(e.a)||!ids.has(e.b)||!Number.isFinite(e.km)||e.km<=0)continue;const w=cost(e,role);if(!Number.isFinite(w))continue;add(e.a,e.b,{...e,w});add(e.b,e.a,{...e,w});}
 const best=new Map([[here.id,{cost:0,km:0,path:[here.id]}]]),done=new Set(),pending=[here.id];
 while(pending.length){
  pending.sort((a,b)=>best.get(b).cost-best.get(a).cost);const id=pending.pop();if(done.has(id))continue;done.add(id);const cur=best.get(id);
  for(const e of adj.get(id)||[]){const total=cur.cost+e.w;if(total>profile.km||total>=(best.get(e.to)?.cost??Infinity))continue;best.set(e.to,{cost:total,km:cur.km+e.km,path:[...cur.path,e.to]});pending.push(e.to);}
 }
 const known=[];
 for(const [id,r] of best){
  const p=ids.get(id);if(id===here.id){known.push({...r,id,name:p.name,level:npc.role==='traveller'?2:5,provenance:'lieu de rencontre'});continue;}
  const ratio=r.cost/profile.km,personal=stableNumber((npc.id||npc.name)+'|'+id);
  // Les métiers de passage connaissent davantage les noms que les itinéraires.
  const level=ratio<.34&&personal<.7&&role!=='aubergiste'?3:ratio<.74?2:1;
  known.push({...r,id,name:p.name,level,direction:bearing(here,p),provenance:level===3?'itinéraire familier':role==='aubergiste'?'récits de voyageurs':'connaissance des environs'});
 }
 // Seuls les déplacements explicitement fournis par le jeu justifient un niveau visité.
 for(const [id,level] of [[npc.travelFrom,4],[npc.travelTo,2]]){
  if(!ids.has(id))continue;const p=ids.get(id),v=known.find(k=>k.id===id);
  const km=Math.hypot((p.gx||0)-(here.gx||0),(p.gz||0)-(here.gz||0))/1000;
  if(v){v.level=Math.max(v.level,level);v.provenance=level===4?'départ du voyage':'destination annoncée';}
  else known.push({id,name:p.name,level,km,cost:km,path:[],direction:bearing(here,p),provenance:level===4?'départ du voyage':'destination annoncée'});
 }
 return {...profile,known:known.sort((a,b)=>b.level-a.level||a.cost-b.cost||a.id.localeCompare(b.id))};
}
export function orientationFacts(map,here,npc,day){
 if(!here)return [];
 const candidates=map.known.filter(k=>k.id!==here.id).slice(0,12);
 return candidates.map(k=>{
  const km=Math.max(1,Math.round(k.km)),known=k.level>=3;
  const detail=known?(k.provenance==='départ du voyage'?'Je viens de '+k.name+'.':'Je connais le chemin vers '+k.name+', environ '+km+' km.'):'On m’a parlé de '+k.name+(k.direction?', vers le '+k.direction:'')+'. Je ne saurais garantir le chemin.';
  return {key:k.id,topic:'orientation',detail,short:known?'Le chemin vers '+k.name+' m’est familier.':'On parle de '+k.name+'.',quality:known?.95:k.level===2?.76:.59,ttl:45,source:k.provenance,hops:known?0:1,secret:.08,mapHint:{id:k.id,level:Math.min(3,k.level),radius:known?0:Math.max(1000,Math.min(8000,km*250))}};
 });
}

import {siteRural} from './sites-ruraux.js';
// Courrier et bouche-à-oreille provinciaux. Etat sérialisable dans la province.
// Les porteurs sont abstraits : ils empruntent les vrais tronçons, pas des PNJ visibles.
const FACTION={hommes_rats:'hommes-rats',orques:'orques',gobelins:'gobelins',brigands:'brigands',hommes_betes:'hommes-bêtes',morts_vivants:'morts-vivants',empire:'soldats impériaux'};
const EVENT={raid_reussi:'un raid a ravagé les environs',raid_repousse:'une attaque a été repoussée',horde_formee:'une bande armée s’est rassemblée',mobilisation_empire:'un détachement impérial a été levé',affrontement:'un affrontement a eu lieu',camp_detruit:'un campement hostile a été détruit',escarmouche:'une patrouille a connu une escarmouche',camp_evacue:'un campement hostile a été évacué'};
const LIMIT=120, MAX_PLACES=40, MAX_HOPS=4, SPEED=22000;
const upper=s=>s[0].toUpperCase()+s.slice(1);
export function militaryFact(e,sector,day0){
 if(!EVENT[e.type])return null;
 const target=e.localite&&sector?.settlements?.find(t=>t.id===e.localite)?.nom,place=sector?.settlements?.[0]?.nom;
 const rural=siteRural(e.rural),text=upper(EVENT[e.type])+(rural?' au site '+rural.name:target?' à '+target:place?' dans le canton de '+place:' dans les terres sauvages');
 return {id:'evt:'+e.jour+':'+e.secteur+':'+e.type+':'+(e.id||e.faction||''),topic:'securite',day:day0+e.jour,news:true,hops:0,quality:.94,source:'signalement du canton',ttl:18,secret:e.type==='mobilisation_empire'?.38:.12,urgency:e.type==='raid_reussi'?.9:.55,detail:text+(FACTION[e.faction]?' ; il est question de '+FACTION[e.faction]:'')+'.',short:text+'.',distorted:'Certains disent que tout le canton serait en danger. '+text+'.'};
}
function economicFact(e,place,day0){
 if(e.type!=='penurie'||!place)return null;
 return {id:'eco:'+e.jour+':'+e.type+':'+e.localite,topic:'commerce',day:day0+e.jour,news:true,hops:0,quality:.9,source:'nouvelles du marché',ttl:10,secret:.08,urgency:.68,detail:'Le marché de '+place.name+' manque de vivres.',short:'On signale une pénurie à '+place.name+'.'};
}
const count=o=>Object.keys(o).length;
function insert(s,f,origins,today){
 if(!f||!origins.length||s.records[f.id]||f.day>today||f.day<today-2)return;
 const at=Object.fromEntries(origins.slice(0,6).map(id=>[id,{day:today,hops:0,quality:f.quality,via:null}]));
 s.records[f.id]={fact:f,at,transit:[]};
}
// Un instantané journalier : les nouvelles partent après les arrivées du jour,
// jamais de deux bonds instantanés ; une fermeture réelle retarde le porteur.
// Qui porte une nouvelle sur un tronçon, ce jour-là : un convoi marchand qui l'emprunte, une patrouille qui fait ce
// trajet (affaires de sécurité), le messager d'un relais à l'autre (nouvelles urgentes), sinon des voyageurs — qui ne
// passent pas tous les jours. Pas de diffusion uniforme : sans porteur, la nouvelle attend.
export const PORTEURS={marchands:{nom:'des marchands de passage',vitesse:1,qualite:.92},patrouille:{nom:'la patrouille',vitesse:1.3,qualite:.97},messager:{nom:'le messager du relais',vitesse:2,qualite:.95},voyageurs:{nom:'des voyageurs',vitesse:1,qualite:.86}};
const h01=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
export function porteurDe(f,e,from,to,ctx){
 if(ctx.convois.has(e.id))return 'marchands';
 if(f.topic==='securite'&&ctx.patrouilles.has(from+'>'+to))return 'patrouille';
 if((f.urgency??0)>=.7&&ctx.relais.has(from)&&ctx.relais.has(to))return 'messager';
 const pop=Math.max(ctx.pop.get(from)||0,ctx.pop.get(to)||0),p=pop>=800?.9:pop>=250?.7:pop>=80?.5:.3; // les petits chemins voient peu de monde
 return h01(f.id+':'+e.id+':'+ctx.jour)<p?'voyageurs':null;
}
export function advanceNews(sim,day,places,extra=[]){
 if(!sim||!Number.isInteger(day))return null;
 let s=sim.dialogueNews;
 if(!s||s.v!==1||!s.records||!Number.isInteger(s.day))s=sim.dialogueNews={v:1,day:day-1,records:{},stats:{arrivals:0,sent:0}};
 if(day<=s.day)return s;
 const nodes=new Map(places.map(p=>[p.id,p])),bySector=new Map(),edges=new Map(),adj=new Map();
 for(const p of places){if(!bySector.has(p.sector))bySector.set(p.sector,[]);bySector.get(p.sector).push(p);}
 for(const list of bySector.values())list.sort((a,b)=>(b.pop||0)-(a.pop||0)||a.id.localeCompare(b.id));
 for(const e of sim.economie?.edges||[]){
  if(!nodes.has(e.a)||!nodes.has(e.b))continue;
  edges.set(e.id,e);
  for(const [a,b] of [[e.a,e.b],[e.b,e.a]]){if(!adj.has(a))adj.set(a,[]);adj.get(a).push({to:b,e});}
 }
 const day0=sim.day0??(day-sim.day);
 const byName=new Map(places.map(p=>[p.name,p.id]));
 const porteurs={jour:day,convois:new Set((sim.economie?.convoys||[]).filter(c=>c.status==='route').flatMap(c=>(c.path||[]).map(x=>x.id))),
  patrouilles:new Set((sim.patrols||[]).filter(q=>byName.has(q.de)&&byName.has(q.vers)).flatMap(q=>[byName.get(q.de)+'>'+byName.get(q.vers),byName.get(q.vers)+'>'+byName.get(q.de)])),
  relais:new Set(places.filter(p=>p.relay).map(p=>p.id)),pop:new Map(places.map(p=>[p.id,p.pop||0]))};
 const closed=e=>e.closedUntil>(sim.economie?.day??sim.day);
 // Une seule étape historique à la fois ; si un ancien fichier a pris beaucoup
 // de retard, pas de reconstitution de routes/risques historiques inconnus.
 const today=day;s.day=today;
 for(const [id,r] of Object.entries(s.records))if(today-r.fact.day>r.fact.ttl)delete s.records[id];
 for(const e of [...(sim.events||[])].sort((a,b)=>a.jour-b.jour)){
  const f=militaryFact(e,sim.sectors[e.secteur],day0);
  insert(s,f,e.localite&&nodes.has(e.localite)?[e.localite]:(bySector.get(e.secteur)||[]).map(p=>p.id),today);
 }
 const shortages=(sim.economie?.events||[]).filter(e=>e.type==='penurie'&&day0+e.jour>=today-2).slice(-20);
 for(const e of shortages)insert(s,economicFact(e,nodes.get(e.localite),day0),nodes.has(e.localite)?[e.localite]:[],today);
 // Faits apportés par d'autres gestionnaires (actes de la compagnie…), partis de leur lieu d'origine
 for(const x of extra)if(x?.fact&&x.lieu&&nodes.has(x.lieu))insert(s,x.fact,[x.lieu],today);
 // Limite dure : les faits les plus récents et urgents sont conservés.
 const ids=Object.keys(s.records).sort((a,b)=>s.records[b].fact.day-s.records[a].fact.day||s.records[b].fact.urgency-s.records[a].fact.urgency||a.localeCompare(b));
 for(const id of ids.slice(LIMIT))delete s.records[id];
 for(const r of Object.values(s.records)){
  const waiting=[];
  for(const t of r.transit){
   if(r.at[t.to]||count(r.at)>=MAX_PLACES)continue;
   const e=edges.get(t.edge);if(!e)continue;
   if(closed(e)){t.due=Math.max(t.due,today+1);waiting.push(t);continue;}
   if(t.due>today){waiting.push(t);continue;}
   r.at[t.to]={day:today,hops:t.hops,quality:t.quality,via:t.from,porteur:t.porteur||null};s.stats.arrivals++;
  }
  r.transit=waiting;
  const occupied=new Set([...Object.keys(r.at),...waiting.map(t=>t.to)]);
  for(const [from,a] of Object.entries(r.at)){
   if(a.hops>=MAX_HOPS||a.quality<.38)continue;
   for(const {to,e} of adj.get(from)||[]){
    if(occupied.size>=MAX_PLACES||occupied.has(to)||closed(e))continue;
    const porteur=porteurDe(r.fact,e,from,to,porteurs);if(!porteur)continue; // personne ne fait ce chemin aujourd'hui
    const P=PORTEURS[porteur],risk=Math.max(0,Math.min(.95,(e.risk||0)+(e.manualRisk||0)));
    const duration=Math.max(1,Math.ceil(e.length/(SPEED*P.vitesse)*(1+risk)));
    const quality=Math.max(0,a.quality*(.86-risk*.16)*(P.qualite/.86));
    if(quality<.26||today+duration-r.fact.day>r.fact.ttl)continue;
    r.transit.push({from,to,edge:e.id,due:today+duration,hops:a.hops+1,quality,porteur});
    occupied.add(to);s.stats.sent++;
   }
  }
 }
 return s;
}
export function localNews(sim,placeId,day,places){
 const s=sim?.dialogueNews;if(!s)return [];
 const names=new Map(places.map(p=>[p.id,p.name]));
 const out=[];
 for(const r of Object.values(s.records)){
  const a=r.at[placeId],f=r.fact;
  if(!a||a.day>day||f.day>day||day-f.day>f.ttl)continue;
  out.push({...f,quality:a.quality,hops:a.hops,porteur:a.porteur||null,source:a.via?(a.porteur?PORTEURS[a.porteur].nom+', venus de ':'voyageurs et relais de ')+(names.get(a.via)||'la route'):f.source});
 }
 return out.sort((a,b)=>b.day-a.day||b.quality-a.quality).slice(0,12);
}

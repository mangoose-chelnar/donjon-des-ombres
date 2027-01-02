import {siteRural} from './sites-ruraux.js';
import {GOODS,enDisette} from './economie.js';
import {jourDialogue} from './enquetes.js';
// Courrier et bouche-à-oreille provinciaux. Etat sérialisable dans la province.
// Les porteurs sont abstraits : ils empruntent les vrais tronçons, pas des PNJ visibles.
export const FACTION={hommes_rats:'hommes-rats',orques:'orques',gobelins:'gobelins',brigands:'brigands',hommes_betes:'hommes-bêtes',morts_vivants:'morts-vivants',empire:'soldats impériaux'};
// La seule table des événements militaires racontés (dialogue-province.js la lit aussi)
export const EVENT={raid_reussi:'un raid a ravagé les environs',raid_repousse:'une attaque a été repoussée',horde_formee:'une bande armée s’est rassemblée',mobilisation_empire:'un détachement impérial a été levé',affrontement:'un affrontement a eu lieu',camp_detruit:'un campement hostile a été détruit',escarmouche:'une patrouille a connu une escarmouche',camp_evacue:'un campement hostile a été évacué'};
const LIMIT=120, MAX_PLACES=40, MAX_HOPS=4, SPEED=22000;
const upper=s=>s[0].toUpperCase()+s.slice(1);
export function militaryFact(e,sector,day0){
 if(!EVENT[e.type])return null;
 const target=e.localite&&sector?.settlements?.find(t=>t.id===e.localite)?.nom,place=sector?.settlements?.[0]?.nom;
 const rural=siteRural(e.rural),text=upper(EVENT[e.type])+(rural?' au site '+rural.name:target?' à '+target:place?' dans le canton de '+place:' dans les terres sauvages');
 return {id:'evt:'+e.jour+':'+e.secteur+':'+e.type+':'+(e.id||e.faction||''),topic:'securite',day:day0+e.jour,news:true,hops:0,quality:.94,source:'signalement du canton',ref:{type:'militaire',evt:e.type,bande:e.id??null,origine:e.origine??null},ttl:18,secret:e.type==='mobilisation_empire'?.38:.12,urgency:e.type==='raid_reussi'?.9:.55,detail:text+(FACTION[e.faction]?' ; il est question de '+FACTION[e.faction]:'')+'.',short:text+'.',distorted:'Certains disent que tout le canton serait en danger. '+text+'.'};
}
// Événements de l'économie racontés : ceux qu'elle enregistre déjà (economie.js, transport.js), rien d'autre.
// Pas de chiffre : la quantité reste dans l'économie. Les départs et livraisons ordinaires ne font pas une nouvelle.
const bienDe=k=>{const n=(GOODS[k]?.nom||k||'marchandises').toLowerCase();return (/^[aeiouéh]/.test(n)?'d’':'de ')+n;};
export const ECONOMIE_RACONTEE=['penurie','perte_convoi','convoi_bloque','convoi_pille','convoi_secouru','livraison','route_modifiee'];
export function economicFact(e,lieux,day0){
 const place=lieux.place,ab=lieux.route?' sur la route entre '+lieux.route[0].name+' et '+lieux.route[1].name:'',vers=place?' en route vers '+place.name:'',base={day:day0+e.jour,news:true,hops:0,quality:.9,ttl:10,secret:.08};
 const R=(x)=>({...base,ref:{type:'economie',evt:e.type,localite:e.localite??null,convoi:e.convoi??null,route:e.route??null},...x});
 if(e.type==='penurie'&&place)return R({id:'eco:'+e.jour+':'+e.type+':'+e.localite,topic:'commerce',source:'nouvelles du marché',urgency:.68,detail:'Le marché de '+place.name+' manque de vivres.',short:'On signale une pénurie à '+place.name+'.',fin:{disette:e.localite}});
 if(e.type==='perte_convoi'&&lieux.route)return R({id:'eco:'+e.jour+':'+e.type+':'+e.convoi,topic:'convois',source:'convoyeurs',urgency:.6,detail:'Un convoi '+bienDe(e.bien)+' a perdu une partie de sa cargaison'+ab+'.',short:'Un convoi a subi des pertes en chemin.'});
 if(e.type==='convoi_bloque'&&lieux.route)return R({id:'eco:'+e.jour+':'+e.type+':'+e.convoi,topic:'convois',source:'convoyeurs',urgency:.5,ttl:6,detail:'Un convoi est bloqué'+ab+'.',short:'Un convoi est bloqué en chemin.'});
 if(e.type==='convoi_pille'&&place)return R({id:'eco:'+e.jour+':'+e.type+':'+e.convoi,topic:'convois',source:'convoyeurs rentrés à pied',urgency:.8,detail:'Un convoi '+bienDe(e.bien)+vers+' a été pillé.',short:'Un convoi a été pillé en chemin.'});
 if(e.type==='convoi_secouru'&&place)return R({id:'eco:'+e.jour+':'+e.type+':'+e.convoi,topic:'convois',source:'voyageurs',urgency:.45,ttl:6,detail:'Un convoi '+bienDe(e.bien)+' attaqué'+vers+' a été dégagé.',short:'Un convoi attaqué a été dégagé.'});
 if(e.type==='livraison'&&place)return R({id:'eco:'+e.jour+':'+e.type+':'+e.convoi,topic:'convois',source:'nouvelles du marché',urgency:.3,ttl:5,detail:'Le convoi '+bienDe(e.bien)+' attendu à '+place.name+' est finalement arrivé.',short:'Un convoi attendu est arrivé.'});
 if(e.type==='route_modifiee'&&lieux.route&&e.fermeeJusqua>e.jour)return R({id:'eco:'+e.jour+':route_fermee:'+e.route,topic:'routes',source:'relais routiers',urgency:.6,detail:'La route entre '+lieux.route[0].name+' et '+lieux.route[1].name+' est fermée.',short:'Une route des environs est fermée.',fin:{route:e.route}});
 return null;
}
// La fin d'un événement est elle-même une nouvelle, partie du lieu où l'on constate la fin : elle voyage comme les
// autres, et celui qu'elle n'a pas atteint garde ce qu'il savait, daté. `fins` : les nouvelles qu'elle clôt.
// Événements ouverts : ce qu'il faut pour annoncer leur fin, même si leurs nouvelles ont expiré du réseau. Une entrée par
// épisode (clé tirée des identifiants existants : lieu en disette, tronçon fermé, convoi, bande) avec les identifiants des
// nouvelles qui en ont parlé ; elle part quand la fin est annoncée, ou par l'âge. Pas de copie des nouvelles elles-mêmes.
export const SUIVI_MAX=200, SUIVI_AGE=240;
export function clesSuivi(f){const R=f.ref||{},k=[];
 if(f.fin?.disette)k.push('disette:'+f.fin.disette);if(f.fin?.route)k.push('route:'+f.fin.route);
 if(R.type==='economie'&&R.convoi&&['convoi_bloque','perte_convoi'].includes(R.evt))k.push('convoi:'+R.convoi);
 if(R.type==='militaire'&&!['camp_detruit','camp_evacue'].includes(R.evt)){if(R.bande!=null)k.push('bande:'+R.bande);if(R.origine!=null)k.push('bande:'+R.origine);}
 return k;}
function suivre(s,f,today){for(const k of clesSuivi(f)){const e=s.suivis[k]??={ids:[],depuis:today,topic:f.topic,source:f.source,ttl:f.ttl,secret:f.secret??.08,ref:f.ref||null};if(!e.ids.includes(f.id))e.ids.push(f.id);e.vu=today;}}
function finDe(k,e,today,texte){return {id:'fin:'+k+':'+today,topic:e.topic,day:today,news:true,hops:0,quality:.9,source:e.source,ttl:e.ttl,secret:e.secret,urgency:.35,fins:[...e.ids],ref:{type:'fin',de:e.ref},...texte};}
// Ce qu'une fin clôt : l'épisode suivi (toutes ses nouvelles), que les nouvelles soient encore en circulation ou non
function clore(s,k){const e=s.suivis[k];delete s.suivis[k];return e;}
const count=o=>Object.keys(o).length;
function insert(s,f,origins,today){
 if(!f||!origins.length||s.records[f.id]||f.day>today||f.day<today-2)return;
 const at=Object.fromEntries(origins.slice(0,6).map(id=>[id,{day:today,hops:0,quality:f.quality,via:null}]));
 s.records[f.id]={fact:f,at,transit:[]};
 suivre(s,f,today);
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
 if(!s.suivis){s.suivis={};for(const r of Object.values(s.records))suivre(s,r.fact,s.day);} // partie antérieure : on reprend ce qui circule encore
 if(day<=s.day)return s;
 const nodes=new Map(places.map(p=>[p.id,p])),bySector=new Map(),edges=new Map(),adj=new Map();
 for(const p of places){if(!bySector.has(p.sector))bySector.set(p.sector,[]);bySector.get(p.sector).push(p);}
 for(const list of bySector.values())list.sort((a,b)=>(b.pop||0)-(a.pop||0)||a.id.localeCompare(b.id));
 for(const e of sim.economie?.edges||[]){
  if(!nodes.has(e.a)||!nodes.has(e.b))continue;
  edges.set(e.id,e);
  for(const [a,b] of [[e.a,e.b],[e.b,e.a]]){if(!adj.has(a))adj.set(a,[]);adj.get(a).push({to:b,e});}
 }
 const day0=jourDialogue(sim,day,0);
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
  // Un camp détruit ou évacué clôt ce qu'on disait de la bande qui en venait
  if(f&&['camp_detruit','camp_evacue'].includes(e.type)&&e.id!=null&&!s.records[f.id]){const x=clore(s,'bande:'+e.id);if(x){f.fins=[...x.ids];for(const id of x.ids)for(const [k,y] of Object.entries(s.suivis))if(y.ids.includes(id))delete s.suivis[k];}}
  insert(s,f,e.localite&&nodes.has(e.localite)?[e.localite]:(bySector.get(e.secteur)||[]).map(p=>p.id),today);
 }
 const eco=sim.economie,lieuxDe=e=>{const r=e.route&&edges.get(e.route);return {place:nodes.get(e.localite),route:r?[nodes.get(r.a),nodes.get(r.b)]:null};};
 const faits=(eco?.events||[]).filter(e=>ECONOMIE_RACONTEE.includes(e.type)&&day0+e.jour>=today-2).slice(-40);
 for(const e of faits){
  const L=lieuxDe(e),f=economicFact(e,L,day0);if(!f)continue;
  // Un convoi dégagé ou arrivé clôt ce qu'on disait de lui (bloqué, pertes) ; une livraison ordinaire n'est pas racontée
  if(['convoi_secouru','livraison','convoi_pille'].includes(e.type)&&!s.records[f.id]){const x=clore(s,'convoi:'+e.convoi);if(e.type!=='convoi_pille')f.fins=x?[...x.ids]:[];if(e.type==='livraison'&&!f.fins.length)continue;} // un pillage clôt aussi le suivi du convoi (il n'arrivera pas)
  insert(s,f,L.place?[L.place.id]:L.route?L.route.filter(Boolean).map(p=>p.id):[],today);
 }
 // Fins constatées sur place, pour chaque épisode suivi : la disette est finie, la route est rouverte (état des
 // gestionnaires, lu tel quel). La fin part du lieu concerné, même si les nouvelles du début ont expiré.
 for(const [k,e] of Object.entries(s.suivis)){
  if(k.startsWith('disette:')){const id=k.slice(8),t=eco?.settlements?.find(q=>q.id===id),p=nodes.get(id);if(!t||!p||enDisette(t))continue;clore(s,k);insert(s,finDe(k,e,today,{detail:'La disette est finie à '+p.name+' : le marché est de nouveau approvisionné.',short:'La disette est finie à '+p.name+'.'}),[p.id],today);}
  else if(k.startsWith('route:')){const r=edges.get(k.slice(6));if(!r||closed(r))continue;const a=nodes.get(r.a),b=nodes.get(r.b);clore(s,k);insert(s,finDe(k,e,today,{detail:'La route entre '+a.name+' et '+b.name+' est rouverte.',short:'La route est rouverte.'}),[a.id,b.id],today);}
 }
 // Borne : les épisodes les plus anciens (bande jamais revue, convoi perdu de vue) finissent par être oubliés
 const S=Object.entries(s.suivis).filter(([,e])=>today-(e.vu??e.depuis)<=SUIVI_AGE).sort((x,y)=>(y[1].vu??0)-(x[1].vu??0)).slice(0,SUIVI_MAX);s.suivis=Object.fromEntries(S);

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

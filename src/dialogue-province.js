import { rangDe } from './social.js';
import {signalLocalSousSol} from './guerre-souterraine.js';
import {defenseLocale} from './defense-localites.js';
import {siteRural} from './sites-ruraux.js';
// Adaptateur du simulateur de province : aucun événement inventé par le réseau.
import { populationsState, sectorAt, threatAt } from './populations.js';
import { economieState } from './economie-province.js';
import { lieuxProches } from './lieux-remarquables.js';
import { nearest, stateOf, zoneOf } from './province.js';
import { DB } from './registry.js';
import { advanceNews, localNews, EVENT, FACTION } from './dialogue-nouvelles.js';
import { enDisette } from './economie.js';
import { socialFacts, seedLocalConversations } from './dialogue-social.js';
import { mentalMap, orientationFacts, horizon } from './dialogue-horizon.js';
import { contextePolitique } from './politique-sources.js';
import './enquetes-camps.js'; // B06 : ce que chaque habitant sait d'un camp caché (traces, secteur, rapport, emplacement)
import './decouvertes.js'; // pack « découvertes » : ce que la compagnie a repéré et raconté
import { nouvelleDActe } from './politique.js';
import { boatLines } from './province.js';
import { stateOf as dialogueState, skillFor, profession } from './dialogues.js';
import { collectDialogueFacts } from './dialogue-registre.js';
import './dialogue-contenu.js';
// Les tables des événements militaires n'ont qu'une source : dialogue-nouvelles.js
export function roadRelayDistances(sectors,start){
 const dist=new Map([[start,0]]),queue=[start];
 for(let i=0;i<queue.length;i++){
  const id=queue[i],d=dist.get(id);if(d>=3)continue;
  for(const n of sectors[id]?.roadNeighbors||[]){if(!dist.has(n)){dist.set(n,d+1);queue.push(n);}}
 }
 return dist;
}
export function eventFacts(state,sector,day){
 if(!state||!sector)return [];
 const distances=roadRelayDistances(state.sectors,sector.id),out=[];
 for(const e of state.events||[]){
  const hops=distances.get(e.secteur);if(hops===undefined||!EVENT[e.type])continue;
  // Propagation à raison d'environ deux jours par canton routier.
  const age=state.day-e.jour;if(age<2*hops||age>30)continue;
  const place=state.sectors[e.secteur]?.settlements?.[0]?.nom,target=e.localite&&state.sectors[e.secteur]?.settlements?.find(t=>t.id===e.localite)?.nom;
  const location=siteRural(e.rural)?' au site '+siteRural(e.rural).name:target?' à '+target:place?' près de '+place:' dans les terres sauvages';
  const f=FACTION[e.faction],descr=EVENT[e.type]+location;
  out.push({id:'evt:'+e.jour+':'+e.secteur+':'+e.type+':'+(e.id||e.faction||''),topic:'securite',ref:{type:'militaire',evt:e.type,bande:e.id??null,origine:e.origine??null},day:(state.day0??(day-state.day))+e.jour,news:true,hops,quality:Math.max(.35,.98-.19*hops),source:hops?'relais routiers':'nouvelles du canton',ttl:18,secret:e.type==='mobilisation_empire'?.38:.12,urgency:e.type==='raid_reussi'?.9:.55,ref:{type:'evenement',evt:e.type,faction:e.faction||null,secteur:e.secteur,spot:e.id||null,localite:e.localite||null,jour:e.jour}, // pour les gestionnaires (missions) : jamais dit tel quel
   
   detail:descr.charAt(0).toUpperCase()+descr.slice(1)+(f?' ; il est question de '+f:'')+'.',
   short:descr.charAt(0).toUpperCase()+descr.slice(1)+'.',distorted:'Certains disent que tout le canton serait en danger. '+descr.charAt(0).toUpperCase()+descr.slice(1)+'.'});
 }
 return out.sort((a,b)=>b.day-a.day).slice(0,12);
}
export function advanceProvinceNews(flags){
 const sim=populationsState();if(!sim||!sim.economie||sim.day0===undefined)return null;
 const places=DB.province.list.filter(p=>!p.gate).map(p=>({id:p.id,name:p.name,pop:p.pop,relay:!!p.relay,sector:sectorAt(p.gx,p.gz)?.id}));
 const previous=sim.dialogueNews?.day, now=sim.day0+sim.day;
 const actes=(flags?.politique?.actes||[]).filter(a=>a.lieu&&now-a.jour<=2).map(nouvelleDActe); // les actes de la compagnie partent de leur lieu
 const news=advanceNews(sim,now,places,actes);
 if(flags&&news&&previous!==news.day){
  const state=dialogueState(flags);
  // Seuls les bourgs visités et déjà générés participent au réseau individuel.
  // Le reste de la province conserve le modèle agrégé des porteurs.
  const inhabited=DB.province.list.filter(p=>flags.visited?.[p.id]&&(DB.zones[zoneOf(p)]?.npcs?.length||0)>=2);
  const offset=inhabited.length>100?((now%inhabited.length)+inhabited.length)%inhabited.length:0;
  for(const p of [...inhabited.slice(offset),...inhabited.slice(0,offset)].slice(0,100)){
   const roster=DB.zones[zoneOf(p)]?.npcs||[];
   if(roster.length<2)continue;
   seedLocalConversations(state,{placeId:p.id,day:now,roster},localNews(sim,p.id,now,places),skillFor);
  }
 }
 return news;
}
export function makeDialogueContext(G,api,npc,requested=null){
 const here=api.here?.(),day=Math.floor(G.time/1440),hour=(G.time%1440)/60,placeId=here?.id||G.zone?.id||'inconnu',placeName=here?.name||G.zone?.cfg?.name||'les environs';
 let sector=null,sim=populationsState(),sites=[],threat=null;
 const facts=[],add=(topic,id,detail,short,opts={})=>facts.push({id:topic+':'+placeId+':'+id,topic,day,detail,short:short||detail,quality:.94,ttl:7,source:'observation locale',hops:0,...opts});
 const economy=economieState(),market=here&&economy?.settlements?.find(t=>t.id===here.id);
 const shortage=enDisette(market);
 if(market){
  const price=market.prix?.pain,coverage=market.foodCoverage;
  if(Number.isFinite(price)&&Number.isFinite(coverage))add('commerce','marché:'+day,
   'Le pain se négocie autour de '+price.toFixed(1)+' couronnes le lot. '+(shortage?'Les vivres manquent aux foyers.':'Le marché couvre les besoins ordinaires.'),
   shortage?'Les vivres deviennent difficiles à trouver.':'Les étals sont approvisionnés.',
   {news:shortage,urgency:shortage?.85:.25,ttl:3,distorted:shortage?'On craint que les réserves ne s’épuisent bientôt.':'Les prix bougent, à en croire les gens du marché.',ref:{type:'marche',localite:market.id,penurie:shortage,prix:+price.toFixed(1)}});
  if(market.damage>.08)add('securite','degats:'+day,'Les bâtiments et les ateliers ont subi des dégâts. On reconstruit comme on peut.','Il reste des dégâts dans le bourg.',{news:true,urgency:.7});
 }
 if(here){
  
  const h=sector=sectorAt(here.gx,here.gz),s=sim=populationsState(),th=threat=threatAt(here.gx,here.gz);
  const signal=signalLocalSousSol(s?.guerreSouterraine,here.id);if(signal)add('securite','sous-sol:'+signal.last,'Le guet a signalé de l’activité inquiétante près d’un débouché souterrain.','Le guet surveille un passage ancien.',{news:true,ttl:3,source:'signalement du guet',quality:.72,urgency:.7});
  const defense=defenseLocale(s,here.id,h);const msg={pillee:'Le bourg a subi un pillage récent.',repoussee:'La garde a repoussé un raid ici.',alerte:'Le guet a donné l’alerte.'}[defense.etat];if(msg)add('securite','defense:'+defense.etat+':'+defense.dernier,msg,msg,{news:true,urgency:.85,ttl:2,source:'observation locale',temoin:true,ref:{type:'defense',etat:defense.etat,localite:here.id,secteur:h?.id??null,faction:defense.faction||null,spot:defense.auteur||null,jour:defense.dernier??null}});
  if(th?.faction&&th.level>.25)add('securite','menace:'+day,'Des signes de présence de '+(FACTION[th.faction]||'bandes armées')+' ont été relevés dans le canton.','La garde signale des mouvements inquiétants.',{quality:.7,source:'signalements locaux',news:true,urgency:th.level,ttl:4});
  // Les patrouilles réelles (populations.js) qui partent d'ici ou y viennent : ce qu'on voit passer, rien de plus
  for(const pt of (s?.patrols||[]).filter(q=>q.etat!=='rentree'&&(q.de===here.name||q.vers===here.name)).slice(0,2)){
   const ici=pt.de===here.name,t=pt.etat==='retour'?(ici?'La patrouille partie d’ici vers '+pt.vers+' est sur le chemin du retour.':'La patrouille venue de '+pt.de+' est repartie.'):ici?'Une patrouille est partie d’ici vers '+pt.vers+'.':'Une patrouille partie de '+pt.de+' fait route vers ici.';
   add('securite','patrouille:'+pt.id+':'+pt.etat,t,ici?'Une patrouille est partie d’ici.':'Une patrouille fait route vers ici.',{quality:.9,ttl:2,ref:{type:'patrouille',etat:pt.etat}});
  }
  // Pas de téléportation par distance : seuls les courriers arrivés sont visibles.
  if(s?.dialogueNews)facts.push(...localNews(s,here.id,day,api.DB?.province?.list||DB.province.list));
  if(s&&h){
   const species={cerf:'cerfs',biche:'biches',chevreuil:'chevreuils',daim:'daims',sanglier:'sangliers',lievre:'lièvres',lapin:'lapins',bouquetin:'bouquetins',chamois:'chamois',loup:'loups',ours:'ours',lynx:'lynx'};
   const present=[...new Set(s.spots.filter(p=>p.kind==='faune'&&p.pop>0&&p.sector===h.id).map(p=>species[p.species]).filter(Boolean))].slice(0,5);
   if(present.length)add('nature','faune:'+day,'On signale des traces de '+present.join(', ')+' dans le canton.','Il reste des animaux dans le canton.',{quality:.82,ttl:3,source:'indices de présence locale'});
  }
  sites=lieuxProches(here.gx,here.gz,6000).sort((a,b)=>Math.hypot(a.gx-here.gx,a.gz-here.gz)-Math.hypot(b.gx-here.gx,b.gz-here.gz));
  if(sites.length){const site=sites.sort((a,b)=>Math.hypot(a.gx-here.gx,a.gz-here.gz)-Math.hypot(b.gx-here.gx,b.gz-here.gz))[0];add('magie','site:'+site.id,'On connaît un lieu appelé '+site.name+' dans les environs. Je ne peux pas dire ce qu’on y trouvera.','Il existe un lieu ancien dans les environs.',{quality:.78,news:true,ttl:60,source:'tradition locale'});}
 }
 // Le calendrier et l'occupation du PNJ sont visibles même sans simulateur chargé.
 const f=api.festival?.(),nf=api.nextFestival?.();
 if(f)add('religion','fete:'+day,'Aujourd’hui, c’est '+f.name+'.','On célèbre une fête aujourd’hui.',{ttl:1});
 else if(nf&&nf.in<=14)add('religion','fete:'+nf.id+':'+day,nf.name+' approche, dans '+nf.in+' jour(s).','Une fête approche.',{ttl:3});
 const season=api.seasonDialogue?.();
 if(season)add('nature','saison:'+day,'Nous sommes en '+season+'. Les travaux suivent la saison.','Le temps des travaux change avec la saison.',{ttl:4});
 if(npc.state)add('routes','voyage:'+day,'Sur le chemin que je viens de prendre, l’état de la route était : '+npc.state+'.','J’ai parcouru les chemins des environs.',{quality:.98,ttl:2});
 // On consulte uniquement les habitants déjà matérialisés : pas de génération
 // de tout le Stirland pour une conversation. Les voyageurs éphémères sont exclus.
 const roster=here?(api.DB?.zones?.[zoneOf(here)]?.npcs||[]):[];
 const services={relais:!!here?.relay,port:!!here&&!!(api.DB||DB).province.ports?.some(p=>p.id===here.id)};
 // Qui parle pour la compagnie : le compagnon choisi ; son rang ne change que la formule d'adresse (dialogue-voix.js)
 const ch=G.party?.[G.sel||0]||G.party?.[0],orateur=ch?{nom:ch.name,rang:rangDe(ch),femme:ch.sexe==='femme'}:null;
 const ctx={day,hour,placeId,placeName,shortage,roster,weather:api.weatherDialogue?.(),festival:f?.name,season,services,orateur};
 const social=socialFacts(G.flags?.dialogues,npc,ctx);
 let orientation=[];
 if(here&&(!requested||requested==='orientation'||requested==='routes')){
  const role=profession(npc),P=(api.DB||DB).province,links=(P.edges||[]).map(e=>({a:e.a.id,b:e.b.id,km:e.km,grade:e.cls==='grande'?4:e.cls==='route'?3:1}));
  if(role==='batelier')for(const p of P.ports||[])for(const l of boatLines(p))links.push({a:p.id,b:l.to.id,km:l.km,water:true});
  const map=mentalMap(npc,role,here,P.list||[],links);
  orientation=orientationFacts(map,here,npc,day);
  const known=new Set(map.known.filter(k=>k.level>=3).map(k=>k.id));
  const roads=(P.edges||[]).filter(e=>e.a.id===here.id&&known.has(e.b.id)||e.b.id===here.id&&known.has(e.a.id)).slice(0,3);
  if(roads.length&&(!requested||requested==='routes'))add('routes','etat:'+day,'Chemins familiers : '+roads.map(e=>(e.a.id===here.id?e.b.name:e.a.name)+' — '+stateOf(e)).join(' ; ')+'.','Je connais l’état de certains chemins proches.',{ttl:3});
  if(!requested||requested==='routes')for(const f of orientation.slice(0,6))facts.push({...f,id:'orientation:'+here.id+':'+f.key,topic:'routes',day});
 }

 // Politique et réputation : seulement ce que l'horizon de ce PNJ lui laisse savoir
 let politique=null;
 if(!requested||['politique','reputation_locale'].includes(requested)){
  const role=profession(npc),proches=sim&&sector?new Set([sector.id,...(sector.roadNeighbors||[])]):null;
  const factionsProches=proches?[...new Set(sim.spots.filter(p=>p.kind!=='faune'&&p.pop>0&&proches.has(p.sector)).map(p=>p.faction))]:[];
  politique=contextePolitique(G.flags,{econ:economy,x:market?market.x/1000:null,z:market?market.z/1000:null,factionsProches,nouvelles:sim?.dialogueNews??null},npc,{role,jour:day,horizonKm:horizon(npc,role).km,ou:{id:here?.id}});
 }
 const all=collectDialogueFacts({...ctx,here,market,economy,sector,sim,war:sim?.guerreSouterraine||G.flags?.guerreCache,sites,npc,social,orientation,threat,politique,decouvertes:G.flags?.decouvertes},requested); // decouvertes : ce que la compagnie a raconté ici (lecture seule)
 // Les nouvelles de voisinage conservent leur identifiant original et leur date.
 facts.push(...social.filter(f=>f.news));
 // Les anciennes sources restent compatibles. Les packs nouveaux ne lisent
 // que leur domaine quand un sujet particulier est demandé.
 return {...ctx,facts:[...facts,...all]};
}

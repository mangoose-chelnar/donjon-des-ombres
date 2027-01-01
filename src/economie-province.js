import {cibleLocaleRaid,consignerRaidLocal} from './defense-localites.js';
import {attribuerRaidRural,reparerRuraux} from './sites-ruraux-vie.js';
// Adaptateur pour le Stirland. L'état économique voyage avec la sauvegarde des populations.
import { DB } from './registry.js';
import { gamePop, stateOf, STATES, voieDe } from './province.js';
import { aleasDeRoute } from './transport.js';
import { biomeAt } from './terrain.js';
import { YEAR, START_DOY } from './calendar.js';
import { createEconomy, dayBegin, dayLocal, tradeBegin, tradeSome, applyRaid, repair, record, validate, rationOffer, sellRation, GOODS } from './economie.js';
import { sectorAt, populationsState } from './populations.js';

export function construireEconomie(options={}) {
  const P=DB.province,places=P.list.filter(p=>!p.gate),pop=places.map(gamePop);
  const x0=Math.min(...places.map(p=>p.gx)),z0=Math.min(...places.map(p=>p.gz));
  const settlements=places.map((p,i)=>{
    const b=biomeAt(p.gx,p.gz),n=pop[i],rank=n>=1000?4:n>=250?3:n>=60?2:1;
    return {id:p.id,name:p.name,pop:n,type:p.type,rank,x:0,y:0,suitability:{
      ag:Math.max(.025,(1-b.forest)*(1-b.mount)*(1-b.marsh)*.85)*(p.type==='farm'?2:1),
      fo:b.forest,ro:Math.max(b.hills*.4,b.mount)
    }};
  });
  const ids=new Set(places.map(p=>p.id));
  const net={noeuds:places.map(p=>({id:p.id,agglomeration:p.id,position:[p.gx,0,p.gz]})),troncons:P.edges.filter(e=>ids.has(e.a.id)&&ids.has(e.b.id)).map(e=>({
    id:[e.a.id,e.b.id].sort().join('|'),de:e.a.id,vers:e.b.id,grade:e.cls==='grande'?4:e.cls==='route'?3:1,
    longueur_m:Math.max(1,e.km*1000/(STATES[stateOf(e)]||1)),points:[[e.a.gx,0,e.a.gz],[e.b.gx,0,e.b.gz]]
  }))};
  return createEconomy({nom:'Stirland',width:1,height:1,cell_m:1,terrain:[],settlements},net,{
    yearDays:YEAR,seasonOffset:(START_DOY+YEAR-66)%YEAR,historyLimit:180,maxConvoys:100,capacity:220,speed:24000,...options
  });
}
function refreshRisk(econ) {
  const nodes=Object.fromEntries(econ.nodes.map(n=>[n.id,n]));
  for(const e of econ.edges){
    const a=nodes[e.a],b=nodes[e.b],qs=[sectorAt(a.x,a.z),sectorAt((a.x+b.x)/2,(a.z+b.z)/2),sectorAt(b.x,b.z)].filter(Boolean);
    e.risk=qs.reduce((r,q)=>Math.max(r,Math.min(.85,(q.alert||0)/180+(1-(q.security??1))*.42)),0);
  }
}
// Une seule perte dans le grand livre : rural OU marché urbain.
export function raidsRurauxEtUrbains(p,e,locate=sectorAt){
 const from=e.lastRaidDay??e.day;for(const evt of p.events||[]){if(!['raid_reussi','raid_repousse'].includes(evt.type)||evt.jour<=from||evt.jour>p.day)continue;
  const rural=attribuerRaidRural(p,evt,locate);if(rural){if(rural.severity>0&&e.settlements.some(t=>t.id===rural.site.parent))applyRaid(e,rural.site.parent,rural.severity);continue}
  const id=cibleLocaleRaid(p,evt,e.settlements.filter(t=>locate(t.x,t.z)?.id===evt.secteur));if(id&&e.settlements.some(t=>t.id===id)&&consignerRaidLocal(p,evt,id)&&evt.type==='raid_reussi')applyRaid(e,id,evt.souterrain ? .045 : .12);
 }
 e.lastRaidDay=p.day;
}
function reconstruction(p,e){if(e.day%7!==0)return;for(const t of e.settlements)if(t.damage>0){const before=t.damage;repair(e,t.id,.015);reparerRuraux(p,t.id,before-t.damage,before)}}
export function economieState(){return populationsState()?.economie??null}
// L'appareil militaire est la source de vérité pour le temps ; pas de deuxième horloge.
export function actualiserEconomie(){
  const p=populationsState();if(!p)return null;
  let e=p.economie;
  if(!e){e=p.economie=construireEconomie();e.day=p.day;e.history=[];e.lastRaidDay=p.day;record(e);return e}
  if(e.day>=p.day)return e;
  e.lastRaidDay??=e.day;refreshRisk(e);dayBegin(e);raidsRurauxEtUrbains(p,e);refreshRisk(e);
  dayLocal(e,0,e.settlements.length);const tr=tradeBegin(e);while(!tr.done)tradeSome(e,tr,8);record(e);
  // Reconstruction graduelle, soumise à la présence de bois et d'outils.
  reconstruction(p,e);
  return e
}
// La même journée qu'actualiserEconomie, en étapes à étaler sur la journée de jeu (voir daySteps dans populations.js) :
// raids et risques des routes, convois, puis les marchés par paquets de cent, enfin le commerce et les réparations.
// Aléas de route des convois, d'après l'état réel des voies de la province (transport.js) ; consignés comme les autres événements
let voiesReseau=null;
function aleasConvois(e){voiesReseau??=new Map((DB.province?.edges||[]).map(r=>[[r.a.id,r.b.id].sort().join('|'),r]));for(const ev of aleasDeRoute(e,id=>{const r=voiesReseau.get(id);return r?voieDe(r):null})){e.events.push({jour:e.day,...ev});if(e.events.length>500)e.events.shift();e.counters[ev.type]=(e.counters[ev.type]||0)+1}}
export function economieEtapes(){
  let e=null,skip=false;const steps=[()=>{const p=populationsState();if(!p){skip=true;return}e=p.economie;
    if(!e){e=p.economie=construireEconomie();e.day=p.day;e.history=[];e.lastRaidDay=p.day;record(e);skip=true;return}
    if(e.day>=p.day){skip=true;return}
    e.lastRaidDay??=e.day;refreshRisk(e);aleasConvois(e);dayBegin(e)}];
  // Dans game.js, cette étape vient après les actions militaires du jour.
  steps.push(()=>{if(!skip){raidsRurauxEtUrbains(populationsState(),e);refreshRisk(e)}});
  const n=Math.ceil((populationsState()?.economie?.settlements.length??900)/100);
  for(let k=0;k<n;k++)steps.push(()=>{if(!skip)dayLocal(e,k*100,(k+1)*100)});
  let tr=null;steps.push(()=>{if(!skip)tr=tradeBegin(e)});
  for(let k=0;k<14;k++)steps.push(()=>{if(!skip&&tr&&!tr.done)tradeSome(e,tr,8)}); // commerce : huit demandes à la fois
  steps.push(()=>{if(skip)return e;while(tr&&!tr.done)tradeSome(e,tr,8);record(e);reconstruction(populationsState(),e);return e});
  return steps;
}
export function economieReport(id){
  const e=economieState();if(!e)return null;
  const local=e.settlements.find(t=>t.id===id),snap=e.history.at(-1);
  return {jour:e.day,couverture:snap.couverture,penuries:snap.localitesEnPenurie,convois:e.convoys.length,
    local:local?{id:local.id,nom:local.nom,pop:local.pop,prix:{...local.prix},stocks:{...local.stock},couverture:local.foodCoverage,degats:local.damage}:null};
}
export function offreRation(id,base){const e=economieState();return e?rationOffer(e,id,base):null}
export function acheterRation(id,prix){const e=economieState();return e?sellRation(e,id,prix):false}
export function verifierEconomie(){const e=economieState();return e?validate(e):[]}
export { GOODS };
// Pour les missions et la politique : lectures pures de l'économie (aucune écriture), et une seule écriture convenue
export const enPenurie=(e,id)=>{const t=e?.settlements?.find(q=>q.id===id);return t?t.shortageDays>0||t.foodCoverage<.85:null};
// Le voisin le plus proche (à moins de `km`) qui a du grain de reste quand celui-ci en manque
export function voisinAbondant(e,id,km=25){
 const t=e?.settlements?.find(q=>q.id===id);if(!t||!enPenurie(e,id))return null; // coordonnées de l’économie en mètres
 let best=null;for(const o of e.settlements){if(o===t||enPenurie(e,o.id)||(o.foodCoverage??0)<1||(o.stock?.grain||0)<60)continue;const d=Math.hypot(o.x-t.x,o.z-t.z)/1000;if(d<=km&&(!best||d<best.km))best={id:o.id,nom:o.nom,prix:o.prix?.pain??6,km:+d.toFixed(1),x:o.x,z:o.z};}
 return best;
}
// Une livraison conclue par la compagnie : le grain passe d'un grenier à l'autre, dans la limite de ce qu'il y a
export function livraisonConvenue(e,de,vers,bien='grain',qte=40){
 const a=e?.settlements?.find(q=>q.id===de),b=e?.settlements?.find(q=>q.id===vers);if(!a||!b||!(qte>0))return 0;
 const n=Math.min(qte,Math.max(0,(a.stock?.[bien]||0)-20));if(!n)return 0;a.stock[bien]-=n;b.stock[bien]=(b.stock[bien]||0)+n;return n;
}

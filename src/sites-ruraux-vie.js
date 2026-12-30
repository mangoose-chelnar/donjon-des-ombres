// Vie rurale agrégée. Pas de foyers ni de stocks supplémentaires : les événements
// du monde stratégique sont répartis, pas dupliqués. Etat persistant seulement si touché/visité.
import {SITES_RURAUX,siteRural} from './sites-ruraux.js';
import {seasonOf} from './calendar.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296};
export function ruralRecord(sim,id){return sim?.rural?.[id]||null}
function record(sim,id){return (sim.rural??={})[id]??={damage:0}}
// Sites d'élevage : le bétail y vit et subit des aléas quotidiens.
const ELEVAGE=['bergerie','etable','porcherie','ferme','hameau'];
// Aléa quotidien du troupeau (~1 % par site et par jour) : naissance, maladie bénigne, production (lait, laine).
// L'état est agrégé par site, jamais individuel : naissances comptées, dernière maladie, production cumulée.
export function ruralLivestockTick(sim,day){
 if(!sim)return [];
 const out=[];
 for(const s of SITES_RURAUX){
  if(!ELEVAGE.includes(s.type))continue;
  const r=record(sim,s.id);
  if((r.damage||0)>=.78)continue; // site abandonné : plus de troupeau
  if(hash(s.id+':'+day+':betail')>0.01)continue; // ~1 % par jour
  const roll=hash(s.id+':'+day+':alea');
  if(roll<0.4){r.naissances=(r.naissances||0)+1;out.push({site:s.id,type:'naissance',day});}
  else if(roll<0.7){r.maladie=day;out.push({site:s.id,type:'maladie',day});}
  else{r.production=(r.production||0)+1;out.push({site:s.id,type:'production',day});}
 }
 return out;
}
const prefs={orques:['hameau','ferme','relais'],gobelins:['mine','ferme','bergerie','porcherie'],brigands:['relais','moulin','ferme','etable'],hommes_betes:['charbonniere','scierie','bergerie','etable'],morts_vivants:['hameau','mine','carriere']};
const sectors=new WeakMap();
function sectorSites(sim,sectorAt){let m=sectors.get(sim);if(!m){m=new Map();for(const s of SITES_RURAUX){const id=sectorAt(s.gx,s.gz)?.id;if(id===undefined)continue;if(!m.has(id))m.set(id,[]);m.get(id).push(s)}sectors.set(sim,m)}return m}
export function choisirCibleRurale(sim,evt,sectorAt){
 if(evt.rural!==undefined)return evt.rural?siteRural(evt.rural):null;
 if(evt.type!=='raid_reussi'&&evt.type!=='raid_repousse')return null;
 const pos=sim.pos?.[evt.id],list=sectorSites(sim,sectorAt).get(evt.secteur)||[];
 const candidates=list.filter(s=>{const r=ruralRecord(sim,s.id);return (r?.damage||0)<.82&&(!pos||Math.hypot(s.gx-pos.x,s.gz-pos.z)<8500)});
 // Vrais raids stratégiques seulement. Une partie reste dirigée vers les agglomérations.
 if(!candidates.length||hash(evt.id+':'+evt.jour+':cible')>.72){evt.rural=null;return null}
 const score=s=>{const r=ruralRecord(sim,s.id),d=pos?Math.hypot(s.gx-pos.x,s.gz-pos.z):4500;return (prefs[evt.faction]?.includes(s.type)?2:0)+hash(s.id+evt.jour)*1.8-d/4500-(r?.damage||0)*3-((r?.patrolDay??-100)>=evt.jour-3?1.4:0)};
 candidates.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id));evt.rural=candidates[0].id;return candidates[0];
}
export function attribuerRaidRural(sim,evt,sectorAt){
 const site=choisirCibleRurale(sim,evt,sectorAt);if(!site)return null;
 const r=record(sim,site.id),key=evt.jour+':'+evt.id;
 if(r.raidKey===key)return {site,severity:0,duplicate:true};
 r.raidKey=key;r.raidDay=evt.jour;r.faction=evt.faction;r.repelled=evt.type==='raid_repousse';
 if(r.repelled)return {site,severity:0};
 // Dégât visible au site, perte réduite sur son marché de rattachement (une seule application).
 const severity=clamp(.035+(evt.impact||0)*.014,.035,.12);
 r.damage=clamp(r.damage+severity*5,0,1);
 return {site,severity};
}
export function visitePatrouille(sim,id,day,patrol){const s=siteRural(id);if(!s)return false;const r=record(sim,id);if(r.patrolDay===day&&r.patrol===patrol)return false;r.patrolDay=day;r.patrol=patrol;return true}
export function reparerRuraux(sim,parent,delta,before){if(!sim?.rural||!(delta>0))return;const damaged=Object.entries(sim.rural).filter(([id,r])=>r.damage>0&&siteRural(id)?.parent===parent);let budget=Number.isFinite(before)&&before>0?damaged.reduce((a,[,r])=>a+r.damage,0)*Math.min(1,delta/before):delta*5;for(const [,r] of damaged.sort((a,b)=>b[1].damage-a[1].damage)){const n=Math.min(r.damage,budget);r.damage=Math.max(0,r.damage-n);budget-=n;if(budget<=0)break}}
export const etatRural=r=>!r||r.damage<.06?'actif':r.damage<.4?'endommagé':r.damage<.78?'sinistré':'abandonné';
// Transhumance : en été, bergers et bouviers montent aux pâturages d'altitude (estive) avec le troupeau.
// Le logement et les horaires changent selon la saison. Hors été, la vie suit le rythme ordinaire du site.
const ESTIVE=['bergerie','etable'];
function enEstive(s,time){return ESTIVE.includes(s.type)&&seasonOf(time)==='été';}
export function logementRural(s,parent,time){
 const km=parent?Math.hypot(s.gx-parent.gx,s.gz-parent.gz)/1000:0;
 if(time!==undefined&&enEstive(s,time))return {type:'estive',label:'Aux estives (pâtures d\'altitude)',km};
 return {type:['hameau','ferme','bergerie','etable','porcherie','verger','relais'].includes(s.type)?'sur place':km<=2?'au village':'en chambrée',km};
}
export function horaireRural(s,time,r,parent,market){
 const day=Math.floor(time/1440),h=((time%1440)+1440)%1440/60,estive=enEstive(s,time),logement=logementRural(s,parent,time),commute=logement.type==='au village',trajet=Math.min(.55,Math.max(.15,logement.km/4)),marketDay=(day+Math.floor(hash(s.id)*7))%7===0;
 if((r?.damage||0)>=.78)return {phase:'refuge',label:'Réfugié au village',outside:false,logement};
 // En estive : le berger vit au chalet d'altitude, garde le troupeau dehors le jour, rentre le soir.
 if(estive){
  if(h<5||h>=21)return {phase:'repos',label:'Au chalet d\'estive',outside:false,interior:'logis',logement,transhumance:true};
  if(h>=12&&h<13)return {phase:'repas',label:'Repas au chalet',outside:true,geste:'assis',progress:1,logement,transhumance:true};
  return {phase:'estive',label:'Garde le troupeau aux pâtures d\'altitude',outside:true,geste:'repos',progress:1,logement,transhumance:true};
 }
 if(marketDay&&h>=7&&h<15)return {phase:'marche',label:'Au marché de rattachement',outside:false,logement};
 if(commute&&(h<6||h>=19+trajet))return {phase:'domicile',label:'Au domicile du village',outside:false,logement};
 if(commute&&(h<6+trajet||h>=19))return {phase:'trajet',label:'Sur le chemin du travail',outside:true,progress:h<7?(h-6)/trajet:1-(h-19)/trajet,logement};
 if(h<6||h>=20)return {phase:'repos',label:'Au logis',outside:false,interior:'logis',logement};
 if(h>=12&&h<13)return {phase:'repas',label:'Repas et repos',outside:true,geste:'assis',progress:1,logement};
 if((r?.damage||0)>=.4)return {phase:'reparer',label:'Répare les dégâts',outside:true,geste:'marteler',progress:1,logement};
 if(s.type==='mine')return {phase:'travail',label:'Dans les galeries',outside:false,interior:'mine',logement};
 const geste=({ferme:'biner',verger:'biner',scierie:'marteler',carriere:'marteler',charbonniere:'porter',moulin:'porter',bergerie:'repos',etable:'porter',porcherie:'porter',relais:'balayer',hameau:'porter'})[s.type]||'repos';
 return {phase:'travail',label:market?.foodCoverage<.6?'Travail malgré la disette':'Au travail',outside:true,geste,progress:1,logement};
}

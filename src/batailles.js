// Banc de combat fictif, indépendant du monde et de WebGL. Un pas = 0,5 s.
// À l'échelle armée, une unité représente tous les membres de son régiment.
import { MONSTERS } from './data.js';
import { planCombat, profilEnnemi, puissance, ligneLibre } from './combat-ia.js';
import { discipline } from './combat-commandement.js';
import { mouvementSepare, rayonUnite } from './terrain-tactique.js';
export const PAS=.5;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const alive=u=>u.count>0&&u.etat!=='sortie';
const dot=(a,b)=>a.x*b.x+a.z*b.z;
const axes=a=>[{x:Math.cos(a),z:Math.sin(a)},{x:-Math.sin(a),z:Math.cos(a)}];
const finite=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
export function alea(seed=1){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
// Profils originaux pour la simulation de l'Empire (non ajoutés au bestiaire).
export const TROUPES={...MONSTERS,
 garde:{name:'Garde provincial',hp:24,dmg:[3,8],acc:68,def:10,armor:2,speed:3.6,h:1.75,aggro:25,art:{shield:true}},
 lancier:{name:'Lancier provincial',hp:23,dmg:[4,8],acc:68,def:9,armor:1,speed:3.6,h:1.8,aggro:25},
 arbaletrier:{name:'Arbalétrier provincial',hp:17,dmg:[4,9],acc:66,def:8,armor:1,speed:3.4,h:1.75,aggro:30,ranged:22},
 chevalier:{name:'Cavalier provincial',hp:48,dmg:[6,14],acc:72,def:9,armor:3,speed:6,h:2.5,aggro:26}
};
// Géométrie indépendante des effectifs représentés : largeur, profondeur,
// orientation et rangs. Les places individuelles ne sont générées qu'à la demande.
export function empreinte(u){
 const front=Math.max(1,Math.min(u.front,u.count)),rangs=Math.ceil(u.count/front),s=u.spacing;
 return {front,rangs,largeur:front*s,profondeur:Math.max(1,rangs)*s};
}
export function placesFormation(u,limit=200){
 const f=empreinte(u),[a,b]=axes(u.direction),out=[];
 for(let i=0;i<Math.min(limit,u.count);i++){const col=i%f.front,row=Math.floor(i/f.front),n=Math.min(f.front,u.count-row*f.front),l=(col-(n-1)/2)*u.spacing,k=(f.rangs/2-.5-row)*u.spacing;out.push({x:u.x+a.x*k+b.x*l,z:u.z+a.z*k+b.z*l,rang:row,colonne:col});}return out;
}
// Axe séparateur exact pour deux rectangles orientés. Un écart négatif
// signifie un chevauchement ; un écart positif est une approximation de distance.
export function ecartFormations(a,b){
 const fa=empreinte(a),fb=empreinte(b),aa=axes(a.direction),bb=axes(b.direction),v={x:b.x-a.x,z:b.z-a.z};
 const extent=(u,f,k)=>Math.abs(dot(u[0],k))*f.profondeur/2+Math.abs(dot(u[1],k))*f.largeur/2;
 return Math.max(...[...aa,...bb].map(k=>Math.abs(dot(v,k))-extent(aa,fa,k)-extent(bb,fb,k)));
}
export function terrainBataille(s){
 const zones=s.terrain||[],at=(x,z)=>zones.filter(q=>Math.hypot(x-q.x,z-q.z)<=q.r);
 const blocked=(x,z,r=0)=>x-r<0||z-r<0||x+r>s.largeur||z+r>s.hauteur||zones.some(q=>q.type==='rocher'&&Math.hypot(x-q.x,z-q.z)<q.r+r);
 const height=(x,z)=>at(x,z).reduce((v,q)=>v+(q.type==='colline'?(q.h||5)*Math.max(0,1-Math.hypot(x-q.x,z-q.z)/q.r):0),0);
 const cover=(x,z)=>at(x,z).some(q=>['foret','rocher'].includes(q.type))?1:0;
 const speed=(x,z)=>at(x,z).reduce((v,q)=>Math.min(v,q.type==='marais'?.55:q.type==='foret'?.73:1),1);
 const los=(ax,az,bx,bz)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/2));for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;if(zones.some(q=>q.type==='rocher'&&Math.hypot(x-q.x,z-q.z)<q.r))return false;}return true;};
 return {blocked,height,cover,speed,los};
}
function coins(u){const f=empreinte(u),[a,b]=axes(u.direction);return [-1,1].flatMap(i=>[-1,1].map(j=>({x:u.x+i*a.x*f.profondeur/2+j*b.x*f.largeur/2,z:u.z+i*a.z*f.profondeur/2+j*b.z*f.largeur/2})));}
// La distance du centre d'un obstacle aux rectangles, y compris si l'obstacle
// est entièrement sous le rectangle sans toucher un coin.
function obstacle(u,s,t){const f=empreinte(u),[a,b]=axes(u.direction);return coins(u).some(q=>t.blocked(q.x,q.z))||(s.terrain||[]).some(q=>{if(q.type!=='rocher')return false;const v={x:q.x-u.x,z:q.z-u.z};return Math.hypot(Math.max(0,Math.abs(dot(v,a))-f.profondeur/2),Math.max(0,Math.abs(dot(v,b))-f.largeur/2))<q.r;});}
function ligneFormation(a,b,units,t){
 if(!t.los(a.x,a.z,b.x,b.z))return false;
 const v={x:b.x-a.x,z:b.z-a.z};
 // Intersection segment/rectangle orienté, par intervalle sur chacun des axes.
 return !units.some(o=>{if(o===a||o===b||!alive(o)||o.camp!==a.camp)return false;const f=empreinte(o),ax=axes(o.direction);let lo=.02,hi=.98;for(let i=0;i<2;i++){const p=dot({x:a.x-o.x,z:a.z-o.z},ax[i]),q=dot(v,ax[i]),r=(i?f.largeur:f.profondeur)/2;if(Math.abs(q)<1e-8){if(Math.abs(p)>r)return false;continue;}const l=(-r-p)/q,h=(r-p)/q;lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));if(lo>hi)return false;}return true;});
}
function normalise(scenario){
 if(!scenario||!['escarmouche','armee'].includes(scenario.echelle)||!finite(scenario.largeur,20,5000)||!finite(scenario.hauteur,20,5000)||!Array.isArray(scenario.unites)||scenario.unites.length<2||scenario.unites.length>400||!Number.isInteger(scenario.maxPas??1200)||(scenario.maxPas??1200)<1||(scenario.maxPas??1200)>7200)throw Error('Scénario invalide');
 const ids=new Set(),camps=new Set();
 const units=scenario.unites.map(q=>{
  const def=TROUPES[q.type],n=q.effectif??1,front=q.front??Math.ceil(Math.sqrt(n)),spacing=q.espacement??Math.max(1.05,rayonUnite({def})*2+.18);
  if(!def||def.prey||typeof q.id!=='string'||ids.has(q.id)||typeof q.camp!=='string'||!Number.isInteger(n)||n<1||n>5000||scenario.echelle==='escarmouche'&&n!==1||!Number.isInteger(front)||front<1||front>n||!finite(spacing,.7,5)||!finite(q.x,0,scenario.largeur)||!finite(q.z,0,scenario.hauteur)||!finite(q.direction??0,-100,100)||!finite(q.moral??.85,0,1)||!finite(q.munitions??12,0,1000))throw Error('Unité invalide : '+q.id);
  ids.add(q.id);camps.add(q.camp);
  const u={...q,def,count:n,initial:n,pool:n*def.hp,hp:def.hp,front,spacing,direction:q.direction??0,moral:q.moral??.85,fatigue:0,cohesion:1,ammo:def.ranged?(q.munitions??12):0,cd:0,etat:'pret',state:'chase',spot:q.groupe??q.camp,mission:q.but??'attaquer',fear:0,pertes:0,sortis:0,tirs:0};
  u.discipline=discipline(u,profilEnnemi(u));return u;
 });
 if(camps.size!==2)throw Error('Deux camps sont nécessaires');
 for(const q of scenario.terrain||[])if(!['rocher','foret','colline','marais'].includes(q.type)||!finite(q.x,0,scenario.largeur)||!finite(q.z,0,scenario.hauteur)||!finite(q.r,.1,1000))throw Error('Terrain invalide');
 const t=terrainBataille(scenario);
 for(let i=0;i<units.length;i++){const a=units[i];if(obstacle(a,scenario,t))throw Error('Unité sur obstacle : '+a.id);for(let j=0;j<i;j++)if(ecartFormations(a,units[j])<-.001)throw Error('Déploiement superposé : '+a.id);}
 return units;
}
export function creerBataille(scenario,seed=1){
 const s=structuredClone(scenario),units=normalise(s),rng=alea(seed),t=terrainBataille(s),micro=s.echelle==='escarmouche',camps=[...new Set(units.map(u=>u.camp))];
 let tick=0,done=false,winner=null,previous=new Map(),events=[],last=[],leaders=new Map();
 const event=(type,u,extra={})=>{const e={tick,type,id:u.id,camp:u.camp,...extra};events.push(e);last.push(e);};
 const troops=()=>units.filter(alive);
 function bouger(u,x,z,retreat=false){
  let a=angle(u,{x,z}),l=Math.hypot(x-u.x,z-u.z),speed=u.def.speed*(1-u.fatigue*.35)*t.speed(u.x,u.z)*(retreat?1:.8),step=Math.min(l,speed*PAS);
  if(step<.025)return false;
  if(micro){const ok=mouvementSepare(u,Math.cos(a)*step,Math.sin(a)*step,troops(),[],t.blocked);if(ok)u.direction=a;return ok;}
  const old=troops().filter(o=>o!==u),original={x:u.x,z:u.z,direction:u.direction};
  for(const off of [0,.45,-.45,.9,-.9,1.57,-1.57]){
   const heading=a+off,q={...u,x:u.x+Math.cos(heading)*step,z:u.z+Math.sin(heading)*step,direction:u.direction+clamp(delta(u.direction,heading),-.38,.38)};
   if(!obstacle(q,s,t)&&old.every(o=>ecartFormations(q,o)>=-.0001)){Object.assign(u,{x:q.x,z:q.z,direction:q.direction});return true;}
  }
  // Petit pivot sans translation, seulement si le volume reste libre.
  const q={...u,direction:u.direction+clamp(delta(u.direction,a),-.38,.38)};
  if(!obstacle(q,s,t)&&old.every(o=>ecartFormations(q,o)>=-.0001))u.direction=q.direction;
  return u.direction!==original.direction;
 }
 function impact(a,b,ranged,flank){
  let n=micro?1:Math.min(a.count,empreinte(a).front*(ranged?2:1));
  if(!ranged&&a.type==='lancier'&&!micro)n=Math.min(a.count,n+Math.floor(n*.5));
  const dmg=(a.def.dmg[0]+a.def.dmg[1])/2,hit=clamp((a.def.acc-b.def.def)/100,.15,.9);
  return Math.max(.1,n*hit*Math.max(.7,dmg-b.def.armor*.9)*(1-a.fatigue*.4)*(.55+.45*a.cohesion)*(flank?1.23:1)*(ranged&&t.cover(b.x,b.z)?.65:1)*(.75+rng()*.5));
 }
 function step(withSnapshot=true){
  if(done)return withSnapshot?snapshot():null;
  tick++;last=[];
  let active=troops(),orders=new Map(),incoming=new Map(),flanks=new Set();
  if(micro&&tick%2===1){
   for(const camp of camps){const friends=active.filter(u=>u.camp===camp).map(u=>u.def.ranged&&u.ammo<=0?{...u,def:{...u.def,ranged:0}}:u),foes=active.filter(u=>u.camp!==camp).map(u=>({...u,power:puissance(u),health:u.hp/u.def.hp}));for(const [id,p] of planCombat(friends,foes,{blocked:t.blocked,los:t.los,height:t.height,cover:t.cover,previous}))orders.set(id,p);}
   previous=orders;
  }else orders=previous;
  // L'échelon corps est représenté par un régiment de commandement, sans
  // acteur supplémentaire. La répartition des cibles limite le surengagement.
  const corps=new Map(),assigned=new Map(),pressure=new Map();
  if(!micro){
   for(const u of active){const key=u.camp+'|'+u.spot;if(!corps.has(key))corps.set(key,[]);corps.get(key).push(u);}
   for(const [key,list] of corps){const former=list.find(u=>u.id===leaders.get(key)&&u.etat!=='repli'&&u.moral>.25),chief=former||[...list].sort((a,b)=>(b.count*b.discipline*b.moral)-(a.count*a.discipline*a.moral)||a.id.localeCompare(b.id))[0];leaders.set(key,chief.id);const loss=list.reduce((n,u)=>n+u.pertes,0)/Math.max(1,list.reduce((n,u)=>n+u.initial,0));for(const u of list){u.chef=chief.id;u.reserve=u.mission==='reserve'&&loss<.14&&tick<160&&!active.some(o=>o.camp!==u.camp&&ecartFormations(u,o)<14);}}
   for(const u of active){const targets=active.filter(o=>o.camp!==u.camp).sort((a,b)=>(Math.max(0,ecartFormations(u,a))+(pressure.get(a.id)||0)*3)-(Math.max(0,ecartFormations(u,b))+(pressure.get(b.id)||0)*3)||a.id.localeCompare(b.id));if(targets.length){assigned.set(u.id,targets[0]);pressure.set(targets[0].id,(pressure.get(targets[0].id)||0)+1);}}
  }
  for(const u of active){
   const foes=active.filter(o=>o.camp!==u.camp);if(!foes.length)continue;
   const q=micro?orders.get(u.id):null;
   const ranking=o=>micro?dist(u,o):Math.max(0,ecartFormations(u,o))+(o.etat==='repli'?5:0);
   const target=foes.find(o=>o.id===q?.target?.id)||assigned.get(u.id)||foes.sort((a,b)=>ranking(a)-ranking(b)||a.id.localeCompare(b.id))[0];
   const gap=micro?dist(u,target):ecartFormations(u,target),reach=micro?2.6+u.def.h*.4:1.7;
   const nofear=profilEnnemi(u).fearless;
   const threshold=.22+(1-u.discipline)*.20-(u.mission==='defendre'?.07:0);
   const retreat=!nofear&&(u.moral<threshold||u.etat==='repli'&&u.moral<threshold+.23||q?.mode==='repli');
   const old=u.etat;u.etat=retreat?'repli':q?.mode??(u.def.ranged&&u.ammo>0?'tir':u.mission==='defendre'?'defense':'marche');
   if(retreat){
    if(old!=='repli')event('repli',u);
    const a=angle(target,u),f=empreinte(u),edge=Math.min(u.x,s.largeur-u.x,u.z,s.hauteur-u.z);
    if(edge<=Math.max(f.largeur,f.profondeur)/2+1&&dist(u,target)>reach+4){u.etat='sortie';u.sortis=u.count;event('sortie',u,{effectif:u.count});continue;}
    bouger(u,u.x+Math.cos(a)*10,u.z+Math.sin(a)*10,true);u.moral=clamp(u.moral+.004,0,1);u.cohesion=Math.max(.2,u.cohesion-.008);continue;
   }
   if(!micro&&u.reserve){u.etat='reserve';u.fatigue=Math.max(0,u.fatigue-.003);continue;}
   u.cd=Math.max(0,u.cd-PAS);
   const flank=!micro&&Math.abs(delta(target.direction,angle(target,u)))>Math.PI*.38;
   const ranged=u.def.ranged&&u.ammo>0&&gap<u.def.ranged&&gap>(micro?4:2.5)&&(micro?t.los(u.x,u.z,target.x,target.z)&&ligneLibre(u,target,active.filter(o=>o.camp===u.camp)):ligneFormation(u,target,active,t))&&(!micro||q?.mode==='tir');
   const melee=gap<=reach&&t.los(u.x,u.z,target.x,target.z)&&(!micro||q?.attack&&Math.hypot(q.x-u.x,q.z-u.z)<1.4);
   if(ranged||melee){u.etat=ranged?'tir':'contact';if(u.cd<=0){u.cd=ranged?2.5:1.5;if(ranged){u.ammo--;u.tirs++;}const damage=impact(u,target,ranged,flank&&!ranged);incoming.set(target.id,(incoming.get(target.id)||0)+damage);if(flank&&!ranged)flanks.add(target.id);u.fatigue=clamp(u.fatigue+.009,0,1);}}
   else {
    let move=false;
    if(micro&&q)move=bouger(u,q.x,q.z);
    else if(!micro){
     if(u.def.ranged&&u.ammo>0&&gap<5){const a=angle(target,u);move=bouger(u,u.x+Math.cos(a)*5,u.z+Math.sin(a)*5);}
     else if(u.mission!=='defendre'||gap<6||u.def.ranged&&u.ammo>0&&!ligneFormation(u,target,active,t))move=bouger(u,target.x,target.z);
    }
    u.fatigue=clamp(u.fatigue+(move?.002:-.002),0,1);u.cohesion=clamp(u.cohesion+(move&&t.speed(u.x,u.z)<.8?-.004:.006),.2,1);
   }
  }
  // Dégâts simultanés : les pertes ne dépendent pas de l'ordre des unités.
  for(const u of active){
   if(!incoming.has(u.id)||!alive(u))continue;
   const before=u.count,damage=incoming.get(u.id);u.pool=Math.max(0,u.pool-damage);u.count=Math.ceil(u.pool/u.def.hp);u.hp=u.count?u.pool-(u.count-1)*u.def.hp:0;u.pertes=u.initial-u.count;
   const loss=before-u.count;
   u.moral=clamp(u.moral-loss/Math.max(1,before)*(.75+(1-u.discipline)*.5)-damage/Math.max(u.initial*u.def.hp,1)*.18-(flanks.has(u.id)?.035:0),0,1);
   u.cohesion=clamp(u.cohesion-loss/Math.max(1,before)*.5-(flanks.has(u.id)?.035:0),.2,1);
   if(loss){event('pertes',u,{nombre:loss});for(const o of active)if(o!==u&&o.camp===u.camp&&dist(o,u)<25){o.moral=clamp(o.moral-loss/Math.max(1,u.initial)*.045,0,1);o.fear+=loss*.1;}}
   if(!u.count){u.etat='detruit';event('detruit',u);}
  }
  const remaining=camps.filter(c=>troops().some(u=>u.camp===c));
  if(remaining.length<2||tick>=Math.min(7200,s.maxPas??1200)){done=true;winner=remaining.length===1?remaining[0]:null;}
  return withSnapshot?snapshot():null;
 }
 function snapshot(){return {tick,secondes:tick*PAS,done,winner,unites:units.map(u=>({id:u.id,camp:u.camp,corps:u.spot,chef:u.chef??previous.get(u.id)?.command?.leader??null,type:u.type,nom:u.def.name,x:u.x,z:u.z,direction:u.direction,count:u.count,initial:u.initial,front:u.front,spacing:u.spacing,...empreinte(u),moral:u.moral,fatigue:u.fatigue,cohesion:u.cohesion,ammo:u.ammo,etat:u.etat,pertes:u.pertes,sortis:u.sortis,tirs:u.tirs})),evenements:[...last],bilan:camps.map(c=>{const list=units.filter(u=>u.camp===c);return {camp:c,initial:list.reduce((a,u)=>a+u.initial,0),pertes:list.reduce((a,u)=>a+u.pertes,0),sortis:list.reduce((a,u)=>a+u.sortis,0),enLigne:list.filter(alive).reduce((a,u)=>a+u.count,0)};})};}
 return {step,snapshot,get done(){return done;},get events(){return [...events];}};
}
export function simulerBataille(s,seed=1){const b=creerBataille(s,seed);while(!b.done)b.step(false);return b.snapshot();}

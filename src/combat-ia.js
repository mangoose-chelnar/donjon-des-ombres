// Planification locale déterministe. Aucun état provincial ni accès graphique.
import { commandement } from './combat-commandement.js';
import { rayonUnite } from './terrain-tactique.js';
import { archetypeHommeRat } from './hommes-rats.js';
import { archetypeHommeBete, sangFroid } from './hommes-betes.js';
import { sangFroidDemon } from './demons.js';
import { sangFroidSoldat } from './empire.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hp=m=>clamp(m.hp/(m.def.hp||1),0,1);
const live=m=>!m.dying&&!m.gone&&!m.def.prey&&m.hp>0;
export function profilEnnemi(m){
 const d=m.def,t=m.type||'',f=d.empire?'empire':d.undead?'morts-vivants':d.demon?'demons':/^(orque|troll|gobelin|hobgobelin|snotling)/.test(t)?'peaux-vertes':/^(brigand|pillard)/.test(t)?'brigands':/^skaven|^rat_ogre|^rat$/.test(t)?'skavens':archetypeHommeBete(t)?'hommes-betes':t==='loup'?'loups':t==='goule'?'goules':t;
 const fragile=/^(gobelin|snotling|skaven|brigand|loup)/.test(t), fearless=!!(d.undead||d.boss);
 const role=d.ranged?'tir':d.armor>=2||d.hp>=70||d.art?.shield||d.art?.attach?.handslotl||d.art?.hold?.some(a=>/shield/i.test(a))?'avant-garde':d.speed>=4.4||fragile?'flanc':'ligne';
 const hr=archetypeHommeRat(t); /* hommes-rats : la couardise vient de la fiche de l'archétype (src/hommes-rats.js) */
 return {faction:f,role,nerve:fearless?0:d.empire&&sangFroidSoldat(t)!=null?sangFroidSoldat(t) /* soldats : le moral de la fiche, du milicien à l'élite */:d.demon&&sangFroidDemon(t)!=null?sangFroidDemon(t) /* démons : retraite tactique rare, selon la fiche */:hr?hr.combat.couardise/100:archetypeHommeBete(t)?sangFroid(t) /* hommes-bêtes : le moral de la fiche */:fragile?.86:/^(orque|troll)/.test(t)?.22:.52, fearless,
  but:m.mission||(d.boss||t==='ours'||t==='sanglier'?'defendre':f==='loups'||t==='lynx'?'chasser':f==='brigands'||f==='skavens'?'piller':'attaquer')};
}
export function allies(a,b){
 if(a===b)return true;
 if(a.spot!=null||b.spot!=null)return a.spot!=null&&a.spot===b.spot;
 return profilEnnemi(a).faction===profilEnnemi(b).faction&&dist(a,b)<22;
}
export function puissance(m){const d=m.def;return (3+(d.hp||10)*.22+(d.armor||0)*2+((d.dmg?.[0]||1)+(d.dmg?.[1]||3))*.45)*(0.35+.65*hp(m));}
export function ligneLibre(a,b,units){
 const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
 if(!l)return true;
 return !units.some(o=>{if(o===a||!live(o))return false;const t=((o.x-a.x)*dx+(o.z-a.z)*dz)/l;return t>.04&&t<.96&&Math.hypot(a.x+t*dx-o.x,a.z+t*dz-o.z)<rayonUnite(o)+.12;});
}
export function planCombat(monsters,heroes,{blocked=()=>false,los=()=>true,height=()=>0,cover=()=>0,previous=new Map()}={}){
 const all=monsters.filter(live),active=all.filter(m=>m.state==='chase'||m.rout>0), plans=new Map(), reserved=[], pressure=new Map();
 if(!heroes.length)return plans;
 const available=(m,p)=>!blocked(p.x,p.z,rayonUnite(m))&&heroes.every(h=>dist(h,p)>rayonUnite(m)+.65)&&reserved.every(q=>dist(q,p)>q.rad+rayonUnite(m)+.22);
 const commands=commandement(active,heroes,{profil:profilEnnemi,allies,power:puissance,los,cover,blocked,previous});
 const heroPower=heroes.reduce((s,h)=>s+(h.power??12),0)||1;
 const order={'avant-garde':0,ligne:1,flanc:2,tir:3};
 active.sort((a,b)=>order[profilEnnemi(a).role]-order[profilEnnemi(b).role]||Math.min(...heroes.map(h=>dist(a,h)))-Math.min(...heroes.map(h=>dist(b,h)))||String(a.id).localeCompare(String(b.id)));
 for(const m of active){
  const p=profilEnnemi(m),old=previous.get(m.id),cmd=commands.get(m.id),group=active.filter(o=>allies(m,o)&&dist(m,o)<32);
  const local=heroes.filter(h=>dist(m,h)<35),foes=local.length?local:heroes,ratio=group.reduce((sum,o)=>sum+puissance(o),0)/(foes.reduce((sum,h)=>sum+(h.power??12),0)||heroPower);
  const morale=clamp(.65+(ratio-1)*.23+(hp(m)-.6)*.55-(m.fear||0)*.10,0,1);
  const threshold=p.nerve*(p.but==='defendre'?.27:p.but==='chasser'?.61:.47);
  const retreat=m.rout>0||cmd.phase==='repli'||(!p.fearless&&(morale<threshold+(old?.mode==='repli'?.12:0)&& (hp(m)<.6||ratio<.65||(m.fear||0)>1)||hp(m)<.18&&p.nerve>.6));
  const target=[...heroes].sort((a,b)=>{
   const score=h=>dist(cmd.escort||m,h)+(pressure.get(h.id)||0)*2.1+(old?.target?.id===h.id?-2:0)+(p.role==='flanc'&&ratio>.9?(h.health??1)*4:0);
   return score(a)-score(b);
  })[0];
  const d=dist(m,target);let mode=retreat?'repli':p.role==='tir'?'tir':p.role==='flanc'&&ratio>=.8?'flanc':'ligne';
  const base=Math.atan2(m.z-target.z,m.x-target.x),reach=2.6+m.def.h*.4,rad=rayonUnite(m);
  let candidates=[];
  const home=Number.isFinite(m.hx)&&Number.isFinite(m.hz)?{x:m.hx,z:m.hz}:null;
  if(!retreat&&p.but==='defendre'&&home&&heroes.every(h=>dist(h,home)>38))mode='retour';
  const point=(a,r)=>({x:target.x+Math.cos(a)*r,z:target.z+Math.sin(a)*r});
  const scorePos=(q,extra=0)=>dist(m,q)+extra+Math.abs(height(q.x,q.z)-height(m.x,m.z))*1.2+(old&&dist(q,old)<1.6?-2:0);
  const add=(q,attack,score)=>{if(available(m,q)&&(!attack||los(q.x,q.z,target.x,target.z)))candidates.push({...q,attack,score});};
  const slot=(q,attack=false,extra=0)=>add(q,attack,scorePos(q,extra));
  if(!retreat&&mode!=='retour'&&cmd.phase==='ralliement')mode='ralliement';
  if(!retreat&&mode!=='retour'&&cmd.phase==='embuscade'&&d>8)mode='embuscade';
  if(!retreat&&mode!=='retour'&&!['ralliement','embuscade'].includes(mode)&&cmd.escort)mode='garde';
  if(!retreat&&(mode==='ligne'||mode==='flanc')&&cmd.phase==='defense')mode='defense';
  if(cmd.phase==='harcelement'&&mode==='flanc'&&d>reach+2)mode='reserve';
  if(mode==='ralliement'||(retreat&&cmd.phase==='repli')){
   // Rangées de 3, espacées selon le gabarit ; alternatives si une case est obstruée.
   const spacing=2.5,side=(cmd.index%3-1)*spacing,back=Math.floor(cmd.index/3)*spacing;
   const q={x:cmd.anchor.x+cmd.dx*back-cmd.dz*side,z:cmd.anchor.z+cmd.dz*back+cmd.dx*side};
   for(const [ox,oz] of [[0,0],[2,0],[-2,0],[0,2],[0,-2],[3,3],[-3,-3]]){const pt={x:q.x+ox,z:q.z+oz};if(!retreat||heroes.every(h=>dist(h,pt)>dist(h,m)+.5))slot(pt,false,Math.hypot(ox,oz)*4);}
  }
  if(mode==='embuscade'){
   if(cover(m.x,m.z)&&!los(m.x,m.z,target.x,target.z))slot({x:m.x,z:m.z});
   for(let i=0;i<8;i++){const a=i*Math.PI/4,q={x:m.x+Math.cos(a)*3,z:m.z+Math.sin(a)*3};if(cover(q.x,q.z)&&!los(q.x,q.z,target.x,target.z))slot(q);}
   if(!candidates.length)mode=p.role==='tir'?'tir':'ligne';
  }
  if(mode==='garde'){
   const a=cmd.escort,dx=target.x-a.x,dz=target.z-a.z,l=Math.hypot(dx,dz)||1;
   for(const side of [-1.6,1.6,-2.8,2.8,0]){
    const q={x:a.x+dx/l*2.6-dz/l*side,z:a.z+dz/l*2.6+dx/l*side};
    const attack=dist(q,target)<=reach-.15&&reserved.filter(s=>s.targetId===target.id&&s.attack).length<6;
    slot(q,attack,Math.abs(side)*.4+(side===0?3:0));
   }
   if(!candidates.length)mode='ligne';
  }
  if(mode==='defense'&&dist(cmd.anchor,target)>reach+2.5){
   // Front ancré à la position du chef, et non autour d'une cible distante.
   const spacing=2.3,lateral=(cmd.index%5-2)*spacing,back=Math.floor(cmd.index/5)*spacing;
   const q={x:cmd.anchor.x-cmd.dx*(1.8-back)-cmd.dz*lateral,z:cmd.anchor.z-cmd.dz*(1.8-back)+cmd.dx*lateral};
   for(const [ox,oz] of [[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]])slot({x:q.x+ox,z:q.z+oz},false,Math.hypot(ox,oz)*3);
   if(!candidates.length)mode='ligne';
  }
  if((mode==='defense'||mode==='reserve')&&!candidates.length){
   // Le front tient côté groupe, pas derrière l'adversaire ; à portée il se défend.
   const angle=Math.atan2(cmd.dz,cmd.dx),r=mode==='defense'?reach-.48:reach+3.4;
   for(const delta of [0,.5,-.5,1,-1,1.4,-1.4]){
    const q=point(angle+delta,r),attack=mode==='defense'&&reserved.filter(s=>s.targetId===target.id&&s.attack).length<6;
    slot(q,attack,Math.abs(delta)*2);
   }
   if(!candidates.length)mode='ligne';
  }
  if(mode==='retour'){
   add(home,false,scorePos(home));
   for(let i=0;i<8;i++){const a=i*Math.PI/4,q={x:home.x+Math.cos(a)*2,z:home.z+Math.sin(a)*2};add(q,false,scorePos(q)+2);}
  }
  if(retreat&&!candidates.length){
   const radius=Math.min(80,Math.max(d+7,10));
   if(d<70)for(const delta of [0,.45,-.45,.9,-.9,1.4,-1.4]){const q=point(base+delta,radius);if(heroes.every(h=>dist(h,q)>dist(h,m)+1))add(q,false,scorePos(q)-cover(q.x,q.z)*2);}
   // Dos au mur : se défendre plutôt que rester immobile.
   if(!candidates.length&&d<=reach&&!(m.rout>0)&&cmd.phase!=='repli'){mode='ligne';}
  }
  if(mode==='tir'){
   const range=m.def.ranged;
   for(const r of [range*.68,range*.48,range*.88])for(let i=0;i<12;i++){
    const a=base+i*Math.PI/6,q=point(a,r);
    if(los(q.x,q.z,target.x,target.z))add(q,false,scorePos(q,Math.abs(r-range*.68)*.7+(ligneLibre({...m,...q},target,all.filter(o=>o!==m))?0:5))-cover(q.x,q.z)*2-clamp(height(q.x,q.z)-height(target.x,target.z),-2,2));
   }
   if(d>range*.48&&d<range*.94&&los(m.x,m.z,target.x,target.z)&&ligneLibre(m,target,all))
    add({x:m.x,z:m.z},false,-3-cover(m.x,m.z));
   if(!candidates.length)mode='ligne';
  }
  if(mode==='ligne'||mode==='flanc'){
   for(let ring=0;ring<4;ring++){
    const r=ring===0?reach-.48:reach+1.5+(ring-1)*2.1,k=ring===0?6:8+ring*4;
    for(let i=0;i<k;i++){const a=i*2*Math.PI/k,q=point(a,r);
     if(ring===0&&reserved.filter(s=>s.targetId===target.id&&s.attack).length>=6)continue;
     const flank=mode==='flanc'?Math.abs(Math.abs(Math.atan2(Math.sin(a-base),Math.cos(a-base)))-1.2)*2:0;
     add(q,ring===0,scorePos(q,ring*90+flank));
    }
    if(candidates.length)break;
   }
  }
  candidates.sort((a,b)=>a.score-b.score);
  const q=candidates[0];
  if(q){if(!q.attack&&(mode==='ligne'||mode==='flanc'))mode='reserve';reserved.push({...q,rad,targetId:target.id});}
  else if(mode!=='repli')mode='attente';
  if(mode!=='repli'&&mode!=='retour')pressure.set(target.id,(pressure.get(target.id)||0)+1);
  plans.set(m.id,{x:q?.x??m.x,z:q?.z??m.z,attack:!!q?.attack,target,mode,role:p.role,but:p.but,ratio,morale,rad,command:{...cmd,escort:cmd.escort?.id??null}});
 }
 return plans;
}
export const CONSEILS_COMBAT={
 orques:'Les plus robustes prennent la première ligne ; les éclaireurs restent à distance. Le meneur rassemble les guerriers ; certains protègent les tireurs.',
 gobelins:'Les petites créatures cherchent le nombre ; blessées ou isolées, elles peuvent rompre le combat. Lorsqu’elles perdent leur chef, elles peuvent se regrouper ou fuir ensemble.',
 morts_vivants:'Les morts ne connaissent pas la peur ordinaire ; leurs tireurs restent en retrait.',
 brigands:'Les brigands cherchent une compagnie vulnérable et peuvent renoncer si elle résiste. Certains restent près des arbalétriers, et une bande affaiblie peut se retirer ensemble.',
 hommes_betes:'Les hommes-bêtes mobiles cherchent à contourner la première ligne.',
};
export function conseilCombat(f){return CONSEILS_COMBAT[f]||null;}

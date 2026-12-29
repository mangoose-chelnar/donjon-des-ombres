// Commandement local, sans connaissance de la carte globale. Les ordres sont
// recalculés à partir des membres présents et de la mémoire du plan précédent.
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mean=(a,key)=>a.reduce((s,v)=>s+key(v),0)/Math.max(1,a.length);
const centre=a=>({x:mean(a,m=>m.x),z:mean(a,m=>m.z)});
const idOrder=(a,b)=>String(a.id).localeCompare(String(b.id));
const hp=m=>Math.max(0,Math.min(1,m.hp/m.def.hp));
export function discipline(m,p){
 if(m.def.undead)return 1;
 if(m.def.boss)return .94;
 if(/^orque|^troll/.test(m.type))return .78;
 if(/^gobelin|^snotling|^skaven/.test(m.type))return .35;
 if(/^hobgobelin|^brigand|^pillard/.test(m.type))return .65;
 if(p.faction==='loups')return .58;
 return .7;
}
export function commandement(active,heroes,{profil,allies,power,los,cover,blocked,previous}){
 const result=new Map(),rest=[...active].sort(idOrder);
 while(rest.length){
  const seed=rest.shift(),members=[seed];
  // Un même camp peut fournir plusieurs bandes à des distances différentes.
  for(let i=rest.length-1;i>=0;i--)if(allies(seed,rest[i])&&d(seed,rest[i])<=32){members.push(rest[i]);rest.splice(i,1);}
  const c=centre(members),near=heroes.filter(h=>d(h,c)<38),foes=near.length?near:heroes;
  const target=[...foes].sort((a,b)=>d(a,c)-d(b,c))[0];
  const ratio=members.reduce((s,m)=>s+power(m),0)/Math.max(1,foes.reduce((s,h)=>s+(h.power??12),0));
  const morale=mean(members,m=>Math.max(0,Math.min(1,.68+(ratio-1)*.25+(hp(m)-.65)*.55-(m.fear||0)*.10)));
  const disc=mean(members,m=>discipline(m,profil(m))),health=mean(members,hp),fearless=members.every(m=>profil(m).fearless);
  const old=members.map(m=>previous.get(m.id)?.command).filter(Boolean).sort((a,b)=>b.size-a.size||b.ticks-a.ticks)[0];
  const rank=m=>power(m)*(.5+discipline(m,profil(m)))+(m.def.boss?100:0)+(profil(m).role==='avant-garde'?10:0);
  const eligible=members.filter(m=>!(m.rout>0)&&hp(m)>.18);
  const candidates=(eligible.length?eligible:members).sort((a,b)=>rank(b)-rank(a)||idOrder(a,b));
  const former=candidates.find(m=>m.id===old?.leader);
  const leader=former||candidates[0];
  const loss=!!old&&old.leader!==leader.id&&!active.some(m=>m.id===old.leader);
  const defending=members.filter(m=>profil(m).but==='defendre').length>members.length/2;
  const opportunist=members.some(m=>['brigands','skavens','loups','hommes-betes'].includes(profil(m).faction)||/^gobelin/.test(m.type));
  const ranged=members.filter(m=>profil(m).role==='tir'&&!(m.rout>0)&&hp(m)>.25);
  const melee=members.filter(m=>profil(m).role!=='tir'&&!(m.rout>0)&&hp(m)>.25);
  let phase='assaut';
  // La discipline retarde la rupture ; les gardiens résistent davantage.
  const limit=.48-disc*.21-(defending?.10:0);
  if(members.length>=3&&!fearless&&((ratio<.85&&morale<limit&&(health<.65||mean(members,m=>m.fear||0)>1))||(old?.phase==='repli'&&ratio<1.1&&morale<limit+.20)))phase='repli';
  else if(members.length>=3&&!fearless&&(loss||old?.phase==='ralliement'&&old.ticks<4))phase='ralliement';
  else if(members.length>=3&&defending&&ratio<1.35)phase='defense';
  else if(members.length>=3&&opportunist&&d(c,target)>11&&members.filter(m=>cover(m.x,m.z)>0&&!los(m.x,m.z,target.x,target.z)).length>=Math.ceil(members.length/2)&&(!old||old.phase==='embuscade'&&old.ticks<5))phase='embuscade';
  else if(members.length>=3&&opportunist&&ratio<1.2&&ranged.length)phase='harcelement';
  const ticks=old?.phase===phase?old.ticks+1:1;
  let dx=c.x-target.x,dz=c.z-target.z,len=Math.hypot(dx,dz);if(len<.1){dx=1;dz=0;len=1;}dx/=len;dz/=len;
  // Point de rassemblement commun, à l'écart de la cible. On le maintient
  // tant que le groupe l'approche, puis on le décale au besoin.
  let anchor={x:c.x+dx*(phase==='repli'?9:3),z:c.z+dz*(phase==='repli'?9:3)};
  if(old?.phase===phase&&old.anchor&&d(c,old.anchor)>3&&d(target,old.anchor)>7)anchor=old.anchor;
  if(phase==='defense')anchor=old?.phase==='defense'&&old.anchor?old.anchor:{x:leader.x,z:leader.z};
  if(blocked(anchor.x,anchor.z,.5)){
   const alternatives=[-.6,.6,-1.2,1.2].map(a=>({x:c.x+9*(dx*Math.cos(a)-dz*Math.sin(a)),z:c.z+9*(dx*Math.sin(a)+dz*Math.cos(a))})).filter(q=>!blocked(q.x,q.z,.5)&&d(q,target)>d(c,target));
   anchor=alternatives[0]||c;
  }
  // Une avant-garde reste offensive : une seule escorte par tireur, jamais
  // plus de la moitié des combattants rapprochés. Pas d'escorte pour un solo.
  const escorts=new Map(),used=new Set();
  if(members.length>=4&&ranged.length&&melee.length>=3&&disc>=.45&&phase!=='repli'&&phase!=='ralliement'){
   for(const archer of ranged.sort(idOrder)){
    if(used.size>=Math.floor(melee.length/2))break;
    const guard=melee.filter(m=>!used.has(m.id)&&m.id!==leader.id&&d(m,archer)<16).sort((a,b)=>(profil(a).role==='avant-garde'?-5:0)-(profil(b).role==='avant-garde'?-5:0)+d(a,archer)-d(b,archer)||idOrder(a,b))[0];
    if(guard){escorts.set(guard.id,archer);used.add(guard.id);}
   }
  }
  for(const [index,m] of members.sort(idOrder).entries())result.set(m.id,{leader:leader.id,leaderName:leader.def.name,phase,ticks,size:members.length,ratio,morale,discipline:disc,anchor,dx,dz,index,escort:escorts.get(m.id)||null,commandant:m.id===leader.id,loss});
 }
 return result;
}

// Renforts déjà présents : pas de création ni de téléportation. Le signal est
// limité au voisinage d'un combattant et à sa bande.
export function renfortsLocaux(monsters,heroes,{allies,los}){
 const active=monsters.filter(m=>m.state==='chase'&&!(m.rout>0)&&m.commandPhase!=='repli'&&!m.dying&&!m.gone&&!m.def.prey&&m.hp>0);
 return monsters.filter(m=>m.state==='idle'&&!m.dying&&!m.gone&&!m.def.prey&&m.hp>0&&heroes.some(h=>d(h,m)<48&&(m.mission!=='defendre'||!Number.isFinite(m.hx)||d(h,{x:m.hx,z:m.hz})<38))&&active.some(a=>allies(m,a)&&d(a,m)<=22&&(d(a,m)<12||los(a.x,a.z,m.x,m.z))));
}

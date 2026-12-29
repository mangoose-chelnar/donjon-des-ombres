// Moteur sans dépendance d'affichage : testable sous Node, adaptateur dans game.js.
export function validTarget(origin,target,range,los) {
  return !!target && !target.dying && !target.gone && Math.hypot(target.x-origin.x,target.z-origin.z)<=range && los(origin.x,origin.z,target.x,target.z);
}
export function targetsAround(list,center,radius,los) {
  return list.filter(m=>!m.dying&&!m.gone&&!m.def?.prey&&Math.hypot(m.x-center.x,m.z-center.z)<=radius&&los(center.x,center.z,m.x,m.z));
}
export function addStatus(m,e,source) {
  if(m.dying||m.gone)return false;
  // Les chefs résistent aux contrôles durs ; les morts-vivants ne prennent pas la fuite.
  if((e.type==='fear'||e.type==='root')&&m.def?.boss || e.type==='fear'&&m.def?.undead)return false;
  if(e.type==='fear'){m.rout=Math.max(m.rout||0,e.duration);return true;}
  if(!['dot','slow','root','blind','weaken'].includes(e.type))return false;
  const s=m.arcStatus??={},old=s[e.type];
  // Pas d'empilement infini : le plus puissant prime, la durée peut être rafraîchie.
  if(old&&old.power>e.power){old.left=Math.max(old.left,e.duration);return true;}
  s[e.type]={power:e.power,left:Math.max(old?.left||0,e.duration),source,clock:old?.clock||0};
  return true;
}
export function statusPower(m,type) {return m.arcStatus?.[type]?.left>0?m.arcStatus[type].power:0;}
export function speedFactor(m) {return statusPower(m,'root')?0:Math.max(.15,1-statusPower(m,'slow'));}
export function tickStatuses(m,dt,hit) {
  if(!m.arcStatus)return;
  for(const [type,s] of Object.entries(m.arcStatus)){
    const elapsed=Math.min(dt,s.left);s.left-=elapsed;
    if(type==='dot'){s.clock+=elapsed;while(s.clock>=1&&!m.dying&&!m.gone){s.clock-=1;hit(m,s.power,s.source);}}
    if(s.left<=1e-8)delete m.arcStatus[type];
  }
}
// runEffect reçoit des fonctions de l'adaptateur ; tous les effets du catalogue ont un comportement réel.
export function runEffects(effects,source,target,ctx) {
  let damage=0;
  for(const e of effects){
    if(e.type==='damage'){
      if(!target||target.dying||target.gone)continue;
      const n=ctx.roll(e.min,e.max)+ctx.bonus;damage+=Math.min(target.hp,n);ctx.hit(target,n,source);
    }else if(e.type==='leech'){if(damage>0)ctx.heal(source,Math.max(1,Math.floor(damage*e.power)));}
    else if(e.type==='heal')ctx.heal(target,ctx.roll(e.min,e.max)+ctx.bonus);
    else if(e.type==='buff')ctx.buff(e.key,e.duration);
    else if(target) addStatus(target,e,source);
  }
  return damage;
}

// CC0 — projection non destructive d'une cargaison entre deux ticks quotidiens.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function fractionVoyage(time, pop) {
  const d=Math.floor(time/1440)-(pop.day0??0);
  if(d<pop.day)return 0;
  if(d>pop.day)return 1;
  // Les marchands se reposent de 20h à 6h ; le budget journalier est réparti en journée.
  return clamp((time%1440-360)/840,0,1);
}
export function curseurConvoi(s,c,fraction,edges=Object.fromEntries(s.edges.map(e=>[e.id,e]))) {
  if(c.status!=='route'||!c.path?.length||c.index>=c.path.length)return null;
  let index=c.index,progress=c.progress,budget=clamp(fraction,0,1)*s.settings.speed;
  for(let i=0;i<c.path.length;i++){
    const seg=c.path[index],e=edges[seg.id];if(!e||!Number.isFinite(e.length)||e.length<=0)return null;
    const closed=e.closedUntil>s.day+1;
    if(closed||budget<e.length-progress||index===c.path.length-1)
      return {seg,edge:e,fraction:clamp((progress+(closed?0:budget))/e.length,0,1),blocked:closed,arrived:!closed&&index===c.path.length-1&&progress+budget>=e.length};
    budget=Math.max(0,budget-(e.length-progress));index++;progress=0;
  }
  return null;
}
const curves=new WeakMap();
function curve(points) {
  let c=curves.get(points);if(c)return c;
  const pts=points.filter((p,i)=>!i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>.001),cum=[0];
  for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  c={pts,cum,total:cum.at(-1)};curves.set(points,c);return c;
}
export function positionSurRoute(points,fraction,reverse=false) {
  const {pts,cum,total}=curve(points);if(pts.length<2||!total)return null;
  const d=total*(reverse?1-clamp(fraction,0,1):clamp(fraction,0,1));
  let lo=1,hi=pts.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<d)lo=m+1;else hi=m}
  const a=pts[lo-1],b=pts[lo],t=(d-cum[lo-1])/(cum[lo]-cum[lo-1]),dir=reverse?-1:1;
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
  return {gx:a[0]+dx*t,gz:a[1]+dz*t,yaw:Math.atan2(dx*dir,dz*dir),dx:dx/l*dir,dz:dz/l*dir};
}
export function distanceCorde(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}

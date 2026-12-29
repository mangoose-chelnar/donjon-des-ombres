// CC0 — projection d'une zone existante sur une grille locale X/Z. Aucun terrain inventé.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const TACTICAL_FLAGS={SOLID:1,STEEP:2,LOS:4};
export function creerGrille(zone,centre,{size=100,step=.5,heightAt=zone.heightAt}={}){
 if(!zone?.solidAt||typeof heightAt!=='function'||!Number.isFinite(step)||step<.25||step>2||size<10||size>200)throw Error('Grille invalide');
 const n=Math.ceil(size/step),x0=Math.floor((centre.x-n*step/2)/step)*step,z0=Math.floor((centre.z-n*step/2)/step)*step;
 const count=n*n,g={n,step,x0,z0,level:new Float32Array(count),flags:new Uint8Array(count),cost:new Float32Array(count),ready:false,phase:0,row:0,zone};
 g.point=i=>({x:x0+(i%n+.5)*step,z:z0+(Math.floor(i/n)+.5)*step,y:g.level[i]});
 g.index=(x,z)=>{let c=Math.floor((x-x0)/step),r=Math.floor((z-z0)/step);return c>=0&&c<n&&r>=0&&r<n?r*n+c:-1};
 // Deux passes progressives : hauteur/obstacles, puis pente et coût.
 g.advance=(rows=8)=>{let remain=rows;while(remain--&&!g.ready){const r=g.row;
  for(let c=0;c<n;c++){let i=r*n+c,{x,z}=g.point(i);
    if(g.phase===0){const y=heightAt(x,z);g.level[i]=Number.isFinite(y)?y:0;
      if(!Number.isFinite(y)||zone.solidAt(x,z)||zone.solidAt(x-step*.36,z)||zone.solidAt(x+step*.36,z)||zone.solidAt(x,z-step*.36)||zone.solidAt(x,z+step*.36))g.flags[i]|=1;
      if(zone.solidAt(x,z,true))g.flags[i]|=4;
    }else{const y=g.level[i],neighbors=[c?i-1:i,c<n-1?i+1:i,r?i-n:i,r<n-1?i+n:i];
      // La pente locale est estimée par les quatre voisins ; les murs restent indépendants.
      const rise=Math.max(...neighbors.map(j=>Math.abs(g.level[j]-y))),slope=Math.atan(rise/step)*180/Math.PI;
      if(slope>43)g.flags[i]|=2;g.cost[i]=1+Math.min(3,slope/20);
    }}
  g.row++;if(g.row>=n){g.row=0;g.phase++;if(g.phase===2)g.ready=true}
 }return g.ready};
 g.refresh=(x,z,r=3)=>{if(!g.ready)return;const lo=g.index(x-r,z-r),hi=g.index(x+r,z+r);
  // Actualise les portes/gates et obstacles dynamiques d'une petite zone sans changer le relief.
  for(let j=Math.max(0,Math.floor((z-r-z0)/step));j<=Math.min(n-1,Math.floor((z+r-z0)/step));j++)for(let c=Math.max(0,Math.floor((x-r-x0)/step));c<=Math.min(n-1,Math.floor((x+r-x0)/step));c++){let i=j*n+c,p=g.point(i);g.flags[i]&=2;if(zone.solidAt(p.x,p.z)||zone.solidAt(p.x-step*.36,p.z)||zone.solidAt(p.x+step*.36,p.z)||zone.solidAt(p.x,p.z-step*.36)||zone.solidAt(p.x,p.z+step*.36))g.flags[i]|=1;if(zone.solidAt(p.x,p.z,true))g.flags[i]|=4;}
 };
 return g;
}
export function libre(g,i,radius=.28){if(i<0||i>=g.flags.length||g.flags[i]&3)return false;const {n,step}=g,x=i%n,y=Math.floor(i/n),steps=Math.ceil(radius/step);for(let dy=-steps;dy<=steps;dy++)for(let dx=-steps;dx<=steps;dx++){if(!dx&&!dy)continue;if(Math.hypot(Math.max(0,Math.abs(dx)-.5)*step,Math.max(0,Math.abs(dy)-.5)*step)>radius)continue;if(x+dx<0||x+dx>=n||y+dy<0||y+dy>=n||g.flags[(y+dy)*n+x+dx]&3)return false}return true}
export function procheLibre(g,x,z,radius=.28,max=3){let i=g.index(x,z);if(libre(g,i,radius))return i;if(i<0)return -1;let best=-1,bd=Infinity;const p=g.point(i),n=Math.ceil(max/g.step);for(let dz=-n;dz<=n;dz++)for(let dx=-n;dx<=n;dx++){let j=g.index(p.x+dx*g.step,p.z+dz*g.step),d=Math.hypot(dx,dz)*g.step;if(d<bd&&d<=max&&libre(g,j,radius)){best=j;bd=d}}return best}
class Heap{constructor(){this.a=[]}push(i,f){let a=this.a,j=a.length;a.push([i,f]);while(j){let p=(j-1)>>1;if(a[p][1]<=f)break;a[j]=a[p];j=p}a[j]=[i,f]}pop(){let a=this.a,b=a[0],last=a.pop();if(a.length){let j=0;while(j*2+1<a.length){let c=j*2+1;if(c+1<a.length&&a[c+1][1]<a[c][1])c++;if(a[c][1]>=last[1])break;a[j]=a[c];j=c}a[j]=last}return b}}
export function chemin(g,from,to,{radius=.28,maxNodes=16000,occupied=null}={}){
 if(!g.ready)return null;const start=procheLibre(g,from.x,from.z,radius,2),end=procheLibre(g,to.x,to.z,radius,2);if(start<0||end<0)return null;if(start===end)return [g.point(end)];
 const n=g.n,N=g.flags.length,dist=new Float32Array(N);dist.fill(Infinity);const prev=new Int32Array(N);prev.fill(-1);const done=new Uint8Array(N),heap=new Heap(),ex=end%n,ez=Math.floor(end/n);
 const h=i=>Math.hypot(i%n-ex,Math.floor(i/n)-ez);dist[start]=0;heap.push(start,h(start));let count=0;
 while(heap.a.length&&count++<maxNodes){const [i]=heap.pop();if(done[i])continue;done[i]=1;if(i===end){let a=[g.point(end)];for(let j=prev[end];j>=0&&j!==start;j=prev[j])a.push(g.point(j));return a.reverse()}
  const x=i%n,z=Math.floor(i/n);for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;let nx=x+dx,nz=z+dz;if(nx<0||nx>=n||nz<0||nz>=n)continue;let j=nz*n+nx;if(done[j]||!libre(g,j,radius)||occupied?.(j)&&j!==end)continue;if(dx&&dz&&(!libre(g,z*n+nx,radius)||!libre(g,nz*n+x,radius)))continue;let nd=dist[i]+Math.hypot(dx,dz)*g.cost[j];if(nd<dist[j]-.0001){dist[j]=nd;prev[j]=i;heap.push(j,nd+h(j))}}
 }return null
}
export const rayonUnite=m=>clamp((m?.def?.h??1.8)*.26,.28,1.05);
export function slotsEngagement(units,centre,blocked=()=>false){
 let used=[],out=new Map(),sorted=units.filter(m=>!m.dying&&!m.def?.prey&&m.state==='chase').sort((a,b)=>Math.hypot(a.x-centre.x,a.z-centre.z)-Math.hypot(b.x-centre.x,b.z-centre.z)||String(a.id).localeCompare(String(b.id)));
 for(const m of sorted){const rad=rayonUnite(m),angle=Math.atan2(m.z-centre.z,m.x-centre.x);let chosen=null,score=Infinity;
  for(let ring=0;ring<4;ring++){const k=6+ring*6,R=2.35+ring*2.15+rad*.35;
    for(let i=0;i<k;i++){let a=i*2*Math.PI/k+(ring%2?.15:0),x=centre.x+Math.cos(a)*R,z=centre.z+Math.sin(a)*R;if(blocked(x,z,rad)||used.some(p=>Math.hypot(x-p.x,z-p.z)<rad+p.rad+.22))continue;
      let s=ring*100+Math.hypot(x-m.x,z-m.z)+Math.abs(Math.atan2(Math.sin(a-angle),Math.cos(a-angle)))*.12;if(s<score){score=s;chosen={x,z,rad,attack:ring===0,ring}}}
    if(chosen)break;
  }if(chosen){used.push(chosen);out.set(m.id,chosen)}
 }return out
}
// Autoriser une sortie d'un chevauchement initial, jamais une aggravation.
export function mouvementSepare(m,dx,dz,units,centre,blocked){
 const len=Math.hypot(dx,dz),r=rayonUnite(m);if(!len)return false;let angles=[0,.45,-.45,.9,-.9,1.57,-1.57];
 const penetration=(x,z)=>{let p=(Array.isArray(centre)?centre:[centre]).reduce((sum,c)=>sum+Math.max(0,r+.52-Math.hypot(x-c.x,z-c.z)),0);for(const o of units){if(o===m||o.dying||o.gone)continue;p+=Math.max(0,r+rayonUnite(o)+.08-Math.hypot(x-o.x,z-o.z))}return p};
 const old=penetration(m.x,m.z);for(const a of angles){let x=m.x+dx*Math.cos(a)-dz*Math.sin(a),z=m.z+dx*Math.sin(a)+dz*Math.cos(a);if(!blocked(x,z,r)&&penetration(x,z)<=Math.max(.00001,old-.00001)){m.x=x;m.z=z;return true}}return false
}


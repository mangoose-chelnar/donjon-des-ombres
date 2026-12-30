import fs from 'node:fs';
import {DB,registerExtension} from '../src/registry.js';
import {initProvince,roadPoints,placesNear,layoutOf} from '../src/province.js';
import {initRivers,riverNear} from '../src/rivers.js';
import {biomeAt,height} from '../src/terrain.js';
import {lieuxProches} from '../src/lieux-remarquables.js';
import {TYPES_RURAUX} from '../src/sites-ruraux-recettes.js';
import base from '../content/base.js';
import places from '../content/stirland-localites.js';
import rivers from '../content/stirland-rivieres.js';
registerExtension(base);initRivers(rivers);initProvince(places);
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296};
const types=Object.keys(TYPES_RURAUX),sites=[],counts={};
const segGrid=new Map(),cell=300,key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
const edges=DB.province.edges.map(e=>({e,pts:roadPoints(e)}));
for(const {pts} of edges)for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i];for(let x=Math.floor((Math.min(a[0],b[0])-40)/cell);x<=Math.floor((Math.max(a[0],b[0])+40)/cell);x++)for(let z=Math.floor((Math.min(a[1],b[1])-40)/cell);z<=Math.floor((Math.max(a[1],b[1])+40)/cell);z++){let k=x+','+z;if(!segGrid.has(k))segGrid.set(k,[]);segGrid.get(k).push([a,b]);}}
const roadDist=(x,z)=>Math.min(Infinity,...(segGrid.get(key(x,z))||[]).map(([a,b])=>{let dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)}));
const dry=(x,z,m=0)=>{const r=riverNear(x,z);return !r||r.d>r.w+m};
const slope=(x,z,r=8)=>Math.max(Math.abs(height(x+r,z,[])-height(x-r,z,[])),Math.abs(height(x,z+r,[])-height(x,z-r,[])))/(2*r);
for(const {e,pts} of edges){
 const seed=e.a.id+'>'+e.b.id;if(e.a.gate||e.b.gate||pts.length<8)continue;
 let travelled=0,last=-1700,order=0;
 for(let i=1;i<pts.length-1;i++){
  const p=pts[i],q=pts[i-1];travelled+=Math.hypot(p[0]-q[0],p[1]-q[1]);if(travelled-last<1800||i%3!==0||hash(seed+':'+i)>.22)continue;
  const dx=p[0]-q[0],dz=p[1]-q[1],len=Math.hypot(dx,dz)||1;
  for(let trial=0;trial<6;trial++){
   const k=seed+':'+i+':'+trial,side=trial%2?1:-1,off=65+Math.floor(hash(k)*110);
   const x=Math.round(p[0]-dz/len*off*side),z=Math.round(p[1]+dx/len*off*side),b=biomeAt(x,z),r=riverNear(x,z);
   const nearby=placesNear(x,z,6500).sort((a,b)=>Math.hypot(x-a.gx,z-a.gz)-Math.hypot(x-b.gx,z-b.gz));
   const parent=nearby.find(a=>!a.type&&!a.gate);if(!parent||Math.hypot(x-parent.gx,z-parent.gz)>6500||Math.min(Math.hypot(x-e.a.gx,z-e.a.gz),Math.hypot(x-e.b.gx,z-e.b.gz))>8000)continue;
   if(nearby.some(a=>Math.hypot(x-a.gx,z-a.gz)<Math.max(350,layoutOf(a).flat+80))||lieuxProches(x,z,120).length||sites.some(s=>Math.hypot(x-s.gx,z-s.gz)<650))continue;
   if(b.marsh>.55||b.mount>.55||slope(x,z)>.24)continue;
   let choices=r&&r.d-r.w<65&&r.d-r.w>25?['moulin','moulin','ferme']:b.forest>.48?['charbonniere','scierie','scierie','hameau','ferme']:b.hills>.45||b.mount>.12?['mine','carriere','bergerie','etable','hameau']:['ferme','ferme','hameau','verger','bergerie','etable','porcherie','relais','moulin'];
   let type=choices[Math.floor(hash(k+'type')*choices.length)];if(type==='moulin'&&(!r||r.d-r.w>65||r.d-r.w<25))type='ferme';
   const rad=TYPES_RURAUX[type].r;if(!dry(x,z,rad+2)||roadDist(x,z)<rad+12)continue;
   let valid=true;for(let t=0;t<=1;t+=.05){const xx=p[0]+(x-p[0])*t,zz=p[1]+(z-p[1])*t;if(!dry(xx,zz,5)||slope(xx,zz,5)>.36){valid=false;break}}if(!valid)continue;
   const id='rural:'+seed+':'+order++;last=travelled;counts[type]=(counts[type]||0)+1;
   sites.push({id,type,name:TYPES_RURAUX[type].nom+' '+parent.name+' — '+(counts[type]),gx:x,gz:z,rx:Math.round(p[0]),rz:Math.round(p[1]),parent:parent.id,r:rad});break;
  }
 }
}
const data='// Catalogue généré ; voir tools/generer-sites-ruraux.mjs.\nexport default '+JSON.stringify(sites)+';\n';
fs.writeFileSync(new URL('../content/stirland-sites-ruraux.js',import.meta.url),data);console.log(sites.length,counts);

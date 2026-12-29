import fs from 'node:fs';
import assert from 'node:assert/strict';
import { DB, registerExtension } from '../src/registry.js';
import { initRivers, riverNear, RIVERS, toLonLat } from '../src/rivers.js';
import { initProvince, roadPoints } from '../src/province.js';
import { biomeAt, height } from '../src/terrain.js';
import { crownOf } from '../src/farmland.js';
import { torrentsIn } from '../src/torrents.js';
import { TYPES, GRAINE, alea, TYPE_SUITABLE } from '../src/lieux-remarquables-types.js';
initRivers((await import('../content/stirland-rivieres.js')).default);
registerExtension((await import('../content/base.js')).default);
initProvince((await import('../content/stirland-localites.js')).default);
const P=DB.province, seed=Number(process.argv.find(a=>a.startsWith('--seed='))?.split('=')[1]??GRAINE),R=alea(seed);
const names=['des Cendres','du Veilleur','des Trois Lunes','des Corneilles','du Silence','du Voile','des Vents','du Fer','de la Brume','des Ronces','de l’Aube','des Ombres','du Serment','des Chouettes','de la Lanterne','de l’Hiver','de la Veuve','des Échos','des Errants','du Silex','des Roseaux','du Chardon','du Cerf','du Val Noir','du Sureau','de la Lierre','des Noyers','du Givre','des Pierres Rouges','du Pèlerin'];
const towns=P.list.filter(p=>!p.type), used=new Set(), candidates=[], spacing=2200;
const C=1000, grid=new Map(), key=(x,z)=>Math.floor(x/C)+','+Math.floor(z/C);
const add=(a,b)=>{for(let iz=Math.floor((Math.min(a[1],b[1])-80)/C);iz<=Math.floor((Math.max(a[1],b[1])+80)/C);iz++)for(let ix=Math.floor((Math.min(a[0],b[0])-80)/C);ix<=Math.floor((Math.max(a[0],b[0])+80)/C);ix++){let k=ix+','+iz;if(!grid.has(k))grid.set(k,[]);grid.get(k).push([a,b])}};
for(const e of P.edges){const pts=roadPoints(e);for(let i=1;i<pts.length;i++)add(pts[i-1],pts[i])}
const seg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
const roadDist=(x,z)=>Math.min(Infinity,...(grid.get(key(x,z))||[]).map(([a,b])=>seg(x,z,a,b)));
function candidate(x,z){
 x=Math.floor(x/96)*96+48;z=Math.floor(z/96)*96+48;
 const k=x+','+z;if(used.has(k))return;used.add(k);
 let nearest=null,d=Infinity;for(const p of P.list){const q=Math.hypot(p.gx-x,p.gz-z);if(q<d){nearest=p;d=q}if(q<1250+1.6*crownOf(p))return}
 if(d<1500||d>18000||roadDist(x,z)<75)return;
 const river=riverNear(x,z);if(river&&river.d<river.w+35)return;
 const b=biomeAt(x,z),h=height(x,z,[]),slope=Math.max(...[[24,0],[-24,0],[0,24],[0,-24]].map(([dx,dz])=>Math.abs(height(x+dx,z+dz,[])-h)/24));
 if(slope>.48)return;
 const tw=torrentsIn(x-48,z-48,96,26);
 if(tw.lakes.some(l=>Math.hypot(x-l.x,z-l.z)<l.r+35)||tw.segs.some(s=>seg(x,z,[s.ax,s.az],[s.bx,s.bz])<s.w+35))return;
 const [lon,lat]=toLonLat(x,z);
 candidates.push({gx:x,gz:z,lon,lat,nearest:nearest.id,d:Math.round(d),b,river,slope,alt:Math.round(h)||0});
}
for(let i=0;i<18000;i++){const p=towns[Math.floor(R()*towns.length)],a=R()*Math.PI*2,d=1900+R()*15000;candidate(p.gx+Math.cos(a)*d,p.gz+Math.sin(a)*d)}
// Échantillonnage spécifique des berges, hors du lit, pour les curiosités fluviales.
for(const river of RIVERS)for(let i=0;i<river.pts.length-1;i+=3){let a=river.pts[i],b=river.pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,off=100+R()*90;for(const side of [-1,1])candidate((a[0]+b[0])/2-dz/len*off*side,(a[1]+b[1])/2+dx/len*off*side)}
const chosen=[], limits={};for(const [t,def] of Object.entries(TYPES).sort((a,b)=>candidates.filter(c=>TYPE_SUITABLE(a[0],c.b,c.river,c.slope)).length-candidates.filter(c=>TYPE_SUITABLE(b[0],c.b,c.river,c.slope)).length)){
 let n=0;for(const c of candidates){if(n>=def.q)break;if(!TYPE_SUITABLE(t,c.b,c.river,c.slope)||chosen.some(o=>Math.hypot(o.gx-c.gx,o.gz-c.gz)<spacing))continue;
 const localName=P.byId[c.nearest].name;let name=def.prefix+' '+names[n%names.length]+' · '+localName;
 const id='lr-'+t+'-'+c.gx+'-'+c.gz, r=def.r, variant=Math.floor(R()*4294967295);
 chosen.push({id,type:t,name,gx:c.gx,gz:c.gz,lon:+c.lon.toFixed(6),lat:+c.lat.toFixed(6),r,variant,proche:c.nearest,distance:c.d,alt:c.alt});n++;
 }limits[t]={objectif:def.q,places:n};}
const sites=chosen.sort((a,b)=>a.id.localeCompare(b.id));
assert.equal(new Set(sites.map(s=>s.id)).size,sites.length);
let min=Infinity, minRoad=Infinity, minTown=Infinity;for(let i=0;i<sites.length;i++){const a=sites[i];minRoad=Math.min(minRoad,roadDist(a.gx,a.gz));minTown=Math.min(minTown,a.distance);for(let j=i+1;j<sites.length;j++)min=Math.min(min,Math.hypot(a.gx-sites[j].gx,a.gz-sites[j].gz));assert.ok(a.r<40);assert.equal(a.gx%96,48);assert.equal(Math.abs(a.gz%96),48)}
assert.ok(min>=spacing&&minRoad>=75&&minTown>=1500);
const data={version:1,seed,sites};
if(process.argv.includes('--verify'))assert.deepEqual(data,(await import('../content/stirland-lieux-remarquables.js')).default);
if(process.argv.includes('--json'))fs.writeFileSync(new URL('../content/stirland-lieux-remarquables.json',import.meta.url),JSON.stringify(data,null,2));
if(process.argv.includes('--write'))fs.writeFileSync(new URL('../content/stirland-lieux-remarquables.js',import.meta.url),'// Catalogue original généré par tools/lieux-remarquables.mjs — ne pas régénérer les sauvegardes sans conserver la graine.\nexport default '+JSON.stringify(data,null,1)+';\n');
console.log(JSON.stringify({version:1,seed,sites:sites.length,candidats:candidates.length,types:limits,distanceMinSites:Math.round(min),distanceMinRoute:Math.round(minRoad),distanceMinLocalite:minTown},null,2));

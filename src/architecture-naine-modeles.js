import * as THREE from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {geometrieAtelier} from './atelier-metiers-modeles.js';
import {PALETTE} from './atelier-metiers-recettes.js';
import {detailNain} from './rendu-architecture.js';
import {piecesNaine} from './architecture-naine.js';
const materials={};
// Modèle en coordonnées locales du monde ; les supports reposent sur la terrasse, jamais sur un plan flottant.
export function modeleNaine(plan,ax,az,H){
 const lists={},blocks=[];
 const put=(p,x,z,y,angle)=>{const g=geometrieAtelier({...p,x,z,y,angle});(lists[(detailNain(p)?'d:':'c:')+p.mat]??=[]).push(g);};
 const block=(p,x,z,angle)=>{
  // La collision ne vise que les volumes au niveau du sol, pas les linteaux/couronnements.
  if(!p.solid||p.y>1.3)return;
  // Grille de cercles serrée, couverture des rectangles massifs et murs, sans boucher la porte.
  const n=Math.max(1,Math.ceil(p.w/1.05)),m=Math.max(1,Math.ceil(p.d/1.05)),c=Math.cos(angle),s=Math.sin(angle),r=Math.hypot(p.w/n,p.d/m)*.53;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=( (i+.5)/n-.5)*p.w,v=((j+.5)/m-.5)*p.d;blocks.push({x:x+c*u+s*v,z:z-s*u+c*v,r,los:p.h>1.2,remarkable:true});}
 };
 for(const p of piecesNaine(plan)){
  const [gx,gz]=plan.world(p.u,p.v),x=gx-ax,z=gz-az,angle=plan.angle+p.angle;
  const y=plan.base+p.y;
  put(p,x,z,y,angle);block(p,x,z,angle);
  // Semelle de pierre ajustée sous les volumes massifs. La terrasse couvre la cour,
  // les pièces qui débordent légèrement restent ancrées dans la pente.
  if(p.solid&&p.y===0){const ground=H(x,z),drop=Math.max(0,y-ground);if(drop>.08)put({...p,mat:'pierre',h:drop+.12},x,z,ground-.1,angle);}
 }
 // Pavage de l'approche suit exactement la hauteur retouchée, sans marche invisible.
 for(let v=plan.approche+2;v<plan.front-1;v+=3){
  for(const u of [-2.5,0,2.5]){const [gx,gz]=plan.world(u,v),x=gx-ax,z=gz-az,h=H(x,z);put({shape:'box',mat:'pierre',w:2.1,h:.07,d:1.5,solid:false,module:'dalle'},x,z,h-.04,plan.angle);}
 }
 const objects=[];for(const [key,gs] of Object.entries(lists)){const mat=key.slice(2),detail=key.startsWith('d:');const g=mergeGeometries(gs);gs.forEach(q=>q.dispose());materials[mat]??=new THREE.MeshLambertMaterial({color:PALETTE[mat],flatShading:true});const mesh=new THREE.Mesh(g,materials[mat]);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.archDetail=detail;objects.push(mesh);}
 const point={x:plan.borne[0]-ax,z:plan.borne[1]-az},entree={x:plan.entree[0]-ax,z:plan.entree[1]-az};
 return {objects,blocks,point,entree,architecture:plan.type};
}

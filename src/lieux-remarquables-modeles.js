import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { alea } from './lieux-remarquables-types.js';
import { moduleGeometrie, modulePourPiece } from './lieux-remarquables-kit.js';
import { geometriePatine, planPatine, patinerSurface, PATINES } from './lieux-remarquables-vieillissement.js';
// Modèles low-poly originaux, générés depuis des formes simples. x,z sont relatifs au lieu.
export function piecesDuLieu(s){
 const R=alea(s.variant), out=[],rot=R()*Math.PI*2;
 const put=(shape,mat,x,z,w,h,d,y=0,a=0,solid=true)=>{const xx=x*Math.cos(rot)-z*Math.sin(rot),zz=x*Math.sin(rot)+z*Math.cos(rot);out.push({shape,mat,x:xx,z:zz,w,h,d,y,a:a-rot,solid})};
 const b=(m,x,z,w,h,d,y=0,a=0,solid=true)=>put('box',m,x,z,w,h,d,y,a,solid);
 const cyl=(m,x,z,w,h,d=w,y=0,solid=true)=>put('cyl',m,x,z,w,h,d,y,0,solid);
 const rock=(m,x,z,w,h,d=w,y=0,solid=true)=>put('rock',m,x,z,w,h,d,y,R()*6.28,solid);
 const cone=(m,x,z,w,h,d=w,y=0,solid=true)=>put('cone',m,x,z,w,h,d,y,R()*6.28,solid);
 const ring=(n,r,fn)=>{for(let i=0;i<n;i++){let a=i*2*Math.PI/n;fn(Math.cos(a)*r,Math.sin(a)*r,a,i)}};
 switch(s.type){
 case 'tour':
   ring(12,5,(x,z,a,i)=>{if(i===2||i===3)return;b('stone',x,z,2.7,3+R()*5,1.4,0,-a+Math.PI/2)});
   rock('stone',-7,5,3,1.2,3);b('wood',4,4,3.8,.4,.6,0,.7);break;
 case 'chapelle':
   for(let z=-7;z<=7;z+=3.5){if(z!==0)b('stone',-5,z,1.2,2+R()*3,3.7);if(z!==3.5)b('stone',5,z,1.2,2+R()*3,3.7)}
   b('stone',0,-8,8,2.7,1.3);b('pale',0,-5,2.6,.9,1.6);b('stone',-3,8,2.2,5,1.2);b('stone',3,8,2.2,4.4,1.2);put('arch','pale',0,8,5.4,4.5,1.3,0,0,false);break;
 case 'manoir':
   for(let i=0;i<7;i++){const x=-9+i*3;b('stone',x,-8,3.1,1+R()*2,1.1);if(i!==3)b('stone',x,8,3.1,1.3+R()*1.7,1.1)}
   for(let j=0;j<5;j++){b('stone',-9,-6+j*3,1.1,1+R()*3,3.1);if(j%2)b('stone',9,-6+j*3,1.1,2+R()*2,3.1)}
   b('dark',-6,-3,2.2,7,2.2);b('wood',5,0,8,.35,.55,.0,.8);break;
 case 'menhirs':
   ring(11,10,(x,z,a,i)=>{if(i!==3)rock('stone',x,z,1.5,2.8+R()*2,1.2)});
   rock('pale',0,0,2.1,5,1.6);break;
 case 'tumulus':
   for(const [x,z] of [[-7,-3],[6,-4],[0,6]]){rock('earth',x,z,6,2.2,5);b('stone',x,z-3.5,.9,1.8,.5)}
   ring(7,12,(x,z)=>{rock('stone',x,z,.8,1.6+R(),.7)});break;
 case 'gibet':
   b('wood',-3,0,.5,5.9,.5);b('wood',3,0,.5,5.9,.5);b('wood',0,0,7,.6,.5,5.3,0,false);
   b('dark',-1.6,0,.08,1.4,.08,3.9,0,false);b('stone',0,5,3.1,.9,1.4);break;
 case 'dolmen':
   b('stone',-2,0,1.3,3.4,2.2);b('stone',2,0,1.3,3.4,2.2);b('pale',0,0,6,.85,3.7,3.3,0,false);
   ring(5,7,(x,z)=>rock('stone',x,z,1.3,1.1,1.4));break;
 case 'quai':
   for(let i=0;i<7;i++){b('wood',-5+i*1.6,0,.35,1.9,.35);b('wood',-5+i*1.6,-2.5,.35,1.5,.35);b('wood',-5+i*1.6,-1.2,1.5,.2,3.4,.2,0,false)}
   b('stone',-7,2,2.1,1.2,2);b('wood',5,3,2.8,.9,1.3);break;
 case 'pierres':
   for(let i=0;i<18;i++){let a=R()*6.28,r=2+R()*12;rock('stone',Math.cos(a)*r,Math.sin(a)*r,1.5+R()*4,1.2+R()*4.8,1.4+R()*3)}
   break;
 case 'arbre':
   cyl('wood',0,0,2.3,7.8,2.3);rock('leaf',0,0,11,6.6,10,6,false);rock('leaf',-3.7,-1,6.9,5,6.3,5.5,false);rock('leaf',3.3,1,7,5,6.5,5.4,false);
   ring(6,8,(x,z)=>{cyl('wood',x,z,.4,2,.4);cone('leaf',x,z,2.2,3,2.2,1.4,false)});break;
 case 'refuge':
   b('stone',0,-4,9,2.2,6);b('dark',0,-.92,1.2,1.9,.16,.0,0,false);put('roof','wood',0,-4,10,2.2,7,2,0,false);
   ring(5,10,(x,z)=>{rock('stone',x,z,1.35,.8);rock('pale',x,z,.9,.7,.9,.6,false)});break;
 case 'cristal':
   for(let i=0;i<15;i++){let a=R()*6.28,r=1.5+R()*12,x=Math.cos(a)*r,z=Math.sin(a)*r;put('crystal','violet',x,z,1+R()*1.8,2+R()*5,1+R()*1.8,0,R()*6.28)}
   rock('dark',0,0,3.5,1.2,3.5);break;
 case 'petrifie':
   for(let i=0;i<13;i++){let a=R()*6.28,r=4+R()*11,x=Math.cos(a)*r,z=Math.sin(a)*r;cyl('pale',x,z,.65+R()*.7,2.5+R()*5,1);rock('stone',x+.6,z,.9,1.2,1)}
   break;
 case 'observatoire':
   ring(12,11,(x,z,a,i)=>{if(i!==3&&i!==9)b('stone',x,z,2.8,.9,1.2,0,-a+Math.PI/2)});
   ring(6,6,(x,z,a)=>{b('pale',x,z,1.25,4.6,1.25);b('dark',x,z,1.65,.3,1.65,4.5,0,false)});
   cyl('dark',0,0,4,.9,4);cyl('pale',0,0,3.2,.3,3.2,.9,false);break;
 default: throw Error('Type inconnu '+s.type);
 }
 // Gravats de ruine : petites pierres et fragments de maçonnerie, hors des accès principaux.
 if(['tour','chapelle','manoir'].includes(s.type)){
   const r0=s.type==='tour'?7:s.type==='chapelle'?9:12;
   for(let i=0;i<13;i++){const a=R()*Math.PI*2,r=r0+R()*3,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<2.5&&z>0)continue;rock('stone',x,z,.45+R()*1.3,.25+R()*.7,.5+R()*.8,0,false);}
 }
 // Une borne d'examen est placée dans un passage libre, à l'extérieur des éléments.
 let pos=null;for(let i=0;i<16&&!pos;i++){let a=i*Math.PI/8,x=Math.cos(a)*(s.r-2),z=Math.sin(a)*(s.r-2);if(out.every(p=>!p.solid||Math.hypot(x-p.x,z-p.z)>Math.max(p.w,p.d)/2+1.5))pos={x,z}}
 if(!pos)pos={x:0,z:s.r-1};
 return {pieces:out,point:pos};
}
const material=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,flatShading:true});
export function modeleDuLieu(s,x,z,H,biome=null){
 const {pieces,point}=piecesDuLieu(s),lists={},blocks=[];
 const patine=biome===false?null:planPatine(s,pieces,biome);
 for(const [i,p] of pieces.entries()){
   const g=moduleGeometrie(modulePourPiece(s,p),{w:p.w,h:p.h,d:p.d,mat:p.mat,variant:(s.variant+i*7919)>>>0});patinerSurface(g,p,patine?.profile,(s.variant+i*7919)>>>0);g.rotateY(p.a);
   let localX=x+p.x,localZ=z+p.z;g.translate(localX,H(localX,localZ)+p.h/2+p.y-.08,localZ);
   (lists[p.mat]??=[]).push(g);
   if(p.solid){const r=Math.max(.15,Math.min(p.w,p.d)*.48),long=Math.max(p.w,p.d),n=Math.max(1,Math.ceil(long/(r*1.3))),ux=p.w>=p.d?Math.cos(p.a):Math.sin(p.a),uz=p.w>=p.d?-Math.sin(p.a):Math.cos(p.a);for(let i=0;i<n;i++){const o=n===1?0:(i/(n-1)-.5)*Math.max(0,long-2*r);blocks.push({x:localX+ux*o,z:localZ+uz*o,r,remarkable:true,los:p.h>1.3})}}
 }
 // Même relief de référence que la pièce porteuse : les décors de mur ne flottent pas sur une pente.
 for(const p of patine?.decorations||[]){const geo=geometriePatine(p.id,p);geo.rotateY(p.a);
   const lx=x+p.x,lz=z+p.z,base=p.base?H(x+p.base.x,z+p.base.z):H(lx,lz);
   const centreY=base+p.y+(PATINES[p.id].surface==='sol'?p.h/2:0);
   geo.translate(lx,centreY,lz);(lists.patine??=[]).push(geo);}
 // Borne discrète, servant de point d'interaction et laissée traversable.
 const gx=x+point.x,gz=z+point.z,g=moduleGeometrie('stele',{w:.42,h:.85,d:.34,variant:s.variant});g.translate(gx,H(gx,gz)+.35,gz);(lists.pale??=[]).push(g);
 const objects=[];for(const [mat,geoms] of Object.entries(lists)){// indexed vs non-indexed : normaliser avant fusion
  const parts=geoms.map(g=>g.index?g.toNonIndexed():g);const geo=mergeGeometries(parts);for(const q of parts)q.dispose();for(const q of geoms)if(q.index)q.dispose();
  const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.archDetail=mat==='patine';objects.push(mesh);
 }
 return {objects,blocks,point:{x:gx,z:gz},patine:patine?.profile,decorations:patine?.decorations.length??0};
}

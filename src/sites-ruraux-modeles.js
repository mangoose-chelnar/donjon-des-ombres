import * as THREE from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {recetteRurale,PALETTE,TOITS} from './sites-ruraux-recettes.js';
import {pnjRural} from './sites-ruraux.js';
import {apparenceDe} from './apparence.js';
import {apparenceMetier} from './metiers.js';
import {creerPersonnage} from './personnages.js';
const mats=new Map(Object.entries(PALETTE).map(([k,color])=>[k,new THREE.MeshLambertMaterial({color})]));
export function geometrieRurale(p){
 let g;
 if(p.shape==='roof'){const sh=new THREE.Shape();sh.moveTo(-p.w/2,0);sh.lineTo(p.w/2,0);sh.lineTo(0,p.h);sh.closePath();g=new THREE.ExtrudeGeometry(sh,{depth:p.d,bevelEnabled:false});g.translate(0,-p.h/2,-p.d/2)}
 else if(p.shape==='cone')g=new THREE.ConeGeometry(p.w/2,p.h,9);
 else if(p.shape==='wheel'){const parts=[new THREE.TorusGeometry(p.w/2-.23,.22,6,12)];for(let i=0;i<6;i++){const spoke=new THREE.BoxGeometry(p.w-.6,.18,.25);spoke.rotateZ(i*Math.PI/6);parts.push(spoke)} const flat=parts.map(q=>q.index?q.toNonIndexed():q);g=mergeGeometries(flat);for(const q of new Set([...parts,...flat]))q.dispose(); }
 else if(p.shape==='cyl'){g=new THREE.CylinderGeometry(p.w/2,p.w/2,p.h,8);if(p.angle){g.rotateX(p.angle);g.translate(0,-p.h/2+p.w/2,0)}}
 else g=new THREE.BoxGeometry(p.w,p.h,p.d);
 return g;
}
export function modeleRural(s,x,z,H,milieu){
 const angle=Math.atan2(s.rx-s.gx,s.rz-s.gz),cs=Math.cos(angle),sn=Math.sin(angle),pos=(u,v)=>[x+cs*u+sn*v,z-sn*u+cs*v],lots={},blocks=[],doors=[];
 for(const p of recetteRurale(s.type,{cle:s.id,milieu})){
  if(p.porte){const [dx,dz]=pos(p.x,p.z+p.d/2+1.8);doors.push({door:String(doors.length),x:dx,z:dz,label:doors.length?'Entrer dans le bâtiment':'Entrer dans le logis'})}
  const [xx,zz]=pos(p.x,p.z),g=geometrieRurale(p);g.rotateY(angle);g.translate(xx,H(xx,zz)+p.h/2+p.y-.06,zz);(lots[p.mat]??=[]).push(g);
  if(p.solid){const r=Math.max(.15,Math.min(p.w,p.d)*.45),len=Math.max(p.w,p.d),n=Math.max(1,Math.ceil(len/r));for(let i=0;i<n;i++){const t=n===1?0:(i/(n-1)-.5)*Math.max(0,len-2*r);const [bx,bz]=pos(p.x+(p.w>=p.d?t:0),p.z+(p.d>p.w?t:0));blocks.push({x:bx,z:bz,r,remarkable:true,los:p.h>1.3})}}
 }
 const objects=[];for(const [mat,geoms] of Object.entries(lots)){const parts=geoms.map(g=>g.index?g.toNonIndexed():g);const g=mergeGeometries(parts);for(const q of new Set([...parts,...geoms]))q.dispose();const m=new THREE.Mesh(g,mats.get(mat));m.castShadow=true;m.receiveShadow=true;m.userData.ruralMat=mat;objects.push(m)}
 const [nx,nz]=pos(-2,16),npc=pnjRural(s),actor=creerPersonnage(apparenceMetier(npc.id,npc.fonction,{sexe:npc.sexe,ans:32})||apparenceDe(npc.id,npc.sexe,32,{metier:npc.metier,aisance:1})); /* la tenue du métier, comme pour tous les autres PNJ */actor.obj.position.set(nx,H(nx,nz),nz);actor.face(angle);
 if(s.type==='mine'){const [mx,mz]=pos(0,-3.9);doors.push({door:'mine',x:mx,z:mz,label:'Entrer dans les galeries'})}
 const debris=[];for(let i=0;i<5;i++){const [dx,dz]=pos(-7+i*2.7,10+i%2*2),geo=new THREE.BoxGeometry(1.7,.35,.45);geo.rotateY(angle+i*.45);geo.translate(dx,H(dx,dz)+.23,dz);const m=new THREE.Mesh(geo,mats.get('dark'));m.visible=false;objects.push(m);debris.push(m)}
 const applyDamage=d=>{for(const m of objects)if(TOITS.includes(m.userData.ruralMat))m.visible=d<.78;for(const m of debris)m.visible=d>=.4};
 return {objects,blocks,actor,npc,doors,applyDamage,point:{x:nx,z:nz}};
}

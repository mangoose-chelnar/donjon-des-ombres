import * as THREE from '../vendor/three.module.min.js';
import {recetteRurale,PALETTE,TOITS} from './sites-ruraux-recettes.js';
import {geometriePiece,unir,fusionnerMaillages,etatBati,aspectEtat,materiauCalcine} from './construction.js';
import {buildBuilding} from './buildings.js';
import {pnjRural} from './sites-ruraux.js';
import {apparenceDe} from './apparence.js';
import {apparenceMetier} from './metiers.js';
import {creerPersonnage} from './personnages.js';
const mats=new Map(Object.entries(PALETTE).map(([k,color])=>[k,new THREE.MeshLambertMaterial({color})]));
export const geometrieRurale=geometriePiece; /* la fabrique commune (construction.js) */
// Ce qu'un type de site donne au moteur des maisons : son aisance. Les murs et le toit viennent de la composition
// (habitat-rural.js) ; le reste (colombage, enduits, fenêtres) est celui du pays, comme au village voisin.
const AISANCE={ferme:'mid',moulin:'mid',relais:'mid',hameau:'poor'};
const MUR_DE={bois:'bois',pierre:'pierre'}, TOIT_DE={chaume:'chaume',roseau:'chaume',lauze:'ardoise',bardeau:'tuile_sombre'};
const hache=(str)=>{let a=2166136261;for(const c of str)a=Math.imul(a^c.charCodeAt(0),16777619)>>>0;return a/4294967296};
export function batimentRural(s,p,i){const u=hache(s.id+':forme:'+i),bas=p.h<3.5;
 return {id:s.id+':b'+i,graine:s.id+':b'+i,kind:'house',use:'house',wealth:AISANCE[s.type]||'poor',floors:p.h>=4.4?1:0,w:p.w,d:p.d,wall:MUR_DE[p.murs],roof:TOIT_DE[p.toit],
  shape:p.w>=11&&bas?'longere':u<.5?'simple':u<.8?'annexe':p.w>=9?'l':'simple',dep:false};}
export function modeleRural(s,x,z,H,milieu,{tex=()=>null,arch='centre'}={}){
 const angle=Math.atan2(s.rx-s.gx,s.rz-s.gz),cs=Math.cos(angle),sn=Math.sin(angle),pos=(u,v)=>[x+cs*u+sn*v,z-sn*u+cs*v],lots={},blocks=[],doors=[],bati=new THREE.Group();let nb=0;
 for(const p of recetteRurale(s.type,{cle:s.id,milieu})){
  const [xx,zz]=pos(p.x,p.z),pa=p.couche?0:(p.angle||0);
  if(p.shape==='batiment'){ /* une maison : le moteur commun, posée sur un soubassement de pierre qui rattrape la pente */
   const coins=[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>H(...pos(p.x+a*p.w/2,p.z+b*p.d/2))),haut=Math.max(...coins),bas=Math.min(...coins);
   const b={...batimentRural(s,p,nb++),x:xx,z:zz,rot:angle},built=buildBuilding({group:bati,tex,y:haut,arch},b);
   if(haut-bas>.05){const g=geometriePiece({shape:'box',w:p.w+.3,h:haut-bas+.5,d:p.d+.3});g.rotateY(angle);g.translate(xx,(haut+bas-.5)/2-.02,zz);(lots.stone??=[]).push(g)}
   if(p.porte)doors.push({door:String(doors.length),x:built.out.x,z:built.out.z,label:doors.length?'Entrer dans le bâtiment':'Entrer dans le logis'});
  }else{
   if(p.porte){const [dx,dz]=pos(p.x,p.z+p.d/2+1.8);doors.push({door:String(doors.length),x:dx,z:dz,label:doors.length?'Entrer dans le bâtiment':'Entrer dans le logis'})}
   const g=geometriePiece(p);g.rotateY(angle);g.translate(xx,H(xx,zz)+p.h/2+p.y-.06,zz);(lots[p.mat]??=[]).push(g);
  }
  if(p.solid){const r=Math.max(.15,Math.min(p.w,p.d)*.45),len=Math.max(p.w,p.d),n=Math.max(1,Math.ceil(len/r)),ca=Math.cos(pa),sa=Math.sin(pa);for(let i=0;i<n;i++){const t=n===1?0:(i/(n-1)-.5)*Math.max(0,len-2*r),du=p.w>=p.d?t:0,dv=p.d>p.w?t:0;const [bx,bz]=pos(p.x+ca*du+sa*dv,p.z-sa*du+ca*dv);blocks.push({x:bx,z:bz,r,remarkable:true,los:p.h>1.3})}} /* la file de cercles suit l'angle de la pièce */
 }
 const objects=[],toits=[],murs=[];
 for(const [mat,geoms] of Object.entries(lots)){const m=new THREE.Mesh(unir(geoms),mats.get(mat));m.castShadow=true;m.receiveShadow=true;m.userData.ruralMat=mat;if(TOITS.includes(mat)){toits.push(m);m.userData.toit=true}objects.push(m)}
 for(const {geometrie,materiau,detail} of fusionnerMaillages([...bati.children])){const m=new THREE.Mesh(geometrie,materiau);m.castShadow=true;m.receiveShadow=true;m.userData.archDetail=detail;m.userData.base=materiau;const toit=materiau.name?.startsWith('r:');m.userData.toit=!!toit;(toit?toits:murs).push(m);objects.push(m)}
 const [nx,nz]=pos(-2,16),npc=pnjRural(s),actor=creerPersonnage(apparenceMetier(npc.id,npc.fonction,{sexe:npc.sexe,ans:32})||apparenceDe(npc.id,npc.sexe,32,{metier:npc.metier,aisance:1})); /* la tenue du métier, comme pour tous les autres PNJ */actor.obj.position.set(nx,H(nx,nz),nz);actor.face(angle);
 if(s.type==='mine'){const [mx,mz]=pos(0,-3.9);doors.push({door:'mine',x:mx,z:mz,label:'Entrer dans les galeries'})}
 const debris=[];for(let i=0;i<5;i++){const [dx,dz]=pos(-7+i*2.7,10+i%2*2),geo=new THREE.BoxGeometry(1.7,.35,.45);geo.rotateY(angle+i*.45);geo.translate(dx,H(dx,dz)+.23,dz);const m=new THREE.Mesh(geo,mats.get('dark'));m.visible=false;objects.push(m);debris.push(m)}
 /* l'état du site, dans le vocabulaire commun : endommagé (débris), incendié (toits tombés, murs calcinés) */
 const applyDamage=d=>{const A=aspectEtat(etatBati({degats:d}));for(const m of toits)m.visible=A.toit;for(const m of murs)m.material=A.calcine?materiauCalcine():m.userData.base;for(const m of debris)m.visible=A.debris};
 return {objects,blocks,actor,npc,doors,applyDamage,point:{x:nx,z:nz}};
}

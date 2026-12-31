import * as THREE from '../vendor/three.module.min.js';
import {recetteRurale,TOITS} from './sites-ruraux-recettes.js';
import {geometriePiece,unir,etatBati,aspectEtat,materiauCalcine,MATERIAUX} from './construction.js';
import {maisonFusionnee,regrouperMaisons} from './construction-maisons.js';
import {peupleRural} from './sites-ruraux-peuples.js';
import {pnjRural} from './sites-ruraux.js';
import {apparenceDe} from './apparence.js';
import {apparenceMetier} from './metiers.js';
import {creerPersonnage} from './personnages.js';
const mats=new Map(),materiau=(k)=>{if(!mats.has(k))mats.set(k,new THREE.MeshLambertMaterial({color:MATERIAUX[k]}));return mats.get(k)}; /* un matériau par couleur de la palette commune */
export const geometrieRurale=geometriePiece; /* la fabrique commune (construction.js) */
// Ce qu'un site donne au moteur des maisons. Les murs et le toit viennent de la composition (habitat-rural.js) ; la
// fonction du bâtiment vient du type de site et de son rang (logis, puis dépendances) ; l'aisance, du type et de la
// prospérité de la localité voisine ; la façon, du peuple qui tient le site. Le reste est celui du pays.
const AISANCE={ferme:'mid',moulin:'mid',relais:'mid',hameau:'poor'};
const MUR_DE={bois:'bois',pierre:'pierre'}, TOIT_DE={chaume:'chaume',roseau:'chaume',lauze:'ardoise',bardeau:'tuile_sombre'};
// fonction de chaque bâtiment, dans l'ordre de la recette : étable (porte charretière, murs de planches), grange, auberge de relais
const FONCTIONS={etable:['etable'],bergerie:['etable'],porcherie:['etable'],ferme:['logis','grange'],relais:['auberge','etable'],scierie:['atelier'],charbonniere:['atelier']};
const MURS_FONCTION={mine:'pierre',carriere:'pierre',scierie:'bois',charbonniere:'bois'};
const hache=(str)=>{let a=2166136261;for(const c of str)a=Math.imul(a^c.charCodeAt(0),16777619)>>>0;return a/4294967296};
export function batimentRural(s,p,i,{peuple='humain',etat=null,prospere=false}={}){const u=hache(s.id+':forme:'+i),bas=p.h<3.5,f=FONCTIONS[s.type]?.[i]||'logis';
 const aisance=etat==='delabre'||etat==='abandonne'?'poor':prospere&&(AISANCE[s.type]||'poor')==='poor'?'mid':AISANCE[s.type]||'poor'; /* une localité prospère tire ses écarts vers le haut ; le déclin les appauvrit */
 const b={id:s.id+':b'+i,graine:s.id+':b'+i,kind:'house',use:'house',wealth:aisance,floors:p.h>=4.4?1:0,w:p.w,d:p.d,wall:MUR_DE[p.murs]||MURS_FONCTION[s.type],roof:TOIT_DE[p.toit],coursive:false,fonction:f,peuple,
  shape:p.w>=11&&bas?'longere':u<.5?'simple':u<.8?'annexe':p.w>=9?'l':'simple'};
 if(etat==='delabre'||etat==='abandonne')b.etat=etat;
 if(f==='etable'){b.use='stable';b.shape='simple';b.wall=b.wall||'bois'}
 else if(f==='grange'){b.use='stable';b.dep=true;b.shape='simple'} /* la grange du moteur : planches, grand toit, portes décoratives */
 else if(f==='auberge'){b.use='tavern';b.floors=1;b.shape='l'}
 else if(f==='atelier'){b.shape=u<.5?'annexe':'simple'}
 /* la façon de chaque peuple : une maison naine est trapue, de pierre et d'ardoise ; une maison halfeline est basse, longue, sous le chaume */
 if(peuple==='nain'){Object.assign(b,{wall:'pierre',roof:'ardoise',sh:2.3,floors:0});if(f==='logis')b.shape='simple'}
 else if(peuple==='halfelin'){Object.assign(b,{sh:2.05,floors:0,roof:b.roof==='ardoise'||b.roof==='tuile_sombre'?'chaume':b.roof||'chaume'});if(f==='logis')b.shape='longere'}
 return b;}
// Ce qui signe la maison d'un peuple, devant sa porte : la porte ronde et peinte des halfelins, l'encadrement massif des nains
const PORTES_HALFELINES=['vert','rouge','or','eau'];
function signaturePeuple(b,built,angle,y,lots){const cs=Math.cos(angle),sn=Math.sin(angle),{x,z}=built.door,av=(d)=>[x+sn*d,z+cs*d],cote=(u,d)=>[x+cs*u+sn*d,z-sn*u+cs*d];
 if(b.peuple==='halfelin'&&b.fonction==='logis'){const g=geometriePiece({shape:'cyl',w:1.75,h:.12});g.rotateX(Math.PI/2);g.rotateY(angle);const [px,pz]=av(.14);g.translate(px,y+.95,pz);(lots[PORTES_HALFELINES[Math.floor(hache(b.id+':porte')*PORTES_HALFELINES.length)]]??=[]).push(g);
  const h=geometriePiece({shape:'sphere',w:.16,h:.16,d:.16});const [hx,hz]=av(.24);h.translate(hx,y+.95,hz);(lots.or??=[]).push(h);}
 if(b.peuple==='nain'){for(const u of [-1,1]){const g=geometriePiece({shape:'box',w:.5,h:2.7,d:.55});g.rotateY(angle);const [px,pz]=cote(u*1.0,.22);g.translate(px,y+1.35,pz);(lots.pierre??=[]).push(g)}
  const l=geometriePiece({shape:'box',w:2.9,h:.55,d:.65});l.rotateY(angle);const [lx,lz]=av(.24);l.translate(lx,y+2.95,lz);(lots.pierre??=[]).push(l);
  const r=geometriePiece({shape:'box',w:.5,h:.22,d:.08});r.rotateY(angle);const [rx,rz]=av(.6);r.translate(rx,y+2.95,rz);(lots.or??=[]).push(r);}}
export function modeleRural(s,x,z,H,milieu,{tex=()=>null,arch='centre',etat=null,prospere=false}={}){
 const peuple=peupleRural(s);
 const angle=Math.atan2(s.rx-s.gx,s.rz-s.gz),cs=Math.cos(angle),sn=Math.sin(angle),pos=(u,v)=>[x+cs*u+sn*v,z-sn*u+cs*v],lots={},blocks=[],doors=[],batis=[];let nb=0;
 for(const p of recetteRurale(s.type,{cle:s.id,milieu,peuple})){
  const [xx,zz]=pos(p.x,p.z),pa=p.couche?0:(p.angle||0);
  if(p.shape==='batiment'){ /* une maison : le moteur commun, posée sur un soubassement de pierre qui rattrape la pente */
   const b={...batimentRural(s,p,nb++,{peuple,etat,prospere}),x:xx,z:zz,rot:angle},{objets,built,y:haut,soubassement}=maisonFusionnee(b,{tex,arch,sol:H});batis.push(...objets);signaturePeuple(b,built,angle,haut,lots);if(soubassement)(lots.stone??=[]).push(soubassement);
   if(p.porte)doors.push({door:String(doors.length),x:built.out.x,z:built.out.z,label:doors.length?'Entrer dans le bâtiment':'Entrer dans le logis'});
  }else{
   if(p.porte){const [dx,dz]=pos(p.x,p.z+p.d/2+1.8);doors.push({door:String(doors.length),x:dx,z:dz,label:doors.length?'Entrer dans le bâtiment':'Entrer dans le logis'})}
   /* une pièce posée au sol s'y ancre : son pied descend jusqu'au sol le plus bas sous elle (murets, clôtures, enclos sur une pente) */
   let ancre=0;if(!p.y&&p.shape!=='roof'&&!p.couche){const ca=Math.cos(pa),sa=Math.sin(pa),hc=H(xx,zz);for(const [u,v] of [[-1,0],[1,0],[0,-1],[0,1]]){const [ex,ez]=pos(p.x+ca*u*p.w/2+sa*v*p.d/2,p.z-sa*u*p.w/2+ca*v*p.d/2);ancre=Math.max(ancre,hc-H(ex,ez))}ancre=Math.min(ancre,3)}
   const g=geometriePiece(ancre>.02?{...p,h:p.h+ancre}:p);g.rotateY(angle);g.translate(xx,H(xx,zz)+p.h/2+p.y-.06-(ancre>.02?ancre/2:0),zz);(lots[p.mat]??=[]).push(g);
  }
  if(p.solid){const r=Math.max(.15,Math.min(p.w,p.d)*.45),len=Math.max(p.w,p.d),n=Math.max(1,Math.ceil(len/r)),ca=Math.cos(pa),sa=Math.sin(pa);for(let i=0;i<n;i++){const t=n===1?0:(i/(n-1)-.5)*Math.max(0,len-2*r),du=p.w>=p.d?t:0,dv=p.d>p.w?t:0;const [bx,bz]=pos(p.x+ca*du+sa*dv,p.z-sa*du+ca*dv);blocks.push({x:bx,z:bz,r,remarkable:true,los:p.h>1.3})}} /* la file de cercles suit l'angle de la pièce */
 }
 const objects=[],toits=[],murs=[];
 for(const [mat,geoms] of Object.entries(lots)){const m=new THREE.Mesh(unir(geoms),materiau(mat));m.castShadow=true;m.receiveShadow=true;m.userData.ruralMat=mat;if(TOITS.includes(mat)){toits.push(m);m.userData.toit=true}objects.push(m)}
 for(const m of regrouperMaisons(batis)){(m.userData.toit?toits:murs).push(m);objects.push(m)} /* un lot par matériau pour tout le site, pas par maison */
 const [nx,nz]=pos(-2,16),npc=pnjRural(s),actor=creerPersonnage(apparenceMetier(npc.id,npc.fonction,{sexe:npc.sexe,ans:32})||apparenceDe(npc.id,npc.sexe,32,{metier:npc.metier,aisance:1})); /* la tenue du métier, comme pour tous les autres PNJ */actor.obj.position.set(nx,H(nx,nz),nz);actor.face(angle);
 if(s.type==='mine'){const [mx,mz]=pos(0,-3.9);doors.push({door:'mine',x:mx,z:mz,label:'Entrer dans les galeries'})}
 const debris=[];for(let i=0;i<5;i++){const [dx,dz]=pos(-7+i*2.7,10+i%2*2),geo=new THREE.BoxGeometry(1.7,.35,.45);geo.rotateY(angle+i*.45);geo.translate(dx,H(dx,dz)+.23,dz);const m=new THREE.Mesh(geo,materiau('dark'));m.visible=false;objects.push(m);debris.push(m)}
 /* l'état du site, dans le vocabulaire commun : endommagé (débris), incendié (toits tombés, murs calcinés) */
 const applyDamage=d=>{const A=aspectEtat(etatBati({degats:d}));for(const m of toits)m.visible=A.toit;for(const m of murs)m.material=A.calcine?materiauCalcine():m.userData.base;for(const m of debris)m.visible=A.debris};
 return {objects,blocks,actor,npc,doors,applyDamage,point:{x:nx,z:nz}};
}

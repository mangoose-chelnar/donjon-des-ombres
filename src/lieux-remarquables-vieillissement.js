// Kit original de patine 3D, sans textures externes. Y haut, Z avant pour les patines murales.
import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { alea } from './lieux-remarquables-types.js';
export const PATINES={
 mousse:{nom:'Mousse épaisse',size:[1.6,.15,1.3],surface:'sol'},
 lierre:{nom:'Lierre grimpant',size:[.8,2.4,.15],surface:'mur'},
 fissure:{nom:'Fissure irrégulière',size:[.6,1.8,.025],surface:'mur'},
 humidite:{nom:'Coulures humides',size:[1.5,1.7,.03],surface:'mur'},
 lichen:{nom:'Lichen minéral',size:[.9,.65,.035],surface:'mur'},
 inscription:{nom:'Inscription érodée',size:[1.25,.48,.035],surface:'mur'},
 racine:{nom:'Racines apparentes',size:[2.4,.22,1.8],surface:'sol'},
 gravats:{nom:'Gravats et éclats',size:[2.1,.55,1.7],surface:'sol'},
 herbe:{nom:'Herbes folles',size:[.8,.75,.8],surface:'sol'},
 fougere:{nom:'Fougère sauvage',size:[1.1,.65,1.1],surface:'sol'},
 champignons:{nom:'Champignons du sous-bois',size:[.7,.32,.7],surface:'sol'},
 bois_mort:{nom:'Brindilles et bois mort',size:[1.7,.23,.95],surface:'sol'},
};
const C={moss:0x5d713d,moss2:0x81904b,ivy:0x37512d,ivy2:0x56753e,branch:0x63442e,crack:0x33352e,wet:0x545e52,lichen:0xb0b294,stone:0x828276,glyph:0x45473c,grass:0x88934f,grass2:0x616d38,cap:0xab8356,stem:0xc2b39a,wood:0x71624a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function geometriePatine(id,{w,h,d,variant=1}={}){
 const def=PATINES[id];if(!def)throw Error('Patine inconnue '+id);[w,h,d]=[w??def.size[0],h??def.size[1],d??def.size[2]];if(![w,h,d].every(v=>Number.isFinite(v)&&v>0))throw Error('Dimensions invalides');
 const R=alea(variant),parts=[];
 function add(g,color,t=1){let q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();q.clearGroups();q.deleteAttribute('uv');q.deleteAttribute('uv1');q.computeVertexNormals();let a=q.attributes.position,c=new Float32Array(a.count*3),base=new THREE.Color(C[color]??C.stone);for(let i=0;i<a.count;i+=3){const v=t*(.9+R()*.2),k=base.clone().multiplyScalar(v);for(let j=i;j<Math.min(i+3,a.count);j++)c.set([k.r,k.g,k.b],j*3)}q.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(q)}
 const box=(x,y,z,W,H,D,color,a=0)=>{let g=new THREE.BoxGeometry(W,H,D);g.rotateY(a);g.translate(x,y,z);add(g,color)};
 const rock=(x,y,z,W,H,D,color,a=0)=>{let g=new THREE.DodecahedronGeometry(.48,0);g.scale(W,H,D);g.rotateY(a);g.translate(x,y,z);add(g,color)};
 const tube=(a,b,r1,r2,color,n=5)=>{const dir=b.clone().sub(a),len=dir.length();if(len<.001)return;let g=new THREE.CylinderGeometry(r2,r1,len,n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()));let m=a.clone().add(b).multiplyScalar(.5);g.translate(m.x,m.y,m.z);add(g,color)};
 // Surface polygonale à double face (les feuilles et fissures sont visibles sous tous les angles).
 const poly=(pts,color)=>{let pos=[];for(let i=1;i<pts.length-1;i++){for(const a of [0,i,i+1,0,i+1,i])pos.push(...pts[a])}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));add(g,color)};
 const patch=(x,y,z,rx,ry,color,n=7)=>{const pts=[[x,y,z]];for(let i=0;i<=n;i++){let a=i*6.283185307/n,k=i===n?1:.72+R()*.28;pts.push([x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k,z])}poly(pts,color)};
 const leaf=(x,y,z,L,W,a,color)=>{let dx=Math.cos(a),dy=Math.sin(a),ux=-dy,uy=dx;poly([[x-dx*L*.5,y-dy*L*.5,z],[x+ux*W*.55,y+uy*W*.55,z+.015],[x+dx*L*.5,y+dy*L*.5,z],[x-ux*W*.55,y-uy*W*.55,z+.015]],color)};
 const line=(a,b,width,color)=>{let dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ux=-dy/l*width/2,uy=dx/l*width/2;poly([[a[0]-ux,a[1]-uy,a[2]],[a[0]+ux,a[1]+uy,a[2]],[b[0]+ux,b[1]+uy,b[2]],[b[0]-ux,b[1]-uy,b[2]]],color)};
 if(id==='mousse'){
  for(let i=0;i<20;i++){let a=R()*Math.PI*2,r=Math.sqrt(R()),x=Math.cos(a)*w*.36*r,z=Math.sin(a)*d*.36*r;rock(x,-h*.15,z,w*(.12+R()*.2),h*(.45+R()*.5),d*(.12+R()*.2),i%4?'moss':'moss2',a)}
 }else if(id==='lierre'){
  for(let k=0;k<3;k++){let prev=V((k-1)*w*.22,-h*.49,d*.12);for(let i=1;i<=12;i++){let y=-h*.49+i*h/12,x=(k-1)*w*.24+Math.sin(i*.65+k)*w*.12,z=d*.16;const next=V(x,y,z);tube(prev,next,w*.015,w*.009,'branch');prev=next;if(i%2||R()>.24){const side=i%2?1:-1;leaf(x+side*w*.095,y,z+.016,w*.38,w*.27,side*.8+i*.23,i%3?'ivy':'ivy2');leaf(x-side*w*.10,y+h*.018,z+.022,w*.34,w*.23,-side*.9+i*.12,'ivy2')}}}
 }else if(id==='fissure'){
  let pts=[];for(let i=0;i<12;i++)pts.push([Math.sin(i*.87)*w*.23+(R()-.5)*w*.13,-h*.48+h*i/11,d*.38]);for(let i=1;i<pts.length;i++){line(pts[i-1],pts[i],w*(.025+R()*.025),'crack');if(i%3===0)line(pts[i], [clamp(pts[i][0]+(i%2?.32:-.32)*w,-w*.49,w*.49),pts[i][1]-.12*h,d*.38],w*.02,'crack')}
 }else if(id==='humidite'){
  for(let i=0;i<9;i++){let x=(i/8-.5)*w*.84,L=h*(.28+R()*.65),W=w*(.025+R()*.035);poly([[x-W,h*.46,d*.32],[x+W,h*.46,d*.32],[x+W*.38,h*.46-L,d*.32],[x-W*.3,h*.46-L*.88,d*.32]],i%3?'wet':'moss')}
 }else if(id==='lichen'){
  for(let i=0;i<13;i++){let a=R()*6.28,r=Math.sqrt(R());patch(Math.cos(a)*w*.33*r,Math.sin(a)*h*.33*r,d*.35,w*(.065+R()*.10),h*(.065+R()*.13),i%3?'lichen':'moss2',6)}
 }else if(id==='inscription'){
  // Marques fictives et non alphabétiques, d'aspect gravé, sans symbole emprunté.
  const row=6;for(let i=0;i<row;i++){const x=((i+.5)/row-.5)*w*.9,y=h*.04,z=d*.40,L=w*.07,H=h*.29;line([x-L,y-H,z],[x+L,y+H,z],w*.013,'glyph');line([x-L,y+H,z],[x+L,y+H*.2,z],w*.011,'glyph');if(i%2)line([x,y-H,z],[x+L,y-H,z],w*.013,'glyph');else line([x-L,y,z],[x+L,y,z],w*.012,'glyph')}
 }else if(id==='racine'||id==='bois_mort'){
  const n=id==='racine'?5:7;for(let i=0;i<n;i++){let a=R()*6.28,prev=V((R()-.5)*w*.25,0,(R()-.5)*d*.25);for(let j=1;j<=4;j++){let t=j/4,x=Math.cos(a+t*.35)*w*.43*t,z=Math.sin(a-t*.35)*d*.43*t,next=V(x,Math.sin(j*.7)*h*.25-h*.05,z);tube(prev,next,h*(.26-j*.037),h*(.24-j*.045),id==='racine'?'branch':'wood');prev=next}}
 }else if(id==='gravats'){
  for(let i=0;i<17;i++){let a=R()*6.28,r=Math.sqrt(R()),q=.09+R()*.16;rock(Math.cos(a)*w*.4*r,-h*.2+R()*h*.15,Math.sin(a)*d*.4*r,w*q,h*(.18+R()*.55),d*q,'stone',a)}
 }else if(id==='herbe'||id==='fougere'){
  const n=id==='herbe'?15:9;for(let i=0;i<n;i++){let a=R()*6.28,L=h*(.42+R()*.54),dx=Math.cos(a),dz=Math.sin(a),ux=-dz,uz=dx,root=[dx*w*.08,-h*.48,dz*d*.08];if(id==='herbe'){poly([[root[0]-ux*w*.035,root[1],root[2]-uz*d*.035],[root[0]+ux*w*.035,root[1],root[2]+uz*d*.035],[dx*w*.38,root[1]+L,dz*d*.38]],i%2?'grass':'grass2')}
   else {let prev=V(...root);for(let j=1;j<=5;j++){let t=j/5,next=V(dx*w*.43*t,-h*.40+Math.sin(t*1.95)*L,dz*d*.43*t);tube(prev,next,w*.012,w*.007,'grass2');prev=next;let s=(1-t*.7)*w*.14;for(const sign of [-1,1])poly([[next.x,next.y,next.z],[next.x+ux*s*sign-dx*w*.05,next.y+.025,next.z+uz*s*sign-dz*d*.05],[next.x+dx*w*.09,next.y,next.z+dz*d*.09]],i%2?'grass':'ivy2')}}}
 }else if(id==='champignons'){
  for(let i=0;i<7;i++){let a=R()*6.28,r=R()*.36,x=Math.cos(a)*w*r,z=Math.sin(a)*d*r,H=h*(.35+R()*.5);tube(V(x,-h*.49,z),V(x,-h*.49+H,z),w*.026,w*.018,'stem',7);let g=new THREE.SphereGeometry(w*(.075+R()*.04),7,4,0,Math.PI*2,0,Math.PI/2);g.scale(1,.55,1);g.translate(x,-h*.49+H,z);add(g,'cap')}
 }
 const out=mergeGeometries(parts);for(const q of parts)q.dispose();if(!out)throw Error('Fusion impossible '+id);out.computeBoundingBox();return out;
}
// Intensité stable, calculée sur le vrai milieu à l'intégration. L'altitude module la végétation.
export function profilPatine(s,biome){
 const R=alea((s.variant^0x9a6d1247)>>>0),b=biome??{forest:['arbre','petrifie','chapelle'].includes(s.type)?.65:.25,marsh:s.type==='quai'?.5:.05,mount:s.type==='refuge'?.65:0};
 const hum=clamp(.17+.48*(b.forest||0)+.60*(b.marsh||0)-.16*(b.mount||0)+(s.type==='quai'?.23:0)+(R()-.5)*.24,0,1);
 return {humide:hum,ancien:.48+R()*.48,vegetation:clamp(hum*.87+.18-(b.mount||0)*.35-Math.max(0,(s.alt||0)-1000)/3500,0,1)};
}
// Placement en coordonnées locales du lieu ; la patine est décorative et ne modifie pas les collisions.
export function planPatine(s,pieces,biome){
 const profile=profilPatine(s,biome),R=alea((s.variant^0xb7e39451)>>>0),out=[];
 const put=(id,x,z,y,w,h,d,a=0,base=null)=>out.push({id,x,z,y,w,h,d,a,base,variant:Math.floor(R()*4294967295)});
 for(const p of pieces){
  if(!['stone','pale','dark'].includes(p.mat)||!['box','rock'].includes(p.shape)||p.h<1.25)continue;
  const long=p.w>=p.d,W=long?p.w:p.d,T=long?p.d:p.w;
  if(W<.65)continue;
  // Patines verticales sur une face réellement présente. On évite les surfaces courbes trop irrégulières.
  if(p.shape==='box'){
   let a=p.a+(long?0:Math.PI/2)+(R()<.5?Math.PI:0),nx=Math.sin(a),nz=Math.cos(a),ux=Math.cos(a),uz=-Math.sin(a);
   const mount=(id,ratio,height,cy,offset=0)=>{let w=Math.min(W*.75,ratio),h=Math.min(p.h*.68,height),d=PATINES[id].size[2],x=p.x+nx*(T*.50+.012)+ux*offset,z=p.z+nz*(T*.50+.012)+uz*offset;put(id,x,z,p.y+p.h*cy,w,h,d,a,{x:p.x,z:p.z})};
   if(R()<profile.ancien*.86)mount('fissure',.85,p.h*.64,.46,(R()-.5)*W*.20);
   if(R()<profile.humide*.90)mount('humidite',Math.min(W*.56,1.6),p.h*.52,.60);
   if(R()<profile.humide*.90)mount('lichen',1.25,.78,.28,(R()-.5)*W*.28);
   if(p.h>2&&R()<profile.vegetation*.98)mount('lierre',1.60,Math.min(3.2,p.h*.85),.37,(R()-.5)*W*.32);
   if(['dolmen','tumulus','observatoire','chapelle'].includes(s.type)&&W>.85&&R()<.23)mount('inscription',1.25,.5,.53);
  }
  if(R()<profile.ancien*.48){let a=R()*6.28,r=Math.max(p.w,p.d)*.5+.7;put('gravats',p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,.07,1.1+R()*1.3,.4,1.0+R(),R()*6.28)}
  if(R()<profile.humide*.55){const a=R()*6.28,r=Math.min(p.w,p.d)*.5+.7;put('mousse',p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,.04,1.4,.14,1.05,R()*6.28)}
 }
 // Sous-bois et sol de l'emprise. Pas d'arbres supplémentaires ni d'obstacles invisibles.
 const count=Math.floor(5+profile.vegetation*13);
 for(let i=0;i<count;i++){const a=R()*6.28,r=s.r*(.82+.14*R()),x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(pieces.some(p=>p.solid&&Math.hypot(p.x-x,p.z-z)<Math.max(p.w,p.d)*.5+.6))continue;
  let id=R()<.35?'herbe':R()<profile.humide*.8?'fougere':R()<.35?'champignons':'bois_mort';
  if(s.type==='refuge'&&profile.vegetation<.3)id=R()<.55?'gravats':'herbe';
  const dim=PATINES[id].size,sc=.7+R()*.6;put(id,x,z,0,dim[0]*sc,dim[1]*sc,dim[2]*sc,R()*6.28)
 }
 if(s.type==='arbre'||s.type==='petrifie')for(let i=0;i<3;i++){let a=R()*6.28,r=1.5+R()*1.2;put('racine',Math.cos(a)*r,Math.sin(a)*r,.05,2.8,.28,2.2,a)}
 return {profile,decorations:out};
}

// Patine intégrée à la couleur de la pierre elle-même, sans decal flottant.
// Les variations spatiales adoucissent les raccords et soulignent les bas des murs.
export function patinerSurface(g,p,profile,variant){
 if(!profile||!['stone','pale','dark'].includes(p.mat))return g;
 const pos=g.attributes.position,col=g.attributes.color,norm=g.attributes.normal;if(!col)return g;
 const green=new THREE.Color(0x637b34),stain=new THREE.Color(0x484e3c),seed=(variant%65521)*.031;
 for(let i=0;i<pos.count;i+=3){let x=0,y=0,z=0,ny=0;for(let j=i;j<Math.min(i+3,pos.count);j++){x+=pos.getX(j)/3;y+=pos.getY(j)/3;z+=pos.getZ(j)/3;ny+=norm.getY(j)/3}
   let low=clamp(.65-(y/p.h+.5)*.8,0,.65),noise=.5+.24*Math.sin(x*3.1+z*2.7+seed)+.26*Math.sin(y*4.3-z*2.1+seed*1.7);
   let damp=clamp(profile.humide*(.15+low*.96+noise*.35),0,.65);
   let moss=clamp((profile.vegetation-.22)*1.33*(noise*.82+low*.8+Math.max(0,ny)*.27),0,.68);
   for(let j=i;j<Math.min(i+3,pos.count);j++){let c=new THREE.Color(col.getX(j),col.getY(j),col.getZ(j));c.lerp(stain,damp*.52);c.lerp(green,moss*.86);col.setXYZ(j,c.r,c.g,c.b)}
 }
 col.needsUpdate=true;return g;
}

// Bibliothèque 3D originale : modules paramétriques, matériaux par couleurs de sommets.
// Un module est centré sur son volume (Y haut). Les dimensions sont en mètres.
import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { alea } from './lieux-remarquables-types.js';
import { MATERIAUX, palette } from './construction-regles.js';
export const KIT={
 mur_ruine:{mat:'stone',size:[3,3,1]}, mur_plein:{mat:'stone',size:[4,2.4,.8]}, pilier:{mat:'stone',size:[1.2,4,1.2]},
 arche:{mat:'pale',size:[4.8,4.2,1.1]}, linteau:{mat:'pale',size:[4,.65,1.2]}, stele:{mat:'stone',size:[.9,2.1,.55]},
 autel:{mat:'pale',size:[2.6,.9,1.6]}, monolithe:{mat:'stone',size:[1.6,4.2,1.3]}, dalle:{mat:'pale',size:[5,.85,3.8]},
 rocher:{mat:'stone',size:[3,2.8,2.7]}, tertre:{mat:'earth',size:[6,2.2,5]}, poutre:{mat:'wood',size:[.5,4,.5]},
 planches:{mat:'wood',size:[1.5,.2,3.4]}, toit:{mat:'wood',size:[6,2,4]}, souche:{mat:'wood',size:[2.3,7.8,2.3]},
 cime:{mat:'leaf',size:[8,5.5,7]}, jeune_conifere:{mat:'leaf',size:[2,3.4,2]},
 cristal:{mat:'violet',size:[2,5,2]}, tronc_petrifie:{mat:'pale',size:[1.1,5,1.1]},
 disque:{mat:'pale',size:[3.2,.35,3.2]}, cairn:{mat:'stone',size:[1.5,1.6,1.5]}, ossement:{mat:'pale',size:[.35,.8,.35]}
};
const colors={...palette('stone','pale','wood','leaf','violet','metal','moss'),dark:MATERIAUX.sombre,earth:MATERIAUX.tertre}; /* la palette commune ; ici « dark » est une pierre sombre et « earth » un tertre enherbé */
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
function norm(g){let q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();q.deleteAttribute('uv');q.deleteAttribute('uv1');q.clearGroups();q.computeVertexNormals();return q}
function paint(g,mat,R,tint=1,moss=false){g=norm(g);const p=g.attributes.position,A=new Float32Array(p.count*3),base=new THREE.Color(colors[mat]??colors.stone);
 for(let i=0;i<p.count;i+=3){let v=tint*(.89+R()*.22),c=base.clone().multiplyScalar(v);if(moss&&R()<.10)c.lerp(new THREE.Color(colors.moss),.55);for(let j=i;j<Math.min(i+3,p.count);j++)A.set([c.r,c.g,c.b],j*3)}
 g.setAttribute('color',new THREE.BufferAttribute(A,3));return g}
// Faces biseautées et irrégulières : les angles s'écaillent, les joints restent creux.
function stone(w,h,d,R){
 const P=[],inner=.39,outer=.5,S=[w,h,d],v=(sign,axis)=>sign.map((s,i)=>s*(i===axis?outer:inner)*S[i]);
 const face=pts=>{let a=new THREE.Vector3(...pts[0]),b=new THREE.Vector3(...pts[1]),c=new THREE.Vector3(...pts[2]),n=b.sub(a).cross(c.sub(a)),center=new THREE.Vector3();for(const p of pts)center.add(new THREE.Vector3(...p));if(n.dot(center)<0)pts.reverse();for(let i=1;i<pts.length-1;i++)P.push(...pts[0],...pts[i],...pts[i+1])};
 for(let i=0;i<3;i++)for(const q of [-1,1]){const j=(i+1)%3,k=(i+2)%3;face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,t])=>{let sign=[0,0,0];sign[i]=q;sign[j]=u;sign[k]=t;return v(sign,i)}))}
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const k=3-i-j;for(const a of [-1,1])for(const b of [-1,1]){let lo=[0,0,0],hi=[0,0,0];lo[i]=hi[i]=a;lo[j]=hi[j]=b;lo[k]=-1;hi[k]=1;face([v(lo,i),v(hi,i),v(hi,j),v(lo,j)])}}
 for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1])face([v([a,b,c],0),v([a,b,c],1),v([a,b,c],2)]);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;
}
export function moduleGeometrie(id,{w,h,d,mat,variant=1}={}){
 const def=KIT[id];if(!def)throw Error('Module inconnu : '+id);[w,h,d]=[w??def.size[0],h??def.size[1],d??def.size[2]];mat??=def.mat;
 if(![w,h,d].every(n=>Number.isFinite(n)&&n>0))throw Error('Dimensions invalides');
 const R=alea(variant),parts=[];
 const add=(g,m,x=0,y=0,z=0,a=0,t=1,moss=false)=>{if(a)g.rotateY(a);g.translate(x,y,z);parts.push(paint(g,m,R,t,moss))};
 const block=(m,W,H,D,x=0,y=0,z=0,a=0,t=1,moss=false)=>add(stone(W,H,D,R),m,x,y,z,a,t,moss);
 const raw=(g,m,W,H,D,x=0,y=0,z=0,a=0,t=1,moss=false)=>{g.scale(W,H,D);add(g,m,x,y,z,a,t,moss)};
 const cyl=(m,W,H,D,x=0,y=0,z=0,top=.44)=>raw(new THREE.CylinderGeometry(top,.5,1,8),m,W,H,D,x,y,z,0);
 const chunk=(m,W,H,D,x=0,y=0,z=0)=>raw(new THREE.DodecahedronGeometry(.48,0),m,W,H,D,x,y,z,R()*6.28,1,true);
 if(id==='mur_ruine'||id==='mur_plein'||id==='pilier'){
   const long=w>=d,L=long?w:d,T=long?d:w,rows=cap(Math.ceil(h/.58),2,12),hh=h/rows;
   // Mortier en retrait. Les dernières assises d'un mur ruiné sont volontairement cassées.
   const coreH=id==='mur_ruine'?h-hh*.74:h*.95;
   block('dark',w*.87,coreH,d*.87,0,-h/2+coreH/2,0,0,.8);
   for(let j=0;j<rows;j++){const n=cap(Math.ceil(L/.85)+(j%2),1,12),sw=L/n;
     for(let i=0;i<n;i++){let H=hh*(.89+R()*.08);if(id==='mur_ruine'&&j===rows-1){if(R()<.26&&i!==0)continue;H*=.45+R()*.55}
       const u=(i+.5)*sw-L/2,y=-h/2+j*hh+H/2,W=sw*(.89+R()*.07),D=T*(.91+R()*.07);
       block(mat,long?W:D,H,long?D:W,long?u:0,y,long?0:u,0,.87+R()*.25,j===0||R()<.12);
     }}
   if(id==='pilier'){block('pale',w,hh*.55,d,0,-h/2+hh*.275);block('pale',w,hh*.5,d,0,h/2-hh*.25)}
 }else if(id==='arche'){
   const jamb=w*.18, spring=h*.54, rad=(w-jamb)/2, rise=h-spring, n=9;
   for(const side of [-1,1])for(let i=0;i<5;i++){let H=spring/5;block(mat,jamb*.96,H*.94,d,side*(w-jamb)/2,-h/2+(i+.5)*H)}
   for(let i=0;i<n;i++){let a=(i+.5)*Math.PI/n,X=Math.cos(a)*rad,Y=-h/2+spring+Math.sin(a)*(rise*.72);let g=stone(Math.max(jamb*.9,Math.PI*rad/n*.96),rise*.44,d,R);g.rotateZ(a-Math.PI/2);add(g,mat,X,Y,0,0,.92+R()*.2,true)}
 }else if(id==='linteau'||id==='dalle'||id==='autel'||id==='stele'){
   if(id==='stele'){block('dark',w*.95,h*.13,d,0,-h*.435);block(mat,w*.74,h*.84,d*.84,0,h*.04);block('pale',w*.55,h*.09,d*.9,0,h*.37);for(let i=0;i<3;i++)block('dark',w*.40,h*.025,d*.08,0,h*(.12-i*.09),d*.40,0,.8)}
   else {block(mat,w*.95,h*.72,d*.95,0,0,0,0,1,true);block('pale',w,h*.22,d,0,h*.39);if(id==='autel'){block('dark',w*.82,h*.21,d*.84,0,-h*.395);block('dark',w*.4,h*.3,d*.055,0,0,d*.485)}}
 }else if(id==='poutre'||id==='planches'){
   const n=id==='planches'?Math.max(3,Math.min(10,Math.round(w/.23))):1;
   for(let i=0;i<n;i++)block(mat,w/n*.94,h*.94,d,(i+.5)*w/n-w/2,0,0,0,.82+R()*.3);
   if(id==='poutre'&&h>1){for(let i=0;i<2;i++)block('dark',w,h*.055,d,0,(-.30+i*.62)*h,0)}
 }else if(id==='toit'){
   // Deux versants avec rangées de bardeaux, pignon ajouré.
   const slope=Math.atan2(h,d/2),len=Math.hypot(d/2,h);
   for(const side of [-1,1])for(let i=0;i<7;i++){const W=w/7*.96,g=stone(W,Math.min(.22,h*.12),len,R);g.rotateX(side*slope);add(g,mat,(i+.5)*w/7-w/2,0,side*d/4,0,.82+R()*.28)}
 }else if(id==='cristal'){
   const gem=new THREE.CylinderGeometry(.28,.5,.75,6,1,false);gem.translate(0,-.125,0);raw(gem,mat,w,h,d,0,0,0,0,1.04);
   raw(new THREE.ConeGeometry(.28,.25,6),mat,w,h,d,0,h*.375,0,0,1.3); // pointe cristalline
   for(let i=0;i<2;i++){let a=R()*6.28,m=.18+R()*.14;raw(new THREE.ConeGeometry(.5,1,5),mat,w*m,h*.38,d*m,Math.cos(a)*w*.28,-h*.27,Math.sin(a)*d*.28,0,.88+R()*.28)}
 }else if(id==='monolithe'||id==='rocher'||id==='tertre'){
   if(id==='monolithe'){let g=new THREE.CylinderGeometry(.30,.5,1,5,2);const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*(.92+.08*Math.sin(z*12)),y,z*(.94+.06*Math.cos(x*13)))}raw(g,mat,w,h,d,0,0,0,R()*.6,1,true)}
   else {chunk(mat,w,h,d);if(id==='rocher'&&w>1.5)chunk('pale',w*.35,h*.38,d*.32,w*.22,-h*.18,d*.18)}
 }else if(id==='souche'||id==='tronc_petrifie'){
   cyl(mat,w*.78,h,d*.78,0,0,0,.26);
   for(let i=0;i<5;i++){let a=i*6.28/5;block(mat,w*.18,h*.19,d*.24,Math.cos(a)*w*.3,-h*.38,Math.sin(a)*d*.28,a,.82+R()*.3)}
   if(id==='souche'){for(let i=0;i<3;i++){let a=i*2.094,g=new THREE.CylinderGeometry(.12,.21,1,6);g.scale(w*1.3,h*.26,d*.75);g.rotateZ(.75);add(g,mat,Math.cos(a)*w*.1,h*.31,Math.sin(a)*d*.1,a)}}
 }else if(id==='cime'){
   chunk(mat,w*.75,h*.8,d*.75);for(let i=0;i<5;i++){let a=i*6.28/5;chunk(mat,w*.37,h*.52,d*.37,Math.cos(a)*w*.25,-h*.1,Math.sin(a)*d*.25)}
 }else if(id==='jeune_conifere'){for(let i=0;i<3;i++)raw(new THREE.ConeGeometry(.5,1,7),mat,w*(1-i*.22),h*.53,d*(1-i*.22),0,-h*.23+i*h*.23)}
 else if(id==='disque'){cyl(mat,w,h,d);for(let i=0;i<12;i++){let a=i*6.28/12;block('dark',w*.045,h*.08,d*.15,Math.cos(a)*w*.37,h*.46,Math.sin(a)*d*.37,-a)}}
 else if(id==='cairn'){for(let i=0;i<3;i++)chunk(mat,w*(1-i*.19),h*.38,d*(1-i*.19),0,-h*.31+i*h*.3)}
 else {cyl(mat,w,h,d)}
 const out=mergeGeometries(parts);for(const g of parts)g.dispose();if(!out)throw Error('Fusion impossible '+id);out.computeBoundingBox();return out;
}
export function modulePourPiece(site,p){
 if(p.shape==='arch')return 'arche';if(p.shape==='crystal')return 'cristal';if(p.shape==='roof')return 'toit';if(p.shape==='cone')return 'jeune_conifere';
 if(p.mat==='leaf')return 'cime';if(p.mat==='earth')return 'tertre';
 if(p.shape==='cyl')return p.mat==='wood'?'souche':site.type==='petrifie'?'tronc_petrifie':'disque';
 if(p.shape==='rock'){if(site.type==='refuge')return 'cairn';return p.h>p.w*1.6?'monolithe':'rocher'}
 if(p.mat==='wood')return p.h<.35&&p.d>1?'planches':'poutre';
 if(p.mat==='dark'&&p.w<.15)return 'poutre';
 if(site.type==='tour'&&p.shape==='box'&&p.mat==='stone')return 'mur_ruine';
 if(site.type==='dolmen')return p.h<1.2?'dalle':'monolithe';
 if(site.type==='tumulus')return 'stele';
 if(site.type==='chapelle'&&p.mat==='pale'&&p.h<1.2)return 'autel';
 if(p.h<1.1&&p.w>1.8)return 'linteau';
 if(p.h>p.w*1.5&&p.h>p.d*1.5)return 'pilier';
 return site.type==='refuge'?'mur_plein':'mur_ruine';
}

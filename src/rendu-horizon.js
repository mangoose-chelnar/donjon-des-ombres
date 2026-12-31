// Horizon graphique : grilles d'altitudes emboîtées en coordonnées absolues.
// Aucun collider, acteur, lieu ou état persistant n'est créé ici.
import * as THREE from '../vendor/three.module.min.js';
import {hasardSol} from './rendu-sol.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const HORIZON_FAR=112000, NIVEAUX_HORIZON=8, BUDGET_HORIZON=96;
const N=16, START=64, CACHE_MAX=12000;
// Le panorama ne doit jamais peindre le sol proche. Les basses terres
// entièrement noyées dans le brouillard restent noyées au-delà de celui-ci.
export const PROFIL_PANORAMA=Object.freeze({debut:740,plein:1500,angleBas:.012,angleHaut:.065,contraste:.40,portee:18000});
const doux=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function poidsPanorama(d,deltaY,vue=1,entree=1){
  const p=PROFIL_PANORAMA;
  return doux(p.debut,p.plein,d)*doux(p.angleBas,p.angleHaut,deltaY/Math.max(1,d))*Math.exp(-d/(p.portee*Math.max(.15,vue)))*vue*entree*p.contraste;
}

export function planHorizon(gx,gz,n=NIVEAUX_HORIZON){
  const out=[];
  for(let i=0;i<n;i++){
    const pas=START*2**i, x=Math.round(gx/(2*pas))*2*pas,z=Math.round(gz/(2*pas))*2*pas;
    const b={pas,x0:x-N/2*pas,z0:z-N/2*pas,x1:x+N/2*pas,z1:z+N/2*pas,interieur:out.at(-1)||null,couture:i<n-1};
    b.cle=[pas,b.x0,b.z0,b.interieur?.x0,b.interieur?.z0,b.couture].join(':');out.push(b);
  }return out;
}
const contient=(b,x,z)=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const c=(v)=>new THREE.Color(v).toArray();
const COULEURS={plaine:c(0x788b57),foret:c(0x405e46),marais:c(0x687d69),roc:c(0x848582),neige:c(0xc9d2d7),route:c(0x938271),eau:c(0x426779),mur:c(0xab9982),toit:c(0x715048),pierre:c(0x777674),sapin:c(0x385540)};
export function teinteHorizon(b,h){
  let col=mix(COULEURS.plaine,COULEURS.foret,clamp(b.forest||0,0,1)*.86);
  col=mix(col,COULEURS.marais,clamp(b.marsh||0,0,1));
  col=mix(col,COULEURS.roc,clamp((h-650)/1250,0,1)*clamp(b.mount||0,0,1));
  return mix(col,COULEURS.neige,clamp((h-2200)/700,0,1));
}
// Le milieu d'un bord fin prend exactement la valeur interpolée du bord grossier.
export function sommetHorizon(b,x,z,echantillon){
  const p=b.pas, edgeX=x===b.x0||x===b.x1,edgeZ=z===b.z0||z===b.z1;
  if(b.couture&&edgeX&&z%(2*p)!==0)return mix(echantillon(x,z-p),echantillon(x,z+p),.5);
  if(b.couture&&edgeZ&&x%(2*p)!==0)return mix(echantillon(x-p,z),echantillon(x+p,z),.5);
  return echantillon(x,z);
}
function dedansCellule(b,x,z){return b.interieur&&contient(b.interieur,x+b.pas/2,z+b.pas/2);}
function cellules(b,indices){
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    if(dedansCellule(b,b.x0+i*b.pas,b.z0+j*b.pas))continue;
    const a=j*(N+1)+i,k=a+N+1;indices.push(a,k,a+1,a+1,k,k+1);
  }
}
function geometrie(pos,col,idx){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));if(idx)g.setIndex(idx);g.computeBoundingSphere();return g;
}
function materiauHorizon(u){
  const m=new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide});
  m.onBeforeCompile=s=>{
    s.uniforms.horizonCentre=u.centre;s.uniforms.horizonCiel=u.ciel;s.uniforms.horizonClarte=u.clarte;s.uniforms.horizonVue=u.vue;s.uniforms.horizonEntree=u.entree;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHorizonPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHorizonPosition=(modelMatrix*vec4(transformed,1.0)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vHorizonPosition;
uniform vec2 horizonCentre;
uniform vec3 horizonCiel;
uniform float horizonClarte;
uniform float horizonVue;
uniform float horizonEntree;`).replace('#include <color_fragment>',`#include <color_fragment>
float dH=length(vHorizonPosition.xz-horizonCentre);
float angleH=(vHorizonPosition.y-cameraPosition.y)/max(1.0,dH);
float airH=smoothstep(${PROFIL_PANORAMA.debut}.0,${PROFIL_PANORAMA.plein}.0,dH)*smoothstep(${PROFIL_PANORAMA.angleBas},${PROFIL_PANORAMA.angleHaut},angleH)*exp(-dH/(${PROFIL_PANORAMA.portee}.0*max(.15,horizonVue)))*horizonVue*horizonEntree*${PROFIL_PANORAMA.contraste};
if(airH<.001)discard;
// Teinte atmosphérique bleutée, avec un peu de couleur locale, sans bande verte.
vec3 teinteH=mix(horizonCiel*vec3(.58,.65,.76),diffuseColor.rgb*(.12+.88*horizonClarte),.25);
diffuseColor.rgb=mix(horizonCiel,teinteH,airH);
`);
  };m.customProgramCacheKey=()=> 'horizon-v7-raccord';return m;
}
// Hauteur du triangle effectivement dessiné, pas du sol détaillé. Sert seulement aux silhouettes et rubans.
export function surfaceHorizon(lots,x,z){
  const o=lots.find(q=>contient(q.b,x,z));if(!o)return null;
  const {b,hauteurs:h}=o, i=clamp(Math.floor((x-b.x0)/b.pas),0,N-1),j=clamp(Math.floor((z-b.z0)/b.pas),0,N-1);
  const u=(x-b.x0)/b.pas-i,v=(z-b.z0)/b.pas-j,a=j*(N+1)+i,k=a+N+1;
  return u+v<=1?h[a]+u*(h[a+1]-h[a])+v*(h[k]-h[a]):h[k+1]+(1-u)*(h[k]-h[k+1])+(1-v)*(h[a+1]-h[k+1]);
}
function constructeur(ax,az){
  const pos=[],col=[];
  function tri(a,b,c,t){for(const p of [a,b,c]){pos.push(p[0]-ax,p[1],p[2]-az);col.push(...t);}}
  const quad=(a,b,c,d,t)=>{tri(a,b,c,t);tri(a,c,d,t);};
  function bloc(x,z,y,w,d,h,angle,t,roof=0){
    const c=Math.cos(angle),s=Math.sin(angle),p=(u,v,H)=>[x+c*u+s*v,y+H,z-s*u+c*v];
    const a=p(-w/2,-d/2,0),b=p(w/2,-d/2,0),c0=p(w/2,d/2,0),e=p(-w/2,d/2,0);
    const A=p(-w/2,-d/2,h),B=p(w/2,-d/2,h),C=p(w/2,d/2,h),E=p(-w/2,d/2,h);
    quad(a,b,B,A,t);quad(b,c0,C,B,t);quad(c0,e,E,C,t);quad(e,a,A,E,t);
    if(roof){const r=p(0,-d/2,h+roof),R=p(0,d/2,h+roof);quad(A,E,R,r,COULEURS.toit);quad(B,r,R,C,COULEURS.toit);tri(A,r,B,t);tri(E,C,R,t);}
    else quad(A,B,C,E,t);
  }
  function arbre(x,z,y,w,h,t){const p=[x,y+h,z],a=[x-w,y,z-w],b=[x+w,y,z-w],c=[x+w,y,z+w],d=[x-w,y,z+w];tri(a,b,p,t);tri(b,c,p,t);tri(c,d,p,t);tri(d,a,p,t);}
  return {tri,quad,bloc,arbre,geo:()=>geometrie(pos,col),triangles:()=>pos.length/9};
}
function rubans(b,segments,surface,ax,az,centre,water=false){
  let total=0;const [cx,cz]=centre,teinte=water?COULEURS.eau:COULEURS.route;
  for(const s of segments){
    if(total>=1200)break;
    const x=s.ax+ax,z=s.az+az,xx=s.bx+ax,zz=s.bz+az,dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz);
    if(!len||Math.hypot((x+xx)/2-cx,(z+zz)/2-cz)>2200+len/2)continue;
    const w=water?s.w:s.w/2,n=Math.ceil(len/28),ux=-dz/len*w,uz=dx/len*w;
    for(let i=0;i<n&&total<1200;i++){
      const f=i/n,g=(i+1)/n;
      const pts=[[x+dx*f+ux,z+dz*f+uz],[x+dx*f-ux,z+dz*f-uz],[x+dx*g-ux,z+dz*g-uz],[x+dx*g+ux,z+dz*g+uz]];
      if(pts.some(p=>Math.hypot(p[0]-cx,p[1]-cz)>2300))continue;
      const p=pts.map(([a,c])=>[a,surface(a,c),c]);if(p.some(q=>q[1]==null))continue;
      for(const q of p)q[1]+=.45;
      b.quad(...p,teinte);total++;
    }
  }return total;
}
// Génération purement graphique : les fournisseurs restent ceux du jeu. Jamais de divulgation de noms.
export function creerHorizon(group,anchor,{haut,biome,localites=()=>[],batiments=()=>[],description=null,nains=()=>[],rivieres=()=>[],routes=[]}){
  const root=new THREE.Group();root.name='Horizon V7';group.add(root);
  const ax=anchor.gx,az=anchor.gz,u={centre:{value:new THREE.Vector2()},ciel:{value:new THREE.Color()},clarte:{value:1},vue:{value:0},entree:{value:0}};
  const mat=materiauHorizon(u),cache=new Map();let lots=[],decor=null,job=null,cle='',visible=false,entree=0,disposed=false,samples=0,lastMs=0,renouvellements=0,compteurs={};
  function sample(x,z){
    const k=x+','+z;if(cache.has(k))return cache.get(k);
    const h=haut(x,z),teinte=teinteHorizon(biome(x,z),h),v=[h-1.6,...teinte];cache.set(k,v);samples++;if(cache.size>CACHE_MAX)cache.delete(cache.keys().next().value);return v;
  }
  const effacer=o=>{root.remove(o.mesh);o.mesh.geometry.dispose();};
  function preparer(plan){
    const old=new Map(lots.map(o=>[o.b.cle,o]));return {plan,done:[],old,index:0,i:0,pos:[],col:[],h:[]};
  }
  function avancer(j,limite,deadline){
    let n=0;
    while(j.index<j.plan.length&&n<limite&&(n===0||performance.now()<deadline)){
      const b=j.plan[j.index],prev=j.old.get(b.cle);
      if(prev){j.done.push(prev);j.index++;continue;}
      const i=j.i,x=b.x0+i%(N+1)*b.pas,z=b.z0+Math.floor(i/(N+1))*b.pas,v=sommetHorizon(b,x,z,sample);
      j.pos.push(x-ax,v[0],z-az);j.col.push(...v.slice(1));j.h.push(v[0]);j.i++;n++;
      if(j.i===(N+1)**2){
        const idx=[];cellules(b,idx);const mesh=new THREE.Mesh(geometrie(j.pos,j.col,idx),mat);
        j.done.push({b,mesh,hauteurs:j.h,triangles:idx.length/3});j.index++;j.i=0;j.pos=[];j.col=[];j.h=[];
      }
    }
  }
  function* construireDecor(cx,cz,grilles){
    const b=constructeur(ax,az),surface=(x,z)=>surfaceHorizon(grilles,x,z);
    const ps=localites(cx,cz,3000).filter(p=>p.id!==anchor.id).sort((a,b)=>Math.hypot(a.gx-cx,a.gz-cz)-Math.hypot(b.gx-cx,b.gz-cz)).slice(0,6);
    let maisons=0,foret=0,ouvrages=0,murs=0;const emprises=[{gx:ax,gz:az,r:Math.max(150,anchor.emprise||0)}];
    for(const p of ps){
      const cfg=batiments(p)||{},list=cfg.buildings||[],principaux=list.filter(q=>q.w&&q.d&&!q.dep&&['house','temple','keep','palace'].includes(q.kind));
      emprises.push({gx:p.gx,gz:p.gz,r:Math.max(100,cfg.built||0)});
      const stride=Math.max(1,Math.ceil(principaux.length/42));
      for(const [i,q] of principaux.entries()){
        if(q.kind==='house'&&i%stride)continue;
        const x=p.gx+q.x,z=p.gz+q.z,y=surface(x,z);if(y==null)continue;
        const h=q.h||3.2+Math.max(0,q.floors||0)*2.5;
        // Les monuments récupèrent leurs volumes réels (clochers, ailes et tours).
        // Les maisons ordinaires gardent le proxy à un seul volume.
        const plan=q.kind!=='house'&&description?description(q,cfg):null;
        if(plan){
          const c=Math.cos(plan.turn),s=Math.sin(plan.turn),proj=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
          for(const v of plan.V){const [px,pz]=proj(v.x,v.z),rot=plan.turn+(v.ridge==='x'?Math.PI/2:0),w=v.ridge==='x'?v.d:v.w,d=v.ridge==='x'?v.w:v.d;
            b.bloc(px,pz,y-.5,w,d,v.sh*v.storeys,rot,COULEURS.mur,v.roof==='flat'?0:v.rh||Math.min(w,d)*.46);}
          for(const v of plan.Rd){const [px,pz]=proj(v.x,v.z);b.bloc(px,pz,y-.5,2*v.r,2*v.r,v.h,plan.turn,COULEURS.pierre,v.roof==='flat'?0:v.rh||v.r*1.5);}
        }else b.bloc(x,z,y-.5,q.w,q.d,h,q.rot??({s:0,n:Math.PI,e:Math.PI/2,w:-Math.PI/2}[q.door]||0),COULEURS.mur,q.kind==='keep'?0:Math.min(q.w*.32,4.5));
        maisons++;yield;
      }
      for(const mur of cfg.ramparts||[]){
        const pts=mur.pts||[];
        for(let i=0;i<pts.length;i++){
          const a=pts[i],c=pts[(i+1)%pts.length],dx=c[0]-a[0],dz=c[1]-a[1],long=Math.hypot(dx,dz);if(long<.1)continue;
          const x=p.gx+(a[0]+c[0])/2,z=p.gz+(a[1]+c[1])/2,y=surface(x,z);if(y==null)continue;
          b.bloc(x,z,y-.5,long,2,mur.kind==='pierre'?6:3,Math.atan2(-dz,dx),COULEURS.pierre);murs++;yield;
        }
      }
    }
    const ns=nains(cx,cz,2800).slice(0,4);
    for(const site of ns){
      for(const p of site.pieces){
        if(!p.solid||p.w*p.d<2)continue;
        const y=surface(p.x,p.z);if(y==null)continue;
        b.bloc(p.x,p.z,y+p.y-.4,p.w,p.d,p.h,p.angle,COULEURS.pierre);ouvrages++;yield;
      }
    }
    const grille=96;
    for(let j=Math.floor((cz-1950)/grille);j<=Math.floor((cz+1950)/grille);j++){yield;for(let i=Math.floor((cx-1950)/grille);i<=Math.floor((cx+1950)/grille);i++){
      const x=(i+.2+.6*hasardSol(i,j,1))*grille,z=(j+.2+.6*hasardSol(i,j,2))*grille,d=Math.hypot(x-cx,z-cz);
      if(d>2000||d<230||emprises.some(p=>Math.hypot(p.gx-x,p.gz-z)<p.r))continue;
      const bio=biome(x,z);if(hasardSol(i,j,3)>bio.forest*.88)continue;
      const y=surface(x,z);if(y==null)continue;
      const h=8+hasardSol(i,j,4)*9;b.arbre(x,z,y,3.8,h,COULEURS.sapin);b.arbre(x+7,z-5,y,3, h*.86,COULEURS.sapin);foret+=2;
    }}
    const chemins=rubans(b,routes,surface,ax,az,[cx,cz]);yield;
    const cours=rubans(b,rivieres(cx,cz,2300),surface,0,0,[cx,cz],true);yield;
    const mesh=new THREE.Mesh(b.geo(),mat);
    return {mesh,triangles:b.triangles(),compteurs:{maisons,murs,foret,ouvrages,chemins,cours}};
  }
  function annuler(){if(!job)return;for(const o of job.done)if(!lots.includes(o))o.mesh.geometry.dispose();job=null;}
  function actualiser(x,z,{ciel,brume=1,jour=1,dt=.016,tactique=false}={}){
    if(disposed)return;const debut=performance.now();u.centre.value.set(x,z);if(ciel)u.ciel.value.copy(ciel);u.clarte.value=clamp(jour,0,1);
    const cible=clamp((brume-.48)/.34,0,1);u.vue.value=cible;visible=!tactique&&cible>.01;root.visible=visible;
    if(!visible){lastMs=0;return;}
    const gx=x+ax,gz=z+az,plan=planHorizon(gx,gz),key=plan.map(b=>b.cle).join('|');
    if(key!==cle&&key!==job?.key){annuler();job=preparer(plan);job.key=key;job.centre=[gx,gz];}
    if(job){avancer(job,BUDGET_HORIZON,debut+4);
      if(job.index===job.plan.length){
        if(!job.decor)job.decor=construireDecor(...job.centre,job.done);
        let resultat;
        for(let i=0;i<32&&(i===0||performance.now()<debut+4);i++){
          resultat=job.decor.next();if(resultat.done)break;
        }
        if(resultat?.done){
          for(const o of lots)if(!job.done.includes(o))effacer(o);
          for(const o of job.done)if(!lots.includes(o))root.add(o.mesh);
          if(decor)effacer(decor);decor=resultat.value;root.add(decor.mesh);compteurs=decor.compteurs;
          lots=job.done;cle=job.key;job=null;renouvellements++;
        }
      }
    }
    if(lots.length)entree=Math.min(1,entree+clamp(dt,0,.1)*1.5);u.entree.value=entree;lastMs=performance.now()-debut;
  }
  return {actualiser,root,
    stats:()=>({visible,grilles:lots.length,triangles:lots.reduce((a,b)=>a+b.triangles,0)+(decor?.triangles||0),cache:cache.size,samples,renouvellements,attente:job?Math.max(1,job.plan.length-job.index):0,ms:+lastMs.toFixed(2),...compteurs}),
    dispose(){if(disposed)return;disposed=true;annuler();for(const o of lots)effacer(o);if(decor)effacer(decor);lots=[];decor=null;cache.clear();root.removeFromParent();mat.dispose();}
  };
}

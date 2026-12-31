// Couverture décorative locale : positions absolues, sans collision ni simulation.
import * as THREE from '../vendor/three.module.min.js';
export const TYPES_SOL=['herbe','fougere','fleurs','mousse','feuilles','racines','cailloux','roseaux'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const GRID=2.2, MARGE=4, BUDGET=96;
export function hasardSol(i,j,k=0){
  let n=Math.imul(i,0x1f123bb5)^Math.imul(j,0x5f356495)^Math.imul(k+1,0x6c50b47c);
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
export function rayonSol(q=1){return clamp(Number.isFinite(q)?26*q:26,16,42);}
export function candidatsSol(gx,gz,rayon){
  const r=rayon+MARGE, a=[];
  for(let j=Math.floor((gz-r)/GRID);j<=Math.floor((gz+r)/GRID);j++)for(let i=Math.floor((gx-r)/GRID);i<=Math.floor((gx+r)/GRID);i++){
    const x=(i+.18+.64*hasardSol(i,j,1))*GRID,z=(j+.18+.64*hasardSol(i,j,2))*GRID,d=Math.hypot(x-gx,z-gz);
    if(d<=r)a.push({gx:x,gz:z,id:i+','+j,i,j,d,u:hasardSol(i,j,3),v:hasardSol(i,j,4),patch:hasardSol(Math.floor(i/5),Math.floor(j/5),5)});
  }
  return a.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j);
}
// Choix ecologique : le terrain fournit les contraintes de ses vrais registres.
export function typeSol(c,{b={},alt=0,pente=0,terre=null,berge=false,arbre=false}={}){
  if(terre&&!['pature','friche'].includes(terre))return null;
  if(alt>=2700||pente>52)return null;
  const f=b.forest||0,m=b.marsh||0,h=b.hills||0,mt=b.mount||0;
  if(alt>2100||pente>34){return c.u<.22+.12*c.patch?'cailloux':null;}
  const dens=clamp(.48+.25*c.patch+.13*f+.06*m-.15*mt-.12*Math.max(0,(alt-1400)/700),.18,.88);
  if(c.u>dens)return null;
  const v=c.v;
  if(berge)return v<.55?'roseaux':v<.78?'herbe':v<.9?'mousse':'cailloux';
  if(m>.55)return v<.40?'roseaux':v<.67?'herbe':v<.83?'mousse':'fougere';
  if(f>.55)return arbre&&v<.18?'racines':v<.38?'feuilles':v<.62?'fougere':v<.79?'mousse':v<.96?'herbe':'cailloux';
  if(mt>.25||h>.65)return v<.26?'cailloux':v<.39?'mousse':v<.46?'fleurs':'herbe';
  return v<.19?'fleurs':v<.25?'cailloux':v<.30?'feuilles':v<.36?'fougere':'herbe';
}
const PALETTES={
  ete:[0x8db353,0x658e43,0xf0dda0,0x819451,0x957047,0x826348,0xa7a29a,0x9ca85a],
  printemps:[0xa4c568,0x82b655,0xffe6ba,0x95b15c,0x947858,0x826348,0xa7a29a,0xaabf65],
  automne:[0xb2a16b,0xb49256,0xc0ad76,0x8e8952,0xd18d4e,0x826348,0xa7a29a,0xc0a26b],
  hiver:[0xb8b4a1,0xa5a394,0xb9b4a1,0xa3a99b,0x9c8b7b,0x8c8275,0xbcc0bc,0xb6b29a]
};
export function aspectSol(type,saison){
  const i=TYPES_SOL.indexOf(type),palette=PALETTES[saison]||PALETTES.ete;
  const visible=type==='fleurs'&&saison==='hiver'?'herbe':type;
  return {type:visible,couleur:palette[i],taille:saison==='hiver'&&['herbe','fleurs','fougere','roseaux'].includes(type)?.58:saison==='automne'&&type==='fougere'?.8:1};
}
// Petites geometries originales, matrices fixes et couleur par instance.
export function geometrieSol(type){
  const p=[],co=[],put=(a,b,c,t=1)=>{p.push(...a,...b,...c);for(let i=0;i<3;i++)co.push(t,t,t);};
  const blade=(x,z,a,w,h,bend=0)=>{
    const dx=Math.cos(a)*w,dz=Math.sin(a)*w,bx=-Math.sin(a)*bend,bz=Math.cos(a)*bend;
    const A=[x-dx,0,z-dz],B=[x+dx,0,z+dz],C=[x,bend*.05+h*.57,z],D=[x+bx,h,z+bz];
    put(A,B,C,.67);put(A,C,D,.95);put(C,B,D,.85);
  };
  if(type==='herbe'||type==='roseaux'){
    const n=type==='herbe'?7:5, h=type==='herbe'?.31:.88;
    for(let i=0;i<n;i++){const a=i*2.39996;blade(.14*Math.cos(a),.14*Math.sin(a),a,type==='herbe'?.043:.035,h*(.65+(i%3)*.17),h*.30);}
  }else if(type==='fougere'){
    for(let i=0;i<6;i++){const a=i*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a),tip=[dx*.50,.28,dz*.50];
      put([0,.05,0],[dx*.26-dz*.11,.40,dz*.26+dx*.11],tip,.9);
      put([0,.05,0],tip,[dx*.26+dz*.11,.37,dz*.26-dx*.11],.73);
      for(let j=1;j<=3;j++){const t=j/4,x=dx*t*.50,z=dz*t*.50,y=.32-.12*t;put([x,y,z],[x-dz*.12,y-.04,z+dx*.12],[x+dx*.12,y-.02,z+dz*.12],.82);put([x,y,z],[x+dx*.12,y-.02,z+dz*.12],[x+dz*.12,y-.04,z-dx*.12],.95);}
    }
  }else if(type==='fleurs'){
    for(let i=0;i<3;i++){const a=i*2.4,x=.14*Math.cos(a),z=.14*Math.sin(a),h=.26+.07*i;
      blade(x,z,a,.025,h,0);
      for(let j=0;j<5;j++){const t=j*2*Math.PI/5;put([x,h,z],[x+.09*Math.cos(t),h+.025,z+.09*Math.sin(t)],[x+.09*Math.cos(t+.82),h+.025,z+.09*Math.sin(t+.82)],1);}
    }
  }else if(type==='racines'){
    for(let i=0;i<4;i++){const a=i*1.57,dx=Math.cos(a),dz=Math.sin(a);const tip=[dx*.55,.01,dz*.55],m=[dx*.23,.1,dz*.23];put([0,.10,0],[dx*.22-dz*.075,.015,dz*.22+dx*.075],m,.62);put(m,[dx*.22-dz*.075,.015,dz*.22+dx*.075],tip,.53);put(m,tip,[dx*.22+dz*.065,.015,dz*.22-dx*.065],.9);}
  }else if(type==='cailloux'){
    for(let i=0;i<3;i++){const a=i*2.4,x=.17*Math.cos(a),z=.17*Math.sin(a),r=.13+i*.025,H=.11+i*.035;
      for(let j=0;j<5;j++){const t=j*2*Math.PI/5,s=t+2*Math.PI/5;put([x,H,z],[x+r*Math.cos(t),.012,z+r*Math.sin(t)],[x+r*Math.cos(s),.012,z+r*Math.sin(s)],.62+j*.07);}
    }
  }else {
    const n=type==='mousse'?8:12;
    for(let i=0;i<n;i++){const a=i*2.39996,x=.27*Math.cos(a),z=.27*Math.sin(a),r=type==='mousse'?.16:.09,y=type==='mousse'?.04:.018;
      put([x-r,y,z],[x+r,y,z],[x,y+.025,z+r],.68+(i%4)*.1);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(co,3));geo.computeVertexNormals();return geo;
}
export function materialSol(uniformes){
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  m.onBeforeCompile=s=>{s.uniforms.solCentre=uniformes.centre;s.uniforms.solRayon=uniformes.rayon;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 solCentre; uniform float solRayon;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat solFade=1.0-smoothstep(solRayon-7.0,solRayon,length(instanceMatrix[3].xz-solCentre)); transformed*=solFade;');};
  m.customProgramCacheKey=()=> 'couverture-sol-v5';return m;
}
export function creerCouverture(group,{anchor,sample}){
  const lots=new Map(),cache=new Map(),u={centre:{value:new THREE.Vector2()},rayon:{value:26}};
  const mat=materialSol(u),temp=new THREE.Object3D(),col=new THREE.Color(),up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3();
  let q=1,saison='ete',plan=[],attente=[],last=null,revision=-1,dirty=true,stats={};
  function lot(type){
    if(!lots.has(type)){const g=geometrieSol(type),mesh=new THREE.InstancedMesh(g,mat,2048);mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh);lots.set(type,mesh);}
    return lots.get(type);
  }
  function dessiner(){
    for(const m of lots.values())m.count=0;
    const types={};let triangles=0,total=0;
    for(const c of plan){
      const s=cache.get(c.id);if(!s)continue;
      const a=aspectSol(s.type,saison),mesh=lot(a.type);
      if(mesh.count>=mesh.instanceMatrix.count)continue; // la grille et le rayon bornent le total à moins de 2048
      const k=.72+.56*hasardSol(c.i,c.j,7),scale=(.75+.55*hasardSol(c.i,c.j,6))*a.taille;
      temp.position.set(c.gx-anchor.gx,s.y+.025,c.gz-anchor.gz);temp.quaternion.identity();
      if(['mousse','feuilles','racines','cailloux'].includes(a.type))temp.quaternion.setFromUnitVectors(up,normal.set(-(s.dx||0),1,-(s.dz||0)).normalize());
      temp.rotateY(hasardSol(c.i,c.j,8)*Math.PI*2);temp.scale.setScalar(scale);temp.updateMatrix();
      mesh.setMatrixAt(mesh.count,temp.matrix);mesh.setColorAt(mesh.count,col.setHex(a.couleur).multiplyScalar(k));mesh.count++;total++;types[a.type]=(types[a.type]||0)+1;
      triangles+=mesh.geometry.attributes.position.count/3;
    }
    for(const m of lots.values()){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
    stats={total,types,triangles,lots:[...lots.values()].filter(m=>m.count).length,attente:attente.length,rayon:rayonSol(q)};
  }
  return {
    setDetail(v){if(v!==q){q=v;dirty=true;}},
    setSeason(v){if(v!==saison){saison=v;dirty=true;}},
    update(x,z,rev,all=false){
      const r=rayonSol(q);u.centre.value.set(x,z);u.rayon.value=r;
      if(dirty||rev!==revision||!last||Math.hypot(x-last[0],z-last[1])>=MARGE-1){
        plan=candidatsSol(x+anchor.gx,z+anchor.gz,r);const ids=new Set(plan.map(c=>c.id));
        for(const id of cache.keys())if(!ids.has(id))cache.delete(id);
        attente=plan.filter(c=>!cache.has(c.id));last=[x,z];revision=rev;dirty=true;
      }
      let n=0;
      while(attente.length&&(all||n<BUDGET)){
        const c=attente.shift(),s=sample(c);
        if(s!==undefined)cache.set(c.id,s); // une parcelle absente sera réessayée au prochain chargement
        n++;
      }
      if(dirty||n){dessiner();dirty=false;}
      return {...stats};
    },
    stats:()=>({...stats,types:{...(stats.types||{})}}),
    dispose(){for(const m of lots.values()){group.remove(m);m.dispose();m.geometry.dispose();}mat.dispose();lots.clear();cache.clear();attente=[];}
  };
}

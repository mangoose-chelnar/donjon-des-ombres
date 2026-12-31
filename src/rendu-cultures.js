// Géométries agricoles originales : décor déterministe, aucune production supplémentaire.
import * as THREE from '../vendor/three.module.min.js';
const FAMILLES={ble:'epis',seigle:'epis',orge:'epis',avoine:'epis',epeautre:'epis',pois:'legumineuse',feves:'legumineuse',lin:'lin',chanvre:'chanvre',choux:'choux',navets:'navets',potager:'choux',vigne:'vigne'};
export const CULTURES=Object.freeze(Object.keys(FAMILLES));
export function pointsCulture(p,l,grid=2.2){
  if(!FAMILLES[l?.crop]||!l.id)return [];
  // Chaque case absolue possède ses plants, même lorsqu'une rangée traverse une parcelle de streaming.
  const a=Math.cos(l.th),b=Math.sin(l.th),x0=p.i*grid,z0=p.j*grid,x1=x0+grid,z1=z0+grid;
  if(!Number.isFinite(x0+z0+l.cx+l.cz+l.th))return [];
  const u=(x,z)=>(x-l.cx)*a+(z-l.cz)*b,v=(x,z)=>-(x-l.cx)*b+(z-l.cz)*a;
  const corners=[[x0,z0],[x0,z1],[x1,z0],[x1,z1]],us=corners.map(t=>u(...t)),vs=corners.map(t=>v(...t));
  const du=l.crop==='vigne'?3:1.75,dv=l.crop==='vigne'?2.4:2.1,points=[];
  for(let i=Math.ceil(Math.min(...us)/du);i<=Math.floor(Math.max(...us)/du);i++)
    for(let j=Math.ceil(Math.min(...vs)/dv);j<=Math.floor(Math.max(...vs)/dv);j++){
      const gx=l.cx+i*du*a-j*dv*b,gz=l.cz+i*du*b+j*dv*a;
      if(gx>=x0&&gx<x1&&gz>=z0&&gz<z1)points.push({gx,gz,angle:-l.th,type:'culture:'+l.crop});
    }
  return points;
}
export function aspectCulture(type,saison){
  const crop=type.slice(8),f=FAMILLES[crop],s=saison||'ete';
  if(!f)return null;
  if(f==='vigne')return {type:'culture:vigne'+(s==='hiver'?'-nue':''),couleur:0xffffff,taille:1};
  if(s==='hiver')return null;
  if(s==='automne'&&['epis','lin','chanvre','legumineuse'].includes(f))return {type:'culture:chaume',couleur:0xc2a36a,taille:1};
  return {type:'culture:'+f+(f==='epis'&&s==='printemps'?'-vert':''),couleur:0xffffff,taille:s==='printemps'&&f!=='epis'?.65:1};
}
export function geometrieCulture(type){
  const f=type.slice(8),p=[],colors=[];
  const tri=(a,b,c,h)=>{p.push(...a,...b,...c);const col=new THREE.Color(h);for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b);};
  const leaf=(x,y,z,dx,dz,w,h,c)=>{
    const a=[x,y,z],b=[x+dx*.5-dz*w,y+h*.85,z+dz*.5+dx*w],d=[x+dx,y+h*.4,z+dz],e=[x+dx*.5+dz*w,y+h*.6,z+dz*.5-dx*w];
    tri(a,b,d,c);tri(a,d,e,c);
  };
  const stalk=(x,z,h,w,c)=>{tri([x-w,0,z],[x+w,0,z],[x,h,z],c);tri([x,0,z-w],[x,0,z+w],[x,h,z],c);};
  const bud=(x,y,z,r,h,c)=>{for(let k=0;k<4;k++){const a=k*Math.PI/2,b=a+Math.PI/2;tri([x,y+h,z],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],c);}};
  if(f.startsWith('epis')||f==='chaume'){
    const vert=f.endsWith('vert'),chaume=f==='chaume';
    for(let i=0;i<6;i++){const x=(i%2-.5)*.24,z=(Math.floor(i/2)-1)*.52,h=chaume?.14:vert?.48:.78+(i%3)*.10;
      stalk(x,z,h,.021,vert?0x668b3c:0xc0a052);if(!chaume){leaf(x,h*.35,z,.25,.12,.3,.2,vert?0x9ca64d:0xcbb46b);bud(x,h*.83,z,.07,.2,vert?0x8cad4f:0xe9cc75);}}
  }else if(f==='vigne'||f==='vigne-nue'){
    stalk(0,0,1.05,.065,0x73543b);for(const z of [-.9,.9]){stalk(0,z,.9,.026,0x71533d);tri([-.025,.7,0],[.025,.7,0],[0,.7,z],0x72583e);}
    if(f==='vigne')for(let k=0;k<6;k++){const z=(k-2.5)*.27,side=k%2?1:-1;leaf(0,.65,z,side*.44,.2,.7,.5,0x4b762f);bud(side*.18,.55,z,.105,.17,0x53405a);}
  }else if(f==='choux'||f==='navets'){
    for(let j=0;j<2;j++){const z=(j-.5)*.8;for(let i=0;i<7;i++){const a=i*2.39996;leaf(0,.04,z,Math.cos(a)*.37,Math.sin(a)*.37,.68,.26,i%2?0x4d8142:0x79a35b);}bud(0,.15,z,.17,.16,f==='navets'?0xa9b582:0x9db763);}
  }else{
    for(let i=0;i<4;i++){const z=(i-1.5)*.38,x=(i%2-.5)*.22,h=f==='chanvre'?.98:f==='lin'?.64:.52;stalk(x,z,h,.025,0x60843c);
      for(let j=0;j<3;j++){const a=j*2.4;leaf(x,h*(.22+j*.19),z,.25*Math.cos(a),.25*Math.sin(a),.55,.18,0x79a64e);}
      if(f==='lin')bud(x,h,z,.075,.035,0x849dcc);else if(f==='legumineuse')bud(x+.12,h*.7,z,.055,.12,0xb4be72);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
}

// LOD architectural : les volumes de silhouette restent les volumes réels.
// Seuls les détails explicitement marqués par le constructeur s'estompent.
import * as THREE from '../vendor/three.module.min.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function seuilsArchitecture(q=1){
  q=Number.isFinite(q)?clamp(q,.5,3):1;
  return {debut:clamp(42*q,22,82),fin:clamp(72*q,38,120)};
}
export function celluleArchitecture(x,z){return Math.floor(x/48)+','+Math.floor(z/48);}
export function distanceBoiteArchitecture(x,z,b){
  return Math.hypot(Math.max(b.min.x-x,0,x-b.max.x),Math.max(b.min.z-z,0,z-b.max.z));
}
export function marquerDetails(g,fn){
  const n=g.children.length,v=fn();
  for(let i=n;i<g.children.length;i++)g.children[i].userData.archDetail=true;
  return v;
}
// Aucun volume structurel nain ou élément du couronnement n'est retiré.
export function detailNain(p){
  return !p.solid&&(p.module==='dalle'||p.module==='rails'||(['fer','clair','noir','or'].includes(p.mat)&&Math.min(p.w,p.h,p.d)<=.18));
}
export function materiauArchitecture(base,u){
  const m=base.clone();
  m.onBeforeCompile=s=>{
    s.uniforms.archCentre=u.centre;s.uniforms.archSeuils=u.seuils;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vArchXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvArchXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vArchXZ;
uniform vec2 archCentre;
uniform vec2 archSeuils;
float archB2(vec2 p){return mod(p.x+p.y,2.0)*2.0+p.y;}
float archB4(vec2 p){p=mod(floor(p),4.0);return(4.0*archB2(mod(p,2.0))+archB2(floor(p/2.0))+.5)/16.0;}
`).replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
float archPoids=1.0-smoothstep(archSeuils.x,archSeuils.y,length(vArchXZ-archCentre));
if(archB4(gl_FragCoord.xy)>=archPoids)discard;
`);
  };
  m.customProgramCacheKey=()=> 'architecture-detail-v6';
  return m;
}
export function creerRenduArchitecture(){
  const initial=seuilsArchitecture(1),u={centre:{value:new THREE.Vector2()},seuils:{value:new THREE.Vector2(initial.debut,initial.fin)}};
  let detail=initial,last=null,disposed=false;
  const objets=new Map(),mats=new Map();
  function ajouter(mesh){
    if(disposed||!mesh.userData.archDetail||objets.has(mesh)||!mesh.geometry||Array.isArray(mesh.material))return false;
    const base=mesh.material;
    let m=mats.get(base);if(!m){m={mat:materiauArchitecture(base,u),n:0};mats.set(base,m);}
    m.n++;mesh.material=m.mat;mesh.updateMatrix();mesh.geometry.computeBoundingBox();
    const boite=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix),triangles=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;
    const o={base,boite,triangles,visible:mesh.visible};objets.set(mesh,o);
    if(last)mesh.visible=o.visible&&distanceBoiteArchitecture(last[0],last[1],boite)<detail.fin;
    return true;
  }
  function retirer(mesh){
    const o=objets.get(mesh);if(!o)return false;
    const m=mats.get(o.base);mesh.material=o.base;mesh.visible=o.visible;objets.delete(mesh);
    if(--m.n===0){m.mat.dispose();mats.delete(o.base);}return true;
  }
  function update(x,z){
    last=[x,z];u.centre.value.set(x,z);
    for(const [m,o] of objets)m.visible=o.visible&&distanceBoiteArchitecture(x,z,o.boite)<detail.fin;
  }
  return {ajouter,retirer,update,
    setDetail(q){detail=seuilsArchitecture(q);u.seuils.value.set(detail.debut,detail.fin);if(last)update(...last);},
    stats(){let visibles=0,triangles=0,totalTriangles=0;for(const [m,o] of objets){totalTriangles+=o.triangles;if(m.visible){visibles++;triangles+=o.triangles;}}return {lots:objets.size,visibles,triangles,totalTriangles,...detail};},
    dispose(){if(disposed)return;for(const m of objets.keys()){retirer(m);if(m.userData.archDispose){m.geometry.dispose();m.parent?.remove(m);}}disposed=true;}
  };
}

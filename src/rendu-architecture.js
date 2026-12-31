// LOD architectural : les volumes de silhouette restent les volumes réels.
// Seuls les détails explicitement marqués par le constructeur s'estompent.
import * as THREE from '../vendor/three.module.min.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Les détails (colombages, volets, enseignes) restent affichés tant qu'ils se distinguent : ils ne s'effacent que très
// loin, d'un coup et lot par lot, là où ils ne font plus que quelques pixels. Pas de fondu tramé (il se voyait, en points,
// comme sur les arbres) : chaque lot a son propre seuil, stable, et une zone morte empêche les allers-retours.
export const DETAIL_ARCHITECTURE={distance:170,min:110,max:260,zoneMorte:14,decalage:12};
export function seuilsArchitecture(q=1){
  q=Number.isFinite(q)?clamp(q,.5,3):1;
  const fin=clamp(DETAIL_ARCHITECTURE.distance*q,DETAIL_ARCHITECTURE.min,DETAIL_ARCHITECTURE.max);
  return {debut:fin-DETAIL_ARCHITECTURE.zoneMorte,fin}; /* masqué au-delà de fin ; réaffiché en deçà de debut */
}
// Décalage stable d'un lot, de -1 à 1, d'après sa place
export function decalageLot(b){const v=Math.sin(Math.round(b.min.x+b.max.x)*12.9898+Math.round(b.min.z+b.max.z)*78.233)*43758.5453;return (v-Math.floor(v))*2-1;}
// Le lot est-il affiché ? Avec hystérésis : `avant` est son état précédent
export function detailVisible(distance,avant,seuils,decalage=0){const d=distance-decalage*DETAIL_ARCHITECTURE.decalage;return avant?d<seuils.fin:d<seuils.debut;}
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
export function creerRenduArchitecture(){
  let detail=seuilsArchitecture(1),last=null,disposed=false;
  const objets=new Map();
  const regler=(m,o)=>{o.affiche=detailVisible(distanceBoiteArchitecture(last[0],last[1],o.boite),o.affiche,detail,o.decalage);m.visible=o.visible&&o.affiche;};
  function ajouter(mesh){
    if(disposed||!mesh.userData.archDetail||objets.has(mesh)||!mesh.geometry||Array.isArray(mesh.material))return false;
    mesh.updateMatrix();mesh.geometry.computeBoundingBox();
    const boite=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix),triangles=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;
    const o={boite,triangles,visible:mesh.visible,affiche:true,decalage:decalageLot(boite)};objets.set(mesh,o);
    if(last){o.affiche=distanceBoiteArchitecture(last[0],last[1],boite)-o.decalage*DETAIL_ARCHITECTURE.decalage<detail.debut;mesh.visible=o.visible&&o.affiche;}
    return true;
  }
  function retirer(mesh){
    const o=objets.get(mesh);if(!o)return false;
    mesh.visible=o.visible;objets.delete(mesh);return true;
  }
  function update(x,z){
    last=[x,z];
    for(const [m,o] of objets)regler(m,o);
  }
  return {ajouter,retirer,update,
    setDetail(q){detail=seuilsArchitecture(q);if(last)update(...last);},
    stats(){let visibles=0,triangles=0,totalTriangles=0;for(const [m,o] of objets){totalTriangles+=o.triangles;if(m.visible){visibles++;triangles+=o.triangles;}}return {lots:objets.size,visibles,triangles,totalTriangles,...detail};},
    dispose(){if(disposed)return;for(const m of [...objets.keys()]){retirer(m);if(m.userData.archDispose){m.geometry.dispose();m.parent?.remove(m);}}disposed=true;}
  };
}

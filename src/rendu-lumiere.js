// Éclairage extérieur et ombres de contact. Aucun calcul de visibilité de jeu.
import * as THREE from '../vendor/three.module.min.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function cycleSoleil(h){
  h=((h%24)+24)%24;
  const jour=smooth(5,8,h)*(1-smooth(18.5,21.5,h)),crepuscule=Math.max(0,1-Math.abs(jour-.5)*2)*.6;
  const phase=(h-6)*Math.PI/12,x=-Math.cos(phase),y=Math.max(.12,Math.sin(phase)),z=.45,n=Math.hypot(x,y,z);
  return {jour,crepuscule,direction:[x/n,y/n,z/n]};
}
export function profilLumiere(cycle,mo,gris,meteo){
  const f=cycle.jour,nuit=1-f,ml=mo.light*nuit,cloud=1-.55*gris*nuit;
  // Une petite réserve de lumière diffuse extérieure, pas de changement sous terre.
  return {diffuse:(.16+1.12*f+1.5*ml*cloud)*Math.min(1.6,meteo),
    soleil:1.7*f*Math.min(1,meteo)*(1-.6*gris),
    ombreArbre:(.12+.48*f*(1-.65*gris))*(.8+.2*meteo),
    ombreActeur:.20+.35*f*(1-.5*gris),
    feuillage:.35+.65*f,
    acteurs:.22+.78*f+.5*ml*cloud};
}
export function sourcesProches(sources,x,z,rayon,max){
  const tries=sources.map(s=>({s,d:Math.hypot(s.x-x,s.z-z)})).filter(a=>a.d<rayon)
    .sort((a,b)=>a.d-b.d||a.s.x-b.s.x||a.s.z-b.s.z);
  const limite=Math.min(rayon,tries[max]?.d??rayon);
  return tries.slice(0,max).map(a=>({...a.s,fondu:limite>0?1-smooth(limite*.72,limite,a.d):1}));
}
// Interpolation exacte des deux triangles du sol, sans changer l'altitude logique.
export function hauteurTriangleSol(positions,n,u,v){
  u=clamp(u,0,n-1-1e-8);v=clamp(v,0,n-1-1e-8);
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=(j*n+i)*3+1;
  const h00=positions[k],h10=positions[k+3],h01=positions[k+n*3],h11=positions[k+n*3+3];
  return a+b<=1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b);
}

const SEG=12, VERT=SEG*9; // deux anneaux, 36 triangles par ombre
const cercle=Array.from({length:SEG},(_,i)=>[Math.cos(i*2*Math.PI/SEG),Math.sin(i*2*Math.PI/SEG)]);
function lotOmbres(group,max){
  const g=new THREE.BufferGeometry(),pos=new Float32Array(max*VERT*3),col=new Float32Array(max*VERT*4);
  g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color',new THREE.BufferAttribute(col,4).setUsage(THREE.DynamicDrawUsage));
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=1;group.add(mesh);g.setDrawRange(0,0);
  let count=0;
  function rebuild(items,hauteur){
    let k=0;count=0;
    for(const t of items){
      if(count>=max)break;
      const y=hauteur(t.x,t.z);
      if(!Number.isFinite(y)||(Number.isFinite(t.y)&&Math.abs(t.y-y)>.8))continue;
      const pts=[[t.x,y+.09,t.z,t.fondu]];
      for(const r of [.48,1])for(const [dx,dz] of cercle){
        const x=t.x+dx*t.r*r,z=t.z+dz*t.r*r,sol=hauteur(x,z);
        pts.push([x,sol+.09,z,r===1?0:t.fondu*.68]);
      }
      if(pts.some(p=>!Number.isFinite(p[1])||Math.abs(p[1]-y)>Math.max(.7,t.r*.8)))continue;
      const vertex=i=>{const p=pts[i];pos.set(p.slice(0,3),k*3);col.set([.10,.13,.12,p[3]],k*4);k++;};
      for(let i=0;i<SEG;i++){const j=(i+1)%SEG,a=1+i,b=1+j,c=1+SEG+i,d=1+SEG+j;
        for(const v of [0,a,b,a,c,b,b,c,d])vertex(v);
      }
      count++;
    }
    g.setDrawRange(0,k);g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;mesh.visible=count>0;
    return count;
  }
  return {mesh,rebuild,count:()=>count,dispose(){group.remove(mesh);g.dispose();mat.dispose();}};
}
// Ombres statiques de canopée et mobiles des personnages, deux lots au plus.
// Les arbres sont sélectionnés d'après leur position réelle, non leur LOD.
export function creerOmbres(group,{hauteur,arbres,revision}){
  const fixes=lotOmbres(group,160),mobiles=lotOmbres(group,48);
  let last=null,rev=-1,qualite=1,actives=true,lastMobile=-Infinity;
  return {
    update(x,z,acteurs,profil,q=1,now=performance.now()){
      const mode=q<.75?0:1;
      if(mode!==qualite){qualite=mode;last=null;lastMobile=-Infinity;}
      const r=qualite?52:32,rv=revision();
      if(!last||Math.hypot(x-last[0],z-last[1])>=3||rv!==rev){
        const items=sourcesProches(arbres(x,z,r),x,z,r,qualite?160:60);
        fixes.rebuild(items,hauteur);last=[x,z];rev=rv;
      }
      if(now-lastMobile>=33){mobiles.rebuild(sourcesProches(acteurs,x,z,qualite?30:20,qualite?48:24),hauteur);lastMobile=now;}
      fixes.mesh.material.opacity=profil.ombreArbre;mobiles.mesh.material.opacity=profil.ombreActeur;
      fixes.mesh.visible=actives&&fixes.count()>0;mobiles.mesh.visible=actives&&mobiles.count()>0;
    },
    visible(v){actives=v;fixes.mesh.visible=v&&fixes.count()>0;mobiles.mesh.visible=v&&mobiles.count()>0;},
    stats:()=>({arbres:fixes.count(),acteurs:mobiles.count(),lots:2}),
    dispose(){fixes.dispose();mobiles.dispose();}
  };
}

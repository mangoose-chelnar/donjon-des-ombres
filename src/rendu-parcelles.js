// Ordonnancement graphique : coordonnées absolues, aucun changement de génération.
export const cleParcelle=(x,z)=>x+','+z;
// Partie fractionnaire de la tuile répétée : calcul en double précision,
// avant stockage des sommets en Float32. Empêche les UV gigantesques.
export function phaseTexture(coord,periode){const u=coord/periode;return u-Math.floor(u);}

export function distanceParcelle(x,z,cx,cz,taille){
  const dx=Math.max(cx*taille-x,0,x-(cx+1)*taille),dz=Math.max(cz*taille-z,0,z-(cz+1)*taille);
  return Math.hypot(dx,dz);
}
// Projection horizontale du tronc de pyramide de la caméra (profondeur
// mesurée sur l'axe optique, comme la brume de Three). Boîte conservative.
export function empreinteVue({yaw=0,pitch=0,fov=68,aspect=1}={}){
  const s=Math.sin(yaw),c=Math.cos(yaw),p=Math.sin(pitch),q=Math.cos(pitch);
  const v=Math.tan(fov*Math.PI/360),h=v*aspect;
  const xs=[0],zs=[0];
  for(const a of [-1,1])for(const b of [-1,1]){
    xs.push(-s*q+a*c*h+b*s*p*v);zs.push(-c*q-a*s*h+b*c*p*v);
  }
  return {xmin:Math.min(...xs),xmax:Math.max(...xs),zmin:Math.min(...zs),zmax:Math.max(...zs)};
}
function bornes(x,z,d,vue,taille,marge=0){
  return [Math.floor((x+d*vue.xmin-marge)/taille),Math.floor((x+d*vue.xmax+marge)/taille),
    Math.floor((z+d*vue.zmin-marge)/taille),Math.floor((z+d*vue.zmax+marge)/taille)];
}
export function couvertureVue(x,z,dist,vue,taille,charge,marge=8){
  const [a,b,c,d]=bornes(x,z,dist,vue,taille,marge);
  for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)if(!charge(i,j))return false;
  return true;
}
export function profondeurDisponible(x,z,maximum,vue,taille,charge){
  if(couvertureVue(x,z,maximum,vue,taille,charge))return maximum;
  let bas=0,haut=maximum;
  for(let k=0;k<12;k++){const m=(bas+haut)*.5;if(couvertureVue(x,z,m,vue,taille,charge))bas=m;else haut=m;}
  return bas;
}
export function adoucirBrume(ancienne,cible,dt){
  return !Number.isFinite(ancienne)||cible<=ancienne?cible:Math.min(cible,ancienne+45*Math.max(0,Math.min(.1,dt||0)));
}
export function planParcelles({x,z,taille,rayon,charge,mouvement=null,vue=null,all=false}){
  const cx=Math.floor(x/taille),cz=Math.floor(z/taille),plan=[];
  const m=mouvement&&Math.hypot(mouvement.x,mouvement.z)>.001?mouvement:vue?{x:-Math.sin(vue.yaw||0),z:-Math.cos(vue.yaw||0)}:{x:0,z:0};
  const len=Math.hypot(m.x,m.z)||1,ux=m.x/len,uz=m.z/len;
  const v=vue?bornes(x,z,vue.far||275,empreinteVue(vue),taille,8):null;
  const px=Math.floor((x+ux*taille*.65)/taille),pz=Math.floor((z+uz*taille*.65)/taille);
  const r=rayon+(all?0:1);
  for(let j=cz-r;j<=cz+r;j++)for(let i=cx-r;i<=cx+r;i++){
    if(charge(i,j))continue;
    const coeur=Math.max(Math.abs(i-cx),Math.abs(j-cz))<=rayon;
    const devant=Math.max(Math.abs(i-px),Math.abs(j-pz))<=rayon;
    const dansVue=v&&i>=v[0]&&i<=v[1]&&j>=v[2]&&j<=v[3];
    if(!coeur&&(all||(!devant&&!dansVue)))continue;
    const distance=distanceParcelle(x,z,i,j,taille);
    const urgence=distance<=20,centre=i===cx&&j===cz;
    const avance=((i+.5)*taille-x)*ux+((j+.5)*taille-z)*uz;
    plan.push({cx:i,cz:j,urgence,coeur,score:distance-.38*avance,centre});
  }
  return plan.sort((a,b)=>Number(b.centre)-Number(a.centre)||Number(b.urgence)-Number(a.urgence)||Number(b.coeur)-Number(a.coeur)||a.score-b.score||a.cz-b.cz||a.cx-b.cx);
}

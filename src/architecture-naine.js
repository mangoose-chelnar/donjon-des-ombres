import {architectureNaine,assemblageNain,recetteNaine} from './architecture-naine-recettes.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// v croît vers l'amont ; u est transversal. Plan calculé à partir du relief absolu.
export function planNaine(site,H){
 const f=architectureNaine(site);if(!f)return null;
 const x=site.gx,z=site.gz,dx=H(x+12,z)-H(x-12,z),dz=H(x,z+12)-H(x,z-12),slope=Math.hypot(dx,dz)/24;
 const angle=slope>.035?Math.atan2(dx,dz):((site.variant>>>0)%8)*Math.PI/4;
 const sin=Math.sin(angle),cos=Math.cos(angle),world=(u,v)=>[x+cos*u+sin*v,z-sin*u+cos*v],local=(gx,gz)=>[(gx-x)*cos-(gz-z)*sin,(gx-x)*sin+(gz-z)*cos];
 const front=-f.profondeur,back=8,approche=front-27;
 const hFront=H(...world(0,approche)),hCentre=H(x,z),grade=clamp(hCentre-hFront,-.25*(front-approche),.25*(front-approche)),base=hFront+grade;
 const entree=world(0,2.6),borne=world(0,front-4),retour=world(0,front+4);
 return {...f,id:site.id,x,z,angle,sin,cos,front,back,approche,hFront,base,slope,world,local,entree,borne,retour,assemblage:assemblageNain(f.type,site.variant)};
}
// Une cour horizontale ; raccord progressif au relief, rampe de pente <= 25%.
// Le massif derrière le portail reste intact au-delà du raccord de 10 m.
export function reliefNain(plan,gx,gz,h){
 const [u,v]=plan.local(gx,gz),side=Math.abs(u),margin=10;
 if(v>=plan.front-margin&&v<=plan.back+margin&&side<=plan.largeur+margin){
  const outside=Math.max(0,side-plan.largeur,v-plan.back,plan.front-v),w=1-smooth(outside/margin);
  h=h+(plan.base-h)*w;
 }
 if(v>=plan.approche-8&&v<plan.front&&side<8){
  const t=clamp((v-plan.approche)/(plan.front-plan.approche),0,1),y=plan.hFront+(plan.base-plan.hFront)*t;
  const w=(1-smooth(Math.max(0,side-3.2)/4.8))*smooth((v-plan.approche+8)/8);
  h=h+(y-h)*w;
 }
 return h;
}
export function empriseNaine(plan,gx,gz,m=0){const [u,v]=plan.local(gx,gz);return (Math.abs(u)<plan.largeur+2+m&&v>plan.front-3-m&&v<plan.back+5+m)||(Math.abs(u)<5+m&&v>plan.approche-4-m&&v<plan.front);}
// Développe une pièce modulaire dans le repère du plan. Sert également aux collisions et à l'export.
export function piecesNaine(plan){
 const out=[];for(const m of plan.assemblage){
  const c=Math.cos(m.angle),s=Math.sin(m.angle);
  for(const p of recetteNaine(m.id)){const u=m.x+(p.x*c+p.z*s)*m.scale,v=m.z+(-p.x*s+p.z*c)*m.scale;
   out.push({...p,module:m.id,u,v,angle:p.angle+m.angle,w:p.w*m.scale,h:p.h*m.scale,d:p.d*m.scale,y:p.y*m.scale+m.y});}
 }return out;
}

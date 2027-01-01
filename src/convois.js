// CC0 — chariot, attelage et représentation des convois économiques existants.
// Aucun stock ni personnage économique n'est créé par le rendu.
import { marcheA } from './nuit.js';
import * as THREE from '../vendor/three.module.min.js';
import { DB } from './registry.js';
import { roadPoints } from './province.js';
import { createActor, hasModel } from './models.js';
import { creerBete } from './montures-rendu.js';
import { ANIMAUX } from './montures.js';
// L'attelage d'un convoi d'après ce qu'il porte : bœufs pour le pondéreux, cheval de trait sinon ; une seconde bête au-delà de 150 lots
export const equipageConvoi=(good,qty=60)=>{const bete=['bois','minerai','grain','pierre'].includes(good)?'boeuf':'cheval_trait';return {vehicule:'charrette',betes:qty>150?[bete,bete]:[bete],M:ANIMAUX[bete].M}};
import { economieState, GOODS } from './economie-province.js';
import { populationsState } from './populations.js';
import { fractionVoyage, curseurConvoi, positionSurRoute, distanceCorde } from './convois-position.js';

const CACHE=new WeakMap(),ROAD_CACHE=new WeakMap();
const edgeId=e=>[e.a.id,e.b.id].sort().join('|');
function context(s,province) {
  let a=CACHE.get(s);if(!a){a={edges:Object.fromEntries(s.edges.map(e=>[e.id,e])),towns:new Map(s.settlements.map(t=>[t.id,t]))};CACHE.set(s,a)}
  let roads=ROAD_CACHE.get(province);if(!roads){roads=new Map(province.edges.map(e=>[edgeId(e),e]));ROAD_CACHE.set(province,roads)}
  return {...a,roads};
}
// Le tracé lissé réel est partagé avec la géométrie des routes du jeu.
function project(s,c,f,ctx,near=null){
  const cur=curseurConvoi(s,c,f,ctx.edges);if(!cur)return null;
  const road=ctx.roads.get(cur.seg.id);if(!road)return null;
  if(near&&!road.pts&&distanceCorde(near.gx,near.gz,[road.a.gx,road.a.gz],[road.b.gx,road.b.gz])>8000)return null;
  const p=positionSurRoute(roadPoints(road),cur.fraction,cur.seg.from!==road.a.id);if(!p)return null;
  return {...p,id:c.id,good:c.good,qty:c.qty,escort:Math.min(3,Math.max(0,c.escort??0)),origine:ctx.towns.get(c.from)?.nom??c.from,destination:ctx.towns.get(c.to)?.nom??c.to,depart:c.depart,
    moving:!cur.blocked&&!cur.arrived&&f>0&&f<1,blocked:cur.blocked,arrived:cur.arrived,route:cur.seg.id};
}
export function convoiPosition(s,c,f,province=DB.province){return project(s,c,f,context(s,province))}
export function convoisProches(s,f,gx,gz,r=500,province=DB.province){
  if(!s)return [];const ctx=context(s,province),near={gx,gz},out=[];
  for(const c of s.convoys){const p=project(s,c,f,ctx,near);if(p&&Math.hypot(p.gx-gx,p.gz-gz)<=r)out.push(p)}
  return out.sort((a,b)=>Math.hypot(a.gx-gx,a.gz-gz)-Math.hypot(b.gx-gx,b.gz-gz)||a.id.localeCompare(b.id));
}
const material=c=>new THREE.MeshStandardMaterial({color:c,roughness:.88,flatShading:true});
function mesh(parent,geometry,mat,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);parent.add(m);return m}
function box(parent,mat,w,h,d,x,y,z,rx=0,ry=0,rz=0){return mesh(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z,rx,ry,rz)}
function ellipsoid(parent,mat,x,y,z,sx,sy,sz){const m=mesh(parent,new THREE.IcosahedronGeometry(1,1),mat,x,y,z);m.scale.set(sx,sy,sz);return m}
// Chariot de charge à deux roues, attelage et variantes de charge : tout est procédural et original.
export function creerAttelage(good,qty=60){
  const root=new THREE.Group(),wood=material(0x66442a),plank=material(0x9a7348),iron=material(0x414643),rope=material(0xa58a5a),hide=material(0x77523c),mane=material(0x342b25),hoof=material(0x2e302a),cloth=material(0x8c8060),greys=material(0x767a72),red=material(0x895443),wheels=[],legs=[];
  // Caisse, essieu et ridelles à planches séparées.
  box(root,wood,1.58,.16,2.4,0,.69,-.8);
  for(let i=0;i<6;i++)box(root,plank,1.52,.07,.37,0,.80,-1.80+i*.38);
  for(const x of [-.79,.79]){
    for(let i=0;i<2;i++)box(root,plank,.085,.20,2.43,x,.98+i*.22,-.8);
    for(const z of [-1.95,-.8,.34])box(root,wood,.13,.61,.13,x,1.04,z);
    box(root,wood,.1,.1,2.45,x,1.32,-.8);
  }
  for(const z of [-2.0,.38]){box(root,plank,1.6,.38,.085,0,1.03,z);box(root,wood,1.65,.10,.12,0,1.27,z)}
  const axle=mesh(root,new THREE.CylinderGeometry(.085,.085,2.05,8),iron,0,.49,-.8,0,0,Math.PI/2);
  for(const x of [-1.01,1.01]){
    const wheel=new THREE.Group();wheel.position.set(x,.54,-.8);root.add(wheel);wheels.push(wheel);
    mesh(wheel,new THREE.TorusGeometry(.48,.068,5,12),wood,0,0,0,0,Math.PI/2);
    mesh(wheel,new THREE.TorusGeometry(.54,.022,5,12),iron,0,0,0,0,Math.PI/2);
    mesh(wheel,new THREE.CylinderGeometry(.13,.13,.20,9),wood,0,0,0,0,0,Math.PI/2);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;box(wheel,plank,.075,.46,.065,0,Math.cos(a)*.23,Math.sin(a)*.23,a)}
  }
  // Deux brancards et le harnais.
  for(const x of [-.54,.54])box(root,wood,.09,.11,2.65,x,.85,1.48,-.10);
  const horse=new THREE.Group();horse.position.set(0,0,2.07);root.add(horse);
  ellipsoid(horse,hide,0,1.13,0,.39,.45,.83);
  ellipsoid(horse,hide,0,1.37,.54,.27,.54,.35).rotation.x=.38;
  ellipsoid(horse,hide,0,1.78,.78,.22,.28,.40).rotation.x=-.24;
  ellipsoid(horse,mane,0,1.69,1.04,.18,.17,.22);
  for(const x of [-.12,.12]){box(horse,hide,.085,.24,.085,x,2.04,.69,-.15);ellipsoid(horse,hoof,x*1.35,1.82,.91,.032,.038,.033)}
  box(horse,mane,.12,.55,.09,0,1.64,.34,.4);
  box(horse,mane,.09,.58,.09,0,.89,-.82,-.36);
  for(const x of [-.25,.25])for(const z of [-.48,.46]){
    const pivot=new THREE.Group();pivot.position.set(x,.98,z);horse.add(pivot);legs.push(pivot);
    box(pivot,hide,.14,.53,.15,0,-.24,0);
    box(pivot,hide,.095,.34,.105,0,-.66,.018);
    box(pivot,hoof,.15,.13,.19,0,-.88,.04);
  }
  box(horse,rope,.73,.11,.14,0,1.30,.03);for(const x of [-.36,.36])box(horse,rope,.075,.44,.10,x,1.08,.03);
  // La silhouette des marchandises est identifiable ; chaque objet représente plusieurs lots.
  const n=Math.max(1,Math.min(6,Math.ceil(qty/38)));
  for(let i=0;i<n;i++){
    const x=(i%2?.33:-.33),z=-1.52+Math.floor(i/2)*.62,y=.83;
    if(good==='bois'){mesh(root,new THREE.CylinderGeometry(.13,.13,1.42,7),plank,(i%3-1)*.34,y+.13+Math.floor(i/3)*.26,-.8,Math.PI/2)}
    else if(good==='viande'){mesh(root,new THREE.CylinderGeometry(.25,.23,.49,9),wood,x,y+.25,z);for(const h of [.11,.40])mesh(root,new THREE.CylinderGeometry(.26,.26,.055,9),iron,x,y+h,z)}
    else if(good==='grain'||good==='farine'||good==='pain'){const c=good==='farine'?cloth:good==='pain'?red:rope;ellipsoid(root,c,x,y+.23,z,.27,.31,.25);box(root,wood,.12,.06,.10,x,y+.51,z)}
    else{box(root,good==='minerai'?greys:plank,.53,.39,.54,x,y+.2,z);box(root,wood,.54,.06,.55,x,y+.42,z);box(root,iron,.045,.41,.55,x-.16,y+.2,z)}
  }
  for(const x of [-.57,.57])box(root,rope,.04,.05,2.2,x,1.43,-.8);
  // La bête de trait : celle du pack Montures quand ses modèles sont chargés (bœufs pour le pondéreux, cheval de trait
  // sinon ; deux bêtes pour une grosse charge). Le cheval dessiné ci-dessus ne reste qu'en secours, sans les modèles.
  const E=equipageConvoi(good,qty),betes=[];
  if(hasModel('mt_'+E.betes[0])){root.remove(horse);legs.length=0;E.betes.forEach((t,i)=>{const b=creerBete(t,['harnais','bride'],good+i);if(!b)return;b.obj.position.set(E.betes.length>1?(i%2?-.62:.62):0,0,2.15);root.add(b.obj);betes.push(b)})}
  root.userData={type:'attelage',marchandise:good,lots:qty,betes:E.betes};
  let marche=null;
  return {root,wheels,legs,betes,animate(distance,phase,moving,dt=1/30,light=1){for(const w of wheels)w.rotation.x+=distance/.54;for(let i=0;i<legs.length;i++)legs[i].rotation.x=moving?Math.sin(phase+(i===0||i===3?0:Math.PI))*.34:0;if(marche!==moving){marche=moving;for(const b of betes)b.pose(moving?'walk':'idle')}for(const b of betes)b.update(dt,light)},
    dispose(){for(const b of betes)root.remove(b.obj); /* les bêtes partagent les géométries du pack : on ne les libère pas avec la charrette */const geos=new Set(),mats=new Set();root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material)}});for(const g of geos)g.dispose();for(const m of mats)m.dispose()}};
}
function createVisible(z,p,actorFactory){
  const cart=creerAttelage(p.good,p.qty),actors=[];
  z.group.add(cart.root);
  const merchant=actorFactory({kind:'model',model:'barbarian',tint:'#a18b64'},1.83,'convoi:'+p.id+':marchand');
  actors.push({actor:merchant,side:1.55,offset:1.0});
  for(let i=0;i<p.escort;i++){
    const actor=actorFactory({kind:'model',model:'knight',hold:['1H_Sword','Rectangle_Shield'],tint:'#9e8e78'},1.82,'convoi:'+p.id+':garde'+i);
    actors.push({actor,side:i%2?1.35:-1.35,offset:i===2?3.7:-2.7});
  }
  for(const a of actors)z.group.add(a.actor.obj);
  const it={kind:'convoi',convoi:p.id,x:0,z:0,r:5,label:'Parler au marchand',hidden:true};z.interactables.push(it);
  return {cart,actors,it,info:p,last:null,phase:0,walking:null,loadBand:Math.ceil(p.qty/38)};
}
function removeVisible(z,g){if(g.feu){z.group.remove(g.feu);eteindreFeu(g.feu);g.feu=null}
  z.group.remove(g.cart.root);g.cart.dispose();
  for(const a of g.actors){z.group.remove(a.actor.obj);if(a.actor.isModel)a.actor.obj.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material))o.material.dispose()})}
  const i=z.interactables.indexOf(g.it);if(i>=0)z.interactables.splice(i,1);
}
// Un feu de camp : celui des convois, des patrouilles et des bandes au bivouac (game.js). Une flamme, une lumière.
export function feuDeCamp(){const f=new THREE.Group(),b=new THREE.Mesh(new THREE.ConeGeometry(.28,.7,6),new THREE.MeshBasicMaterial({color:0xff8a30})),l=new THREE.PointLight(0xff9040,14,16,1.4);b.position.y=.35;l.position.y=1;f.add(b,l);return f}
export function eteindreFeu(f){f.children[0].geometry.dispose();f.children[0].material.dispose()}
export function retirerConvois(z){if(!z?.economicConvoys)return;for(const g of z.economicConvoys.groups.values())removeVisible(z,g);delete z.economicConvoys}
export function convoiVisible(z,id){return z?.economicConvoys?.groups.get(id)?.info??null}
export function bilanConvoisVisibles(z){return [...(z?.economicConvoys?.groups.values()??[])].map(g=>({...g.info}))}
export function updateConvois(z,{time,pos,dt,light,economy=economieState(),pop=populationsState(),province=DB.province,actorFactory=createActor}) {
  if(!z.place||z.indoor||!economy||!pop){retirerConvois(z);return}
  const view=z.economicConvoys??={groups:new Map(),scan:0,economy};
  if(view.economy!==economy){retirerConvois(z);return}
  const f=fractionVoyage(time,pop),gx=z.place.gx+pos.x,gz=z.place.gz+pos.z,ctx=context(economy,province);
  view.scan-=dt;
  if(view.scan<=0){view.scan=.5;const near=convoisProches(economy,f,gx,gz,500,province).slice(0,6),ids=new Set(near.map(p=>p.id));
    for(const [id,g] of view.groups)if(!ids.has(id)){removeVisible(z,g);view.groups.delete(id)}
    for(const p of near)if(!view.groups.has(p.id)&&Math.hypot(p.gx-gx,p.gz-gz)<380)view.groups.set(p.id,createVisible(z,p,actorFactory));
  }
  const convoys=new Map(economy.convoys.map(c=>[c.id,c]));
  for(const [id,g] of view.groups){
    const c=convoys.get(id),p=c&&project(economy,c,f,ctx);if(!p){removeVisible(z,g);view.groups.delete(id);continue}
    const halte=!p.moving&&!p.arrived&&!p.blocked&&!marcheA(time/60,'marchands'),ecart=halte?5.5:1.2; /* en marche, le convoi tient sa droite : deux convois qui se croisent ne se traversent pas */ /* la nuit, le convoi quitte la chaussée et campe au bord : il repartira d'ici à l'aube */
    const x=p.gx-z.place.gx+p.dz*ecart,zz=p.gz-z.place.gz-p.dx*ecart,d=Math.hypot(x-pos.x,zz-pos.z);
    if(d>520){removeVisible(z,g);view.groups.delete(id);continue}
    // Projection et animation utilisent le même état : aucune simulation parallèle.
    if(g.loadBand!==Math.ceil(p.qty/38)){z.group.remove(g.cart.root);g.cart.dispose();g.cart=creerAttelage(p.good,p.qty);z.group.add(g.cart.root);g.loadBand=Math.ceil(p.qty/38)}
    let travel=g.last?Math.hypot(x-g.last.x,zz-g.last.z):0;if(travel>20)travel=0;
    if(halte&&!g.feu){g.feu=feuDeCamp();z.group.add(g.feu)}else if(!halte&&g.feu){z.group.remove(g.feu);eteindreFeu(g.feu);g.feu=null}
    if(g.feu)g.feu.position.set(x+p.dx*3.2,z.heightAt(x+p.dx*3.2,zz+p.dz*3.2),zz+p.dz*3.2);
    const walking=p.moving&&travel>.0001;g.phase+=travel*4;g.cart.root.position.set(x,z.heightAt(x,zz),zz);const slope=Math.atan2(z.heightAt(x+p.dx*2,zz+p.dz*2)-z.heightAt(x-p.dx*2,zz-p.dz*2),4);g.cart.root.rotation.set(-Math.max(-.25,Math.min(.25,slope)),p.yaw,0,"YXZ");g.cart.animate(travel,g.phase,walking,dt,light);
    for(const a of g.actors){const ax=x+p.dz*a.side+p.dx*a.offset,az=zz-p.dx*a.side+p.dz*a.offset;a.actor.obj.position.set(ax,z.heightAt(ax,az),az);a.actor.face(p.yaw);if(g.walking!==walking)a.actor.pose(walking?'walk':'idle');if(d<160)a.actor.update(dt,light,false)}
    g.walking=walking;g.last={x,z:zz};g.info=p;g.it.x=x+p.dz*1.55+p.dx;g.it.z=zz-p.dx*1.55+p.dz;g.it.hidden=false;g.it.label='Parler au marchand ('+GOODS[p.good].nom.toLowerCase()+(halte?', au bivouac':'')+')';p.halte=halte;
  }
}

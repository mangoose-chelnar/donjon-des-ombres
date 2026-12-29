import * as THREE from '../vendor/three.module.min.js';
import { ARCH, describeBuilding, buildBuilding } from './buildings.js';
import { tex } from './world.js';

const $=id=>document.getElementById(id);
const region=$('region'), form=$('form'), infos=$('infos'), status=$('status');
for(const [id,p] of Object.entries(ARCH)){const o=document.createElement('option');o.value=id;o.textContent=p.label;region.append(o);}
const canvas=$('view'), scene=new THREE.Scene();
scene.background=new THREE.Color(0x69767a);
let renderer=null;
try { renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.outputColorSpace=THREE.SRGBColorSpace; }
catch { /* Le plan reste consultable et exportable si WebGL est indisponible. */ }
scene.add(new THREE.HemisphereLight(0xffeed4,0x676758,2.1));
const sun=new THREE.DirectionalLight(0xffe6bf,2.0);sun.position.set(-15,22,12);scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshLambertMaterial({color:0x69745a,map:tex('path',50)}));floor.rotation.x=-Math.PI/2;floor.position.y=-.09;scene.add(floor);
let model=null,current=null,variant=0,az=.68,el=.52,zoom=23,center=new THREE.Vector3(0,4,0);
const camera=new THREE.PerspectiveCamera(42,1,.1,250);
function draw(){
 if(!renderer)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 camera.position.set(center.x+zoom*Math.cos(el)*Math.sin(az),center.y+zoom*Math.sin(el),center.z+zoom*Math.cos(el)*Math.cos(az));camera.lookAt(center);renderer.render(scene,camera);
}
function fixture(i,kind){
 const base={kind:'house',id:'g'+i,x:0,z:0,w:8+i%4,d:7+(i%3),door:'s',use:'house',floors:1+i%2,wealth:i%4===0?'poor':'mid'};
 if(kind==='grange'||kind==='entrepot')return {...base,id:(kind==='grange'?'d':'e')+i,use:'stable',shape:'simple',dep:true,floors:kind==='grange'?0:1,wall:'bois'};
 if(kind==='hip')return {...base,shape:'longere',w:11+i%4,d:6+i%3};
 return base;
}
function update(){
 if(model){scene.remove(model);model.traverse(o=>{if(o.isMesh)o.geometry.dispose();});model=null;}
 current=null; const k=form.value,a=region.value;
 for(let i=variant*21;i<variant*21+5000;i++){
  const b=fixture(i,k),p=describeBuilding(b,a);
  if(p.forme!==k && !(k==='hip'&&p.V[0]?.roof==='hip'))continue;
  current={architecture:a,batiment:b,plan:p};break;
 }
 $('export').disabled=!current;
 if(!current){infos.textContent="Cette forme n'est pas produite dans ce pays architectural.";status.textContent='Choisir une autre forme ou une autre région.';draw();return;}
 model=new THREE.Group();const {batiment:b,plan:p}=current;
 buildBuilding({group:model,y:0,arch:a,tex},b);scene.add(model);
 const bounds=new THREE.Box3().setFromObject(model);center=bounds.getCenter(new THREE.Vector3());zoom=Math.max(16,bounds.getSize(new THREE.Vector3()).length()*1.25);
 infos.textContent=`Emprise : ${p.F} × ${p.Dp} m\nCorps : ${p.V.length+p.Rd.length}\nNiveaux du logis : ${p.V[0].storeys}\nCouverture : ${p.V[0].roofMat.replaceAll('_',' ')}\nVariante : ${b.id}`;
 status.textContent=renderer?'Glisser pour tourner · molette pour zoomer':'WebGL indisponible : le plan JSON reste exportable.';
 draw();
}
$('variant').onclick=()=>{variant++;update();};
region.onchange=form.onchange=()=>{variant=0;update();};
$('export').onclick=()=>{if(!current)return;const url=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='architecture-'+form.value+'-'+region.value+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('front').onclick=()=>{az=.1;el=.2;draw();};$('back').onclick=()=>{az=Math.PI+.55;el=.55;draw();};$('top').onclick=()=>{az=0;el=Math.PI/2-.001;draw();};
let drag=null;
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(!drag)return;az-=(e.clientX-drag[0])*.009;el=Math.max(.08,Math.min(1.56,el+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];draw();};
canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(7,Math.min(75,zoom*Math.exp(e.deltaY*.001)));draw();},{passive:false});
new ResizeObserver(draw).observe(canvas);
// Les textures du jeu sont asynchrones. Redessiner lorsqu'elles sont chargées.
THREE.DefaultLoadingManager.onLoad=draw;
update();

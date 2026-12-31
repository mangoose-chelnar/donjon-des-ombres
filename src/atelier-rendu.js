import {creerRenduArchitecture} from './rendu-architecture.js';
import {buildBuilding} from './buildings.js';
import {modeleNaine} from './architecture-naine-modeles.js';
import {planNaine} from './architecture-naine.js';
import {LIEUX} from './lieux-remarquables.js';
import {architectureNaine} from './architecture-naine-recettes.js';
import {creerCouverture,typeSol} from './rendu-sol.js';
import {cycleSoleil,profilLumiere,creerOmbres} from './rendu-lumiere.js';
import * as THREE from '../vendor/three.module.min.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {creerVegetation,creerReglageRendu,reglerRendu,observerRendu,textureImposteur} from './rendu-vegetation.js';
const $=id=>document.getElementById(id);
try {
  const renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true});
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xa6b8af);scene.fog=new THREE.Fog(0xa6b8af,55,285);
  const camera=new THREE.PerspectiveCamera(65,1,.1,450);const group=new THREE.Group();scene.add(group);
  const hemi=new THREE.HemisphereLight(0xfff0d7,0x40513e,1.2);scene.add(hemi);const sun=new THREE.DirectionalLight(0xffe6c6,1.4);sun.position.set(45,70,30);scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,700),new THREE.MeshLambertMaterial({color:0x788c5b}));ground.rotation.x=-Math.PI/2;ground.position.z=-120;scene.add(ground);
  const path=new THREE.Mesh(new THREE.PlaneGeometry(7,400),new THREE.MeshLambertMaterial({color:0xa08a69}));path.rotation.x=-Math.PI/2;path.position.set(0,.01,-140);scene.add(path);
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x192017}),bark=new THREE.MeshLambertMaterial({color:0x654b35}),leaf=new THREE.MeshLambertMaterial({color:0xffffff}),mats={veg:mat,bark,leaf};
  const couleurs={ete:0x42633d,automne:0xa46e34,hiver:0x718676,printemps:0x72964a},cache=new Map(),images=new Map();
  function geo(sp,s,hi){
    if(sp==='absent'&&$('manquant').checked)return null;
    const key=sp+s+hi;if(cache.has(key))return cache.get(key);
    const parts=[],add=(g,c,x,y,z)=>{g.translate(x,y,z);if(g.index){const o=g;g=g.toNonIndexed();o.dispose();}const col=new THREE.Color(c),arr=new Float32Array(g.attributes.position.count*3);for(let i=0;i<arr.length;i+=3){arr[i]=col.r;arr[i+1]=col.g;arr[i+2]=col.b;}g.setAttribute('color',new THREE.BufferAttribute(arr,3));parts.push(g)};
    add(new THREE.CylinderGeometry(.13,.25,3,hi?9:5),0x6a5036,0,1.5,0);
    for(let i=0;i<(hi?3:2);i++){const rad=2-i*.43;add(new THREE.ConeGeometry(rad,3.8,hi?12:6),couleurs[s],0,3.25+i*1.1,0);}
    const g=mergeGeometries(parts);for(const p of parts)p.dispose();cache.set(key,g);return g;
  }
  function image(sp,s){if(sp==='absent'&&$('manquant').checked)return null;if(images.has(s))return images.get(s);
    const c=document.createElement('canvas');c.width=192;c.height=144;const ctx=c.getContext('2d');
    for(let i=0;i<2;i++){let x=i*96+48;ctx.fillStyle='#6c5034';ctx.fillRect(x-4,85,8,56);ctx.fillStyle='#'+couleurs[s].toString(16).padStart(6,'0');for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(x,8+j*25);ctx.lineTo(x-45+(j===0?10:0),91+j*12);ctx.lineTo(x+45-(j===0?10:0),91+j*12);ctx.closePath();ctx.fill();}}
    const tex=textureImposteur(c);const im={tex,w:4,h:7};images.set(s,im);return im;
  }
  const provider={geo:(sp,s)=>geo(sp,s,false),geoHi:(sp,s)=>geo(sp,s,true),image};
  let vegetation=creerVegetation(group,mats,provider),items=[],lastPos=NaN,lastQ=NaN,stats={},walking=false,position=0,last=performance.now(),hud=0;
  const reg=creerReglageRendu();
  const archGroup=new THREE.Group(),lodArch=creerRenduArchitecture();group.add(archGroup);archGroup.visible=false;
  const demo=[{x:-12,z:-26,r:12,kind:'house',w:12,d:10,floors:2,shape:'l'},{x:13,z:-72,r:12,kind:'house',w:13,d:10,floors:1,shape:'longere'},{x:-18,z:-122,r:17,kind:'temple',w:14,d:18,floors:1,shape:'simple'}];
  for(const [i,b] of demo.entries())buildBuilding({group:archGroup,arch:'centre',y:0,tex:()=>null},{...b,id:'atelier-'+i,door:'s',use:b.kind,wall:'creme'});
  const site=LIEUX.find(s=>architectureNaine(s)?.type==='forteresse');
  if(site){const p=planNaine(site,()=>0),n=modeleNaine(p,site.gx-28,site.gz+198,()=>0);for(const o of n.objects)archGroup.add(o);demo.push({x:28,z:-198,r:36});}
  for(const o of archGroup.children)lodArch.ajouter(o);
  const occupeDemo=(x,z)=>$('architecture').checked&&demo.some(b=>Math.hypot(x-b.x,z-b.z)<b.r);

  const solGroup=new THREE.Group();group.add(solGroup);let milieuSol=$('milieuSol').value;
  const profilsSol={foret:{forest:.92},plaine:{},marais:{marsh:.9},montagne:{mount:.9,hills:.8}};
  const nouveauSol=()=>creerCouverture(solGroup,{anchor:{gx:0,gz:0},sample:c=>{
    if(Math.abs(c.gx)<4||occupeDemo(c.gx,c.gz))return null;
    const type=typeSol(c,{b:profilsSol[milieuSol],alt:milieuSol==='montagne'?1700:80,arbre:milieuSol==='foret',berge:milieuSol==='marais'&&c.patch>.6});return type?{type,y:0}:null;}});
  let couverture=nouveauSol();
  $('milieuSol').onchange=()=>{milieuSol=$('milieuSol').value;couverture.dispose();couverture=nouveauSol();};

  let revOmbres=0;
  const ombres=creerOmbres(group,{hauteur:()=>0,arbres:(x,z,r)=>items.filter(t=>Math.hypot(t.x-x,t.z-z)<r).map(t=>({...t,r:2.2*(.8+t.s*.25)})),revision:()=>revOmbres});
  function lumiere(){
    const h=Number($('heure').value),c=cycleSoleil(h),p=profilLumiere(c,{light:.3},0,1);
    $('heureValeur').value=h.toFixed(2)+' h';hemi.intensity=p.diffuse;sun.intensity=p.soleil;sun.position.set(...c.direction).multiplyScalar(100);
    sun.color.set(0xfff0d0).lerp(new THREE.Color(0xffb875),c.crepuscule);
    scene.background.set(0x161e32).lerp(new THREE.Color(0xa6b8af),c.jour);scene.fog.color.copy(scene.background);
    vegetation.setLight(p.feuillage);ombres.visible($('ombres').checked);ombres.update(0,-position,[],p,reg.q);
  }
  function seed(n){let a=521;const r=()=>((a=Math.imul(1664525,a)+1013904223>>>0)/4294967296);return Array.from({length:n},(_,i)=>{const x=(r()-.5)*270;return {x:Math.abs(x)<5?Math.sign(x||1)*5:x,y:0,z:-r()*320,s:.8+r(),k:r(),sp:i%17===0?'absent':'sapin'};});}
  function rebuild(){vegetation.setDetail(reg.q);vegetation.setSeason($('saison').value);stats=vegetation.rebuild(items,0,-position);lastPos=position;lastQ=reg.q;}
  function densite(){const n=Number($('densite').value);$('densiteValeur').value=n;items=seed(n).filter(t=>!occupeDemo(t.x,t.z));revOmbres++;rebuild();}
  function resize(){const c=$('view');const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe($('viewport'));resize();
  $('qualite').onchange=()=>{reglerRendu(reg,$('qualite').value==='auto'?'auto':Number($('qualite').value));rebuild()};
  $('distance').oninput=()=>{position=Number($('distance').value);walking=false;$('marche').textContent='Parcourir la forêt';rebuild()};
  $('marche').onclick=()=>{walking=!walking;$('marche').textContent=walking?'Arrêter':'Parcourir la forêt';};
  $('architecture').onchange=()=>{archGroup.visible=$('architecture').checked;couverture.dispose();couverture=nouveauSol();densite();};
  $('densite').oninput=densite;$('saison').onchange=rebuild;
  $('manquant').onchange=()=>{vegetation.dispose();vegetation=creerVegetation(group,mats,provider);rebuild()};
  densite();
  function frame(now){requestAnimationFrame(frame);const dt=(now-last)/1000;last=now;observerRendu(reg,dt);if(walking){position=(position+Math.min(.1,dt)*8)%200;$('distance').value=position;}
    if(Math.abs(position-lastPos)>3||lastQ!==reg.q)rebuild();
    vegetation.position(0,-position);lumiere();
    lodArch.setDetail(reg.q);lodArch.update(0,-position);solGroup.visible=$('couverture').checked;couverture.setDetail(reg.q);couverture.setSeason($('saison').value);if(solGroup.visible)couverture.update(0,-position,0);
    camera.position.set(0,2.1,-position);camera.lookAt(0,3,-position-35);renderer.render(scene,camera);
    if(now-hud>350){hud=now;$('distanceValeur').value=Math.round(position)+' m';const data=[['FPS',Math.round(1000/reg.ms)],['Objets',stats.total],['Détaillés',stats.detaille],['Simplifiés',stats.simplifie],['Images',stats.image],['Secours',stats.secours],['Lots',stats.lots],['Instances',stats.instances],['Fondus',stats.fondu],['Instances en réserve',stats.instancesTransition],['Appels',renderer.info.render.calls],['Triangles',renderer.info.render.triangles],['Ombres',ombres.stats().arbres],['Sol',couverture.stats().total||0],['Détails bâtis',archGroup.visible?lodArch.stats().triangles:0]];$('mesures').replaceChildren(...data.map(([label,value])=>{const el=document.createElement('div'),b=document.createElement('strong');b.textContent=value;el.append(b,label);return el;}));$('etat').textContent='Qualité '+reg.q.toFixed(2)+' · '+vegetation.detail().detaille+' / '+vegetation.detail().image+' m';}
  }requestAnimationFrame(frame);
} catch(e){$('erreur').textContent='Rendu indisponible : '+e.message;console.error(e);}

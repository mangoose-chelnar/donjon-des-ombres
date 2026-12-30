import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {creerVegetation,creerReglageRendu,reglerRendu,observerRendu,niveauVegetation,seuilsVegetation,bandesVegetation,candidatsVegetation,poidsVegetation,materialTransition,dilaterImposteur,textureImposteur} from '../src/rendu-vegetation.js';
const tests=[]; const test=(nom,fn)=>{fn();tests.push(nom);console.log('OK',nom);};
const s=seuilsVegetation(1);
test('hystérésis aux deux frontières, y compris au retour',()=>{
 assert.equal(niveauVegetation(23,null,s),0);
 for(let i=0;i<100;i++){assert.equal(niveauVegetation(25,0,s),0);assert.equal(niveauVegetation(23,1,s),1);assert.equal(niveauVegetation(110,1,s),1);assert.equal(niveauVegetation(100,2,s),2);}
 assert.equal(niveauVegetation(28,0,s),1);assert.equal(niveauVegetation(20,1,s),0);assert.equal(niveauVegetation(120,1,s),2);assert.equal(niveauVegetation(91,2,s),1);
});
test('qualité bornée, pas de distance détaillée de 216 m',()=>{assert.equal(seuilsVegetation(3).proche,48);assert.equal(seuilsVegetation(3).image,180);assert.equal(seuilsVegetation(NaN).proche,24)});
const advance=(r,fps,seconds)=>{for(let i=0;i<Math.round(fps*seconds);i++)observerRendu(r,1/fps);};
test('jeu fluide, pause, pic bref : aucune variation',()=>{const r=creerReglageRendu();advance(r,60,30);observerRendu(r,5);advance(r,20,2);advance(r,60,3);assert.equal(r.q,1)});
test('ralentissement soutenu : baisse, aucune remontée ni oscillation',()=>{const r=creerReglageRendu();advance(r,20,10);assert.equal(r.q,.75);advance(r,60,90);assert.equal(r.q,.75);advance(r,20,10);assert.equal(r.q,.5);advance(r,60,100);assert.equal(r.q,.5)});
test('qualité manuelle stable ; réarmement explicite',()=>{const r=creerReglageRendu();reglerRendu(r,2);advance(r,15,100);assert.equal(r.q,2);reglerRendu(r,'auto');assert.equal(r.auto,true);assert.equal(r.q,1)});
const geo=new THREE.BoxGeometry(), mat=new THREE.MeshLambertMaterial(), texture=new THREE.Texture(), group=new THREE.Group();
const mats={veg:mat,rockProp:mat,bark:mat,leaf:mat};
const missing=new Set(['absent','h_absent','chene:hi']);const bad=(sp,level)=>missing.has(sp)||missing.has(sp+':'+level);
const provider={geo:sp=>bad(sp,'mid')?null:geo,geoHi:sp=>bad(sp,'hi')?null:geo,rock:sp=>bad(sp,'rock')?null:geo,image:sp=>bad(sp,'far')?null:{tex:texture,w:1,h:1}};
const a=(x,sp='chene')=>({x,z:0,y:0,s:1,k:.4,sp});
const v=creerVegetation(group,mats,provider);
test('modèle manquant : exactement une représentation logique ; pas de NaN',()=>{
 const r=v.rebuild([a(10,'hetre'),a(150,'sapin'),a(45,'absent'),{x:50,z:0,y:0,sc:1,k:0,sp:'h_absent'}],0,0);
 assert.deepEqual([r.total,r.detaille,r.image,r.secours,r.instances,r.invalides],[4,1,1,2,5,0]);
 for(const m of group.children)assert.ok(m.instanceMatrix.array.slice(0,m.count*16).every(Number.isFinite));
});
test('LOD manquant : repli unique sur un niveau disponible',()=>{const r=v.rebuild([a(10)],0,0);assert.equal(r.simplifie,1);assert.equal(r.secours,0);assert.equal(r.instances,1)});
test('pas de perte au-delà des anciens plafonds (6501 arbres, 701 roches)',()=>{
 const items=[...Array.from({length:6501},(_,i)=>a(150+i*.001,'hetre')),...Array.from({length:701},(_,i)=>({x:40+i*.01,z:0,y:0,sc:1,k:0,sp:'r_bloc'}))];
 const r=v.rebuild(items,0,0);assert.equal(r.total,7202);assert.equal(r.image,6501);assert.equal(r.fixe,701);assert.equal(r.instances,7202);assert.ok(r.capacite>=r.instances);
 const im=group.children.find(m=>m.count===6501);assert.ok(im);assert.ok(im.instanceMatrix.array.slice(0,6501*16).every(Number.isFinite));
});
test('saison : lots recréés sans éliminer les objets ; géométrie empruntée conservée',()=>{
 let count=0;geo.addEventListener('dispose',()=>count++);
 const items=[a(120,'hetre'),a(10,'sapin'),{x:40,z:0,y:0,sc:1,k:0,sp:'r_bloc'}];v.rebuild(items,0,0);v.setSeason('hiver');const r=v.rebuild(items,0,0);assert.equal(r.instances,3+r.instancesTransition);assert.equal(count,0);
});
test('libération : plus aucun lot, géométrie et matériau du cache non détruits',()=>{
 let count=0;geo.addEventListener('dispose',()=>count++);mat.addEventListener('dispose',()=>count++);v.dispose();v.dispose();assert.equal(group.children.length,0);assert.equal(count,0);
});
test('sans assets : 5501 objets de secours, même au-delà de 5000',()=>{
 const a=creerVegetation(group,mats);const r=a.rebuild(Array.from({length:5501},(_,i)=>({x:i,z:0,y:0,k:0,s:1,sp:'chene'})),0,0);assert.equal(r.secours,5501);assert.equal(r.instances,11002);a.dispose();
});
test('les masques couvrent chaque pixel exactement une fois et les bandes ne se chevauchent pas',()=>{
 for(const q of [.5,1,1.5,2,3]){
  const b=bandesVegetation(q);assert.ok(b[0]<b[1]&&b[1]<b[2]&&b[2]<b[3]);
  for(let d=0;d<250;d+=.25){
   const p=poidsVegetation(d,b);assert.ok(p.every(v=>v>=0&&v<=1));assert.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-10);
   for(let i=0;i<16;i++){const r=(i+.5)/16;assert.equal(Number(r<p[0])+Number(r>=p[0]&&r<p[0]+p[1])+Number(r>=p[0]+p[1]),1);}
  }
 }
});
test('les lots en réserve couvrent tous les niveaux nécessaires même en déplacement de 7 m',()=>{
 for(const q of [.5,1,1.5,2,3]){
  const b=bandesVegetation(q);
  for(let d=0;d<250;d+=.25){
   const c=candidatsVegetation(d,b);assert.ok(c.length>=1&&c.length<=2);
   for(let delta=-7;delta<=7;delta+=.5){const p=poidsVegetation(Math.max(0,d+delta),b);for(let n=0;n<3;n++)if(p[n]>0)assert.ok(c.includes(n),q+':'+d+':'+delta+':'+n);}
  }
 }
});
test('le shader Three reçoit les masques complémentaires et les uniformes partagés',()=>{
 const u={position:{value:new THREE.Vector2()},bandes:{value:new THREE.Vector4()}};
 const materials=[0,1,2].map(n=>materialTransition(mat,n,u));
 for(const m of materials){const shader={uniforms:{},vertexShader:THREE.ShaderLib.lambert.vertexShader,fragmentShader:THREE.ShaderLib.lambert.fragmentShader};m.onBeforeCompile(shader);assert.ok(shader.vertexShader.includes('instanceMatrix[3].xz'));assert.ok(shader.fragmentShader.includes('lodBayer4(gl_FragCoord.xy)'));assert.ok(shader.fragmentShader.includes('discard;'));assert.equal(shader.uniforms.lodPosition,u.position);assert.equal(shader.uniforms.lodBandes,u.bandes);m.dispose();}
 assert.equal(new Set(materials.map(m=>m.customProgramCacheKey())).size,3);
});
test('le fondu conserve chaque arbre logique, et les roches ne doublent jamais',()=>{
 const g=new THREE.Group(),v=creerVegetation(g,mats,provider);
 const items=[a(24,'hetre'),a(105,'hetre'),{x:105,z:0,y:0,sc:1,k:0,sp:'r_bloc'}];
 const r=v.rebuild(items,0,0);assert.equal(r.total,3);assert.equal(r.fondu,2);assert.equal(r.instancesTransition,2);assert.equal(r.instances,5);assert.equal(r.fixe,1);v.position(3,0);
 const m=g.children.find(m=>m.count&&m.material.customProgramCacheKey().includes('fondu'));assert.ok(m);
 const shader={uniforms:{},vertexShader:THREE.ShaderLib.lambert.vertexShader,fragmentShader:THREE.ShaderLib.lambert.fragmentShader};m.material.onBeforeCompile(shader);assert.equal(shader.uniforms.lodPosition.value.x,3);v.dispose();assert.equal(g.children.length,0);
});
test('dilatation des couleurs sans toucher à l’alpha ni mélanger les deux vues',()=>{
 const pixels=new Uint8Array(8*2*4);pixels.set([180,80,40,255],4);pixels.set([10,130,200,192],6*4);
 const out=dilaterImposteur(pixels,8,2);
 for(let i=0;i<16;i++){assert.deepEqual([...out.slice(i*4,i*4+3)],i%8<4?[180,80,40]:[10,130,200]);assert.equal(out[i*4+3],pixels[i*4+3]);}
 const tex=textureImposteur({width:8,height:2,getContext:()=>({getImageData:()=>({data:pixels})})});
 assert.equal(tex.generateMipmaps,true);assert.equal(tex.minFilter,THREE.LinearMipmapLinearFilter);assert.equal(tex.magFilter,THREE.LinearFilter);assert.deepEqual(tex.image.data,out);assert.equal(tex.flipY,true);tex.dispose();
});
console.log(tests.length,'tests réussis');

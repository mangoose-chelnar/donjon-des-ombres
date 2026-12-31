import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {seuilsArchitecture,celluleArchitecture,distanceBoiteArchitecture,detailNain,materiauArchitecture,creerRenduArchitecture} from '../src/rendu-architecture.js';
import {buildBuilding,describeBuilding} from '../src/buildings.js';
import {modeleNaine} from '../src/architecture-naine-modeles.js';
import {planNaine,piecesNaine} from '../src/architecture-naine.js';
import {LIEUX} from '../src/lieux-remarquables.js';
import {architectureNaine} from '../src/architecture-naine-recettes.js';
const tests=[];function test(n,f){f();tests.push(n);console.log('OK',n);}
test('seuils bornés, cellules absolues négatives et distance au bord',()=>{
 assert.deepEqual(seuilsArchitecture(1),{debut:42,fin:72});assert.equal(seuilsArchitecture(3).fin,120);assert.equal(seuilsArchitecture(.5).fin,38);assert.equal(celluleArchitecture(-1,48),'-1,1');
 const b=new THREE.Box3(new THREE.Vector3(-3,0,-8),new THREE.Vector3(5,9,4));assert.equal(distanceBoiteArchitecture(0,0,b),0);assert.equal(distanceBoiteArchitecture(8,8,b),5);
});
test('shader des détails, Lambert et Basic, matériau de base intact',()=>{
 for(const b of [new THREE.MeshLambertMaterial(),new THREE.MeshBasicMaterial()]){
  const u={centre:{value:new THREE.Vector2()},seuils:{value:new THREE.Vector2(42,72)}},m=materiauArchitecture(b,u);
  const lib=b.isMeshBasicMaterial?THREE.ShaderLib.basic:THREE.ShaderLib.lambert,s={uniforms:{},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader};
  m.onBeforeCompile(s);assert.ok(s.vertexShader.includes('vArchXZ=(modelMatrix*vec4(transformed,1.0)).xz'));assert.ok(s.fragmentShader.includes('archB4(gl_FragCoord.xy)>=archPoids'));assert.equal(s.uniforms.archCentre,u.centre);assert.notEqual(m,b);m.dispose();b.dispose();
 }
});
test('maison composée : détails retirés, silhouette et accès conservés',()=>{
 const b={id:'essai',kind:'house',shape:'l',x:10,z:-10,w:13,d:10,door:'e',floors:2,wealth:'mid',wall:'creme',use:'house'};
 const g=new THREE.Group(),original=JSON.stringify(b),p=describeBuilding(b,'centre'),built=buildBuilding({group:g,arch:'centre',y:3,tex:()=>null},b);
 const base=g.children.filter(m=>!m.userData.archDetail),details=g.children.filter(m=>m.userData.archDetail);
 const n=m=>(m.geometry.index?.count||m.geometry.attributes.position.count)/3;
 assert.ok(base.length>0&&details.length>0);const silhouette=base.map(m=>[m.uuid,m.geometry.uuid,m.position.toArray()]);
 const lod=creerRenduArchitecture();for(const m of g.children)lod.ajouter(m);
 lod.update(10,-10);assert.ok(details.every(m=>m.visible));
 lod.update(300,300);assert.ok(details.every(m=>!m.visible));assert.ok(base.every(m=>m.visible));assert.equal(lod.stats().triangles,0);
 assert.deepEqual(silhouette,base.map(m=>[m.uuid,m.geometry.uuid,m.position.toArray()]));assert.equal(JSON.stringify(b),original);assert.deepEqual(describeBuilding(b,'centre'),p);
 assert.ok(built.boxes.length>0&&Number.isFinite(built.out.x));
 lod.update(10,-10);assert.ok(details.every(m=>m.visible));console.log({trianglesStructure:base.reduce((s,m)=>s+n(m),0),trianglesDetails:details.reduce((s,m)=>s+n(m),0)});
 lod.dispose();for(const m of g.children)m.geometry.dispose();
});
test('forteresse naine : structure, couronnement, herse et emprises intacts',()=>{
 const site=LIEUX.find(s=>architectureNaine(s)?.type==='forteresse'),p=planNaine(site,()=>100);
 assert.ok(piecesNaine(p).filter(detailNain).length>0);assert.ok(piecesNaine(p).filter(q=>q.solid).every(q=>!detailNain(q)));
 const m=modeleNaine(p,site.gx,site.gz,()=>100),base=m.objects.filter(o=>!o.userData.archDetail),details=m.objects.filter(o=>o.userData.archDetail);
 assert.ok(base.length>0&&details.length>0);const blocks=JSON.stringify(m.blocks),entree=JSON.stringify(m.entree);
 const lod=creerRenduArchitecture();for(const o of m.objects)lod.ajouter(o);
 lod.update(0,0);assert.ok(details.every(o=>o.visible));lod.update(500,500);assert.ok(details.every(o=>!o.visible));assert.ok(base.every(o=>o.visible));
 assert.equal(JSON.stringify(m.blocks),blocks);assert.equal(JSON.stringify(m.entree),entree);console.log({lotsStructure:base.length,lotsDetails:details.length,detailsTriangles:lod.stats().totalTriangles});
 lod.dispose();for(const o of m.objects)o.geometry.dispose();
});
test('retrait individuel, partage des matériaux et libération sans toucher au matériau emprunté',()=>{
 const lod=creerRenduArchitecture(),mat=new THREE.MeshLambertMaterial(),g=new THREE.BoxGeometry(),a=new THREE.Mesh(g,mat),b=new THREE.Mesh(g,mat);
 for(const m of [a,b])m.userData.archDetail=true;
 a.position.x=100;b.position.x=300;lod.ajouter(a);lod.ajouter(b);let disposed=0,base=0;a.material.addEventListener('dispose',()=>disposed++);mat.addEventListener('dispose',()=>base++);
 assert.equal(a.material,b.material);lod.update(0,0);assert.equal(lod.stats().visibles,0);
 lod.setDetail(3);assert.equal(lod.stats().visibles,1);lod.retirer(a);assert.equal(disposed,0);lod.dispose();assert.equal(disposed,1);assert.equal(base,0);assert.equal(a.material,mat);assert.equal(b.material,mat);g.dispose();
});
console.log(tests.length,'tests réussis');

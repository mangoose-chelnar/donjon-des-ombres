import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {seuilsArchitecture,celluleArchitecture,distanceBoiteArchitecture,detailNain,detailVisible,decalageLot,DETAIL_ARCHITECTURE,creerRenduArchitecture} from '../src/rendu-architecture.js';
import {buildBuilding,describeBuilding} from '../src/buildings.js';
import {modeleNaine} from '../src/architecture-naine-modeles.js';
import {planNaine,piecesNaine} from '../src/architecture-naine.js';
import {LIEUX} from '../src/lieux-remarquables.js';
import {architectureNaine} from '../src/architecture-naine-recettes.js';
const tests=[];function test(n,f){f();tests.push(n);console.log('OK',n);}
test('seuils bornés, cellules absolues négatives et distance au bord',()=>{
 assert.deepEqual(seuilsArchitecture(1),{debut:156,fin:170});assert.equal(seuilsArchitecture(3).fin,260);assert.equal(seuilsArchitecture(.5).fin,110);assert.ok(seuilsArchitecture(.5).fin>=100,'les détails ne s’effacent jamais près');assert.equal(celluleArchitecture(-1,48),'-1,1');
 const b=new THREE.Box3(new THREE.Vector3(-3,0,-8),new THREE.Vector3(5,9,4));assert.equal(distanceBoiteArchitecture(0,0,b),0);assert.equal(distanceBoiteArchitecture(8,8,b),5);
});
test('détails : pas de fondu tramé ; seuil propre à chaque lot, stable, avec zone morte',()=>{
 const S=seuilsArchitecture(1),B=(x,z)=>new THREE.Box3(new THREE.Vector3(x-2,0,z-2),new THREE.Vector3(x+2,3,z+2));
 const vus=new Set();for(let i=0;i<200;i++){const d=decalageLot(B(i*13,i*7));assert.ok(d>=-1&&d<=1);assert.equal(decalageLot(B(i*13,i*7)),d);vus.add(d.toFixed(2));}assert.ok(vus.size>60);
 assert.equal(detailVisible(S.fin-1,true,S),true);assert.equal(detailVisible(S.fin+1,true,S),false);assert.equal(detailVisible(S.fin-1,false,S),false,'masqué, il ne revient pas dans la zone morte');assert.equal(detailVisible(S.debut-1,false,S),true);
 let e=true,n=0;const m=(S.debut+S.fin)/2;for(let k=0;k<60;k++){const f=detailVisible(m+(k%2?3:-3),e,S);if(f!==e)n++;e=f;}assert.equal(n,0,'va-et-vient de 6 m dans la zone morte : aucun changement');
 assert.ok(DETAIL_ARCHITECTURE.zoneMorte>=10&&DETAIL_ARCHITECTURE.min>=100);
 const mat=new THREE.MeshLambertMaterial(),mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat);mesh.userData.archDetail=true;const lod=creerRenduArchitecture();lod.ajouter(mesh);lod.update(0,0);assert.equal(mesh.material,mat,'le matériau n’est pas remplacé : aucun nuanceur de fondu');lod.update(400,0);assert.equal(mesh.visible,false);lod.update(0,0);assert.equal(mesh.visible,true);lod.dispose();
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
 a.position.x=200;b.position.x=400;lod.ajouter(a);lod.ajouter(b);let disposed=0,base=0;a.material.addEventListener('dispose',()=>disposed++);mat.addEventListener('dispose',()=>base++);
 assert.equal(a.material,b.material);lod.update(0,0);assert.equal(lod.stats().visibles,0);
 lod.setDetail(3);assert.equal(lod.stats().visibles,1);lod.retirer(a);assert.equal(disposed,0);lod.dispose();assert.equal(disposed,0,'aucun matériau de fondu à libérer : il n’y en a plus');assert.equal(base,0);assert.equal(a.material,mat);assert.equal(b.material,mat);g.dispose();
});
console.log(tests.length,'tests réussis');

import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {reglagesFlou,partDeFlou,estimerObjetsVisibles,creerDensiteFlou,actualiserDensiteFlou} from '../src/rendu-flou.js';
const ok=(nom,f)=>{f();console.log('OK',nom);};
ok('premier plan toujours net, même dans une forêt très dense',()=>{
 for(const q of [.5,.75,1,3])for(const n of [0,150,500,1200,10000]){const r=reglagesFlou(q,n);assert.ok(r.debut>=110);for(const d of [0,40,75,100,109])assert.equal(partDeFlou(d,r),0);}
});
ok('le flou commence plus loin lorsque les objets sont rares',()=>{
 const rare=reglagesFlou(1,100),dense=reglagesFlou(1,1500);assert.equal(rare.debut,180);assert.equal(dense.debut,110);assert.ok(rare.fin>dense.fin&&rare.force<dense.force);assert.equal(partDeFlou(160,rare),0);assert.ok(partDeFlou(160,dense)>0);
 for(const r of [rare,dense]){let avant=0;for(let d=0;d<400;d+=5){const p=partDeFlou(d,r);assert.ok(p>=avant);avant=p;}}
});
ok('pas de flou automatique de qualité basse',()=>{assert.ok(reglagesFlou(1).force<=3);assert.equal(reglagesFlou(.75).actif,true);assert.equal(reglagesFlou(.5).actif,false);});
ok('comptage dans le champ et la brume, instances comprises, objets invisibles exclus',()=>{
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.1,112000),g=new THREE.BoxGeometry(),m=new THREE.MeshBasicMaterial();
 const p=(x,z,visible=true)=>{const a=new THREE.Mesh(g,m);a.position.set(x,0,z);a.visible=visible;sc.add(a);};
 p(0,-10);p(0,-40);p(0,-200);p(100,-10);p(0,10);p(0,-15,false);
 const inst=new THREE.InstancedMesh(g,m,20);for(let i=0;i<20;i++)inst.setMatrixAt(i,new THREE.Matrix4().makeTranslation(i*.1,0,-12));sc.add(inst);
 const cache=new THREE.Group();cache.visible=false;cache.add(new THREE.Mesh(g,m));sc.add(cache);
 assert.equal(estimerObjetsVisibles(sc,cam,100),22);
 assert.equal(estimerObjetsVisibles(sc,cam,20),21);
 cam.rotation.y=Math.PI;assert.equal(estimerObjetsVisibles(sc,cam,100),1);
});
ok('mesure espacée et interpolation sans bascule lorsque le regard tourne',()=>{
 const s=creerDensiteFlou();let appels=0,n=100;const f=()=>{appels++;return n;};
 assert.equal(actualiserDensiteFlou(s,.016,f),100);n=1500;
 for(let i=0;i<30;i++)actualiserDensiteFlou(s,1/60,f);
 assert.equal(appels,1);for(let i=0;i<15;i++)actualiserDensiteFlou(s,1/60,f);
 assert.ok(s.objets>100&&s.objets<1500);assert.ok(appels===2);
 for(let i=0;i<400;i++)actualiserDensiteFlou(s,1/60,f);
 assert.ok(s.objets>1450&&s.objets<1500);
});
console.log('5 tests réussis');

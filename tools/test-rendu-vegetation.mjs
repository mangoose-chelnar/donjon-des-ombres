import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {creerVegetation,creerReglageRendu,reglerRendu,observerRendu,niveauVegetation,seuilsVegetation,TRANSITION,decalageArbre,etatArbre,seuilsArbre,candidatsArbre,poidsArbre,MARGE_VEGETATION,materialTransition,dilaterImposteur,textureImposteur} from '../src/rendu-vegetation.js';
const tests=[]; const test=(nom,fn)=>{fn();tests.push(nom);console.log('OK',nom);};
const s=seuilsVegetation(1);
test('hystérésis aux deux frontières, y compris au retour',()=>{const P=s.proche,I=s.image;
 assert.equal(niveauVegetation(P-1,null,s),0);
 for(let i=0;i<100;i++){assert.equal(niveauVegetation(P*1.05,0,s),0);assert.equal(niveauVegetation(P*.95,1,s),1);assert.equal(niveauVegetation(I*1.05,1,s),1);assert.equal(niveauVegetation(I*.95,2,s),2);}
 assert.equal(niveauVegetation(P*1.2,0,s),1);assert.equal(niveauVegetation(P*.8,1,s),0);assert.equal(niveauVegetation(I*1.2,1,s),2);assert.equal(niveauVegetation(I*.8,2,s),1);
});
test('qualité bornée, pas de distance détaillée de 216 m',()=>{assert.equal(seuilsVegetation(3).proche,90);assert.equal(seuilsVegetation(3).image,200);assert.equal(seuilsVegetation(NaN).proche,55);assert.ok(seuilsVegetation(1).proche>=50,'le premier changement se fait loin')});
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
test('chaque arbre a son seuil : décalage stable tiré de sa position, jamais recalculé au hasard',()=>{
 const vus=new Set();for(let i=0;i<400;i++){const x=i*7.3,z=i*3.1,d=decalageArbre(x,z);assert.ok(d>=-1&&d<=1);assert.equal(decalageArbre(x,z),d);vus.add(d.toFixed(2));}assert.ok(vus.size>120,'décalages variés : '+vus.size);
 const S=seuilsVegetation(1),bases=Array.from({length:300},(_,i)=>seuilsArbre(1,i*5.7,i*2.9,S)[0]+TRANSITION.hysteresis[0]/2);assert.ok(Math.max(...bases)-Math.min(...bases)>TRANSITION.decalage[0]*1.5,'les arbres ne changent pas tous à la même distance');for(const b of bases)assert.ok(Math.abs(b-S.proche)<=TRANSITION.decalage[0]+1e-9);
 /* en franchissant le seuil nominal d'un mètre, seule une petite part des arbres change */ let changent=0;for(let i=0;i<1000;i++){const x=i*5.7,z=i*2.9;if(etatArbre(S.proche-.5,0,x,z,S)!==etatArbre(S.proche+.5,0,x,z,S))changent++;}assert.ok(changent<200,'en un mètre : '+changent+' arbres sur 1000');
});
test('hystérésis par arbre : une zone morte empêche les allers-retours autour du seuil',()=>{const S=seuilsVegetation(1),H=TRANSITION.hysteresis;
 for(let i=0;i<200;i++){const x=i*5.7,z=i*2.9,[sortie]=seuilsArbre(0,x,z,S),[entree]=seuilsArbre(1,x,z,S);assert.ok(Math.abs(sortie-entree-H[0])<1e-9);
  /* détaillé : il le reste jusqu'à sa distance de sortie ; simplifié : il ne redevient détaillé qu'en deçà de sa distance d'entrée */ assert.equal(etatArbre(sortie-.1,0,x,z,S),0);assert.equal(etatArbre(sortie+.1,0,x,z,S),1);assert.equal(etatArbre(entree+.1,1,x,z,S),1);assert.equal(etatArbre(entree-.1,1,x,z,S),0);
  /* va-et-vient de 2 m au milieu de la zone morte : aucun changement, dans un sens comme dans l'autre */ const m=(sortie+entree)/2;let e=0,n=0;for(let k=0;k<50;k++){const f=etatArbre(m+(k%2?1:-1),e,x,z,S);if(f!==e)n++;e=f;}assert.equal(n,0);e=1;for(let k=0;k<50;k++){const f=etatArbre(m+(k%2?1:-1),e,x,z,S);if(f!==e)n++;e=f;}assert.equal(n,0);
  const [,loin]=seuilsArbre(1,x,z,S),[,retour]=seuilsArbre(2,x,z,S);assert.ok(Math.abs(loin-retour-H[1])<1e-9);assert.equal(etatArbre(loin+.1,1,x,z,S),2);assert.equal(etatArbre(retour+.1,2,x,z,S),2);assert.equal(etatArbre(retour-.1,2,x,z,S),1);}
 assert.ok(H[0]>2*TRANSITION.fenetre[0]&&H[1]>2*TRANSITION.fenetre[1],'la zone morte dépasse la fenêtre de fondu');
});
test('fondu étroit en marche : les parts font toujours 1 ; à l’arrêt la fenêtre se referme et aucun arbre ne reste en fondu',()=>{const S=seuilsVegetation(1),[wa,wb]=TRANSITION.fenetre;
 for(let i=0;i<60;i++){const x=i*5.7,z=i*2.9;for(const etat of [0,1,2]){const sa=seuilsArbre(etat,x,z,S);for(let d=0;d<260;d+=.5){const p=poidsArbre(d,sa);assert.ok(p.every(v=>v>=-1e-12&&v<=1+1e-12));assert.ok(Math.abs(p[0]+p[1]+p[2]-1)<1e-9);for(let k=0;k<16;k++){const r=(k+.5)/16;assert.equal(Number(r<p[0])+Number(r>=p[0]&&r<p[0]+p[1])+Number(r>=p[0]+p[1]),1);}}}
  /* à l'arrêt : l'état est recalculé à la distance courante, puis le seuil s'écarte — plus de fondu */ for(let d=20;d<200;d+=.7){for(const ancien of [0,1,2]){const e=etatArbre(d,ancien,x,z,S),sa=seuilsArbre(e,x,z,S),p=poidsArbre(d,sa,0);assert.equal(p.filter(v=>v>1e-9).length,1,`arbre ${i} à ${d} m, état ${ancien}→${e} : ${p}`);assert.ok(p[e]>1-1e-9);}}}
 assert.ok(wa<=2&&wb<=4);
});
test('les représentations en réserve couvrent 7 m de déplacement',()=>{const S=seuilsVegetation(1);
 for(let i=0;i<40;i++){const x=i*5.7,z=i*2.9;for(const etat of [0,1,2]){const sa=seuilsArbre(etat,x,z,S);for(let d=0;d<260;d+=.5){const c=candidatsArbre(d,sa);assert.ok(c.length>=1&&c.length<=2);for(let delta=-MARGE_VEGETATION;delta<=MARGE_VEGETATION;delta+=.5){const p=poidsArbre(Math.max(0,d+delta),sa);for(let n=0;n<3;n++)if(p[n]>1e-9)assert.ok(c.includes(n),i+':'+etat+':'+d+':'+delta+':'+n);}}}}
});
test('le shader Three reçoit les masques complémentaires et les uniformes partagés',()=>{
 const u={position:{value:new THREE.Vector2()}};
 const materials=[0,1,2].map(n=>materialTransition(mat,n,u));
 for(const m of materials){const shader={uniforms:{},vertexShader:THREE.ShaderLib.lambert.vertexShader,fragmentShader:THREE.ShaderLib.lambert.fragmentShader};m.onBeforeCompile(shader);assert.ok(shader.vertexShader.includes('instanceMatrix[3].xz'));assert.ok(shader.fragmentShader.includes('lodBayer4(gl_FragCoord.xy)'));assert.ok(shader.fragmentShader.includes('discard;'));assert.equal(shader.uniforms.lodPosition,u.position);assert.equal(shader.uniforms.lodBandes,u.bandes);m.dispose();}
 assert.equal(new Set(materials.map(m=>m.customProgramCacheKey())).size,3);
});
test('le fondu conserve chaque arbre logique, et les roches ne doublent jamais',()=>{
 const g=new THREE.Group(),v=creerVegetation(g,mats,provider);
 const S=seuilsVegetation(1),dans=(k)=>{for(let x=10;x<220;x+=.05){const sa=seuilsArbre(k,x,0,S);if(etatArbre(x,k,x,0,S)===k&&sa[k]-x>0&&sa[k]-x<TRANSITION.fenetre[k]*.5)return {...a(x,'hetre'),lv:k};}throw Error('aucun arbre dans sa fenêtre');}; /* deux arbres en marche, chacun juste avant son propre seuil : en fondu */
 const items=[dans(0),dans(1),{x:105,z:0,y:0,sc:1,k:0,sp:'r_bloc'}];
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

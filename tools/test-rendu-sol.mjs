import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {TYPES_SOL,candidatsSol,rayonSol,typeSol,aspectSol,geometrieSol,materialSol,creerCouverture} from '../src/rendu-sol.js';
const tests=[];function test(n,f){f();tests.push(n);console.log('OK',n);}
test('grille absolue reproductible et points identiques de part et d’autre d’une frontière',()=>{
 const a=candidatsSol(-96,500,26),b=candidatsSol(-89,500,26),m=new Map(a.map(c=>[c.id,c]));
 assert.ok(a.length>300&&b.some(c=>m.has(c.id)));
 for(const c of b)if(m.has(c.id)){const p=m.get(c.id);assert.deepEqual([p.gx,p.gz,p.u,p.v,p.patch],[c.gx,c.gz,c.u,c.v,c.patch]);}
 assert.deepEqual(candidatsSol(-96,500,26),a);
});
test('rayon borné, grille sous les capacités de lots',()=>{
 assert.equal(rayonSol(.5),16);assert.equal(rayonSol(1),26);assert.equal(rayonSol(3),42);
 for(const x of [-10,0,2.1,100000])assert.ok(candidatsSol(x,x,42).length<2048);
});
test('milieux, altitude, cultures et pentes',()=>{
 const c={u:.1,v:.1,patch:.5};
 assert.equal(typeSol(c,{terre:'cereale'}),null);assert.equal(typeSol(c,{terre:'verger'}),null);
 assert.ok(typeSol(c,{terre:'pature'}));assert.equal(typeSol(c,{alt:2900}),null);assert.equal(typeSol(c,{pente:60}),null);
 assert.equal(typeSol(c,{alt:2300}),'cailloux');assert.equal(typeSol(c,{berge:true}),'roseaux');
 assert.equal(typeSol(c,{b:{forest:.9},arbre:true}),'racines');
 assert.equal(typeSol(c,{b:{forest:.9}}),'feuilles');assert.equal(typeSol(c,{b:{}}),'fleurs');
});
test('huit géométries originales finies, légères, couleurs et normales',()=>{
 for(const t of TYPES_SOL){const g=geometrieSol(t);assert.ok(g.attributes.position.count>0&&g.attributes.position.count/3<=60);for(const k of ['position','normal','color'])assert.ok(g.attributes[k].array.every(Number.isFinite));g.dispose();}
 assert.equal(aspectSol('fleurs','hiver').type,'herbe');assert.ok(aspectSol('herbe','hiver').taille<aspectSol('herbe','ete').taille);
});
test('shader fondu distance sans temps, uniforms partagés avec Lambert',()=>{
 const u={centre:{value:new THREE.Vector2()},rayon:{value:26}},m=materialSol(u);
 const s={uniforms:{},vertexShader:THREE.ShaderLib.lambert.vertexShader};m.onBeforeCompile(s);
 assert.ok(s.vertexShader.includes('smoothstep(solRayon-7.0,solRayon'));assert.ok(s.vertexShader.includes('transformed*=solFade'));assert.equal(s.uniforms.solCentre,u.centre);m.dispose();
});
test('budget de 96 nouveaux points par appel, cache stable, saisons et libération',()=>{
 const g=new THREE.Group();let n=0;const v=creerCouverture(g,{anchor:{gx:100000,gz:-100000},sample:c=>{n++;return {type:TYPES_SOL[Math.floor(c.v*8)],y:1};}});
 const a=v.update(0,0,0);assert.equal(n,96);assert.ok(a.attente>0);
 for(let i=0;i<30;i++)v.update(0,0,0);
 const b=v.stats();assert.equal(b.attente,0);assert.ok(b.total>300&&b.lots<=8);const avant=n;
 v.update(1,0,0);assert.equal(n,avant);v.setSeason('hiver');v.update(1,0,0);assert.ok(v.stats().total>0&&v.stats().types.fleurs===undefined);
 v.setDetail(.5);v.update(1,0,0,true);assert.ok(v.stats().total<b.total);
 for(const m of g.children){assert.ok(m.count<=m.instanceMatrix.count);assert.ok(m.instanceMatrix.array.slice(0,m.count*16).every(Number.isFinite));}
 v.dispose();assert.equal(g.children.length,0);
});
test('parcelle non construite rejouée à la révision, pas de réapparition aléatoire',()=>{
 const g=new THREE.Group();let ready=false;
 const v=creerCouverture(g,{anchor:{gx:0,gz:0},sample:c=>ready?{type:'herbe',y:0}:undefined});
 assert.equal(v.update(0,0,0,true).total,0);ready=true;assert.ok(v.update(0,0,1,true).total>0);v.dispose();
});
console.log(tests.length,'tests réussis');

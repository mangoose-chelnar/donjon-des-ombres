import assert from 'node:assert/strict';
import { creerBataille,simulerBataille,empreinte,placesFormation,ecartFormations } from '../src/batailles.js';
import { SCENARIOS,stressBataille } from '../content/batailles-demo.js';
const form={x:20,z:20,count:23,front:5,spacing:1,direction:0};
assert.deepEqual(empreinte(form),{front:5,rangs:5,largeur:5,profondeur:5});assert.equal(placesFormation(form).length,23);
assert.ok(ecartFormations(form,{...form,x:25.5})>0);assert.ok(ecartFormations(form,{...form,x:21})<0);
assert.equal(placesFormation({...form,count:5000},50).length,50);
const results={};
for(const [id,s] of Object.entries(SCENARIOS)){
 const source=JSON.stringify(s),a=creerBataille(s,7),before=a.snapshot();
 assert.equal(before.unites.reduce((n,u)=>n+u.count,0),s.unites.reduce((n,u)=>n+u.effectif,0));
 let min=Infinity,seenContact=false,seenReserve=false;
 while(!a.done){
  const q=a.step();const living=q.unites.filter(u=>u.count&&u.etat!=='sortie');
  for(const u of living){assert.ok(Number.isFinite(u.x)&&u.x>=0&&u.x<=s.largeur);assert.ok(u.moral>=0&&u.moral<=1&&u.fatigue>=0&&u.fatigue<=1&&u.ammo>=0);if(u.etat==='contact'||u.etat==='tir')seenContact=true;if(u.etat==='reserve')seenReserve=true;}
  if(s.echelle==='armee')for(let i=0;i<living.length;i++)for(let j=i+1;j<living.length;j++)min=Math.min(min,ecartFormations(living[i],living[j]));
  for(const b of q.bilan)assert.equal(b.initial,b.pertes+b.sortis+b.enLigne);
 }
 const fin=a.snapshot(),b=simulerBataille(s,7);assert.deepEqual(fin,b);assert.equal(JSON.stringify(s),source);assert.ok(seenContact&&fin.bilan.some(b=>b.pertes>0));assert.ok(min>=-.0001);if(id==='regiment')assert.ok(seenReserve);
 if(id==='morts')assert.equal(fin.bilan.find(b=>b.camp==='Morts-vivants').sortis,0);
 results[id]={effectif:before.bilan.reduce((n,b)=>n+b.initial,0),pas:fin.tick,vainqueur:fin.winner,pertes:fin.bilan.reduce((n,b)=>n+b.pertes,0),ecart:min===Infinity?null:+min.toFixed(5)};
}
const bad=structuredClone(SCENARIOS.regiment);bad.unites[1].x=bad.unites[0].x;bad.unites[1].z=bad.unites[0].z;assert.throws(()=>creerBataille(bad),/superposé/);
const s=stressBataille(250,20),t=performance.now(),r=simulerBataille(s,3);assert.equal(r.bilan.reduce((n,b)=>n+b.initial,0),10000);assert.equal(r.unites.length,40);
results.stress={effectif:10000,regiments:40,pas:r.tick,ms:Math.round(performance.now()-t)};
console.log(JSON.stringify(results,null,2));

import assert from 'node:assert/strict';
import {MONSTERS} from '../src/data.js';
import {planCombat, profilEnnemi, allies, ligneLibre} from '../src/combat-ia.js';
import {mouvementSepare,rayonUnite} from '../src/terrain-tactique.js';
const m=(type,id,x,z,extra={})=>({id,type,def:MONSTERS[type],hp:MONSTERS[type].hp,x,z,state:'chase',...extra});
const heroes=[{id:0,x:0,z:0,power:25,health:1},{id:1,x:4,z:0,power:18,health:.6}];
const types=['orque','orque','troll','gobelin','gobelin','gobelin_archer','orque_eclaireur','gobelin','orque','gobelin','gobelin','gobelin_archer'];
const group=types.map((t,i)=>m(t,i,16*Math.cos(i*Math.PI/6),16*Math.sin(i*Math.PI/6),{spot:'a'}));
const p=planCombat(group,heroes);
assert.equal(p.size,12);
assert.ok(new Set([...p.values()].map(q=>q.target.id)).size>1);
const a=[...p.values()]; for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)assert.ok(Math.hypot(a[i].x-a[j].x,a[i].z-a[j].z)>a[i].rad+a[j].rad+.21);
assert.ok(a.filter(q=>q.role==='tir').every(q=>q.mode==='tir'&&Math.hypot(q.x-q.target.x,q.z-q.target.z)>5));
assert.ok(a.some(q=>q.mode==='flanc'));assert.equal(profilEnnemi(group[2]).role,'avant-garde');
const guard=m('brigand',99,5,0,{mission:'defendre',hx:50,hz:0});assert.equal(planCombat([guard],heroes).get(99).mode,'retour');
const poor=m('gobelin',101,5,0,{hp:2,fear:3}),undead=m('squelette',102,-5,0,{hp:1,fear:4});
const weak=planCombat([poor,undead],heroes);assert.equal(weak.get(101).mode,'repli');assert.notEqual(weak.get(102).mode,'repli');
assert.equal(allies(poor,undead),false);assert.equal(allies(group[0],group[5]),true);
const single=m('gobelin',12,9,0,{hp:5,fear:1});
assert.ok(planCombat([single],heroes).get(12).ratio<planCombat([single,...group.map(u=>({...u,spot:undefined}))],heroes).get(12).ratio);
const corridor=(x,z,r)=>Math.abs(z)+r>1.3;
const crowd=Array.from({length:10},(_,i)=>m('orque',i,10+i*2,0));
const c=planCombat(crowd,[heroes[0]],{blocked:corridor});assert.ok([...c.values()].filter(q=>q.attack).length<=2);
for(const q of c.values())if(q.mode!=='attente')assert.ok(!corridor(q.x,q.z,q.rad));
const ranged=m('brigand_tireur',35,12,2), blocker=m('brigand',36,6,1);
assert.equal(ligneLibre(ranged,heroes[0],[ranged,blocker]),false);
const wall=(x,z)=>x>0;
const w=planCombat([ranged],heroes,{blocked:wall,los:()=>false});
assert.ok(!w.get(35).attack&&w.get(35).mode!=='tir');
const solo=[{id:0,x:0,z:0,power:16}];
const sim=Array.from({length:24},(_,i)=>m('orque',i,17*Math.cos(i*Math.PI/12),17*Math.sin(i*Math.PI/12)));
let plans, min=Infinity,ms=0;
for(let frame=0;frame<600;frame++){
 if(frame%16===0){const start=performance.now();plans=planCombat(sim,solo,{previous:plans});ms+=performance.now()-start;}
 for(const u of sim){const q=plans.get(u.id),dx=q.x-u.x,dz=q.z-u.z,l=Math.hypot(dx,dz);if(l>.03)mouvementSepare(u,dx/l*Math.min(l,.12),dz/l*Math.min(l,.12),sim,solo,()=>false);}
 for(let i=0;i<sim.length;i++)for(let j=i+1;j<sim.length;j++){let a=sim[i],b=sim[j];min=Math.min(min,Math.hypot(a.x-b.x,a.z-b.z)-rayonUnite(a)-rayonUnite(b));}
}
assert.ok(min>.07);assert.equal([...plans.values()].filter(q=>q.attack).length,6);
assert.ok(sim.filter(u=>{const q=plans.get(u.id);return q.attack&&Math.hypot(u.x-q.x,u.z-q.z)<.85}).length>=4);
console.log(JSON.stringify({groupeMixte:12,cibles:2,couloir:true,tirSansAllie:true,repli:true,mortsVivants:true,simulation:600,ennemis:24,ecartMinimum:+min.toFixed(3),planMs:+(ms/38).toFixed(2)},null,2));

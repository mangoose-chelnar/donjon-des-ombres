import assert from 'node:assert/strict';
import {MONSTERS} from '../src/data.js';
import {planCombat,allies} from '../src/combat-ia.js';
import {renfortsLocaux} from '../src/combat-commandement.js';
import {mouvementSepare,rayonUnite} from '../src/terrain-tactique.js';
const m=(type,id,x,z,extra={})=>({id,type,def:MONSTERS[type],hp:MONSTERS[type].hp,x,z,state:'chase',spot:'a',...extra});
const heroes=[{id:'p',x:0,z:0,power:25,health:1}];
const orcs=[m('troll',1,13,0),m('orque',2,14,2),m('orque',3,14,-2),m('orque_eclaireur',4,17,0),m('orque',5,16,3),m('orque_eclaireur',6,17,-3)];
let plans=planCombat(orcs,heroes);
assert.equal(new Set([...plans.values()].map(q=>q.command.leader)).size,1);
assert.equal(plans.get(1).command.commandant,true);
const guards=[...plans.values()].filter(q=>q.mode==='garde');assert.ok(guards.length>=1);
assert.ok(guards.every(q=>orcs.find(m=>m.id===q.command.escort)?.def.ranged));
const survivors=orcs.filter(m=>m.id!==1);
plans=planCombat(survivors,heroes,{previous:plans});assert.ok([...plans.values()].every(q=>q.command.phase==='ralliement'&&q.command.leader!==1));
for(let i=0;i<5;i++)plans=planCombat(survivors,heroes,{previous:plans});
assert.ok([...plans.values()].every(q=>q.command.phase!=='ralliement'));
const gob=Array.from({length:6},(_,i)=>m('gobelin',10+i,10+(i%3)*2,Math.floor(i/3)*2,{hp:3,fear:3,spot:'b'}));
const strong=[{id:'p',x:0,z:0,power:150,health:1}];
let retreat=planCombat(gob,strong);
assert.ok([...retreat.values()].every(q=>q.command.phase==='repli'&&q.mode==='repli'));
assert.equal(new Set([...retreat.values()].map(q=>JSON.stringify(q.command.anchor))).size,1);
const dead=Array.from({length:5},(_,i)=>m('squelette',30+i,10+i*2,0,{hp:1,fear:4,spot:'c'}));
const unwavering=planCombat(dead,strong);assert.ok([...unwavering.values()].every(q=>q.command.phase!=='repli'&&q.mode!=='repli'));
const ambush=Array.from({length:5},(_,i)=>m('brigand',50+i,15+i,0,{spot:'d'}));
let hidden=planCombat(ambush,heroes,{cover:()=>1,los:()=>false});
assert.ok([...hidden.values()].every(q=>q.command.phase==='embuscade'&&q.mode==='embuscade'));
hidden=planCombat(ambush,[{...heroes[0],x:12}],{cover:()=>1,los:()=>false,previous:hidden});
assert.ok([...hidden.values()].every(q=>q.command.phase!=='embuscade'));
const defenders=Array.from({length:4},(_,i)=>m('orque',70+i,12,i*2,{mission:'defendre',spot:'e'}));
const dp=planCombat(defenders,strong);assert.ok([...dp.values()].every(q=>q.command.phase==='defense'&&!q.attack&&q.x>7));
const fresh=m('orque',90,25,0,{state:'idle'}),outsider=m('orque',91,25,0,{state:'idle',spot:'other'});
assert.deepEqual(renfortsLocaux([...orcs,fresh,outsider],heroes,{allies,los:()=>true}).map(m=>m.id),[90]);
assert.equal(renfortsLocaux([...orcs.map(m=>({...m,commandPhase:'repli'})),fresh],heroes,{allies,los:()=>true}).length,0);
assert.equal(renfortsLocaux([...orcs,m('orque',92,33,0,{state:'idle'})],heroes,{allies,los:()=>false}).length,0);
const all=[...orcs,...gob.map(m=>({...m,z:m.z+12})),...dead.map(m=>({...m,z:m.z-12}))];let prev,min=Infinity,ms=0;
for(let frame=0;frame<480;frame++){
 if(frame%16===0){const t=performance.now();prev=planCombat(all,heroes,{previous:prev});ms+=performance.now()-t;}
 for(const u of all){const q=prev.get(u.id),dx=q.x-u.x,dz=q.z-u.z,l=Math.hypot(dx,dz);if(l>.03)mouvementSepare(u,dx/l*Math.min(l,.1),dz/l*Math.min(l,.1),all,heroes,()=>false);}
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){let a=all[i],b=all[j];min=Math.min(min,Math.hypot(a.x-b.x,a.z-b.z)-rayonUnite(a)-rayonUnite(b));}
}
assert.ok(all.every(m=>Number.isFinite(m.x)&&Number.isFinite(m.z)));assert.ok(min>.07);
console.log(JSON.stringify({chef:true,succession:true,escortes:guards.length,repliCollectif:true,mortsVivants:true,embuscade:true,defense:true,renfortsExistants:true,simulation:480,ennemis:all.length,ecartMinimum:+min.toFixed(3),planMs:+(ms/30).toFixed(2)},null,2));

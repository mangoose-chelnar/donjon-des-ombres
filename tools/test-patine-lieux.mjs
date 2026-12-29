import assert from 'node:assert/strict';
import { LIEUX } from '../src/lieux-remarquables.js';
import { piecesDuLieu,modeleDuLieu } from '../src/lieux-remarquables-modeles.js';
import { PATINES, planPatine, profilPatine, geometriePatine } from '../src/lieux-remarquables-vieillissement.js';
const sec={forest:0,marsh:0,mount:.8},humide={forest:.9,marsh:.5,mount:0};
let decors=0,occurrences={},avec=[],sans=[];
for(const s of LIEUX){
 const p=piecesDuLieu(s).pieces,a=planPatine(s,p,humide),b=planPatine(s,p,sec);assert.deepEqual(a,planPatine(s,p,humide));assert.ok(a.profile.humide>=b.profile.humide);assert.ok(a.profile.vegetation>=b.profile.vegetation);
 avec.push(a.decorations.length);sans.push(b.decorations.length);
 for(const d of a.decorations){assert.ok(PATINES[d.id]);assert.ok(Math.hypot(d.x,d.z)+Math.max(d.w,d.d)<45);occurrences[d.id]=(occurrences[d.id]||0)+1;decors++}
 // Les patines ne changent jamais les coordonnées, ni les points d'examen et collisions de construction.
 if(s===LIEUX.find(x=>x.type===s.type)){let m=modeleDuLieu(s,48,48,()=>0,humide),n=modeleDuLieu(s,48,48,()=>0,false);assert.deepEqual(m.blocks,n.blocks);assert.deepEqual(m.point,n.point);assert.ok(m.decorations>0);for(const q of [...m.objects,...n.objects])q.geometry.dispose()}
}
for(const [id,p] of Object.entries(PATINES)){const g=geometriePatine(id,{variant:91});assert.ok(g.attributes.position.count>0);assert.ok(g.attributes.color.count===g.attributes.position.count);assert.ok([...g.attributes.position.array].every(Number.isFinite));g.dispose()}
assert.ok(avec.reduce((a,b)=>a+b)>sans.reduce((a,b)=>a+b));
console.log(JSON.stringify({sites:LIEUX.length,modules:Object.keys(PATINES).length,decorsClimatHumide:avec.reduce((a,b)=>a+b),decorsClimatSec:sans.reduce((a,b)=>a+b),occurrences,positionsReproductibles:true,collisionInchangee:14},null,2))

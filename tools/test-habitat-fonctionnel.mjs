import assert from 'node:assert/strict';
import { DB, registerExtension } from '../src/registry.js';
import { initProvince, layoutOf, zoneOf } from '../src/province.js';
import { generateInteriors, RECIPES } from '../src/interiors.js';
import { initRivers } from '../src/rivers.js';
import base from '../content/base.js';
import places from '../content/stirland-localites.js';
import rivers from '../content/stirland-rivieres.js';
registerExtension(base); initRivers(rivers); initProvince(places);
const stats={auberges:0,grandes:0,petites:0,habitationsPauvres:0,palais:0,manoirs:0};
const samples=[];
for(const p of DB.province.list){
 const z=layoutOf(p);
 for(const b of z.buildings||[]){
  if(b.use==='tavern'){
   stats.auberges++; if(b.w*b.d>=100)stats.grandes++; else stats.petites++;
   samples.push({zid:zoneOf(p),b,index:z.buildings.indexOf(b),keeper:z.npcs?.find(n=>n.id===b.keeper),w:b.w,d:b.d});
  }
  if(b.kind==='house' && b.use==='house' && b.wealth==='poor')stats.habitationsPauvres++;
  if(b.use==='palace'){assert.ok(b.w>=60&&b.d>=32);stats.palais++;}
  if(b.kind==='palace'&&b.use==='manor'){assert.ok(b.w>=32&&b.d>=20);stats.manoirs++;}
 }
}
console.log(stats);
assert.ok(stats.grandes>0&&stats.habitationsPauvres>0&&stats.palais>0);
const checks=samples;let tables=0,cuisines=0;
for(const {zid,b,index,keeper} of checks){
 const saved=DB.zones[zid], clone={...b,interiorId:null}, buildings=new Array(index+1);
 buildings[index]=clone;DB.zones[zid]={kind:'outdoor',name:'Test',buildings,npcs:keeper?[{...keeper}]:[]};
 generateInteriors(zid);
 const zone=DB.zones[clone.interiorId]; assert.ok(zone,zid+' '+b.id+' sans intérieur');
 const hall=zone.rooms.find(r=>r.name==='Salle commune');assert.ok(hall,zid+' '+b.id+' sans salle commune');
 const a=(hall.box[2]-hall.box[0])*(hall.box[3]-hall.box[1]);const total=zone.map.join('').split('').filter(c=>c!== '#').length;
 assert.ok(a/total>=.5,zid+' '+b.id+' salle trop petite');assert.equal(zone.map.join('').split('<').length,2);
 if(zone.rooms.some(r=>r.name==='Cuisine'))cuisines++;
 if(zone.furniture.some(f=>/^t_table/.test(f.model)&&f.x>=hall.box[0]&&f.x<hall.box[2]&&f.z>=hall.box[1]&&f.z<hall.box[3]))tables++;
 for(const k of Object.keys(DB.zones))if(k===clone.interiorId||k.startsWith(clone.interiorId.slice(0,clone.interiorId.lastIndexOf('~')+1)))delete DB.zones[k];
 DB.zones[zid]=saved;
}
console.log({cuisines,tables});
assert.equal(tables,checks.length);
assert.equal(cuisines,checks.length);
assert.equal(RECIPES.poorhouse.ground.rooms.length,1);assert.ok(RECIPES.richhouse.ground.rooms.some(r=>r.name==='Cabinet'));
console.log('Plans testés :',checks.length);

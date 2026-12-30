import assert from 'node:assert/strict';
import {DB,registerExtension} from '../src/registry.js';
import {initProvince,roadPoints,placesNear} from '../src/province.js';
import {initRivers,riverNear} from '../src/rivers.js';
import {biomeAt,height,createStreamer} from '../src/terrain.js';
import {SITES_RURAUX,TYPES_RURAUX,siteRural,cheminsRuraux,pnjRural,contexteRural,decouvrirRural,carteRurale} from '../src/sites-ruraux.js';
import {modeleRural} from '../src/sites-ruraux-modeles.js';
import {collectDialogueFacts,dialogueErrors} from '../src/dialogue-registre.js';
import '../src/dialogue-contenu.js';
import base from '../content/base.js';import places from '../content/stirland-localites.js';import rivers from '../content/stirland-rivieres.js';
registerExtension(base);initRivers(rivers);initProvince(places);
const n=DB.province.list.length,ids=new Set(),counts={};assert.ok(SITES_RURAUX.length>1000);
for(const s of SITES_RURAUX){assert.ok(!ids.has(s.id));ids.add(s.id);assert.ok(DB.province.byId[s.parent]&&!DB.province.byId[s.id]);assert.ok(TYPES_RURAUX[s.type]);counts[s.type]=(counts[s.type]||0)+1;assert.ok(Math.hypot(s.rx-s.gx,s.rz-s.gz)<180);const b=biomeAt(s.gx,s.gz),r=riverNear(s.gx,s.gz);assert.ok(b.marsh<=.55&&b.mount<=.55);assert.ok(!r||r.d>r.w+s.r+2);assert.ok(placesNear(s.gx,s.gz,350).every(p=>Math.hypot(s.gx-p.gx,s.gz-p.gz)>=350));for(let t=0;t<=1;t+=.05){const rr=riverNear(s.rx+(s.gx-s.rx)*t,s.rz+(s.gz-s.rz)*t);assert.ok(!rr||rr.d>rr.w+4)}}
assert.equal(Object.keys(counts).length,Object.keys(TYPES_RURAUX).length);
for(const t of Object.keys(counts)){const s=SITES_RURAUX.find(s=>s.type===t),m=modeleRural(s,0,0,()=>0);assert.ok(m.objects.length&&m.blocks.length&&m.actor.obj);for(const o of m.objects){assert.ok(o.geometry.attributes.position.count>0);assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));o.geometry.dispose()}assert.ok(m.blocks.every(b=>Math.hypot(b.x-m.point.x,b.z-m.point.z)>b.r+.3));const flags={};assert.ok(decouvrirRural(flags,s.id,0));assert.equal(decouvrirRural(flags,s.id,1),false);assert.equal(carteRurale(flags)[0].id,s.id);assert.ok(cheminsRuraux(s).find(q=>q.rural===s.id));const eco={settlements:[{id:s.parent,prix:{grain:3,bois:4},foodCoverage:.7}]},old=JSON.stringify(eco);assert.equal(contexteRural(s,eco).couverture,.7);const facts=collectDialogueFacts({day:3,placeId:s.parent,here:DB.province.byId[s.parent],npc:pnjRural(s),economy:eco},'sites_ruraux');assert.ok(facts.some(f=>f.detail.includes(s.name)));assert.equal(JSON.stringify(eco),old)}
assert.equal(DB.province.list.length,n);assert.deepEqual(dialogueErrors(),[]);console.log(JSON.stringify({sites:ids.size,localites:n,counts},null,2));

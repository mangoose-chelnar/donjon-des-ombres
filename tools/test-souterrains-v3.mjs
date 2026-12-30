import assert from 'node:assert/strict';
import {FAMILLES_V3,descriptionSouterrain,donjonDuLieu,genererSouterrainV3,genererNiveau,zonesDuDonjon,distances,traiterDanger} from '../src/donjons.js';
import {MODULES_SOUTERRAINS,recetteSouterrain} from '../src/souterrains-recettes.js';
import {modeleSouterrain} from '../src/souterrains-modeles.js';
import * as THREE from '../vendor/three.module.min.js';
import lieux from '../content/stirland-lieux-remarquables.js';
import base from '../content/base.js';
import {DB,registerExtension} from '../src/registry.js';
import '../src/dialogue-contenu.js';
import {collectDialogueFacts} from '../src/dialogue-registre.js';
registerExtension(base);
let levels=0,features=0,dangers=0;
for(const type of FAMILLES_V3)for(let seed=1;seed<=50;seed++)for(let niveau=1;niveau<=3;niveau++){
 const lv=genererSouterrainV3(type,seed,niveau,3),g=lv.map.map(r=>r.split('')),entry=niveau===1?'<':'+',flat=g.flat();
 assert.equal(flat.filter(c=>c===entry).length,1);assert.equal(flat.filter(c=>c===(niveau===3?'B':'-')).length,1);
 const r=g.findIndex(row=>row.includes(entry)),dist=distances(g,[g[r].indexOf(entry),r]);
 for(let z=0;z<g.length;z++)for(let x=0;x<g[z].length;x++)if(g[z][x]!=='#')assert.ok(dist[z][x]>=0,type+' '+seed+' '+niveau+' '+x+','+z);
 for(const a of Object.values(lv.letters))assert.ok(DB.monsters[a],a);
 for(const a of lv.features){assert.ok(MODULES_SOUTERRAINS[a.id]);assert.equal(g[Math.floor(a.z)][Math.floor(a.x)],'.');}
 for(const d of lv.dangers){assert.ok(!lv.features.some(a=>Math.hypot(a.x-d.x,a.z-d.z)<1.1));assert.equal(g[Math.floor(d.z)][Math.floor(d.x)],'.');}
 assert.equal(flat.filter(c=>c==='C').length,lv.chests.length);if(seed===1)assert.deepEqual(lv,genererSouterrainV3(type,seed,niveau,3));levels++;features+=lv.features.length;dangers+=lv.dangers.length;
}
let sites=0;const counts={};
for(const site of lieux.sites){const legacy=donjonDuLieu(site),d=descriptionSouterrain(site);assert.equal(!!legacy,!!d);if(!d)continue;sites++;counts[d.type]=(counts[d.type]||0)+1;assert.deepEqual(descriptionSouterrain(site,{exitTo:'old'}),legacy);assert.deepEqual(descriptionSouterrain(site,{version:3,description:d}),d);const zones=zonesDuDonjon(site.id,legacy,'old',{x:0,z:0});assert.deepEqual(zones[Object.keys(zones)[0]].map,genererNiveau(legacy.type,legacy.seed,1,legacy.niveaux).map);}
assert.equal(Object.keys(counts).length,7);
const site=lieux.sites.find(s=>donjonDuLieu(s)),ctx={day:12,placeId:'x',here:{id:'x'},sites:[site]};
const garde=collectDialogueFacts({...ctx,npc:{title:'Garde'}},'souterrains')[0];
const habitant=collectDialogueFacts({...ctx,npc:{title:'Habitant'}},'souterrains')[0];
assert.match(garde.detail,/dalles fissurées/);assert.doesNotMatch(habitant.detail,/dalles fissurées/);assert.match(garde.detail,/pas vérifié/);assert.equal(collectDialogueFacts({...ctx,sites:[],npc:{title:'Garde'}},'souterrains').length,0);

for(const id of Object.keys(MODULES_SOUTERRAINS)){
 const g=modeleSouterrain(id),b=new THREE.Box3().setFromObject(g);
 assert.ok(b.min.y>=-1e-6&&b.max.y>0);assert.ok(recetteSouterrain(id).length);for(const m of g.children){assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));m.geometry.dispose();m.material.dispose();}
}
const flags={},p={hp:10};assert.ok(traiterDanger(flags,'a','declenche',p,4));assert.equal(p.hp,6);assert.ok(!traiterDanger(flags,'a','declenche',p,4));assert.ok(traiterDanger(flags,'b','desarme'));assert.ok(!traiterDanger(JSON.parse(JSON.stringify(flags)),'b','declenche',p,4));assert.ok(traiterDanger(flags,'c','declenche',p,99));assert.equal(p.hp,1);
console.log({levels,sites,counts,features,dangers,modules:Object.keys(MODULES_SOUTERRAINS).length});

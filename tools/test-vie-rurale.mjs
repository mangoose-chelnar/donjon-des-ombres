import assert from 'node:assert/strict';
import {SITES_RURAUX} from '../src/sites-ruraux.js';
import {attribuerRaidRural,choisirCibleRurale,ruralRecord,visitePatrouille,horaireRural,reparerRuraux,etatRural} from '../src/sites-ruraux-vie.js';
import {TOITS} from '../src/sites-ruraux-recettes.js';
import {planLogisRural,zonesRurales,ruralInteriorBase,ruralInteriorId} from '../src/sites-ruraux-interieurs.js';
import {genererNiveau,distances} from '../src/donjons.js';
import {detourPatrouille} from '../src/populations.js';
import {raidsRurauxEtUrbains} from '../src/economie-province.js';
import {modeleRural} from '../src/sites-ruraux-modeles.js';
import {collectDialogueFacts} from '../src/dialogue-registre.js';
import '../src/dialogue-contenu.js';
import {DB} from '../src/registry.js';
import {pnjRural} from '../src/sites-ruraux.js';
import {createEconomy,validate} from '../src/economie.js';
const mine=SITES_RURAUX.find(s=>s.type==='mine'),farm=SITES_RURAUX.find(s=>s.type==='ferme'),parent={id:mine.parent,name:'Bourg',gx:mine.gx-1200,gz:mine.gz};
const sector=(x,z)=>({id:Math.hypot(x-mine.gx,z-mine.gz)<50?1:2});
const sim={day:1,events:[],pos:{},rural:{}};
let selected=null;for(let i=0;i<40&&!selected;i++)selected=choisirCibleRurale(sim,{type:'raid_reussi',jour:1,secteur:1,id:'h'+i,faction:'gobelins'},sector);assert.equal(selected?.id,mine.id);
const event={type:'raid_reussi',jour:1,secteur:1,id:'h1',faction:'gobelins',impact:3,rural:mine.id};
const region={nom:'Test',width:1,height:1,cell_m:1,terrain:['plain'],settlements:[{id:mine.parent,name:'Bourg',rank:3,x:0,y:0,pop:400,suitability:{ag:.5,fo:.4,ro:.2}}]};
const net={noeuds:[{id:mine.parent,agglomeration:mine.parent,position:[mine.gx,0,mine.gz]}],troncons:[]};
const eco=createEconomy(region,net);eco.lastRaidDay=0;sim.events.push(event);
const stock=eco.settlements[0].stock.grain;raidsRurauxEtUrbains(sim,eco,sector);
assert.ok(eco.settlements[0].stock.grain<stock);assert.equal(eco.events.filter(e=>e.type==='raid_abstrait').length,1);const after=JSON.stringify(eco);raidsRurauxEtUrbains(sim,eco,sector);assert.equal(JSON.stringify(eco),after);assert.deepEqual(validate(eco),[]);
assert.ok(ruralRecord(sim,mine.id).damage>.3);assert.equal(attribuerRaidRural(sim,event,sector).duplicate,true);
assert.ok(visitePatrouille(sim,mine.id,2,'P1'));assert.equal(visitePatrouille(sim,mine.id,2,'P1'),false);
DB.province.byId??={};DB.province.byId[mine.parent]=parent;const facts=collectDialogueFacts({day:3,hour:12,placeId:mine.parent,here:parent,npc:pnjRural(mine),sim:{...sim,day:3},economy:eco},'sites_ruraux');assert.ok(facts.some(f=>f.detail.includes('raid')&&f.detail.includes('guet')));
const old=ruralRecord(sim,mine.id).damage;reparerRuraux(sim,mine.parent,.015);assert.ok(ruralRecord(sim,mine.id).damage<old);assert.equal(JSON.parse(JSON.stringify(sim)).rural[mine.id].patrolDay,2);
assert.equal(horaireRural(mine,3*1440+2*60,null,parent).phase,'domicile');assert.equal(horaireRural(mine,3*1440+2*60,{damage:1},parent).phase,'refuge');assert.equal(etatRural({damage:1}),'abandonné');
const r=detourPatrouille({pts:[[mine.rx-100,mine.rz],[mine.rx,mine.rz],[mine.rx+100,mine.rz]],cum:[0,100,200],len:200},mine);assert.ok(r.len>200&&r.visit>100);assert.ok(Math.hypot(r.pts[2][0]-mine.gx,r.pts[2][1]-mine.gz)<17);
function connected(map){const g=map.map(r=>r.split(''));let entry;for(let z=0;z<g.length;z++)for(let x=0;x<g[z].length;x++)if('<+'.includes(g[z][x]))entry=[x,z];assert.ok(entry);const d=distances(g,entry);for(let z=0;z<g.length;z++)for(let x=0;x<g[z].length;x++)if(g[z][x]!=='#')assert.ok(d[z][x]>=0)}
for(const t of new Set(SITES_RURAUX.map(s=>s.type))){const s=SITES_RURAUX.find(s=>s.type===t),m=modeleRural(s,0,0,()=>0);assert.ok(m.doors.length);for(const d of m.doors)assert.ok(m.blocks.every(b=>Math.hypot(b.x-d.x,b.z-d.z)>b.r+.3));m.applyDamage(1);assert.ok(m.objects.some(o=>TOITS.includes(o.userData.ruralMat)&&!o.visible));m.applyDamage(0);assert.ok(m.objects.filter(o=>TOITS.includes(o.userData.ruralMat)).every(o=>o.visible));for(const ruin of [false,true]){const a=planLogisRural(s,'0',ruin);connected(a.map);assert.deepEqual(a,planLogisRural(s,'0',ruin))}}
for(let i=0;i<20;i++)for(const type of ['mine_active','galeries_rats','galeries_naines'])for(let n=1;n<=2;n++){const q=genererNiveau(type,i,n,2);connected(q.map);if(type!=='galeries_rats'){assert.equal(q.stats.occupants,0);assert.equal(q.chests.length,0);assert.equal(q.boss,null)}}
const meta={site:mine.id,door:'mine',exitTo:'bourg:x',exitPos:{x:1,z:2,yaw:3}},zones=zonesRurales(meta,sim,8*60,()=>parent),base=ruralInteriorBase(mine.id,'mine');assert.equal(Object.keys(zones).length,2);assert.equal(zones[ruralInteriorId(base)].links['-'].to,ruralInteriorId(base,2));assert.equal(zones[ruralInteriorId(base,2)].links['+'].to,ruralInteriorId(base));assert.equal(zones[ruralInteriorId(base)].exitTo,meta.exitTo);
console.log('Vie rurale : raid unique, ledger équilibré, réparation, ronde avec détour, horaires, sauvegarde et 120 plans de galerie accessibles.');

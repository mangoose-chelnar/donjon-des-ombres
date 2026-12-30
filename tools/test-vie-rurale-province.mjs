import assert from 'node:assert/strict';
import {DB,registerExtension} from '../src/registry.js';
import {initProvince} from '../src/province.js';
import {initRivers} from '../src/rivers.js';
import {initPopulations,daySteps,sectorAt,savePopulations,groupsNear} from '../src/populations.js';
import {economieEtapes,economieState,verifierEconomie} from '../src/economie-province.js';
import {SITES_RURAUX} from '../src/sites-ruraux.js';
import base from '../content/base.js';import places from '../content/stirland-localites.js';import rivers from '../content/stirland-rivieres.js';
registerExtension(base);initRivers(rivers);initProvince(places);
const sim=initPopulations(null,{learn:false});sim.day0=0;for(const f of economieEtapes())f();const eco=economieState(),site=SITES_RURAUX.find(s=>s.type==='ferme'),sec=sectorAt(site.gx,site.gz);
const a=daySteps(1,site.gx,site.gz,1440),b=economieEtapes();a[0]();b[0]();assert.equal(eco.lastRaidDay,0);
// Même ordre que la boucle réelle : le raid survient après l'étape économique initiale.
for(const f of a.slice(1))f();
sim.events.push({jour:sim.day,type:'raid_reussi',secteur:sec.id,id:'essai-rural',faction:'brigands',impact:3,rural:site.id});
const before=eco.events.filter(e=>e.type==='raid_abstrait').length;for(const f of b.slice(1))f();
assert.equal(eco.lastRaidDay,sim.day);assert.ok(sim.rural[site.id].damage>0);assert.ok(eco.events.filter(e=>e.type==='raid_abstrait').length>before);assert.deepEqual(verifierEconomie(),[]);
const snapshot=JSON.parse(savePopulations());assert.equal(snapshot.rural[site.id].damage,sim.rural[site.id].damage);assert.ok(groupsNear(site.gx,site.gz,520,1440).every(p=>Math.hypot(p.gx-site.gx,p.gz-site.gz)<=520));
console.log(JSON.stringify({jour:sim.day,sites:SITES_RURAUX.length,marches:eco.settlements.length,degat:sim.rural[site.id].damage,patrouilles:sim.patrols.length,ledger:verifierEconomie()},null,2))

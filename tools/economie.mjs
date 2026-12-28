import { registerExtension, DB } from '../src/registry.js';
import { initRivers } from '../src/rivers.js';
import { initProvince } from '../src/province.js';
import { initPopulations, advanceTo, resetPopulations, savePopulations } from '../src/populations.js';
import { actualiserEconomie, verifierEconomie, economieReport, offreRation, acheterRation } from '../src/economie-province.js';
import { save, load, tick, validate, setRoad, applyRaid, rationOffer } from '../src/economie.js';
import assert from 'node:assert/strict';
initRivers((await import('../content/stirland-rivieres.js')).default);
registerExtension((await import('../content/base.js')).default);
initProvince((await import('../content/stirland-localites.js')).default);
const wb=DB.province.list.find(p=>p.id==='wurtbad')??DB.province.list[0],p=initPopulations(null,{learn:false}),start=actualiserEconomie(),days=Number(process.argv[2])||30;
advanceTo(0,wb.gx,wb.gz);
let t0=performance.now();
for(let d=1;d<=days;d++){advanceTo(d,wb.gx,wb.gz);actualiserEconomie();assert.deepEqual(verifierEconomie(),[]);if(d%30===0)console.log('Jour',d,JSON.stringify(economieReport(wb.id)))}
const elapsed=performance.now()-t0, offer=offreRation(wb.id,4);if(offer?.good){assert.ok(acheterRation(wb.id,offer.price));assert.deepEqual(verifierEconomie(),[])}
const copy=load(save(start));const next=load(save(start));tick(copy,1);tick(next,1);assert.equal(save(copy),save(next));assert.deepEqual(validate(copy),[]);
const normal=load(save(start)),crise=load(save(start)),town=crise.settlements.find(t=>t.id===wb.id);
for(const edge of crise.edges.filter(e=>e.a===town.node||e.b===town.node))setRoad(crise,edge.id,{risk:.9,closedDays:14});
applyRaid(crise,town.id,.65);
tick(normal,14);tick(crise,14);assert.deepEqual(validate(crise),[]);assert.deepEqual(validate(normal),[]);
const control=normal.settlements.find(t=>t.id===wb.id),comparison={ville:town.nom,prixNormal:control.prix.pain,prixCrise:town.prix.pain,couvertureNormale:control.foodCoverage,couvertureCrise:town.foodCoverage,convoisBloques:crise.counters.convoi_bloque||0,degats:town.damage};
const stored=savePopulations();const snapshot=save(start);resetPopulations();const reopened=initPopulations(stored,{learn:false});assert.equal(save(reopened.economie),snapshot);
console.log(JSON.stringify({crise:comparison,jours:days,localites:start.settlements.length,population:start.settlements.reduce((n,t)=>n+t.pop,0),routes:start.edges.length,livraisons:start.counters.livraison||0,convois:start.convoys.length,penuries:start.history.at(-1).localitesEnPenurie,couverture:start.history.at(-1).couverture,msParJour:elapsed/days,octets:save(start).length,verifie:true,restauration:true},null,2));

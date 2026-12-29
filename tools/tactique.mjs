import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {creerGrille,libre,chemin,slotsEngagement,mouvementSepare,rayonUnite} from '../src/terrain-tactique.js';
import {VueTactique} from '../src/vue-tactique.js';
import {DB,registerExtension} from '../src/registry.js';
import {initRivers} from '../src/rivers.js';
import {initProvince,layoutOf} from '../src/province.js';
import {height} from '../src/terrain.js';
const flat={heightAt:()=>0,solidAt:(x,z)=>Math.abs(x)<.5&&Math.abs(z)>3,group:new THREE.Group()};
const g=creerGrille(flat,{x:0,z:0});
assert.equal(g.n,200);assert.equal(g.ready,false);assert.equal(g.advance(5),false);while(!g.advance(20)){}
let route=chemin(g,{x:-10,z:10},{x:10,z:10},{radius:.48});
assert.ok(route?.length>=40);assert.ok(route.some(p=>Math.abs(p.x)<1&&Math.abs(p.z)<3));assert.ok(route.every(p=>libre(g,g.index(p.x,p.z),.48)));
const closed=creerGrille({...flat,solidAt:x=>Math.abs(x)<.5},{x:0,z:0},{size:30});
while(!closed.advance(30)){}assert.equal(chemin(closed,{x:-8,z:0},{x:8,z:0}),null);
const steep=creerGrille({...flat,solidAt:()=>false,heightAt:x=>x>0?5:0},{x:0,z:0},{size:20});while(!steep.advance(30)){}assert.ok(steep.flags.some(f=>f&2));
let door=true;const dynamic=creerGrille({...flat,solidAt:(x,z)=>door&&Math.abs(x)<.7&&Math.abs(z)<2},{x:0,z:0},{size:20});while(!dynamic.advance(30)){}assert.equal(libre(dynamic,dynamic.index(.1,.1)),false);door=false;dynamic.refresh(0,0,3);assert.equal(libre(dynamic,dynamic.index(.1,.1)),true);
const units=Array.from({length:24},(_,i)=>({id:i,def:{h:1.8},state:'chase',x:15*Math.cos(i*Math.PI/12),z:15*Math.sin(i*Math.PI/12)})),centre={x:0,z:0};
const slots=slotsEngagement(units,centre);assert.equal(slots.size,24);assert.equal([...slots.values()].filter(s=>s.attack).length,6);
for(let f=0;f<600;f++)for(const u of units){let q=slots.get(u.id),dx=q.x-u.x,dz=q.z-u.z,l=Math.hypot(dx,dz);if(l>.03)mouvementSepare(u,dx/l*Math.min(l,.12),dz/l*Math.min(l,.12),units,centre,()=>false)}
let minGap=Infinity;for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){let a=units[i],b=units[j],gap=Math.hypot(a.x-b.x,a.z-b.z)-rayonUnite(a)-rayonUnite(b);minGap=Math.min(minGap,gap)}assert.ok(minGap>.07);
const overlap=[{id:1,x:4,z:4,def:{h:1.8}},{id:2,x:4,z:4,def:{h:1.8}}];for(let i=0;i<12;i++)mouvementSepare(overlap[0],.1,0,overlap,centre,()=>false);assert.ok(Math.hypot(overlap[0].x-overlap[1].x,overlap[0].z-overlap[1].z)>rayonUnite(overlap[0])+rayonUnite(overlap[1]));
const view=new VueTactique();view.bind({clientWidth:1000,clientHeight:800});assert.ok(view.toggle(flat,centre));assert.equal(view.paused,true);for(let i=0;i<400&&!view.grid.ready;i++)view.update(flat,centre,0);assert.ok(view.grid.ready);assert.ok(view.camera.isOrthographicCamera);let hit=view.rayGround(0,0);assert.ok(hit&&Math.hypot(hit.x,hit.z)<.02);assert.ok(view.setPath({x:-10,z:10},{x:10,z:10}));assert.ok(view.routeLine);assert.ok(view.overlay);view.update({...flat},centre,0);assert.equal(view.active,false);assert.equal(flat.group.children.length,0);
initRivers((await import('../content/stirland-rivieres.js')).default);registerExtension((await import('../content/base.js')).default);initProvince((await import('../content/stirland-localites.js')).default);
const town=DB.province.list.find(p=>p.id==='leicheberg')??DB.province.list.find(p=>p.type==='hamlet')??DB.province.list[0],cfg=layoutOf(town);
const zone={heightAt:(x,z)=>height(town.gx+x,town.gz+z,[town]),solidAt:(x,z)=>cfg.buildings.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2)};
const t=performance.now(),real=creerGrille(zone,cfg.start);while(!real.advance(20)){}const ms=Math.round(performance.now()-t);
assert.equal(real.n,200);assert.ok(real.flags.some(f=>f&1));assert.ok(real.flags.some(f=>!(f&3)));
console.log(JSON.stringify({cases:40000,pasMetres:.5,parcoursPoints:route.length,murFerme:true,pente:true,porteActualisee:true,ennemis:units.length,premiereLigne:6,ecartMinimalMetres:+minGap.toFixed(3),superpositionInitialeCorrigee:true,cameraOrthographique:true,rayonClic:true,nettoyageScene:true,terrainProvince:{lieu:town.name,batiments:cfg.buildings.length,casesSolides:real.flags.filter(f=>f&1).length,ms,adaptateurSansWebGL:true}},null,2));

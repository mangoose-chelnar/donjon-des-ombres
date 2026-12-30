import assert from 'node:assert/strict';
import { ARCANA, TRADITIONS, STUDIES, extraSpells } from '../src/magie-catalogue.js';
import { validTarget, targetsAround, runEffects, addStatus, speedFactor, tickStatuses, statusPower } from '../src/magie-effets.js';
import { SPELLS, HEROES, ITEMS } from '../src/data.js';
import * as Game from '../src/game.js';
const {G}=Game;
let tested=0;
for(const [id,s] of Object.entries(ARCANA)){
  assert.equal(SPELLS[id],s);assert.ok(TRADITIONS[s.tradition]);
  assert.ok(s.cercle>=0&&s.cercle<=4&&s.cost>0&&s.desc);
  if(s.cercle)assert.equal(ITEMS['grimoire_'+id].spell,id);
  const c={hp:40},m={hp:100,def:{}}, buffs={};let effects=0;
  runEffects(s.effects,c,s.effects.some(e=>e.type==='heal'||e.type==='buff')?c:m,{
    roll:(a,b)=>Math.round((a+b)/2),bonus:2,hit:(target,n)=>{target.hp-=n;effects++},
    heal:(target,n)=>{target.hp+=n;effects++},buff:(k,d)=>{buffs[k]=d;effects++}
  });
  assert.ok(effects||m.rout||Object.keys(m.arcStatus||{}).length,id+' sans effet');
  tested++;
}
const m={x:3,z:4,hp:100,def:{}},p={x:0,z:0};
assert.equal(validTarget(p,m,5,()=>true),true);
assert.equal(validTarget(p,m,4.99,()=>true),false);
assert.equal(validTarget(p,m,9,()=>false),false);
assert.equal(targetsAround([m,{x:2,z:0,def:{prey:true}},{x:7,z:0,def:{}}],p,5,()=>true).length,1);
addStatus(m,{type:'slow',power:.5,duration:3},0);assert.equal(speedFactor(m),.5);
addStatus(m,{type:'root',power:1,duration:1},0);assert.equal(speedFactor(m),0);
addStatus(m,{type:'dot',power:3,duration:3},0);
let dot=0;tickStatuses(m,1,(_,n)=>dot+=n);assert.equal(speedFactor(m),.5);
tickStatuses(m,2,(_,n)=>dot+=n);assert.equal(dot,9);assert.equal(speedFactor(m),1);
assert.equal(addStatus({def:{boss:true}},{type:'root',power:1,duration:3},0),false);
assert.equal(addStatus({def:{undead:true}},{type:'fear',power:1,duration:3},0),false);
addStatus(m,{type:'blind',power:20,duration:2},0);assert.equal(statusPower(m,'blind'),20);
tickStatuses(m,2,()=>{});assert.equal(statusPower(m,'blind'),0);
// Vrai registre, inventaire et cast() sans WebGL : soins, mana, verrou de cercle, choix d'études.
G.party=structuredClone(HEROES).map(h=>({...h,level:5,degreAcquis:2,xp:0,rec:0,hp:2,mp:30})); // le cercle ne vient plus du niveau : formation acquise au deuxième cercle
G.zone={heightAt:()=>0,solidAt:()=>false};G.paused=false;
const priest=G.party.findIndex(c=>c.cls==='pretresse'),mage=G.party.findIndex(c=>c.cls==='sorcier');
const gr='grimoire_arc_guerison_1',sid=ITEMS[gr].spell;
G.bag=[gr];Game.useItem(0,priest);assert.equal(G.bag.length,0);assert.ok(Game.spellsOf(G.party[priest]).includes(sid));
const mana=G.party[priest].mp;assert.equal(Game.cast(priest,sid),true);assert.ok(G.party.some(c=>c.hp>2));assert.equal(G.party[priest].mp,mana-SPELLS[sid].cost);
assert.equal(Game.cast(priest,sid),false); // récupération
G.party[priest].rec=0;G.party[priest].mp=0;assert.equal(Game.cast(priest,sid),false);
G.party[priest].mp=30;assert.equal(Game.cast(priest,'arc_necro_1'),false);
assert.ok(Game.magicStudies(G.party[mage]).length>10);assert.equal(Game.chooseMagicStudy(mage,'glace'),true);
assert.ok(Game.allowedSpells(G.party[mage]).includes('arc_glace_1'));assert.equal(Game.chooseMagicStudy(mage,'terre'),false);
G.bag=['grimoire_arc_glace_1'];Game.useItem(0,mage);assert.ok(Game.spellsOf(G.party[mage]).includes('arc_glace_1'));
assert.ok(!Game.allowedSpells(G.party[mage]).includes('arc_necro_1'));
assert.ok(Game.magicShopStock([], 'general').includes('grimoire_arc_glace_2'));
G.bag=['grimoire_arc_glace_3'];Game.useItem(0,mage);assert.ok(!Game.spellsOf(G.party[mage]).includes('arc_glace_3'));
const victim={x:100,z:0,def:{},hp:50};G.monsters=[victim];
const before=G.party[mage].mp;assert.equal(Game.cast(mage,'arc_glace_1',victim),false);assert.equal(G.party[mage].mp,before);
victim.x=8;G.zone.solidAt=()=>true;assert.equal(Game.cast(mage,'arc_glace_1',victim),false);assert.equal(G.party[mage].mp,before);
const available=new Set(G.party.flatMap(Game.allowedSpells).filter(id=>ARCANA[id]));
console.log(JSON.stringify({nouveaux:tested,total:Object.keys(SPELLS).length,traditions:Object.keys(TRADITIONS).length,etudes:STUDIES.length,accessiblesAvecEtude:available.size,effets:'OK',vraiCastSoin:'OK',grimoire:'OK',mana:'OK',choix:'OK',cercles:'OK'},null,2));

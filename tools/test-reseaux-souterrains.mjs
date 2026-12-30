import assert from 'node:assert/strict';
import {RESEAUX,construireReseau,liensDuSite,marqueSite,marqueBout,zoneReseau,zoneDuReseau,raccorderDonjon,entrerReseau,quitterReseau,occupationReseau} from '../src/reseaux-souterrains.js';
import {LIEUX,lieuRemarquable} from '../src/lieux-remarquables.js';
import {descriptionSouterrain,donjonDuLieu,zonesDuDonjon,distances,idDonjon} from '../src/donjons.js';
import {DB,registerExtension} from '../src/registry.js';
import base from '../content/base.js';
import '../src/dialogue-contenu.js';
import {collectDialogueFacts} from '../src/dialogue-registre.js';
registerExtension(base);
assert.deepEqual(RESEAUX,construireReseau([...LIEUX].reverse()));assert.equal(new Set(RESEAUX.map(e=>e.id)).size,RESEAUX.length);
const sites=new Set(RESEAUX.flatMap(e=>[e.a,e.b]));
const check=(g,entry)=>{const a=g.map(r=>r.split('')),y=a.findIndex(r=>r.includes(entry)),x=a[y].indexOf(entry),d=distances(a,[x,y]);for(let y=0;y<a.length;y++)for(let x=0;x<a[y].length;x++)if(a[y][x]!=='#')assert.ok(d[y][x]>=0);};
for(const id of sites){
 const s=lieuRemarquable(id);assert.ok(liensDuSite(id).length<=2);
 for(const d of [descriptionSouterrain(s),donjonDuLieu(s)]){
  const before=zonesDuDonjon(id,d,'surface',{x:0,z:0},s.proche),after=raccorderDonjon(zonesDuDonjon(id,d,'surface',{x:0,z:0},s.proche),id,d);
  for(const key in after){const a=after[key],b=before[key];for(let y=0;y<a.map.length;y++)for(let x=0;x<a.map[y].length;x++)if(a.map[y][x]!==b.map[y][x]){assert.equal(b.map[y][x],'.');assert.match(a.map[y][x],/^[01]$/);}check(a.map,key.endsWith(':1')?'<':'+');}
  const final=after[idDonjon(id,d.niveaux)];
  for(const e of liensDuSite(id)){const ch=marqueSite(e,id),link=final.links[ch];assert.equal(link.to,zoneReseau(e));assert.equal(link.link,marqueBout(e,id));assert.equal(final.map.join('').split(ch).length,2);}
 }
}
for(const e of RESEAUX){const z=zoneDuReseau(e);assert.ok(e.km>0&&e.minutes>0);check(z.map,'0');assert.ok(z.links['0']&&z.links['1']);for(const m of Object.values(z.letters))assert.ok(DB.monsters[m],m);
 const flags={};entrerReseau(flags,e,e.a);assert.equal(quitterReseau(flags,e,e.a),0);entrerReseau(flags,e,e.a);const f=JSON.parse(JSON.stringify(flags));assert.equal(quitterReseau(f,e,e.b),e.minutes);assert.equal(f.reseauxSouterrains[e.id].traverse,1);assert.equal(quitterReseau(f,e,e.b),0);
 const o=occupationReseau(e,f);assert.equal(o.vivants,6);f.dead={};z.map.forEach((row,y)=>[...row].forEach((ch,x)=>{if(z.letters[ch])f.dead[zoneReseau(e)+':'+x+','+y]=1;}));assert.equal(occupationReseau(e,f).faction,'libre');
}
const known=lieuRemarquable(RESEAUX[0].a),ctx={day:12,placeId:'x',here:{id:'x'},sites:[known]};
const fact=collectDialogueFacts({...ctx,npc:{title:'Garde'}},'souterrains')[0];assert.match(fact.detail,/au-delà des caveaux/);assert.doesNotMatch(fact.detail,/rs-/);assert.doesNotMatch(collectDialogueFacts({...ctx,npc:{title:'Habitant'}},'souterrains')[0].detail,/au-delà des caveaux/);assert.equal(collectDialogueFacts({...ctx,sites:[],npc:{title:'Garde'}},'souterrains').length,0);
console.log({liens:RESEAUX.length,sites:sites.size,garnisons:RESEAUX.length*6,anciennesEtNouvelles:sites.size*2});

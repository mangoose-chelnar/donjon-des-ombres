import assert from 'node:assert/strict';
import {LIEUX,infoLieu} from '../src/lieux-remarquables.js';
import {architectureNaine,SITES_NAINS,MODULES_NAINS,FAMILLES_NAINES,assemblageNain} from '../src/architecture-naine-recettes.js';
import {planNaine,reliefNain,empriseNaine,piecesNaine} from '../src/architecture-naine.js';
import {modeleNaine} from '../src/architecture-naine-modeles.js';
import {height,biomeAt,planArchitectureNaine} from '../src/terrain.js';
import {descriptionSouterrain} from '../src/donjons.js';
import {RESEAUX} from '../src/reseaux-souterrains.js';
const sites=LIEUX.filter(architectureNaine),counts={},sample=[];
assert.equal(sites.length,Object.keys(SITES_NAINS).length);
let geometries=0,blocks=0,access=0;
for(const s of sites){
 const p=planArchitectureNaine(s),f=architectureNaine(s),raw=(x,z)=>height(x,z,[]),H=(x,z)=>reliefNain(p,x,z,raw(x,z));
 counts[p.type]=(counts[p.type]||0)+1;
 assert.ok(infoLieu(s).nom.includes('nain'));assert.ok(p.type==='surface'||biomeAt(s.gx,s.gz).mount>.22);
 for(const m of p.assemblage)assert.ok(MODULES_NAINS[m.id]);
 const model=modeleNaine(p,0,0,H);geometries+=model.objects.length;blocks+=model.blocks.length;
 // clearance of central route from trail to threshold, including collision radius of party.
 const free=(x,z,r=.65)=>!model.blocks.some(b=>Math.hypot(x-b.x,z-b.z)<b.r+r);
 for(let v=p.approche;v<= (p.type==='vigie'?-2:2.6);v+=.5){const [x,z]=p.world(0,v);assert.ok(free(x,z),s.id+' blocked '+v);if(v>p.approche){const prev=p.world(0,v-.5);assert.ok(Math.abs(H(x,z)-H(...prev))<=.16,s.id+' steep '+v);}access++;}
 if(descriptionSouterrain(s)){assert.ok(free(...p.entree),s.id+' seuil');assert.ok(free(...p.retour),s.id+' retour');assert.ok(RESEAUX.some(e=>e.a===s.id||e.b===s.id),s.id+' disconnected');}
 assert.ok(empriseNaine(p,...p.borne));assert.ok(!empriseNaine(p,...p.world(100,0)));
 for(const mesh of model.objects){const a=mesh.geometry.attributes.position.array;assert.ok(a.every(Number.isFinite));mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;assert.ok(b.max.y-b.min.y>0);mesh.geometry.dispose();}
 sample.push({id:s.id,type:p.type,penteNaturelle:+p.slope.toFixed(2),altitude:Math.round(p.base),penteRampe:+((p.base-p.hFront)/(p.front-p.approche)).toFixed(2)});
}
assert.equal(counts.forteresse,3);
assert.equal(RESEAUX.length,73);assert.equal(LIEUX.length,300);
console.log(JSON.stringify({sites:sites.length,counts,modules:Object.keys(MODULES_NAINS).length,geometries,blocks,access,sample},null,2));
const {collectDialogueFacts}=await import('../src/dialogue-registre.js');await import('../src/dialogue-contenu.js');
const s=sites.find(s=>architectureNaine(s).type==='forteresse');
const known=collectDialogueFacts({day:1,placeId:'voisin',here:{gx:s.gx+1500,gz:s.gz},sites:[s],npc:{role:'guard'}},'lieux');
assert.ok(known.some(f=>f.detail.includes('pierre naine')));
assert.ok(!collectDialogueFacts({day:1,placeId:'lointain',here:{gx:0,gz:0},sites:[],npc:{}},'lieux').some(f=>f.detail.includes('pierre naine')));
console.log('Dialogue local : architecture visible, aucun secret révélé.');

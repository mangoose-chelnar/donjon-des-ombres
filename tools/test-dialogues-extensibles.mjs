import assert from 'node:assert/strict';
import { DB, registerExtension } from '../src/registry.js';
import { TOPICS, topicOf, skillFor, profession, topicsFor, stateOf, begin, answer, availableFact, getMemory } from '../src/dialogues.js';
import { registerDialoguePack, dialoguePacks, collectDialogueFacts, dialogueErrors } from '../src/dialogue-registre.js';
import { makeDialogueContext } from '../src/dialogue-province.js';
const installed=dialoguePacks();
assert.equal(installed.length,13); // + politique (lot 2), + bêtes et convois (transports), + découvertes de la compagnie (Compétences et aventure V1), + enquêtes (B06)
assert.equal(Object.keys(TOPICS).length,33);assert.equal(topicOf('acheter un cheval'),'montures'); // + montures (transports), + signalements (découvertes)
assert.equal(topicOf('prix des outils'),'artisanat');assert.equal(topicOf('passage en bateau'),'navigation');
assert.equal(topicOf('souvenir'),'relation');assert.equal(topicOf('prix du pain'),'commerce');
assert.equal(profession({title:'Apothicaire'}),'herboriste');
assert.ok(skillFor({title:'Cartographe'},'relief')>.9);
assert.ok(skillFor({title:'Batelier'},'navigation')>skillFor({title:'Fermier'},'navigation'));
assert.equal(topicOf('comment combattent les ennemis'),'tactiques');
assert.ok(skillFor({title:'Garde'},'tactiques')>skillFor({title:'Fermier'},'tactiques'));
assert.equal(collectDialogueFacts({day:3,placeId:'x',threat:{faction:'gobelins',level:.8}},'tactiques').length,1);
assert.match(collectDialogueFacts({day:3,placeId:'x',threat:{faction:'gobelins',level:.8}},'tactiques')[0].detail,/chef/);
assert.equal(collectDialogueFacts({day:3,placeId:'x',threat:{faction:'gobelins',level:.1}},'tactiques').length,0);
const stranger={id:'a',title:'Garde',name:'A'},expert={id:'b',title:'Maître verrier',role:'verrier',name:'B'};
let calls=0;
registerExtension({id:'verrerie_test',dialogue:{
 topics:{verrerie:{label:'Verrerie',words:'verrerie verre vitrail',aliases:['souffler le verre'],knowledge:'commerce',skills:{garde:.05,habitant:.1}}},
 profiles:[{id:'verrier',match:['verrier'],skills:{verrerie:1,commerce:.9}}],
 providers:[{id:'atelier',topics:['verrerie'],read:c=>{calls++;return [{key:'four',topic:'verrerie',detail:'Le four est en service.',short:'Le four fonctionne.',quality:1,ttl:3}];}}]
}});
assert.equal(DB.extensions.at(-1).id,'verrerie_test');assert.equal(profession(expert),'verrier');assert.equal(topicOf('souffler le verre'),'verrerie');
const b={day:12,hour:11,placeId:'x',placeName:'Test',facts:[]};
assert.equal(collectDialogueFacts(b,'quotidien').length,0);assert.equal(calls,0);
const facts=collectDialogueFacts(b,'verrerie');assert.equal(calls,1);assert.equal(facts.length,1);assert.match(facts[0].id,/verrerie_test:atelier:x:four/);
assert.equal(collectDialogueFacts(b,'rumeurs').some(f=>f.topic==='verrerie'),false);assert.equal(calls,1);
const s=stateOf({}),ctx={...b,facts};begin(s,expert,ctx);begin(s,stranger,ctx);
assert.ok(topicsFor(expert).some(([id])=>id==='verrerie'));assert.ok(!topicsFor(stranger).some(([id])=>id==='verrerie'));
assert.ok(availableFact(getMemory(s,expert,ctx).m,expert,ctx,'verrerie'));assert.equal(answer(s,stranger,ctx,'verrerie').action,'ignorance');
assert.throws(()=>registerDialoguePack({id:'duplicate',topics:{verrerie:{label:'Autre',words:'verre'}}}));
assert.throws(()=>registerDialoguePack({id:'invalid',topics:{temporary:{label:'Temp',words:'temp'}},providers:[{id:'error',topics:['missing'],read:()=>[]}]}));
assert.ok(!TOPICS.temporary);assert.ok(!dialoguePacks().some(p=>p.id==='invalid'));
registerDialoguePack({id:'defect',providers:[{id:'bad',topics:['verrerie'],read:()=>{throw Error('défaut simulé');}}]});
assert.equal(collectDialogueFacts(b,'verrerie').length,1);assert.ok(dialogueErrors().some(e=>e.includes('défaut simulé')));
registerDialoguePack({id:'bad_data',providers:[{id:'bad',topics:['verrerie'],read:()=>[{key:'future',topic:'verrerie',detail:'avenir',short:'avenir',day:999}]}]});
assert.equal(collectDialogueFacts(b,'verrerie').length,1);
const integration=makeDialogueContext({time:12*1440+600,zone:{id:'test'}},{here:()=>null},expert,'verrerie');
assert.ok(integration.facts.some(f=>f.topic==='verrerie'));
console.log(JSON.stringify({packs:installed.map(p=>p.id),sujetsAvantExtension:29,extensionSansModifierMoteur:true,profilSupplementaire:true,lectureParesseuse:true,validationAtomique:true,panneIsolee:true,futurRejete:true},null,2));

const {checkEvolution}=await import('./verifier-dialogues.mjs');
assert.throws(()=>checkEvolution(['src/terrain.js']),/compléter/);
assert.throws(()=>checkEvolution(['src/terrain.js','docs/dialogues-evolutions.md'],'+Divers changements'),/justification/);
checkEvolution(['src/terrain.js','docs/dialogues-evolutions.md'],'+Aucun impact dialogue : correction purement visuelle.');
checkEvolution(['src/terrain.js','src/dialogue-contenu.js','docs/dialogues-evolutions.md']);
checkEvolution(['docs/terrain.md']);
console.log('Contrat des évolutions vérifié (cas valides et refusés).');

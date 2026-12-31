import assert from 'node:assert/strict';
import { choixDialogue, pageDialogue, MAX_CHOIX, TAILLE_PAGE } from '../src/dialogue-choix.js';
import { topicsFor, npcKey } from '../src/dialogues.js';
import { registerDialoguePack } from '../src/dialogue-registre.js';
import '../src/dialogue-contenu.js';
import { DB } from '../src/registry.js';
import { G } from '../src/game.js';
import { initUI } from '../src/ui.js';

const npc=(title,extra={})=>({name:'PNJ '+title,title,role:'villager',id:'essai:'+title,...extra});
const mem={visits:1,affinity:0,asked:{},knowledge:[]},ctx={day:12,placeId:'x',placeName:'Essai',shortage:false};
const ids=m=>m.suggested.map(t=>t.id);
const cases=[['Garde','securite'],['Fermière','nature'],['Marchand','commerce'],['Aubergiste','rumeurs'],['Forgeron','artisanat'],['Batelier','navigation'],['Prêtre','religion']];
for(const [title,topic] of cases){
 const n=npc(title),menu=choixDialogue(n,mem,ctx);
 assert.equal(menu.suggested.length,MAX_CHOIX,title);
 assert.ok(ids(menu).includes(topic),title);
 assert.ok(ids(menu).includes('quotidien'),title);
 const old=topicsFor(n,mem).map(([id])=>id).sort(), grouped=menu.groups.flatMap(g=>g.topics.map(t=>t.id)).sort();
 assert.deepEqual(grouped,old,'Les sujets de '+title+' restent consultables');
}
assert.ok(ids(choixDialogue(npc('PNJ',{fonction:'postillon'}),mem,ctx)).includes('diligence'));
assert.ok(ids(choixDialogue(npc('PNJ',{fonction:'herboriste'}),mem,ctx)).includes('nature'));
assert.ok(ids(choixDialogue(npc('PNJ',{fonction:'garde'}),mem,ctx)).includes('securite'));
const kid=npc('Fillette',{age:'enfant',metier:'Garde'});
assert.deepEqual(ids(choixDialogue(kid,mem,ctx)),['quotidien','famille','metier']);
assert.ok(choixDialogue(kid,mem,{...ctx,shortage:true}).groups.flatMap(g=>g.topics).every(t=>['quotidien','famille','metier','relation'].includes(t.id)));
const farmer=npc('Fermière');
assert.equal(ids(choixDialogue(farmer,mem,{...ctx,shortage:true}))[0],'aide');
assert.ok(!ids(choixDialogue(farmer,mem,ctx)).includes('aide'));
assert.equal(ids(choixDialogue(farmer,{...mem,asked:{aide:10},task:{status:'active',until:14}},ctx,{lastTopic:'aide'}))[0],'aide');
assert.ok(!ids(choixDialogue(farmer,{...mem,task:{status:'active',until:11}},ctx)).includes('aide'));
assert.ok(!ids(choixDialogue(npc('Garde'),mem,{...ctx,shortage:true})).includes('aide'));
assert.ok(!ids(choixDialogue(farmer,{...mem,asked:{quotidien:1}},ctx,{lastTopic:'quotidien'})).includes('quotidien'));
assert.ok(ids(choixDialogue(npc('Postillon'),mem,{...ctx,services:{relais:true}})).includes('diligence'));
assert.equal(choixDialogue(farmer,mem,ctx,{limit:2}).suggested.length,2);
assert.equal(choixDialogue(farmer,mem,ctx,{limit:0}).suggested.length,0);
assert.ok(!ids(choixDialogue(farmer,mem,{...ctx,shortage:true},{exclude:['aide']})).includes('aide'));
const before=JSON.stringify({mem,ctx,farmer});
choixDialogue(farmer,mem,ctx);
assert.equal(JSON.stringify({mem,ctx,farmer}),before,'Le classement n’écrit pas dans la mémoire');

// Extension future : pas de nouvelle liste interminable, ni d'appel à ses fournisseurs.
let reads=0;
const extra=Object.fromEntries(Array.from({length:15},(_,i)=>['choixtest'+i,{label:'Sujet de test '+i,words:'choixtest'+i,knowledge:'nature',skills:{paysan:.85}}]));
registerDialoguePack({id:'choixtest',topics:extra,providers:[{id:'lecture',topics:Object.keys(extra),read:()=>{reads++;return [];}}]});
const menu=choixDialogue(farmer,mem,ctx),group=menu.groups.find(g=>g.id==='voyage'),recovered=[];
for(let i=0;i<pageDialogue(group).pages;i++){const page=pageDialogue(group,i);assert.ok(page.topics.length<=TAILLE_PAGE);recovered.push(...page.topics.map(t=>t.id));}
assert.deepEqual(recovered,group.topics.map(t=>t.id));
assert.equal(reads,0);
assert.ok(ids(menu).length<=MAX_CHOIX);

// Test du câblage UI réel avec un DOM minimal (pas un test de rendu WebGL).
const nodes=new Map();
class Element {
 constructor(id){this.id=id;this.handlers={};this.innerHTML='';this.hidden=false;this.children=[];this.dataset={};}
 addEventListener(n,f){this.handlers[n]=f;}
 append(o){this.children.push(o);}
 appendChild(o){this.append(o);}
 querySelector(){return null;}
 focus(){}
}
const el=id=>{if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id);};
globalThis.document={getElementById:el,createElement:n=>new Element(n),exitPointerLock(){}};
globalThis.localStorage={getItem:()=>null,setItem(){}};
initUI();G.started=true;G.time=12*1440+8*60;G.flags={};G.zone=null;
const panel=el('panel'), html=()=>panel.innerHTML;
const click=(a,v)=>panel.handlers.click({target:{closest:()=>({dataset:{a,v}})}});
const countTopics=()=>[...html().matchAll(/data-a="dialogueTopic"/g)].length;
const guard=npc('Garde');
G.ui.dialogue(guard);
assert.equal(countTopics(),4);assert.ok(!html().includes('id="dialogue-keyword"'));
assert.match(html(),/Le coin est-il sûr/);
assert.match(html(),/Autres sujets/);
assert.equal((html().match(/data-a="close"/g)||[]).length,1);
assert.equal(G.ui.key('tab',{}),false);
click('dialogueMenu','categories');assert.equal(countTopics(),0);assert.match(html(),/Vie quotidienne/);
click('dialogueMenu','g:danger');assert.ok(countTopics()<=TAILLE_PAGE);assert.match(html(),/Garnison/iu);
click('dialogueMenu','keyword');assert.match(html(),/id="dialogue-keyword"/);
panel.handlers.submit({target:{id:'dialogue-keyword',elements:{mot:{value:'quotidien'}}},preventDefault(){}});
assert.match(html(),/class="say"/);
const m=G.flags.dialogues.npcs[npcKey(guard,'inconnu',12)];
assert.equal(m.asked.quotidien,1);assert.ok(countTopics()<=4);assert.ok(!html().includes('id="dialogue-keyword"'));
G.ui.closePanel();
assert.equal(panel.hidden,true);
G.ui.dialogue(farmer);
const mFarmer=G.flags.dialogues.npcs[npcKey(farmer,'inconnu',12)];
mFarmer.task={status:'active',until:14,type:'ration'};
click('dialogueTopic','aide');
assert.match(html(),/Donner une ration/);assert.doesNotMatch(html(),/data-a="dialogueTopic" data-v="aide"/);
G.ui.closePanel();

let called=0;
const scripted=npc('Aubergiste',{id:'scripted',role:'merchant'});
DB.npcs.scripted={talk:()=>({text:'Bienvenue',options:[{label:'Service écrit',go:()=>{called++;return {text:'Sous-conversation',options:[{label:'Suite écrite',go:()=>{called++;return {text:'Terminé'};}}]};}}]})};
G.ui.dialogue(scripted);
assert.match(html(),/Service écrit/);assert.equal(countTopics(),3);
click('opt','0');assert.equal(called,1);assert.match(html(),/Suite écrite/);
click('dialogueTopic','quotidien');assert.match(html(),/Relire/);assert.match(html(),/Suite écrite/);assert.equal(countTopics(),3);
click('dialogueReturn');assert.match(html(),/Sous-conversation/);assert.match(html(),/Suite écrite/);
click('opt','0');assert.equal(called,2);assert.match(html(),/Terminé/);
G.ui.closePanel();
// Relances : après une réponse qui apprend quelque chose, la suite passe en tête avec sa question ; rien après un refus
const auberge=npc('Aubergiste'),apres=choixDialogue(auberge,{...mem,asked:{rumeurs:1}},ctx,{lastTopic:'rumeurs',lastAction:'rumeur'});
assert.ok(['orientation','lieux','securite'].includes(apres.suggested[0].id),'une relance de la rumeur vient en premier');
assert.ok(apres.suggested.some(t=>/de quel côté|vous le connaissez|inquiéter/.test(t.label)),'la relance est posée comme une question de suite');
const refus=choixDialogue(auberge,{...mem,asked:{rumeurs:1}},ctx,{lastTopic:'rumeurs',lastAction:'refus'});
assert.ok(!refus.suggested.some(t=>/de quel côté|vous le connaissez|inquiéter/.test(t.label)),'pas de relance après un refus');
assert.ok(!choixDialogue(auberge,{...mem,asked:{rumeurs:1,orientation:1,lieux:1,securite:1}},ctx,{lastTopic:'rumeurs',lastAction:'rumeur'}).suggested.some(t=>/de quel côté|vous le connaissez|inquiéter/.test(t.label)),'une relance déjà suivie ne revient pas');
assert.ok(apres.suggested.length<=MAX_CHOIX);
console.log('Choix ciblés : métiers, âges, disette, service, répétitions, relais, pagination, extensions, mots-clés, relances et options scénarisées OK.');

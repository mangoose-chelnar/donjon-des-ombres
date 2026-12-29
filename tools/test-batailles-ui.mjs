import assert from 'node:assert/strict';
const ids=['field','scenario','seed','name','time','play','step','totals','detail','unit','journal','restart','speed','export'];
const calls={draw:0},ctx=new Proxy({}, {get(o,k){return o[k]??(()=>{calls.draw++;});},set(o,k,v){o[k]=v;return true;}});
class Node {constructor(){this.children=[];this.handlers={};this.style={};this.value='';this.textContent='';}append(...x){this.children.push(...x);}replaceChildren(...x){this.children=x;}addEventListener(k,f){this.handlers[k]=f;}getContext(){return ctx;}getBoundingClientRect(){return {width:1000,height:650,left:0,top:0};}}
const map=Object.fromEntries(ids.map(id=>[id,new Node()]));Object.assign(map.field,{width:1000,height:650});map.scenario.value='escarmouche';map.seed.value='7';map.speed.value='4';
globalThis.document={getElementById:id=>map[id],createElement:()=>new Node()};globalThis.requestAnimationFrame=()=>0;
await import('../src/batailles-ui.js');
assert.equal(map.scenario.children.length,4);assert.match(map.time.textContent,/0.0 s/);
map.step.handlers.click();assert.match(map.time.textContent,/0.5 s/);
map.scenario.value='regiment';map.scenario.handlers.change();assert.match(map.name.textContent,/gué/);assert.match(map.time.textContent,/0.0 s/);
map.field.handlers.click({clientX:150,clientY:200});assert.ok(map.detail.children.length);assert.ok(map.totals.children.length===2&&calls.draw>100);
map.play.handlers.click();assert.match(map.time.textContent,/En cours/);map.restart.handlers.click();assert.match(map.time.textContent,/En pause/);
console.log('Interface : sélection, changement de scénario, pas, lecture/pause, remise à zéro, rendu Canvas simulé OK.');

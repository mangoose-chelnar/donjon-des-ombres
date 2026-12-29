import { SCENARIOS,stressBataille } from '../content/batailles-demo.js';
import { creerBataille,placesFormation } from './batailles.js';
const $=id=>document.getElementById(id),canvas=$('field'),ctx=canvas.getContext('2d');
const demos={...SCENARIOS,stress:stressBataille(250,20)};
for(const [id,s] of Object.entries(demos)){const o=document.createElement('option');o.value=id;o.textContent=s.nom+(id==='stress'?' (10 000)':'');$('scenario').append(o);}
let battle,s,frame,graine=7,selected=null,running=false,carry=0,lastTime=null,log=[],scale=1,ox=0,oz=0;
const colors=['#487ea5','#ad553e'],terrain={foret:'#74865a',marais:'#7d9b8e',colline:'#d0bc88',rocher:'#807a6d'};
function init(){running=false;selected=null;carry=0;lastTime=null;log=[];s=demos[$('scenario').value]||demos.escarmouche;graine=Number($('seed').value);if(!Number.isInteger(graine))graine=7;battle=creerBataille(s,graine);frame=battle.snapshot();$('name').textContent=s.nom;draw();}
function tick(){if(battle.done)return;frame=battle.step();log.push(...frame.evenements);if(log.length>500)log=log.slice(-500);if(battle.done)running=false;}
function draw(){
 const w=canvas.width,h=canvas.height;scale=Math.min((w-34)/s.largeur,(h-34)/s.hauteur);ox=(w-s.largeur*scale)/2;oz=(h-s.hauteur*scale)/2;
 ctx.fillStyle='#24281f';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(ox,oz);ctx.scale(scale,scale);
 ctx.fillStyle='#b9ae89';ctx.fillRect(0,0,s.largeur,s.hauteur);
 ctx.strokeStyle='#9e956f';ctx.lineWidth=.25;for(let x=0;x<s.largeur;x+=10){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,s.hauteur);ctx.stroke();}for(let z=0;z<s.hauteur;z+=10){ctx.beginPath();ctx.moveTo(0,z);ctx.lineTo(s.largeur,z);ctx.stroke();}
 for(const q of s.terrain||[]){ctx.beginPath();ctx.arc(q.x,q.z,q.r,0,Math.PI*2);ctx.fillStyle=terrain[q.type];ctx.fill();ctx.strokeStyle='#615d49';ctx.stroke();}
 const camps=frame.bilan.map(b=>b.camp);
 for(const u of frame.unites){if(!u.count||u.etat==='sortie')continue;const color=colors[camps.indexOf(u.camp)];ctx.save();ctx.translate(u.x,u.z);ctx.rotate(u.direction);ctx.fillStyle=color;ctx.globalAlpha=u.etat==='repli'?.63:.9;
  ctx.fillRect(-u.profondeur/2,-u.largeur/2,u.profondeur,u.largeur);ctx.strokeStyle=u.id===selected?'#fff7cb':'#27302a';ctx.lineWidth=u.id===selected?Math.max(.5,2/scale):Math.max(.22,1/scale);ctx.strokeRect(-u.profondeur/2,-u.largeur/2,u.profondeur,u.largeur);ctx.fillStyle='#efe2b9';ctx.fillRect(u.profondeur/2-.23,-u.largeur/2,.23,u.largeur);ctx.restore();
  if(u.count<=120&&scale>1.3){ctx.fillStyle='#e3d8b7';ctx.globalAlpha=.72;for(const p of placesFormation(u,120)){ctx.beginPath();ctx.arc(p.x,p.z,Math.min(.18,u.spacing*.19),0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
  if(s.echelle==='armee'&&scale>2){ctx.font=String(11/scale)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#151a14';ctx.fillText(String(u.count),u.x,u.z+u.largeur/2+2);}
 }
 ctx.restore();
 $('time').textContent=(frame.done?(frame.winner?'Victoire : '+frame.winner:'Fin sans vainqueur'):(running?'En cours':'En pause'))+' · '+frame.secondes.toFixed(1)+' s';
 $('play').textContent=running?'Pause':'Lancer';$('play').disabled=frame.done;$('step').disabled=frame.done;
 const totals=$('totals');totals.replaceChildren();for(const b of frame.bilan){const div=document.createElement('div');div.className='team';const name=document.createElement('strong');name.textContent=b.camp;const bar=document.createElement('div');bar.className='bar';const span=document.createElement('span');span.style.width=100*b.enLigne/b.initial+'%';span.style.background=colors[camps.indexOf(b.camp)];bar.append(span);const p=document.createElement('p');p.textContent=b.enLigne+' / '+b.initial+' en ligne · '+b.pertes+' pertes · '+b.sortis+' retirés';div.append(name,bar,p);totals.append(div);}
 const detail=$('detail');detail.replaceChildren();const u=frame.unites.find(u=>u.id===selected);$('unit').textContent=u?u.nom+' · '+u.camp:'Cliquez sur une unité pour l’inspecter.';
 if(u){const dl=document.createElement('dl');for(const [a,b] of Object.entries({Effectif:u.count+' / '+u.initial,Rangs:u.rangs,Front:u.front+' soldats',État:u.etat,Moral:Math.round(u.moral*100)+' %',Fatigue:Math.round(u.fatigue*100)+' %',Cohésion:Math.round(u.cohesion*100)+' %','Salves restantes':u.ammo,Commandement:u.chef??'—',Corps:u.corps})){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=a;dd.textContent=b;dl.append(dt,dd);}detail.append(dl);}
 const journal=$('journal');journal.replaceChildren();for(const e of log.slice(-8).reverse()){const li=document.createElement('li'),unit=frame.unites.find(u=>u.id===e.id);li.textContent=(e.tick*.5).toFixed(1)+' s · '+(unit?.nom||e.id)+' : '+(e.type==='pertes'?e.nombre+' pertes':e.type==='sortie'?'quitte le champ':e.type);journal.append(li);}
}
$('scenario').addEventListener('change',init);$('seed').addEventListener('change',init);$('restart').addEventListener('click',init);$('play').addEventListener('click',()=>{running=!running;lastTime=null;draw();});$('step').addEventListener('click',()=>{running=false;tick();draw();});
canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),x=((e.clientX-r.left)*canvas.width/r.width-ox)/scale,z=((e.clientY-r.top)*canvas.height/r.height-oz)/scale;selected=frame.unites.filter(u=>u.count&&u.etat!=='sortie').sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]?.id;draw();});
$('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({scenario:s,graine,etat:frame,evenements:battle.events},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='bataille-stirland.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);});
function animate(now){if(running){if(lastTime!==null)carry+=Math.min(.2,(now-lastTime)/1000)*Number($('speed').value);let n=0;while(carry>=.5&&n++<12&&!battle.done){carry-=.5;tick();}if(n)draw();}lastTime=now;requestAnimationFrame(animate);}
init();requestAnimationFrame(animate);

// SPDX-License-Identifier: CC0-1.0
import {rand,makeBrain,choose,observe,weights,loadWeights} from './neurones.js';
import {FACTIONS,HORDE_ACTIONS,CAMP_ACTIONS,ARMEE_ACTIONS,FAUNE_ACTIONS,COMMANDE_ACTIONS,guild} from './profils.js';
const CLAMP=(x,a,b)=>Math.max(a,Math.min(b,x)),sum=a=>a.reduce((s,x)=>s+x,0),int=x=>Math.max(0,Math.floor(x)),norm=(x,max=1)=>CLAMP(x/max,0,1);
const NAMES={faune:'Faune',...Object.fromEntries(Object.entries(FACTIONS).map(([k,v])=>[k,v.nom]))};
export const labels=NAMES;
function rndInt(s,n){return Math.floor(rand(s)*n)}
function stochastic(s,x){return int(x)+(rand(s)<x-int(x)?1:0)}
function id(s,p){return p+ ++s.nextId}
function event(s,type,sector,data={}){s.events.push({jour:s.day,type,secteur:sector,...data});if(s.events.length>700)s.events.shift();s.counters[type]=(s.counters[type]??0)+1}
function ledger(s,f){return s.ledger[f]??={initial:0,naissances:0,recrutes:0,morts:0}}
function addLiving(s,f,n,why){if(n>0)ledger(s,f)[why]+=n}
function addSpot(s,p){p.id=id(s,p.kind==='faune'?'F':p.kind==='camp'?'C':p.kind==='armee'?'A':'H');p.status='actif';p.age=0;p.memoire={actions:0,succes:0,echecs:0,recompense:0,derniere_action:null};p.morale=p.morale??.7;p.supplies=p.supplies??1;p.trait=p.trait??(rand(s)-.5)*.24;p.lastMove=-100;s.spots.push(p);return p}
function markEmpty(s,p,cause){if(p.pop>0)return;p.pop=0;p.status=p.mode==='temporaire'?'disparu':p.status==='detruit'?'detruit':'dormant';if(!p.emptyReported){event(s,p.mode==='temporaire'?'spot_disparu':'spot_dormant',p.sector,{id:p.id,faction:p.faction,cause});p.emptyReported=true}}
function kill(s,p,n,cause){n=Math.min(int(n),p.pop);if(!n)return 0;if(p.kind==='faune'){let left=n; // deterministic proportional allocation with bounded rounding
 let female=Math.min(p.females,Math.round(n*p.females/p.pop));p.females-=female;left-=female;let male=Math.min(left,p.males,Math.round(n*p.males/p.pop));p.males-=male;left-=male;
 for(let j=0;j<p.young.length&&left;j++){let z=Math.min(left,p.young[j].n);p.young[j].n-=z;left-=z}p.young=p.young.filter(x=>x.n>0);
 let x=Math.min(left,p.males);p.males-=x;left-=x;p.females-=left;
 }p.pop-=n;addLiving(s,p.faction,n,'morts');p.morale=CLAMP(p.morale-(n/(p.pop+n))*.22,.05,1);markEmpty(s,p,cause);return n}
function transfer(s,a,b,n){n=Math.min(int(n),a.pop,Math.max(0,b.capacity-b.pop));if(!n)return 0;if(a.kind==='faune'){
 let f=Math.min(a.females,Math.round(n*a.females/a.pop));a.females-=f;b.females+=f;let left=n-f,m=Math.min(a.males,left,Math.round(n*a.males/a.pop));a.males-=m;b.males+=m;left-=m;for(let j=0;j<a.young.length&&left;j++){let k=Math.min(left,a.young[j].n);a.young[j].n-=k;b.young.push({n:k,due:a.young[j].due});left-=k}a.young=a.young.filter(x=>x.n);let k=Math.min(left,a.males);a.males-=k;b.males+=k;left-=k;a.females-=left;b.females+=left;
 }a.pop-=n;b.pop+=n;b.status='actif';b.emptyReported=false;markEmpty(s,a,'transfert');return n}
export function createWorld(region,network,faune,catalog,options={}){
 const {width:w,height:h,cell_m:m,terrain,elevation}=region,cols=options.cols??8,rows=options.rows??6;
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<2||rows<2||cols>w||rows>h)throw Error('Découpage invalide');
 const S={version:1,nom:region.nom??'Province fictive',rng:(options.seed??87431)>>>0,day:0,nextId:0,cols,rows,worldWidth:w*m,worldHeight:h*m,sectors:[],spots:[],ledger:{},brains:{},events:[],history:[],counters:{},treasury:0,learn:options.learn!==false,epsilon:options.epsilon??.16,explore:options.explore??.08,commandMemory:{},catalog:{},settings:{chasse:options.chasse??.018,empire:options.empire!==false,incidentEvery:options.incidentEvery??0}};
 const toSector=(x,z)=>Math.min(rows-1,Math.max(0,Math.floor(z/S.worldHeight*rows)))*cols+Math.min(cols-1,Math.max(0,Math.floor(x/S.worldWidth*cols)));
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){let i=r*cols+c;S.sectors.push({id:i,nom:'Secteur '+(i+1),x:(c+.5)*S.worldWidth/cols,z:(r+.5)*S.worldHeight/rows,neighbors:[c>0?i-1:-1,c<cols-1?i+1:-1,r>0?i-cols:-1,r<rows-1?i+cols:-1].filter(j=>j>=0),roadNeighbors:[],biomes:{},meanAlt:0,n:0,settlements:[],economy:0,security:.75,alert:0,intel:{},lastReport:-100,garrison:0,garrisonCap:0,reserve:0,recruitPool:0,stores:0,food:.72,fortification:.2})}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let q=S.sectors[toSector(x*m,y*m)],t=terrain[y*w+x];q.biomes[t]=(q.biomes[t]??0)+1;q.meanAlt+=elevation[y*w+x];q.n++}
 for(const q of S.sectors){q.meanAlt=Math.round(q.meanAlt/q.n);for(const k in q.biomes)q.biomes[k]/=q.n;q.biome=Object.keys(q.biomes).sort((a,b)=>q.biomes[b]-q.biomes[a])[0];q.food=CLAMP(.25+(q.biomes.field??0)*.7+(q.biomes.plain??0)*.4+(q.biomes.forest??0)*.45+(q.biomes.dense_forest??0)*.35,.2,.9)}
 for(const a of region.settlements??[]){let q=S.sectors[toSector(a.x*m,a.y*m)];q.settlements.push({id:a.id,nom:a.name??a.id,rank:a.rank});q.garrison+=([0,2,7,24,65][a.rank]??4);q.reserve+=([0,3,12,50,160][a.rank]??5);q.garrisonCap+=([0,4,12,45,120][a.rank]??8);q.economy+=([0,3,9,24,60][a.rank]??4);q.stores+=a.rank*18;q.recruitPool+=a.rank*5;q.fortification=Math.max(q.fortification,.15+a.rank*.12)}
 for(const t of network?.troncons??[]){for(let j=1;j<t.points.length;j++){let a=toSector(t.points[j-1][0],t.points[j-1][2]),b=toSector(t.points[j][0],t.points[j][2]);if(a!==b&&S.sectors[a].neighbors.includes(b)){if(!S.sectors[a].roadNeighbors.includes(b))S.sectors[a].roadNeighbors.push(b);if(!S.sectors[b].roadNeighbors.includes(a))S.sectors[b].roadNeighbors.push(a)}}}
 // Add initial stock from existing unique spawn-zone catalogue, aggregated by habitat sector and species.
 let fauneAgg=new Map();for(const z of faune?.zones??[]){let sec=toSector(z.position[0],z.position[2]),k=sec+':'+z.espece;fauneAgg.set(k,(fauneAgg.get(k)??0)+z.groupe)}
 for(const e of catalog?.especes??[])S.catalog[e.id]={id:e.id,nom:e.nom,habitats:e.habitats,aquatique:e.aquatique??false,guild:guild(e.id),group:e.groupe,rate:['souris','rat','lapin','lievre'].includes(e.id)?.055:['ours','lynx','loup','cerf','biche','daim','bouquetin','chamois'].includes(e.id)?.012:.025,mature:['souris','rat','lapin'].includes(e.id)?12:['ours','cerf','biche','daim','bouquetin'].includes(e.id)?60:30};
 for(const [k,n] of fauneAgg){let [sec,e]=k.split(':'),males=Math.floor(n*.43),females=Math.floor(n*.43),young=n-males-females;addSpot(S,{kind:'faune',faction:'faune',species:e,mode:'regeneratif',sector:+sec,pop:n,capacity:Math.max(n+3,Math.round(n*1.65)),males,females,young:young?[{n:young,due:20}]:[],supplies:.7});addLiving(S,'faune',n,'initial')}
 // Each faction has two distinct camps (options.camps to change it; added for the Stirland integration). Formation of an initial field group transfers people out of its camp.
 for(const [f,p] of Object.entries(FACTIONS)){if(f==='empire')continue;let candidates=S.sectors.map(q=>({q,score:sum(p.habitats.map(b=>q.biomes[b]??0))-.022*q.settlements.length+rand(S)*.26})).sort((a,b)=>b.score-a.score);let chosen=[];
  for(let j=0;j<(options.camps??2);j++){let q=candidates.find(x=>!chosen.includes(x.q.id)&&!S.spots.some(p=>p.kind==='camp'&&p.sector===x.q.id))?.q??candidates[j].q;chosen.push(q.id);let n=p.minHorde*2+10+rndInt(S,16),camp=addSpot(S,{kind:'camp',faction:f,mode:'regeneratif',sector:q.id,pop:n,capacity:p.minHorde*4+28,supplies:.8,fort:.25,ritual:p.source==='rituel'?75:0,cooldown:0});addLiving(S,f,n,'initial');if(j===0)formHorde(S,camp,Math.min(p.minHorde,Math.floor(n*.38)))}
 }
 let initialGarrison=sum(S.sectors.map(q=>q.garrison));addLiving(S,'empire',initialGarrison,'initial');S.treasury=300+sum(S.sectors.map(q=>q.economy*2));
 for(const k of Object.keys(FACTIONS)){if(k==='empire'){S.brains['empire:commandement']=makeBrain(S,6);S.brains['empire:armee']=makeBrain(S,6)}else{S.brains[k+':horde']=makeBrain(S,6);S.brains[k+':camp']=makeBrain(S,6)}}
 for(const k of ['herbivore','predateur','omnivore'])S.brains['faune:'+k]=makeBrain(S,6);
 if(options.weights)for(const [k,v] of Object.entries(options.weights))if(S.brains[k])loadWeights(S.brains[k],v);
 snapshot(S);return S
}
function formHorde(s,c,n){if(c.status!=='actif'||c.pop<n||n<5)return null;let p=addSpot(s,{kind:'horde',faction:c.faction,mode:'temporaire',sector:c.sector,pop:0,capacity:Math.max(n*4,120),home:c.id,supplies:c.supplies,morale:c.morale});transfer(s,c,p,n);event(s,'horde_formee',c.sector,{id:p.id,origine:c.id,faction:c.faction,effectif:p.pop});return p}
function getSpot(s,id){return s.spots.find(p=>p.id===id)}
function active(s){return s.spots.filter(p=>p.status==='actif'&&p.pop>0)}
function hostile(s,q){return sum(s.spots.filter(p=>p.kind==='horde'&&p.status==='actif'&&p.sector===q.id).map(p=>p.pop))}
function army(s,q){return sum(s.spots.filter(p=>p.kind==='armee'&&p.status==='actif'&&p.sector===q.id).map(p=>p.pop))}
function bySector(s){let a=s.sectors.map(()=>({faune:[],camp:[],horde:[],armee:[]}));for(const p of active(s))a[p.sector][p.kind].push(p);return a}
function distance(s,a,b){return Math.abs(a%s.cols-b%s.cols)+Math.abs(Math.floor(a/s.cols)-Math.floor(b/s.cols))}
function pathStep(s,a,b,preferRoad=false){if(a===b)return a;let dist=Array(s.sectors.length).fill(Infinity),prev=Array(s.sectors.length).fill(-1),todo=new Set(s.sectors.map(q=>q.id));dist[a]=0;while(todo.size){let cur=-1,min=Infinity;for(const k of todo)if(dist[k]<min){cur=k;min=dist[k]}if(cur<0)break;if(cur===b)break;todo.delete(cur);for(const k of s.sectors[cur].neighbors){if(!todo.has(k))continue;let q=s.sectors[k],cost=1+(q.biomes.water??0)*2+(q.biomes.rock??0)*.75+(q.biomes.cliff??0)*2+(q.biomes.marsh??0)*.5;if(preferRoad&&s.sectors[cur].roadNeighbors.includes(k))cost*=.60;if(dist[cur]+cost<dist[k]){dist[k]=dist[cur]+cost;prev[k]=cur}}}let k=b;while(prev[k]!==-1&&prev[k]!==a)k=prev[k];return prev[k]===a?k:a}
function move(s,p,target,preferRoad=false){let next=pathStep(s,p.sector,target,preferRoad);if(next===p.sector)return false;p.sector=next;p.lastMove=s.day;p.supplies=CLAMP(p.supplies-.023,.02,1);return true}
function habitat(q,sp){if(!sp)return .3;let h=sum(sp.habitats.map(k=>q.biomes[k]??0));if(sp.aquatique)h=Math.max(h,(q.biomes.water??0)*5+(q.biomes.marsh??0));return CLAMP(h,0,1)}
function threatScore(q){return q.alert+Math.max(0,1-q.security)*q.economy*.10}
function report(s,q,amount,cause,faction=null){if(faction&&FACTIONS[faction]&&faction!=='empire')q.intel[faction]=(q.intel[faction]??0)+amount;q.alert=CLAMP(q.alert+amount,0,250);q.lastReport=s.day;if(amount>=10)event(s,'alerte_imperiale',q.id,{intensite:Math.round(q.alert),cause,faction})}
// Un signal confirmé par le guet, sans créer un raid ni une unité.
export function signalSouterrain(s,secteur,amount,faction){const q=s.sectors[secteur];if(q)report(s,q,CLAMP(amount,1,20),'souterrain',faction==='peaux-vertes'?'gobelins':faction==='morts-vivants'?'morts_vivants':faction);}
// Même journal que les raids de surface, avec origine et cible explicites.
// Pas d'unité ajoutée à spots, ni de pertes imputées à une armée qui n'a pas combattu.
export function raidSouterrain(s,e){const q=s.sectors[e.secteur];if(!q)return;const faction=e.faction==='peaux-vertes'?'gobelins':e.faction==='morts-vivants'?'morts_vivants':e.faction==='hommes-rats'?'hommes_rats':e.faction;report(s,q,e.succes?16:9,'incursion souterraine',faction);event(s,e.succes?'raid_reussi':'raid_repousse',q.id,{id:e.id,faction,impact:e.succes?1:0,localite:e.localite,rural:null,souterrain:true});}


function knownFaction(q){return Object.entries(q.intel??{}).sort((a,b)=>b[1]-a[1])[0]?.[0]??null}
function bestThreat(s){return [...s.sectors].sort((a,b)=>threatScore(b)-threatScore(a)||a.id-b.id)[0]}
function dispatch(s,source,target,n){n=Math.min(int(n),source.garrison, Math.floor(s.treasury/1.3));if(n<5)return null;source.garrison-=n;s.treasury-=n*1.3;let p=addSpot(s,{kind:'armee',faction:'empire',mode:'temporaire',sector:source.id,pop:n,capacity:Math.max(180,n*3),home:source.id,target:target.id,menaceConnue:knownFaction(target),supplies:.92,morale:.92});event(s,'mobilisation_empire',source.id,{id:p.id,objectif:target.id,effectif:n,alerte:Math.round(target.alert),menaceConnue:p.menaceConnue});return p}
function brain(s,p,type){return s.brains[p.kind==='faune'?'faune:'+s.catalog[p.species]?.guild:p.faction+':'+type]}
function decision(s,p,br,x,mask,bias,names){let a=choose(br,x,mask,s,s.learn?s.epsilon:s.explore,bias);p.memoire.actions++;p.memoire.derniere_action=names[a];return a}
function features(s,p){let q=s.sectors[p.sector],f=FACTIONS[p.faction],own=p.kind==='faune'?habitat(q,s.catalog[p.species]):f?sum(f.habitats.map(b=>q.biomes[b]??0)):0;
 return [norm(p.pop,p.capacity),norm(p.supplies),norm(p.morale),norm(q.food),norm(own),norm(q.alert,100),norm(q.garrison+army(s,q),100),norm(q.economy,80),norm(p.faction==='empire'?q.alert:hostile(s,q),100),norm(q.security),norm(p.age,90),norm(q.meanAlt,1000)]}
function hordeBias(s,p,x){let f=FACTIONS[p.faction],q=s.sectors[p.sector];let b=[...f.bias];b[0]+=(1-p.supplies)*.10;b[2]+=f.aggression*.15+norm(q.economy,70)*.15-x[6]*f.caution*.72;b[3]+=x[6]*f.caution*.42+(1-p.morale)*.32;b[5]+=(1-p.supplies)*.65;b[4]+=(p.pop<12?.2:0);return b.map((v,i)=>v+(i===2?p.trait:i===3?-p.trait:0))}
function hordeTick(s,p){let q=s.sectors[p.sector],f=FACTIONS[p.faction],home=getSpot(s,p.home);p.age++;p.supplies=CLAMP(p.supplies-f.food*.018,0,1);if(p.supplies<.12&&f.food>0)kill(s,p,stochastic(s,p.pop*.045),'famine');if(!p.pop)return;
 let x=features(s,p),friend=s.spots.find(a=>a.id!==p.id&&a.faction===p.faction&&a.sector===p.sector&&(a.status==='actif'||a.kind==='camp'&&a.status==='dormant')&&['camp','horde'].includes(a.kind)&&a.pop<a.capacity&&(a.kind==='camp'?(a.status==='dormant'||p.supplies<.35||p.morale<.35||p.pop<f.minHorde*.5):a.pop>p.pop*1.35)),mask=[true,q.neighbors.length>0,q.economy>0,!!q.neighbors.length,!!friend||!!home&&home.status!=='detruit'&&home.sector!==p.sector&&(p.supplies<.35||p.pop<f.minHorde*.5),p.supplies<.98||p.morale<.98],br=brain(s,p,'horde'),a=decision(s,p,br,x,mask,hordeBias(s,p,x),HORDE_ACTIONS),r=.02,oldPop=p.pop;
 if(a===1){let candidates=q.neighbors.map(i=>s.sectors[i]);let target=candidates.sort((u,v)=>{let score=t=>sum(f.habitats.map(k=>t.biomes[k]??0))+.20*norm(t.economy,70)-f.caution*norm(t.garrison+t.alert,100);return score(v)-score(u)||u.id-v.id})[0];if(move(s,p,target.id))r+=.13*sum(f.habitats.map(k=>target.biomes[k]??0))}
 if(a===2){ // Abstract MMORPG event, not real-world tactics. Damage only to numerical economy/security.
  let defense=q.garrison+army(s,q),success=rand(s)<CLAMP(.57+Math.log1p(p.pop*f.power)-Math.log1p(defense+12),.10,.88);
  let impact=success?Math.min(q.economy*.14,Math.max(.5,p.pop*.045)):0; q.economy=Math.max(0,q.economy-impact);q.security=CLAMP(q.security-(success?.11:.025),0,1);p.supplies=CLAMP(p.supplies+(success?.12:0),0,1);report(s,q,Math.min(45,8+p.pop*.22),'incident',p.faction);event(s,success?'raid_reussi':'raid_repousse',q.id,{faction:p.faction,id:p.id,impact:+impact.toFixed(2)});r+=(success?f.reward[0]*.44:-.35)+impact*.022*f.reward[2];if(success)p.memoire.succes++;else p.memoire.echecs++;
 }
 if(a===3){let cand=q.neighbors.map(i=>s.sectors[i]).sort((a,b)=>(a.alert+a.garrison+army(s,a))-(b.alert+b.garrison+army(s,b))||a.id-b.id);if(move(s,p,cand[0].id))r+=.22*f.caution;p.morale=CLAMP(p.morale+.045,0,1)}
 if(a===4){if(friend){let n=transfer(s,p,friend,Math.min(p.pop,friend.capacity-friend.pop));if(n){event(s,'regroupement',q.id,{faction:p.faction,id:p.id,vers:friend.id,effectif:n});r+=.04}}else if(home&&move(s,p,home.sector))r+=.05}
 if(a===5){let before=p.supplies;p.supplies=CLAMP(p.supplies+.09*q.food+(!f.food?.2:0),0,1);p.morale=CLAMP(p.morale+.07,0,1);r+=(p.supplies-before)*f.reward[1]*.8}
 if(a===0)p.morale=CLAMP(p.morale+.025,0,1);
 p.pending={x,a,mask,r,oldPop:p.pop,br:p.faction+':horde'};
}
function campTick(s,p){if(p.status!=='actif'||!p.pop)return;p.age++;let q=s.sectors[p.sector],f=FACTIONS[p.faction];if(p.cooldown>0)p.cooldown--;p.supplies=CLAMP(p.supplies+q.food*.045-f.food*.03,0,1);if(p.supplies<.10&&f.food>0)kill(s,p,stochastic(s,p.pop*.025),'famine');if(!p.pop)return;
 // slow baseline reproduction in occupied living camps, logistic and finite source for others.
 let room=p.capacity-p.pop,n=0;
 if(f.source==='reproduction'&&p.pop>=2)n=Math.min(room,stochastic(s,f.repro*p.pop*(1-p.pop/p.capacity)*p.supplies));
 else if(f.source==='rituel'&&p.ritual>0&&p.pop>0){n=Math.min(room,p.ritual,stochastic(s,f.repro*p.pop*(1-p.pop/p.capacity)));p.ritual-=n}
 else if(f.source==='recrutement'&&q.recruitPool>0){n=Math.min(room,q.recruitPool,stochastic(s,f.repro*p.pop*(1-p.pop/p.capacity)));q.recruitPool-=n}
 if(n>0){p.pop+=n;addLiving(s,p.faction,n,f.source==='reproduction'?'naissances':'recrutes')}
 if(s.day%3!==0)return;
 let x=features(s,p),br=brain(s,p,'camp'),field=s.spots.find(a=>a.kind==='horde'&&a.faction===p.faction&&a.status==='actif'&&a.sector===p.sector&&a.pop<a.capacity),mask=[true,p.pop<p.capacity&&(f.source==='reproduction'||(f.source==='rituel'?p.ritual:q.recruitPool)>0),p.pop>=f.minHorde*1.45&&p.cooldown===0&&s.spots.filter(x=>x.home===p.id&&x.status==='actif'&&x.kind==='horde').length<3,!!field&&p.pop>f.minHorde,p.fort<.95,p.pop>=5&&p.morale<.48],bias=[.06,.22*(1-x[0]),.24*x[0]+f.aggression*.22,.10,.10+x[6]*.3,.08+x[6]*f.caution*.15],a=decision(s,p,br,x,mask,bias,CAMP_ACTIONS),r=.02;
 if(a===1){let add=Math.min(p.capacity-p.pop,stochastic(s,p.pop*f.repro*.8*p.supplies));if(f.source==='rituel'){add=Math.min(add,p.ritual);p.ritual-=add}else if(f.source==='recrutement'){add=Math.min(add,q.recruitPool);q.recruitPool-=add}if(add){p.pop+=add;addLiving(s,p.faction,add,f.source==='reproduction'?'naissances':'recrutes');r+=.25}}
 if(a===2){let g=formHorde(s,p,Math.min(f.minHorde+3,Math.floor(p.pop*.38)));if(g){p.cooldown=18;r+=.12}}
 if(a===3&&field){let n=transfer(s,p,field,Math.min(9,p.pop-f.minHorde));r+=n*.025}
 if(a===4){p.fort=CLAMP(p.fort+.055,0,1);p.supplies=CLAMP(p.supplies-.015,0,1);r+=.10}
 if(a===5){let home=p.sector,g=formHorde(s,p,p.pop);if(g){p.status='dormant';p.emptyReported=true;event(s,'camp_evacue',home,{id:p.id,faction:p.faction});r+=.1}}
 let next=features(s,p);observe(br,x,a,r,next,mask,p.pop===0,s,s.learn);p.memoire.recompense+=r
}
function faunaTick(s,p){if(p.status!=='actif'||!p.pop)return;let q=s.sectors[p.sector],sp=s.catalog[p.species];if(!sp)return;p.age++;let mature=0;for(const y of p.young)if(y.due<=s.day)mature+=y.n;p.young=p.young.filter(y=>y.due>s.day);let males=Math.floor(mature*.5);p.males+=males;p.females+=mature-males;
 let fit=habitat(q,sp),food=q.food,season=Math.floor(s.day%360/90),seasonFactor=season===0?1.35:season===1?1.0:season===2?.75:.22;
 p.supplies=CLAMP(p.supplies+(food*.07+fit*.04-.062),0,1);let births=0;if(p.males>0&&p.females>0&&p.pop<p.capacity&&p.supplies>.2)births=Math.min(p.capacity-p.pop,stochastic(s,p.females*sp.rate*seasonFactor*(1-p.pop/p.capacity)*p.supplies));
 if(births){p.pop+=births;p.young.push({n:births,due:s.day+sp.mature});addLiving(s,'faune',births,'naissances')}
 let loss=stochastic(s,p.pop*(.0012+(p.supplies<.14?.035:0)+(season===3?.002:0)));kill(s,p,loss,'mortalite');if(!p.pop)return;
 if(s.settings.chasse>0&&q.settlements.length>0){let take=stochastic(s,p.pop*s.settings.chasse*.12*norm(q.settlements.length,4));kill(s,p,take,'chasse_simulee');if(!p.pop)return}
 if(s.day%5!==0)return;
 let x=features(s,p),br=brain(s,p,'faune'),mask=[true,true,q.neighbors.some(k=>habitat(s.sectors[k],sp)>.10),q.neighbors.length>0,sp.guild==='predateur',true],bias=[.08,.22*(1-p.supplies),.20*(1-fit),.16*norm(q.alert,90),sp.guild==='predateur'?.22:0,.14],a=decision(s,p,br,x,mask,bias,FAUNE_ACTIONS),r=.04;
 if(a===1){let before=p.supplies;p.supplies=CLAMP(p.supplies+.12*food,0,1);r+=(p.supplies-before)*1.6}
 if(a===2||a===3){let targets=q.neighbors.map(k=>s.sectors[k]).filter(t=>habitat(t,sp)>.12).sort((u,v)=>(habitat(v,sp)+v.food*.3-v.alert*.002)-(habitat(u,sp)+u.food*.3-u.alert*.002)||u.id-v.id);let target=targets[0];if(target&&(p.pop>=3||p.supplies<.15)){
  let dest=s.spots.find(a=>a.kind==='faune'&&a.species===p.species&&a.sector===target.id&&a.status!=='detruit');if(!dest)dest=addSpot(s,{kind:'faune',faction:'faune',species:p.species,mode:'regeneratif',sector:target.id,pop:0,capacity:Math.max(5,Math.round(p.capacity*.65)),males:0,females:0,young:[],supplies:target.food});
  let n=transfer(s,p,dest,Math.min(p.pop,Math.max(2,Math.floor(p.pop*.28))));if(n){event(s,'migration_faune',target.id,{espece:p.species,de:q.id,effectif:n});r+=.18*habitat(target,sp)}else if(dest.pop===0)markEmpty(s,dest,'aucun_transfert')
 }}
 if(a===4){let prey=s.spots.filter(a=>a.kind==='faune'&&a.sector===q.id&&a.pop>0&&s.catalog[a.species]?.guild!=='predateur'&&a.id!==p.id).sort((u,v)=>v.pop-u.pop)[0];if(prey&&p.supplies<.92){let n=kill(s,prey,Math.min(prey.pop,Math.max(1,Math.floor(p.pop*.12))),'predation');p.supplies=CLAMP(p.supplies+n*.04,0,1);r+=.18*n/(p.pop||1)}}
 if(a===5)p.morale=CLAMP(p.morale+.035,0,1);
 observe(br,x,a,r,features(s,p),mask,p.pop===0,s,s.learn);p.memoire.recompense+=r
}
function commandTick(s){
 let q=bestThreat(s),groups=active(s).filter(p=>p.kind==='armee'),source=[...s.sectors].filter(t=>t.garrison>=9).sort((a,b)=>distance(s,a.id,q.id)-distance(s,b.id,q.id)||b.garrison-a.garrison)[0],recruit=[...s.sectors].filter(t=>t.reserve>0&&t.garrison<t.garrisonCap).sort((a,b)=>b.alert-a.alert||b.reserve-a.reserve)[0];
 let assigned=groups.some(p=>p.target===q.id&&p.pop>=5&&!p.returning),can=!!source&&!assigned&&groups.length<12&&s.treasury>=18&&q.alert>=10;
 let x=[norm(sum(s.sectors.map(t=>t.garrison)),300),norm(s.treasury,400),norm(q.security),norm(q.food),norm(groups.length,12),norm(q.alert,100),norm(q.garrison,80),norm(q.economy,80),norm(q.alert,100),norm(s.sectors.reduce((n,t)=>n+t.security,0)/s.sectors.length),norm(s.day,90),norm(q.meanAlt,1000)];
 let mask=[true,can,!!recruit&&s.treasury>=10,can,groups.some(p=>p.supplies<.8)&&s.treasury>=8,groups.some(p=>s.sectors[p.target].alert<8)];
 if(can&&q.alert>=25)mask=[false,true,false,false,false,false];
 let br=s.brains['empire:commandement'],a=choose(br,x,mask,s,s.learn?s.epsilon:s.explore,[.1,.55*x[5],.15,.12,.25,.12]),r=.01;
 s.commandMemory.derniere_action=COMMANDE_ACTIONS[a];
 if(a===1||a===3){let n=Math.min(source.garrison-3,a===3?10:Math.max(8,Math.ceil(q.alert*.7*(knownFaction(q)==='morts_vivants'?1.3:knownFaction(q)==='orques'?1.2:knownFaction(q)==='brigands'?.65:1))));if(dispatch(s,source,q,n))r+=.2}
 if(a===2){let n=Math.min(12,recruit.reserve,recruit.garrisonCap-recruit.garrison,Math.floor(s.treasury/2));recruit.reserve-=n;recruit.garrison+=n;s.treasury-=n*2;addLiving(s,'empire',n,'recrutes');if(n)event(s,'recrutement_empire',recruit.id,{effectif:n});r+=n*.012}
 if(a===4){for(const p of groups.filter(p=>p.supplies<.8)){if(s.treasury<8)break;s.treasury-=8;p.supplies=CLAMP(p.supplies+.35,0,1);r+=.1}}
 if(a===5)for(const p of groups)if(s.sectors[p.target].alert<8)p.returning=true;
 s.commandMemory.pending={x,a,mask,r,alert:q.alert,sector:q.id,deaths:ledger(s,'empire').morts};
}
function armyTick(s,p){
 let q=s.sectors[p.sector],target=s.sectors[p.target],home=s.sectors[p.home];p.age++;p.supplies=CLAMP(p.supplies-.025,0,1);
 if(p.supplies<.12||p.morale<.28||p.pop<5||target.alert<5&&p.age>8)p.returning=true;
 if(p.returning&&p.sector===p.home){let n=p.pop;home.garrison+=n;p.pop=0;markEmpty(s,p,'retour_garnison');event(s,'retour_garnison',home.id,{id:p.id,effectif:n});return}
 let x=features(s,p),br=brain(s,p,'armee'),mask=p.returning?[false,false,false,false,true,false]:target.alert>=25&&p.sector!==p.target?[false,true,true,false,false,false]:[true,true,true,p.morale<.55||p.supplies<.35,target.alert<8||p.supplies<.3,true],bias=[.05,.08,.28+norm(target.alert,60)*.35,.20*(1-p.morale),.10,.28*(1-p.supplies)];
 let a=decision(s,p,br,x,mask,bias,ARMEE_ACTIONS),r=.02;
 if(a===0){let dest=[q,...q.neighbors.map(i=>s.sectors[i])].sort((a,b)=>b.alert-a.alert||a.id-b.id)[0];if(move(s,p,dest.id,true))r+=.05}
 if(a===1||a===2){if(move(s,p,target.id,true))r+=.15;if(p.sector===target.id)r+=.12}
 if(a===3||a===4){if(a===4)p.returning=true;move(s,p,p.home,true)}
 if(a===5){p.supplies=CLAMP(p.supplies+.09+(q.stores>0?.06:0),0,1);q.stores=Math.max(0,q.stores-1);p.morale=CLAMP(p.morale+.055,0,1)}
 p.pending={x,a,mask,r,oldPop:p.pop,br:'empire:armee'};
}
function encounters(s){let map=bySector(s);for(const q of s.sectors){
 let e=map[q.id],h=e.horde.filter(p=>p.pop>0).sort((a,b)=>b.pop-a.pop)[0],a=e.armee.filter(p=>p.pop>0).sort((a,b)=>b.pop-a.pop)[0];if(!h||(!a&&!q.garrison))continue;
 let def=(a?.pop??0)+q.garrison,off=h.pop,fp=FACTIONS[h.faction],strength=off*fp.power*(.5+h.morale*.5),defStrength=def*(.75+(a?.morale??.8)*.4+q.fortification*.2);
 let lh=Math.min(off,Math.max(1,Math.round(defStrength*.08*(.7+rand(s)*.6)))),ld=Math.min(def,Math.max(1,Math.round(strength*.055*(.7+rand(s)*.6))));
 kill(s,h,lh,'affrontement');let g=a?kill(s,a,ld,'affrontement'):0;let rest=Math.min(q.garrison,ld-g);q.garrison-=rest;addLiving(s,'empire',rest,'morts');
 q.security=CLAMP(q.security+(lh>=ld?.035:-.035),0,1);q.alert=CLAMP(q.alert+(h.pop?4:-18),0,250);
 if(h.pending)h.pending.r+=(ld-lh)*.03;if(a?.pending)a.pending.r+=(lh-ld)*.04;
 event(s,'affrontement',q.id,{faction:h.faction,horde:h.id,armee:a?.id??'garnison',pertesHorde:lh,pertesEmpire:g+rest});
}}
function finish(s){for(const p of s.spots){let t=p.pending;if(!t)continue;let r=t.r-Math.max(0,t.oldPop-p.pop)*.025;observe(s.brains[t.br],t.x,t.a,r,features(s,p),t.mask,!p.pop,s,s.learn);p.memoire.recompense+=r;delete p.pending}
 let t=s.commandMemory.pending;if(t){let q=s.sectors[t.sector],r=t.r+(t.alert-q.alert)*.012-(ledger(s,'empire').morts-t.deaths)*.04;observe(s.brains['empire:commandement'],t.x,t.a,r,[...t.x.slice(0,5),norm(q.alert,100),norm(q.garrison,80),norm(q.economy,80),norm(q.alert,100),norm(s.sectors.reduce((n,t)=>n+t.security,0)/s.sectors.length),norm(s.day,90),norm(q.meanAlt,1000)],t.mask,false,s,s.learn);delete s.commandMemory.pending}
}
export function snapshot(s){let populations=Object.fromEntries(Object.keys(s.ledger).map(k=>[k,0])),count={horde:0,camp:0,armee:0,faune:0};for(const p of active(s)){populations[p.faction]=(populations[p.faction]??0)+p.pop;count[p.kind]++}let garnison=sum(s.sectors.map(q=>q.garrison)),patrouilles=detaches(s);populations.empire=(populations.empire??0)+garnison+patrouilles;let snap={jour:s.day,populations,groupes:count,garnison,patrouilles,reserve:sum(s.sectors.map(q=>q.reserve)),tresor:Math.round(s.treasury),alerte:Math.round(sum(s.sectors.map(q=>q.alert))),securite:sum(s.sectors.map(q=>q.security))/s.sectors.length};if(s.history.at(-1)?.jour===s.day)s.history.pop();s.history.push(snap);if(s.history.length>730)s.history.shift();return snap}
export function advanceDay(s,days=1){if(!Number.isInteger(days)||days<1||days>10000)throw Error('Nombre de jours invalide');for(let i=0;i<days;i++){s.day++;
 for(const q of s.sectors){q.alert*=.87;for(const k in q.intel)q.intel[k]*=.87;q.security=CLAMP(q.security+.008,0,1);q.economy=Math.min(q.economy+q.settlements.length*.045,q.settlements.length*24);q.stores=Math.min(200,q.stores+q.settlements.length*.4)}
 s.treasury=Math.min(2000,s.treasury+sum(s.sectors.map(q=>q.economy))*.009);
 let today=active(s);for(const p of today)if(p.kind==='faune')faunaTick(s,p);for(const p of today)if(p.kind==='camp')campTick(s,p);for(const p of today)if(p.kind==='horde'&&p.pop)hordeTick(s,p);
 if(s.settings.empire){for(const q of s.sectors)if(q.settlements.length&&q.garrison&&hostile(s,q)>0)report(s,q,Math.min(18,hostile(s,q)*.22),'observation_locale',s.spots.filter(p=>p.kind==='horde'&&p.pop&&p.sector===q.id).sort((a,b)=>b.pop-a.pop)[0]?.faction);if(s.settings.incidentEvery&&s.day%s.settings.incidentEvery===0){let q=s.sectors.filter(t=>t.settlements.length)[rndInt(s,s.sectors.filter(t=>t.settlements.length).length)];if(q)report(s,q,35,'scenario')}commandTick(s);for(const p of active(s))if(p.kind==='armee')armyTick(s,p);encounters(s)}
 finish(s);snapshot(s);
 }return s}
// Added for the Stirland integration: the same day as advanceDay(s,1), cut into parts to be run one per frame.
// Same operations in the same order, so the result is identical. Fauna by slices of 250 herds, hordes by slices of 20.
export function dayParts(s){let today=null;const parts=[()=>{s.day++;
 for(const q of s.sectors){q.alert*=.87;for(const k in q.intel)q.intel[k]*=.87;q.security=CLAMP(q.security+.008,0,1);q.economy=Math.min(q.economy+q.settlements.length*.045,q.settlements.length*24);q.stores=Math.min(200,q.stores+q.settlements.length*.4)}
 s.treasury=Math.min(2000,s.treasury+sum(s.sectors.map(q=>q.economy))*.009);today=active(s)}];
 const nf=Math.ceil(active(s).filter(p=>p.kind==='faune').length/250)+1,nh=Math.ceil(active(s).filter(p=>p.kind==='horde').length/20)+1;
 for(let k=0;k<nf;k++)parts.push(()=>{const l=today.filter(p=>p.kind==='faune');for(const p of l.slice(k*250,k===nf-1?undefined:(k+1)*250))faunaTick(s,p)});
 parts.push(()=>{for(const p of today)if(p.kind==='camp')campTick(s,p)});
 for(let k=0;k<nh;k++)parts.push(()=>{const l=today.filter(p=>p.kind==='horde');for(const p of l.slice(k*20,k===nh-1?undefined:(k+1)*20))if(p.pop)hordeTick(s,p)});
 parts.push(()=>{if(!s.settings.empire)return;for(const q of s.sectors)if(q.settlements.length&&q.garrison&&hostile(s,q)>0)report(s,q,Math.min(18,hostile(s,q)*.22),'observation_locale',s.spots.filter(p=>p.kind==='horde'&&p.pop&&p.sector===q.id).sort((a,b)=>b.pop-a.pop)[0]?.faction);if(s.settings.incidentEvery&&s.day%s.settings.incidentEvery===0){let q=s.sectors.filter(t=>t.settlements.length)[rndInt(s,s.sectors.filter(t=>t.settlements.length).length)];if(q)report(s,q,35,'scenario')}commandTick(s)});
 parts.push(()=>{if(!s.settings.empire)return;for(const p of active(s))if(p.kind==='armee')armyTick(s,p);encounters(s)});
 parts.push(()=>{finish(s);snapshot(s)});
 return parts}
// Added for the Stirland integration: what a road patrol does to the simulation. A patrol reports what it sees
// (same channel as a garrison's observation), may skirmish with a small band, and may lose men (taken from the garrison).
export function patrolReport(s,sector,amount,faction){const q=s.sectors[sector];if(q)report(s,q,CLAMP(amount,1,60),'patrouille',faction)}
export function patrolSkirmish(s,id,n){const p=getSpot(s,id);if(!p||!p.pop||p.kind==='faune'||p.faction==='empire')return 0;const k=kill(s,p,n,'patrouille');if(k)event(s,'escarmouche',p.sector,{id:p.id,faction:p.faction,pertes:k});return k}
// Campements sans emplacement possible : leurs occupants ne disparaissent pas. Ils changent de secteur avec le campement,
// rejoignent un autre campement de leur camp (dans la limite de sa capacité) ou partent en horde. Toujours des transferts.
export function deplacerCamp(s,id,secteur){const p=getSpot(s,id);if(!p||p.kind!=='camp'||!s.sectors[secteur]||p.sector===secteur)return false;const de=p.sector;p.sector=secteur;event(s,'camp_deplace',secteur,{id:p.id,faction:p.faction,de,effectif:p.pop});return true}
export function rattacherCamp(s,id,versId){const a=getSpot(s,id),b=getSpot(s,versId);if(!a||!b||a===b||a.kind!=='camp'||b.kind!=='camp'||a.faction!==b.faction||b.status==='detruit')return 0;const n=transfer(s,a,b,a.pop);if(n)event(s,'camp_rattache',b.sector,{id:a.id,vers:b.id,faction:a.faction,effectif:n});return n}
export function evacuerCamp(s,id){const p=getSpot(s,id);if(!p||p.kind!=='camp'||!(p.pop>0))return null;const home=p.sector,g=formHorde(s,p,p.pop);if(!g){if(p.pop<5){/* trop peu pour une horde : ils rejoignent la horde ou le campement le plus proche de leur camp */const h=s.spots.find(q=>q!==p&&q.faction===p.faction&&q.status==='actif'&&(q.kind==='horde'||q.kind==='camp')&&q.capacity>q.pop);if(h)transfer(s,p,h,p.pop)}return null}p.status='dormant';p.emptyReported=true;event(s,'camp_evacue',home,{id:p.id,faction:p.faction});return g}
// Patrouilles détachées : leurs hommes ont quitté la garnison (transfert) ; ils comptent ici, et leurs morts au grand livre.
export const detaches=s=>sum((s.patrols||[]).filter(p=>p.detache).map(p=>p.n));
export function patrolDeath(s,n){n=Math.max(0,n|0);if(n>0)addLiving(s,'empire',n,'morts');return n}
export function patrolLoss(s,sector,n){const q=s.sectors[sector];if(!q)return 0;n=Math.min(n,q.garrison);if(n>0){q.garrison-=n;addLiving(s,'empire',n,'morts')}return n}
export function applyEvent(s,e){let p=getSpot(s,e.id);if(e.type==='alerte'){let q=s.sectors[e.sector];if(!q)throw Error('Secteur invalide');report(s,q,CLAMP(Number(e.amount)||35,1,100),'joueur',e.faction)}else if(e.type==='chasse'||e.type==='pertes'){if(!p||!p.pop||e.type==='chasse'&&p.kind!=='faune')throw Error('Spot invalide');if(!Number.isInteger(e.count)||e.count<1)throw Error('Effectif invalide');kill(s,p,e.count,'joueur');event(s,e.type+'_joueur',p.sector,{id:p.id,effectif:e.count})}else if(e.type==='detruire_camp'){if(!p||p.kind!=='camp'||p.status==='detruit')throw Error('Camp invalide');kill(s,p,p.pop,'joueur');p.status='detruit';event(s,'camp_detruit',p.sector,{id:p.id,faction:p.faction})}else throw Error('Événement inconnu');return snapshot(s)}
// ---------------------------------------------------------------------------
// Added for the Stirland integration (CC0, same licence). Demographic corrections, applied once a day after advanceDay.
// They do not pin any faction to a target: each one names a real pressure, so a faction can still thrive, decline,
// vanish from a region or come back.
//   orques        : rivalités de clans (deux groupes dans le même secteur se battent) ; disette des camps pleins
//   gobelins      : surpopulation (mortalité des camps trop pleins) ; prédation par les loups et les ours du secteur
//   hommes-bêtes  : capacité d'accueil des forêts (au-delà, la harde s'éclaircit)
//   morts-vivants : les réserves nécromantiques se reconstituent lentement
//   brigands      : déserteurs et fugitifs rejoignent les repaires là où l'on s'est battu, ou quand la route est peu sûre
//   Empire        : les garnisons ne dépassent pas ce que la démographie et le trésor permettent
// ---------------------------------------------------------------------------
export const REGULATION={rivalite:.004,disette:.012,surpopulation:.022,predation:1,foretSecteur:190,foret:.014,clans:.006,rituel:.1,rituelMax:60,recrue:.6,ordre:.008,vivier:.5,garnison:1.3};
export function regulate(s,R=REGULATION){
 const groups=active(s).filter(p=>p.kind!=='faune'),bySec={};
 for(const p of groups)if(p.faction==='orques')(bySec[p.sector]??=[]).push(p);
 for(const l of Object.values(bySec))if(l.length>1){let dead=0;for(const p of l)dead+=kill(s,p,stochastic(s,p.pop*R.rivalite),'rivalite');if(dead&&rand(s)<.08)event(s,'rivalite_clans',l[0].sector,{faction:'orques'})}
 for(const p of groups){
  if(p.kind==='camp'&&p.faction==='orques'&&p.pop>p.capacity*.85)kill(s,p,stochastic(s,p.pop*R.disette),'disette');
  if(p.kind==='camp'&&p.faction==='gobelins'){if(p.pop>p.capacity*.7)kill(s,p,stochastic(s,p.pop*R.surpopulation),'surpopulation');
   if(s.spots.some(a=>a.kind==='faune'&&a.sector===p.sector&&a.pop>1&&(a.species==='loup'||a.species==='ours')))kill(s,p,stochastic(s,R.predation*.5),'predation')}
  if(p.kind==='camp'&&p.faction==='morts_vivants'&&p.status==='actif')p.ritual=Math.min(R.rituelMax,Math.round(p.ritual??0)+stochastic(s,R.rituel));
 }
 // hommes-bêtes : chaque secteur de forêt ne nourrit qu'un certain nombre de bêtes (selon sa part de bois) ; au-delà les
 // ressources se raréfient ; deux clans dans le même secteur se disputent le territoire
 const hbSec={};for(const p of groups)if(p.faction==='hommes_betes')(hbSec[p.sector]??=[]).push(p);
 for(const [sec,l] of Object.entries(hbSec)){const q=s.sectors[sec],cap=Math.max(8,R.foretSecteur*((q.biomes.dense_forest??0)+.6*(q.biomes.forest??0))),tot=sum(l.map(p=>p.pop));
  if(tot>cap)for(const p of l)kill(s,p,stochastic(s,p.pop*R.foret*Math.min(3,tot/cap)),'ressources');
  if(l.length>1)for(const p of l)kill(s,p,stochastic(s,p.pop*R.clans),'clans')}
 // brigands : ils prospèrent dans la crise et déclinent quand l'ordre revient. Le vivier de recrues d'un secteur (déserteurs,
 // fugitifs, miséreux) se remplit avec les combats, l'insécurité des routes, l'alerte et la pauvreté ; un repaire y puise.
 // Là où la garnison tient la route, les bandes sont traquées et se défont.
 const trouble=new Set(s.events.filter(e=>e.jour>s.day-30&&(e.type==='affrontement'||e.type==='raid_reussi')).map(e=>e.secteur));
 for(const q of s.sectors){const crise=(trouble.has(q.id)?.5:0)+(q.neighbors.some(n=>trouble.has(n))?.2:0)+Math.max(0,.8-(q.security??1))+Math.min(.4,q.alert/150)+(q.settlements.length&&q.economy<6?.15:0);
  q.crise=crise;q.vivier=(q.vivier??0)+R.vivier*crise*(q.settlements.length?1:.5);const whole=Math.floor(q.vivier);if(whole){q.vivier-=whole;q.recruitPool=Math.min(Math.round(q.settlements.length?12+q.economy*.5:8),Math.round(q.recruitPool??0)+whole)}} // (le vivier reste un nombre entier d'hommes) // (les fugitifs gagnent aussi les secteurs sans village)
 for(const p of groups)if(p.faction==='brigands'&&p.kind==='camp'){const q=s.sectors[p.sector],near=[q,...q.neighbors.map(n=>s.sectors[n])];
  const pool=near.filter(t=>t.recruitPool>=1).sort((a,b)=>b.recruitPool-a.recruitPool)[0];
  if(pool&&p.pop<p.capacity){const n=Math.min(p.capacity-p.pop,Math.floor(pool.recruitPool),stochastic(s,R.recrue*(.3+(q.crise??0))));if(n){pool.recruitPool-=n;p.pop+=n;addLiving(s,'brigands',n,'recrutes')}}
  if((q.security??0)>.85&&q.garrison>=20)kill(s,p,stochastic(s,p.pop*R.ordre),'ordre')}
 // un nouveau repaire : quand la crise dure dans un secteur et que les fugitifs s'y sont amassés sans bande pour les
 // accueillir, ils en fondent une (au plus une tous les trente jours ; son effectif sort du vivier du secteur)
 if(s.day-(s.lastRepaire??-99)>=30){const q=s.sectors.filter(t=>t.recruitPool>=8&&(t.crise??0)>.6&&!groups.some(p=>p.faction==='brigands'&&(p.sector===t.id||t.neighbors.includes(p.sector)))).sort((a,b)=>b.crise-a.crise)[0];
  if(q){const n=Math.floor(q.recruitPool),f=FACTIONS.brigands,c=addSpot(s,{kind:'camp',faction:'brigands',mode:'regeneratif',sector:q.id,pop:n,capacity:f.minHorde*4+28,supplies:.6,fort:.1,ritual:0,cooldown:30});q.recruitPool-=n;addLiving(s,'brigands',n,'recrutes');s.lastRepaire=s.day;event(s,'repaire_fonde',q.id,{id:c.id,faction:'brigands',effectif:n})}}
 // Empire : garnisons plafonnées (les hommes en trop sont rendus à la réserve)
 const init=s.ledger.empire?.initial??0;let over=sum(s.sectors.map(q=>q.garrison))-Math.round(init*R.garnison);
 if(over>0)for(const q of [...s.sectors].sort((a,b)=>b.garrison-a.garrison)){if(over<=0)break;const n=Math.min(over,Math.max(0,q.garrison-Math.ceil(q.garrisonCap*.6)),6);if(n>0){q.garrison-=n;q.reserve+=n;addLiving(s,'empire',n,'morts');over-=n}}
 for(const p of s.spots)if(p.pop===0&&p.status==='actif')markEmpty(s,p,'regulation');
 return snapshot(s)}
export function exportWeights(s){return Object.fromEntries(Object.entries(s.brains).map(([k,b])=>[k,weights(b)]))}
export function validateWorld(s){let errors=[],ids=new Set(),actual={};for(const p of s.spots){if(ids.has(p.id))errors.push('Identifiant doublon '+p.id);ids.add(p.id);if(!Number.isInteger(p.pop)||p.pop<0||p.pop>p.capacity)errors.push('Effectif '+p.id);if((p.pop>0)!==(p.status==='actif'))errors.push('Statut '+p.id);if(!s.sectors[p.sector])errors.push('Secteur '+p.id);if(p.kind==='faune'&&p.pop!==p.males+p.females+sum(p.young.map(y=>y.n)))errors.push('Démographie '+p.id);actual[p.faction]=(actual[p.faction]??0)+p.pop}actual.empire=(actual.empire??0)+sum(s.sectors.map(q=>q.garrison))+detaches(s);for(const q of s.sectors)if(q.garrison<0||q.reserve<0||q.alert<0)errors.push('Secteur négatif '+q.id);for(const [f,l] of Object.entries(s.ledger))if((actual[f]??0)!==l.initial+l.naissances+l.recrutes-l.morts)errors.push('Bilan '+f);for(const [k,b] of Object.entries(s.brains))if([...b.w1,...b.w2,...b.b1,...b.b2].some(x=>!Number.isFinite(x)))errors.push('Poids '+k);return errors}
export function saveState(s){return JSON.stringify(s)}
export function loadState(raw){let s=JSON.parse(raw);if(s.version!==1)throw Error('Version inconnue');let e=validateWorld(s);if(e.length)throw Error(e.join('; '));return s}

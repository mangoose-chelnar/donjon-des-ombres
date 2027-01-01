// CC0 — simulation économique fictive, unités abstraites (lots / pièces).
export const GOODS={
 grain:{nom:'Céréales',base:2,spoil:.0006},farine:{nom:'Farine',base:3,spoil:.001},pain:{nom:'Pain',base:5,spoil:.045},
 viande:{nom:'Viande',base:7,spoil:.045},bois:{nom:'Bois',base:3,spoil:0},minerai:{nom:'Minerai',base:6,spoil:0},outils:{nom:'Outils',base:14,spoil:0}
};
const KEYS=Object.keys(GOODS),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sum=a=>a.reduce((s,x)=>s+x,0),empty=()=>Object.fromEntries(KEYS.map(k=>[k,0]));
const rnd=s=>{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296};
function event(s,type,data={}){s.events.push({jour:s.day,type,...data});if(s.events.length>500)s.events.shift();s.counters[type]=(s.counters[type]||0)+1}
function add(s,t,k,q){if(q>0){t.stock[k]+=q;s.ledger[k].produit+=q}}
function take(s,t,k,q,why='consomme'){q=Math.min(t.stock[k],Math.max(0,q));t.stock[k]-=q;s.ledger[k][why]+=q;return q}
function transform(s,t,k,out,qty,ratio){let q=take(s,t,k,qty,'transforme');add(s,t,out,q*ratio)}
function season(d,year=360){return Math.floor(((d-1)%year)/(year/4))}
function demand(t,k){return ({grain:t.moulin*1.1+t.pop*.002,farine:t.four*1.1,pain:t.pop*.024,viande:t.pop*.007,bois:t.pop*.003+t.forge*.08,minerai:t.forge*.55,outils:t.pop*.0008+t.champs*.005})[k]}
function target(t,k){return Math.max(2,demand(t,k)*({grain:75,farine:12,pain:4,viande:5,bois:24,minerai:24,outils:30}[k]))}
const facteurPrix=ratio=>clamp(1.13/Math.sqrt(Math.max(.12,ratio)),.45,3.8);
function price(t,k){let ratio=(t.stock[k]+.2)/(target(t,k)+.2);return GOODS[k].base*facteurPrix(ratio)}
// Prix d'équilibre d'un bien : celui que l'économie fixe quand le stock d'un lieu égale son besoin (même formule que price).
// Lu par les dialogues pour dire « cher » ou « bon marché » ; n'entre dans aucun calcul de l'économie.
export const prixEquilibre=k=>GOODS[k]?GOODS[k].base*facteurPrix(1):null;
// Disette d'un lieu, telle que les dialogues et la politique la lisent (une seule définition)
export const enDisette=t=>!!t&&(t.shortageDays>0||t.foodCoverage<.85);
export function createEconomy(region,net,options={}){
 let s={version:1,nom:region.nom,day:0,rng:(options.seed??812)>>>0,settlements:[],nodes:net.noeuds.map(n=>({id:n.id,x:n.position[0],z:n.position[2],settlement:n.agglomeration??null})),edges:net.troncons.map(e=>({id:e.id,a:e.de,b:e.vers,length:Math.max(1,e.longueur_m),grade:e.grade,points:e.points.map(p=>[p[0],p[2]]),risk:0,manualRisk:0,closedUntil:0})),convoys:[],nextId:0,history:[],events:[],counters:{},ledger:Object.fromEntries(KEYS.map(k=>[k,{initial:0,produit:0,consomme:0,transforme:0,perdu:0}])),transportFees:0,externalMoney:0,initialMoney:0,settings:{speed:options.speed??12000,capacity:options.capacity??160,maxConvoys:options.maxConvoys??45,trade:options.trade!==false},worldWidth:region.width*region.cell_m,worldHeight:region.height*region.cell_m,yearDays:options.yearDays??360,seasonOffset:options.seasonOffset??0,historyLimit:options.historyLimit??1100};
 for(const a of region.settlements){let node=s.nodes.find(n=>n.settlement===a.id);if(!node)throw Error('Localité sans noeud: '+a.id);let field=0,forest=0,rock=0,total=0;
 if(!a.suitability)for(let y=Math.max(0,a.y-10);y<=Math.min(region.height-1,a.y+10);y++)for(let x=Math.max(0,a.x-10);x<=Math.min(region.width-1,a.x+10);x++){let k=region.terrain[y*region.width+x];field+=k==='field'?1:k==='plain'?.28:0;forest+=k.includes('forest')?1:0;rock+=k==='rock'||k==='cliff'?1:0;total++}
 let pop=a.pop??([0,44,124,410,1420][a.rank]||100)*(0.85+rnd(s)*.3),p=Math.round(pop),r=a.rank,ag=a.suitability?.ag??field/Math.max(1,total),fo=a.suitability?.fo??forest/Math.max(1,total),ro=a.suitability?.ro??rock/Math.max(1,total);
 let t={id:a.id,nom:a.name??a.id,rank:r,node:node.id,x:node.x,z:node.z,pop:p,champs:Math.max(1,(r<=2?1.8:0.65)*p*(.035+ag*.22)),moulin:a.type==='mill'?p*.9:r>=3?p*.038:r===2&&rnd(s)<.45?p*.045:0,four:r>=3?p*.037:r===2?p*.030:p*.027,foret:p*(.002+fo*.047),mine:ro>.05?p*(ro*.13):0,forge:r>=3?p*.005:r===2&&rnd(s)<.3?p*.004:0,elevage:p*(.003+ag*.012),stock:empty(),prix:empty(),cash:p*35,foodCoverage:1,shortageDays:0,damage:0};
 for(const k of KEYS){t.stock[k]=target(t,k)*(.75+rnd(s)*.65);s.ledger[k].initial+=t.stock[k];t.prix[k]=price(t,k)}
 s.initialMoney+=t.cash;s.settlements.push(t)}
 record(s);return s
}
const nodeMap=s=>Object.fromEntries(s.nodes.map(n=>[n.id,n]));
const edgeMap=s=>Object.fromEntries(s.edges.map(e=>[e.id,e]));
function adjacency(s){let adj=Object.fromEntries(s.nodes.map(n=>[n.id,[]]));for(const e of s.edges){if(e.closedUntil>s.day)continue;let risk=clamp(e.risk+e.manualRisk,0,.98),cost=e.length*(1+risk*6)*(e.grade>=3?1:1.2);adj[e.a].push({to:e.b,id:e.id,cost});adj[e.b].push({to:e.a,id:e.id,cost})}return adj}
function paths(s,from,adj){let dist=Object.fromEntries(s.nodes.map(n=>[n.id,Infinity])),prev={},heap=[];
 const push=(id,d)=>{let i=heap.length;heap.push([id,d]);while(i){let p=(i-1)>>1;if(heap[p][1]<=d)break;heap[i]=heap[p];i=p}heap[i]=[id,d]};
 const pop=()=>{let root=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1][1]<heap[c][1])c++;if(heap[c][1]>=last[1])break;heap[i]=heap[c];i=c}heap[i]=last}return root};
 dist[from]=0;push(from,0);while(heap.length){let [cur,d]=pop();if(d!==dist[cur])continue;for(let edge of adj[cur])if(dist[edge.to]>d+edge.cost){dist[edge.to]=d+edge.cost;prev[edge.to]={node:cur,edge:edge.id};push(edge.to,dist[edge.to])}}return {dist,prev}}
function route(tree,from,to){let rev=[];while(from!==to){let p=tree.prev[to];if(!p)return null;rev.push({id:p.edge,from:p.node,to});to=p.node}return rev.reverse()}
export function setRoad(s,id,{risk,closedDays}={}){let e=s.edges.find(e=>e.id===id);if(!e)throw Error('Route inconnue');if(risk!==undefined)e.manualRisk=clamp(Number(risk)||0,0,.95);if(closedDays!==undefined)e.closedUntil=s.day+Math.max(0,Math.floor(closedDays));event(s,'route_modifiee',{route:id,risque:e.manualRisk,fermeeJusqua:e.closedUntil})}
// Adaptateur : ne modifie pas le gestionnaire neuronal ; risque local d'après ses secteurs.
export function syncThreats(s,province){if(!province?.sectors?.length||!province.cols||!province.rows)throw Error('Province invalide');let n=nodeMap(s);for(const e of s.edges){let x=(n[e.a].x+n[e.b].x)/2,z=(n[e.a].z+n[e.b].z)/2,ix=clamp(Math.floor(x/province.worldWidth*province.cols),0,province.cols-1),iz=clamp(Math.floor(z/province.worldHeight*province.rows),0,province.rows-1),q=province.sectors[iz*province.cols+ix];e.risk=clamp((q.alert||0)/180+(1-(q.security??1))*.42,0,.85)}}
function local(s,t){let se=season(s.day+s.seasonOffset,s.yearDays),harvest=[.20,.85,2.50,.12][se],capacity=1-t.damage*.7;
 let supply=(k,q,cap)=>add(s,t,k,Math.max(0,Math.min(q,cap-t.stock[k])));
 supply('grain',t.champs*.60*harvest*capacity,target(t,'grain')*4);
 supply('viande',t.elevage*capacity,target(t,'viande')*2);
 supply('bois',t.foret*capacity,target(t,'bois')*4);
 supply('minerai',t.mine*capacity,target(t,'minerai')*4);
 transform(s,t,'grain','farine',Math.min(t.moulin*capacity,Math.max(0,target(t,'farine')*2-t.stock.farine)),.88);
 transform(s,t,'farine','pain',Math.min(t.four*capacity,Math.max(0,target(t,'pain')*2-t.stock.pain)),1.12);
 let tools=Math.min(t.forge*capacity,t.stock.minerai,t.stock.bois*2,Math.max(0,target(t,'outils')*2-t.stock.outils)*2);
 take(s,t,'minerai',tools,'transforme');take(s,t,'bois',tools*.5,'transforme');add(s,t,'outils',tools*.55);
 let need=demand(t,'pain'),bread=take(s,t,'pain',need),grain=take(s,t,'grain',(need-bread)*1.25),meat=take(s,t,'viande',demand(t,'viande'));
 t.foodCoverage=clamp((bread+grain/1.25)/need,0,1);if(t.foodCoverage<.9){t.shortageDays++;if(t.shortageDays===1||t.shortageDays%14===0)event(s,'penurie',{localite:t.id,couverture:+t.foodCoverage.toFixed(2)})}else t.shortageDays=0;
 take(s,t,'bois',t.pop*.003);take(s,t,'outils',demand(t,'outils'));for(const k of KEYS){take(s,t,k,t.stock[k]*GOODS[k].spoil,'perdu');t.prix[k]=price(t,k)}}
function transit(s){let edges=edgeMap(s),towns=Object.fromEntries(s.settlements.map(t=>[t.id,t]));for(const c of s.convoys){if(c.status!=='route')continue;if((c.haltUntil||0)>s.day){c.wait=(c.wait||0)+1;continue} /* immobilisé (embourbé) : il attend, comme devant une route fermée */let budget=s.settings.speed;while(budget>0&&c.index<c.path.length){let seg=c.path[c.index],e=edges[seg.id];if(e.closedUntil>s.day){c.wait++;if(c.wait===1)event(s,'convoi_bloque',{convoi:c.id,route:e.id});if(c.wait>=2&&c.progress===0){let dest=towns[c.to],newPath=route(paths(s,seg.from,adjacency(s)),seg.from,dest.node);if(newPath?.length){c.path=newPath;c.index=0;c.wait=0;event(s,'convoi_devie',{convoi:c.id});continue}}break}
 c.wait=0;let distance=Math.min(budget,e.length-c.progress);let risk=clamp(e.risk+e.manualRisk,0,.95),lost=0;if(rnd(s)<risk*distance/Math.max(1,e.length)*.13*(1-.12*Math.min(5,(c.escort??0)+(c.escorteJoueur??0)))){lost=c.qty*(.12+rnd(s)*.18);c.qty-=lost;s.ledger[c.good].perdu+=lost;event(s,'perte_convoi',{convoi:c.id,route:e.id,bien:c.good,quantite:+lost.toFixed(1)})}
 c.progress+=distance;budget-=distance;if(c.progress>=e.length-.001){c.index++;c.progress=0}}
 let spoiled=c.qty*GOODS[c.good].spoil*.35;c.qty-=spoiled;s.ledger[c.good].perdu+=spoiled;
 if(c.index>=c.path.length){towns[c.to].stock[c.good]+=c.qty;c.status='livre';event(s,'livraison',{convoi:c.id,localite:c.to,bien:c.good,quantite:+c.qty.toFixed(1)});c.qty=0}}
 s.convoys=s.convoys.filter(c=>c.status==='route');}
function trade(s){if(!s.settings.trade)return;let adj=adjacency(s),trees={},incoming={},byEdge=edgeMap(s);for(const c of s.convoys){let key=c.to+':'+c.good;incoming[key]=(incoming[key]||0)+c.qty}
 let candidates=[];for(const dst of s.settlements)for(const k of KEYS){let need=target(dst,k)-dst.stock[k]-(incoming[dst.id+':'+k]||0);if(need>Math.max(1,target(dst,k)*.18))candidates.push({dst,k,need,priority:need/target(dst,k)*(k==='pain'||k==='grain'||k==='farine'?2:1)})}
 let attempts=0;for(const c of candidates)c.priority+=rnd(s)*.15;candidates.sort((a,b)=>b.priority-a.priority||a.dst.id.localeCompare(b.dst.id));for(const {dst,k,need} of candidates){if(s.convoys.length>=s.settings.maxConvoys||attempts++>=Math.max(60,s.settings.maxConvoys))break;let tree=trees[dst.node]??=paths(s,dst.node,adj),best=null;
 for(const src of s.settlements){if(src===dst||src.stock[k]<target(src,k)*1.1||!Number.isFinite(tree.dist[src.node]))continue;let cost=price(src,k)+.08+tree.dist[src.node]/12000*.32,score=price(dst,k)-cost;if(score<=.02)continue;if(!best||score>best.score)best={src,cost,score}}
 if(!best)continue;let {src,cost}=best,qty=Math.min(need,src.stock[k]-target(src,k),s.settings.capacity,dst.cash/cost);if(qty<1)continue;let path=route(tree,dst.node,src.node)?.reverse().map(e=>({id:e.id,from:e.to,to:e.from}));if(!path?.length)continue;let risk=Math.max(...path.map(q=>clamp(byEdge[q.id].risk+byEdge[q.id].manualRisk,0,.98))),escort=Math.min(3,Math.floor(risk*3+Math.min(1,qty*GOODS[k].base/650)));let payment=price(src,k)*qty;dst.cash-=cost*qty;src.cash+=payment;s.transportFees+=cost*qty-payment;src.stock[k]-=qty;let c={id:'Q'+ ++s.nextId,from:src.id,to:dst.id,good:k,qty,originalQty:qty,escort,path,index:0,progress:0,wait:0,status:'route',depart:s.day};s.convoys.push(c);event(s,'depart_convoi',{convoi:c.id,origine:src.id,destination:dst.id,bien:k,quantite:+qty.toFixed(1)})}}
// Le commerce de trade(s), reprenable : tradeBegin prépare les demandes, tradeSome en traite quelques-unes à la fois
// (dans le même ordre, avec les mêmes tirages : le résultat est celui de trade). Rend true quand tout est traité.
export function tradeBegin(s){if(!s.settings.trade)return {done:true};let adj=adjacency(s),incoming={};for(const c of s.convoys){let key=c.to+':'+c.good;incoming[key]=(incoming[key]||0)+c.qty}
 let candidates=[];for(const dst of s.settlements)for(const k of KEYS){let need=target(dst,k)-dst.stock[k]-(incoming[dst.id+':'+k]||0);if(need>Math.max(1,target(dst,k)*.18))candidates.push({dst,k,need,priority:need/target(dst,k)*(k==='pain'||k==='grain'||k==='farine'?2:1)})}
 for(const c of candidates)c.priority+=rnd(s)*.15;candidates.sort((a,b)=>b.priority-a.priority||a.dst.id.localeCompare(b.dst.id));return {adj,byEdge:edgeMap(s),trees:{},candidates,i:0,attempts:0,done:!candidates.length}}
export function tradeSome(s,st,count=8){if(st.done)return true;for(let n=0;n<count;n++){if(st.i>=st.candidates.length){st.done=true;break}const {dst,k,need}=st.candidates[st.i++];
 if(s.convoys.length>=s.settings.maxConvoys||st.attempts++>=Math.max(60,s.settings.maxConvoys)){st.done=true;break}let tree=st.trees[dst.node]??=paths(s,dst.node,st.adj),best=null;
 for(const src of s.settlements){if(src===dst||src.stock[k]<target(src,k)*1.1||!Number.isFinite(tree.dist[src.node]))continue;let cost=price(src,k)+.08+tree.dist[src.node]/12000*.32,score=price(dst,k)-cost;if(score<=.02)continue;if(!best||score>best.score)best={src,cost,score}}
 if(!best)continue;let {src,cost}=best,qty=Math.min(need,src.stock[k]-target(src,k),s.settings.capacity,dst.cash/cost);if(qty<1)continue;let path=route(tree,dst.node,src.node)?.reverse().map(e=>({id:e.id,from:e.to,to:e.from}));if(!path?.length)continue;let risk=Math.max(...path.map(q=>clamp(st.byEdge[q.id].risk+st.byEdge[q.id].manualRisk,0,.98))),escort=Math.min(3,Math.floor(risk*3+Math.min(1,qty*GOODS[k].base/650)));let payment=price(src,k)*qty;dst.cash-=cost*qty;src.cash+=payment;s.transportFees+=cost*qty-payment;src.stock[k]-=qty;let c={id:'Q'+ ++s.nextId,from:src.id,to:dst.id,good:k,qty,originalQty:qty,escort,path,index:0,progress:0,wait:0,status:'route',depart:s.day};s.convoys.push(c);event(s,'depart_convoi',{convoi:c.id,origine:src.id,destination:dst.id,bien:k,quantite:+qty.toFixed(1)})}
 return st.done}
export function record(s){let total=empty(),prices=empty();for(const t of s.settlements)for(const k of KEYS){total[k]+=t.stock[k];prices[k]+=price(t,k)/s.settlements.length}let snap={jour:s.day,saison:season(Math.max(1,s.day+s.seasonOffset),s.yearDays),stocks:total,prix:prices,couverture:sum(s.settlements.map(t=>t.foodCoverage*t.pop))/sum(s.settlements.map(t=>t.pop)),localitesEnPenurie:s.settlements.filter(t=>t.foodCoverage<.9).length,convois:s.convoys.length};s.history.push(snap);if(s.history.length>s.historyLimit)s.history.shift();return snap}
// La même journée que tick(s,1), en trois temps, pour l'étaler : dayBegin (convois), dayLocal (production et
// consommation des marchés i0 à i1, dans l'ordre), dayEnd (commerce et relevé). L'ordre des opérations est celui de tick.
export function dayBegin(s){s.day++;transit(s)}
export function dayLocal(s,i0=0,i1=s.settlements.length){for(let i=i0;i<Math.min(i1,s.settlements.length);i++)local(s,s.settlements[i])}
export function dayEnd(s){trade(s);record(s)}
export function tick(s,days=1){if(!Number.isInteger(days)||days<1||days>4000)throw Error('Durée invalide');for(let i=0;i<days;i++){s.day++;transit(s);for(const t of s.settlements)local(s,t);trade(s);record(s)}return s}
export function applyRaid(s,id,severity=.3){let t=s.settlements.find(t=>t.id===id);if(!t)throw Error('Localité inconnue');severity=clamp(severity,0,.8);for(const k of KEYS)take(s,t,k,t.stock[k]*severity,'perdu');t.damage=clamp(t.damage+severity,0,.9);event(s,'raid_abstrait',{localite:id,gravite:severity})}
export function repair(s,id,amount=.1){let t=s.settlements.find(t=>t.id===id);if(!t)throw Error('Localité inconnue');let q=Math.min(t.damage,Math.max(0,amount),t.stock.bois/5,t.stock.outils/2);take(s,t,'bois',q*5);take(s,t,'outils',q*2);t.damage-=q;event(s,'reparation',{localite:id,quantite:q})}
export function validate(s){let errors=[];for(const k of KEYS){let l=s.ledger[k],actual=sum(s.settlements.map(t=>t.stock[k]))+sum(s.convoys.filter(c=>c.good===k).map(c=>c.qty)),expected=l.initial+l.produit-l.consomme-l.transforme-l.perdu;if(!Number.isFinite(actual)||Math.abs(actual-expected)>1e-5*Math.max(1,expected))errors.push('Bilan '+k);for(const t of s.settlements)if(!Number.isFinite(t.stock[k])||t.stock[k]<-1e-8)errors.push('Stock '+t.id+' '+k)}let cash=sum(s.settlements.map(t=>t.cash))+s.transportFees;if(Math.abs(cash-s.initialMoney-(s.externalMoney??0))>1e-5*Math.max(1,cash)||s.settlements.some(t=>!Number.isFinite(t.cash)||t.cash<-.001))errors.push('Monnaie');return errors}
export function save(s){return JSON.stringify(s)}
export function load(json){let s=JSON.parse(json);if(s.version!==1||!Array.isArray(s.settlements)||validate(s).length)throw Error('Sauvegarde invalide');return s}

export function rationOffer(s,id,base=4){let t=s.settlements.find(t=>t.id===id);if(!t)return null;let good=t.stock.pain>=1?'pain':t.stock.grain>=1.25?'grain':null;return {good,qty:good==='grain'?1.25:1,price:Math.max(1,Math.round(base*clamp(price(t,'pain')/GOODS.pain.base,.65,2.4)))}}
export function sellRation(s,id,paid){let t=s.settlements.find(t=>t.id===id),offer=rationOffer(s,id);if(!offer?.good||!Number.isFinite(paid)||paid<0)return false;take(s,t,offer.good,offer.qty);t.cash+=paid;s.externalMoney=(s.externalMoney??0)+paid;return true}

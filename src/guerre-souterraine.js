// Guerre agrégée, par galerie et cité. Aucun habitant simulé, aucun soldat de surface créé.
// Les cases de combat sont des places de garnison, pas une seconde population.
import {RESEAUX,zoneDuReseau} from './reseaux-souterrains.js';
import {CITES,zoneDeCite} from './cites-souterraines.js';
import {lieuRemarquable} from './lieux-remarquables.js';
import {apparenceDe} from './apparence.js';

export const FACTIONS_SOUS_SOL={
 nains:{nom:'nains',cadence:5,force:1.55,minimum:2,types:[]},
 'hommes-rats':{nom:'hommes-rats',cadence:3,force:1.05,minimum:1,types:['skaven','skaven_frondeur','rat']},
 'peaux-vertes':{nom:'peaux-vertes',cadence:4,force:1.3,minimum:1,types:['gobelin','gobelin_archer','hobgobelin']},
 'morts-vivants':{nom:'morts-vivants',cadence:7,force:1.25,minimum:2,types:['squelette','squelette_archer','goule']},
 brigands:{nom:'brigands',cadence:6,force:.95,minimum:2,types:['brigand','brigand_tireur','rat']},
 faune:{nom:'faune',cadence:Infinity,force:.55,minimum:1,types:['rat_sauvage','rat','loup']},
 libre:{nom:'libre',cadence:Infinity,force:0,minimum:0,types:[]}
};
const natif=c=>c.civil?'nains':c.type==='boyau'?'hommes-rats':c.type==='crypte'?'morts-vivants':'brigands';
export const grapheSouterrain=(edges=RESEAUX,cites=CITES)=>{
 const nodes={},ends=new Map();
 for(const e of edges){nodes[e.id]={id:e.id,kind:'galerie',type:e.p,owner:e.faction,cap:6,edge:e,neighbors:[]};
  for(const a of [e.a,e.b]){if(!ends.has(a))ends.set(a,[]);ends.get(a).push(e.id);}}
 for(const l of ends.values())for(const a of l)for(const b of l)if(a!==b&&!nodes[a].neighbors.includes(b))nodes[a].neighbors.push(b);
 for(const c of cites){if(!nodes[c.edge])continue;nodes[c.id]={id:c.id,kind:'cite',type:c.type,owner:natif(c),cap:24,cite:c,neighbors:[c.edge]};nodes[c.edge].neighbors.push(c.id);}
 for(const n of Object.values(nodes))n.neighbors.sort();
 return nodes;
};
export const GRAPHE_SOUTERRAIN=grapheSouterrain();
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296};
export const effectifSousSol=r=>r?.slots?.filter(x=>x!==null).length??0;
const capOf=n=>n.cap;
export function creerGuerreSouterraine(day=0,graph=GRAPHE_SOUTERRAIN){
 const nodes={};
 for(const n of Object.values(graph)){
  const count=n.kind==='cite'&&n.owner==='nains'?16:n.cap;
  nodes[n.id]={owner:n.owner,slots:Array.from({length:capOf(n)},(_,i)=>i<count?0:null),serial:0,reserve:n.kind==='cite'?n.owner==='nains'?16:24:0,last:day-10,alerte:day-100};
 }
 return {version:1,day,nodes,watch:{},events:[],bilan:{pertes:0,recrues:0,prises:0,transferts:0,signaux:0,sieges:0}};
}
export function assurerGuerre(sim,flags){
 if(!sim)return null;
 if(!sim.guerreSouterraine||sim.guerreSouterraine.version!==1)sim.guerreSouterraine=creerGuerreSouterraine(sim.day??0);
 const w=sim.guerreSouterraine;
 // Anciennes sauvegardes : les morts V1 sont importés une seule fois.
 if(flags&&!w.legacyImport){for(const n of Object.values(GRAPHE_SOUTERRAIN)){
   const r=w.nodes[n.id];if(!r||n.owner==='nains')continue;
   for(const [zone,cfg,offset] of zonesInitiales(n)){
    cellulesCombat(cfg,n).forEach(([x,y],i)=>{if(flags.dead?.[zone+':'+x+','+y]&&r.slots[offset+i]===0)tuerSousSol(w,n.id,offset+i,0);});
   }
  }w.legacyImport=true;}
 return w;
}
function zonesInitiales(n){if(n.kind==='galerie')return [['reseau:'+n.id,zoneDuReseau(n.edge),0]];return [1,2].map(level=>['cite:'+n.id+':'+level,zoneDeCite(n.cite,level),(level-1)*12]);}
function cellulesCombat(cfg,n){
 if(n.kind==='cite')return [[3,2],[23,2],[3,15],[23,15]].flatMap(([x,y])=>[0,1,2].map(j=>[x+2+j*2,y+3]));
 const cells=[];cfg.map.forEach((row,y)=>[...row].forEach((ch,x)=>{if(cfg.letters[ch])cells.push([x,y])}));return cells;
}
const ev=(w,type,node,data={})=>{w.events.push({jour:w.day,type,node,...data});if(w.events.length>100)w.events.shift();};
function retirer(r,n){let gone=0;for(let i=r.slots.length-1;i>=0&&gone<n;i--)if(r.slots[i]!==null){r.slots[i]=null;gone++;}return gone;}
function ajouter(r,n){let added=0;for(let i=0;i<r.slots.length&&added<n;i++)if(r.slots[i]===null){r.slots[i]=++r.serial;added++;}return added;}
function vide(r){if(!effectifSousSol(r))r.owner='libre';}
export function tuerSousSol(w,id,slot,token){
 const r=w?.nodes?.[id];if(!r||!Number.isInteger(slot)||r.slots[slot]!==token||token===null||r.owner==='nains')return false;
 r.slots[slot]=null;w.bilan.pertes++;r.alerte=w.day;ev(w,'perte_joueur',id,{faction:r.owner});vide(r);return true;
}
const preference=(f,n)=>{
 if(f==='nains')return n.owner==='nains'?5:['mine','voie'].includes(n.type)?3:-3;
 if(f==='hommes-rats')return ['boyau','secret','mine'].includes(n.type)?4:n.type==='crypte'?-1:1;
 if(f==='peaux-vertes')return ['mine','voie'].includes(n.type)?4:n.type==='crypte'?-2:1;
 if(f==='morts-vivants')return ['crypte','secret'].includes(n.type)?4:0;
 if(f==='brigands')return ['secret','mine'].includes(n.type)?4:n.kind==='galerie'?1:-2;
 return -5;
};
// Un ordre par noeud et par jour. Déplacement = retrait à l'origine et ajout à la destination.
// Les garnisons n'apparaissent que par recrutement local borné (réserves de cités) ou transfert.
export function avancerGuerre(w,day,graph=GRAPHE_SOUTERRAIN,active=null){
 if(!w||day<=w.day)return false;
 w.day=day;const touched=new Set(active?[active]:[]);
 const ids=Object.keys(graph).sort((a,b)=>hash(a+':'+day)-hash(b+':'+day)||a.localeCompare(b));
 for(const id of ids){
  const n=graph[id],r=w.nodes[id];if(!r||touched.has(id))continue;
  const f=r.owner,p=FACTIONS_SOUS_SOL[f],pop=effectifSousSol(r);
  if(!p||!pop||!Number.isFinite(p.cadence))continue;
  // Les réserves de la cité d'origine seulement. Aucun recrutement en territoire conquis.
  if(n.kind==='cite'&&f===n.owner&&day-r.alerte>=14&&day%45===Math.floor(hash(id)*45))r.reserve=Math.min(24,r.reserve+1);
  if(n.kind==='cite'&&f===n.owner&&r.reserve>0&&pop<n.cap&&day-r.alerte>=4&&day%Math.max(7,p.cadence*2)===Math.floor(hash(id)*Math.max(7,p.cadence*2))){
   const count=ajouter(r,Math.min(r.reserve,2));r.reserve-=count;w.bilan.recrues+=count;if(count)ev(w,'recrutement',id,{faction:f,count});touched.add(id);continue;
  }
  if(day-r.last<p.cadence||pop<=p.minimum)continue;
  const candidates=n.neighbors.filter(other=>!touched.has(other)&&w.nodes[other]).map(other=>{
   const t=graph[other],q=w.nodes[other],np=effectifSousSol(q),pref=preference(f,t);
   // Les nains ne prennent que des voies de pierre, mines et leurs anciennes cités.
   if(f==='nains'&&pref<0)return null;
   const move=Math.min(pop-p.minimum,Math.max(1,Math.floor(pop*.55)),t.cap);
   if(q.owner===f){const room=t.cap-np,equal=Math.floor((pop*t.cap-np*n.cap)/(n.cap+t.cap));return room>0&&equal>0&&pop/n.cap>np/t.cap+.25?{other,score:pref*.5+room/t.cap,move:Math.min(room,move,equal),peace:true}:null;}
   if(q.owner==='libre')return {other,score:pref+3+hash(id+other+day),move,peace:true};
   // Éviter les attaques suicidaires ; les hommes-rats sont plus opportunistes.
   const defence=np*(FACTIONS_SOUS_SOL[q.owner]?.force||1)*(t.kind==='cite'?1.25:1);
   const ratio=move*p.force/Math.max(1,defence);
   if(ratio<(f==='hommes-rats'?.57:.8))return n.kind==='galerie'&&t.kind==='cite'&&pref>=1&&pop>=3?{other,score:pref*.5,move,siege:true}:null;
   return {other,score:pref+ratio*2+hash(id+other+day),move,peace:false};
  }).filter(Boolean).sort((a,b)=>b.score-a.score||a.other.localeCompare(b.other));
  const order=candidates[0];if(!order||order.score<0)continue;
  const q=w.nodes[order.other],t=graph[order.other];r.last=day;touched.add(id);touched.add(t.id);
  if(order.siege){
   // Le blocus consomme les réserves du défenseur. Des sorties de la garnison
   // infligent des pertes ; le siège cesse si l'assaillant ne tient plus le passage.
   r.alerte=q.alerte=day;q.last=day;q.siege={faction:f,origine:id,jour:day};
   w.bilan.sieges=(w.bilan.sieges||0)+1;
   if(q.reserve>0)q.reserve=Math.max(0,q.reserve-2);else w.bilan.pertes+=retirer(q,1);
   if(hash(id+t.id+day+':sortie')<.32)w.bilan.pertes+=retirer(r,1);
   ev(w,'siege',t.id,{faction:f,contre:q.owner,origine:id});vide(r);vide(q);continue;
  }
  if(order.peace){
   const old=q.owner,number=retirer(r,order.move);q.owner=f;delete q.siege;ajouter(q,number);q.last=day;w.bilan.transferts+=number;
   if(old==='libre'){w.bilan.prises++;ev(w,'prise',t.id,{faction:f,ancien:old,origine:id});}
   continue;
  }
  r.alerte=q.alerte=day;q.last=day;
  const def=effectifSousSol(q),attack=order.move*p.force*(.85+hash(id+t.id+day)*.3),defense=def*(FACTIONS_SOUS_SOL[q.owner]?.force||1)*(t.kind==='cite'?1.25:1),ancien=q.owner;
  const lossA=Math.min(order.move,Math.max(1,Math.round(defense/(p.force+1)*.55))),lossD=Math.min(def,Math.max(1,Math.round(attack/((FACTIONS_SOUS_SOL[ancien]?.force||1)+1)*.65)));
  w.bilan.pertes+=retirer(r,lossA)+retirer(q,lossD);
  ev(w,'combat',t.id,{faction:f,contre:ancien,origine:id,pertesA:lossA,pertesD:lossD});
  const survivors=order.move-lossA;
  // Pas d'armée téléportée : la prise exige un seuil vidé et des survivants réels.
  if(effectifSousSol(q)===0&&survivors>0){const count=retirer(r,survivors);q.owner=f;delete q.siege;ajouter(q,count);w.bilan.prises++;w.bilan.transferts+=count;ev(w,'prise',t.id,{faction:f,ancien,origine:id});}
  vide(r);vide(q);
 }
 return true;
}
// L'Empire s'appuie sur le guet existant. Seuls les débouchés surveillés peuvent
// produire un signal. Les accès restent praticables en sortie (pas de joueur piégé).
export function surveillerSouterrains(w,sectorAt,signal,graph=GRAPHE_SOUTERRAIN){
 const secteurs=new Set();
 for(const n of Object.values(graph)){if(n.kind!=='galerie')continue;const r=w.nodes[n.id];if(!r)continue;
  for(const site of [n.edge.a,n.edge.b]){const loc=lieuRemarquable(site);if(!loc)continue;const q=sectorAt(loc.gx,loc.gz),key=n.id+'|'+site;
   if(!q||q.garrison<8||secteurs.has(q.id))continue;
   const hostile=['hommes-rats','peaux-vertes','morts-vivants','brigands'].includes(r.owner)&&effectifSousSol(r)>=3;
   if(!hostile||w.day-r.alerte>3&&hash(key+':'+w.day)>.08)continue;
   const o=w.watch[key]??={last:-100,until:-1,anchor:loc.proche,sector:q.id};
   if(w.day-o.last<8)continue;
   secteurs.add(q.id);o.last=w.day;o.faction=r.owner;w.bilan.signaux++;signal?.(q.id,12,r.owner);
   if(q.garrison>=12&&q.alert>=40){o.until=w.day+3;ev(w,'seuil_condamne',n.id,{site,anchor:loc.proche,faction:r.owner});}
   else ev(w,'signal',n.id,{site,anchor:loc.proche,faction:r.owner});
  }
 }
}
// Les petites incursions sortent d'une garnison réelle. L'adaptateur de surface
// doit fournir une localité proche du débouché et enregistrer UN événement de raid.
export function incursionsSouterraines(w,resoudre,emit,graph=GRAPHE_SOUTERRAIN,active=null){
 const villages=new Set();
 for(const n of Object.values(graph)){
  if(n.kind!=='galerie'||n.id===active)continue;
  const r=w.nodes[n.id],pop=effectifSousSol(r);if(pop<4||!['hommes-rats','peaux-vertes','brigands','morts-vivants'].includes(r.owner)||w.day-(r.raidDay??-100)<28)continue;
  if(hash(n.id+':incursion:'+w.day)>.012)continue;
  const site=[n.edge.a,n.edge.b].map(id=>({id,t:resoudre(id)})).filter(({id,t})=>t&&t.distance<=3500&&!villages.has(t.id)&&!seuilCondamne(w,n.id,id)).sort((a,b)=>a.t.distance-b.t.distance)[0];
  if(!site)continue;const t=site.t,faction=r.owner;
  const chance=Math.max(.08,Math.min(.62,.27+pop*.055-t.garrison*.009));
  const success=hash(n.id+':issue:'+w.day)<chance;
  const pertes=success?0:Math.min(2,pop-1);
  // Réussite = retour des survivants ; échec = pertes de la garnison, pas de troupe de surface créée.
  r.raidDay=w.day;r.alerte=w.day;w.bilan.pertes+=retirer(r,pertes);vide(r);villages.add(t.id);
  w.bilan.incursions=(w.bilan.incursions||0)+1;
  ev(w,success?'incursion_reussie':'incursion_repoussee',n.id,{faction,localite:t.id,pertes});
  emit?.({secteur:t.secteur,localite:t.id,faction,id:'souterrain:'+n.id,succes:success});
 }
}
export const seuilCondamne=(w,edge,site)=>!!w&&w.watch?.[edge+'|'+site]?.until>w.day;
export function signalLocalSousSol(w,id){if(!w||!id)return null;return Object.values(w.watch||{}).filter(o=>o.anchor===id&&w.day-o.last<=3).sort((a,b)=>b.last-a.last)[0]||null;}
export function etatSousSol(w,id){const r=w?.nodes?.[id];if(!r)return null;return {owner:r.owner,effectif:effectifSousSol(r),alerte:w.day-r.alerte<=3,siege:r.siege&&w.day-r.siege.jour<=7&&w.nodes[r.siege.origine]?.owner===r.siege.faction,jour:w.day};}
// Projection du registre sur le plan original. Les identifiants V1 des premiers
// occupants sont conservés ; un renfort reçoit un nouveau numéro, jamais un mort ressuscité.
export function decorerGuerre(cfg,id,w){
 const node=cfg.cite||cfg.reseau,n=GRAPHE_SOUTERRAIN[node],r=w?.nodes?.[node];if(!n||!r)return cfg;
 const level=cfg.cite?Number(id.split(':').at(-1)):1,offset=(level-1)*12,cells=cellulesCombat(cfg,n),g=cfg.map.map(row=>[...row]);
 const faction=FACTIONS_SOUS_SOL[r.owner]||FACTIONS_SOUS_SOL.libre;
 cfg.guerre={node,owner:r.owner,jour:w.day};cfg.guerreSpawns={};cfg.spawnIds={};cfg.sub+=' · '+(r.owner==='libre'?'dégagée':faction.nom)+' · '+(etatSousSol(w,node).siege?'sous siège':w.day-r.alerte<=3?'combat récent':'contrôle établi');
 if(!cfg.anchor&&n.edge)cfg.anchor=lieuRemarquable(n.edge.a)?.proche;
 // Les civils restent en sécurité seulement dans leur colonie tenue par les nains.
 cfg.npcs=r.owner==='nains'&&n.cite?.civil?(cfg.npcs||[]).filter(npc=>npc.role!=='guard'):[];
 const original={...cfg.letters};cfg.letters={...original};
 for(let i=0;i<cells.length;i++){const [x,y]=cells[i],slot=offset+i,token=r.slots[slot],old=g[y][x];g[y][x]='.';if(token===null||token===undefined)continue;
  if(r.owner==='nains'){
   // Pas de PNJ civil sur une case de garde.
   const gz=cfg.cite?y+1.5:y+.5;
   const key='garde:'+node+':'+slot+':'+token,spec=apparenceDe(key,'homme',35,{race:'nain',metier:'garde',aisance:1});
   cfg.npcs.push({id:key,name:'Garde du seuil',title:'Garde nain',role:'guard',race:'nain',citeSouterraine:cfg.cite,souterrainNode:node,x:x+.5,z:gz,h:1.35,art:{kind:'perso',spec},face:spec.portrait,geste:'garde'});continue;
  }
  if(!faction.types.length)continue;
  // Conserver le type initial exact des galeries et cités V1 si l'occupant n'a pas changé.
  const type=token===0&&r.owner===n.owner&&original[old]?original[old]:faction.types[i%faction.types.length];
  const marker='hijklmnopqrs'[i];g[y][x]=marker;cfg.letters[marker]=type;
  const coord=id+':'+x+','+y,spawnId=token===0?coord:coord+':u'+token;
  cfg.spawnIds[coord]=spawnId;cfg.guerreSpawns[spawnId]={node,slot,token};
 }
 cfg.map=g.map(row=>row.join(''));return cfg;
}

export function rapportGuerre(w,graph=GRAPHE_SOUTERRAIN){
 if(!w)return null;
 const factions={},cites=[];for(const [id,r] of Object.entries(w.nodes)){const n=graph[id];if(!n)continue;const f=factions[r.owner]??={galeries:0,cites:0,combattants:0};f[n.kind==='cite'?'cites':'galeries']++;f.combattants+=effectifSousSol(r);if(n.kind==='cite')cites.push({id,nom:n.cite?.name||id,...etatSousSol(w,id)});}
 return {jour:w.day,factions,cites,bilan:{...w.bilan},incidents:w.events.slice(-20)};
}

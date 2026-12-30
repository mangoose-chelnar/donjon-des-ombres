// Réseau déterministe : topologie seule en mémoire provinciale, galeries bâties à la demande.
// Identifiants indépendants de l'ordre des visites. Les cartes des donjons gardent toutes leurs cases.
import {LIEUX,lieuRemarquable} from './lieux-remarquables.js';
import {descriptionSouterrain,graine,alea,distances,idDonjon} from './donjons.js';
export const PROFILS_RESEAU={
 voie:{nom:'Ancienne voie de pierre',faction:'peaux-vertes',monstres:['gobelin','gobelin_archer','hobgobelin'],modules:['nain_pilier','nain_relief','nain_forge'],plafond:4.7},
 boyau:{nom:'Boyaux des fouisseurs',faction:'hommes-rats',monstres:['skaven','skaven_frondeur','rat'],modules:['rat_nid','rat_cache','rat_lanterne'],plafond:3},
 mine:{nom:'Galerie minière profonde',faction:'peaux-vertes',monstres:['gobelin','gobelin_archer','rat'],modules:['mine_berline','mine_treuil'],plafond:3.5},
 crypte:{nom:'Passage funéraire',faction:'morts-vivants',monstres:['squelette','squelette_archer','goule'],modules:['crypte_urne','crypte_ossuaire'],plafond:3.6},
 faille:{nom:'Faille naturelle',faction:'faune',monstres:['rat_sauvage','rat','loup'],modules:['cave_stalagmites','cave_cristaux'],plafond:4.3},
 secret:{nom:'Passage ancien dissimulé',faction:'brigands',monstres:['brigand','brigand_tireur','rat'],modules:['rat_cache','cave_eboulis'],plafond:3.2}
};
const profil=(a,b)=>{const t=[a.type,b.type];if(t.includes('galeries_rats')||t.includes('egouts'))return 'boyau';if(t.includes('mine'))return 'mine';if(t.includes('forteresse'))return 'voie';if(t.every(x=>x==='crypte'))return 'crypte';if(t.includes('caverne'))return 'faille';return 'secret';};
export function construireReseau(sites=LIEUX){
 const nodes=sites.map(s=>({s,d:descriptionSouterrain(s)})).filter(o=>o.d).sort((a,b)=>a.s.id.localeCompare(b.s.id)), candidates=[];
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
  const a=nodes[i],b=nodes[j],km=Math.hypot(a.s.gx-b.s.gx,a.s.gz-b.s.gz)/1000,p=profil(a.d,b.d);
  const max={voie:48,boyau:38,mine:34,crypte:11,faille:18,secret:12}[p];
  if(km>max||km<.3)continue;
  const seed=graine(a.s.id+'|'+b.s.id),same=a.d.type===b.d.type;
  // Les voies principales préfèrent une origine commune. Les réseaux funéraires restent rares.
  if((p==='crypte'||p==='secret')&&seed%100>=35)continue;
  if(p==='boyau'&&!same&&!['egouts','galeries_rats','mine','caverne'].includes(a.d.type===b.d.type?a.d.type:(['egouts','galeries_rats'].includes(a.d.type)?b.d.type:a.d.type)))continue;
  candidates.push({id:'rs-'+seed.toString(36),a:a.s.id,b:b.s.id,p,km:Math.round(km*10)/10,score:km*(same?.62:1),seed});
 }
 const deg=new Map(),edges=[];
 for(const e of candidates.sort((a,b)=>a.score-b.score||a.id.localeCompare(b.id))){
  if((deg.get(e.a)||0)>=2||(deg.get(e.b)||0)>=2)continue;
  edges.push({...e,minutes:Math.ceil(e.km*1.25/3.2*60),faction:PROFILS_RESEAU[e.p].faction});
  for(const id of [e.a,e.b])deg.set(id,(deg.get(id)||0)+1);
 }
 return edges.sort((a,b)=>a.id.localeCompare(b.id));
}
export const RESEAUX=construireReseau(),byId=new Map(RESEAUX.map(e=>[e.id,e]));
export const reseau=id=>byId.get(id);
export const liensDuSite=id=>RESEAUX.filter(e=>e.a===id||e.b===id);
export const autreBout=(e,id)=>e.a===id?e.b:e.a===id?e.a:null;
export const zoneReseau=e=>'reseau:'+e.id;
export const marqueSite=(e,id)=>String(liensDuSite(id).findIndex(q=>q.id===e.id));
export const marqueBout=(e,id)=>e.a===id?'0':'1';
const N4=[[1,0],[-1,0],[0,1],[0,-1]];
// Ne remplace que des cases libres, jamais un coffre, porte, ennemi, piège ou escalier.
export function raccorderDonjon(zones,id,d){
 for(const cfg of Object.values(zones))cfg.reseauxVersion=1;
 const e=liensDuSite(id);if(!e.length)return zones;
 const z=zones[idDonjon(id,d.niveaux)],g=z.map.map(r=>r.split('')),entry=g.flatMap((row,y)=>row.map((ch,x)=>'<+'.includes(ch)?[x,y]:null).filter(Boolean))[0],ds=distances(g,entry);
 const free=(x,y)=>g[y]?.[x]==='.';const cand=[];
 for(let y=1;y<g.length-1;y++)for(let x=1;x<g[y].length-1;x++)if(free(x,y)&&ds[y][x]>=3&&N4.some(([i,j])=>free(x+i,y+j))&&!z.dangers?.some(a=>Math.hypot(a.x-x-.5,a.z-y-.5)<1.25)){
  const near= N4.filter(([i,j])=>free(x+i,y+j)).length;
  cand.push({x,y,score:ds[y][x]+(near>=2?8:0)});
 }
 cand.sort((a,b)=>b.score-a.score||a.y-b.y||a.x-b.x);
 for(const q of e){const a=cand.shift();if(!a)throw Error('Aucun seuil libre : '+id);const ch=marqueSite(q,id);g[a.y][a.x]=ch;
  // Évite deux interactions superposées, même dans une petite chambre.
  for(let k=cand.length-1;k>=0;k--)if(Math.hypot(cand[k].x-a.x,cand[k].y-a.y)<2)cand.splice(k,1);
  z.links[ch]={to:zoneReseau(q),link:marqueBout(q,id),label:'Entrer : '+PROFILS_RESEAU[q.p].nom,reseau:q.id,depuis:id};
  z.features=z.features?.filter(f=>Math.hypot(f.x-a.x-.5,f.z-a.y-.5)>1.3);
 }
 z.map=g.map(row=>row.join(''));return zones;
}
// Galerie jouable condensée, deux extrémités, chambres de garde, longueur réelle en temps de voyage.
export function zoneDuReseau(e){
 const p=PROFILS_RESEAU[e.p],R=alea(e.seed),W=30+Math.floor(R()*9),H=11,g=Array.from({length:H},()=>Array(W).fill('#')),mid=5,features=[],letters={a:p.monstres[0],b:p.monstres[1],c:p.monstres[2]};
 for(let x=1;x<W-1;x++)for(let y=mid-1;y<=mid+1;y++)g[y][x]='.';
 for(const x of [Math.floor(W*.28),Math.floor(W*.55),Math.floor(W*.78)]){
  for(let xx=x-2;xx<=x+2;xx++)for(let y=2;y<=8;y++)g[y][xx]='.';
  for(let j=0;j<2;j++){const y=j?7:3;g[y][x]=['a','b','c'][Math.floor(R()*3)];features.push({id:p.modules[Math.floor(R()*p.modules.length)],x:x-1.6,z:y+.5,yaw:0,scale:.7});}
 }
 g[mid][1]='0';g[mid][W-2]='1';g[mid-1][Math.floor(W/2)]='T';
 const links={};
 for(const id of [e.a,e.b]){const d=descriptionSouterrain(lieuRemarquable(id));links[marqueBout(e,id)]={to:idDonjon(id,d.niveaux),link:marqueSite(e,id),label:'Franchir le seuil',reseau:e.id,vers:id};}
 return {kind:'dungeon',reseau:e.id,name:p.nom,sub:e.km.toFixed(1)+' km · galerie condensée',map:g.map(r=>r.join('')),letters,chests:[],links,features,souterrainVersion:3,wallH:p.plafond,cell:4,ambient:.14,look:{wall:['rock',1,0x897d70],floor:['flag',1,0x84775f],ceil:['rock',1,0x70685c]},startYaw:0};
}
export function entrerReseau(flags,e,site){const t=flags.reseauxSouterrains??={};const r=t[e.id]??={decouvert:true,traverse:0};r.origine=site;return r;}
export function quitterReseau(flags,e,site){const r=(flags.reseauxSouterrains??={})[e.id]??={decouvert:true,traverse:0};const passage=r.origine&&r.origine!==site;if(passage)r.traverse++;delete r.origine;return passage?e.minutes:0;}
export function occupationReseau(e,flags){const cfg=zoneDuReseau(e),id=zoneReseau(e),total=cfg.map.join('').split('').filter(ch=>cfg.letters[ch]).length;let vivants=0;cfg.map.forEach((row,y)=>[...row].forEach((ch,x)=>{if(cfg.letters[ch]&&!flags?.dead?.[id+':'+x+','+y])vivants++;}));return {faction:vivants?e.faction:'libre',vivants,total};}

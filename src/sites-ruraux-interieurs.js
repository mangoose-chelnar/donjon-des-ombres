import {apparenceDe} from './apparence.js';
// Intérieurs modulaires originaux. Les plans sont en cases, Y vertical dans le moteur.
import {graine,genererNiveau,alea} from './donjons.js';
import {pnjRural,siteRural} from './sites-ruraux.js';
import {horaireRural,ruralRecord} from './sites-ruraux-vie.js';
export const RURAL_RECIPES={
 hameau:['t_bed','t_table_long','t_chair_slat','t_chest','t_cupboard'],
 ferme:['t_bed','t_table_long','t_sack_pile','t_crate_produce','t_cauldron'],
 moulin:['t_sack_pile','t_barrel','workbench','t_crate_stack','t_bed'],
 mine:['t_bed','t_bed','t_chest','t_bucket','t_crate_stack'],
 carriere:['workbench','t_bucket','t_crate_large','t_bed','t_chest'],
 charbonniere:['t_bed','t_woodpile','t_bucket','t_sack','t_stool_three'],
 scierie:['workbench','t_woodpile','t_crate_large','t_bed','t_stool_square'],
 bergerie:['hay_pile','t_bucket','t_bed','t_chest','t_table_long'],
 etable:['hay_pile','hay_pile','t_bucket','t_bed','t_chest'],
 porcherie:['t_bucket','t_sack_pile','t_bed','t_stool_three','t_chest'],
 verger:['t_crate_produce','q_farmcrate_apple','t_bed','t_table_long','t_sack'],
 relais:['t_bed','t_bed','t_table_long','t_chair_slat','t_barrel']
};
export const ruralInteriorBase=(id,door)=>'rural-interior:'+id+':'+door;
export const ruralInteriorId=(base,n=1)=>base+':'+n;
export function planLogisRural(s,door,ruin=false){
 const seed=graine(s.id+':'+door),R=alea(seed),W=7+Math.floor(R()*2),H=6+Math.floor(R()*2),g=Array.from({length:H+2},(_,z)=>Array.from({length:W+2},(_,x)=>x===0||z===0||x===W+1||z===H+1?'#':'.'));
 const mid=Math.floor(W/2)+1,split=Math.floor(H/2);for(let x=1;x<=W;x++)if(x!==mid)g[split][x]='#';g[H][mid]='<';
 const positions=[[1.5,1.5],[W+.5,1.5],[1.5,H-.5],[W+.5,H-.5],[1.5,split-1+.5]],items=ruin?['rubble_half','rubble_large','t_table_medium_broken','rubble_half','rubble_half']:RURAL_RECIPES[s.type]||RURAL_RECIPES.hameau;
 const atelier={ferme:'charrue',moulin:'moulin_meule',mine:'minerai',carriere:'bloc_taille',charbonniere:'bois_debite',scierie:'etabli',bergerie:'baquet',etable:'baquet',porcherie:'baquet',verger:'caisse_recolte',relais:'cargaison'}[s.type];
 const furniture=items.map((model,i)=>({model,atelier:!ruin&&i===4?atelier:undefined,x:positions[i][0],z:positions[i][1],ry:i%2?Math.PI/2:0,solid:.23}));
 return {kind:'dungeon',skin:'house',name:s.name+' — '+(ruin?'Logis sinistré':'Logis et atelier'),sub:'Dépendance rurale',cell:1.55,wallH:3.2,ambient:.55,map:g.map(r=>r.join('')),letters:{},chests:[],furniture,exitSide:[0,1],exitLabel:'Sortir',startYaw:0,rooms:[{name:'Logis et réserve',box:[1,1,W+1,split]},{name:'Atelier / pièce commune',box:[1,split+1,W+1,H+1]}],
 look:{wall:['plaster',1,ruin?0x5c5143:0xa99a83],floor:['planks',1,0x8c7657],ceil:['planks',1,0x574738]}};
}
export function zonesRurales(meta,sim,time,lookup){
 const site=siteRural(meta.site);if(!site)return {};if(!sim&&meta.snapshot)sim={rural:{[site.id]:meta.snapshot}};const base=ruralInteriorBase(site.id,meta.door),out={},r=ruralRecord(sim,site.id),mine=meta.door==='mine',niveaux=mine?2:1,profile=mine?'mine_active':null;
 const h=horaireRural(site,time,r,lookup(site.parent),sim?.economie?.settlements?.find(t=>t.id===site.parent));
 for(let n=1;n<=niveaux;n++){
  let cfg;if(mine){const lv=genererNiveau(profile,graine(site.id),n,niveaux),links={};if(n>1)links['+']={to:ruralInteriorId(base,n-1),link:'-',label:'Remonter'};if(n<niveaux)links['-']={to:ruralInteriorId(base,n+1),link:'+',label:'Descendre vers le front de taille'};
   cfg={kind:'dungeon',name:site.name,sub:'Galeries de travail — niveau '+n,cell:2.5,map:lv.map,letters:lv.letters,decor:lv.decor,links,chests:[],wallH:lv.wallH,ambient:lv.ambient,look:lv.look,ruralSupports:true,torch:lv.torch,startYaw:0};
  }else cfg=planLogisRural(site,meta.door,(r?.damage||0)>=.4);
  // Un seul représentant : intérieur pendant la phase correspondante, jamais de foyer nouveau.
  if(n===1&&((mine&&h.interior==='mine')||(!mine&&meta.door==='0'&&h.interior==='logis'))){const map=cfg.map;let found=null;for(let z=1;z<map.length-1&&!found;z++)for(let x=1;x<map[z].length-1;x++){if(map[z][x]==='.'&&map[z][x+1]==='.'&&map[z+1]?.[x]==='.'&&(!cfg.furniture||cfg.furniture.every(f=>Math.hypot(f.x-x-.5,f.z-z-.5)>.9))){found=[x+.5,z+.5];break}}if(found){const npc=pnjRural(site),spec=apparenceDe(npc.id,npc.sexe,32,{metier:npc.metier,aisance:1});cfg.npcs=[{...npc,art:{kind:'perso',spec},face:spec.portrait,h:1.76,x:found[0],z:found[1],geste:mine?'marteler':'repos'}]}}
  out[ruralInteriorId(base,n)]={...cfg,place:site.parent,ruralSite:site.id,exitTo:meta.exitTo,exitPos:meta.exitPos};
 }
 return out;
}

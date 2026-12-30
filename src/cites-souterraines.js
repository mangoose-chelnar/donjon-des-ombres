// Cités originales, construites à la demande ; aucune simulation démographique ni économique supplémentaire.
import {RESEAUX,zoneReseau} from './reseaux-souterrains.js';
import {lieuRemarquable} from './lieux-remarquables.js';
import {apparenceDe} from './apparence.js';
import { TIRAGES } from './noms.js';
const FONCTION_CITE={garde:'garde',marchand:'boutiquier',forgeron:'forgeron',mineur:'mineur'}; /* les métiers des cités renvoient au référentiel commun */
const types={
 voie:{names:['Halle des Sept Forges','Bastion de la Veine Grise','Voûte du Marteau Serein'],civil:true,theme:'nain',plafond:5.2,modules:['nain_pilier','nain_forge','nain_relief']},
 boyau:{names:['Le Nid des Cuves','Fosse des Mille Griffes','Labyrinthe de la Suie'],theme:'rat',plafond:3.3,modules:['rat_nid','rat_cache','rat_lanterne'],mobs:['skaven','skaven_frondeur','rat']},
 mine:{names:['Comptoir du Fer Profond','Refuge des Lanternes'],civil:true,theme:'mine',plafond:4.1,modules:['mine_berline','mine_treuil','nain_pilier']},
 crypte:{names:['Nécropole des Voûtes Muettes'],theme:'crypte',plafond:4.8,modules:['crypte_urne','crypte_ossuaire'],mobs:['squelette','squelette_archer','goule']},
 secret:{names:['Citadelle de la Porte Fendue'],theme:'ruine',plafond:4.3,modules:['nain_relief','cave_eboulis','rat_cache'],mobs:['brigand','brigand_tireur','rat']}
};
export const CITES=Object.entries(types).flatMap(([p,t])=>RESEAUX.filter(e=>e.p===p).slice(0,t.names.length).map((e,i)=>({id:'cs-'+e.id,edge:e.id,name:t.names[i],type:p,civil:!!t.civil,anchor:lieuRemarquable(e.a)?.proche,niveaux:2})));
export const citeSouterraine=id=>CITES.find(c=>c.id===id);
export const zoneCite=(c,n=1)=>'cite:'+c.id+':'+n;
export function raccorderCite(cfg,e){
 const c=CITES.find(c=>c.edge===e.id);if(!c)return cfg;
 const g=cfg.map.map(r=>r.split('')),x=3,y=5;if(g[y][x]!=='.')throw Error('Seuil de cité occupé');
 g[y][x]='2';cfg.map=g.map(r=>r.join(''));cfg.links['2']={to:zoneCite(c),link:'0',label:'Entrer : '+c.name};return cfg;
}
export function zoneDeCite(c,n){
 if(!c||![1,2].includes(n))return null;
 const t=types[c.type],W=35,H=23,g=Array.from({length:H},()=>Array(W).fill('#')),features=[],rooms=[],npcs=[],letters={};
 const rect=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)g[y][x]='.'};
 rect(1,10,33,12);rect(16,2,18,20);rect(13,8,21,14);
 if(t.theme==='rat'){rect(2,8,7,9);rect(27,13,32,14);rect(9,8,13,10);rect(21,12,25,14);}
 if(t.theme==='mine'){rect(1,3,2,7);rect(12,3,15,5);rect(19,17,22,19);}
 if(t.theme==='crypte'){rect(12,3,15,6);rect(19,3,22,6);rect(12,17,15,20);rect(19,17,22,20);}
 if(t.theme==='ruine'){rect(8,8,11,9);rect(23,13,26,14);rect(19,4,22,6);}
 const names=c.civil?(n===1?['Salle des gardes','Marché couvert','Ateliers','Logis']:['Réserves','Forges','Chambrée','Galeries des travaux']):c.type==='boyau'?['Poste de guet','Réserves pillées','Terriers','Salle des chefs']:['Vestibule','Réserves anciennes','Chambre effondrée','Salle profonde'];
 const origins=[[3,2],[23,2],[3,15],[23,15]];
 origins.forEach(([x,y],i)=>{
  rect(x,y,x+8,y+5);rect(x+3,y<10?y+6:13,x+5,y<10?9:y-1);
  rooms.push({name:names[i],box:[x,y,x+9,y+6]});
  for(let j=0;j<2;j++)features.push({id:t.modules[(i+j+n)%t.modules.length],x:x+1.5+j*5,z:y+1.5,yaw:j*Math.PI,scale:.9});
  if(c.civil){for(let j=0;j<2;j++){const id=c.id+':'+n+':'+i+':'+j,metier=['garde','marchand','forgeron','mineur'][i],sexe=j?'femme':'homme',spec=apparenceDe(id,sexe,35,{race:'nain',metier,aisance:1});
    npcs.push({id,name:(j?TIRAGES.cites.femme:TIRAGES.cites.homme)[i]+' '+TIRAGES.cites.famille[(i+n)%4],title:metier,role:i===0?'guard':'habitant',race:'nain',sexe,metier,fonction:FONCTION_CITE[metier],citeSouterraine:c.id,x:x+2.5+j*3,z:y+3.5,h:1.35,art:{kind:'perso',spec},face:spec.portrait,geste:i===0?'garde':i===2?'marteler':'repos'});}}
  else {for(let j=0;j<3;j++){const ch='abc'[j];letters[ch]=t.mobs[j];g[y+3][x+2+j*2]=ch;}}
 });
 if(c.civil){
  // Grandes halles et ateliers : les traverses sont au-dessus du chemin ; les
  // piliers restent dans les bas-côtés. Aucune case de garnison n'est modifiée.
  for(const z of [8.6,13.4])features.push({id:'arche_voute',x:17.5,z,yaw:0,scale:1.04});
  for(const [x,z] of [[13.4,8.5],[21.5,13.5]])features.push({id:'statue',x,z,yaw:0,scale:.9});
  if(c.type==='mine'){for(const x of [6.5,10.5,25.5,29.5])features.push({id:'rails',x,z:10.4,yaw:Math.PI/2,scale:1});for(const x of [6.5,29.5])features.push({id:'poutre_mine',x,z:10.4,yaw:Math.PI/2,scale:1});features.push({id:'treuil',x:24.6,z:17.5,yaw:0,scale:1});}
 }
 g[11][1]=n===1?'0':'+';
 const links=n===1?{'0':{to:zoneReseau({id:c.edge}),link:'2',label:'Rejoindre la galerie'},'-':{to:zoneCite(c,2),link:'+',label:'Descendre aux quartiers profonds'}}:{'+':{to:zoneCite(c,1),link:'-',label:'Remonter à la cité'}};
 if(n===1)g[11][33]='-';
 for(const x of [6,12,22,28])g[10][x]='T';
 rooms.push({name:n===1?'Place souterraine':'Carrefour profond',box:[13,8,22,15]});
 const rat=t.theme==='rat',color=rat?0x74664a:c.civil?0xa29b8d:0x827b76;
 return {kind:'dungeon',cite:c.id,anchor:c.anchor,name:c.name,sub:n===1?'Quartiers principaux':'Quartiers profonds',map:g.map(r=>r.join('')),links,letters,npcs,rooms,features,chests:[],wallH:t.plafond,cell:4,ambient:c.civil?.34:.15,look:{wall:[c.civil?'stone':'rock',1,color],floor:['flag',1,color],ceil:['rock',1,0x776b5b]},startYaw:0};
}

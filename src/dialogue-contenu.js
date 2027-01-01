import { offreEcurie, ANIMAUX } from './montures.js';
import {architectureNaine} from './architecture-naine-recettes.js';
import {etatSousSol} from './guerre-souterraine.js';
import {defenseLocale} from './defense-localites.js';
import {citeSouterraine} from './cites-souterraines.js';
import {ruralRecord,horaireRural,etatRural} from './sites-ruraux-vie.js';
import {siteRural,rurauxProches,contexteRural} from './sites-ruraux.js';
import {profession} from './dialogues.js';
import {DB} from './registry.js';
// Bibliothèque livrée avec le jeu. Un pack par système ; ajout sans modifier dialogues.js.
import { registerDialoguePack } from './dialogue-registre.js';
import { etatLocalite } from './consequences.js';
import { donjonDuLieu } from './donjons.js';
import { liensDuSite } from './reseaux-souterrains.js';
import { TRADITIONS, ARCANA } from './magie-catalogue.js';
import { boatLines, coachLines, produceOf, gamePop } from './province.js';
import { riverNear } from './rivers.js';
import { mountainFeatures } from './terrain.js';
const f=(topic,key,detail,short,opts={})=>({topic,key,detail,short,...opts});
const noun={grain:'céréales',farine:'farine',pain:'pain',viande:'viande',bois:'bois',minerai:'minerai',outils:'outils'};
const formatTime=h=>Math.floor(h)+' h '+String(Math.min(59,Math.round((h%1)*60))).padStart(2,'0');
registerDialoguePack({id:'economie',description:'Marchés, productions, artisanat et convois',
 topics:{
  production:{label:'Productions locales',words:'production produits fabrique culture agriculture recoltes',aliases:['que produit on','récolte locale'],knowledge:'commerce',skills:{paysan:.95,artisan:.9,forestier:.78,batelier:.68}},
  artisanat:{label:'Matériaux et artisanat',words:'artisanat fer minerai outils forge bois materiaux',aliases:['prix des outils','matériaux de construction'],knowledge:'commerce',skills:{artisan:.99,forestier:.85,paysan:.55}},
  convois:{label:'Arrivages et convois',words:'convoi convois livraison arrivage charrette cargaison escorte',aliases:['arrivages du marché'],knowledge:'commerce',skills:{marchand:.98,aubergiste:.78,garde:.75,voyageur:.8}}
 },
 providers:[
  {id:'production',topics:['production'],read:c=>c.here?[f('production','principale','Le pays produit surtout '+produceOf(c.here)+'.','Les produits dépendent du terroir.',{ttl:30,source:'activité locale'})]:[]},
  {id:'matieres',topics:['artisanat'],read:c=>{
   const t=c.market;if(!t?.stock||!t.prix)return [];
   const goods=['bois','minerai','outils'].filter(k=>Number.isFinite(t.stock[k])&&Number.isFinite(t.prix[k]));
   return goods.length?[f('artisanat','stocks:'+c.day,'Chez les marchands : '+goods.map(k=>noun[k]+' — '+Math.floor(t.stock[k])+' lots à '+t.prix[k].toFixed(1)+' co').join(' ; ')+'.','Les stocks de bois, de minerai et d’outils varient.',{ttl:2,source:'étals et ateliers',ref:{type:'etals',prix:Object.fromEntries(goods.map(k=>[k,+t.prix[k].toFixed(2)]))}})]:[];
  }},
  {id:'livraisons',topics:['convois'],news:true,read:c=>{
   if(!c.here||!c.economy)return [];
   const all=c.economy.convoys.filter(q=>q.to===c.here.id&&q.status==='route'),late=all.filter(q=>q.wait>0);
   if(!all.length)return [f('convois','arrivees:'+c.day,'Aucun arrivage en route n’est enregistré pour aujourd’hui.','Aucun nouvel arrivage signalé.',{ttl:2,source:'marchands'})];
   const categories=[...new Set(all.map(q=>noun[q.good]||q.good))].slice(0,4);
   return [f('convois','arrivees:'+c.day,all.length+' convoi(s) sont attendus, notamment : '+categories.join(', ')+'. '+(late.length?late.length+' sont retardés.':'Aucun retard signalé.'),late.length?'Des livraisons sont retardées.':'Des marchandises sont attendues.',{news:late.length>0,ttl:2,source:'commandes commerciales',secret:.3,urgency:late.length?.75:.2})];
  }}
 ]});
// Bêtes, écuries et convois immobilisés : ce qu'on en sait là où l'on vit. L'offre vient de la taille du lieu
// (montures.js : offreEcurie), les convois de l'économie réelle. Rien d'inventé ; l'ignorance est dite.
registerDialoguePack({id:'betes-et-convois',description:'Montures, écuries, ferrage, convois immobilisés',
 topics:{
  montures:{label:'Bêtes et écuries',words:'cheval chevaux mule mulet ane poney boeuf monture montures ecurie ecuries bat selle acheter ferrer marechal pension',aliases:['acheter un cheval','où trouver une mule','faire ferrer'],knowledge:'commerce',skills:{voyageur:.97,aubergiste:.85,marchand:.82,artisan:.7,paysan:.72,garde:.6}}
 },
 providers:[
  {id:'ecuries',topics:['montures'],read:c=>{
   if(!c.here)return [];
   const offre=offreEcurie({id:c.here.id,pop:c.here.pop||0,relais:!!c.here.relay});
   if(!offre.length)return [f('montures','ecurie:'+c.here.id,'Il n’y a pas d’écurie ici : pour une bête, il faut gagner un bourg ou un relais de diligence.','On ne vend pas de bêtes ici.',{ttl:60,source:'gens du lieu'})];
   return [f('montures','ecurie:'+c.here.id,'Le maître de relais vend des bêtes — '+offre.map(t=>ANIMAUX[t].nom).join(', ')+' —, le harnachement, et prend en pension celles qu’on lui laisse. Le forgeron ferre.','On trouve des bêtes et du cuir à l’écurie.',{ttl:60,source:'écurie du lieu'})];
  }},
  {id:'embourbes',topics:['convois','montures'],news:true,read:c=>{
   if(!c.here||!c.economy)return [];
   const pris=c.economy.convoys.filter(q=>q.to===c.here.id&&q.status==='route'&&(q.haltUntil||0)>c.economy.day);
   if(!pris.length)return [];
   const attaques=pris.filter(q=>q.attaque!=null&&!q.secouru),boue=pris.filter(q=>!attaques.includes(q)),biens=L=>[...new Set(L.map(q=>noun[q.good]||q.good))].join(', '),out=[];
   if(boue.length)out.push(f('convois','immobilises:'+c.day,boue.length+' convoi(s) attendu(s) ici sont immobilisés sur la route, embourbés : '+biens(boue)+'.','Un convoi est embourbé en chemin.',{news:true,ttl:2,source:'voyageurs',urgency:.6}));
   if(attaques.length)out.push(f('convois','attaques:'+c.day,attaques.length+' convoi(s) attendu(s) ici ont été attaqués sur la route et n’avancent plus : '+biens(attaques)+'.','Un convoi a été attaqué en chemin.',{news:true,ttl:2,source:'voyageurs',urgency:.8}));
   return out;
  }},
  // Ce que le lieu sait des convois qu'il attendait : pillé (il n'arrivera pas — on le comprend le lendemain), ou dégagé.
  // On ne dit pas par qui : cela relève de la réputation (registre politique), pas d'un fait public.
  {id:'convois_frappes',topics:['convois'],news:true,read:c=>{
   if(!c.here||!c.economy?.events)return [];
   const j=c.economy.day,ev=c.economy.events.filter(e=>e.localite===c.here.id&&j-e.jour<=4),pilles=ev.filter(e=>e.type==='convoi_pille'&&j-e.jour>=1),sauves=ev.filter(e=>e.type==='convoi_secouru'),out=[];
   if(pilles.length)out.push(f('convois','pilles:'+pilles.at(-1).jour,'Un convoi de '+(noun[pilles.at(-1).bien]||pilles.at(-1).bien)+' qu’on attendait ici a été pillé sur la route : il n’arrivera pas.','Un convoi qu’on attendait a été pillé.',{news:true,ttl:4,source:'convoyeurs rentrés à pied',urgency:.8}));
   if(sauves.length)out.push(f('convois','sauves:'+sauves.at(-1).jour,'Un convoi de '+(noun[sauves.at(-1).bien]||sauves.at(-1).bien)+' attaqué sur la route a été dégagé : il arrive avec ce qui reste.','Un convoi attaqué a été dégagé.',{news:true,ttl:3,source:'voyageurs',urgency:.5}));
   return out;
  }}
 ]});
registerDialoguePack({id:'transports',description:'Diligences, bateaux, horaires et destinations',
 topics:{
  diligence:{label:'Diligences et relais',words:'diligence relais cheval voiture postillon horaire depart',aliases:['prochaine diligence','maître de relais'],knowledge:'routes',skills:{voyageur:.99,aubergiste:.86,marchand:.85}},
  navigation:{label:'Navigation fluviale',words:'bateau batelier barque fleuve riviere port quai amont aval',aliases:['passage en bateau','horaires du bateau'],knowledge:'routes',skills:{batelier:.99,marchand:.72,forestier:.5,paysan:.4}}
 },
 providers:[
  {id:'diligences',topics:['diligence'],read:c=>{
   if(!c.here)return [];const lines=coachLines(c.here).slice(0,4);
   if(!lines.length)return [f('diligence','absence','Aucune ligne de diligence ne dessert ce lieu.','Il n’y a pas de diligence ici.',{ttl:10,source:'relais locaux'})];
   return [f('diligence','horaires:'+c.day,'Destinations : '+lines.map(l=>l.to.name+' ('+Math.round(l.km)+' km, '+l.price+' co, '+(l.departs.filter(h=>h>=c.hour).map(formatTime).join(' / ')||'plus de départ prévu aujourd’hui')+')').join(' ; ')+'.','Des diligences desservent '+lines.map(l=>l.to.name).join(', ')+'.',{ttl:1,source:'horaires du relais'})];
  }},
  {id:'navigation',topics:['navigation'],read:c=>{
   if(!c.here)return [];const lines=boatLines(c.here).slice(0,4);
   if(!lines.length)return [f('navigation','absence','Aucune liaison fluviale régulière ne part de ce lieu.','Pas de bateau régulier ici.',{ttl:10,source:'usages locaux'})];
   return [f('navigation','lignes','Sur '+lines[0].river+', on peut rejoindre '+lines.map(l=>l.to.name+' ('+(l.down?'aval':'amont')+', '+l.price+' co)').join(', ')+'.','Des bateliers desservent '+lines.map(l=>l.to.name).join(', ')+'.',{ttl:10,source:'bateliers'})];
  }}
 ]});
registerDialoguePack({id:'consequences',description:'Dégâts et reconstruction, réfugiés et accueil',
 topics:{
  reconstruction:{label:'Travaux et reconstruction',words:'reconstruction travaux degats maison incendie ruines chantier barricade',aliases:['maisons brûlées','réparations du village'],knowledge:'commerce',skills:{artisan:.99,paysan:.83,garde:.8,notable:.92,habitant:.78}},
  refugies:{label:'Réfugiés et blessés',words:'refugies refugie blesses blesse deplaces sinistres asile accueil',aliases:['gens déplacés','familles déplacées'],knowledge:'rumeurs',skills:{aubergiste:.97,pretre:.94,garde:.85,mendiant:.9,habitant:.75}}
 },
 providers:[
  {id:'reconstruction',topics:['reconstruction','refugies'],news:true,read:c=>{
   if(!c.here)return [];const e=etatLocalite(c.here.id);if(!e)return [];
   const damaged=e.degats>.02,ref=e.refugies>0;
   return [
    f('reconstruction','etat:'+c.day,damaged?'Des bâtiments sont endommagés. '+(e.chantiers>0?'Des réparations sont en cours. ':'')+(e.barricades?'Des barricades ont été dressées.':''):'Aucun dégât important n’est signalé dans le bourg.',damaged?'On s’emploie à réparer les dégâts.':'Le bourg n’a pas de dégâts notables.',{news:damaged,ttl:3,source:'état visible de la localité'}),
    f('refugies','accueil:'+c.day,ref?'Des réfugiés sont accueillis'+(e.origine?' ; plusieurs viennent de '+e.origine:'')+'. '+(e.blesses?'Des blessés nécessitent aussi des soins.':''):e.blesses?'Des soldats blessés ont besoin de soins.':'Aucun afflux de réfugiés n’est signalé actuellement.',ref?'Des familles sinistrées ont trouvé refuge ici.':e.blesses?'Il y a des blessés.':'Aucun afflux de réfugiés signalé.',{news:ref||e.blesses>0,ttl:3,source:'accueil local',urgency:.7})
   ];
  }}
 ]});
registerDialoguePack({id:'exploration',description:'Lieux remarquables, géographie, souterrains',
 topics:{
  lieux:{label:'Curiosités et lieux anciens',words:'curiosite curiosites curiosite locale monument dolmen menhir tour chapelle lieu site',aliases:['lieux remarquables','endroits à visiter'],knowledge:'nature',skills:{forestier:.94,erudit:.92,pretre:.8,aubergiste:.8,voyageur:.76}},
  souterrains:{label:'Souterrains et légendes',words:'souterrain souterrains donjon crypte tunnel cave caverne mine egout sanctuaire',aliases:['entrées souterraines','ancienne mine'],knowledge:'magie',skills:{erudit:.92,pretre:.82,forestier:.62,artisan:.62,garde:.55}},
  relief:{label:'Relief, cols et rivières',words:'relief montagne col pic sommet passage rocher ruisseau affluent',aliases:['col de montagne','cours d’eau'],knowledge:'nature',skills:{forestier:.97,batelier:.9,paysan:.78,voyageur:.84}}
 },
 providers:[
  {id:'curiosites',topics:['lieux'],read:c=>{
   if(!c.here||!c.sites.length)return [];
   const s=c.sites[0],km=Math.round(Math.hypot(s.gx-c.here.gx,s.gz-c.here.gz)/1000);
   const a=architectureNaine(s),note=a?' On y reconnaît des ouvrages de pierre naine.':'';return [f('lieux','site:'+s.id,'On connaît '+s.name+', à environ '+km+' km à vol d’oiseau.'+note,'On parle de '+s.name+' dans les environs.',{ttl:60,quality:.84,source:'mémoire locale'})];
  }},
  {id:'souterrains',topics:['souterrains'],news:true,read:c=>{
   const cite=citeSouterraine(c.npc?.citeSouterraine);if(cite)return [f('souterrains','cite:'+cite.id,'Vous êtes à '+cite.name+'. Les halles, ateliers et quartiers profonds sont reliés par la place centrale.','Les quartiers profonds sont accessibles depuis la halle.',{ttl:30,source:'habitant de la cité'})];
   if(!c.here)return [];const s=c.sites.find(p=>donjonDuLieu(p));if(!s)return [];
   const metier=profession(c.npc||{});
   const liaison=liensDuSite(s.id).length>0&&['artisan','forestier','garde','erudit'].includes(metier)?' Certains prétendent que les anciens passages allaient bien au-delà des caveaux. Personne ici ne m’a confirmé leur débouché.':'';
   const prudence=['artisan','forestier','garde'].includes(metier)?' Méfiez-vous des dalles fissurées et des passages étroits ; mieux vaut examiner le sol.':'';
   // Indice uniquement : ni carte du donjon, ni coordonnées d'entrée, ni monstres ou butin.
   return [f('souterrains','indice:'+s.id,'Des passages anciens pourraient subsister sous '+s.name+'. Je n’ai pas vérifié ce qu’il en reste.'+prudence+liaison,'Il se murmure que des galeries anciennes subsistent près d’ici.',{ttl:60,quality:.65,secret:.72,news:true,source:'tradition orale',hops:1})];
  }},
  {id:'relief',topics:['relief'],read:c=>{
   if(!c.here)return [];const v=c.here,r=riverNear(v.gx,v.gz),mounts=mountainFeatures(v.gx,v.gz,10000).slice(0,3),out=[];
   if(mounts.length)out.push(f('relief','sommets','Les reliefs proches comprennent '+mounts.map(m=>m.name||m.nom||'un sommet').join(', ')+'.','Les cols et les pentes demandent de la prudence.',{ttl:90,source:'terrain connu'}));
   if(r&&r.d<10000)out.push(f('relief','riviere','Un cours d’eau passe à environ '+Math.round(r.d/100)/10+' km du bourg.','Il y a un cours d’eau non loin.',{ttl:90,source:'terrain connu'}));
   return out;
  }}
 ]});
registerDialoguePack({id:'institutions',description:'Garnisons, population civile et traditions de magie',
 topics:{
  garnison:{label:'Garnison et défense',words:'garnison defense fortification caserne recrutement milice soldats armee rempart',aliases:['effectif de la garde','défense du bourg'],knowledge:'securite',skills:{garde:.99,notable:.89,pretre:.54,habitant:.42}},
  localite:{label:'Le bourg et ses habitants',words:'bourg village habitants population hameau ville quartier',aliases:['combien d’habitants','vie du village'],knowledge:'rumeurs',skills:{habitant:.9,paysan:.9,aubergiste:.97,notable:.98}},
  traditions:{label:'Études et traditions magiques',words:'tradition traditions magique grimoire college sorcellerie cercle arcane',aliases:['collège de magie','apprendre la magie'],knowledge:'magie',skills:{erudit:.99,pretre:.78,aubergiste:.25,garde:.18}}
 },
 profiles:[
  {id:'herboriste',match:['herboriste','apothicaire'],skills:{nature:.96,commerce:.75,production:.85,magie:.7,traditions:.72}},
  {id:'cartographe',match:['cartographe','arpenteur'],skills:{routes:.98,lieux:.94,relief:.99,navigation:.8,diligence:.8}},
  {id:'chirurgien',match:['chirurgien','médecin','guérisseur'],skills:{refugies:.95,religion:.65,nature:.68,magie:.55,commerce:.4}}
 ],
 providers:[
  {id:'garnison',topics:['garnison'],read:c=>{
   const cite=citeSouterraine(c.npc?.citeSouterraine),node=cite?.id||c.npc?.souterrainNode;if(node){const d=etatSousSol(c.war||c.sim?.guerreSouterraine,node),msg=d?.siege?'L’accès à la cité est assiégé. Nous rationnons les réserves.':d?.alerte?'Des combats récents ont mis le guet en alerte.':'Le guet veille sur les seuils.';return [f('garnison','sous-sol:'+node+':'+(d?.jour??0),msg,msg,{ttl:2,source:'observation du guet',secret:.2})];}
   const q=c.sector;if(!q)return [];
   const d=defenseLocale(c.sim,c.here?.id,q),message={pillee:'Un pillage récent a touché cette localité.',repoussee:'Un raid a été repoussé ici.',alerte:'Le guet est en alerte.'}[d.etat];
   if(message)return [f('garnison','local:'+c.here?.id+':'+d.etat+':'+d.dernier,message,message,{ttl:2,source:'observation locale'})];
   return [f('garnison','defense:'+c.day,q.garrison>0?'Une garnison est en place dans le canton'+(q.alert>15?' et la vigilance est renforcée.':'.'):'Aucune garnison active n’est signalée dans ce canton.',q.alert>15?'Les soldats surveillent de près les environs.':'La défense relève des autorités du canton.',{quality:.82,secret:.35,ttl:3,source:'observation et nouvelles de la garde'})];
  }},
  {id:'habitants',topics:['localite'],read:c=>c.here?[f('localite','population','Le bourg compte environ '+gamePop(c.here)+' habitants.','C’est un lieu où vivent des familles et des gens de métier.',{ttl:30,source:'connaissance locale'})]:[]},
  {id:'magie',topics:['traditions'],read:c=>{
   const names=Object.entries(TRADITIONS).filter(([id,t])=>['common','study'].includes(t.access)&&Object.values(ARCANA).some(s=>s.tradition===id)).map(([,t])=>t.name);
   if(!names.length)return [];
   return [f('traditions','etudes','Parmi les études connues : '+names.slice(0,6).join(', ')+'. Leur maîtrise exige de l’étude.','Il existe plusieurs traditions savantes, chacune avec ses disciplines.',{ttl:60,quality:.92,source:'savoirs savants',secret:.3})];
  }}
 ]});
registerDialoguePack({id:'societe',description:'Voisinage et réputation personnelle, ancrés dans les relations locales',
 topics:{
  relations_locales:{label:'Vos connaissances',words:'voisin voisins connaissance connaissances collegue amis relations entourage',aliases:['qui connaissez vous','vos connaissances'],knowledge:'rumeurs',skills:{habitant:.88,paysan:.85,artisan:.9,aubergiste:.97,garde:.74}},
  reputation_locale:{label:'Ce qu’on dit de nous',words:'reputation estime opinion compagnie service rendu',aliases:['réputation','réputation locale','que dit on de nous','parle t on de nous'],knowledge:'rumeurs',skills:{habitant:.8,paysan:.78,artisan:.85,aubergiste:.98,mendiant:.9,garde:.7}}
 },
 providers:[{id:'contacts',topics:['relations_locales','reputation_locale'],read:c=>(c.social||[]).filter(f=>['relations_locales','reputation_locale'].includes(f.topic)).map(f=>({...f,key:f.id}))}]
});

registerDialoguePack({id:'cartographie',description:'Horizon personnel et indications',topics:{orientation:{label:'Quels lieux connaissez-vous ?',words:'orientation lieux carte chemin environs horizon',aliases:['carte mentale','quel chemin','quels lieux connaissez vous'],knowledge:'routes',skills:{cartographe:.99,habitant:.78,paysan:.8,forestier:.94,marchand:.95,aubergiste:.9,batelier:.94,voyageur:.95}}},providers:[{id:'horizon',topics:['orientation'],read:c=>c.orientation||[]}]});

import { conseilCombat } from './combat-ia.js';
registerDialoguePack({id:'combat',description:'Comportements des ennemis signalés',topics:{tactiques:{label:'Comportement des ennemis',words:'tactiques tactique comportement combat ennemi formation repli embuscade',aliases:['comment combattent les ennemis'],knowledge:'securite',skills:{garde:.98,forestier:.85,voyageur:.64,habitant:.18,paysan:.25}}},providers:[{id:'experience',topics:['tactiques'],read:c=>{const th=c.threat, conseil=th?.level>.25&&conseilCombat(th.faction);return conseil?[f('tactiques','habitudes:'+th.faction,conseil,'Les bandes de ce genre ont leurs propres habitudes au combat.',{quality:.8,source:'expérience et signalements locaux',ttl:8})]:[];}}]});

// Dépendances publiques, connues d'après le métier et la proximité, jamais par omniscience.
registerDialoguePack({id:'ruraux',description:'Dépendances rurales et ateliers isolés',
 topics:{sites_ruraux:{label:'Fermes et ateliers isolés',words:'ferme hameau moulin mine carriere charbonniere scierie bergerie etable porcherie verger relais rural',knowledge:'routes',skills:{paysan:.95,forestier:.92,artisan:.9,marchand:.82,voyageur:.75,habitant:.48,notable:.7}}},
 providers:[{id:'sites_proches',topics:['sites_ruraux'],read:c=>{
  const own=siteRural(c.npc?.siteRural);
  if(own){const a=contexteRural(own,c.economy),parent=DB.province.byId[own.parent];const prix=Number.isFinite(a.prix)&&parent?' Au marché de '+parent.name+', le lot vaut environ '+a.prix.toFixed(1)+' couronnes.':'';const r=ruralRecord(c.sim,own.id),h=horaireRural(own,c.day*1440+(c.hour??12)*60,r,parent,c.economy?.settlements?.find(t=>t.id===own.parent)),recent=r?.patrolDay!==undefined&&c.sim?.day-r.patrolDay<=7?' Le guet est passé récemment.':'',raid=r?.raidDay!==undefined&&c.sim?.day-r.raidDay<=14?(r.repelled?' Un raid a été repoussé.':' Nous avons subi un raid. Le site est '+etatRural(r)+'.'):'';return ['sites_ruraux'].map(topic=>f(topic,own.id,'Je travaille à '+own.name+'. Nous dépendons de '+(parent?.name||'la localité voisine')+'. Je loge '+h.logement.type+'. '+h.label+'.'+prix+raid+recent,'Je travaille dans cette dépendance rurale.',{ttl:2,source:'témoignage direct',quality:1}));}
  if(!c.here||c.npc?.age==='enfant')return [];
  const role=profession(c.npc||{}),range=({paysan:2000,forestier:3500,artisan:2500,marchand:4000,voyageur:3500,notable:2500,habitant:700})[role]||0;
  if(!range)return [];
  const radius=range*(.65+.5*(c.npc?.hardiesse??.5));
  const sites=rurauxProches(c.here.gx,c.here.gz,radius).filter(s=>role==='forestier'?['scierie','charbonniere','bergerie','etable'].includes(s.type):role==='paysan'?['ferme','hameau','moulin','bergerie','etable','porcherie','verger'].includes(s.type):role==='artisan'?['mine','carriere','scierie','moulin'].includes(s.type):true).sort((a,b)=>Math.hypot(a.gx-c.here.gx,a.gz-c.here.gz)-Math.hypot(b.gx-c.here.gx,b.gz-c.here.gz)).slice(0,3);
  return sites.map(s=>{const dx=s.gx-c.here.gx,dz=s.gz-c.here.gz,dir=Math.abs(dx)>Math.abs(dz)?dx>0?'est':'ouest':dz>0?'sud':'nord';return f('sites_ruraux',s.id,'On trouve '+s.name+' à environ '+(Math.hypot(dx,dz)/1000).toFixed(1)+' km vers le '+dir+'. Un chemin quitte la route pour y aller.','Il y a un site de travail dans les environs.',{ttl:60,source:'connaissance des environs',quality:.85});});
 }}]});

import { hardiesse } from './dialogue-horizon.js';
import { anDe, prochesDe, ansDits, vivant, profilDe } from './foyers.js';
import { prochesReg } from './dynasties.js';
import { METIERS } from './metiers.js';
import { ageDuPeuple } from './apparence.js';
import { recordAid, recordConversation } from './dialogue-social.js';
import { decide } from './dialogue-reseau.js';
import { TOPICS, profileOverrides, profileMatchers } from './dialogue-registre.js';
export { TOPICS };
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0)/4294967296;}
export function topicOf(input){
 const q=norm(input);if(Object.hasOwn(TOPICS,q))return q;if(!q)return null;
 let best=null,score=0;
 for(const [id,t] of Object.entries(TOPICS)){
  if(q===norm(t.label)||q===norm(id))return id;
  const aliases=(t.aliases||[]).map(norm);
  if(aliases.includes(q))return id;
  const words=norm(t.words).split(' '),n=q.split(' ').filter(w=>w.length>=3&&words.some(k=>k===w||k===w.replace(/s$/,'')||k.replace(/s$/,'')===w)).length;
  const phrases=aliases.filter(a=>a.length>2&&(' '+q+' ').includes(' '+a+' ')).reduce((v,a)=>Math.max(v,a.split(' ').length*2),0);
  if(n+phrases>score){best=id;score=n+phrases;}
 }
 return best;
}
const PROFILES={
 aubergiste:{commerce:.88,routes:.78,securite:.65,rumeurs:.97,religion:.42,magie:.26,nature:.37},
 marchand:{commerce:.97,routes:.89,securite:.6,rumeurs:.8,religion:.25,magie:.23,nature:.34},
 paysan:{commerce:.65,routes:.35,securite:.38,rumeurs:.48,religion:.58,magie:.16,nature:.98},
 forestier:{commerce:.27,routes:.73,securite:.72,rumeurs:.35,religion:.27,magie:.3,nature:.98},
 artisan:{commerce:.82,routes:.38,securite:.4,rumeurs:.55,religion:.39,magie:.17,nature:.3},
 garde:{commerce:.31,routes:.86,securite:.99,rumeurs:.62,religion:.4,magie:.35,nature:.38},
 pretre:{commerce:.34,routes:.38,securite:.58,rumeurs:.67,religion:.99,magie:.78,nature:.32},
 batelier:{commerce:.85,routes:.99,securite:.62,rumeurs:.67,religion:.26,magie:.16,nature:.8},
 voyageur:{commerce:.65,routes:.96,securite:.68,rumeurs:.84,religion:.35,magie:.2,nature:.61},
 notable:{commerce:.86,routes:.78,securite:.81,rumeurs:.8,religion:.65,magie:.48,nature:.24},
 erudit:{commerce:.42,routes:.58,securite:.43,rumeurs:.51,religion:.78,magie:.98,nature:.53},
 mendiant:{commerce:.45,routes:.35,securite:.68,rumeurs:.94,religion:.46,magie:.18,nature:.28},
 habitant:{commerce:.46,routes:.41,securite:.39,rumeurs:.53,religion:.5,magie:.18,nature:.43}
};
export function profession(npc){
 if(npc.fonction&&METIERS[npc.fonction])return METIERS[npc.fonction].profil; // un personnage particulier parle de ce que sa fonction lui fait connaître
 const s=norm(npc.title+' '+(npc.metier||'')+' '+(npc.job||'')+' '+npc.role+' '+npc.id); // le métier d'origine compte aussi : le titre peut être accordé au féminin, ou dire l'âge
 for(const p of profileMatchers())if(p.match.some(w=>s.split(' ').includes(norm(w))||norm(npc.title)===norm(w)||norm(npc.role)===norm(w)))return p.id;
 for(const [id,re] of Object.entries({
  aubergiste:/auberg|innkeeper|otto/,marchand:/marchand|merchant|colporteur|fripier|greta/,
  garde:/garde|milicien|milice|capitaine|officier|brandt|soldat/,
  pretre:/pretre|moine|abbot|abb[ée]|odric|priest/,
  batelier:/batelier|boatman|pecheur/,notable:/intendant|steward|noble/,
  erudit:/scribe|sorcier|erudit|alchimiste/,forestier:/chasseur|bucheron|charbonnier|forestier/,
  paysan:/fermier|farmer|paysan|berger|bergere|journalier|vigneron|maraicher|meunier|miller/,
  artisan:/forgeron|smith|tisser|cordonnier|tailleur|potier|boulanger|carrier|mineur|apprenti/,
  mendiant:/mendiant/,voyageur:/voyageur|traveller|charretier|postillon|palefrenier|relais|groom/
 }))if(re.test(s))return id;
 return 'habitant';
}
export function skillFor(npc,topic){
 const role=profession(npc),meta=Object.hasOwn(TOPICS,topic)?TOPICS[topic]:null,override=profileOverrides(role);
 return override?.[topic]??meta?.skills?.[role]??PROFILES[role]?.[meta?.knowledge||topic]??override?.[meta?.knowledge]??PROFILES.habitant[meta?.knowledge||topic]??.35;
}
export function topicsFor(npc,memory){
 return Object.entries(TOPICS).filter(([id,t])=>!t.pack||skillFor(npc,id)>=.5||memory?.knowledge?.some(f=>f.topic===id));
}
export function npcKey(npc,place,day){
 return 'p:'+((npc.role==='traveller')?place+':'+npc.id+':'+npc.name+':'+day:npc.id||place+':'+npc.name+':'+npc.title);
}
export function stateOf(flags){
 if(!flags.dialogues||flags.dialogues.v!==1)flags.dialogues={v:1,npcs:{},heard:[],serial:0};
 return flags.dialogues;
}
export function getMemory(state,npc,ctx){
 const id=npcKey(npc,ctx.placeId,ctx.day);
 let m=state.npcs[id];
 if(!m){
  const rnd=k=>hash(id+':'+k);
  m=state.npcs[id]={name:npc.name,role:profession(npc),place:ctx.placeName,placeId:ctx.placeId,first:ctx.day,last:ctx.day,visits:0,affinity:0,asked:{},knowledge:[],personality:{social:.25+.7*rnd('social'),honesty:.3+.68*rnd('honest'),caution:.15+.8*rnd('caution')},family:rnd('family')>.45?'des proches dans les environs':rnd('family')>.18?'un foyer à tenir':'peu de proches à qui parler'};
 }
 m.personality.hardiesse=hardiesse(npc);
 // Le même jour, rouvrir le dialogue ne crée pas indéfiniment de confiance.
 if(ctx.day>m.last){m.asked={};m.last=ctx.day;}
 m.knowledge=m.knowledge.filter(f=>f.learned<=ctx.day&&f.day<=ctx.day&&ctx.day-f.learned<=f.ttl&&ctx.day-f.day<=f.ttl);
 return {id,m};
}
export function begin(state,npc,ctx){
 const {id,m}=getMemory(state,npc,ctx);
 if(m.visits===0||m.visitDay!==ctx.day){m.visits++;m.visitDay=ctx.day;}
 m.last=ctx.day;m.seq=++state.serial;
 // Borne stricte ; on garde les interactions récentes et les demandes actives.
 if(Object.keys(state.npcs).length>1200){
  const old=Object.entries(state.npcs).filter(([k,v])=>k!==id&&v.task?.status!=='active').sort((a,b)=>(a[1].seq||0)-(b[1].seq||0));
  const excess=Math.min(old.length,Object.keys(state.npcs).length-1200);for(let i=0;i<excess;i++)delete state.npcs[old[i][0]];
  if(Object.keys(state.npcs).length>1200){const active=Object.entries(state.npcs).filter(([k])=>k!==id).sort((a,b)=>(a[1].seq||0)-(b[1].seq||0));delete state.npcs[active[0][0]];}
 }
 if(npc.age==='enfant')return {id,m,text:m.visits>1?'Ah, c’est encore vous !':'Bonjour… Vous êtes qui, vous ?'};
 // Chaque peuple a sa manière d'accueillir un étranger.
 if(npc.race==='nain')return {id,m,text:m.visits>1?'Encore vous. Parlez, j’ai de l’ouvrage.':'Hm. Que me veut-on ?'};
 if(npc.race==='halfelin')return {id,m,text:m.visits>1?'Ah, vous revoilà ! Vous avez mangé, au moins ?':'Bien le bonjour ! Entrez, entrez… enfin, façon de parler. Que puis-je pour vous ?'};
 if(npc.race==='elfe')return {id,m,text:m.visits>1?'Nos chemins se croisent encore. Parlez.':'Vous cherchez quelque chose, voyageur ?'}; // un enfant ne reçoit pas comme un boutiquier
 return {id,m,text:m.visits>1?'Je vous reconnais. Que cherchez-vous aujourd’hui ?':'Bien le bonjour. Que puis-je pour vous ?'};
}
function learn(m,f,ctx){
 const old=m.knowledge.find(k=>k.id===f.id);
 if(old){if(f.quality>old.quality||f.day>old.day)Object.assign(old,{...f,learned:ctx.day});return old;}
 const entry={...f,learned:ctx.day};m.knowledge.push(entry);
 if(m.knowledge.length>12)m.knowledge.shift();
 return entry;
}
export function availableFact(m,npc,ctx,topic){
 const facts=ctx.facts.filter(f=>f.day<=ctx.day&&ctx.day-f.day<=f.ttl&&(topic==='rumeurs'?f.news:f.topic===topic)).sort((a,b)=>a.day-b.day||a.quality-b.quality).slice(-8);
 for(const f of facts){
  const score=skillFor(npc,f.topic),quality=clamp(f.quality* (.45+.55*score));
  // Compétence, distance et ancienneté déterminent l'accès, jamais le réseau.
  if(score<.28||(!f.socialRelay&&hash(m.name+'|'+f.id) > clamp(score+.25-(f.hops||0)*.20)))continue;
  learn(m,{...f,quality},ctx);
 }
 return m.knowledge.filter(f=>(!ctx.factChoice||f.id===ctx.factChoice)&&(topic==='rumeurs'?f.news:f.topic===topic)).sort((a,b)=>b.day-a.day||b.quality-a.quality)[0]||null;
}
const quote=s=>'« '+s+' »';
export function answer(state,npc,ctx,input){
 const topic=topicOf(input),{m}=getMemory(state,npc,ctx);
 if(!topic)return {text:quote('Je ne comprends pas ce que vous cherchez. Parlez-moi de mon métier, des routes ou des nouvelles.'),action:'inconnu'};
 const repeat=m.asked[topic]||0; m.asked[topic]=Math.min(20,repeat+1);
 // Qui parle : un enfant ne sait que sa maison et ses jeux, et le dit avec ses mots ; il renvoie aux siens pour le reste.
 // Les proches : d'après le registre des dynasties quand le lieu en a un (parenté réelle, y compris hors de la maison et défunts), sinon d'après le foyer généré.
 const an=anDe(ctx.day||0),PR=npc.membre&&npc.foyer?.reg?prochesReg(npc.membre,npc.foyer,npc.foyer.reg,an,profilDe):null,proches=PR?PR.maison.map(p=>({...p,occupation:p.occupation??ansDits(p.ans)})):npc.membre&&npc.foyer?prochesDe(npc.membre,npc.foyer,an).filter(p=>p.vivant&&p.ans>=0):null,pick=(l,k='')=>l[Math.floor(hash(m.name+k+Math.floor(ctx.day))*l.length)];
 if(npc.age==='enfant'){
  const parent=proches?.find(p=>/p[èe]re|m[èe]re/.test(p.lien)&&!/grand/.test(p.lien)),grand=parent?(/m[èe]re/.test(parent.lien)?'ma mère':'mon père')+' '+parent.m.prenom:'aux grands',ans=npc.ans??8;
  if(topic==='quotidien'&&npc.foyer?.eco?.faim>.3)return {topic,action:'franc',text:quote('J’ai faim. Y a plus grand-chose dans la marmite, à la maison.')};
  if(topic==='quotidien')return {topic,action:'franc',text:quote(pick(ctx.hour>=18?['Faut que je rentre, sinon je vais me faire gronder.','On soupe bientôt.']:['On joue ! Vous voulez voir ?','J’ai fini ce qu’on m’a demandé, alors je joue.','Je m’ennuie pas, moi.'])+(ctx.festival?' Et aujourd’hui c’est '+ctx.festival+' !':''))};
  if(topic==='metier')return {topic,action:'franc',text:quote('J’ai pas de métier, j’ai '+ansDits(npc.ansDits??ans)+' ! '+(parent?(/m[èe]re/.test(parent.lien)?'Ma mère':'Mon père')+', c’est '+parent.occupation+'.'+(npc.membre?.instruction?' Moi j’apprends mes lettres.':' Je l’aide, des fois.'):'Je me débrouille.'))};
  if(topic==='famille')return {topic,action:'franc',text:quote(proches?.length?'À la maison y a '+proches.map(p=>p.lien+' '+p.m.prenom+(p.ans<4?', qui est tout petit':'')).join(', ')+'.':'Y a que moi.')};
  if(topic==='relation')return {topic,action:'franc',text:quote(m.visits>1?'Je vous ai déjà vu, vous !':'Je vous connais pas. On m’a dit de pas parler aux étrangers… mais vous avez l’air gentil.')};
  return {topic,action:'ignorance',text:quote(pick(['Je sais pas, moi.','Ça, c’est des affaires de grands.','J’en sais rien du tout.'],topic)+' Faut demander à '+grand+'.')};
 }
 if(topic==='quotidien'){
  if(npc.foyer?.eco?.faim>.3)return {topic,action:'franc',text:quote('Le pain est trop cher pour nous. On se couche le ventre creux.'+(ctx.weather?' Le temps : '+ctx.weather+'.':''))}; // sa propre maison, pas une rumeur
  const lines=ctx.shortage?['Les repas sont maigres en ce moment.','On regarde à deux fois avant de dépenser sa ration.']:ctx.hour<7?['La journée commence à peine.','Il est tôt, j’ai encore tout mon ouvrage.']:ctx.hour>=20?['Il est temps de rentrer.','J’ai eu ma part de travail pour aujourd’hui.']:['La journée est bien remplie.','On n’arrête pas aujourd’hui.','Il faut bien avancer dans son ouvrage.'];
  return {topic,action:'franc',text:quote(lines[Math.floor(hash(m.name+ctx.day)*lines.length)]+(ctx.weather?' Le temps : '+ctx.weather+'.':'')+(ctx.festival?' Aujourd’hui, c’est '+ctx.festival+'.':''))};
 }
 if(topic==='metier')return {topic,action:'franc',text:quote('Mon métier ? '+(npc.title||'habitant')+'. '+({garde:'Je surveille les passages et je prends mon tour de garde.',paysan:'La terre et les bêtes ne laissent guère de répit.',marchand:'Il faut surveiller les arrivages et les prix.',aubergiste:'Je tiens la salle et j’écoute les gens de passage.',artisan:'Je travaille de mes mains, commande après commande.',pretre:'Je m’occupe des fidèles et des rites.',batelier:'Je connais les traversées et les caprices de l’eau.',forestier:'Je passe mes journées au milieu des bois.',voyageur:'Je gagne ma vie sur les chemins.'}[m.role]||'Chaque jour apporte son ouvrage.')+(npc.atelierNom?' Mon poste sur la place : '+npc.atelierNom.toLowerCase()+'.':''))};
 if(topic==='famille'){
  if(m.affinity<.25&&m.personality.caution>.55)return {topic,action:'prudent',text:quote('Je préfère garder ces choses-là pour moi.')};
  if(!proches)return {topic,action:'prudent',text:quote('J’ai '+m.family+'. Les temps sont durs pour tout le monde.')};
  // Le foyer réel : ceux qui vivent sous le même toit, un deuil récent, et l'état de la maison (son aisance, pas son rang).
  const F=npc.foyer,deuil=PR?PR.defunts[0]:prochesDe(npc.membre,F,an).find(p=>!p.vivant&&p.mortDepuis<2),petits=proches.filter(p=>p.ans<4).length;
  const loin=PR?.ailleurs.slice(0,2).map(p=>p.lien.charAt(0).toUpperCase()+p.lien.slice(1)+' '+p.m.prenom+(p.loin?' est parti'+(p.m.sexe==='femme'?'e':'')+' chercher de l’ouvrage au loin.':' vit chez les '+p.foyer+'.')).join(' ')||'',venu=F.origine&&ctx.placeId&&!String(F.origine).endsWith(ctx.placeId)?' Nous ne sommes pas d’ici : la faim nous a chassés de chez nous.':'';
  const liste=proches.length?(F.chambree?'Je loge au corps de garde avec ':'Je vis avec ')+proches.map(p=>p.lien+' '+p.m.prenom+(p.ans<13?(p.ans<4?'':', '+ansDits(ageDuPeuple(p.ans,p.m.race))):', '+p.occupation)).join(' ; ')+'.':'Je vis seul'+(npc.sexe==='femme'?'e':'')+'.';
  // L'état de la maison vient de son économie réelle (épargne, dettes, ventes, faim) ; les dettes ne se disent qu'en confiance.
  const E=F.eco,ai=E?.ai??F.aisance,recent=(E?.journal||[]).filter(j=>ctx.day-j.jour<60),vente=recent.findLast?.(j=>j.type==='vente'),confie=m.affinity>=.25||m.personality.honesty>.6;
  let etat=F.rang==='noble'&&ai<2?' Notre nom vaut plus que notre bourse, mais cela ne regarde personne.':[' On compte chaque sou.',' On vit de notre ouvrage, sans plus.',' Nous ne manquons de rien.',' La maison est prospère, grâce à Sigmar.'][ai];
  if(E){
   if(vente)etat+=' Il a fallu vendre '+({betail:'une bête',outils:'des outils',terres:'un bout de terre',atelier:'l’atelier'}[vente.bien])+'.';
   if(E.de>1&&confie){const pr=recent.findLast?.(j=>j.type==='emprunt')||(E.journal||[]).findLast?.(j=>j.type==='emprunt');etat+=' Nous devons '+Math.round(E.de)+' couronnes'+(pr?.creancier?' aux '+pr.creancier:'')+'.';}
   if(E.faim>.3)etat+=' On ne mange pas à notre faim.';
   else if(recent.some(j=>j.type==='essor'))etat+=' Les affaires vont mieux ces temps-ci.';
   if(E.mis>=20&&F.metier!=='Mendiant')etat+=' Il n’y a plus d’ouvrage ; on vit de la charité.';
  }
  return {topic,action:'franc',text:quote(liste+(petits?' Le petit dernier ne marche pas encore.':'')+(deuil?' Nous avons perdu '+(deuil.lien?deuil.lien+' ':'')+deuil.m.prenom+' il y a peu.':'')+(loin?' '+loin:'')+venu+etat)};
 }
 if(topic==='relation')return {topic,action:'franc',text:quote(m.visits>1||m.affinity>0?'Je me souviens de vous. '+(m.affinity>0?'J’ai apprécié votre aide.':'Nous nous sommes déjà parlé.'):'Nous venons à peine de faire connaissance.')};
 if(topic==='aide')return help(m,npc,ctx);
 const choices=topic==='orientation'?ctx.facts.filter(f=>f.topic===topic&&f.mapHint):[];
 const chosen=choices.length?choices[repeat%choices.length]:null;
 const fact=availableFact(m,npc,chosen?{...ctx,facts:[chosen],factChoice:chosen.id}:ctx,topic);
 if(!fact)return {topic,action:'ignorance',text:quote('Je n’en sais rien de sûr. '+(topic==='magie'?'Demandez plutôt à un érudit ou à un prêtre.':topic==='commerce'?'Voyez les marchands.':topic==='securite'?'La garde en saura peut-être davantage.':'Quelqu’un d’autre pourra peut-être vous renseigner.'))};
 const trust=clamp(.24+m.affinity*.65+Math.min(m.visits,10)*.025);
 const fatigue=ctx.hour>=21||ctx.hour<6?.8:.25,age=Math.max(0,ctx.day-fact.day);
 const quality=clamp(fact.quality-age*.018);
 const x=[quality,m.personality.social,trust,fatigue,fact.secret||.1,m.personality.honesty,clamp(repeat/5),fact.urgency||.4];
 let action=decide(x,quality<.55?['rumeur','refus','deforme']:['franc','prudent','rumeur','refus','deforme']);
 // Les secrets et les témoignages de seconde main ne deviennent jamais certains.
 if((fact.secret||0)>.7&&trust<.5)action='refus';
 if(action==='franc'&&((fact.hops||0)>0||quality<.72))action='rumeur';
 if(action==='franc'&&npc.age==='adolescent'&&topic!=='orientation')action='rumeur'; // un apprenti répète ce qu'il a entendu
 const lower=fact.short.charAt(0).toLowerCase()+fact.short.slice(1),relay=/^[aeiouéèêh]/i.test(lower)?'On m’a dit qu’':'On m’a dit que ';
 const phrase={franc:fact.detail,prudent:fact.short,rumeur:relay+lower+' Je n’en suis pas certain.',deforme:fact.distorted||'Certains en font toute une histoire. '+fact.short+' Ne me demandez pas de confirmer.',refus:'Je préfère ne pas en parler.'}[action];
 if(action!=='refus'&&fact.news){
  recordConversation(state,npc,ctx,fact);
  const known=state.heard.findIndex(r=>r.id===fact.id&&r.from===npc.name);if(known>=0)state.heard.splice(known,1);state.heard.push({id:fact.id,from:npc.name,day:ctx.day,topic:fact.topic,text:phrase,action,source:action==='deforme'?null:fact.source,eventDay:fact.day,hops:fact.hops||0});
  if(state.heard.length>40)state.heard.shift();
 }
 const hint=fact.mapHint;const mapHint=hint&&['franc','prudent','rumeur'].includes(action)?{...hint,level:action==='franc'?hint.level:Math.min(2,hint.level),radius:action==='franc'?hint.radius:Math.max(1500,hint.radius)}:null;
 return {topic,action,mapHint,text:quote(phrase),fact:action==='refus'?null:{id:fact.id,source:fact.source,day:fact.day,hops:fact.hops||0,quality}};
}
// Qui parle au nom du lieu : la garde et les notables ; à défaut, ceux que le village écoute le plus.
const PORTE_PAROLE=[['garde','notable'],['aubergiste'],['marchand','pretre'],['artisan','forestier','batelier'],['paysan'],['habitant']];
const rangPrime=npc=>{if(npc.age==='enfant'||npc.age==='adolescent'||npc.role==='traveller')return 99;const r=PORTE_PAROLE.findIndex(l=>l.includes(profession(npc)));return r<0?99:r;};
const libellePrime=p=>p.besoin+' '+p.nom;
const solde=p=>p.or+' couronnes'+(p.objetNom?' et ceci : '+p.objetNom.toLowerCase():'');
export const donnePrime=(npc,roster=[])=>{const r=rangPrime(npc);return r<99&&(r===0||r<=Math.min(99,...roster.map(rangPrime)));};
// Un ennemi abattu dehors compte pour les primes actives visant sa faction, dans le canton du commanditaire ou un canton voisin.
export function noterPrime(state,faction,secteur,day){
 const faites=[];if(!state?.npcs||!faction||!secteur)return faites;
 for(const m of Object.values(state.npcs)){const t=m.task;
  if(t?.type!=='prime'||t.status!=='active'||day>t.until||t.faction!==faction||t.fait>=t.besoin)continue;
  if(t.secteur!==secteur.id&&!secteur.neighbors?.includes(t.secteur))continue;
  t.fait++;faites.push({name:m.name,place:m.place,fait:t.fait,besoin:t.besoin,fini:t.fait>=t.besoin});
 }
 return faites;
}
function help(m,npc,ctx){
 if(npc.role==='traveller')return {topic:'aide',text:quote('Rien pour l’instant, je poursuis ma route.')};
 const t=m.task;
 if(t?.status==='active'&&ctx.day>t.until)t.status='expired';
 if(t?.type==='prime'&&t.status==='active'){const reste=t.besoin-t.fait;return reste>0?{topic:'aide',text:quote('Il en reste '+reste+' à abattre. Revenez me voir ensuite, d’ici '+Math.max(1,t.until-ctx.day)+' jour(s).')}:{topic:'aide',text:quote('Le compte y est. Voici votre solde : '+solde(t)+'.'),task:'deliver',taskLabel:'Toucher la prime'};}
 if(t?.type==='prime'&&t.status==='offered'&&ctx.day<=t.until)return {topic:'aide',text:quote('La prime tient toujours : '+libellePrime(t)+', pour '+solde(t)+'.'),task:'accept',taskLabel:'Accepter la prime'};
 if(t?.status==='active')return {topic:'aide',text:quote('Avez-vous trouvé cette ration ?'),task:'deliver'};
 if(t?.status==='offered'&&ctx.day<=t.until)return {topic:'aide',text:quote('Il me manque une ration pour le foyer. Pourriez-vous m’aider ?'),task:'accept'};
 if(t&&ctx.day<=t.until+7)return {topic:'aide',text:quote(t.status==='done'?'Grâce à vous, je m’en suis sorti. Merci.':'Non, j’ai dû m’arranger autrement.')};
 if(ctx.prime){ // calculée pour ce PNJ seulement s'il parle au nom du lieu
  m.task={type:'prime',status:'offered',created:ctx.day,until:ctx.day+10,fait:0,...ctx.prime};
  return {topic:'aide',text:quote('Des '+ctx.prime.nom+' sont signalés dans le canton. Abattez-en '+ctx.prime.besoin+' d’ici dix jours, et vous aurez '+solde(ctx.prime)+'.'),task:'accept',taskLabel:'Accepter la prime'};
 }
 if(ctx.shortage&&ctx.placeId&&['paysan','artisan','habitant','mendiant'].includes(m.role)){
  m.task={type:'ration',status:'offered',created:ctx.day,until:ctx.day+3};
  return {topic:'aide',text:quote('Il manque des vivres ici. Une ration pour mon foyer ferait une vraie différence.'),task:'accept'};
 }
 return {topic:'aide',text:quote('Pas de service à demander aujourd’hui. Merci d’avoir proposé.')};
}
export function taskAction(state,npc,ctx,action,inventory){
 const {m}=getMemory(state,npc,ctx),t=m.task;
 if(!t||ctx.day>t.until){if(t&&t.status!=='done')t.status='expired';return {text:quote('Il est trop tard, je me suis arrangé autrement.')};}
 if(t.type==='prime')return primeAction(state,npc,ctx,action,inventory,m,t);
 if(action==='accept'&&t.status==='offered'){t.status='active';return {text:quote('Merci. Rapportez-moi une ration avant trois jours.'),task:'deliver'};}
 if(action==='deliver'&&t.status==='active'){
  if(inventory.food<1)return {text:quote('Vous n’avez pas de ration à me donner.'),task:'deliver'};
  inventory.food--;t.status='done';m.affinity=clamp(m.affinity+.35);
  recordAid(state,npc,ctx);
  return {text:quote('Merci. Je n’oublierai pas votre aide.'),done:true};
 }
 return {text:quote('Nous avons déjà réglé cette affaire.')};
}
function primeAction(state,npc,ctx,action,sac,m,t){
 if(action==='accept'&&t.status==='offered'){t.status='active';t.until=ctx.day+10;return {text:quote('Entendu. Revenez quand '+libellePrime(t)+' ne nuiront plus à personne.')};}
 if(action==='deliver'&&t.status==='active'){
  if(t.fait<t.besoin)return {text:quote('Le compte n’y est pas : il en reste '+(t.besoin-t.fait)+'.')};
  t.status='done';sac.gold=(sac.gold||0)+t.or;if(t.objet)(sac.bag??=[]).push(t.objet);
  m.affinity=clamp(m.affinity+.35);recordAid(state,npc,ctx,'prime');
  return {text:quote('Bon travail. Le canton respire un peu mieux.'),done:true};
 }
 return {text:quote('Nous avons déjà réglé cette affaire.')};
}
export function tasks(state,day){
 return Object.entries(state.npcs).filter(([,m])=>m.task?.status==='active'&&day<=m.task.until).map(([id,m])=>({id,name:m.name,place:m.place,until:m.task.until,text:m.task.type==='prime'?(m.task.fait>=m.task.besoin?'Toucher la prime : '+solde(m.task):'Abattre des '+m.task.nom+' dans le canton ('+m.task.fait+'/'+m.task.besoin+')'):'Apporter une ration'}));
}

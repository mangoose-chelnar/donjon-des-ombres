import { hardiesse } from './dialogue-horizon.js';
import { anDe, prochesDe, ansDits, vivant, profilDe } from './foyers.js';
import { prochesReg } from './dynasties.js';
import { METIERS } from './metiers.js';
import { ageDuPeuple } from './apparence.js';
import { recordAid, recordConversation } from './dialogue-social.js';
import { decide } from './dialogue-reseau.js';
import { TOPICS, profileOverrides, profileMatchers } from './dialogue-registre.js';
import { relation, relationLue, retenir, reconnaissance, ajuster, dimensions } from './memoire.js';
import { reactionDe } from './dialogue-reactions.js';
import { closDe, pisteDe, rangPossible } from './enquetes.js';
import { minusculeInitiale, identiteVoix, humeurDe, accueilVoix, cadreVoix, ignoranceVoix, auTravail } from './dialogue-voix.js';
export { minusculeInitiale }; // source unique : dialogue-voix.js
export { TOPICS };
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0)/4294967296;}
// Une expression-clé d'au moins deux mots, contenue telle quelle dans la question : le sujet est sûr (les mots-clés
// passent alors devant le réseau de compréhension)
export function expressionDe(input){const q=' '+norm(input)+' ';for(const [id,t] of Object.entries(TOPICS))for(const a of t.aliases||[]){const n=norm(a);if(n.includes(' ')&&q.includes(' '+n+' '))return id;}return null;}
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
// Confiance du PNJ envers la compagnie : relation personnelle (affinité) et habitude (visites). Une seule formule.
export const confiance=m=>clamp(.24+(m?.affinity||0)*.65+Math.min(m?.visits||0,10)*.025);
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
 let m=state.npcs[id];const neuve=!m;
 if(!m){
  const rnd=k=>hash(id+':'+k);
  m=state.npcs[id]={name:npc.name,role:profession(npc),place:ctx.placeName,placeId:ctx.placeId,first:ctx.day,last:ctx.day,visits:0,affinity:0,asked:{},knowledge:[],personality:{social:.25+.7*rnd('social'),honesty:.3+.68*rnd('honest'),caution:.15+.8*rnd('caution')},family:rnd('family')>.45?'des proches dans les environs':rnd('family')>.18?'un foyer à tenir':'peu de proches à qui parler'};
 }
 m.personality.hardiesse=hardiesse(npc);
 // L'affinité est tenue par le registre des relations (memoire.js), qui survit à l'éviction : une mémoire recréée la
 // reprend ; une mémoire existante et le registre restent égaux (ajuster écrit les deux ; une écriture directe est reprise).
 const R=npc.id&&relationLue(state,npc.id);if(R){if(neuve)m.affinity=R.affinite;else R.affinite=m.affinity;}
 // Le même jour, rouvrir le dialogue ne crée pas indéfiniment de confiance.
 if(ctx.day>m.last){m.asked={};m.dits={};m.last=ctx.day;}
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
 // Ce qu'il se rappelle de la compagnie (registre des relations), avant de noter la rencontre du jour
 const R=npc.id&&npc.role!=='traveller'?relation(state,npc,ctx.day):null,souv=R?reconnaissance(R,ctx.day,npc.id):null;
 if(R){R.vu=ctx.day;retenir(state,npc,'rencontre',{jour:ctx.day});}
 const g=accueil(state,npc,m,ctx,R);if(souv&&!/^Nous nous sommes/.test(souv))g.text=souv+' '+g.text.replace(/^Je vous reconnais(, [^.]+)?\. /,'');else if(souv&&m.visits<=1)g.text=souv+' '+g.text;
 return {id,m,...g};
}
// La voix d'une personne (dialogue-voix.js) : son métier, son rang, son peuple, son tempérament et ce qu'elle retient de
// la compagnie (B03). Un enfant garde ses mots à lui.
export function voixDe(state,npc,m,day){const R=npc?.id?relationLue(state,npc.id):null;return {V:identiteVoix(npc,profession(npc),m),humeur:humeurDe(R,R?dimensions(R,day,npc.id):null),R};}
function accueil(state,npc,m,ctx,R){
 if(npc.age==='enfant')return {text:m.visits>1?'Ah, c’est encore vous !':'Bonjour… Vous êtes qui, vous ?'};
 const {V,humeur}=voixDe(state,npc,m,ctx.day),revu=m.visits>1||!!R?.souvenirs.some(s=>s.jour<ctx.day);
 return {text:accueilVoix(V,{revu,humeur,orateur:ctx.orateur,jour:ctx.day,visite:m.visits,contexte:{auTravail:auTravail(npc)}})};
}
function learn(m,f,ctx){
 const old=m.knowledge.find(k=>k.id===f.id);
 if(old){if(f.quality>old.quality||f.day>old.day)Object.assign(old,{...f,learned:ctx.day});return old;}
 const entry={...f,learned:ctx.day};m.knowledge.push(entry);
 if(m.knowledge.length>12){const i=m.knowledge.findIndex(k=>k.ref?.type!=='enquete');m.knowledge.splice(i<0?0:i,1);} // un savoir d'enquête (B06) ne cède pas sa place à une nouvelle de passage
 return entry;
}
export function availableFact(m,npc,ctx,topic){
 const facts=ctx.facts.filter(f=>f.day<=ctx.day&&ctx.day-f.day<=f.ttl&&(topic==='rumeurs'?f.news:f.topic===topic)).sort((a,b)=>a.day-b.day||a.quality-b.quality).slice(-8);
 for(const f of facts){
  // B06 : un fait d'enquête est déjà propre à ce PNJ (son fournisseur a vérifié qu'il a une raison réelle de le savoir)
  const enq=f.ref?.type==='enquete',score=skillFor(npc,f.topic),quality=enq?f.quality:clamp(f.quality* (.45+.55*score));
  // Compétence, distance et ancienneté déterminent l'accès, jamais le réseau.
  if(!enq&&(score<.28||(!f.socialRelay&&hash(m.name+'|'+f.id) > clamp(score+.25-(f.hops||0)*.20))))continue;
  learn(m,{...f,quality},ctx);
 }
 // Une fin d'événement reçue clôt ce qu'on savait (B05) ; sans elle, la dernière nouvelle reste, avec sa date
 // (B06 : la nouvelle de la destruction d'un camp clôt aussi ce qu'on savait de ce camp). Ce qu'on sait d'un objet
 // d'enquête passe avant les nouvelles générales du même sujet : c'est ce qu'on sait de plus précis.
 const clos=closDe(m.knowledge),enq=f=>f.ref?.type==='enquete'?1:0;
 return m.knowledge.filter(f=>!clos(f)&&(!ctx.factChoice||f.id===ctx.factChoice)&&(topic==='rumeurs'?f.news:f.topic===topic)).sort((a,b)=>enq(b)-enq(a)||b.day-a.day||(b.ref?.rang||0)-(a.ref?.rang||0)||b.quality-a.quality)[0]||null;
}
const quote=s=>'« '+s+' »';
// Degré de certitude d'un fait pour celui qui le sait : jamais l'état du monde, seulement ce qu'il en a reçu.
export function certitude(f,day,action){
 if(!f)return 'inconnu';
 if(action==='deforme')return 'erroné';
 if(day-f.day>f.ttl/2)return 'périmé';
 if((f.hops||0)===0&&(f.temoin||f.quality>=.85))return 'observé';
 return (f.hops||0)<=1&&f.quality>=.6?'rapporté':'rumeur';
}
export function answer(state,npc,ctx,input){
 const topic=topicOf(input),{m}=getMemory(state,npc,ctx);
 if(!topic){m.dernier=null;return {text:quote('Je ne comprends pas ce que vous cherchez. Parlez-moi de mon métier, des routes ou des nouvelles.'),action:'inconnu'};}
 const repeat=m.asked[topic]||0; m.asked[topic]=Math.min(20,repeat+1);
 m.dernier=null; // les relances ne portent que sur la réponse qui vient d'être donnée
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
 if(!fact){m.dernier={topic,fact:null,action:'ignorance',day:ctx.day};return {topic,action:'ignorance',text:quote((npc.age==='enfant'?'Je n’en sais rien de sûr.':ignoranceVoix(identiteVoix(npc,profession(npc),m),topic+':'+ctx.day))+' '+(topic==='magie'?'Demandez plutôt à un érudit ou à un prêtre.':topic==='commerce'?'Voyez les marchands.':topic==='securite'?'La garde en saura peut-être davantage.':'Quelqu’un d’autre pourra peut-être vous renseigner.'))};}
 const trust=confiance(m);
 const fatigue=ctx.hour>=21||ctx.hour<6?.8:.25,age=Math.max(0,ctx.day-fact.day);
 const quality=clamp(fact.quality-age*.018);
 const x=[quality,m.personality.social,trust,fatigue,fact.secret||.1,m.personality.honesty,clamp(repeat/5),fact.urgency||.4];
 let action=decide(x,quality<.55?['rumeur','refus','deforme']:['franc','prudent','rumeur','refus','deforme']);
 // Les secrets et les témoignages de seconde main ne deviennent jamais certains.
 if((fact.secret||0)>.7&&trust<.5)action='refus';
 // Répéter la question le même jour ne change pas la réponse (ni refus levé, ni fait déformé autrement) : le PNJ redit ce
 // qu'il a dit, et le fait remarquer à partir de la troisième fois. Le sens reste ; seule la formulation peut varier.
 const dit=(m.dits??={})[topic];if(dit?.id===fact.id&&dit.day===ctx.day)action=dit.action;else m.dits[topic]={id:fact.id,action,day:ctx.day};
 const r=dire(state,npc,ctx,m,fact,topic,action,quality);
 return repeat>=2&&dit?.id===fact.id?{...r,text:quote('Je vous l’ai déjà dit. '+r.text.replace(/^« | »$/g,'')),repete:true}:r;
}
// Dire un fait selon l'action choisie : la même phrase, le même journal (heard), la même provenance, que la réponse
// vienne d'une question ou d'une pression sociale (social.js). Les règles de certitude s'appliquent ici.
// Première lettre en minuscule pour enchaîner une phrase (« On m’a dit que les… »), sauf devant un nom propre :
// seuls les mots grammaticaux courants sont baissés (« Wolfsbach et Eitweg » garde sa majuscule).
function dire(state,npc,ctx,m,fact,topic,action,quality){
 if(action==='franc'&&((fact.hops||0)>0||quality<.72))action='rumeur';
 if(action==='franc'&&npc.age==='adolescent'&&topic!=='orientation')action='rumeur'; // un apprenti répète ce qu'il a entendu
 const lower=minusculeInitiale(fact.short),relay=/^[aeiouéèêh]/i.test(lower)?'On m’a dit qu’':'On m’a dit que ';
 const base={franc:fact.detail,prudent:fact.short,rumeur:relay+lower+' Je n’en suis pas certain.',deforme:fact.distorted||'Certains en font toute une histoire. '+fact.short+' Ne me demandez pas de confirmer.',refus:'Je préfère ne pas en parler.'}[action];
 // La voix ne change que le cadre : le fait, sa certitude et sa source restent ceux du moteur
 const vx=npc.age==='enfant'?null:voixDe(state,npc,m,ctx.day),phrase=(vx&&cadreVoix(vx.V,action,fact,{jour:ctx.day,n:m.asked?.[topic]||0,humeur:vx.humeur,contexte:{auTravail:auTravail(npc)}}))||base;
 if(action!=='refus'&&fact.news){
  recordConversation(state,npc,ctx,fact);
  const known=state.heard.findIndex(r=>r.id===fact.id&&r.from===npc.name);if(known>=0)state.heard.splice(known,1);state.heard.push({id:fact.id,from:npc.name,day:ctx.day,topic:fact.topic,text:phrase,action,source:action==='deforme'?null:fact.source,eventDay:fact.day,hops:fact.hops||0});
  if(state.heard.length>40)state.heard.shift();
 }
 m.dernier={topic,fact:fact.id,action,day:ctx.day}; // ce dont on vient de parler, pour les relances
 const hint=fact.mapHint;const mapHint=hint&&['franc','prudent','rumeur'].includes(action)?{...hint,level:action==='franc'?hint.level:Math.min(2,hint.level),radius:action==='franc'?hint.radius:Math.max(1500,hint.radius)}:null;
 // B05 : une réaction d'attitude, à part du texte (le modèle de parole ne la reformule pas ; elle n'est pas un fait)
 const reaction=vx?reactionDe({npc,m,fact,action,ctx,V:vx.V,humeur:vx.humeur}):null;
 // B06 : un fait d'enquête dit franchement, prudemment ou par ouï-dire se note au journal et sur la carte, avec la précision
 // que ce PNJ connaît et la position qu'il connaît (jamais la position réelle d'aujourd'hui)
 const piste=pisteDe(fact,action,npc);
 return {topic,action,mapHint,...(piste?{piste}:{}),text:quote(phrase),...(reaction?{reaction}:{}),fact:action==='refus'?null:{id:fact.id,source:fact.source,day:fact.day,hops:fact.hops||0,quality}};
}
// Un fait obtenu en insistant (persuader, rassurer, corrompre, intimider, mentir) : seul un fait que le PNJ sait encore,
// dit au plus franchement selon l'issue ; un secret (secret > .7) ne sort en entier que sur une réussite nette, et ce qu'on
// arrache par la menace peut être déformé. Rend la même forme qu'une réponse, ou null si le PNJ ne le sait pas.
export function revelerFait(state,npc,ctx,factId,issue,acte){
 const {m}=getMemory(state,npc,ctx),clos=closDe(m.knowledge),fact=m.knowledge.find(k=>k.id===factId&&!clos(k));if(!fact)return null;
 const quality=clamp(fact.quality-Math.max(0,ctx.day-fact.day)*.018),secret=(fact.secret||0)>.7;
 let action=issue==='nette'?'franc':issue==='reussite'?(secret?'prudent':'franc'):issue==='partielle'?(acte==='intimider'?'deforme':secret?'refus':'prudent'):'refus';
 if(action==='refus'){m.dernier={topic:fact.topic,fact:fact.id,action:'refus',day:ctx.day};return {topic:fact.topic,action:'refus',text:quote('Je préfère ne pas en parler.'),fact:null};}
 return dire(state,npc,ctx,m,fact,fact.topic,action,quality);
}
function help(m,npc,ctx){
 if(npc.role==='traveller')return {topic:'aide',text:quote('Rien pour l’instant, je poursuis ma route.')};
 const t=m.task;
 if(t?.status==='active'&&ctx.day>t.until)t.status='expired';
 if(t?.status==='active')return {topic:'aide',text:quote('Avez-vous trouvé cette ration ?'),task:'deliver'};
 if(t?.status==='offered'&&ctx.day<=t.until)return {topic:'aide',text:quote('Il me manque une ration pour le foyer. Pourriez-vous m’aider ?'),task:'accept'};
 if(t&&ctx.day<=t.until+7)return {topic:'aide',text:quote(t.status==='done'?'Grâce à vous, je m’en suis sorti. Merci.':'Non, j’ai dû m’arranger autrement.')};
 if(ctx.shortage&&ctx.placeId&&['paysan','artisan','habitant','mendiant'].includes(m.role)){
  m.task={type:'ration',status:'offered',created:ctx.day,until:ctx.day+3};
  return {topic:'aide',text:quote('Il manque des vivres ici. Une ration pour mon foyer ferait une vraie différence.'),task:'accept'};
 }
 return {topic:'aide',text:quote('Pas de service à demander aujourd’hui. Merci d’avoir proposé.')};
}
export function taskAction(state,npc,ctx,action,inventory){
 const {m}=getMemory(state,npc,ctx),t=m.task;
 if(!t||ctx.day>t.until){if(t&&t.status!=='done')t.status='expired';return {text:quote('Il est trop tard, je me suis arrangé autrement.')};}
 if(action==='accept'&&t.status==='offered'){t.status='active';return {text:quote('Merci. Rapportez-moi une ration avant trois jours.'),task:'deliver'};}
 if(action==='deliver'&&t.status==='active'){
  if(inventory.food<1)return {text:quote('Vous n’avez pas de ration à me donner.'),task:'deliver'};
  inventory.food--;t.status='done';ajuster(state,npc,clamp(m.affinity+.35)-m.affinity,ctx.day);retenir(state,npc,'aide',{jour:ctx.day,ref:'ration:'+t.created});
  recordAid(state,npc,ctx);
  return {text:quote('Merci. Je n’oublierai pas votre aide.'),done:true};
 }
 return {text:quote('Nous avons déjà réglé cette affaire.')};
}
export function tasks(state,day){
 return Object.entries(state.npcs).filter(([,m])=>m.task?.status==='active'&&day<=m.task.until).map(([id,m])=>({id,name:m.name,place:m.place,until:m.task.until,text:'Apporter une ration'}));
}

// Relances sur ce dont on vient de parler : la source, une précision, le lieu, ou quelqu'un d'autre à interroger.
// Elles ne lisent que le fait déjà su (mémoire du personnage) et le voisinage réel : aucun fait de plus, aucun secret.
export const RELANCES_FAIT={source:'Qui vous l’a dit ?',preciser:'Pouvez-vous préciser ?',lieu:'Où exactement ?',enqueter:'Qui d’autre pourrait savoir ?',expert:'Question de connaisseur'};
const cleRelance=d=>d.fact||('?'+d.topic+'@'+d.day); // une ignorance n'a pas de fait : on la repère par sujet et jour
export function relancesPossibles(m,day,{expert=false}={}){
 const d=m?.dernier;if(!d||d.day!==day)return [];
 if(d.action==='ignorance')return (m.relances||{})[cleRelance(d)+':enqueter']!=null?[]:['enqueter']; // jour 0 compris
 const f=m.knowledge.find(k=>k.id===d.fact);if(!f||d.action==='refus')return [];
 const out=['source'];
 if(['prudent','rumeur','deforme'].includes(d.action)&&f.detail&&f.detail!==f.short)out.push('preciser');
 if((f.mapHint||f.lieu||f.ref?.type==='enquete')&&d.action!=='deforme')out.push('lieu'); // une version déformée ne mène nulle part
 if(expert&&['prudent','rumeur','deforme'].includes(d.action))out.push('expert'); // un connaisseur de la compagnie (savoir-faire) sait quoi demander
 out.push('enqueter');
 return out.filter(k=>(m.relances||{})[cleRelance(d)+':'+k]==null);
}
export function relance(state,npc,ctx,kind,contacts=[],{enqueteur=null,specialiste=null}={}){
 const {m}=getMemory(state,npc,ctx),d=m.dernier;
 if(!d||d.day!==ctx.day||!relancesPossibles(m,ctx.day,{expert:!!specialiste}).includes(kind))return {action:'inconnu',text:quote('De quoi parlions-nous, déjà ?')};
 const f=d.fact?m.knowledge.find(k=>k.id===d.fact):null,trust=confiance(m),age=f?Math.max(0,ctx.day-f.day):0;
 {m.relances??={};m.relances[cleRelance(d)+':'+kind]=ctx.day;const cles=Object.keys(m.relances);if(cles.length>24)delete m.relances[cles[0]];}
 const quand=age===0?'aujourd’hui':age===1?'hier':'il y a '+age+' jours';
 if(kind==='source'){
  const c=certitude(f,ctx.day,d.action);
  // Un secret ne se rattache pas à sa source devant un inconnu ; un menteur brouille la piste.
  if((f.secret||0)>.5&&trust<.5||m.personality.honesty<.4&&(f.secret||0)>.3)return {topic:d.topic,action:'refus',text:quote('Peu importe qui me l’a dit.')};
  const qui=/ \(conversation\)$/.test(f.source)?'De '+f.source.replace(/ \(conversation\)$/,'')+', qui m’en a parlé':'D’où je le tiens ? '+f.source.charAt(0).toUpperCase()+f.source.slice(1);
  const t=c==='observé'?'Je l’ai vu de mes yeux, '+quand+'.':c==='erroné'?'Tout le monde le dit, voilà tout.':qui+', '+quand+'.'+(c==='rumeur'||c==='périmé'?' Ça a pu changer depuis.':'');
  return {topic:d.topic,action:c==='observé'?'franc':'prudent',text:quote(t),fact:{id:f.id,source:f.source,day:f.day,hops:f.hops||0,quality:f.quality}};
 }
 // Question de connaisseur : le PNJ dit ce qu'il sait vraiment (le fait tel qu'il l'a appris, avec sa certitude), et
 // démêle une version déformée ; jamais un secret devant un inconnu, jamais plus que ce qu'il sait
 if(kind==='expert'){
  if((f.secret||0)>.5&&trust<.5)return {topic:d.topic,action:'refus',text:quote('Vous vous y connaissez, je vois. Mais ça ne regarde personne.'),specialiste};
  const sur=(f.hops||0)===0&&f.quality>=.72,t=sur?f.detail:'D’après ce qu’on m’a dit : '+minusculeInitiale(f.detail)+' Je n’en suis pas certain.';
  return {topic:d.topic,action:sur?'franc':'rumeur',text:quote((d.action==='deforme'?'Bon, je vous l’accorde, on exagère. ':'')+t),fact:{id:f.id,source:f.source,day:f.day,hops:f.hops||0,quality:f.quality},specialiste};
 }
 if(kind==='preciser'){
  if((f.secret||0)>.5&&trust<.5)return {topic:d.topic,action:'refus',text:quote('J’en ai déjà trop dit.')};
  return {topic:d.topic,action:d.action==='deforme'?'deforme':'rumeur',text:quote(d.action==='deforme'?(f.distorted||f.short):f.detail),fact:{id:f.id,source:f.source,day:f.day,hops:f.hops||0,quality:f.quality}};
 }
 if(kind==='lieu'){
  // B06 : « Où exactement ? » ne rend jamais plus précis que ce que le PNJ sait, ni un secret devant un inconnu
  if(f.ref?.type==='enquete'){
   if((f.secret||0)>.5&&trust<.5)return {topic:d.topic,action:'refus',text:quote('Ça, je ne vous le montrerai pas.')};
   const piste=pisteDe(f,'prudent',npc);return {topic:d.topic,action:'prudent',piste,text:quote('À peu près par là. Je ne saurais pas être plus précis.')};
  }
  const h=f.mapHint;
  if(!h)return {topic:d.topic,action:'prudent',text:quote('Du côté de '+f.lieu+', à ce qu’on dit. Je ne saurais pas être plus précis.')};
  return {topic:d.topic,action:'franc',mapHint:{...h,level:Math.min(2,h.level),radius:Math.max(1500,h.radius)},text:quote(f.lieu?'Du côté de '+f.lieu+'. Je vous le montre sur votre carte.':'Je vous montre à peu près où, sur votre carte.')};
 }
 // Enquête : quelqu'un du voisinage réel qui en sait plus long sur ce sujet ; à défaut, le métier qui le saurait.
 const fiche=c=>(ctx.roster||[]).find(r=>r.id===c.id)||{role:npc.role,...c}; // le contact tel que la population le décrit
 // B06 : sur un camp ou une bande, un proche dont le métier donnerait un niveau plus précis (un homme des bois, la garde,
 // l'autorité du lieu) ; une supposition du PNJ, jamais la garantie que ce proche sait. Un contrebandier n'est jamais désigné.
 if(d.topic==='securite'){const mien=f?.ref?.type==='enquete'?f.ref.rang:0,cand=contacts.filter(c=>c.id!==npc.id&&c.name).map(c=>({c,r:rangPossible('camp',fiche(c))})).filter(x=>x.r>mien).sort((a,b)=>b.r-a.r||(b.c.strength||0)-(a.c.strength||0))[0];
  if(cand)return {topic:d.topic,action:'franc',text:quote('Allez voir '+cand.c.name+(cand.c.title?', '+cand.c.title.toLowerCase():'')+'. Si quelqu’un en sait plus, c’est de ce côté-là, mais je ne vous promets rien.'),contact:cand.c.id};}
 const best=contacts.filter(c=>c.id!==npc.id&&c.name).map(c=>({c,k:skillFor(fiche(c),d.topic),s:skillFor(fiche(c),d.topic)+(c.strength||0)*.3})).filter(x=>x.k>skillFor(npc,d.topic)+(enqueteur?.05:.15)).sort((a,b)=>b.s-a.s)[0]; // un enquêteur de la compagnie sait tirer un nom de moins
 if(best)return {topic:d.topic,action:'franc',text:quote('Allez voir '+best.c.name+(best.c.title?', '+best.c.title.toLowerCase():'')+'. '+(best.c.kind==='famille'?'C’est de la famille : dites que vous venez de ma part.':'On en sait plus long que moi là-bas.')),contact:best.c.id,enqueteur:enqueteur&&best.k<=skillFor(npc,d.topic)+.15?enqueteur:null};
 const metier={securite:'à la garde',garnison:'à la garde',tactiques:'aux gens d’armes',commerce:'aux marchands',convois:'aux marchands',rumeurs:'à l’aubergiste',routes:'aux voyageurs, à l’auberge',magie:'à un érudit ou à un prêtre',religion:'au prêtre',souterrains:'aux mineurs, s’il en reste',navigation:'aux bateliers'}[d.topic];
 return {topic:d.topic,action:'ignorance',text:quote(metier?'Demandez plutôt '+metier+'.':'Je ne vois personne ici qui en sache plus.')};
}


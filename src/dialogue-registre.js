// Point d'extension commun : un module métier déclare ses sujets, compétences et sources.
// Aucun accès au moteur de rendu, aucune dépendance au registre du jeu.
export const TOPICS={
 quotidien:{label:'Le quotidien',words:'quotidien travail journee vie occupation nouvelles personnelles'},
 metier:{label:'Votre métier',words:'metier profession travail atelier savoir faire gagne-pain',aliases:['vous faites dans la vie','que faites vous dans la vie','vous faites quoi comme travail','quel travail faites vous','de quoi vivez vous']},
 famille:{label:'Vos proches',words:'famille enfants proches parents foyer maison'},
 commerce:{label:'Commerce et vivres',words:'commerce prix pain famine vivres nourriture ration argent marche farine'},
 routes:{label:'Routes et voyages',words:'route chemin voyage diligence bateau gué trajet carrefour ville transport'},
 securite:{label:'Sécurité et factions',words:'securite garde soldats armee orques gobelins brigands danger patrouille hordes raids morts vivants'},
 nature:{label:'Nature et saison',words:'nature foret chasse animal faune gibier recolte champ saison meteo'},
 rumeurs:{label:'Les rumeurs',words:'rumeur rumeurs nouvelle nouvelles entendu raconte'},
 religion:{label:'Religion et traditions',words:'religion foi dieu temple fete festival tradition culte sigmar'},
 magie:{label:'Magie et lieux étranges',words:'magie sorcier sort demon mystere lieu remarquable ruine tumulus etrange'},
 aide:{label:'Besoin d’aide ?',words:'aide aider service quete mission probleme besoin'},
 relation:{label:'Vous souvenez-vous de nous ?',words:'souvenir souvenez souviens confiance reputation connaitre rencontre'}
};
const PACKS=new Map(),PROVIDERS=[],PROFILES=new Map(),errors=[];
const ID=/^[a-z][a-z0-9_-]{0,63}$/;
const validId=id=>typeof id==='string'&&ID.test(id)&&!['constructor','prototype','__proto__'].includes(id);
const present=(o,k)=>Object.hasOwn(o,k);
const finite01=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1;
const fail=(s)=>{throw new Error('Extension de dialogue : '+s);};
export function registerDialoguePack(pack){
 if(!pack||!validId(pack.id))fail('identifiant invalide');
 if(PACKS.has(pack.id))fail('doublon '+pack.id);
 const topics=pack.topics||{}, profiles=pack.profiles||[], providers=pack.providers||[];
 if(!Array.isArray(profiles)||!Array.isArray(providers))fail('profils et fournisseurs doivent être des tableaux');
 const topicIds=new Set([...Object.keys(TOPICS),...Object.keys(topics)]);
 // Validation complète avant mutation : un pack invalide ne laisse pas de registre partiel.
 for(const [id,t] of Object.entries(topics)){
  if(!validId(id)||present(TOPICS,id)||typeof t?.label!=='string'||!t.label.trim()||typeof t.words!=='string'||!t.words.trim())fail('sujet invalide ou en double : '+id);
  if(t.aliases&&(!Array.isArray(t.aliases)||t.aliases.some(a=>typeof a!=='string'||!a.trim())))fail('alias invalides : '+id);
  if(t.knowledge&&!topicIds.has(t.knowledge))fail('compétence de référence inconnue : '+id);
  if(Object.values(t.skills||{}).some(v=>!finite01(v)))fail('compétence invalide : '+id);
 }
 const newProfiles=new Set(['aubergiste','marchand','paysan','forestier','artisan','garde','pretre','batelier','voyageur','notable','erudit','mendiant','habitant']);
 for(const p of profiles){
  if(!validId(p?.id)||PROFILES.has(p.id)||newProfiles.has(p.id)||!Array.isArray(p.match)||!p.match.length||p.match.some(v=>typeof v!=='string'||!v.trim())||!p.skills||
   Object.entries(p.skills).some(([k,v])=>!topicIds.has(k)||!finite01(v)))fail('profil invalide ou en double : '+p?.id);
  newProfiles.add(p.id);
 }
 const newProviders=new Set();
 for(const p of providers){
  if(!validId(p?.id)||newProviders.has(p.id)||!Array.isArray(p.topics)||!p.topics.length||p.topics.some(id=>!topicIds.has(id))||typeof p.read!=='function')fail('fournisseur invalide : '+p?.id);
  newProviders.add(p.id);
 }
 for(const [id,t] of Object.entries(topics))TOPICS[id]={...t,pack:pack.id};
 for(const p of profiles)PROFILES.set(p.id,{...p});
 for(const p of providers)PROVIDERS.push({...p,pack:pack.id});
 PACKS.set(pack.id,{id:pack.id,description:pack.description||'',topics:Object.keys(topics),providers:providers.map(p=>p.id),profiles:profiles.map(p=>p.id)});
 return PACKS.get(pack.id);
}
export const dialoguePacks=()=>[...PACKS.values()].map(p=>({...p,topics:[...p.topics],providers:[...p.providers],profiles:[...p.profiles]}));
export const profileOverrides=role=>PROFILES.get(role)?.skills;
export const profileMatchers=()=>[...PROFILES.values()];
export const dialogueErrors=()=>errors.slice();
function warn(id,e){
 const text=id+' : '+String(e?.message||e).slice(0,200);
 if(!errors.includes(text)){errors.push(text);if(errors.length>30)errors.shift();}
}
const refDeFait=r=>{if(!r||typeof r!=='object'||typeof r.type!=='string')return undefined;const o={};for(const [k,v] of Object.entries(r).slice(0,10))if(v===null||typeof v==='number'&&Number.isFinite(v)||typeof v==='boolean'||typeof v==='string'&&v.length<=80)o[k]=v;return o;};
function normalizeFact(raw,p,ctx){
 if(!raw||typeof raw.key!=='string'||!raw.key.trim()||!p.topics.includes(raw.topic)||typeof raw.detail!=='string'||!raw.detail.trim()||typeof raw.short!=='string'||!raw.short.trim())fail('fait incomplet');
 const day=raw.day??ctx.day,quality=raw.quality??.9,ttl=raw.ttl??7,hops=raw.hops??0;
 if(!Number.isInteger(day)||day>ctx.day||!finite01(quality)||!Number.isFinite(ttl)||ttl<=0||ttl>365||!Number.isInteger(hops)||hops<0||hops>10)fail('date ou fiabilité invalide');
 if(raw.secret!==undefined&&!finite01(raw.secret)||raw.urgency!==undefined&&!finite01(raw.urgency))fail('secret ou urgence invalide');
 const hint=raw.mapHint, mapHint=hint&&typeof hint.id==='string'&&hint.id.length<=120&&Number.isInteger(hint.level)&&hint.level>=1&&hint.level<=3&&Number.isFinite(hint.radius)&&hint.radius>=0&&hint.radius<=12000?{id:hint.id,level:hint.level,radius:hint.radius}:undefined;
 return {mapHint,id:p.pack+':'+p.id+':'+ctx.placeId+':'+raw.key.slice(0,120),topic:raw.topic,day,quality,ttl,hops,source:String(raw.source||'connaissance locale').slice(0,100),news:!!raw.news,secret:raw.secret??.1,urgency:raw.urgency??.3,detail:raw.detail.slice(0,500),short:raw.short.slice(0,300),distorted:typeof raw.distorted==='string'?raw.distorted.slice(0,500):undefined,
  // Contrat de faits : où cela se passe, et si la source l'a vu elle-même (sinon, ouï-dire)
  lieu:typeof raw.lieu==='string'&&raw.lieu.trim()?raw.lieu.trim().slice(0,80):undefined,temoin:raw.temoin===true||undefined,
  // Référence structurée pour les gestionnaires (missions, politique) : quelques valeurs simples, jamais affichées
  ref:refDeFait(raw.ref)};
}
export function collectDialogueFacts(ctx,requested){
 const facts=new Map();
 for(const p of PROVIDERS){
  // Pas de requête coûteuse pour un sujet sans rapport : les nouvelles n'appellent
  // que les sources qui se déclarent propagatrices de nouvelles.
  if(requested&&!(requested==='rumeurs'?p.news:p.topics.includes(requested)))continue;
  const id=p.pack+':'+p.id;
  try{
   const list=p.read(ctx);
   if(!Array.isArray(list))fail('le fournisseur ne rend pas un tableau');
   for(const raw of list.slice(0,16)){try{const f=normalizeFact(raw,p,ctx);facts.set(f.id,f);}catch(e){warn(id,e);}}
  }catch(e){warn(id,e);}
 }
 return [...facts.values()];
}

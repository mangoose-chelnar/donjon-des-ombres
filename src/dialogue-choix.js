// Présentation seulement : ni lecture de fournisseurs, ni apprentissage, ni mutation.
import { METIERS, fonctionDe } from './metiers.js';
import { topicsFor, profession, skillFor, relancesPossibles, RELANCES_FAIT } from './dialogues.js';

export const MAX_CHOIX = 4; // habitant ordinaire : quatre choix (un enfant n'a que trois sujets)
export const MAX_ECRAN = 5; // B07 : la cinquième place ne sert qu'à garder la conversation quand les services remplissent l'écran
export const MAX_RELANCES = 2;
export const TAILLE_PAGE = 6;
const PRIORITES = {
  aubergiste:['rumeurs','commerce','routes','localite','metier','convois'],
  marchand:['commerce','convois','production','routes','metier','rumeurs'],
  paysan:['nature','metier','sites_ruraux','production','famille','commerce'],
  forestier:['nature','sites_ruraux','lieux','relief','routes','metier','securite'],
  artisan:['metier','sites_ruraux','artisanat','commerce','production','localite'],
  garde:['securite','garnison','routes','metier','tactiques'],
  pretre:['religion','refugies','traditions','magie','metier'],
  batelier:['navigation','routes','relief','metier','commerce'],
  voyageur:['routes','orientation','rumeurs','diligence','securite'],
  notable:['localite','garnison','commerce','production','reconstruction'],
  erudit:['magie','traditions','souterrains','lieux','metier'],
  mendiant:['rumeurs','refugies','commerce','localite','relations_locales'],
  habitant:['metier','localite','rumeurs','famille','nature']
};
// Les fonctions explicites du pack PNJ V3.1 affinent les profils généraux.
const FONCTIONS = {
  herboriste:['nature','metier','commerce','lieux'],
  apothicaire:['metier','artisanat','commerce','refugies'],
  chirurgien:['metier','refugies','localite','commerce'],
  greffier:['localite','metier','reputation_locale','commerce'],
  cocher:['diligence','routes','orientation','rumeurs'],
  postillon:['diligence','routes','orientation','rumeurs'],
  palefrenier:['metier','diligence','routes','nature'],
  pelerin:['religion','routes','lieux','orientation']
};
const AIDE = new Set(['paysan','artisan','habitant','mendiant']);
const ENFANT = new Set(['quotidien','famille','metier','relation']);
const LIBELLES={
  quotidien:'Comment va la journée ?',metier:'Parlez-moi de votre métier.',famille:'Comment vont vos proches ?',
  commerce:'Comment va le marché ?',routes:'Et les chemins ?',securite:'Le coin est-il sûr ?',nature:'La campagne et la saison',
  rumeurs:'Quoi de neuf ?',religion:'Les rites et les fêtes',magie:'Des choses étranges ?',aide:'Puis-je vous aider ?',
  relation:'Vous souvenez-vous de nous ?',production:'Que produit-on ici ?',artisanat:'Les matières et les outils',
  convois:'Les arrivages',diligence:'Les prochaines diligences',navigation:'Les traversées en bateau',
  lieux:'Que voir dans les environs ?',garnison:'La garde du bourg',localite:'Parlez-moi du bourg.',
  orientation:'Où mènent les chemins ?',sites_ruraux:'Les fermes et ateliers proches'
};
const CATEGORIES=[
  {id:'vie',label:'Vie quotidienne',ids:['quotidien','famille','metier','aide','relation','localite','relations_locales','reputation_locale']},
  {id:'travail',label:'Métiers et commerce',ids:['commerce','production','artisanat','convois','reconstruction']},
  {id:'voyage',label:'Routes et environs',ids:['routes','orientation','diligence','navigation','nature','relief','lieux','sites_ruraux']},
  {id:'danger',label:'Nouvelles et sécurité',ids:['rumeurs','securite','garnison','tactiques','refugies']},
  {id:'croyances',label:'Croyances et mystères',ids:['religion','magie','traditions','souterrains']},
  {id:'autres',label:'Autres connaissances',ids:[]}
];
// Relances : après une réponse qui apprend quelque chose, les sujets qui la prolongent passent en tête, avec une
// question de suite. Ils restent des sujets du moteur : mêmes connaissances, mêmes refus, aucun fait de plus.
const RELANCES={
  rumeurs:[['orientation','C’est de quel côté ?'],['lieux','Cet endroit, vous le connaissez ?'],['securite','Faut-il s’en inquiéter ?']],
  commerce:[['convois','Quand arrivent les marchandises ?'],['production','D’où vient ce qu’on vend ici ?']],
  securite:[['garnison','Et la garde, elle tiendrait ?'],['tactiques','Comment se battent-ils ?'],['refugies','Il y a des blessés ?']],
  routes:[['orientation','Et pour s’orienter ?'],['diligence','Une diligence passe par là ?'],['navigation','Et par la rivière ?']],
  metier:[['artisanat','Avec quels outils, quelles matières ?'],['production','Et ce que vous produisez ?']],
  nature:[['sites_ruraux','Les fermes autour s’en sortent ?'],['relief','Et le terrain, plus loin ?']],
  localite:[['relations_locales','Qui faut-il connaître ici ?'],['reputation_locale','Et que dit-on de nous ?']],
  refugies:[['reconstruction','Et les réparations ?'],['securite','Que s’est-il passé ?']],
  magie:[['traditions','Qui étudie ces choses ?'],['souterrains','Des légendes sous terre ?']],
  lieux:[['orientation','Comment y aller ?'],['souterrains','Et dessous ?']],
  souterrains:[['lieux','Et en surface ?'],['securite','C’est dangereux ?']],
  garnison:[['tactiques','Contre qui se préparent-ils ?']],
  convois:[['routes','Par quelle route viennent-ils ?']]
};
const APPRIS=new Set(['franc','prudent','rumeur','deforme']);
function taskAvailable(npc,m,ctx) {
  const t=m?.task, day=ctx.day??0;
  if(npc.age==='enfant'||npc.role==='traveller')return false;
  if(t&&day<=t.until&&['active','offered'].includes(t.status))return true;
  return !!(ctx.shortage&&ctx.placeId&&AIDE.has(profession(npc))&&(!t||day>t.until+7));
}
function labelOf(id,t,npc,m,ctx) {
  if(id==='aide'&&taskAvailable(npc,m,ctx)){
    if(m?.task?.status==='active')return 'À propos de la ration demandée';
    if(m?.task?.status==='offered')return 'À propos du service proposé';
  }
  if(npc.age==='enfant')return ({quotidien:'Que fais-tu aujourd’hui ?',famille:'Ta famille',metier:'Tu aides à la maison ?',relation:'Tu te souviens de nous ?'})[id]||t.label;
  return LIBELLES[id]||t.label;
}
function entries(npc,m,ctx) {
  return topicsFor(npc,m).filter(([id])=>npc.age!=='enfant'||ENFANT.has(id)).map(([id,t])=>({id,label:labelOf(id,t,npc,m,ctx),category:(CATEGORIES.find(g=>g.ids.includes(id))||CATEGORIES.find(g=>g.ids.includes(t.knowledge))||CATEGORIES.at(-1)).id}));
}
function validFact(f,day) {return f&&Number.isFinite(f.day)&&f.day<=day&&day-f.day<=f.ttl&&(f.secret??0)<=.35&&(f.quality??0)>=.55;}
export function choixDialogue(npc,m={},ctx={},options={}) {
  const all=entries(npc,m,ctx), role=profession(npc), fn=fonctionDe(npc),ord=FONCTIONS[fn]||METIERS[fn]?.sujets||PRIORITES[role]||[] /* le métier réel, lu aussi dans le titre : ses sujets d'abord, les autres restent */, day=ctx.day??0;
  const limit=Math.max(0,Math.min(MAX_CHOIX,options.limit??MAX_CHOIX));
  const service=taskAvailable(npc,m,ctx);
  const known=(m.knowledge||[]).filter(f=>validFact(f,day));
  const relances=APPRIS.has(options.lastAction)?(RELANCES[options.lastTopic]||[]):[];
  // Les signalements observables et non secrets ne changent que l'ordre des questions,
  // jamais les réponses. Les autres rumeurs ne sont pas révélées par le menu.
  const alert=ctx.facts?.some(f=>f.topic==='securite'&&f.news&&f.source==='signalements locaux'&&validFact(f,day));
  const ranked=all.filter(t=>{
    if(options.exclude?.includes(t.id))return false;
    if(t.id==='aide')return service;
    if(t.id==='relation')return (m.visits||0)>1||(m.affinity||0)>0;
    if(t.id==='famille'&&npc.age!=='enfant'&&(m.affinity||0)<.25&&!['paysan','habitant'].includes(role))return false;
    return true;
  }).map((t,index)=>{
    const id=t.id,p=ord.indexOf(id),skill=skillFor(npc,id),memo=known.some(f=>f.topic===id);
    let score=skill*2.5+(memo?2:0)+(p<0?0:10-p*.85);
    if(id==='quotidien')score=15;
    if(id==='sites_ruraux'&&npc.siteRural)score=14;
    if(id==='metier')score=Math.max(score,7);
    if(id==='aide')score=30;
    if(id==='commerce'&&ctx.shortage)score+=5;
    if(id==='religion'&&ctx.festival)score+=4;
    if(id==='diligence'&&ctx.services?.relais&&skill>=.70)score+=9;
    if(id==='navigation'&&ctx.services?.port&&skill>=.70)score+=8;
    if(id==='securite'&&alert&&skill>=.60)score+=6;
    if(id==='famille'&&(m.affinity||0)>=.25)score+=4;
    if(npc.age==='enfant')score=({quotidien:15,famille:13,metier:11,relation:9})[id]||0;
    // Un sujet déjà traité cède sa place. Une demande personnelle demeure
    // accessible tant qu'elle est active, même si on en a déjà parlé.
    if(id!=='aide')score-=Math.min(3,m.asked?.[id]||0)*4;
    if(id===options.lastTopic&&id!=='aide')score-=8;
    const r=relances.findIndex(([x])=>x===id),suite=r>=0&&npc.age!=='enfant'&&!(m.asked?.[id]);
    if(suite)score+=16-r*2;
    return {...t,label:suite?relances[r][1]:t.label,score,index};
  }).sort((a,b)=>b.score-a.score||a.index-b.index);
  const suggested=ranked.slice(0,limit).map(({score,index,...t})=>t);
  // Les groupes contiennent aussi les suggestions : un choix écarté ou déjà
  // traité reste accessible, sans dépendre de l'apprentissage ou du classement.
  const groups=CATEGORIES.map(({id,label})=>({id,label,topics:all.filter(t=>t.category===id)})).filter(g=>g.topics.length);
  return {suggested,groups};
}
export function pageDialogue(group,page=0) {
  const topics=group?.topics||[], pages=Math.max(1,Math.ceil(topics.length/TAILLE_PAGE));
  const index=Math.max(0,Math.min(pages-1,Math.floor(Number(page)||0)));
  return {topics:topics.slice(index*TAILLE_PAGE,(index+1)*TAILLE_PAGE),page:index,pages};
}
// Relances sur le fait dont on vient de parler (au plus deux, en tête des choix) : après une rumeur, on demande
// d'abord une précision et la source ; après un fait franc, le lieu et la source ; après une ignorance, à qui s'adresser.
const ORDRE_RELANCES={franc:['lieu','source','enqueter'],prudent:['expert','preciser','source','lieu','enqueter'],rumeur:['expert','preciser','source','lieu','enqueter'],deforme:['expert','source','preciser','enqueter'],ignorance:['enqueter']};
export function relancesProposees(m,day,max=2,specialiste=null){
 const ok=relancesPossibles(m,day,{expert:!!specialiste}),ordre=ORDRE_RELANCES[m?.dernier?.action]||[];
 return ordre.filter(k=>ok.includes(k)).slice(0,max).map(id=>({id,label:id==='expert'&&specialiste?specialiste.nom+' ('+specialiste.specialite+') : une question de connaisseur':RELANCES_FAIT[id]}));
}


// B07 : l'écran principal d'une conversation, assemblé en un seul endroit (ui.js l'affiche tel quel, les tests le comptent).
// Un choix contextuel fait avancer la conversation : service scénarisé, choix de mission ou de tiers, service personnel,
// relance, sujet proposé. La navigation (Convaincre…, Autres sujets…, Mot-clé…, Relire, pages) et les sous-menus ne comptent
// pas. Rien n'est supprimé : services, missions et service personnel sont toujours là ; une longue liste de services se
// pagine (quatre par page). Quatre choix pour un habitant, la cinquième place seulement pour garder au moins un choix de
// conversation quand les services occupent les autres ; les relances (deux au plus) sont comprises dans le compte et
// cèdent la place aux missions ; aucun choix n'est inventé pour remplir l'écran.
export const SERVICES_PAGE = 4;
export function ecranDialogue({ options = [], missions = [], tache = null, page = 0, parle = true, relances = () => [], sujets = () => [] } = {}) {
  const taille = Math.max(1, Math.min(SERVICES_PAGE, MAX_ECRAN - (parle ? 1 : 0) - missions.length - (tache ? 1 : 0))); // la place de la conversation est gardée
  const pages = Math.max(1, Math.ceil(options.length / taille)), p = Math.max(0, Math.min(pages - 1, Math.floor(Number(page) || 0)));
  const vus = options.map((o, i) => ({ a: 'opt', v: String(i), label: o.label, type: 'service' })).slice(p * taille, (p + 1) * taille);
  const fixes = [...vus, ...missions.map((c) => ({ a: c.a, v: c.id, label: c.label, type: 'mission' })), ...(tache ? [{ a: 'dialogueTask', v: tache.id, label: tache.label, type: 'tache' }] : [])];
  const place = Math.max(parle ? 1 : 0, MAX_CHOIX - fixes.length), conversation = Math.max(0, Math.min(place, MAX_ECRAN - fixes.length));
  const su = missions.length ? [] : relances(Math.min(MAX_RELANCES, conversation)).slice(0, Math.min(MAX_RELANCES, conversation)).map((t) => ({ a: 'dialogueRelance', v: t.id, label: t.label, type: 'relance' }));
  // Une seule place : elle va au sujet de son métier (les rumeurs pour l'aubergiste) plutôt qu'à « Comment va la journée ? »
  const k = Math.max(0, conversation - su.length), l0 = sujets(k === 1 ? 2 : k), l = k === 1 && l0.length > 1 && l0[0].id === 'quotidien' ? l0.slice(1) : l0;
  const sj = l.slice(0, k).map((t) => ({ a: 'dialogueTopic', v: t.id, label: t.label, type: 'sujet' }));
  return { boutons: [...fixes, ...su, ...sj], page: p, pages, fixes: fixes.length };
}

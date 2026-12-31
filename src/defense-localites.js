// Adaptateur des raids existants : aucune nouvelle bataille ni nouvelle unité.
export function cibleLocaleRaid(sim,evt,candidates){
 if(evt.rural)return null;
 if(evt.localite!==undefined)return evt.localite;
 const list=candidates??sim.sectors?.[evt.secteur]?.settlements??[];
 return evt.localite=[...list].sort((a,b)=>(b.pop??b.rank??0)-(a.pop??a.rank??0)||a.id.localeCompare(b.id))[0]?.id??null;
}
export function consignerRaidLocal(sim,evt,id){
 if(!id||evt.rural)return false;
 const all=sim.defenseLocalites??={},r=all[id]??={jour:-1,raids:0,repousses:0,cles:[]};
 if(evt.jour<r.jour)return false;
 if(evt.jour!==r.jour)r.cles=[];
 const key=evt.id+':'+evt.type;if(r.cles.includes(key))return false;
 r.cles.push(key);r.jour=evt.jour;r.faction=evt.faction;r.auteur=evt.id??null; // la bande qui a frappé : une mission peut la viser
 if(evt.type==='raid_reussi'){r.raids++;r.dernierPillage=evt.jour;}else {r.repousses++;r.dernierRepli=evt.jour;}
 return true;
}
export function defenseLocale(sim,id,secteur){
 const r=sim?.defenseLocalites?.[id],day=sim?.day??0;
 const age=r?day-r.jour:Infinity;
 // L'alarme locale est brève. Un signal régional élevé justifie la fermeture des portes,
 // jamais une prétendue occupation ou un raid dont la localité n'est pas la cible.
 const regional=!!secteur&&secteur.alert>=40&&day-(secteur.lastReport??-100)<=2;
 const alerte=age>=0&&age<=1||regional;
 const etat=r&&day-r.dernierPillage<=3?'pillee':r&&day-r.dernierRepli<=3?'repoussee':alerte?'alerte':secteur?.alert>=15?'vigilance':'paisible';
 return {alerte,etat,dernier:r?.jour,faction:r?.faction,auteur:r?.auteur??null};
}

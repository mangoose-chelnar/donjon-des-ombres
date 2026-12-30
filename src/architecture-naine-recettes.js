// Géométrie originale CC0 : mètres, axe Y, façade vers -Z. Pièces basses à modénature taillée.
const B=(mat,x,y,z,w,h,d,solid=true,angle=0)=>({shape:'box',mat,x,y,z,w,h,d,solid,angle});
const C=(mat,x,y,z,w,h,d=w,solid=true)=>({...B(mat,x,y,z,w,h,d,solid),shape:'cyl'});
const A={};
function add(id,nom,pieces){A[id]={id,nom,pieces};}
add('mur_assises','Mur à assises cyclopéennes',[B('pierre',0,0,0,4,3.8,1.15),...Array.from({length:5},(_,i)=>B(i%2?'fer':'clair',0,.28+i*.73,-.59,3.98,.065,.09,false)),B('pierre',0,3.65,0,4.2,.35,1.4)]);
add('pilier_gradins','Pilier à gradins',[B('pierre',0,0,0,1.8,.4,1.8),B('pierre',0,.4,0,1.3,3.2,1.3),B('clair',0,1.4,-.66,.48,1.05,.08,false),B('pierre',0,3.6,0,1.7,.45,1.7)]);
add('portail','Portail monumental ouvert',[...[-1,1].flatMap(sign=>[B('pierre',sign*2.35,0,0,1.8,5.0,1.7),B('clair',sign*2.35,0,-.89,.38,4.5,.15,false),B('pierre',sign*2.35,4.5,0,2.1,.55,2)]),B('pierre',0,4.15,0,6.45,.95,1.7,false),B('clair',0,5.1,0,7.2,.45,1.95,false),B('pierre',0,5.55,0,5.8,.6,1.9,false),B('or',0,4.35,-.9,1.3,.28,.13,false)]);
add('herse','Vantaux de fer fermés',[B('fer',0,0,0,3.0,4.1,.24),...[-1.2,-.6,0,.6,1.2].map(x=>B('noir',x,.05,-.14,.11,3.98,.08,false)),B('or',0,1.75,-.18,1.4,.15,.1,false),B('fer',0,3.4,-.18,3,.18,.1,false)]);
add('tour','Tour carrée à couronnement étagé',[B('pierre',0,0,0,5.8,7.2,5.8),B('pierre',0,0,0,6.5,.7,6.5),B('clair',0,6.7,0,6.1,.42,6.1,false),B('pierre',0,7.2,0,5.15,.85,5.15),...[-1,1].flatMap(s=>[-1.6,0,1.6].map(x=>B('pierre',x,8.05,s*2.2,1,.95,.8))),B('noir',0,3.8,-2.91,.37,1.2,.08,false)]);
add('bastion','Bastion bas à contreforts',[B('pierre',0,0,0,5.4,4.6,5.4),B('pierre',0,0,0,6,.45,6),B('clair',0,4.4,0,5.7,.4,5.7),...[-2,0,2].map(x=>B('pierre',x,4.8,-2.2,.9,.9,.9))]);
add('contrefort','Contrefort étagé',[B('pierre',0,0,0,1.8,1.6,2.7),B('pierre',0,1.6,.34,1.5,1.7,2),B('pierre',0,3.3,.62,1.2,1.4,1.4)]);
add('creneaux','Parapet crénelé',[B('pierre',0,0,0,4,.7,.75),...[-1.5,0,1.5].map(x=>B('pierre',x,.7,0,.75,.7,.75))]);
add('atelier','Atelier de pierre et toit métallique',[B('pierre',0,0,0,5.8,2.8,4.7),B('fer',0,2.8,0,6.2,.55,5.05),B('noir',0,.05,-2.36,1.5,2,.07,false),B('pierre',1.8,3,1.1,.65,1.6,.65),B('fer',1.8,4.6,1.1,.85,.2,.85)]);
add('refuge','Refuge de pierre',[B('pierre',0,0,0,4.2,2.5,3.5),B('pierre',0,2.5,0,4.6,.4,3.9),B('noir',0,0,-1.76,1.15,1.85,.06,false),B('fer',0,2.9,0,3.9,.35,3.25)]);
add('treuil','Treuil de monte-charge',[...[-1.1,1.1].map(x=>B('bois',x,0,0,.24,3.8,.28)),B('bois',0,3.65,0,2.6,.28,.35),C('fer',0,1.15,0,1.2,1.15,.75,false),B('bois',0,0,0,2.7,.22,2.1,false),B('fer',0,2.3,0,.08,1.35,.08,false)]);
add('rails','Rails miniers',[...[-.55,.55].map(x=>B('fer',x,.1,0,.12,.1,4,false)),...[-1.65,-.55,.55,1.65].map(z=>B('bois',0,.01,z,1.65,.12,.26,false))]);
add('balise','Borne et lanterne de pierre',[B('pierre',0,0,0,.6,.95,.6),B('fer',0,.95,0,.45,.43,.45),B('feu',0,1.02,0,.24,.25,.24,false),B('pierre',0,1.38,0,.65,.16,.65)]);
add('dalle','Pavage de cour',[B('pierre',0,0,0,3.8,.08,3.8,false),...[-1,0,1].map(z=>B('fer',0,.078,z,3.8,.013,.028,false))]);
add('arche_voute','Traverse de grande halle',[...[-2.25,2.25].map(x=>B('pierre',x,0,0,1.05,3.4,.8)),B('pierre',0,3.4,0,5.6,.6,.8,false),B('clair',0,3.4,-.43,5.7,.12,.12,false)]);
add('statue','Gardien de pierre stylisé',[B('pierre',0,0,0,1.45,.45,1.45),B('pierre',0,.45,0,1.0,1.65,.75),B('clair',0,2.1,0,.85,.75,.75),B('pierre',0,.85,-.44,.65,.75,.25),B('fer',.74,.4,.06,.24,2.45,.24)]);
add('poutre_mine','Portique minier',[...[-1.35,1.35].map(x=>B('bois',x,0,0,.25,2.8,.28)),B('bois',0,2.65,0,3,.26,.4),B('fer',0,2.6,-.21,.4,.3,.1,false)]);
add('passerelle','Passerelle modulaire basse',[B('bois',0,0,0,2.6,.22,4,false),...[-1.2,1.2].flatMap(x=>[B('fer',x,.25,-1.75,.12,1.1,.12),B('fer',x,.25,1.75,.12,1.1,.12),B('bois',x,1.2,0,.12,.14,4,false)])]);
export const MODULES_NAINS=Object.freeze(A);
export const recetteNaine=id=>A[id]?.pieces.map(p=>({...p}))||null;
const config={
 forteresse:{nom:'Forteresse naine de montagne',largeur:17,profondeur:18,r:70},
 mine:{nom:'Comptoir minier nain',largeur:12,profondeur:14,r:61},
 vigie:{nom:'Vigie naine de montagne',largeur:10,profondeur:12,r:58},
 ruine:{nom:'Ancien bastion nain',largeur:12,profondeur:14,r:61},
 surface:{nom:'Bastion nain de surface',largeur:13,profondeur:14,r:62}
};
export const FAMILLES_NAINES=config;
// Les identifiants historiques, les graines et les liaisons souterraines ne changent pas.
const sites={
 'lr-refuge-350832--3105072':'forteresse','lr-refuge-368112--3119856':'forteresse','lr-refuge-391152--3133872':'forteresse',
 'lr-refuge-340368--3096240':'mine','lr-refuge-342384--3099024':'mine','lr-refuge-404592--3143760':'mine',
 'lr-refuge-355344--3109968':'vigie','lr-refuge-374640--3106032':'vigie','lr-refuge-388176--3139632':'vigie',
 'lr-refuge-375408--3116400':'ruine','lr-refuge-395568--3131664':'ruine',
 'lr-tour-248208--3322704':'surface','lr-tour-293136--3299088':'surface','lr-tour-307440--3325392':'surface','lr-tour-448464--3364368':'surface'
};
export const SITES_NAINS=Object.freeze(sites);
export const architectureNaine=s=>sites[s?.id]?{type:sites[s.id],...config[sites[s.id]]}:null;
export function assemblageNain(type,variant=0){
 const f=config[type],r=f.largeur,front=-f.profondeur,back=6,out=[];
 const put=(id,x,z,angle=0,scale=1,y=0)=>out.push({id,x,z,angle,scale,y});
 if(type==='vigie'){put('tour',0,4,0,1);put('refuge',-5,-3,0,.95);put('balise',4,-10);put('balise',-4,-10);return out;}
 // Entrée monumentale au fond de la cour. La herse est un seuil interactif,
 // pas un corridor fictif qui traverserait la roche.
 put('portail',0,back,0,type==='forteresse'?1.45:1.05);
 put('herse',0,back+.4,0,type==='forteresse'?1.45:1.05);
 for(const sign of [-1,1]){
  const x=sign*(r-3);put(type==='forteresse'||type==='surface'?'tour':'bastion',x,back-1,0,type==='forteresse'?1.5:1);
  put('contrefort',sign*(type==='forteresse'?6:4.7),back-.5);
  for(let u=type==='forteresse'?7:5.5;u<r-4;u+=4)put('mur_assises',sign*u,back);
  for(let v=front+3;v<back-5;v+=4){if(type==='ruine'&&Math.abs(v+5)<3&&sign>0)continue;put('mur_assises',sign*(r-1.6),v,Math.PI/2,1);}
  if(type!=='ruine'){put('bastion',sign*(r-2),front+2,0,type==='forteresse'?1.1:.8);put('mur_assises',sign*5.7,front+1);put('creneaux',sign*5.7,front+1,0,1,3.8);}
  put('balise',sign*2.6,front-3);put('statue',sign*4.8,back-3,0,type==='forteresse'?1.2:.85);
 }
 if(type==='mine'){put('treuil',-6,-3);put('atelier',6,-4,Math.PI/2,.85);put('rails',0,-2);put('rails',0,-6);}
 if(type==='forteresse'){put('atelier',-8,-6,Math.PI/2);put('refuge',8,-6,-Math.PI/2);}
 if(type==='surface')put('atelier',-7,-3,Math.PI/2,.86);
 if(type==='ruine'){put('contrefort',-6,-5,Math.PI/4,.7);put('mur_assises',7,-4,.8,.55);}
 for(let z=front+2;z<back-3;z+=4)put('dalle',0,z);
 return out;
}

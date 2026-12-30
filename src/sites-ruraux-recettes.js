// Géométries originales CC0 : unités en mètres, axe Y vertical, façade vers +Z.
export const TYPES_RURAUX={
 hameau:{nom:'Hameau',metier:'Paysan',bien:'grain',r:27},
 ferme:{nom:'Ferme',metier:'Fermier',bien:'grain',r:25},
 moulin:{nom:'Moulin à eau',metier:'Meunier',bien:'farine',r:18},
 mine:{nom:'Mine',metier:'Mineur',bien:'minerai',r:20},
 carriere:{nom:'Carrière',metier:'Carrier',bien:'minerai',r:22},
 charbonniere:{nom:'Charbonnière',metier:'Charbonnier',bien:'bois',r:18},
 scierie:{nom:'Scierie',metier:'Bûcheron',bien:'bois',r:21},
 bergerie:{nom:'Bergerie',metier:'Berger',bien:'viande',r:22},
 etable:{nom:'Étable',metier:'Bouvier',bien:'viande',r:24},
 porcherie:{nom:'Porcherie',metier:'Porcher',bien:'viande',r:20},
 verger:{nom:'Verger',metier:'Maraîcher',bien:'grain',r:25},
 relais:{nom:'Relais rural',metier:'Charretier',bien:null,r:19}
};
export const PALETTE={wood:0x705038,stone:0x88847b,plaster:0xb1a28a,roof:0x594638,iron:0x47494a,dark:0x29251f,earth:0x796343,leaf:0x596c35,crop:0xb49b58};
export function recetteRurale(type){
 const a=[],put=(shape,mat,x,z,w,h,d,y=0,angle=0,solid=true)=>a.push({shape,mat,x,z,w,h,d,y,angle,solid});
 const b=(...v)=>put('box',...v), roof=(x,z,w,d,y)=>put('roof','roof',x,z,w,2,d,y,0,false);
 const house=(x,z,w=7,d=6)=>{b('stone',x,z,w,.7,d);b('plaster',x,z,w,3,d,.7);roof(x,z,w+.6,d+.6,3.7);b('dark',x,z+d/2+.03,1.1,2,.14,.7,0,false);b('wood',x-w/2+.25,z+d/2+.08,.25,3,.18,.7,0,false);b('wood',x+w/2-.25,z+d/2+.08,.25,3,.18,.7,0,false);};
 const log=(x,z)=>put('cyl','wood',x,z,1.0,4,1,0,Math.PI/2);
 const field=(x,z)=>{for(let i=0;i<8;i++)b('crop',x+i*1.35,z,.48,.26,10,0,0,false)};
 const fence=(x,z)=>{for(let i=0;i<6;i++)b('wood',x+i*2,z,.17,1.25,.17);b('wood',x+5,z,10,.18,.18,.78,0,false)};
 // Muret de pierre sèche : rangées de moellons empilés, hauteur ~0.9 m, avec assises décalées.
 const muret=(x,z,len,angle=0,h=0.9)=>{const n=Math.max(1,Math.round(len/1.8)),seg=len/n,cs=Math.cos(angle),sn=Math.sin(angle);
   for(let i=0;i<n;i++){const cx=x+(i+.5)*seg*cs,cz=z+(i+.5)*seg*sn,hh=h*(0.85+0.3*((i*7.3)%1));
     b('stone',cx,cz,seg+0.1,hh*0.55,0.55,0,angle);b('stone',cx,cz,seg*0.7,hh*0.45,0.45,hh*0.55,angle+0.06*(i%2?1:-1));}};
 // Enclos rectangulaire en murets, avec une opening (passage) au milieu du côté +Z.
 const enclosMurets=(x,z,w,d,gap=3)=>{muret(x-w/2,z-d/2,w,0);muret(x-w/2,z+d/2,d,Math.PI/2);muret(x+w/2,z-d/2,d,Math.PI/2);
   const half=(w-gap)/2;muret(x-w/2,z+d/2,half,0);muret(x+gap/2,z+d/2,half,0);};
 // Abreuvoir : petite auge en pierre.
 const abreuvoir=(x,z)=>{b('stone',x,z,1.8,0.45,0.8);b('dark',x,z,1.4,0.1,0.5,0.4,0,false);};
 // Meule de foin.
 const foin=(x,z)=>{put('cone','crop',x,z,2.2,1.8,2.2,0,0,false);};
 switch(type){
 case 'hameau':house(-11,-9);house(0,-12);house(11,-9);house(-11,5);house(11,5);fence(-5,12);break;
 case 'ferme':house(-7,-8);house(7,-8,9,7);field(-13,6);field(3,6);break;
 case 'verger':house(0,-12);for(let i=0;i<4;i++)for(let j=0;j<3;j++){let x=-9+i*6,z=-3+j*6;put('cyl','wood',x,z,.35,2,.35);put('cone','leaf',x,z,3,3,3,1.5,0,false)}break;
 case 'moulin':house(0,-8,9,7);put('wheel','wood',6,-8,5,5,.65,.3,0,false);b('wood',6,-8,1,1,1,2,0,false);for(let i=0;i<4;i++)b('wood',-6+i*2,2,1.4,.8,1.4);break;
 case 'mine':house(-9,-7);b('stone',0,-9,10,5,6);b('dark',0,-5.95,3,3,.15,0,0,false);b('wood',-1.7,-5.6,.4,3.5,.4);b('wood',1.7,-5.6,.4,3.5,.4);b('wood',0,-5.6,4,.4,.4,3.1,0,false);for(let i=0;i<2;i++)b('iron',-1+i*2,1,.15,.1,10,0,0,false);break;
 case 'carriere':house(-9,-8,5,4);for(let i=0;i<3;i++)b('stone',3,-10+i*3,11,4-i,3);for(let i=0;i<4;i++)b('stone',-7+i*4,5,2,1.2,2);break;
 case 'charbonniere':house(-7,-7,5,4);for(let i=0;i<2;i++)put('cone','dark',4,-8+i*8,6,3.2,6);for(let i=0;i<4;i++)log(-9+i*2,7);break;
 case 'scierie':house(0,-9,10,6);for(let i=0;i<5;i++){log(-10+i*2,5);log(3+i*2,-1)}b('iron',0,1,2,.12,3,.9,0,false);for(let x of [-1,1])b('wood',x,1,.28,1,.35);break;
 case 'bergerie':house(0,-10,10,6);enclosMurets(-7,7,14,10);enclosMurets(9,7,10,10);abreuvoir(-7,4);foin(12,2);break;
 case 'etable':house(0,-10,12,7);enclosMurets(-8,8,16,12,4);enclosMurets(10,8,10,12,3);abreuvoir(-8,4);abreuvoir(10,4);foin(-14,0);foin(-14,4);foin(15,0);break;
 case 'porcherie':house(-8,-8,6,5);enclosMurets(4,6,14,10,3);b('dark',4,6,10,0.06,7,0,0,false);abreuvoir(4,3);foin(-12,2);break;
 case 'relais':house(-7,-7,8,7);house(7,-7,8,6);b('wood',-7,4,2,.75,1);b('wood',7,4,2,.75,1);break;
 }
 // Poteau et espace d'accueil commun (axe de l'accès +Z).
 b('wood',2,16,.22,2.4,.22);b('wood',2,16,1.5,.42,.18,1.8,0,false);
 return a;
}

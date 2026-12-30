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
 switch(type){
 case 'hameau':house(-11,-9);house(0,-12);house(11,-9);house(-11,5);house(11,5);fence(-5,12);break;
 case 'ferme':house(-7,-8);house(7,-8,9,7);field(-13,6);field(3,6);break;
 case 'verger':house(0,-12);for(let i=0;i<4;i++)for(let j=0;j<3;j++){let x=-9+i*6,z=-3+j*6;put('cyl','wood',x,z,.35,2,.35);put('cone','leaf',x,z,3,3,3,1.5,0,false)}break;
 case 'moulin':house(0,-8,9,7);put('wheel','wood',6,-8,5,5,.65,.3,0,false);b('wood',6,-8,1,1,1,2,0,false);for(let i=0;i<4;i++)b('wood',-6+i*2,2,1.4,.8,1.4);break;
 case 'mine':house(-9,-7);b('stone',0,-9,10,5,6);b('dark',0,-5.95,3,3,.15,0,0,false);b('wood',-1.7,-5.6,.4,3.5,.4);b('wood',1.7,-5.6,.4,3.5,.4);b('wood',0,-5.6,4,.4,.4,3.1,0,false);for(let i=0;i<2;i++)b('iron',-1+i*2,1,.15,.1,10,0,0,false);break;
 case 'carriere':house(-9,-8,5,4);for(let i=0;i<3;i++)b('stone',3,-10+i*3,11,4-i,3);for(let i=0;i<4;i++)b('stone',-7+i*4,5,2,1.2,2);break;
 case 'charbonniere':house(-7,-7,5,4);for(let i=0;i<2;i++)put('cone','dark',4,-8+i*8,6,3.2,6);for(let i=0;i<4;i++)log(-9+i*2,7);break;
 case 'scierie':house(0,-9,10,6);for(let i=0;i<5;i++){log(-10+i*2,5);log(3+i*2,-1)}b('iron',0,1,2,.12,3,.9,0,false);for(let x of [-1,1])b('wood',x,1,.28,1,.35);break;
 case 'bergerie':house(0,-10,10,6);fence(-13,4);fence(3,4);fence(-13,13);fence(3,13);break;
 case 'relais':house(-7,-7,8,7);house(7,-7,8,6);b('wood',-7,4,2,.75,1);b('wood',7,4,2,.75,1);break;
 }
 // Poteau et espace d'accueil commun (axe de l'accès +Z).
 b('wood',2,16,.22,2.4,.22);b('wood',2,16,1.5,.42,.18,1.8,0,false);
 return a;
}

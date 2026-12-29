// Scénarios fictifs reproductibles, sans effet sur la province ni les sauvegardes.
const un=(id,camp,type,x,z,effectif=1,front=1,but='attaquer')=>({id,camp,type,x,z,effectif,front,but,direction:camp==='Empire'?0:Math.PI});
export const SCENARIOS={
 escarmouche:{nom:'Escarmouche de la lisière',echelle:'escarmouche',largeur:65,hauteur:48,maxPas:360,terrain:[{type:'foret',x:42,z:10,r:8},{type:'rocher',x:33,z:24,r:3}],unites:[
  ...['garde','garde','lancier','arbaletrier','arbaletrier','garde'].map((t,i)=>un('e'+i,'Empire',t,13+(i%2)*2.5,14+Math.floor(i/2)*3)),
  ...['gobelin','gobelin','gobelin_archer','hobgobelin','gobelin','gobelin_archer','gobelin','gobelin'].map((t,i)=>un('g'+i,'Peaux-vertes',t,49+(i%2)*2.5,12+Math.floor(i/2)*3))]},
 regiment:{nom:'Bataille du vieux gué',echelle:'armee',largeur:180,hauteur:125,maxPas:800,terrain:[{type:'colline',x:52,z:30,r:18,h:6},{type:'foret',x:95,z:22,r:14},{type:'marais',x:95,z:102,r:15},{type:'rocher',x:91,z:65,r:5}],unites:[
  un('e1','Empire','lancier',35,42,80,10),un('e2','Empire','garde',35,65,80,10),un('e3','Empire','lancier',35,88,80,10),un('e4','Empire','arbaletrier',21,42,48,12),un('e5','Empire','arbaletrier',21,88,48,12),un('e6','Empire','chevalier',45,108,30,6,'reserve'),
  un('o1','Peaux-vertes','orque',145,42,80,10),un('o2','Peaux-vertes','orque',145,65,80,10),un('o3','Peaux-vertes','gobelin',145,88,100,12),un('o4','Peaux-vertes','gobelin_archer',158,42,60,12),un('o5','Peaux-vertes','gobelin_archer',158,88,60,12),un('o6','Peaux-vertes','troll',130,108,15,5)]},
 morts:{nom:'Les rangs sans sommeil',echelle:'armee',largeur:130,hauteur:90,maxPas:600,terrain:[{type:'foret',x:65,z:15,r:10}],unites:[
  un('e1','Empire','garde',28,30,96,12),un('e2','Empire','lancier',28,58,96,12),un('e3','Empire','arbaletrier',15,45,48,12),un('s1','Morts-vivants','squelette',100,30,120,12),un('s2','Morts-vivants','squelette_garde',100,58,100,10),un('s3','Morts-vivants','squelette_archer',116,45,60,12)]}
};
export function stressBataille(effectif=40,regiments=20){
 const unites=[],largeur=400,hauteur=regiments*16+30;
 for(let i=0;i<regiments;i++){unites.push(un('e'+i,'Empire',i%5===0?'arbaletrier':'garde',60,15+i*16,effectif,10));unites.push(un('o'+i,'Peaux-vertes',i%5===0?'gobelin_archer':'orque',340,15+i*16,effectif,10));}
 return {nom:'Charge de performance',echelle:'armee',largeur,hauteur,maxPas:240,terrain:[],unites};
}

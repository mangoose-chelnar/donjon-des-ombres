// Lieux fictifs originaux. Les dimensions sont en mètres de jeu (échelle du monde 1/2).
export const TYPES={
 tour:{nom:'Tour abandonnée',prefix:'Tour',q:30,r:17,cat:'ruines',texte:'Une ancienne vigie, dont les étages se sont effondrés.'},
 chapelle:{nom:'Chapelle ruinée',prefix:'Chapelle',q:30,r:18,cat:'ruines',texte:'Les murs ouverts aux intempéries entourent un autel brisé.'},
 manoir:{nom:'Manoir incendié',prefix:'Manoir',q:28,r:22,cat:'ruines',texte:'Des pans de mur et une cheminée témoignent d’un ancien domaine.'},
 menhirs:{nom:'Cercle mégalithique',prefix:'Cercle',q:26,r:19,cat:'ancien',texte:'Des pierres anciennes forment un cercle autour d’une stèle inclinée.'},
 tumulus:{nom:'Nécropole ancienne',prefix:'Tertres',q:24,r:20,cat:'ancien',texte:'Plusieurs tertres et stèles parsèment le terrain.'},
 gibet:{nom:'Gibet abandonné',prefix:'Gibet',q:24,r:15,cat:'histoire',texte:'Une ancienne place de justice s’érode au vent.'},
 dolmen:{nom:'Dolmen',prefix:'Dolmen',q:24,r:13,cat:'ancien',texte:'Deux piliers de pierre portent une dalle monumentale.'},
 quai:{nom:'Quai oublié',prefix:'Débarcadère',q:22,r:19,cat:'fluvial',texte:'Un vestige de débarcadère, désormais séparé du lit principal.'},
 pierres:{nom:'Chaos de rochers',prefix:'Rochers',q:22,r:22,cat:'nature',texte:'Des blocs érodés émergent du sol en un étrange massif.'},
 arbre:{nom:'Arbre vénérable',prefix:'Chêne',q:20,r:16,cat:'nature',texte:'Un tronc monumental domine un cercle de jeunes pousses.'},
 refuge:{nom:'Refuge de montagne',prefix:'Refuge',q:18,r:18,cat:'montagne',texte:'Un abri de pierre solitaire et ses cairns de repérage.'},
 cristal:{nom:'Bosquet cristallin',prefix:'Cristaux',q:12,r:20,cat:'étrange',texte:'Des cristaux opaques aux reflets violets percent le sol.'},
 petrifie:{nom:'Bois pétrifié',prefix:'Bois',q:10,r:21,cat:'étrange',texte:'Des troncs minéraux dressés évoquent une forêt figée dans le temps.'},
 observatoire:{nom:'Observatoire oublié',prefix:'Observatoire',q:10,r:20,cat:'étrange',texte:'Des anneaux de pierre entourent une ancienne table astronomique.'},
};
export const GRAINE=20261229;
export function alea(seed){let n=seed>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
export const TYPE_SUITABLE=(t,b,river,slope)=> {
 if(t==='quai') return !!river&&river.d>river.w+35&&river.d<river.w+180&&slope<.18;
 if(t==='refuge')return b.mount>.22&&slope<.48;
 if(t==='observatoire')return (b.hills>.38||b.mount>.15)&&slope<.18;
 if(t==='arbre')return b.forest>.45&&b.marsh<.55&&b.mount<.45&&slope<.25;
 if(t==='petrifie')return (b.forest>.25||b.marsh>.3)&&slope<.3;
 if(t==='cristal'||t==='pierres')return (b.hills>.3||b.mount>.12)&&slope<.4;
 if(t==='menhirs'||t==='tumulus'||t==='dolmen')return b.marsh<.45&&b.mount<.5&&slope<.22;
 return b.marsh<.4&&b.mount<.25&&slope<.18;
};

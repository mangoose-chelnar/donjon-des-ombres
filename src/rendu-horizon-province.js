// Adaptation de l'horizon aux sources territoriales existantes, sans nouvelle carte.
import {creerHorizon} from './rendu-horizon.js';
import {heightHorizon,biomeAt,planArchitectureNaine} from './terrain.js';
import {placesNear,layoutOf} from './province.js';
import {riverSegsIn} from './rivers.js';
import {LIEUX} from './lieux-remarquables.js';
import {architectureNaine} from './architecture-naine-recettes.js';
import {piecesNaine} from './architecture-naine.js';
import {describeBuilding} from './buildings.js';

export function horizonDeProvince(group,place,cfg={},routes=[]){
  return creerHorizon(group,{...place,emprise:cfg.built},{
    haut:heightHorizon,biome:biomeAt,localites:placesNear,batiments:layoutOf,description:(b,cfg)=>describeBuilding(b,cfg.arch),routes,
    rivieres:(x,z,r)=>riverSegsIn(x-r,z-r,2*r),
    nains:(x,z,r)=>LIEUX.filter(s=>architectureNaine(s)?.type==='forteresse'&&Math.hypot(s.gx-x,s.gz-z)<r)
      .sort((a,b)=>Math.hypot(a.gx-x,a.gz-z)-Math.hypot(b.gx-x,b.gz-z)).slice(0,4)
      .map(s=>{const plan=planArchitectureNaine(s);return {pieces:piecesNaine(plan).map(p=>{const [x,z]=plan.world(p.u,p.v);return {...p,x,z,angle:p.angle+plan.angle};})};})
  });
}

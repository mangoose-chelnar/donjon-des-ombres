import DATA from '../content/stirland-lieux-remarquables.js';
import { TYPES } from './lieux-remarquables-types.js';
export const LIEUX=DATA.sites;
const byId=new Map(LIEUX.map(s=>[s.id,s])),grid=new Map(),CHUNK=96,key=(x,z)=>Math.floor(x/CHUNK)+','+Math.floor(z/CHUNK);
for(const s of LIEUX){const k=key(s.gx,s.gz);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s)}
export const lieuRemarquable=id=>byId.get(id);
export const infoLieu=s=>TYPES[s.type];
export function lieuxParcelle(gx,gz){return grid.get(key(gx,gz))||[]}
export function lieuxProches(gx,gz,r=500){const out=[],n=Math.ceil(r/CHUNK);let cx=Math.floor(gx/CHUNK),cz=Math.floor(gz/CHUNK);if(n>35)return LIEUX.filter(s=>Math.hypot(s.gx-gx,s.gz-gz)<=r);
 for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)for(const s of grid.get((cx+i)+','+(cz+j))||[])if(Math.hypot(s.gx-gx,s.gz-gz)<=r)out.push(s);return out}
export const lieuxConnus=flags=>LIEUX.filter(s=>flags?.lieuxRemarquables?.[s.id]);
export function decouvrirLieu(flags,id,jour){if(!byId.has(id))return false;const known=flags.lieuxRemarquables??={};if(known[id])return false;known[id]={jour,etudie:false};return true}
export function examinerLieu(flags,id,jour){if(!byId.has(id))return false;decouvrirLieu(flags,id,jour);const e=flags.lieuxRemarquables[id];if(e.etudie)return false;e.etudie=true;return true}

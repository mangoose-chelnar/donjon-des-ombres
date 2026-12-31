import DATA from '../content/stirland-sites-ruraux.js';
import {TYPES_RURAUX} from './sites-ruraux-recettes.js';
import { TIRAGES } from './noms.js';
import { fonctionDe } from './metiers.js';
import { peupleRural } from './sites-ruraux-peuples.js';
export const SITES_RURAUX=DATA;
export {TYPES_RURAUX};
const byId=new Map(DATA.map(s=>[s.id,s])),grid=new Map(),CHUNK=96;
const key=(x,z)=>Math.floor(x/CHUNK)+','+Math.floor(z/CHUNK);
for(const s of DATA){const k=key(s.gx,s.gz);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s)}
export const siteRural=id=>byId.get(id);
export const rurauxParcelle=(x,z)=>grid.get(key(x,z))||[];
export function rurauxProches(x,z,r){return DATA.filter(s=>Math.hypot(s.gx-x,s.gz-z)<=r)}
export function cheminsRuraux(anchor,r=10000){return rurauxProches(anchor.gx,anchor.gz,r).map(s=>{const d=Math.hypot(s.rx-s.gx,s.rz-s.gz)||1;return {ax:s.rx-anchor.gx,az:s.rz-anchor.gz,bx:s.gx+(s.rx-s.gx)*16/d-anchor.gx,bz:s.gz+(s.rz-s.gz)*16/d-anchor.gz,w:2.3,surf:'terre',rank:0,state:'entretenue',rural:s.id}})}
export function decouvrirRural(flags,id,jour){if(!byId.has(id))return false;const k=flags.sitesRuraux??={};if(k[id]!==undefined)return false;k[id]=jour;return true}
export const rurauxConnus=flags=>DATA.filter(s=>flags?.sitesRuraux?.[s.id]!==undefined);
export const carteRurale=flags=>rurauxConnus(flags).map(s=>({...s,rural:true}));
const prenoms=TIRAGES.ruraux.prenom;
export function pnjRural(s){let n=0;const race=peupleRural(s);for(const c of s.id)n=(n*31+c.charCodeAt(0))>>>0;return {id:s.id+':ouvrier',siteRural:s.id,name:prenoms[n%prenoms.length],title:TYPES_RURAUX[s.type].metier,metier:TYPES_RURAUX[s.type].metier,fonction:fonctionDe({title:TYPES_RURAUX[s.type].metier}),race,lieu:s.parent,role:'villager',age:'adulte',hardiesse:.35+(n%50)/100,sexe:[1,2,4,6].includes(n%8)?'femme':'homme'}}
const CAPACITE={hameau:"champs",ferme:"champs",verger:"champs",moulin:"moulin",mine:"mine",carriere:"mine",charbonniere:"foret",scierie:"foret",bergerie:"elevage",etable:"elevage",porcherie:"elevage"};
const groupes=new Map();for(const s of DATA){const key=s.parent+":"+CAPACITE[s.type];groupes.set(key,(groupes.get(key)||0)+1)}
export function contexteRural(s,economie){const parent=economie?.settlements?.find(t=>t.id===s.parent),bien=TYPES_RURAUX[s.type].bien;const champ=CAPACITE[s.type],n=groupes.get(s.parent+":"+champ)||1;return {parent:s.parent,bien,champ,partCapacite:champ&&Number.isFinite(parent?.[champ])?parent[champ]*.3/n:undefined,prix:bien&&parent?.prix?.[bien],couverture:parent?.foodCoverage,degats:parent?.damage}}

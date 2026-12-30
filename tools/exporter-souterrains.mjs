// Générateur autonome : node tools/exporter-souterrains.mjs [dossier]
import fs from 'node:fs';
import path from 'node:path';
import {PALETTE} from '../src/atelier-metiers-recettes.js';
import {MODULES_SOUTERRAINS,recetteSouterrain} from '../src/souterrains-recettes.js';
import {FAMILLES_V3,genererSouterrainV3} from '../src/donjons.js';
import {geometrieAtelier} from '../src/atelier-metiers-modeles.js';
const out=process.argv[2]||'pack-souterrains';fs.mkdirSync(path.join(out,'glb'),{recursive:true});
function exportGLB(pieces,dest){
 const j={asset:{version:'2.0',generator:'Souterrains V3 CC0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]},chunks=[];
 let offset=0;
 const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;const mat=Object.keys(PALETTE);for(const k of mat){const c=PALETTE[k];j.materials.push({name:k,pbrMetallicRoughness:{baseColorFactor:[linear((c>>16)/255),linear((c>>8&255)/255),linear((c&255)/255),1],metallicFactor:0,roughnessFactor:1}})}
 function attr(a,bounds){const b=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);const view=j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target:34962})-1;chunks.push(b);offset+=b.length;const rec={bufferView:view,componentType:5126,count:a.count,type:'VEC3'};if(bounds){rec.min=[Infinity,Infinity,Infinity];rec.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++){for(let k=0;k<3;k++){let v=a.array[i*3+k];rec.min[k]=Math.min(rec.min[k],v);rec.max[k]=Math.max(rec.max[k],v)}}}return j.accessors.push(rec)-1}
 for(const p of pieces){const raw=geometrieAtelier(p),g=raw.index?raw.toNonIndexed():raw;const pos=attr(g.attributes.position,true),normal=attr(g.attributes.normal,false),mesh=j.meshes.push({name:p.shape+'_'+p.mat,primitives:[{attributes:{POSITION:pos,NORMAL:normal},material:mat.indexOf(p.mat)}]})-1;const n=j.nodes.push({mesh,translation:[0,0,0]})-1;j.scenes[0].nodes.push(n);g.dispose();if(raw!==g)raw.dispose()}
 j.buffers[0].byteLength=offset;let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const bin=Buffer.concat(chunks),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+js.length+bin.length,8);jh.writeUInt32LE(js.length);jh.write('JSON',4);bh.writeUInt32LE(bin.length);bh.write('BIN\0',4);fs.writeFileSync(dest,Buffer.concat([header,jh,js,bh,bin]));
}

for(const id of Object.keys(MODULES_SOUTERRAINS))exportGLB(recetteSouterrain(id),path.join(out,'glb',id+'.glb'));
fs.writeFileSync(path.join(out,'recettes.json'),JSON.stringify({version:3,unites:'m',axeVertical:'Y',licence:'CC0-1.0',palette:PALETTE,modules:MODULES_SOUTERRAINS},null,2));
fs.mkdirSync(path.join(out,'plans'),{recursive:true});
const seed=Number(process.argv[3]||555);if(!Number.isSafeInteger(seed))throw Error('graine entière requise');
for(const type of FAMILLES_V3){const niveaux=Array.from({length:3},(_,i)=>genererSouterrainV3(type,seed,i+1,3));fs.writeFileSync(path.join(out,'plans',type+'.json'),JSON.stringify({type,graine:seed,niveaux},null,2));}
console.log(Object.keys(MODULES_SOUTERRAINS).length+' GLB, 7 plans de trois niveaux');

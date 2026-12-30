// Exporte les mêmes recettes que le moteur en GLB 2.0, sans réseau ni Blender.
import fs from 'node:fs';
import path from 'node:path';
import {TYPES_RURAUX,PALETTE,recetteRurale} from '../src/sites-ruraux-recettes.js';
import {geometrieRurale} from '../src/sites-ruraux-modeles.js';
import {SITES_RURAUX} from '../src/sites-ruraux.js';
const out=process.argv[2]||'pack-sites-ruraux';fs.mkdirSync(path.join(out,'glb'),{recursive:true});fs.mkdirSync(path.join(out,'modules'),{recursive:true});
function exportGLB(pieces,dest){
 const j={asset:{version:'2.0',generator:'Sites ruraux V1 CC0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]},chunks=[];
 let offset=0;
 const mat=Object.keys(PALETTE);for(const k of mat){const c=PALETTE[k];j.materials.push({name:k,pbrMetallicRoughness:{baseColorFactor:[(c>>16)/255,(c>>8&255)/255,(c&255)/255,1],metallicFactor:0,roughnessFactor:1}})}
 function attr(a,bounds){const b=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);const view=j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target:34962})-1;chunks.push(b);offset+=b.length;const rec={bufferView:view,componentType:5126,count:a.count,type:'VEC3'};if(bounds){rec.min=[Infinity,Infinity,Infinity];rec.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++){for(let k=0;k<3;k++){let v=a.array[i*3+k];rec.min[k]=Math.min(rec.min[k],v);rec.max[k]=Math.max(rec.max[k],v)}}}return j.accessors.push(rec)-1}
 for(const p of pieces){const raw=geometrieRurale(p),g=raw.index?raw.toNonIndexed():raw;g.translate(0,p.h/2,0);const pos=attr(g.attributes.position,true),normal=attr(g.attributes.normal,false),mesh=j.meshes.push({name:p.shape+'_'+p.mat,primitives:[{attributes:{POSITION:pos,NORMAL:normal},material:mat.indexOf(p.mat)}]})-1;const n=j.nodes.push({mesh,translation:[p.x,p.y,p.z]})-1;j.scenes[0].nodes.push(n);g.dispose();if(raw!==g)raw.dispose()}
 j.buffers[0].byteLength=offset;let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const bin=Buffer.concat(chunks),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+js.length+bin.length,8);jh.writeUInt32LE(js.length);jh.write('JSON',4);bh.writeUInt32LE(bin.length);bh.write('BIN\0',4);fs.writeFileSync(dest,Buffer.concat([header,jh,js,bh,bin]));
}
const recipes={};const modules=new Map();
for(const type of Object.keys(TYPES_RURAUX)){const p=recipes[type]=recetteRurale(type);exportGLB(p,path.join(out,'glb',type+'.glb'));for(const q of p){const key=q.shape+'_'+q.mat+'_'+[q.w,q.h,q.d,q.angle].join('_').replaceAll('.','p');if(!modules.has(key))modules.set(key,{...q,x:0,z:0,y:0})}}
for(const [key,p] of modules)exportGLB([p],path.join(out,'modules',key+'.glb'));
fs.writeFileSync(path.join(out,'recettes.json'),JSON.stringify({types:TYPES_RURAUX,palette:PALETTE,recipes},null,2));
fs.writeFileSync(path.join(out,'sites.json'),JSON.stringify(SITES_RURAUX));
fs.writeFileSync(path.join(out,'LICENSE.txt'),'CC0 1.0 Universal — les géométries, matériaux et recettes originales de ce pack sont dédiés au domaine public dans la mesure permise par la loi. https://creativecommons.org/publicdomain/zero/1.0/\nLes noms de la province dans sites.json appartiennent au contexte du projet de fan ; ils ne font pas partie de cette déclaration de droits sur les assets.\n');
fs.writeFileSync(path.join(out,'README.txt'),'Densification rurale V1. glb/ : 10 assemblages en mètres, Y vertical +Z façade. modules/ : pièces à réutiliser. recettes.json : descriptions paramétriques ; sites.json : coordonnées absolues en mètres dans la province. Matériaux unis, pas de textures, animations ni intérieurs. Les roues de moulin sont décoratives. Générateur : tools/exporter-sites-ruraux.mjs du dépôt.\n');
console.log(Object.keys(recipes).length,'assemblages,',modules.size,'modules.');

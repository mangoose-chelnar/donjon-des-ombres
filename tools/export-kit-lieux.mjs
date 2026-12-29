import fs from 'node:fs';
import path from 'node:path';
import { KIT, moduleGeometrie } from '../src/lieux-remarquables-kit.js';
import { TYPES } from '../src/lieux-remarquables-types.js';
import { PATINES, geometriePatine } from '../src/lieux-remarquables-vieillissement.js';
import { modeleDuLieu } from '../src/lieux-remarquables-modeles.js';
// GLB 2.0 : couleurs linéaires par sommet, géométries triangulées, unités mètres Y haut.
const patines=process.argv.includes('--patines'),dir=path.resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||(patines?'assets-patines-lieux':'assets-kit-lieux'));fs.mkdirSync(dir,{recursive:true});
function glb(parts){
 const buffers=[],accessors=[],bufferViews=[],meshes=[],nodes=[];let off=0;
 const add=(a,type)=>{const arr=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);bufferViews.push({buffer:0,byteOffset:off,byteLength:arr.length,target:34962});buffers.push(arr);off+=arr.length;const ac={bufferView:bufferViews.length-1,componentType:5126,count:a.count,type};
 if(type==='VEC3'){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++){let p=[a.getX(i),a.getY(i),a.getZ(i)];for(let j=0;j<3;j++){min[j]=Math.min(min[j],p[j]);max[j]=Math.max(max[j],p[j])}}ac.min=min;ac.max=max}
 accessors.push(ac);return accessors.length-1};
 for(const [name,g] of parts){const attributes={POSITION:add(g.attributes.position,'VEC3'),NORMAL:add(g.attributes.normal,'VEC3'),COLOR_0:add(g.attributes.color,'VEC3')};meshes.push({name,primitives:[{attributes,material:0,mode:4}]});nodes.push({mesh:meshes.length-1,name})}
 const json={asset:{version:'2.0',generator:'Kit original lieux remarquables'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials:[{name:'Couleurs de sommets',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.9}}],buffers:[{byteLength:off}],bufferViews,accessors};
 let js=Buffer.from(JSON.stringify(json)),pad=(4-js.length%4)%4;js=Buffer.concat([js,Buffer.alloc(pad,32)]);const bin=Buffer.concat(buffers),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+js.length+8+bin.length,8);jh.writeUInt32LE(js.length,0);jh.write('JSON',4);bh.writeUInt32LE(bin.length,0);bh.write('BIN\0',4);return Buffer.concat([header,jh,js,bh,bin]);
}
const modDir=path.join(dir,'modules'),siteDir=path.join(dir,'assemblages');fs.mkdirSync(modDir,{recursive:true});fs.mkdirSync(siteDir,{recursive:true});
const manifest={edition:patines?'patine':'construction',licence:'CC0-1.0',unites:'mètres, Y haut, origine au centre du volume pour les modules',modules:[],assemblages:[]};
for(const [id,d] of Object.entries(patines?PATINES:KIT))for(let v=0;v<3;v++){const g=(patines?geometriePatine:moduleGeometrie)(id,{variant:3281+v*5261}),file='modules/'+id+'_'+(v+1)+'.glb',b=glb([[id,g]]);fs.writeFileSync(path.join(dir,file),b);manifest.modules.push({id,variant:v+1,file,dimensions:d.size,triangles:g.attributes.position.count/3,bytes:b.length});g.dispose()}
for(const [type,def] of Object.entries(TYPES)){const s={type,variant:12345,r:def.r};let m=modeleDuLieu(s,0,0,()=>0);const parts=m.objects.map((o,i)=>[type+'_'+i,o.geometry]),file='assemblages/'+type+'.glb',b=glb(parts);fs.writeFileSync(path.join(dir,file),b);manifest.assemblages.push({type,file,triangles:parts.reduce((n,[,g])=>n+g.attributes.position.count/3,0),bytes:b.length});for(const [,g] of parts)g.dispose()}
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2));console.log(JSON.stringify({modules:manifest.modules.length,assemblages:manifest.assemblages.length,triangles:manifest.assemblages.reduce((n,x)=>n+x.triangles,0)},null,2));

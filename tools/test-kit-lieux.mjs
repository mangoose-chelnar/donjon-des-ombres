import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const dir=path.resolve(process.argv[2]||'assets-kit-lieux'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
assert.equal(manifest.modules.length,manifest.edition==='patine'?36:66);assert.equal(manifest.assemblages.length,14);
let bytes=0,maxTri=0,files=0;const hashes=new Set();
for(const e of [...manifest.modules,...manifest.assemblages]){
 const b=fs.readFileSync(path.join(dir,e.file));assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
 const jl=b.readUInt32LE(12);assert.equal(b.toString('ascii',16,20),'JSON');const root=JSON.parse(b.toString('utf8',20,20+jl)),bl=b.readUInt32LE(20+jl),bo=28+jl;assert.equal(b.toString('ascii',24+jl,28+jl),'BIN\0');assert.equal(bl,root.buffers[0].byteLength);assert.equal(bo+bl,b.length);
 let tri=0;for(const m of root.meshes)for(const p of m.primitives){assert.equal(p.mode,4);const acc=root.accessors[p.attributes.POSITION];assert.equal(acc.type,'VEC3');assert.equal(acc.count%3,0);tri+=acc.count/3;for(const attr of ['POSITION','NORMAL','COLOR_0']){let a=root.accessors[p.attributes[attr]],v=root.bufferViews[a.bufferView];assert.equal(a.count,acc.count);assert.equal(a.componentType,5126);assert.ok(v.byteOffset+v.byteLength<=bl);for(let i=0;i<v.byteLength;i+=4){const x=b.readFloatLE(bo+v.byteOffset+i);assert.ok(Number.isFinite(x));if(attr==='COLOR_0')assert.ok(x>=0&&x<=1.5)}}}
 assert.equal(tri,e.triangles);maxTri=Math.max(tri,maxTri);bytes+=b.length;files++;hashes.add(crypto.createHash('sha256').update(b).digest('hex'));
}
assert.equal(hashes.size,files);
console.log(JSON.stringify({glbValides:files,modules:manifest.modules.length,assemblages:manifest.assemblages.length,octets:bytes,trianglesMaxAssemblage:maxTri,variantesDistinctes:hashes.size,couleursSommets:true},null,2));

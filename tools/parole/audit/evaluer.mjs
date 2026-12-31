import {readFileSync,writeFileSync} from 'node:fs';import * as P from '../../../src/parole-modele.js';import {profilIA} from '../../../src/dialogue-ia.js';
const [,,bin,val,N=150]=process.argv;const r0=process.memoryUsage().rss;const t0=Date.now();
const b=readFileSync(bin);const M=P.lireModele(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));const charge=Date.now()-t0,rss=process.memoryUsage().rss-r0;
let V=JSON.parse(readFileSync(val,'utf8'));let s=5;const rnd=()=>((s=Math.imul(s^s>>>15,2246822507)+0x6d2b79f5>>>0)/4294967296);V=V.map(v=>[rnd(),v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(0,+N);
const norm=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[«»"]/g,'').trim();
const cles=t=>new Set(norm(t).split(/[^a-z0-9]+/).filter(w=>w.length>3).map(w=>w.slice(0,5)));
const par={},res=[];let lat=[];
for(const e of V){const t=Date.now();let out=null,k=0;for(;k<3&&!out;k++)out=M.repondre({profil:profilIA(e.npc,e.memoire||{}),question:e.question,reponse:e.reponse,npc:e.npc,ctx:e.ctx},{graine:7+k*101});const d=Date.now()-t;lat.push(d);
 const a=e.reponse.action;par[a]??={n:0,acc:0,copie:0,fid:0};const p=par[a];p.n++;
 if(out){p.acc++;const same=norm(out)===norm(e.reponse.text);if(same)p.copie++;const v=cles(e.reponse.text),dd=cles(out);let c=0;for(const w of v)if(dd.has(w))c++;p.fid+=v.size?c/v.size:1;}
 res.push({action:a,question:e.question,moteur:e.reponse.text,modele:out,essais:k,ms:d});}
const acc=res.filter(r=>r.modele),big=new Set(),tot=[];for(const r of acc){const w=norm(r.modele).split(/\s+/);for(let i=0;i+1<w.length;i++){tot.push(1);big.add(w[i]+' '+w[i+1]);}}
lat.sort((a,b)=>a-b);
const resume={exemples:res.length,acceptees:acc.length,copies:acc.filter(r=>norm(r.modele)===norm(r.moteur)).length,distinct2:+(big.size/Math.max(1,tot.length)).toFixed(3),latence_ms:{mediane:lat.at(lat.length>>1),p90:lat.at(Math.floor(lat.length*.9)),max:lat.at(-1)},chargement_ms:charge,memoire_mo:+(rss/1048576).toFixed(0),parAction:Object.fromEntries(Object.entries(par).map(([a,p])=>[a,{n:p.n,acceptees:p.acc,copies:p.copie,fidelite:p.acc?+(p.fid/p.acc).toFixed(2):null}]))};
writeFileSync(process.argv[5]||'eval.json',JSON.stringify({resume,res},null,1));console.log(JSON.stringify(resume,null,1));

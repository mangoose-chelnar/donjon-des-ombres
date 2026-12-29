import { readFileSync,writeFileSync } from 'node:fs';
import { SCENARIOS,stressBataille } from '../content/batailles-demo.js';
import { creerBataille } from '../src/batailles.js';
const args=process.argv.slice(2),name=args[0]||'escarmouche';
if(name==='--help'){console.log('node tools/batailles.mjs [escarmouche|regiment|morts|stress|fichier.json] [--essais 20] [--graine 1] [--sortie resultat.json]');process.exit(0);}
const opt=(n,d)=>{const i=args.indexOf(n);return i<0?d:args[i+1];};
const N=Number(opt('--essais',1)),seed=Number(opt('--graine',1));if(!Number.isInteger(N)||N<1||N>10000||!Number.isInteger(seed))throw Error('Options invalides');
const s=SCENARIOS[name]??(name==='stress'?stressBataille(250,20):JSON.parse(readFileSync(name,'utf8')));
const t=performance.now(),runs=[],wins={};
for(let i=0;i<N;i++){const b=creerBataille(s,seed+i);while(!b.done)b.step(false);const fin=b.snapshot();runs.push({seed:seed+i,pas:fin.tick,vainqueur:fin.winner,bilan:fin.bilan});wins[fin.winner??'indecis']=(wins[fin.winner??'indecis']||0)+1;}
const report={schema:1,scenario:s.nom,echelle:s.echelle,essais:N,effectif:s.unites.reduce((n,u)=>n+(u.effectif??1),0),unites:s.unites.length,victoires:wins,ms:Math.round(performance.now()-t),resultats:runs};
const path=opt('--sortie',null);if(path)writeFileSync(path,JSON.stringify(report,null,2));console.log(JSON.stringify(path?{...report,resultats:undefined,fichier:path}:report,null,2));

// Entraînement reproductible hors jeu sur comportements synthétiques.
// Pas de données personnelles ; la règle professeur définit les intentions recherchées.
import { writeFileSync } from 'node:fs';
import { forward,ACTIONS } from '../src/dialogue-reseau.js';
let seed=2522;
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function label(x){
  const [knowledge,social,trust,fatigue,secret,honesty,repeat,urgency]=x;
  if(secret*(1-trust)>.48||fatigue+repeat*.45>1.17||social+trust<.52)return 3;
  if(honesty<.32&&trust<.55&&knowledge>.35)return 4;
  if(knowledge<.58)return 2;
  if(secret>.38||trust<.42||fatigue>.67||repeat>.65)return 1;
  return 0;
}
const row=n=>Array.from({length:n},()=>r()*.24-.12);
const w={a:Array.from({length:12},()=>row(8)),b:row(12),c:Array.from({length:5},()=>row(12)),d:row(5)};
for(let i=0;i<95000;i++){
  const x=Array.from({length:8},r),y=label(x),{h,p}=forward(x,w),dz=p.map((v,j)=>v-(j===y?1:0));
  const dh=h.map((v,k)=>(1-v*v)*dz.reduce((n,d,j)=>n+d*w.c[j][k],0)),lr=.035*(1-i/130000);
  for(let j=0;j<5;j++){for(let k=0;k<12;k++)w.c[j][k]-=lr*dz[j]*h[k];w.d[j]-=lr*dz[j];}
  for(let k=0;k<12;k++){for(let j=0;j<8;j++)w.a[k][j]-=lr*dh[k]*x[j];w.b[k]-=lr*dh[k];}
}
seed=93471;let ok=0;const confusion=Array.from({length:5},()=>Array(5).fill(0));
for(let i=0;i<4000;i++){const x=Array.from({length:8},r),y=label(x),p=forward(x,w).p,j=p.indexOf(Math.max(...p));confusion[y][j]++;ok+=j===y;}
if(ok/4000<.84)throw Error('Réseau insuffisant : '+ok/4000);
writeFileSync(new URL('../src/dialogue-poids.js',import.meta.url),'// Poids entraînés hors jeu, jeu synthétique ; génération : node tools/apprendre-dialogue.mjs\nexport default '+JSON.stringify(w)+';\n');
console.log(JSON.stringify({exemplesApprentissage:95000,validation:4000,exactitude:ok/4000,actions:ACTIONS,confusion}));

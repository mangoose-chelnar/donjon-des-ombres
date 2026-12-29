// Petit réseau partagé (8 entrées, 12 neurones cachés, 5 sorties), poids figés en jeu.
import W from './dialogue-poids.js';
export const ACTIONS=['franc','prudent','rumeur','refus','deforme'];
export function forward(x,w=W){
  const h=w.a.map((row,i)=>Math.tanh(w.b[i]+row.reduce((n,v,j)=>n+v*x[j],0)));
  const z=w.c.map((row,i)=>w.d[i]+row.reduce((n,v,j)=>n+v*h[j],0));
  const top=Math.max(...z),p=z.map(v=>Math.exp(v-top)),sum=p.reduce((a,b)=>a+b,0);
  return {h,p:p.map(v=>v/sum)};
}
export function decide(x,allowed=ACTIONS){
  const p=forward(x).p;
  return ACTIONS.filter(a=>allowed.includes(a)).sort((a,b)=>p[ACTIONS.indexOf(b)]-p[ACTIONS.indexOf(a)])[0]||'refus';
}

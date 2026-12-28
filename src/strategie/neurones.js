// SPDX-License-Identifier: CC0-1.0
// Small real DQN, one tanh hidden layer, replay buffer, frozen target network.
// No dependencies; all weights and replay are JSON serializable.
export const INPUTS=12,HIDDEN=18;
export function rand(state){state.rng=(state.rng+0x6D2B79F5)>>>0;let t=state.rng;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function makeBrain(state,nActions){let w1=Array.from({length:HIDDEN*INPUTS},()=> (rand(state)-.5)*.4),w2=Array.from({length:nActions*HIDDEN},()=> (rand(state)-.5)*.18),b1=Array(HIDDEN).fill(0),b2=Array(nActions).fill(0);return {nActions,w1,w2,b1,b2,target:{w1:[...w1],w2:[...w2],b1:[...b1],b2:[...b2]},replay:[],cursor:0,updates:0,decisions:0,rewardSum:0,loss:0,actions:Array(nActions).fill(0)}}
function forward(br,x){const h=Array(HIDDEN).fill(0);for(let i=0;i<HIDDEN;i++){let z=br.b1[i];for(let j=0;j<INPUTS;j++)z+=br.w1[i*INPUTS+j]*x[j];h[i]=Math.tanh(z)}const q=br.b2.map((b,k)=>{let v=b;for(let i=0;i<HIDDEN;i++)v+=br.w2[k*HIDDEN+i]*h[i];return v});return {h,q}}
export function choose(br,x,mask,state,epsilon,bias=[]){const allowed=mask.map((v,i)=>v?i:-1).filter(i=>i>=0);if(!allowed.length)throw Error('Aucune action');let a=allowed[0];if(rand(state)<epsilon)a=allowed[Math.floor(rand(state)*allowed.length)];else{let q=forward(br,x).q;for(const k of allowed)if(q[k]+(bias[k]??0)>q[a]+(bias[a]??0))a=k}br.decisions++;br.actions[a]++;return a}
export function observe(br,x,a,reward,next,mask,terminal,state,learn=true){br.rewardSum+=reward;if(!learn)return;const tr={x:[...x],a,reward:clamp(reward,-3,3),next:[...next],mask:[...mask],terminal:!!terminal};if(br.replay.length<256)br.replay.push(tr);else{br.replay[br.cursor]=tr;br.cursor=(br.cursor+1)%256}
 for(let k=0;k<2;k++){const s=k===0?tr:br.replay[Math.floor(rand(state)*br.replay.length)];let {h,q}=forward(br,s.x),future=forward(br.target,s.next).q,valid=future.filter((_,i)=>s.mask[i]),y=s.reward+(s.terminal?0:.91*(valid.length?Math.max(...valid):0));let err=clamp(q[s.a]-y,-4,4),rate=.008,old=br.w2.slice(s.a*HIDDEN,(s.a+1)*HIDDEN);br.b2[s.a]-=rate*err;
  for(let i=0;i<HIDDEN;i++){br.w2[s.a*HIDDEN+i]-=rate*err*h[i];let d=err*old[i]*(1-h[i]**2);br.b1[i]-=rate*d;for(let j=0;j<INPUTS;j++)br.w1[i*INPUTS+j]-=rate*d*s.x[j]}
  br.updates++;br.loss=.98*br.loss+.02*Math.abs(err);if(br.updates%128===0)br.target={w1:[...br.w1],w2:[...br.w2],b1:[...br.b1],b2:[...br.b2]}
 }}
export function weights(br){return {nActions:br.nActions,w1:[...br.w1],w2:[...br.w2],b1:[...br.b1],b2:[...br.b2]}}
export function loadWeights(br,w){for(const k of ['w1','w2','b1','b2']){if(!Array.isArray(w[k])||w[k].length!==br[k].length||w[k].some(x=>!Number.isFinite(x)))throw Error('Poids invalides');br[k]=[...w[k]]}br.target={w1:[...br.w1],w2:[...br.w2],b1:[...br.b1],b2:[...br.b2]}}

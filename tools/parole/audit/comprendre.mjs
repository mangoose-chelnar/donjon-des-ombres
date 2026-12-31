import {readFileSync} from 'node:fs';import {topicOf} from '../../../src/dialogues.js';
const S=JSON.parse(readFileSync(new URL('./comprehension.json', import.meta.url),'utf8'));let ok=0,n=0,rows=[];
for(const [q,att] of S){const t=topicOf(q);if(att){n++;if(t===att)ok++;}rows.push([t===att?'OK':'--',q,att,t]);}
for(const r of rows)console.log(r.join(' | '));console.log('sujets reconnus',ok+'/'+n);

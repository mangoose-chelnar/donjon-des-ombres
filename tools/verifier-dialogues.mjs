import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import '../src/dialogue-contenu.js';
import '../src/politique-sources.js'; // pack « politique » (lot 2)
import '../src/decouvertes.js'; // pack « découvertes » (Compétences et aventure V1)
import '../src/enquetes-camps.js'; // pack « enquêtes » (B06) : enrichit le sujet « sécurité », sans sujet propre
import { TOPICS, dialoguePacks } from '../src/dialogue-registre.js';
const journal='docs/dialogues-evolutions.md';
export function checkEvolution(files,addedText=''){
 const impact=files.some(p=>/^(src\/|content\/|extensions\/).*\.(js|mjs|json)$/.test(p));
 if(!impact)return;
 assert.ok(files.includes(journal),'Évolution du jeu : compléter '+journal);
 const dialogue=files.some(p=>/^src\/(dialogue[^/]*\.js|ui\.js)$/.test(p)&&p!=='src/ui.js'||/^tools\/test-dialogues[^/]*\.mjs$/.test(p));
 assert.ok(dialogue||/^\+\s*(?:[-*]\s*)?Aucun impact dialogue\s*:\s*\S.+$/m.test(addedText),'Ajouter un enrichissement/test de dialogue, ou une justification « Aucun impact dialogue : … » dans le journal.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const packs=dialoguePacks();
 for(const id of ['economie','transports','consequences','exploration','institutions','societe','cartographie','combat'])assert.ok(packs.some(p=>p.id===id));
 for(const p of packs){
  assert.ok(p.providers.length,'Pack sans source : '+p.id); // un pack peut n'enrichir que des sujets existants (B06)
  for(const id of p.topics)assert.equal(TOPICS[id].pack,p.id);
 }
 assert.ok(Object.keys(TOPICS).length>=29);
 const i=process.argv.indexOf('--base');
 if(i!==-1){
  const base=process.argv[i+1];assert.ok(base&&/^[0-9a-f]{7,64}$/.test(base),'--base attend un SHA Git');
  const files=execFileSync('git',['diff','--name-only',base,'HEAD'],{encoding:'utf8'}).trim().split('\n');
  const added=execFileSync('git',['diff','--unified=0',base,'HEAD','--',journal],{encoding:'utf8'});
  checkEvolution(files,added);
 }
 console.log('Contrat dialogue : '+packs.length+' packs, '+Object.keys(TOPICS).length+' sujets ; contrôle OK.');
}

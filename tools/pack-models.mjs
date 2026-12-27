// Regroupe assets/models/*.glb en un seul fichier JSON ({ nom: glb en base64 }) pour les hébergeurs
// qui ne servent pas les .glb. Usage : node tools/pack-models.mjs assets/models sortie/pack.json
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [dir, out] = process.argv.slice(2);
const pack = {};
for (const f of readdirSync(dir)) if (f.endsWith('.glb')) pack[f.slice(0, -4)] = readFileSync(join(dir, f)).toString('base64');
writeFileSync(out, JSON.stringify(pack));
console.log(Object.keys(pack).length + ' modèles');

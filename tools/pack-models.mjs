// Regroupe assets/models/*.glb en un seul fichier JSON ({ nom: glb en base64 }) pour les hébergeurs
// qui ne servent pas les .glb. Usage : node tools/pack-models.mjs assets/models sortie/pack.json
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [dir, out] = process.argv.slice(2);
const pack = {};
for (const f of readdirSync(dir)) if (f.endsWith('.glb')) pack[f.slice(0, -4)] = readFileSync(join(dir, f)).toString('base64');
// La végétation (préfixe v_) va dans un second fichier, pour rester sous la taille admise par fichier
const veg = {}, hi = {}; for (const k of Object.keys(pack)) if (k.startsWith('v_')) { veg[k] = pack[k]; delete pack[k]; } else if (k.startsWith('vh_')) { hi[k] = pack[k]; delete pack[k]; }
const pnj = {}; for (const k of Object.keys(pack)) if (/^p[nat]_/.test(k)) { pnj[k] = pack[k]; delete pack[k]; } // habitants, accessoires, pièces de tenue
writeFileSync(out.replace(/\.json$/, '-pnj.json'), JSON.stringify(pnj));
const crea = {}; for (const k of Object.keys(pack)) if (k.startsWith('pv_') || k.startsWith('mv_')) { crea[k] = pack[k]; delete pack[k]; } // packs de créatures (orques, gobelins, trolls, ogres, géants, morts-vivants) : un fichier à eux, pour rester sous la taille admise
writeFileSync(out.replace(/\.json$/, '-creatures.json'), JSON.stringify(crea));
const pv = {}; for (const k of Object.keys(pack)) if (k.startsWith('an_') || k.startsWith('h_') || k.startsWith('sd_') || /^rn?_(pierre|bloc|monolithe|aiguille|falaise|eboulis|corniche|grotte|surplomb|strate|cairn|pierrier)_\d+$/.test(k)) { pv[k] = pack[k]; delete pack[k]; } // faune, habitants armés et roches
writeFileSync(out.replace(/\.json$/, '-pv.json'), JSON.stringify(pv));
writeFileSync(out, JSON.stringify(pack)); writeFileSync(out.replace(/\.json$/, '-veg.json'), JSON.stringify(veg)); writeFileSync(out.replace(/\.json$/, '-veg2.json'), JSON.stringify(hi));
for (const [nom, o] of Object.entries({ pack, crea, pv, veg, hi, pnj })) { const mo = JSON.stringify(o).length / 1048576; if (mo > 30) throw Error('fichier « ' + nom + ' » trop gros : ' + mo.toFixed(1) + ' Mo (limite 32)'); }
console.log(Object.keys(pack).length + ' modèles, ' + Object.keys(crea).length + ' créatures, ' + Object.keys(veg).length + ' végétaux, ' + Object.keys(hi).length + ' végétaux détaillés');

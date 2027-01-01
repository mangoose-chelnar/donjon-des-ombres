// Regroupe assets/models/*.glb en fichiers JSON ({ nom: glb en base64 }) pour les hébergeurs qui ne servent pas les
// .glb. Un fichier par famille (table FAMILLES, seule source) : chacun reste loin de la taille admise et une livraison
// ne fait renvoyer que sa famille. L'index assets/models/paquets.json donne la liste au chargeur (src/models.js).
// Usage : node tools/pack-models.mjs assets/models assets/models/pack.json
import { readdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
const [dir, out] = process.argv.slice(2);
// Ordre significatif : la première famille qui reconnaît un nom le prend ; « decor » prend le reste.
export const FAMILLES = [
  ['veg', /^v_/, 'végétation'],
  ['veg2', /^vh_/, 'végétation détaillée'],
  ['pnj', /^p[nat]_/, 'habitants, accessoires, pièces de tenue'],
  ['peaux-vertes', /^pv_/, 'orques, gobelins, trolls, ogres, géants'],
  ['morts-vivants', /^(mv_|skeleton_|goule_du_bourbier$)/, 'morts-vivants'],
  ['hommes-rats', /^hr_/, 'hommes-rats'],
  ['hommes-betes', /^hb_/, 'hommes-bêtes'],
  ['demons', /^(forgeron_des_cendres|oracle_des_eclats|faucheuse_de_velours)$/, 'démons'],
  ['humains', /^(brigand_|rogue_|barbarian$|knight$|mage$)/, 'brigands et aventuriers'],
  ['montures', /^mt_/, 'montures et véhicules'],
  ['pv', /^(an_|h_|sd_|rn?_(pierre|bloc|monolithe|aiguille|falaise|eboulis|corniche|grotte|surplomb|strate|cairn|pierrier)_\d+$)/, 'faune, habitants armés et roches'],
  ['decor', /./, 'décor, mobilier, objets'],
];
export const LIMITE_MO = 24; /* l'hébergement admet 32 Mo par fichier : on s'arrête bien avant, pour ne plus frôler la limite */
if (dir && out) {
  const parts = Object.fromEntries(FAMILLES.map(([k]) => [k, {}]));
  for (const f of readdirSync(dir)) if (f.endsWith('.glb')) { const n = f.slice(0, -4); parts[FAMILLES.find(([, re]) => re.test(n))[0]][n] = readFileSync(join(dir, f)).toString('base64'); }
  const nom = (k) => (k === 'decor' ? basename(out) : basename(out).replace(/\.json$/, '-' + k + '.json')), index = [], D = dirname(out);
  for (const [k, , quoi] of FAMILLES) { const n = Object.keys(parts[k]).length; if (!n) continue; let lots = [parts[k]]; const texte = JSON.stringify(parts[k]), mo = texte.length / 1048576;
    if (mo > LIMITE_MO) { /* famille trop lourde : coupée en tranches égales, par ordre de nom */ const cles = Object.keys(parts[k]).sort(), t = Math.ceil(mo / LIMITE_MO); lots = Array.from({ length: t }, () => ({})); let somme = 0; for (const c of cles) { lots[Math.min(t - 1, Math.floor(somme / (texte.length / t)))][c] = parts[k][c]; somme += parts[k][c].length; } }
    lots.forEach((o, i) => { const f = i ? nom(k).replace(/\.json$/, '-' + (i + 1) + '.json') : nom(k), s = JSON.stringify(o); if (s.length / 1048576 > 30) throw Error('fichier « ' + f + ' » trop gros : ' + (s.length / 1048576).toFixed(1) + ' Mo (limite 32)'); writeFileSync(join(D, f), s); index.push(f); console.log(f.padEnd(28) + String(Object.keys(o).length).padStart(4) + ' modèles ' + (s.length / 1048576).toFixed(1).padStart(5) + ' Mo  ' + quoi); }); }
  writeFileSync(join(D, 'paquets.json'), JSON.stringify(index));
  for (const f of readdirSync(D)) if (/^pack.*\.json$/.test(f) && !index.includes(f)) { unlinkSync(join(D, f)); console.log('retiré : ' + f); } /* anciens découpages */
}

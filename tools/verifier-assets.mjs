// Contrôle des assets : tout fichier de assets/models doit être référencé par le code (par son nom, ou par sa famille
// de préfixe quand les noms sont composés à l'exécution). Échoue s'il reste des orphelins.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const racine = new URL('..', import.meta.url).pathname, lire = (d) => readdirSync(join(racine, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lire(join(d, e.name)) : /\.(js|mjs|html)$/.test(e.name) ? [join(d, e.name)] : []));
const code = [...lire('src'), ...lire('content'), 'index.html', 'personnages.html', 'architecture.html'].map((f) => { try { return readFileSync(join(racine, f), 'utf8'); } catch { return ''; } }).join('\n');
const fichiers = readdirSync(join(racine, 'assets/models')).filter((f) => /\.(glb|gltf|png|jpg|bin)$/i.test(f)), familles = {}, orphelins = [];
for (const f of fichiers) { const nom = f.replace(/\.[^.]+$/, ''), pre = nom.includes('_') ? nom.split('_')[0] : null, parNom = code.includes(`'${nom}'`) || code.includes(`"${nom}"`) || code.includes(nom + '.glb') || code.toLowerCase().includes(`'${nom.toLowerCase()}'`), parFamille = pre && new RegExp("['\"`]" + pre + "_").test(code);
  const F = (familles[pre || '(isolés)'] ??= { n: 0, ko: 0, octets: 0 }); F.n++; F.octets += statSync(join(racine, 'assets/models', f)).size; if (!parNom && !parFamille) { F.ko++; orphelins.push(f); } }
for (const [k, F] of Object.entries(familles).sort((a, b) => b[1].octets - a[1].octets)) console.log(`${k.padEnd(12)} ${String(F.n).padStart(4)} fichiers ${(F.octets / 1048576).toFixed(1).padStart(6)} Mo${F.ko ? `  — ${F.ko} sans référence` : ''}`);
console.log(`\n${fichiers.length} fichiers, ${orphelins.length} sans référence${orphelins.length ? ' : ' + orphelins.slice(0, 30).join(', ') : ''}`);
if (orphelins.length && !process.argv.includes('--rapport')) process.exit(1);

// Facultatif. Fabrique jouer.html : tout le jeu en un seul fichier, qui s'ouvre par double-clic sans
// serveur (pratique pour l'envoyer à quelqu'un). Le fichier n'est pas suivi par git.
// Usage : node tools/build-standalone.mjs      (dépendance : npm i esbuild)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const exts = JSON.parse(read('extensions/manifest.json'));
// Deux petits modules d'entrée : le premier range le contenu dans la page avant que le jeu ne démarre
const data = join(root, '.jouer-contenu.js'), entry = join(root, '.jouer-entree.js');
writeFileSync(data, `import base from './content/base.js';\n${exts.map((p, i) => `import e${i} from './extensions/${p}';`).join('\n')}\nglobalThis.__DDO = { base, extensions: [${exts.map((_, i) => 'e' + i).join(', ')}] };\n`);
writeFileSync(entry, `import './.jouer-contenu.js';\nimport './src/main.js';\n`);
let out;
try { out = await build({ entryPoints: [entry], bundle: true, format: 'iife', write: false, logLevel: 'error', legalComments: 'none' }); } finally { unlinkSync(data); unlinkSync(entry); }

const tex = {};
for (const f of readdirSync(join(root, 'assets/tex'))) tex[f.replace('.jpg', '')] = 'data:image/jpeg;base64,' + readFileSync(join(root, 'assets/tex', f)).toString('base64');
const pack = {};
for (const f of readdirSync(join(root, 'assets/models'))) if (f.endsWith('.glb')) pack[f.slice(0, -4)] = readFileSync(join(root, 'assets/models', f)).toString('base64');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
let html = read('index.html');
html = html.replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${read('css/style.css')}</style>`);
html = html.replace('<script type="module" src="src/main.js"></script>', () => `<script>globalThis.__DDO_ASSETS = ${safe(JSON.stringify({ tex, pack }))};</script>\n<script>\n${safe(out.outputFiles[0].text)}</script>`);
html = html.replace("if (location.protocol === 'file:')", 'if (false)');
writeFileSync(join(root, 'jouer.html'), html);
console.log('jouer.html : ' + (html.length / 1048576).toFixed(1) + ' Mo');

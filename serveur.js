// Lance le jeu depuis ce dossier et le met à jour tout seul.
//
//   node serveur.js            met à jour le jeu si une version plus récente existe, puis ouvre le navigateur
//   node serveur.js --sans-maj démarre sans chercher de mise à jour
//   node serveur.js 8080       autre port (8000 par défaut)
//
// Aucune dépendance : Node suffit. La mise à jour télécharge la dernière version de la branche
// indiquée dans package.json (« donjon »), ou fait « git pull » si le dossier est un dépôt git.
// Pendant que le jeu est ouvert, la page se recharge d'elle-même quand un fichier change.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, readdir, stat, rename } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec, execFile, spawn } from 'node:child_process';
import { gunzipSync } from 'node:zlib';

const root = process.env.DDO_DOSSIER || dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const port = Number(args.find((a) => /^\d+$/.test(a))) || 8000;
// Dépôt et branche suivis. Réglables dans package.json (« donjon »), avec ces valeurs par défaut.
const conf = { depot: 'mangoose-chelnar/donjon-des-ombres', branche: 'main' };
try { Object.assign(conf, JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).donjon); } catch (e) { /* pas de package.json : valeurs par défaut */ }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' };

// --------------------------------------------------------------------------- Mise à jour
const run = (cmd, a) => new Promise((res) => execFile(cmd, a, { cwd: root }, (err, out) => res(err ? null : String(out).trim())));
async function latest() { // identifiant de la dernière version en ligne
  const get = (url, h = {}) => fetch(url, { headers: { 'User-Agent': 'serveur-jeu', ...h }, signal: AbortSignal.timeout(8000) });
  let r = await get(`https://api.github.com/repos/${conf.depot}/commits/${encodeURIComponent(conf.branche)}`, { Accept: 'application/vnd.github.sha' }).catch(() => null);
  if (r?.ok) return (await r.text()).trim();
  // L'interface de GitHub limite le nombre de demandes par heure : en repli, le fil des dernières versions
  r = await get(`https://github.com/${conf.depot}/commits/${conf.branche}.atom`);
  const id = r.ok && /Commit\/([0-9a-f]{40})/.exec(await r.text());
  if (!id) throw new Error(`réponse ${r.status}`);
  return id[1];
}
// Archive .tar.gz de la branche, décompressée par-dessus le dossier du jeu
async function download() {
  const r = await fetch(`https://codeload.github.com/${conf.depot}/tar.gz/refs/heads/${conf.branche}`, { signal: AbortSignal.timeout(120000) });
  if (!r.ok) throw new Error(`téléchargement refusé (${r.status})`);
  const tar = gunzipSync(Buffer.from(await r.arrayBuffer()));
  let n = 0, long = null;
  for (let o = 0; o + 512 <= tar.length;) {
    const h = tar.subarray(o, o + 512); if (h.every((b) => b === 0)) break;
    const str = (a, l) => { const s = h.subarray(a, a + l); const z = s.indexOf(0); return s.subarray(0, z < 0 ? l : z).toString('utf8'); };
    const size = parseInt(str(124, 12).trim() || '0', 8), type = String.fromCharCode(h[156] || 48), body = tar.subarray(o + 512, o + 512 + size);
    o += 512 + Math.ceil(size / 512) * 512;
    if (type === 'x') { const m = /\d+ path=([^\n]+)\n/.exec(body.toString('utf8')); long = m ? m[1] : null; continue; } // nom long (en-tête pax)
    if (type === 'g') continue;
    let name = long || (str(345, 155) ? str(345, 155) + '/' : '') + str(0, 100); long = null;
    name = name.split('/').slice(1).join('/'); // retire le dossier de tête de l'archive
    if (!name || type !== '0') continue;
    const dest = normalize(join(root, name));
    if (!dest.startsWith(root + sep)) continue; // jamais hors du dossier du jeu
    await mkdir(dirname(dest), { recursive: true }); await writeFile(dest, body); n++;
  }
  return n;
}
async function update() {
  if (!conf.depot || !conf.branche) return console.log('Mise à jour : dépôt non indiqué dans package.json, étape ignorée.');
  try {
    const mark = join(root, '.version'), have = existsSync(mark) ? readFileSync(mark, 'utf8').trim() : await run('git', ['rev-parse', 'HEAD']);
    const want = await latest();
    if (have === want) return console.log('Le jeu est à jour.');
    if (existsSync(join(root, '.git'))) {
      if (await run('git', ['status', '--porcelain'])) return console.log('Mise à jour disponible, mais ce dossier contient des modifications non enregistrées : rien n\'a été touché.');
      const ok = await run('git', ['pull', '--ff-only', 'origin', conf.branche]);
      console.log(ok === null ? 'Mise à jour disponible, mais « git pull » a échoué : faites-le à la main.' : 'Jeu mis à jour (git pull).');
      return ok !== null;
    }
    console.log('Nouvelle version trouvée, téléchargement…');
    const n = await download(); await writeFile(mark, want + '\n');
    console.log(`Jeu mis à jour : ${n} fichiers. Vos sauvegardes sont dans le navigateur et ne sont pas touchées.`);
    return true;
  } catch (e) { console.log(`Mise à jour impossible pour l'instant (${e.message}) : le jeu démarre avec la version présente.`); }
}

// --------------------------------------------------------------------------- Parole libre (facultatif)
// Relais vers Ollama, installé à part sur la même machine : le jeu envoie une conversation, reçoit une réplique. Le modèle
// tourne sur le processeur, pour laisser la mémoire de la carte graphique au jeu (DDO_IA_CARTE=1 laisse Ollama choisir).
// Autre modèle : DDO_IA_MODELE ; autre adresse : DDO_IA_URL ; DDO_IA=0 désactive tout.
const IA = { modele: process.env.DDO_IA_MODELE || conf.ia?.modele || 'gemma4:e2b-it-qat', url: (process.env.DDO_IA_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''), active: process.env.DDO_IA !== '0' };
const ollama = (chemin, corps, delai) => fetch(IA.url + chemin, { ...(corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {}), signal: AbortSignal.timeout(delai) });
const demandeIA = (messages) => ({ model: IA.modele, messages, stream: false, think: false, keep_alive: '30m', options: { num_predict: 120, num_ctx: 2048, temperature: 0.6, ...(process.env.DDO_IA_CARTE === '1' ? {} : { num_gpu: 0 }) } });
async function etatIA() {
  if (!IA.active) return { disponible: false, raison: 'désactivée' };
  try {
    const noms = ((await (await ollama('/api/tags', null, 2000)).json()).models || []).map((m) => m.name), disponible = noms.includes(IA.modele) || noms.includes(IA.modele + ':latest');
    if (disponible) ollama('/api/chat', demandeIA([]), 120000).then((r) => r.arrayBuffer()).catch(() => {}); // charge le modèle d'avance : la première réponse n'attend pas
    return { disponible, modele: IA.modele, ...(disponible ? {} : { raison: `modèle absent : ollama pull ${IA.modele}` }) };
  } catch (e) { return { disponible: false, raison: 'Ollama n\'est pas lancé' }; }
}
async function relaisIA(req, res) {
  const json = (code, o) => res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(o));
  // Réservé à la page du jeu : un autre site ouvert dans le navigateur ne peut ni nommer cet hôte ni envoyer ce type de contenu
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return json(403, {});
  if (req.method === 'GET') return json(200, await etatIA());
  if (req.method !== 'POST' || !/^application\/json\b/.test(req.headers['content-type'] || '')) return json(415, {});
  if (!IA.active) return json(503, {});
  const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > 32768) return json(413, {}); parts.push(c); }
  let messages; try { messages = JSON.parse(Buffer.concat(parts).toString('utf8')).messages; } catch (e) { return json(400, {}); }
  if (!Array.isArray(messages) || !messages.length || messages.length > 12 || messages.some((m) => !['system', 'user', 'assistant'].includes(m?.role) || typeof m.content !== 'string')) return json(400, {});
  try { const r = await ollama('/api/chat', demandeIA(messages.map(({ role, content }) => ({ role, content }))), 30000); return r.ok ? json(200, { texte: (await r.json()).message?.content || '' }) : json(502, {}); } catch (e) { return json(502, {}); }
}

// --------------------------------------------------------------------------- Serveur
// Empreinte des fichiers du jeu : la page la consulte et se recharge quand elle change
async function stamp(dir = root) {
  let t = 0;
  for (const f of await readdir(dir)) {
    if (f.startsWith('.') || f === 'node_modules' || f === 'jouer.html') continue;
    const p = join(dir, f), s = await stat(p);
    t = Math.max(t, s.isDirectory() ? (['src', 'content', 'extensions', 'css'].includes(f) || dir !== root ? await stamp(p) : 0) : s.mtimeMs);
  }
  return t;
}
process.on('unhandledRejection', (e) => console.error('Erreur ignorée :', e?.message || e)); // une demande ratée n'arrête pas le serveur
if (!args.includes('--sans-maj') && await update()) {
  // Ce script vient peut-être d'être remplacé lui aussi : on relance la nouvelle version à sa place
  const child = spawn(process.execPath, [join(root, 'serveur.js'), ...args, '--sans-maj'], { stdio: 'inherit', env: process.env });
  await new Promise((res) => child.on('exit', res));
  process.exit(0);
}
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/__ia') { await relaisIA(req, res); return; }
    if (path === '/__maj') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end(String(await stamp())); return; }
    // Sauvegardes sur disque (dossier sauvegardes/) : le navigateur y dépose l'état de la province, trop lourd pour son
    // propre stockage, et le relit au chargement. GET lit, PUT écrit ; le nom est limité à des lettres, chiffres et tirets.
    const sv = /^\/__sauvegarde\/([a-z0-9-]{1,40})$/.exec(path);
    if (sv) { const dest = join(root, 'sauvegardes', sv[1] + '.json');
      if (req.method === 'PUT' || req.method === 'POST') { const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > 16 * 1024 * 1024) { res.writeHead(413).end(); return; } parts.push(c); }
        const body = Buffer.concat(parts); JSON.parse(body.toString('utf8')); // refuse ce qui n'est pas du JSON
        await mkdir(join(root, 'sauvegardes'), { recursive: true }); await writeFile(dest + '.tmp', body); await rename(dest, dest.replace(/\.json$/, '.prec.json')).catch(() => {}); await rename(dest + '.tmp', dest); /* la sauvegarde d'avant est gardée en secours (.prec.json) */ // écriture atomique : jamais de fichier à moitié écrit
        res.writeHead(204, { 'Cache-Control': 'no-store' }).end(); return; }
      let data = await readFile(dest).catch(() => null); try { JSON.parse(data.toString('utf8')); } catch (e) { data = await readFile(dest.replace(/\.json$/, '.prec.json')); } // fichier absent ou abîmé : la copie de secours
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(data); return; }
    const file = normalize(join(root, path === '/' ? 'index.html' : path));
    if (!file.startsWith(root + sep)) { res.writeHead(403).end(); return; } // rien hors du dossier du jeu
    const data = await readFile(file); // lire avant de répondre : un fichier absent doit donner 404, pas une réponse à moitié écrite
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(data);
  } catch (e) { if (!res.headersSent) res.writeHead(404); res.end('Introuvable'); }
}).listen(port, '127.0.0.1', () => {
  const url = `http://localhost:${port}/`;
  console.log(`Donjon des Ombres : ${url}   (Ctrl+C pour arrêter)`);
  etatIA().then((e) => console.log(e.disponible ? `Parole libre des habitants : active (${e.modele}).` : `Parole libre des habitants : inactive (${e.raison}). Le jeu fonctionne sans.`));
  if (!process.env.DDO_NO_OPEN) exec(process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`, () => {});
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Le port ${port} est déjà utilisé : fermez l'autre fenêtre du jeu, ou lancez « node serveur.js 8080 ».` : e.message); process.exit(1); });

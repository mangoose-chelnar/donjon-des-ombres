// Reprise d'une vraie sauvegarde ancienne (version 3, écrite par le jeu au commit 54cff05) dans le jeu actuel.
// Vérifie que les mêmes habitants reviennent, avec leur épargne et leur mémoire de dialogue rattachées à leur identité
// permanente. Demande un navigateur (Playwright) et le jeu servi : python3 -m http.server 8765, puis
// node tools/reprise-sauvegarde.mjs [http://localhost:8765]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.argv[2] || 'http://localhost:8765';
const save = readFileSync(new URL('./donnees/sauvegarde-v3.json', import.meta.url), 'utf8'), ref = JSON.parse(readFileSync(new URL('./donnees/sauvegarde-v3-reference.json', import.meta.url), 'utf8'));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 800, height: 450 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(base + '/index.html', { waitUntil: 'domcontentloaded', timeout: 120000 }); await p.waitForSelector('[data-a=new]', { timeout: 180000 }); await p.waitForTimeout(1500);
const r = await p.evaluate(async ({ save, ref }) => { const g = window.__game, w = (ms) => new Promise((r) => setTimeout(r, ms)), D = await import('/src/dialogues.js'); localStorage.setItem('donjon-des-ombres-save-v1', save); const lu = g.readSave(); g.loadGame(lu); await w(5000); if (g.G.zone?.id !== 'bourg:wurtbad') { g.enterZone('bourg:wurtbad', null, true); await w(2500); }
  const N = g.G.zone.npcs.filter((n) => n.membre), parCle = new Map(N.map((n) => [n.membre.cle, n])), st = D.stateOf(g.G.flags);
  return { version: lu.v ?? lu.version, memes: ref.habitants.filter(([cle, nom]) => parCle.get(cle)?.name === nom).length, total: ref.habitants.length, parles: ref.parles.map((q) => { const n = parCle.get(q.cle), m = n && st.npcs['p:' + n.id]; return { nom: q.name, retrouve: n?.name === q.name, memoire: !!m, affinite: m?.affinity, ancienneCle: !!st.npcs['p:' + q.id], avant: q.epargne, apres: n ? Math.round(n.foyer.eco.ep) : null }; }), restes: Object.keys(g.G.flags.foyersEco || {}), erreurs: g.api.dynasties().erreurs }; }, { save, ref });
await b.close(); console.log(JSON.stringify(r));
assert.equal(r.version, 5); /* version courante du format */ assert.equal(r.memes, r.total, 'tous les habitants reviennent sous le même nom'); for (const q of r.parles) { assert.ok(q.retrouve && q.memoire && !q.ancienneCle, q.nom); assert.equal(q.affinite, 0.6); assert.equal(q.apres, q.avant); } assert.deepEqual(r.restes, []); assert.deepEqual(r.erreurs, []); assert.deepEqual(errs, []);
console.log('Reprise de la sauvegarde v3 : conforme');

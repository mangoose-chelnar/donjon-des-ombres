// Banc d'essai indépendant du modèle de parole : situations tirées des lieux réservés (reserve.mjs), jamais vus à
// l'entraînement, avec des questions écrites à part (audit/). Même banc pour chaque version : avant et après.
//   node tools/parole/audit/banc.mjs preparer <entrees-banc.json> <actes-banc.json> <banc.json>   (300 situations)
//   node tools/parole/audit/banc.mjs mesurer <banc.json> <poids.bin> <module-parole.js> <sortie.json>
// « mesurer » charge le module de parole donné (contrôle compris) : la V1 se mesure avec son propre code.
// Indicateurs automatiques (noms, nombres, négation, issue sociale) ; le jugement de fidélité se fait à la relecture,
// à l'aveugle (juger.mjs), sur les répliques acceptées des deux versions mélangées.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [, , mode, ...a] = process.argv;
let s = 11; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0) / 4294967296), melange = (L) => L.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
if (mode === 'preparer') {
  const [fe, fa, out] = a, E = JSON.parse(readFileSync(fe, 'utf8')), A = JSON.parse(readFileSync(fa, 'utf8')), vu = new Set(), pris = [];
  const prendre = (L, n) => { let k = 0; for (const e of melange(L)) { const c = e.reponse.text + '|' + e.question; if (k >= n || vu.has(c)) continue; vu.add(c); pris.push(e); k++; } };
  prendre(E.filter((e) => e.reponse.action !== 'inconnu'), 130); prendre(E.filter((e) => e.reponse.action === 'inconnu'), 10);
  prendre(A.filter((e) => e.reponse.degre), 60); prendre(A.filter((e) => !e.reponse.degre), 100);
  writeFileSync(out, JSON.stringify(pris)); console.log(pris.length, 'situations');
} else if (mode === 'mesurer') {
  const [fb, bin, mod, out] = a, B = JSON.parse(readFileSync(fb, 'utf8')), P = await import(pathToFileURL(mod).href), { profilIA } = await import('../../../src/dialogue-ia.js');
  const b = readFileSync(bin), t0 = Date.now(), M = P.lireModele(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), charge = Date.now() - t0;
  const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[«»"]/g, '').replace(/\s+/g, ' ').trim();
  const propres = (t) => (String(t).match(/(?<=[\s'’(-])\p{Lu}[\p{L}’-]+/gu) || []).filter((w) => w.length > 2), nombres = (t) => String(t).match(/\d+/g) || [];
  const NEG = /\b(ne|n|pas|jamais|rien|aucun|aucune|personne|non|sans)\b/;
  const res = [], lat = [];
  for (const e of B) {
    const t = Date.now(); let out = null, k = 0;
    for (; k < 3 && !out; k++) out = M.repondre({ profil: profilIA(e.npc, e.memoire || {}), question: e.question, reponse: e.reponse, npc: e.npc, ctx: e.ctx }, { graine: 7 + k * 101 });
    lat.push(Date.now() - t);
    const r = { id: res.length, action: e.reponse.action, degre: e.reponse.degre || null, topic: e.topic, question: e.question, moteur: e.reponse.text, modele: out };
    if (out) { const m = norm(e.reponse.text), o = norm(out); r.copie = m === o;
      r.nomsGardes = propres(e.reponse.text).every((w) => out.includes(w)) && nombres(e.reponse.text).every((n) => nombres(out).includes(n));
      r.negationGardee = NEG.test(m) === NEG.test(o); }
    res.push(r);
  }
  lat.sort((x, y) => x - y); const acc = res.filter((r) => r.modele), pc = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : 0);
  const resume = { situations: res.length, acceptees: acc.length, copies: acc.filter((r) => r.copie).length, reformulees: acc.filter((r) => !r.copie).length, replis: res.length - acc.length,
    nomsEtNombresGardes: pc(acc.filter((r) => r.nomsGardes).length, acc.length), negationGardee: pc(acc.filter((r) => r.negationGardee).length, acc.length),
    latence_ms: { mediane: lat[lat.length >> 1], p90: lat[Math.floor(lat.length * 0.9)] }, chargement_ms: charge };
  writeFileSync(out, JSON.stringify({ resume, res }, null, 1)); console.log(JSON.stringify(resume));
}

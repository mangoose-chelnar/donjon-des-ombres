// Populations de la province, hors jeu. Trois usages :
//   node tools/populations.mjs mesurer [années]     fait vivre la province et affiche l'évolution des factions
//   node tools/populations.mjs apprendre [années]   même chose, apprentissage ouvert ; écrit src/strategie/poids-candidat.js
//   node tools/populations.mjs valider [années]     confronte les poids en service et les poids candidats sur les mêmes
//                                                   graines (dix, sur cinq ans), poids figés, six critères par faction ;
//                                                   ajouter --adopter pour remplacer si le verdict est bon
//   --graines=N  nombre de graines (mesurer et valider)
// En jeu les poids sont figés : un réseau ne change de comportement que par cette porte.
import { writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { registerExtension, DB } = await import(root + 'src/registry.js');
const rivers = await import(root + 'src/rivers.js'); rivers.initRivers((await import(root + 'content/stirland-rivieres.js')).default);
registerExtension((await import(root + 'content/base.js')).default);
const P = await import(root + 'src/province.js'); P.initProvince((await import(root + 'content/stirland-localites.js')).default);
const Pop = await import(root + 'src/populations.js'), M = await import(root + 'src/strategie/monde.js');
const [mode = 'mesurer', a2] = process.argv.slice(2).filter((s) => !s.startsWith('--')), years = +a2 || (mode === 'valider' ? 5 : 3), wb = DB.province.list[0];
const F = ['orques', 'gobelins', 'morts_vivants', 'brigands', 'hommes_betes', 'empire', 'faune'];
function run(opts, show) { Pop.resetPopulations(); const S = Pop.initPopulations(null, opts), start = Pop.provinceReport().populations; Pop.advanceTo(0, wb.gx, wb.gz);
  for (let d = 1; d <= years * 400; d++) { Pop.advanceTo(d, wb.gx, wb.gz); if (show && d % 200 === 0) { const r = Pop.provinceReport(); console.log('jour ' + String(d).padStart(4), F.map((f) => f.slice(0, 7) + ' ' + Math.round(r.populations[f])).join('  '), '| camps', r.groupes.camp, 'hordes', r.groupes.horde, 'armées', r.groupes.armee); } }
  return { start, end: Pop.provinceReport().populations, counters: S.counters, errors: M.validateWorld(S), S }; }
const nSeeds = +(process.argv.find((s) => s.startsWith('--graines='))?.split('=')[1] || 0), SEEDS = [2522, 77, 4011, 9, 314, 1066, 55, 808, 1234, 6001];
if (mode === 'mesurer' && nSeeds > 1) { // plusieurs graines : la tendance, et non le hasard d'une seule histoire
  const all = SEEDS.slice(0, nSeeds).map((seed) => run({ seed })); console.log('Bilan sur ' + years + ' ans, ' + nSeeds + ' graines (moyenne, puis du plus bas au plus haut) :');
  for (const f of F) { const v = all.map((r) => r.end[f] / r.start[f] - 1), pc = (x) => (x * 100).toFixed(0).padStart(5) + ' %'; console.log('  ' + f.padEnd(14), pc(v.reduce((a, b) => a + b, 0) / v.length), '  ', pc(Math.min(...v)), 'à', pc(Math.max(...v))); }
  console.log('  comptes', all.some((r) => r.errors.length) ? 'FAUX : ' + all.find((r) => r.errors.length).errors.slice(0, 3) : 'justes', '· repaires fondés', all.map((r) => r.counters.repaire_fonde || 0).join(', '));
} else if (mode === 'mesurer' || mode === 'apprendre') {
  const r = run({ learn: mode === 'apprendre' }, true);
  console.log('\nBilan sur ' + years + ' ans :'); for (const f of F) console.log('  ' + f.padEnd(14), String(r.start[f]).padStart(6), '→', String(Math.round(r.end[f])).padStart(6), ((r.end[f] / r.start[f] - 1) * 100).toFixed(0).padStart(5) + ' %');
  console.log('  raids réussis', r.counters.raid_reussi || 0, '· repoussés', r.counters.raid_repousse || 0, '· affrontements', r.counters.affrontement || 0, '· comptes', r.errors.length ? r.errors.slice(0, 3) : 'justes');
  if (mode === 'apprendre') { writeFileSync(root + 'src/strategie/poids-candidat.js', '// Poids candidats, appris hors jeu par tools/populations.mjs ; à valider avant adoption\nexport default ' + JSON.stringify(M.exportWeights(r.S)) + ';\n'); console.log('Poids candidats écrits : src/strategie/poids-candidat.js. Les confronter : node tools/populations.mjs valider'); }
} else if (mode === 'valider') {
  // Dix graines sur cinq ans par défaut (--graines=N et le nombre d'années pour réduire). Six critères par faction :
  //   survie       la faction garde au moins 10 % de son effectif de départ
  //   diversité    ses décisions ne se réduisent pas à une ou deux actions (entropie normalisée ≥ 0,35)
  //   adaptation   au moins la moitié de ses groupes se tiennent dans ses milieux
  //   réaction     ses hordes savent se replier ou se regrouper (entre 2 % et 70 % de leurs décisions)
  //   ressources   ses groupes ne vivent pas affamés (vivres moyens ≥ 0,25)
  //   équilibre    elle ne dépasse pas quatre fois son départ ni 60 % des forces hostiles
  // Un candidat est accepté s'il ne fait pas pire que les poids en service sur chaque critère (à 10 % près).
  if (!existsSync(root + 'src/strategie/poids-candidat.js')) { console.log("Pas de poids candidats : lancer d'abord « node tools/populations.mjs apprendre »."); process.exit(1); }
  const cand = (await import(pathToFileURL(root + 'src/strategie/poids-candidat.js').href)).default, { FACTIONS } = await import(root + 'src/strategie/profils.js');
  const HOST = F.slice(0, 5), CRIT = ['survie', 'diversité', 'adaptation', 'réaction', 'ressources', 'équilibre'], seeds = SEEDS.slice(0, nSeeds || 10), yrs = +a2 || 5, score = { 'en service': {}, candidat: {} };
  const entropy = (c) => { const n = c.reduce((a, b) => a + b, 0); if (!n) return 0; let e = 0; for (const v of c) if (v) e -= v / n * Math.log(v / n); return e / Math.log(c.length); };
  for (const seed of seeds) for (const [name, w] of [['en service', undefined], ['candidat', cand]]) { const r = run({ seed, learn: false, ...(w ? { weights: w } : {}) }), S = r.S, hostile = HOST.reduce((a, f) => a + r.end[f], 0);
    for (const f of HOST) { const gs = S.spots.filter((p) => p.faction === f && p.pop > 0), hb = S.brains[f + ':horde'], cb = S.brains[f + ':camp'], ha = hb.actions || [], tot = ha.reduce((a, b) => a + b, 0) || 1, back = ((ha[3] || 0) + (ha[4] || 0)) / tot;
      const ok = [r.end[f] >= r.start[f] * 0.1, Math.min(entropy(ha), entropy(cb.actions || [])) >= 0.35, !gs.length || gs.filter((p) => FACTIONS[f].habitats.includes(S.sectors[p.sector].biome)).length >= gs.length * 0.5, back >= 0.02 && back <= 0.7, !gs.length || gs.reduce((a, p) => a + (p.supplies ?? 1), 0) / gs.length >= 0.25, r.end[f] <= r.start[f] * 4 && r.end[f] <= hostile * 0.6];
      const o = (score[name][f] = score[name][f] || CRIT.map(() => 0)); ok.forEach((v, k) => { if (v) o[k]++; }); }
    if (r.errors.length) score[name].faux = (score[name].faux || 0) + 1;
    console.log(`graine ${String(seed).padStart(4)} ${name.padEnd(10)}`, F.map((f) => f.slice(0, 7) + ' ' + Math.round(r.end[f])).join('  ')); }
  console.log('\nCritères tenus, sur ' + seeds.length + ' graines et ' + yrs + ' ans (en service / candidat) :\n  ' + ''.padEnd(14) + CRIT.map((c) => c.padStart(12)).join(''));
  const bad = [];
  for (const f of HOST) { console.log('  ' + f.padEnd(14) + CRIT.map((c, k) => (score['en service'][f][k] + ' / ' + score.candidat[f][k]).padStart(12)).join('')); CRIT.forEach((c, k) => { if (score.candidat[f][k] < score['en service'][f][k] - Math.max(1, seeds.length * 0.1)) bad.push(f + ' : ' + c); }); }
  if (score.candidat.faux) bad.push('comptes faux sur ' + score.candidat.faux + ' graine(s)');
  console.log(bad.length ? '\nVerdict : REFUSÉ — le candidat fait pire sur : ' + bad.join(' ; ') : '\nVerdict : accepté (pas pire que les poids en service sur aucun critère).');
  if (!bad.length && process.argv.includes('--adopter')) { copyFileSync(root + 'src/strategie/poids.js', root + 'src/strategie/poids-precedent.js'); writeFileSync(root + 'src/strategie/poids.js', '// Poids validés par tools/populations.mjs\nexport default ' + JSON.stringify(cand) + ';\n'); console.log('Poids candidats adoptés (les précédents sont gardés dans poids-precedent.js).'); }
} else console.log('Mode inconnu : mesurer, apprendre ou valider.');

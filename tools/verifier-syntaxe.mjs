// Contrôle syntaxique de tout le code du jeu : chaque fichier .js / .mjs doit se compiler. Attrape notamment les
// commentaires « // » posés en milieu de ligne qui avalent le code qui suit. Usage : node tools/verifier-syntaxe.mjs
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const DOSSIERS = ['src', 'tools', 'content', 'extensions'], IGNORE = /(^|\/)(vendor|node_modules|assets)(\/|$)/, fichiers = [];
const voir = (d) => { let L; try { L = readdirSync(d); } catch { return; } for (const f of L) { const p = join(d, f); if (IGNORE.test(p)) continue; if (statSync(p).isDirectory()) voir(p); else if (/\.(m?js)$/.test(f)) fichiers.push(p); } };
for (const d of DOSSIERS) voir(d); for (const f of ['serveur.js']) try { statSync(f); fichiers.push(f); } catch { /* absent */ }
let erreurs = 0, alertes = 0;
for (const f of fichiers) { const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }); if (r.status !== 0) { erreurs++; console.log('ERREUR ' + f + '\n  ' + (r.stderr || '').split('\n').filter((l) => l.trim()).slice(0, 4).join('\n  ')); }
  // Alerte : une ligne très longue où un « // » est suivi, plus loin, d'une accolade fermante ou d'un point-virgule puis de
  // code : c'est souvent un commentaire de fin de ligne inséré au milieu d'une ligne de code.
  const src = readFileSync(f, 'utf8').split('\n'); src.forEach((l, i) => { const sansChaines = l.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""').replace(/\/\*.*?\*\//g, ''), k = sansChaines.search(/(^|[^:\\])\/\/ /); if (k < 0 || l.length < 200) return; const apres = sansChaines.slice(k); if (/;\s*(const|let|if|for|return|else)\b|\)\s*\{\s*(const|let|if|for|return)\b/.test(apres) && /[;}]\s*$/.test(apres.trim())) { alertes++; console.log(`alerte ${f}:${i + 1} : commentaire « // » suivi de ce qui ressemble à du code`); } }); }
console.log(`${fichiers.length} fichiers, ${erreurs} erreur(s) de syntaxe, ${alertes} alerte(s)`); if (erreurs) process.exit(1);

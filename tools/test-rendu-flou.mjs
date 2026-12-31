// Flou des lointains : net de près, complet là où les arbres deviennent des images ; coupé quand la cadence baisse.
import assert from 'node:assert/strict';
import { reglagesFlou, partDeFlou } from '../src/rendu-flou.js';
import { seuilsVegetation } from '../src/rendu-vegetation.js';
let n = 0; const ok = (nom, f) => { f(); n++; console.log('ok  ' + nom); };
ok('F01 rien n’est flou de près : on lit le terrain, les ennemis et les bâtiments', () => { for (const q of [1, 0.75]) { const R = reglagesFlou(q, seuilsVegetation(q).image); assert.ok(R.debut >= 40, 'début à ' + R.debut); for (const d of [0, 5, 20, 39]) assert.equal(partDeFlou(d, R), 0); } });
ok('F02 le flou croît avec la distance et il est complet là où les arbres deviennent des images', () => { const q = 1, im = seuilsVegetation(q).image, R = reglagesFlou(q, im); let avant = -1; for (let d = 0; d <= 400; d += 5) { const p = partDeFlou(d, R); assert.ok(p >= avant); avant = p; } assert.ok(partDeFlou(im, R) > 0.9, 'au seuil des images : ' + partDeFlou(im, R)); assert.equal(partDeFlou(im * 1.2, R), 1); assert.ok(R.fin > R.debut + 25); });
ok('F03 il reste léger (quelques pixels) et se coupe quand la qualité baisse', () => { assert.ok(reglagesFlou(1).force <= 3 && reglagesFlou(0.75).force < reglagesFlou(1).force); assert.equal(reglagesFlou(1).actif, true); assert.equal(reglagesFlou(0.75).actif, true); assert.equal(reglagesFlou(0.5).actif, false); });
console.log(`\n${n} tests réussis`);

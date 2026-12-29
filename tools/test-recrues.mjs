// Contrôle des compagnons à recruter : chaque héros a son PNJ à Leicheberg et son dialogue d'engagement.
import base from '../content/base.js';
import { HEROES, CLASSES } from '../src/data.js';
let bad = 0; const err = (m) => { bad++; console.log('ERREUR ' + m); }, npcs = base.zones.leicheberg.npcs, out = {};
for (const h of HEROES) { const n = npcs.find((q) => q.recrue === h.cls), talk = base.npcs['recrue_' + h.cls]?.talk; if (!n) { err('pas de PNJ pour ' + h.cls); continue; } if (n.name !== h.name) err('nom différent pour ' + h.cls); if (!talk) { err('pas de dialogue pour ' + h.cls); continue; }
  let paid = null; const api = (deja, pleine) => ({ recrue: () => ({ nom: h.name, deja, pleine, classe: CLASSES[h.cls].name }), recruit: (c, cost) => { paid = [c, cost]; return null; } });
  const libre = talk(api(false, false)), complet = talk(api(false, true)), engage = talk(api(true, false));
  if (!libre.text || libre.options.length !== 1 || !/Engager/.test(libre.options[0].label)) err('offre attendue pour ' + h.cls); else { libre.options[0].go(); if (!paid || paid[0] !== h.cls || !(paid[1] > 0)) err('solde attendue pour ' + h.cls); }
  if (!/complet/.test(complet.options[0]?.label || '')) err('compagnie au complet non annoncée pour ' + h.cls); if (engage.options.length) err('offre encore proposée à un compagnon engagé : ' + h.cls);
  out[h.name] = { place: [n.x, n.z], solde: paid?.[1] }; }
console.log(JSON.stringify({ erreurs: bad, recrues: out }, null, 1)); process.exit(bad ? 1 : 0);

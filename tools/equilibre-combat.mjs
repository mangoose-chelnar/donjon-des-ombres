// Équilibrage des combats à l'échelle des Blessures : node tools/equilibre-combat.mjs [essais=4000]
// Simule des duels et des mêlées avec les règles du jeu (src/combat-regles.js) : un débutant et un vétéran contre des
// brigands, des gobelins, un orque, un troll. Les mêmes formules que le jeu ; pas de magie, pas de talents actifs.
import { deDegats, debordement, degats, profilMonstre, toucherMonstre, gravite } from '../src/combat-regles.js';
import { MONSTERS, ITEMS } from '../src/data.js';
const N = +(process.argv[2] || 4000), rnd = Math.random, d100 = () => 1 + Math.floor(rnd() * 100);
const monstre = (type) => { const def = MONSTERS[type], p = profilMonstre(def); return { type, nom: def.name, B: p.B, F: p.F, E: p.E, PA: p.PA, acc: def.acc, def: def.def, cad: 1.8 }; };
// héros : CC, F, E, B, Ag, arme, armure ; cadence de l'arme comme dans le jeu
const heros = (nom, o) => ({ nom, ...o, mod: ITEMS[o.arme].mod, PA: ITEMS[o.armure]?.def || 0, cad: ITEMS[o.arme].speed * (1.2 - o.Ag / 200) });
const HEROS = { debutant: heros('Mercenaire débutant', { CC: 30, F: 3, E: 3, B: 7, Ag: 30, arme: 'epee', armure: 'cuir', destin: 2 }), aguerri: heros('Guerrier expérimenté', { CC: 50, F: 4, E: 4, B: 10, Ag: 40, arme: 'epee', armure: 'mailles', destin: 2 }),
  veteran: heros('Chevalier vétéran', { CC: 60, F: 5, E: 5, B: 11, Ag: 50, arme: 'epee_reik', armure: 'plaques', destin: 2 }), apprenti: heros('Apprenti sorcier', { CC: 30, F: 3, E: 3, B: 6, Ag: 30, arme: 'baton', armure: 'robe', destin: 2 }) };
function combat(h, types) { const ms = types.map(monstre).map((m) => ({ ...m, hp: m.B, t: rnd() * m.cad })); let hp = h.B, th = rnd() * h.cad, t = 0, blessures = 0;
  while (t < 600) { const next = Math.min(th, ...ms.filter((m) => m.hp > 0).map((m) => m.t)); t = next;
    if (th === next) { const m = ms.find((q) => q.hp > 0); if (d100() <= Math.max(15, Math.min(96, h.CC + 35 - m.def - (blessures ? 10 : 0)))) m.hp -= degats(h.F, h.mod, m.E, m.PA, deDegats(rnd)); th += h.cad; if (!ms.some((q) => q.hp > 0)) return { gagne: true, t, reste: hp, blessures }; }
    for (const m of ms) { if (m.hp <= 0 || m.t !== next) continue; m.t += m.cad; const db = debordement(ms.filter((q) => q.hp > 0).length); if (d100() > toucherMonstre(m.acc, h.Ag - (blessures ? 10 : 0), -db.toucher)) continue; const dg = degats(m.F, db.degats, h.E, h.PA, deDegats(rnd)); if (dg <= 0) continue; hp -= dg;
      if (hp <= 0) { const g = gravite(d100(), -hp, blessures); blessures++; if (g.debout) hp = 1; else return { gagne: false, t, mort: !!g.mortelle, grav: g.id, blessures }; } } }
  return { gagne: false, t, blessures }; }
const lignes = [];
for (const [hk, cas] of [['apprenti', [['brigand'], ['gobelin', 'gobelin']]], ['debutant', [['brigand'], ['brigand', 'brigand'], ['brigand', 'brigand', 'brigand'], ['gobelin', 'gobelin', 'gobelin'], ['orque'], ['loup', 'loup', 'loup']]], ['aguerri', [['brigand', 'brigand', 'brigand'], ['brigand', 'brigand', 'brigand', 'brigand', 'brigand'], ['orque'], ['orque', 'orque'], ['troll']]], ['veteran', [['brigand', 'brigand', 'brigand'], Array(6).fill('brigand'), Array(9).fill('brigand'), ['orque', 'orque', 'orque'], ['troll'], ['ours']]]]) for (const types of cas) { let w = 0, mort = 0, t = 0, bl = 0; for (let k = 0; k < N; k++) { const r = combat(HEROS[hk], types); if (r.gagne) w++; if (r.mort) mort++; t += r.t; bl += r.blessures; }
    lignes.push({ heros: HEROS[hk].nom, contre: `${types.length} × ${MONSTERS[types[0]].name}`, victoires: Math.round(w / N * 100) + ' %', 'coup mortel': Math.round(mort / N * 100) + ' %', 'durée moyenne': (t / N).toFixed(0) + ' s', 'blessures critiques par combat': (bl / N).toFixed(1) }); }
console.table(lignes);
console.log('Profils :', ['brigand', 'gobelin', 'loup', 'orque', 'ours', 'troll', 'roi_revenant'].map((k) => { const m = monstre(k); return `${m.nom} B${m.B} F${m.F} E${m.E} PA${m.PA}`; }).join(' · '));

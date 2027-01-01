// Entrées d'entraînement des actes ajoutés en V2 : relances (source, précision, lieu, enquête), missions (offre,
// négociation, accord, compte rendu, tiers), initiative des PNJ et sujet « politique ». Mêmes champs que entrees.mjs :
// ce sont de vraies réponses du moteur, sur de vrais habitants de la province, avec des situations injectées.
// Le modèle n'est pas réentraîné ici : ces exemples s'ajoutent au corpus pour la prochaine version.
// node tools/parole/entrees-actes.mjs [lieux] [sortie.json] [graine]
const i = (p) => import('../../' + p);
const { DB, registerExtension } = await i('src/registry.js'), { initProvince, resolveZone, zoneOf } = await i('src/province.js'), { initRivers } = await i('src/rivers.js');
const { initPopulations } = await i('src/populations.js'), { actualiserEconomie, economieState } = await i('src/economie-province.js');
const D = await i('src/dialogues.js'), { makeDialogueContext, advanceProvinceNews } = await i('src/dialogue-province.js');
const So = await i('src/dialogue-influence.js'), { HEROES, ITEMS } = await i('src/data.js'), equipement = { arme: (ch) => ITEMS[ch.equip?.weapon] || null, armure: (ch) => ITEMS[ch.equip?.armor] || null };
const Mi = await i('src/dialogue-missions.js'), { initiativeDe } = await i('src/pnj-initiative.js'), { contactsOf } = await i('src/dialogue-social.js');
registerExtension((await i('content/base.js')).default); initRivers((await i('content/stirland-rivieres.js')).default); initProvince((await i('content/stirland-localites.js')).default);
const sim = initPopulations(null, { learn: false }); actualiserEconomie(); sim.day0 = 0;
let seed = +(process.argv[4] || 7); const rnd = () => ((seed = Math.imul(seed ^ seed >>> 15, 2246822507) + 0x6d2b79f5 >>> 0) / 4294967296), pick = (a) => a[Math.floor(rnd() * a.length)];
for (const t of economieState().settlements) if (rnd() < .3) { t.foodCoverage = .4 + rnd() * .4; t.shortageDays = 1 + Math.floor(rnd() * 9); }
advanceProvinceNews();
const Q = {
  relance: { source: ['Qui vous l’a dit ?', 'Vous le tenez d’où ?', 'Comment le savez-vous ?'], preciser: ['Pouvez-vous préciser ?', 'C’est-à-dire ?', 'Vous en savez plus ?'], lieu: ['Où exactement ?', 'C’est de quel côté ?'], enqueter: ['Qui d’autre pourrait savoir ?', 'À qui d’autre demander ?'] },
  aide: ['Avez-vous du travail pour nous ?', 'On cherche de l’ouvrage.', 'Besoin d’aide ?', 'Il y a quelque chose à faire, par ici ?'],
  mission: { prix: ['C’est trop peu.', 'Vous pouvez payer davantage ?'], delai: ['Il nous faudrait plus de temps.'], avance: ['Une avance, peut-être ?'], conditions: ['Et si on fait à notre façon ?'], accepter: ['Marché conclu.', 'On s’en charge.'], refuser: ['Non merci.'], compte: ['C’est fait.', 'Nous revenons de là-bas.'] },
  social: { persuader: ['Allons, soyez raisonnable.', 'Réfléchissez : c’est votre intérêt.'], marchander: ['Faisons un prix honnête.', 'À ce prix-là, non.'], intimider: ['Je ne vous le demanderai pas deux fois.', 'Vous feriez mieux de coopérer.'], mentir: ['Nous en avons vu d’autres.', 'Nous venons de la part du bailli.', 'C’est fait.'], corrompre: ['Ceci pourrait vous aider à vous souvenir.'], rassurer: ['N’ayez crainte, cela restera entre nous.', 'Nous ne vous voulons aucun mal.'], engager: ['Vous avez ma parole.', 'Je vous le promets.'], autorite: ['La garde doit s’en occuper.'], accuser: ['Voici la preuve.'], compromis: ['Trouvons un arrangement.'] },
  politique: ['Qui tient le pays ?', 'Qui commande, ici ?', 'Vous avez des rivaux ?', 'On s’entend bien avec les voisins ?'],
};
// banc (5e argument) : lieux réservés et questions de l'audit (audit/questions-banc.json), jamais apprises
const banc = process.argv[5] === 'banc', { lieuxPour } = await import('./reserve.mjs');
if (banc) Object.assign(Q, JSON.parse((await import('node:fs')).readFileSync(new URL('./audit/questions-banc.json', import.meta.url), 'utf8')));
const out = [], push = (npc, m, c, question, r, topic) => { if (r?.text) out.push({ npc: { name: npc.name, title: npc.title, role: npc.role, age: npc.age, race: npc.race, id: npc.id, fonction: npc.fonction, metier: npc.metier, job: npc.job }, memoire: { visits: m.visits, affinity: m.affinity }, ctx: { placeName: c.placeName, festival: c.festival }, question, reponse: { action: r.action || (r.issue === 'echec' ? 'refus' : 'franc'), text: r.text, ...(r.degre ? { acte: topic.replace(/^social_/, ''), degre: r.degre } : {}), ...(r.sansEnjeu ? { acte: r.acte, degre: 'sans_enjeu' } : {}) }, topic }); };
const P = HEROES.map((h) => structuredClone(h)), { etatMissions } = await i('src/missions.js');
const L = lieuxPour(DB.province.list.filter((p) => !p.gate), banc);
for (const p of L.sort(() => rnd() - .5).slice(0, +process.argv[2] || 60)) {
  let N; try { resolveZone(zoneOf(p)); N = (DB.zones[zoneOf(p)]?.npcs || []).filter((n) => n.name); } catch { continue; }
  const flags = {}, st = D.stateOf(flags), day = 2 + Math.floor(rnd() * 6), G = { time: day * 1440 + 11 * 60, zone: { id: zoneOf(p) }, flags };
  const api = { here: () => p, DB, seasonDialogue: () => 'été', weatherDialogue: () => 'beau temps', festival: () => null, nextFestival: () => null };
  // Une situation par lieu : parfois un pillage récent par une vraie bande de la province
  const camp = sim.spots.find((q) => q.kind === 'camp' && q.faction === 'brigands' && q.pop > 0);
  if (camp && rnd() < .5) (sim.defenseLocalites ??= {})[p.id] = { jour: sim.day, raids: 1, repousses: 0, cles: [], faction: 'brigands', auteur: camp.id, dernierPillage: sim.day };
  for (const npc of N.sort(() => rnd() - .5).slice(0, 6)) {
    let c; try { c = makeDialogueContext(G, api, npc, null); } catch { continue; }
    const m = D.begin(st, npc, c).m, monde = Mi.mondeMissions({ jour: c.day, sim, econ: economieState(), flags });
    // Relances après une vraie réponse
    const topic = pick(['securite', 'commerce', 'rumeurs', 'routes']), r0 = D.answer(st, npc, c, topic);
    const joue = (mission) => { const L = So.choixSociaux(flags, npc, c, monde, P, { mission, equipement }); if (!L.length) return; const e = pick(L); push(npc, m, c, pick(Q.social[e.acte]), So.jouer(flags, npc, c, monde, e, { party: P, d100: 1 + Math.floor(rnd() * 100), bourse: 60, equipement }), 'social_' + e.acte); };
    if (['refus', 'prudent'].includes(r0?.action) && rnd() < .8) joue(null); // insister sur un fait refusé
    for (const k of D.relancesPossibles(m, c.day).slice(0, 2)) push(npc, m, c, pick(Q.relance[k]), D.relance(st, npc, c, k, contactsOf(npc, c.roster || [])), 'relance_' + k);
    // Actes sociaux : d'autres tirages sur une copie de la partie (chaque enjeu ne se tente qu'une fois), pour couvrir les
    // six degrés ; et des intentions tapées sans enjeu, auxquelles le moteur répond qu'il n'y a rien à obtenir.
    for (let k = 0; k < 2; k++) { const f2 = structuredClone(flags), L2 = So.choixSociaux(f2, npc, c, monde, P, { equipement }); if (!L2.length) break; const e2 = pick(L2), r2 = So.jouer(f2, npc, c, monde, e2, { party: P, d100: 1 + Math.floor(rnd() * 100), bourse: 60, equipement }); push(npc, m, c, pick(Q.social[e2.acte]), r2, 'social_' + e2.acte); }
    if (rnd() < .25) { const a = pick(Object.keys(Q.social).filter((x) => x !== 'compromis')), r3 = So.sansEnjeu(structuredClone(flags), npc, c, a); push(npc, m, c, pick(Q.social[a]), r3, 'sansenjeu_' + a); }
    // Initiative
    const ini = initiativeDe(flags, npc, { npc, role: D.profession(npc), m, ctx: c, monde, skill: (t) => D.skillFor(npc, t), bourse: 80 });
    if (ini) push(npc, m, c, '(il vient vers vous)', { action: 'franc', text: '« ' + ini.text + ' »' }, 'initiative_' + ini.type);
    // Missions : offre, négociation, accord, compte rendu trop tôt
    const s = Mi.solliciter(flags, npc, c, monde, { contacts: contactsOf(npc, c.roster || []) });
    if (s) { push(npc, m, c, pick(Q.aide), s, 'mission_offre');
      if (s.mission && rnd() < .6) joue(s.mission); // convaincre, marchander, intimider… avant la négociation
      if (s.mission && etatMissions(flags).offres[s.mission]?.statut === 'proposee') { for (const d of ['prix', 'delai', 'avance'].filter(() => rnd() < .6)) push(npc, m, c, pick(Q.mission[d]), Mi.acteMission(flags, npc, c, monde, s.mission, d), 'mission_' + d);
        const a = rnd() < .7 ? 'accepter' : 'refuser'; push(npc, m, c, pick(Q.mission[a]), Mi.acteMission(flags, npc, c, monde, s.mission, a), 'mission_' + a);
        if (a === 'accepter') push(npc, m, c, pick(Q.mission.compte), Mi.acteMission(flags, npc, c, monde, s.mission, 'compte'), 'mission_compte'); } }
    // Politique
    if (rnd() < .4) { try { const cp = makeDialogueContext(G, api, npc, 'politique'); push(npc, m, cp, pick(Q.politique), D.answer(st, npc, cp, 'politique'), 'politique'); } catch { /* sujet absent pour ce PNJ */ } }
  }
}
(await import('node:fs')).writeFileSync(process.argv[3] || 'entrees-actes.json', JSON.stringify(out));
const by = {}; for (const o of out) by[o.topic] = (by[o.topic] || 0) + 1; console.log(out.length + ' exemples', by, new Set(out.map((o) => o.reponse.text)).size + ' réponses distinctes');

// Le joueur et les convois de l'économie : attaque par des bandes proches, secours, escorte, pillage par la compagnie.
// Rien n'est simulé ici : les opérations sont celles de transport.js sur les convois réels ; les primes et la réputation
// passent par le gestionnaire de missions et le registre politique (dialogue-missions.js : appliquer).
import { economieState, GOODS } from './economie-province.js';
import { populationsState } from './populations.js';
import { attaquerConvoi, secourirConvoi, pillerConvoi, escorterConvoi, REGLES_CONVOI, sortDuConvoi } from './transport.js';
import { etatMissions, proposer, accepter, rendreCompte, avancer, missionsActives } from './missions.js';
import { mondeMissions, appliquer } from './dialogue-missions.js';

const PILLARDS = /brigand|pillard|gobelin|orque|hobgobelin|homme_bete|skaven|squelette|zombie|goule/; /* ceux qui s'en prennent à un convoi ; les bêtes ne pillent pas */
const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
const PRENOMS = ['Albrecht', 'Konrad', 'Dieter', 'Manfred', 'Ruprecht', 'Gerta', 'Hilde', 'Ottilie', 'Wenzel', 'Jost'];
const jourDe = (G) => Math.floor(G.time / 1440);
const jeuDe = (api) => ({ or: (n) => api.gold(n), econ: economieState(), lieuXZ: (id) => { const t = economieState()?.settlements?.find((q) => q.id === id); return t ? { x: t.x / 1000, z: t.z / 1000 } : null; } });
const mondeDe = (G) => mondeMissions({ jour: jourDe(G), sim: populationsState(), econ: economieState(), flags: G.flags });
const ctxDe = (G, lieu) => ({ day: jourDe(G), placeId: lieu?.id || null, placeName: lieu?.name || '' });
const nomLieu = (id) => economieState()?.settlements?.find((t) => t.id === id)?.nom || id;
const prixA = (c) => economieState()?.settlements?.find((t) => t.id === c.to)?.prix?.[c.good] ?? GOODS[c.good].base;
// Le marchand qui mène ce convoi : toujours le même pour un même convoi
export function marchandDuConvoi(id, it) { const fem = hsh(id, 3) < 0.25; return { id: 'cv:' + id, name: PRENOMS[Math.floor(hsh(id, 1) * PRENOMS.length)], title: fem ? 'Marchande' : 'Marchand', role: 'convoyeur', fonction: 'marchand', convoi: id, x: it.x, z: it.z, aisance: 2 }; }

// Chaque seconde : ce qui arrive aux convois en vue. z : la zone ; rend rien (journal et effets appliqués).
let horloge = 0;
export function suivreConvois(z, G, api, log, dt, distTo) { horloge -= dt; if (horloge > 0) return; horloge = 1; const eco = economieState(); if (!eco || z.indoor) return;
  const E = (z.convoisEtat ||= new Map()), vus = [...(z.economicConvoys?.groups?.values() || [])].filter((g) => g.last && g.info), R = REGLES_CONVOI, lieu = G.zone.place;
  for (const g of vus) { const id = g.info.id, x = g.last.x, zz = g.last.z, pres = G.monsters.filter((m) => !m.dying && !m.gone && !m.def.prey && PILLARDS.test(m.type) && Math.hypot(m.x - x, m.z - zz) < 110), dessus = pres.filter((m) => Math.hypot(m.x - x, m.z - zz) < 38); let st = E.get(id);
    for (const m of pres) if (m.state === 'idle' && !m.role) { m.wx = x + (hsh(m.id || m.type, 5) - 0.5) * 8; m.wz = zz + (hsh(m.id || m.type, 6) - 0.5) * 8; m.wt = 3; } /* une bande qui voit un convoi fond dessus */
    if (dessus.length && !st) { st = { debut: G.time, prochain: G.time + R.attaque.tranche, qui: dessus[0].def.name }; E.set(id, st); const r = attaquerConvoi(eco, id, { par: dessus[0].type }); if (r) log(`Un convoi de ${GOODS[g.info.good].nom.toLowerCase()} pour ${g.info.destination} est attaqué ! Déjà ${r.perdu.toFixed(1)} lots perdus.`, 'bad'); }
    else if (dessus.length && st && G.time >= st.prochain) { st.prochain = G.time + R.attaque.tranche; const r = attaquerConvoi(eco, id, { par: dessus[0].type }); if (r) log(`Les pillards vident les chariots : encore ${r.perdu.toFixed(1)} lots perdus.`, 'bad'); }
    else if (st && !G.monsters.some((m) => !m.dying && !m.gone && !m.def.prey && PILLARDS.test(m.type) && Math.hypot(m.x - x, m.z - zz) < 70)) { E.delete(id); const proche = Math.hypot(G.pos.x - x, G.pos.z - zz) < 90;
      if (proche) { const s = secourirConvoi(eco, id, prixA({ to: nomId(eco, id), good: g.info.good })); if (s) { log(`Le convoi est sauvé : ${s.sauve.toFixed(1)} lots repartiront vers ${nomLieu(s.vers)}. Le marchand vous remet ${s.prime} couronnes.`, 'good'); appliquer(G.flags, [{ type: 'or', montant: s.prime, id: 'secours:' + id + ':or' }, { type: 'reputation', niveau: 'village', ref: s.vers, delta: R.secours.reputation, raison: 'a sauvé un convoi attendu', id: 'secours:' + id + ':rep' }, { type: 'reputation', niveau: 'village', ref: s.de, delta: R.secours.reputation / 2, raison: 'a sauvé le convoi d’un marchand du lieu', id: 'secours:' + id + ':rep2' }], jeuDe(api), ctxDe(G, lieu), { id: 'cv:' + id }); } } } }
  for (const id of E.keys()) if (!vus.some((g) => g.info.id === id)) E.delete(id);
  /* escortes en cours : la compagnie compte tant qu'elle marche avec le convoi ; à la livraison, le marchand paie */
  const st = etatMissions(G.flags), actives = missionsActives(st).filter((o) => o.modele === 'escorte_convoi'); if (!actives.length && !Object.values(st.offres).some((o) => o.modele === 'escorte_convoi' && o.statut === 'proposee')) return;
  for (const o of actives) { const id = o.objectif.convoi, g = vus.find((q) => q.info.id === id), avec = !!g && Math.hypot(G.pos.x - g.last.x, G.pos.z - g.last.z) < R.escorte.portee; escorterConvoi(eco, id, avec); if (avec) (G.flags.escortes ||= {})[id] = eco.day;
    const r = rendreCompte(st, o.id, mondeDe(G)); if (r.ok) { log(`Le convoi est arrivé à ${o.objectif.lieuNom} sous votre garde.`, 'good'); appliquer(G.flags, r.effets, jeuDe(api), ctxDe(G, lieu), { id: o.commanditaire.id }); } }
  const eff = avancer(st, mondeDe(G)); if (eff.length) appliquer(G.flags, eff, jeuDe(api), ctxDe(G, lieu), { id: 'cv' }); }
const nomId = (eco, id) => eco.convoys.find((c) => c.id === id)?.to;

// Ce que dit le marchand du convoi, et ce qu'on peut lui proposer
export function noeudConvoi(api, npc, G, log, info) { const eco = economieState(), c = eco?.convoys.find((q) => q.id === npc.convoi && q.status === 'route'); if (!c) return { text: '« Nous voilà arrivés. Plus rien à dire, l’ami. »' };
  const st = etatMissions(G.flags), monde = mondeDe(G), lieu = G.zone.place, ctx = ctxDe(G, lieu), offre = Object.values(st.offres).find((o) => o.modele === 'escorte_convoi' && o.objectif.convoi === c.id), bien = GOODS[c.good].nom.toLowerCase(), retour = () => noeudConvoi(api, npc, G, log, info);
  const etat = (c.haltUntil || 0) > eco.day ? (c.attaque != null && !c.secouru ? 'On nous a attaqués : nous ne repartirons pas avant demain.' : 'Nous sommes arrêtés jusqu’à demain.') : info?.halte ? 'Nous campons ici pour la nuit et repartons à l’aube.' : info?.blocked ? 'La route est fermée.' : 'Nous sommes en route.';
  const text = `« ${Math.round(c.qty)} lots de ${bien}, de ${nomLieu(c.from)} à ${nomLieu(c.to)}. ${c.escort ? c.escort + ' garde' + (c.escort > 1 ? 's' : '') + ' de caravane.' : 'Pas d’escorte.'} ${etat} »`, options = [];
  if (offre?.statut === 'acceptee') options.push({ label: 'Nous marchons avec vous.', go: () => ({ text: `« Tant mieux. Restez en vue des chariots : ${offre.prix} couronnes vous attendent à ${nomLieu(c.to)}. »`, options: retour().options }) });
  else if (!offre || offre.statut === 'proposee') options.push({ label: `Proposer notre escorte jusqu’à ${nomLieu(c.to)}`, go: () => { const o = offre || proposer(st, { npc, role: 'marchand', ctx, monde, skill: () => 1 }); if (!o) return { text: '« La route est sûre, et je n’ai pas de quoi payer des épées pour rien. »', options: retour().options };
      return { text: `« ${o.texte} Je peux offrir ${o.prix} couronnes, payées à l’arrivée. »`, options: [{ label: 'Accepter l’escorte', go: () => { const r = accepter(st, o.id, ctx.day); if (r.ok) { escorterConvoi(eco, c.id, true); (G.flags.escortes ||= {})[c.id] = eco.day; log(`Vous escortez le convoi jusqu’à ${nomLieu(c.to)}.`, 'info'); } return { text: '« Marché conclu. Ne nous quittez pas des yeux. »', options: retour().options }; } }, { label: 'Pas cette fois', go: retour }] }; } });
  options.push({ label: 'Attaquer le convoi…', go: () => ({ text: `(Piller un convoi marchand : ${nomLieu(c.to)} ne recevra pas ce chargement, et cela se saura.)`, options: [{ label: 'Attaquer', go: () => { const p = pillerConvoi(eco, c.id); if (!p) return { text: '' }; const R = REGLES_CONVOI.pillage; let coups = 0; if (p.escorte) for (const q of G.party) if (!q.mort) { const d = Math.round(p.escorte * (2 + hsh(c.id + q.name, 9) * 4)); q.hp = Math.max(1, q.hp - d); coups += d; }
          const or = p.rations ? 0 : Math.round(p.pris * GOODS[p.bien].base * 0.5); if (p.rations) G.food += p.rations; log(`Le convoi est pillé${p.escorte ? ` ; l’escorte s’est défendue (${coups} Blessures dans la compagnie)` : ''}. ${p.rations ? `Vous emportez ${p.rations} rations.` : `Le butin se revendra ${or} couronnes.`}`, 'bad');
          appliquer(G.flags, [...(or ? [{ type: 'or', montant: or, id: 'pillage:' + c.id + ':or' }] : []), { type: 'reputation', niveau: 'village', ref: p.vers, delta: R.reputation, raison: 'a pillé un convoi qu’on attendait', id: 'pillage:' + c.id + ':rep' }, { type: 'reputation', niveau: 'village', ref: p.de, delta: R.reputation, raison: 'a pillé le convoi d’un marchand du lieu', id: 'pillage:' + c.id + ':rep2' }], jeuDe(api), ctx, npc); G.ui.party?.(); return { text: 'Les convoyeurs s’enfuient en abandonnant les chariots.' }; } }, { label: 'Renoncer', go: retour }] }) });
  return { text, options }; }

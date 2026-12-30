// Effectifs : qui compte quoi. Module pur, en lecture seule. Chaque population a UNE source de référence ; ce module
// les rassemble en un tableau et vérifie qu'aucun être n'est compté deux fois. Il ne crée ni ne déplace personne.
//   habitants               → démographie provinciale (économie : settlements[].pop)
//   familles et PNJ nommés  → registres individuels des lieux connus (dynasties)
//   faune sauvage           → gestionnaire écologique (spots « faune » de la province)
//   hordes et campements    → gestionnaire des factions (spots « horde » et « camp »)
//   garnisons, patrouilles, armées → gestionnaire militaire (secteurs, patrouilles détachées, spots « armee »)
//   occupants souterrains   → gestionnaire des factions souterraines (emplacements des galeries et des cités)
const sum = (a) => a.reduce((x, y) => x + y, 0);
export function bilanEffectifs({ province: S = null, dynasties: D = null, localites = [] } = {}) { const B = { jour: S?.day ?? null };
  const eco = S?.economie; B.habitants = { reference: eco ? Math.round(sum(eco.settlements.map((t) => t.pop || 0))) : null, lieux: eco?.settlements.length ?? 0, donneesInitiales: Math.round(sum(localites.map((s) => s.pop || 0))) };
  const lieux = Object.values(D?.lieux || {}), pers = (r) => sum((r.foyers || []).map((f) => (f.membres || []).length)); B.nommes = { lieux: lieux.length, personnes: sum(lieux.map(pers)), enRoute: sum((D?.route || []).map((f) => (f.membres || f.personnes || []).length || 1)), enAttente: sum(Object.values(D?.attente || {}).map((L) => (Array.isArray(L) ? L.length : 0))) };
  const spots = (S?.spots || []).filter((p) => p.pop > 0), par = (kind) => { const o = {}; for (const p of spots) if (p.kind === kind) o[p.faction] = (o[p.faction] || 0) + p.pop; return o; };
  B.faune = { total: sum(spots.filter((p) => p.kind === 'faune').map((p) => p.pop)), zones: spots.filter((p) => p.kind === 'faune').length };
  B.hordes = par('horde'); B.camps = par('camp');
  const pat = (S?.patrols || []); B.militaire = { garnisons: sum((S?.sectors || []).map((q) => q.garrison || 0)), patrouilles: sum(pat.filter((p) => p.detache).map((p) => p.n)), patrouillesAnciennes: sum(pat.filter((p) => !p.detache).map((p) => p.n)), armees: sum(spots.filter((p) => p.kind === 'armee').map((p) => p.pop)), reserve: sum((S?.sectors || []).map((q) => q.reserve || 0)) };
  B.militaire.total = B.militaire.garnisons + B.militaire.patrouilles + B.militaire.armees; /* les patrouilles anciennes sont déjà dans les garnisons */
  const W = S?.guerreSouterraine, sous = {}; for (const r of Object.values(W?.nodes || {})) { const n = (r.slots || []).filter((x) => x !== null).length; if (n) sous[r.owner] = (sous[r.owner] || 0) + n; } B.souterrains = sous;
  B.grandLivre = Object.fromEntries(Object.entries(S?.ledger || {}).map(([f, l]) => [f, l.initial + l.naissances + l.recrutes - l.morts]));
  return B; }
// Les invariants : chaque combattant à un seul endroit, chaque personne nommée à un seul endroit, aucun effectif négatif,
// et le grand livre de chaque faction égal à ce qui existe réellement. Rend la liste des défauts (vide si tout est juste).
export function verifierEffectifs({ province: S = null, dynasties: D = null } = {}) { const E = [];
  if (S) { const reel = {}; for (const p of S.spots || []) { if (!Number.isInteger(p.pop) || p.pop < 0) E.push('effectif invalide ' + p.id); reel[p.faction] = (reel[p.faction] || 0) + p.pop; }
    for (const q of S.sectors || []) { if (!(q.garrison >= 0)) E.push('garnison négative, secteur ' + q.id); reel.empire = (reel.empire || 0) + (q.garrison || 0); }
    const vus = new Set(); for (const pt of S.patrols || []) { if (vus.has(pt.id)) E.push('patrouille en double ' + pt.id); vus.add(pt.id); if (!(pt.n >= 0)) E.push('patrouille négative ' + pt.id); if (pt.detache) reel.empire = (reel.empire || 0) + pt.n; else if (pt.n > (S.sectors[pt.home]?.garrison ?? 0)) E.push(`patrouille ${pt.id} plus nombreuse que sa garnison (${pt.n} > ${S.sectors[pt.home]?.garrison})`); }
    for (const [f, l] of Object.entries(S.ledger || {})) { const du = l.initial + l.naissances + l.recrutes - l.morts; if ((reel[f] || 0) !== du) E.push(`grand livre ${f} : ${reel[f] || 0} présents pour ${du} attendus`); }
    for (const [id, r] of Object.entries(S.guerreSouterraine?.nodes || {})) { const n = (r.slots || []).filter((x) => x !== null).length; if (n && r.owner === 'libre') E.push('occupants sans camp, ' + id); if (!n && r.owner !== 'libre' && !(r.reserve > 0)) E.push('camp sans occupant, ' + id); }
    for (const t of S.economie?.settlements || []) if (!(t.pop >= 0)) E.push('habitants négatifs, ' + t.id);
    if (S.sites) for (const p of S.spots || []) if (p.kind === 'camp' && p.pop > 0 && !Array.isArray(S.sites[p.id])) E.push(`campement ${p.id} (${p.faction}, ${p.pop}) sans emplacement : ses occupants n'existent nulle part`); }
  if (D) { const ou = new Map(), voir = (pid, lieu) => { if (!pid) return; if (ou.has(pid) && ou.get(pid) !== lieu) E.push(`personne ${pid} comptée à ${ou.get(pid)} et à ${lieu}`); ou.set(pid, lieu); };
    for (const [zid, r] of Object.entries(D.lieux || {})) for (const f of r.foyers || []) for (const m of f.membres || []) voir(m.pid || m.id, zid);
    for (const f of D.route || []) for (const m of f.membres || []) voir(m.pid || m.id, 'la route'); }
  return E; }
// Les quatre comptes d'habitants ne sont pas quatre populations : ce sont quatre vues de la même, à des échelles déclarées.
//   réelle        — la population du monde, donnée par l'Atlas (s.pop) ; elle ne change pas
//   agrégée       — la population simulée, à l'échelle du jeu (réelle × echelle au départ), tenue par la démographie
//                   provinciale : c'est LA référence, celle que lisent l'économie et les dialogues
//   échantillonnée — les personnes nommées du registre local : environ une sur trente, 140 au plus par lieu
//   visible       — ceux de l'échantillon que le joueur voit dehors à cet instant
// Rend les totaux, les rapports entre vues et les lieux où elles se contredisent.
export const REGLES_HABITANTS = { parNomme: 30, plafond: 140, plancher: 2 };
export function rapprocherHabitants({ localites = [], economie = null, dynasties = null, echelle = 0.5, visibles = null } = {}) { const R = REGLES_HABITANTS, eco = Object.fromEntries((economie?.settlements || []).map((t) => [t.id, t])), defauts = [], lieux = [];
  let reelle = 0, agregee = 0, depart = 0, echantillon = 0, lieuxNommes = 0;
  for (const s of localites) { const t = eco[s.id]; if (!t) continue; const attendu = Math.max(4, Math.round(s.pop * echelle)), pop0 = t.demo?.pop0 ?? t.pop; reelle += s.pop; agregee += t.pop; depart += pop0;
    if (!t.demo && pop0 !== attendu) defauts.push(`${s.id} : population agrégée ${pop0} pour ${attendu} attendus (réelle ${s.pop} × ${echelle})`); if (t.demo && t.demo.pop0 !== attendu) defauts.push(`${s.id} : population de départ ${t.demo.pop0} pour ${attendu} attendus`);
    const reg = dynasties?.lieux?.['bourg:' + s.id] || dynasties?.lieux?.[s.id]; if (reg) { const n = sum((reg.foyers || []).map((f) => (f.membres || []).length)), quota = Math.min(R.plafond, Math.max(R.plancher, Math.round(pop0 / R.parNomme))); echantillon += n; lieuxNommes++; lieux.push({ id: s.id, reelle: s.pop, agregee: Math.round(t.pop), echantillon: n, quota });
      if (n > t.pop + 1 && n > quota * 2) defauts.push(`${s.id} : ${n} personnes nommées pour ${Math.round(t.pop)} habitants simulés`); } }
  if (visibles && visibles.nommes > visibles.echantillon) defauts.push(`${visibles.lieu} : ${visibles.nommes} habitants nommés visibles pour ${visibles.echantillon} au registre`);
  return { reelle, agregee: Math.round(agregee), agregeeAuDepart: depart, echelle, echantillon, lieuxNommes, visible: visibles, rapports: { agregeeSurReelle: reelle ? +(depart / reelle).toFixed(3) : null, evolution: depart ? +(agregee / depart).toFixed(3) : null }, lieux, defauts }; }
// Ce qui a changé entre deux bilans : pour comparer avant et après une consolidation, ou d'un jour à l'autre
export function ecartEffectifs(a, b) { const out = {}, plat = (o, pre = '') => Object.entries(o || {}).flatMap(([k, v]) => (v && typeof v === 'object' ? plat(v, pre + k + '.') : [[pre + k, v]])), A = Object.fromEntries(plat(a)), Bb = Object.fromEntries(plat(b)); for (const k of new Set([...Object.keys(A), ...Object.keys(Bb)])) if (A[k] !== Bb[k] && k !== 'jour') out[k] = [A[k] ?? 0, Bb[k] ?? 0]; return out; }

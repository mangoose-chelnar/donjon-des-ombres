// Les habitants : chacun a un métier, une maison, un lieu de travail et une journée réglée par l'heure.
// La journée varie avec la saison (on travaille plus tard l'été), le jour de la semaine (marché le Marktag,
// office et repos le Festag), le temps qu'il fait (sous la pluie, ceux du dehors restent à l'abri) et les
// événements (la nuit et sous alerte, chacun rentre et le guet tient les portes). Les trajets suivent les rues.
// Seuls les habitants proches de la compagnie marchent vraiment ; les autres sont replacés d'un coup.
import { seasonOf, dateOf, doy, doyOf, YEAR, WEEK } from './calendar.js';
import { createActor } from './models.js';
export { WEEK };

export const dayName = (time) => dateOf(time).label;
// Métiers : où l'on travaille. champs, bois (hors du bourg), eau (puits), atelier (chez soi), marche (étals), garde, mendiant
export const JOBS = {
  Fermier: 'champs', 'Bergère': 'champs', Journalier: 'champs', Vigneron: 'champs', 'Maraîchère': 'champs',
  'Bûcheron': 'bois', Charretier: 'bois', Charbonnier: 'bois', Carrier: 'bois', Mineur: 'bois', Batelier: 'bois', 'Pêcheur': 'bois', Colporteur: 'bois',
  'Lavandière': 'eau', "Porteuse d'eau": 'eau',
  Tisserande: 'atelier', Apprenti: 'atelier', Servante: 'atelier', Cordonnier: 'atelier', Tailleur: 'atelier', Potier: 'atelier', Scribe: 'atelier',
  Marchande: 'marche', Fripier: 'marche', 'Boulangère': 'marche',
  Garde: 'garde', Milicien: 'garde', Mendiant: 'mendiant', Palefrenier: 'ecurie', Postillon: 'ecurie',
};
// Métiers d'un lieu, selon sa taille, son rôle et sa ressource (les plus fréquents sont répétés)
export function jobsFor(town, role, res) {
  const land = ['Fermier', 'Fermier', 'Journalier', 'Bergère', res === 'grain' ? 'Maraîchère' : 'Vigneron'], wood = res === 'bois' ? ['Bûcheron', 'Bûcheron', 'Charbonnier'] : res === 'pierre' ? ['Carrier', 'Carrier'] : res === 'minerai' ? ['Mineur', 'Mineur'] : res === 'tourbe' ? ['Pêcheur'] : ['Bûcheron'];
  const craft = ['Tisserande', 'Cordonnier', 'Tailleur', 'Potier', 'Apprenti', 'Servante'], street = ['Marchande', 'Fripier', 'Boulangère', "Porteuse d'eau", 'Lavandière', 'Charretier', 'Colporteur'];
  if (town) return [...craft, ...craft, ...street, ...street, 'Garde', 'Garde', 'Milicien', 'Mendiant', 'Scribe', 'Journalier', ...(role === 'fluvial' ? ['Batelier', 'Batelier', 'Pêcheur'] : []), ...(role === 'artisan' ? wood : [])];
  return [...land, ...land, ...wood, 'Lavandière', 'Charretier', 'Tisserande', ...(role === 'agricole' ? land : []), ...(role === 'artisan' ? [...wood, ...wood] : []), ...(role === 'fluvial' ? ['Batelier', 'Pêcheur', 'Pêcheur'] : []), ...(role === 'carrefour' ? ['Colporteur', 'Charretier', 'Marchande'] : [])];
}

// ---------------------------------------------------------------------------
// Fêtes. Les six jours intercalaires du calendrier impérial et la fête de Sigmar tombent aux mêmes jours partout ;
// chaque lieu a en plus sa fête patronale, et les carrefours marchands leur foire annuelle de deux jours.
// kind : 'joie' (on festoie sur la place), 'foire' (marché grossi), 'crainte' (on se terre dès le soir, lunes pleines).
// ---------------------------------------------------------------------------
export const yearDay = doy;
export const FEASTS = [
  { day: doyOf('Hexenstag'), id: 'hexenstag', name: 'Hexenstag', kind: 'crainte', text: "la nuit des sorcières, premier jour de l'an : les morts marchent, on se terre chez soi" },
  { day: doyOf('Mitterfruhl'), id: 'mitterfruhl', name: 'Mitterfruhl', kind: 'joie', text: "l'équinoxe de printemps : on bénit les semailles, on danse sur la place" },
  { day: doyOf('Sigmarzeit', 18), id: 'sigmar', name: 'Fête de Sigmar', kind: 'joie', fire: true, text: "le premier jour de l'été de Sigmar : processions, serments et grands feux en l'honneur du dieu-empereur" },
  { day: doyOf('Sonnstill'), id: 'sonnstill', name: 'Sonnstill', kind: 'joie', fire: true, text: "le solstice d'été : le plus long jour, feux de joie et tonneaux percés" },
  { day: doyOf('Geheimnistag'), id: 'geheimnistag', name: 'Geheimnistag', kind: 'crainte', text: 'le jour du mystère : les deux lunes sont pleines, nul ne sort après le coucher du soleil' },
  { day: doyOf('Mittherbst'), id: 'mittherbst', name: 'Mittherbst', kind: 'joie', fire: true, text: "l'équinoxe d'automne : on fête la récolte rentrée, on boit le vin nouveau" },
  { day: doyOf('Mondstille'), id: 'mondstille', name: 'Mondstille', kind: 'joie', fire: true, text: "le solstice d'hiver : on allume de grands feux contre la plus longue nuit" },
];
const SAINTS = ['sainte Hildegarde', 'saint Ottokar', 'sainte Walburge', 'saint Emmeran', 'sainte Gudule', 'saint Rupert', 'sainte Odile', 'saint Wendel', 'sainte Kunigonde', 'saint Leonhard'];
// La fête du jour en ce lieu, ou null. place : { id, name } · role : rôle économique du bourg
export function festival(time, place, role) {
  const d = yearDay(time), common = FEASTS.find((f) => f.day === d);
  if (common) return common;
  if (!place?.id) return null;
  const free = (x) => { while (FEASTS.some((f) => Math.abs(f.day - x) < 2)) x = (x + 3) % YEAR; return x; };
  const pd = free(Math.floor(hsh(place.id, 71) * YEAR));
  if (d === pd) { const st = SAINTS[Math.floor(hsh(place.id, 72) * SAINTS.length)]; return { id: 'patron', name: `Fête de ${st}`, kind: 'joie', text: `la fête patronale de ${place.name || 'ce lieu'} : procession de ${st}, puis banquet sur la place` }; }
  if (role === 'carrefour' || role === 'capitale') { const fd = free((pd + 120 + Math.floor(hsh(place.id, 73) * 160)) % YEAR); if (d === fd || d === (fd + 1) % YEAR) return { id: 'foire', name: `Foire de ${place.name || 'la ville'}`, kind: 'foire', text: 'la grande foire annuelle : marchands et bateleurs sont venus de toute la province' }; }
  return null;
}
// Jours qui restent avant la prochaine fête en ce lieu (pour l'annoncer)
export function nextFestival(time, place, role) { for (let k = 1; k <= 60; k++) { const f = festival(time + k * 1440, place, role); if (f) return { in: k, ...f }; } return null; }

const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
const HOURS = { 'été': [5.5, 19.5], automne: [6.5, 18], hiver: [8, 16], printemps: [6, 18.5] }; // la journée de travail suit le soleil

// Ce que fait un habitant à cette heure. ctx : { time, weather (type), alert }. Renvoie { at, inside, label }.
export function activity(n, ctx) {
  const day = Math.floor(ctx.time / 1440), date = dateOf(ctx.time), hour = (ctx.time / 60) % 24, h = hour + (hsh(n.id, 1) - 0.5) * 1.2, kind = JOBS[n.title] || 'atelier', guard = kind === 'garde';
  const u = (k) => hsh(n.id, day * 31 + k), wd = date.wd, season = ctx.season || seasonOf(ctx.time), [w0, w1] = HOURS[season], out = ['champs', 'bois', 'eau', 'marche', 'mendiant'].includes(kind);
  const bad = ['pluie', 'orage', 'neige'].includes(ctx.weather);
  if (ctx.alert) return guard ? { at: 'gate', label: 'tient la porte, en armes' } : { at: 'home', inside: true, label: "s'est barricadé chez lui" };
  const F = ctx.fest;
  if (F && F.kind === 'crainte') { // jour de crainte : travail écourté, tout le monde terré dès la fin d'après-midi
    if (h >= 16.5 || h < w0) return guard ? { at: 'gate', label: 'veille, la main sur son arme' } : { at: 'home', inside: true, label: `prie derrière ses volets clos (${F.name})` };
    if (h >= 14 && !guard) return { at: 'temple', label: `demande la protection de Sigmar (${F.name})` };
  }
  if (F && F.kind === 'joie' && h >= w0 - 0.7 && h < 23.3) { // jour de fête : office, puis banquet et danse sur la place, feux le soir
    if (guard) return h >= 11 ? { at: 'plaza', label: 'veille sur la fête, une chope à la main' } : { at: 'gate', label: 'garde la porte' };
    if (h < 9) return { at: 'home', label: 'met ses habits de fête' };
    if (h < 11) return { at: 'temple', label: `à l'office de ${F.name}` };
    const e = u(20 + Math.floor(h / 3));
    return e < 0.62 ? { at: 'plaza', label: h >= 19 ? (F.fire ? 'danse autour du feu' : 'danse sur la place') : 'banquette sur la place' } : e < 0.82 ? { at: 'tavern', inside: e < 0.72, label: "trinque à l'auberge" } : { at: 'home', label: 'reçoit ses voisins devant sa porte' };
  }
  if (F && F.kind === 'foire' && !guard && h >= 8 && h < 19 && u(21 + Math.floor(h / 3)) < (kind === 'marche' ? 1 : 0.6)) return { at: 'plaza', label: kind === 'marche' ? 'tient son étal à la foire' : kind === 'champs' ? 'vend ses bêtes à la foire' : 'court la foire' };
  if (h < w0 - 0.7 || h >= 21.6) { // la nuit
    if (guard) return u(1) < 0.5 ? { at: 'gate', label: 'monte la garde à la porte' } : { at: 'plaza', label: 'fait sa ronde de nuit' };
    if (h >= 21.6 && h < 23.3 && u(2) < 0.12) return { at: 'tavern', inside: true, label: "s'attarde à l'auberge" };
    return { at: 'home', inside: true, label: 'dort' };
  }
  if (h < w0) return { at: 'home', label: 'se prépare devant sa porte' };
  if (guard) return wd === 2 && h < 13 ? { at: 'plaza', label: 'surveille le marché' } : u(3 + Math.floor(h / 3)) < 0.6 ? { at: 'gate', label: 'garde la porte' } : { at: 'plaza', label: 'fait sa ronde' };
  if (wd === 7) { // Festag : office le matin, repos ensuite
    if (h >= 7.5 && h < 10) return { at: 'temple', label: "à l'office du Festag" };
    if (h < 18) return bad || u(4) < 0.3 ? { at: 'home', inside: true, label: 'se repose chez lui' } : u(4) < 0.65 ? { at: 'plaza', label: 'flâne sur la place' } : { at: 'tavern', inside: u(5) < 0.6, label: "boit à l'auberge" };
  }
  if (h >= 12 && h < 13) return u(6) < 0.25 ? { at: 'tavern', inside: true, label: "dîne à l'auberge" } : { at: 'home', inside: true, label: 'dîne chez lui' };
  if (h < w1) { // heures de travail
    if (wd === 2 && h < 13 && kind !== 'marche' && u(7) < (kind === 'champs' ? 0.45 : 0.3)) return { at: 'plaza', label: kind === 'champs' ? 'vend ses produits au marché' : 'fait son marché' };
    if (bad && out && u(8) < 0.65) return u(9) < 0.3 ? { at: 'tavern', inside: true, label: "attend à l'auberge que le temps se lève" } : { at: 'home', inside: true, label: "reste à l'abri" };
    if (season === 'hiver' && kind === 'champs' && u(10) < 0.5) return { at: 'home', inside: u(11) < 0.6, label: 'répare ses outils' };
    if (kind === 'champs') return { at: 'field', label: season === 'automne' ? 'rentre la récolte' : season === 'printemps' ? 'laboure et sème' : season === 'été' ? 'fauche et sarcle' : 'cure les fossés' };
    if (kind === 'bois') return { at: 'away', inside: true, label: 'parti pour la journée' };
    if (kind === 'eau') return { at: 'well', label: n.title === 'Lavandière' ? 'bat le linge' : "porte l'eau" };
    if (kind === 'marche') return { at: 'plaza', label: 'tient son étal' };
    if (kind === 'ecurie') return { at: 'stable', label: n.title === 'Postillon' ? 'attelle la diligence' : 'panse les chevaux du relais' };
    if (kind === 'mendiant') return { at: u(12) < 0.5 ? 'temple' : 'plaza', label: "demande l'aumône" };
    return { at: 'home', inside: u(13 + Math.floor(h / 2)) < 0.7, label: "travaille à l'atelier" };
  }
  // le soir
  if (h >= 20.8) return { at: 'home', label: 'rentre chez lui' };
  const e = u(14);
  if (bad) return e < 0.4 ? { at: 'tavern', inside: true, label: "boit à l'auberge" } : { at: 'home', inside: true, label: 'veille au coin du feu' };
  return e < 0.3 ? { at: 'tavern', inside: e < 0.2, label: "boit à l'auberge" } : e < 0.55 ? { at: 'plaza', label: 'cause sur la place' } : e < 0.75 ? { at: 'home', label: 'prend le frais devant sa porte' } : { at: 'home', inside: true, label: 'soupe chez lui' };
}

// Réseau des rues d'un lieu, pour les trajets : nœuds aux extrémités des tronçons, liés entre eux quand ils se touchent
function graphOf(cfg) {
  const nodes = [], idx = new Map(), key = (x, z) => Math.round(x / 2.5) + ',' + Math.round(z / 2.5);
  const node = (p) => { const k = key(p[0], p[1]); if (!idx.has(k)) { idx.set(k, nodes.length); nodes.push({ x: p[0], z: p[1], e: [] }); } return idx.get(k); };
  const link = (a, b) => { if (a === b) return; const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); nodes[a].e.push([b, d]); nodes[b].e.push([a, d]); };
  for (const s of cfg.streets || []) if (!s.wall) link(node(s.a), node(s.b));
  for (const q of cfg.paths || []) for (let i = 1; i < q.length; i++) link(node(q[i - 1]), node(q[i]));
  const cell = new Map(), ck = (x, z) => Math.floor(x / 7) + ',' + Math.floor(z / 7);
  nodes.forEach((n, i) => { const k = ck(n.x, n.z); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); });
  const near = (x, z, r, fn) => { const cx = Math.floor(x / 7), cz = Math.floor(z / 7), m = Math.ceil(r / 7); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (const k of cell.get((cx + i) + ',' + (cz + j)) || []) fn(k); };
  nodes.forEach((n, i) => near(n.x, n.z, 6, (j) => { if (j > i && Math.hypot(n.x - nodes[j].x, n.z - nodes[j].z) < 6 && !n.e.some((e) => e[0] === j)) link(i, j); })); // carrefours
  const closest = (x, z) => { let best = -1, bd = 1e9; for (const r of [14, 40, 120]) { near(x, z, r, (k) => { const d = Math.hypot(nodes[k].x - x, nodes[k].z - z); if (d < bd) { bd = d; best = k; } }); if (best >= 0) break; } return best; };
  return { nodes, closest };
}
// Trajet de (x0,z0) à (x1,z1) par les rues : liste de points à suivre
function route(g, x0, z0, x1, z1) {
  const a = g.closest(x0, z0), b = g.closest(x1, z1);
  if (a < 0 || b < 0 || Math.hypot(x1 - x0, z1 - z0) < 14) return [[x1, z1]];
  const N = g.nodes.length, dist = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [[0, a]]; dist[a] = 0;
  while (heap.length) { // file de priorité simple (tas binaire)
    const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let m = k; const l = 2 * k + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } }
    const [d, i] = top; if (done[i]) continue; done[i] = 1; if (i === b) break;
    for (const [j, w] of g.nodes[i].e) if (d + w < dist[j]) { dist[j] = d + w; prev[j] = i; heap.push([d + w, j]); let k = heap.length - 1; while (k > 0) { const up = (k - 1) >> 1; if (heap[up][0] <= heap[k][0]) break; [heap[up], heap[k]] = [heap[k], heap[up]]; k = up; } }
  }
  if (dist[b] >= 1e9) return [[x1, z1]];
  const pts = [[x1, z1]]; for (let i = b; i >= 0; i = prev[i]) pts.push([g.nodes[i].x, g.nodes[i].z]);
  return pts.reverse();
}

// Où se trouve un lieu d'activité pour cet habitant
function spotOf(n, at, z) {
  const cfg = z.cfg, j = (k, r) => (hsh(n.id, k) - 0.5) * 2 * r, P = z.people;
  const front = (b, d = 2.2) => { const fx = b.rot != null ? Math.sin(b.rot) : { e: 1, w: -1 }[b.door] || 0, fz = b.rot != null ? Math.cos(b.rot) : { s: 1, n: -1 }[b.door] || 0, dd = (b.rot != null ? b.d : fx ? b.w : b.d) / 2; return { x: b.x + fx * (dd + d) + j(21, 2.2) * fz, z: b.z + fz * (dd + d) - j(21, 2.2) * fx }; };
  const nearestB = (list) => list.slice().sort((a, b) => Math.hypot(a.x - n.home.x, a.z - n.home.z) - Math.hypot(b.x - n.home.x, b.z - n.home.z))[0];
  const plaza = () => { const p = cfg.plaza || { x: 0, z: 0, r: 8 }, a = hsh(n.id, 22) * 6.283, r = 2.5 + hsh(n.id, 23) * Math.max(1, p.r - 3.5); return { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; };
  if (at === 'home') return { x: n.home.x + j(24, 0.8), z: n.home.z + j(25, 0.8) };
  if (at === 'tavern') { const b = nearestB(P.taverns); return b ? front(b) : plaza(); }
  if (at === 'stable') { const b = nearestB(P.stables); return b ? front(b, 2.8) : plaza(); }
  if (at === 'temple') { const b = nearestB(P.temples); return b ? front(b, 3.5) : plaza(); }
  if (at === 'well') { const w = P.well; return w ? { x: w.x + Math.cos(hsh(n.id, 26) * 6.283) * 2.4, z: w.z + Math.sin(hsh(n.id, 26) * 6.283) * 2.4 } : plaza(); }
  if (at === 'gate') { const gs = (z.gates || []).filter((q) => q.main); if (!gs.length) return plaza(); const q = gs[Math.floor(hsh(n.id, 27) * gs.length)], l = Math.hypot(q.x, q.z) || 1, s = hsh(n.id, 28) < 0.5 ? -1 : 1; return { x: q.x - q.x / l * 3.5 - q.z / l * s * 1.6, z: q.z - q.z / l * 3.5 + q.x / l * s * 1.6 }; }
  if (at === 'field') { const f = P.fields.length ? P.fields.slice().sort((a, b) => Math.hypot(a.x - n.home.x, a.z - n.home.z) - Math.hypot(b.x - n.home.x, b.z - n.home.z))[Math.floor(hsh(n.id, 29) * Math.min(3, P.fields.length))] : null; return f ? { x: f.x + j(30, f.hw * 0.7), z: f.z + j(31, f.hd * 0.7) } : { x: n.home.x + j(30, 6), z: n.home.z + j(31, 6) }; }
  if (at === 'away') { const r = z.roadsOut?.length ? z.roadsOut[Math.floor(hsh(n.id, 32) * z.roadsOut.length)] : null; if (!r) return { x: n.home.x, z: n.home.z }; const l = Math.hypot(r.x, r.z) || 1, d = Math.min(l, (cfg.built || 60) + 6); return { x: r.x / l * d, z: r.z / l * d }; }
  return plaza();
}

// À appeler à chaque image. ctx : { time, season, weather, alert, pos (compagnie), dt, light }
export function updatePeople(z, ctx) {
  if (z.indoor || !z.npcs?.length) return;
  if (!z.people) { // préparation du lieu
    const cfg = z.cfg, B = cfg.buildings || [];
    z.people = { graph: graphOf(cfg), cursor: 0, last: ctx.time, taverns: B.filter((b) => b.use === 'tavern'), stables: B.filter((b) => b.use === 'stable' && !b.dep), temples: B.filter((b) => b.kind === 'temple'), well: B.find((b) => b.kind === 'well') || null,
      fields: [...(cfg.yards || []).filter((y) => ['potager', 'enclos', 'verger'].includes(y.kind)), ...(cfg.fields || []).map((f) => ({ x: f.x, z: f.z, hw: f.w / 2, hd: f.d / 2 }))],
      list: z.npcs.filter((n) => n.home && n.role === 'villager') };
    for (const n of z.people.list) n.fresh = true;
  }
  const P = z.people, jump = Math.abs(ctx.time - P.last) > 20; P.last = ctx.time; // un saut dans le temps (repos, voyage) : tout le monde est replacé
  const L = P.list, per = Math.min(L.length, 24); let plans = 0;
  for (let k = 0; k < (jump ? L.length : per); k++) { // chacun reconsidère ce qu'il fait, à tour de rôle
    const n = L[P.cursor = (P.cursor + 1) % L.length], a = activity(n, ctx), key = a.at + (a.inside ? '!' : '');
    n.doing = a.label; if (n.it) n.it.label = `Parler à ${n.name} (${n.title.toLowerCase()}, ${a.label})`;
    if (key === n.goalKey && !n.fresh && !jump) continue;
    const s = spotOf(n, a.at, z), far = Math.hypot(n.x - ctx.pos.x, n.z - ctx.pos.z) > 150 && Math.hypot(s.x - ctx.pos.x, s.z - ctx.pos.z) > 150;
    if (!(n.fresh || jump || far) && plans >= 3) continue; // trop de trajets à calculer d'un coup : il y repensera au prochain tour, sans jamais sauter d'un lieu à l'autre sous nos yeux
    n.goalKey = key; n.goal = s; n.goInside = !!a.inside;
    if (n.fresh || jump || far) { n.fresh = false; n.x = s.x; n.z = s.z; n.path = null; n.inside = n.goInside; place(n, z); }
    else { plans++; n.path = route(P.graph, n.x, n.z, s.x, s.z); n.inside = false; n.walking = true; n.actor.pose('walk'); }
  }
  // Sous les yeux de la compagnie, chacun marche à son pas. Hors de vue (derrière elle, ou trop loin), celui qui est en
  // retard sur son emploi du temps presse le pas, peu à peu : ×1,1, ×1,5… jusqu'à ×3, tant qu'il n'est pas arrivé. Dès
  // qu'on le voit de nouveau, il reprend vite une allure normale.
  const fx = ctx.yaw == null ? 0 : -Math.sin(ctx.yaw), fz = ctx.yaw == null ? 0 : -Math.cos(ctx.yaw);
  for (const n of L) { // déplacements et affichage
    const dx = n.x - ctx.pos.x, dz = n.z - ctx.pos.z, d = Math.hypot(dx, dz);
    const seen = !n.inside && d < 230 && (ctx.all || ctx.yaw == null || d < 12 || (dx * fx + dz * fz) / (d || 1) > 0.42); // dans le champ de vue (un peu plus large que l'écran)
    n.haste = n.path ? (seen ? Math.max(1, (n.haste || 1) - ctx.dt * 2.5) : Math.min(3, Math.max(1.1, (n.haste || 1) + ctx.dt * 0.45))) : 1;
    if (n.path) {
      let step = 2.1 * ctx.dt * (0.85 + hsh(n.id, 40) * 0.3) * n.haste;
      while (step > 0 && n.path.length) { const [tx, tz] = n.path[0], l = Math.hypot(tx - n.x, tz - n.z); if (l <= step) { n.x = tx; n.z = tz; step -= l; n.path.shift(); } else { n.x += (tx - n.x) / l * step; n.z += (tz - n.z) / l * step; n.yaw = Math.atan2(tx - n.x, tz - n.z); step = 0; } }
      if (!n.path.length) { n.path = null; n.walking = false; n.inside = n.goInside; n.actor.pose('idle'); }
      place(n, z);
    }
    const vis = !n.inside && d < 230; n.actor.obj.visible = vis; if (n.it) n.it.hidden = !vis;
    if (vis && d < 110) { if (!n.path && d < 8) n.actor.face(Math.atan2(ctx.pos.x - n.x, ctx.pos.z - n.z)); else if (n.path) n.actor.face(n.yaw || 0); n.actor.update(ctx.dt, ctx.light, false); }
  }
}
function place(n, z) { n.actor.obj.position.set(n.x, z.heightAt(n.x, n.z), n.z); if (n.it) { n.it.x = n.x; n.it.z = n.z; } }

// ---------------------------------------------------------------------------
// La vie sur les routes. Autour de la compagnie, des voyageurs vont d'un lieu à l'autre : paysans, colporteurs,
// pèlerins, marchands, patrouilles. Chacun suit sa route, dit d'où il vient, où il va et ce qu'il transporte ;
// plus la voie est importante, plus on y croise de monde. Personne ne voyage de nuit, sous l'orage ou sous alerte.
// ---------------------------------------------------------------------------
const WAYFARERS = [
  { title: 'Paysan', min: 0, art: (t) => ({ kind: 'model', model: 'rogue_hooded', tint: t }), does: (a, b, p) => `porte ${p} de ${a} au marché de ${b}` },
  { title: 'Colporteur', min: 0, art: (t) => ({ kind: 'model', model: 'mage', hide: ['Mage_Hat'], tint: t }), does: (a, b) => `va de porte en porte, de ${a} à ${b}, sa balle sur le dos` },
  { title: 'Pèlerin', min: 1, art: () => ({ kind: 'model', model: 'mage', hide: ['Mage_Hat'], tint: '#d8d0c0' }), does: (a, b) => `marche de ${a} vers le sanctuaire de ${b}` },
  { title: 'Marchand', min: 2, art: (t) => ({ kind: 'model', model: 'barbarian', tint: t }), does: (a, b, p) => `mène ${p} de ${a} à ${b}` },
  { title: 'Patrouilleur', min: 2, art: () => ({ kind: 'model', model: 'sd_patrouilleur', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } }), does: (a, b) => `patrouille la route entre ${a} et ${b}` },
];
const NAMES = ['Anselm', 'Berta', 'Conrad', 'Dietlinde', 'Emmerich', 'Frida', 'Gunther', 'Hedwig', 'Ignaz', 'Jutta', 'Karl', 'Lene', 'Matthias', 'Notburga', 'Oswin', 'Petra'];
export function updateTravellers(z, ctx) {
  if (z.indoor || !z.roadSegs?.length) return;
  const T = (z.travellers = z.travellers || { list: [], t: 0, n: 0 }), hour = (ctx.time / 60) % 24, quiet = hour < 6 || hour > 20 || ctx.alert || ctx.weather === 'orage';
  T.t -= ctx.dt;
  if (T.t <= 0 && T.list.length < 7 && !quiet) { // un voyageur de plus, sur une voie des environs, hors de vue rapprochée
    T.t = 3 + Math.random() * 4;
    const built = (z.cfg.built || 60) + 15, cand = z.roadSegs.filter((s) => { const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, d = Math.hypot(mx - ctx.pos.x, mz - ctx.pos.z); return d > 80 && d < 250 && Math.hypot(mx, mz) > built && Math.random() < 0.2 + 0.2 * s.rank; });
    const s = cand[Math.floor(Math.random() * cand.length)];
    if (s) {
      const segs = z.roadSegs.filter((q) => q.e === s.e), i = segs.indexOf(s), dir = Math.random() < 0.5 ? 1 : -1, from = dir > 0 ? s.e.a : s.e.b, to = dir > 0 ? s.e.b : s.e.a;
      const kinds = WAYFARERS.filter((k) => k.min <= s.rank && (!ctx.simulatedTrade || k.title !== 'Marchand')), k = kinds[Math.floor(Math.random() * kinds.length)], tint = ['#a08a60', '#8a9a80', '#b09080', '#7c6a58'][T.n % 4];
      const n = { id: `${z.id}:route${T.n++}`, name: NAMES[Math.floor(Math.random() * NAMES.length)], title: k.title, role: 'traveller', travelFrom: from.id, travelTo: to.id, doing: k.does(from.name, to.name, ctx.produce(from)), state: s.state, x: dir > 0 ? s.ax : s.bx, z: dir > 0 ? s.az : s.bz, segs, i, dir, side: (Math.random() - 0.5) * s.w * 0.5 };
      n.actor = createActor(k.art(tint), 1.85, 'npc:' + n.id); n.sprite = n.actor.obj; n.actor.pose('walk'); z.group.add(n.actor.obj);
      n.it = { kind: 'npc', npc: n.id, x: n.x, z: n.z, r: 3.6, label: `Parler à ${n.name} (${k.title.toLowerCase()} de passage)` };
      z.npcs.push(n); z.interactables.push(n.it); T.list.push(n);
    }
  }
  for (const n of [...T.list]) {
    const s = n.segs[n.i], tx = n.dir > 0 ? s.bx : s.ax, tz = n.dir > 0 ? s.bz : s.az, l = Math.hypot(tx - n.x, tz - n.z), d = Math.hypot(n.x - ctx.pos.x, n.z - ctx.pos.z), talk = d < 4.5;
    if (!talk) { const step = 1.9 * ctx.dt; if (l <= step) { n.x = tx; n.z = tz; n.i += n.dir; } else { n.x += (tx - n.x) / l * step; n.z += (tz - n.z) / l * step; } }
    if (talk !== n.stopped) { n.stopped = talk; n.actor.pose(talk ? 'idle' : 'walk'); }
    const gone = n.i < 0 || n.i >= n.segs.length || d > 330 || (quiet && d > 120);
    if (gone) { z.group.remove(n.actor.obj); T.list.splice(T.list.indexOf(n), 1); z.npcs.splice(z.npcs.indexOf(n), 1); z.interactables.splice(z.interactables.indexOf(n.it), 1); continue; }
    const ox = -(tz - n.z) / (l || 1) * n.side, oz = (tx - n.x) / (l || 1) * n.side;
    n.actor.obj.position.set(n.x + ox, z.heightAt(n.x + ox, n.z + oz), n.z + oz); n.it.x = n.x + ox; n.it.z = n.z + oz;
    n.actor.face(talk ? Math.atan2(ctx.pos.x - n.x, ctx.pos.z - n.z) : Math.atan2(tx - n.x, tz - n.z));
    if (d < 120) n.actor.update(ctx.dt, ctx.light, false);
  }
}

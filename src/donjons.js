import { modulesFamille } from './souterrains-recettes.js';
// Générateur de donjons. À partir d'un type, d'une graine et d'une profondeur, il produit le plan d'un niveau sous la
// forme que bâtit déjà buildDungeon (src/world.js) : une grille de caractères, plus l'habillage, les occupants, le décor
// et les coffres. Tout est déterministe : la même graine redonne le même donjon, si bien que les morts, les portes
// ouvertes et les coffres vidés (gardés par case dans la sauvegarde) restent justes d'une visite à l'autre.
//
//   '#' roche · '.' sol · 'D' porte · 'T' torchère · 'C' coffre · '<' sortie vers la surface
//   '+' escalier vers le niveau du dessus · '-' escalier vers le niveau du dessous · lettres : occupants (letters)
//
// Quatre tracés : salles (pièces reliées par des couloirs), galeries (boyaux de mine et chambres d'abattage), grotte
// (automate cellulaire), canaux (réseau maillé d'égouts). Six types les habillent.

export const alea = (seed) => { let n = seed >>> 0; return () => { n = (n + 0x6d2b79f5) >>> 0; let t = n; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const graine = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// look : [texture, répétition, couleur] pour murs, sol, plafond ; wallH : hauteur sous plafond ; torch : couleur des feux
// monstres : [type, poids, profondeur minimale] ; chef : au fond du dernier niveau
export const DONJONS = {
  crypte: { nom: 'Crypte', trace: 'salles', taille: [30, 20], look: { wall: ['stone', 2, 0xb8b0a8], floor: ['flag', 1, 0xa8a098], ceil: ['rock', 1, 0x807870] }, wallH: 4.4, ambient: 0.05,
    monstres: [['squelette', 5, 1], ['squelette_archer', 2, 1], ['goule', 2, 1], ['squelette_garde', 3, 2], ['squelette_mage', 1, 2]], chef: 'roi_revenant',
    decor: ['coffin', 'coffin', 'skull', 'ribcage', 'pillar', 'rubble_half', 'candle_triple'] },
  mine: { nom: 'Mine abandonnée', trace: 'galeries', taille: [34, 22], look: { wall: ['rock', 1, 0x9a8a78], floor: ['path', 1, 0x8a7a68], ceil: ['rock', 1, 0x6a5e52] }, wallH: 3.4, ambient: 0.04,
    monstres: [['snotling', 3, 1], ['gobelin', 5, 1], ['gobelin_archer', 2, 1], ['hobgobelin', 2, 2], ['troll', 1, 2]], chef: 'troll_pillard',
    decor: ['t_crate_stack', 't_barrel', 'rubble_large', 'rubble_half', 't_crate_large', 't_bucket'] },
  mine_active: { nom:'Mine en exploitation', trace:'galeries', taille:[29,19], civil:true, look:{wall:['rock',1,0x998675],floor:['path',1,0x897864],ceil:['rock',1,0x62584d]},wallH:3.4,ambient:0.16,monstres:[],decor:['t_crate_stack','t_bucket','t_barrel','rubble_half'] },
  galeries_rats: { nom:'Boyaux des fouisseurs',trace:'galeries',taille:[35,24],look:{wall:['rock',1,0x777e61],floor:['path',1,0x5b5945],ceil:['rock',1,0x504b3a]},wallH:3.0,ambient:.04,torch:0x9ac87a,monstres:[['rat',5,1],['skaven',4,1],['skaven_frondeur',2,1],['skaven_esclave',3,2],['skaven_egoutier',2,2],['skaven_vermine',1,2]],chef:'rat_ogre', /* archétypes du pack hommes-rats (A11) : au second niveau seulement, le premier reste celui des sauvegardes */decor:['rubble_half','skull','t_crate_stack'] },
  galeries_naines: {nom:'Galeries de pierre ouvragée',trace:'galeries',taille:[38,24],civil:true,look:{wall:['stone',2,0xa4a09a],floor:['flag',1,0x777b80],ceil:['stone',2,0x615e59]},wallH:4.2,ambient:.18,monstres:[],decor:['pillar','t_barrel','t_crate_large','rubble_half']},
  forteresse: { nom:'Forteresse souterraine déchue', trace:'forteresse', taille:[37,27], look:{wall:['stone',2,0xa5a29b],floor:['flag',1,0x848582],ceil:['stone',1,0x625e56]},wallH:5.4,ambient:.08,torch:0xe9a64a,monstres:[['gobelin',4,1],['gobelin_archer',3,1],['hobgobelin',2,2],['troll',1,2]],chef:'troll_pillard',decor:[] },
  caverne: { nom: 'Caverne', trace: 'grotte', taille: [32, 24], look: { wall: ['rock', 1, 0x8c8478], floor: ['rock', 2, 0x7c7468], ceil: ['rock', 1, 0x5c564e] }, wallH: 5.2, ambient: 0.06,
    monstres: [['rat_sauvage', 4, 1], ['loup', 3, 1], ['gor', 3, 1], ['ours', 1, 1], ['troll', 1, 2], ['minotaure', 1, 2]], chef: 'troll', chefs: ['troll', 'troll', 'doombull'], /* l'ancien « homme-bête » avait la force d'un gor (A12) ; une caverne sur trois est le repaire d'un seigneur minotaure */
    decor: ['rubble_large', 'rubble_half', 'skull', 'ribcage'] },
  monastere: { nom: 'Caves et cachots', trace: 'salles', taille: [26, 18], look: { wall: ['plaster', 1, 0xb8a888], floor: ['flag', 1, 0x988c78], ceil: ['planks', 1, 0x5a4636] }, wallH: 3.6, ambient: 0.08,
    monstres: [['rat', 3, 1], ['brigand', 5, 1], ['brigand_tireur', 2, 1], ['pillard', 2, 1]], chef: 'pillard',
    decor: ['t_keg', 't_barrel_stack', 't_crate_stack', 'q_cage_small', 't_barrel', 'skull'] },
  egouts: { nom: 'Égouts', trace: 'canaux', taille: [32, 22], look: { wall: ['stone', 2, 0x6c7a64], floor: ['cobble', 1, 0x55604e], ceil: ['stone', 2, 0x4a5444] }, wallH: 3.2, ambient: 0.05, torch: 0x9ac87a,
    monstres: [['rat', 5, 1], ['skaven', 4, 1], ['skaven_frondeur', 2, 1], ['goule', 1, 2]], chef: 'rat_ogre',
    decor: ['rubble_half', 't_barrel', 't_bucket', 'skull', 'ribcage'] },
  sanctuaire: { nom: 'Sanctuaire occulte', trace: 'salles', taille: [28, 20], look: { wall: ['stone', 2, 0x8a7898], floor: ['flag', 1, 0x6c6078], ceil: ['rock', 1, 0x4a3e58] }, wallH: 5, ambient: 0.05, torch: 0xb070ff,
    monstres: [['gor', 4, 1], ['goule', 3, 1], ['squelette_mage', 2, 1], ['squelette_garde', 2, 2], ['horreur_rose', 2, 2], ['demonette', 2, 2], ['sanguinaire', 1, 2]], chef: 'faucheuse', chefs: ['faucheuse', 'faucheuse', 'heraut_slaanesh', 'heraut_khorne'], /* sanctuaires d'invocation : des démons mineurs au second niveau, un héraut au fond d'un sanctuaire sur deux (A13) */
    decor: ['pillar', 'candle_triple', 'shrine_candles', 'skull', 'q_bookstand', 'ribcage'] },
};

// Quel donjon s'ouvre sous un lieu remarquable ? [type, nombre de niveaux, proportion des lieux de ce type qui en ont un]
const SOUS = { chapelle: ['crypte', 2, 0.7], tumulus: ['crypte', 3, 0.85], dolmen: ['crypte', 1, 0.5], manoir: ['monastere', 2, 0.7], tour: ['monastere', 1, 0.6],
  menhirs: ['sanctuaire', 2, 0.5], cristal: ['sanctuaire', 2, 0.6], observatoire: ['sanctuaire', 3, 0.8], pierres: ['caverne', 2, 0.6], petrifie: ['caverne', 1, 0.5],
  refuge: ['mine', 2, 0.5], quai: ['egouts', 1, 0.4] };
export function donjonDuLieu(site) { const d = SOUS[site?.type]; if (!d) return null; const h = graine('donjon:' + site.id); if ((h % 1000) / 1000 >= d[2]) return null;
  return { type: d[0], niveaux: d[1], seed: h, nom: `${DONJONS[d[0]].nom} · ${site.name.split(' · ')[0]}` }; }

// --- Tracés ---------------------------------------------------------------------------------------------------------
const vide = (W, H) => Array.from({ length: H }, () => Array(W).fill('#'));
const dedans = (g, c, r) => r > 0 && c > 0 && r < g.length - 1 && c < g[0].length - 1;
const creuse = (g, c, r) => { if (dedans(g, c, r) && g[r][c] === '#') g[r][c] = '.'; };
function couloir(g, a, b, R) { let [c, r] = a; const horiz = R() < 0.5; const go = (dc, dr, n) => { for (let i = 0; i < n; i++) { c += dc; r += dr; creuse(g, c, r); } };
  creuse(g, c, r); if (horiz) { go(Math.sign(b[0] - c), 0, Math.abs(b[0] - c)); go(0, Math.sign(b[1] - r), Math.abs(b[1] - r)); } else { go(0, Math.sign(b[1] - r), Math.abs(b[1] - r)); go(Math.sign(b[0] - c), 0, Math.abs(b[0] - c)); } }

function salles(W, H, R) { const g = vide(W, H), rooms = [];
  for (let k = 0; k < 90 && rooms.length < 9; k++) { const w = 3 + Math.floor(R() * 5), h = 3 + Math.floor(R() * 4), c = 1 + Math.floor(R() * (W - w - 2)), r = 1 + Math.floor(R() * (H - h - 2));
    if (rooms.some((o) => c < o.c + o.w + 2 && c + w + 2 > o.c && r < o.r + o.h + 2 && r + h + 2 > o.r)) continue; rooms.push({ c, r, w, h }); }
  rooms.sort((a, b) => a.c + a.r - b.c - b.r); const mid = (o) => [o.c + (o.w >> 1), o.r + (o.h >> 1)];
  for (let i = 1; i < rooms.length; i++) couloir(g, mid(rooms[i - 1]), mid(rooms[i]), R); // une chaîne de couloirs…
  for (let i = 2; i < rooms.length; i += 3) couloir(g, mid(rooms[i - 2]), mid(rooms[i]), R); // …et quelques boucles
  for (const o of rooms) for (let r = o.r; r < o.r + o.h; r++) for (let c = o.c; c < o.c + o.w; c++) g[r][c] = '.';
  // portes : une case de couloir serrée entre deux murs, à l'entrée d'une salle
  const inRoom = (c, r) => rooms.some((o) => c >= o.c && c < o.c + o.w && r >= o.r && r < o.r + o.h);
  for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) { if (g[r][c] !== '.' || inRoom(c, r)) continue;
    const ns = g[r][c - 1] === '#' && g[r][c + 1] === '#' && g[r - 1][c] !== '#' && g[r + 1][c] !== '#', ew = g[r - 1][c] === '#' && g[r + 1][c] === '#' && g[r][c - 1] !== '#' && g[r][c + 1] !== '#';
    const touche = ns ? inRoom(c, r - 1) || inRoom(c, r + 1) : ew ? inRoom(c - 1, r) || inRoom(c + 1, r) : false;
    if (touche && R() < 0.45 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => g[r + j][c + i] === 'D')) g[r][c] = 'D'; }
  return { g, rooms }; }

function galeries(W, H, R) { const g = vide(W, H), rooms = []; let c = 2, r = H >> 1, dir = [1, 0];
  rooms.push({ c: 1, r: r - 1, w: 3, h: 3 });
  for (let k = 0; k < W * 5; k++) { creuse(g, c, r); if (R() < 0.16) dir = [[1, 0], [0, 1], [0, -1], [1, 0], [-1, 0]][Math.floor(R() * 5)];
    const nc = c + dir[0], nr = r + dir[1]; if (!dedans(g, nc, nr)) { dir = [-dir[0], -dir[1]]; continue; } c = nc; r = nr;
    if (R() < 0.035 && rooms.length < 8) { const w = 3 + Math.floor(R() * 3), h = 3 + Math.floor(R() * 2), o = { c: Math.max(1, Math.min(W - w - 1, c - (w >> 1))), r: Math.max(1, Math.min(H - h - 1, r - (h >> 1))), w, h }; rooms.push(o); } }
  for (const o of rooms) for (let rr = o.r; rr < o.r + o.h; rr++) for (let cc = o.c; cc < o.c + o.w; cc++) creuse(g, cc, rr);
  return { g, rooms }; }

function grotte(W, H, R) { let g = vide(W, H); for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) if (R() < 0.56) g[r][c] = '.';
  for (let k = 0; k < 4; k++) { const n = vide(W, H); for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) { let w = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (g[r + j][c + i] === '#') w++; n[r][c] = w >= 5 ? '#' : '.'; } g = n; }
  // on ne garde que la plus grande salle d'un seul tenant
  const seen = vide(W, H).map((row) => row.map(() => 0)); let best = [], id = 0;
  for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) { if (g[r][c] !== '.' || seen[r][c]) continue; id++; const q = [[c, r]], cells = []; seen[r][c] = id;
    while (q.length) { const [x, y] = q.pop(); cells.push([x, y]); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g[y + j]?.[x + i] === '.' && !seen[y + j][x + i]) { seen[y + j][x + i] = id; q.push([x + i, y + j]); } }
    if (cells.length > best.length) best = cells; }
  const out = vide(W, H); for (const [c, r] of best) out[r][c] = '.';
  return { g: out, rooms: [] }; }

function canaux(W, H, R) { const g = vide(W, H), rooms = [], xs = [], ys = [];
  for (let c = 2; c < W - 2; c += 4 + Math.floor(R() * 3)) xs.push(c); for (let r = 2; r < H - 2; r += 4 + Math.floor(R() * 2)) ys.push(r);
  for (const r of ys) for (let c = xs[0]; c <= xs[xs.length - 1]; c++) if (R() < 0.93) creuse(g, c, r);
  for (const c of xs) for (let r = ys[0]; r <= ys[ys.length - 1]; r++) if (R() < 0.93) creuse(g, c, r);
  for (const r of ys) for (const c of xs) { creuse(g, c, r); if (R() < 0.3) { const o = { c: Math.max(1, c - 1), r: Math.max(1, r - 1), w: 3, h: 3 }; rooms.push(o); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) creuse(g, o.c + i, o.r + j); } }
  return { g, rooms }; }
// Forteresse : nef axiale à trois cases, salles latérales symétriques et dégagements de défense.
function forteresse(W,H,R){const g=vide(W,H),rooms=[],mid=H>>1;
 const room=(c,r,w,h)=>{const o={c,r,w,h};rooms.push(o);for(let z=r;z<r+h;z++)for(let x=c;x<c+w;x++)creuse(g,x,z);};
 for(let c=2;c<W-2;c++)for(let z=mid-1;z<=mid+1;z++)creuse(g,c,z);
 room(1,mid-3,6,7);room(W-8,mid-4,7,9);
 for(let c=8;c<W-9;c+=8){const w=5+Math.floor(R()*2),h=5+Math.floor(R()*2);room(c,2,w,h);room(c,H-2-h,w,h);const x=c+(w>>1);for(let z=2+h;z<H-2-h;z++)creuse(g,x,z);}
 return {g,rooms};}
const TRACES = { salles, galeries, grotte, canaux, forteresse };

// Distances en cases depuis un point (les portes se franchissent)
export function distances(g, from) { const H = g.length, W = g[0].length, d = Array.from({ length: H }, () => Array(W).fill(-1)), q = [from]; d[from[1]][from[0]] = 0;
  for (let k = 0; k < q.length; k++) { const [c, r] = q[k]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + i, y = r + j; if (y < 0 || x < 0 || y >= H || x >= W || g[y][x] === '#' || d[y][x] >= 0) continue; d[y][x] = d[r][c] + 1; q.push([x, y]); } }
  return d; }

// --- Un niveau ------------------------------------------------------------------------------------------------------
// niveau : 1 (sous la surface) à niveaux. Rend { map, letters, decor, chests, look, wallH, ambient, torch, boss, stats }
export function genererNiveau(type, seed, niveau = 1, niveaux = 1) { const T = DONJONS[type]; if (!T) throw new Error('donjon inconnu : ' + type);
  let g, rooms, R, libres, start, dist, loin;
  for (let essai = 0; essai < 40; essai++) { R = alea(seed + niveau * 7919 + essai * 104729); const W = T.taille[0] + Math.floor(R() * 6), H = T.taille[1] + Math.floor(R() * 4);
    ({ g, rooms } = TRACES[T.trace](W, H, R)); libres = []; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (g[r][c] === '.') libres.push([c, r]);
    if (libres.length < 70) continue;
    // départ : une case libre adossée à un mur, la plus à l'ouest ; tout doit être d'un seul tenant
    start = libres.filter(([c, r]) => g[r][c - 1] === '#' || g[r - 1][c] === '#').sort((a, b) => a[0] + a[1] * 0.3 - b[0] - b[1] * 0.3)[0] || libres[0];
    dist = distances(g, start); const joints = libres.filter(([c, r]) => dist[r][c] >= 0);
    if (joints.length < libres.length) { for (const [c, r] of libres) if (dist[r][c] < 0) g[r][c] = '#'; libres = joints; if (libres.length < 70) continue; }
    loin = libres.slice().sort((a, b) => dist[b[1]][b[0]] - dist[a[1]][a[0]]); if (dist[loin[0][1]][loin[0][0]] >= 14) break; }
  const pris = new Set(), cle = (c, r) => c + ',' + r, libre = (c, r) => g[r]?.[c] === '.' && !pris.has(cle(c, r)), pose = (c, r, ch) => { g[r][c] = ch; pris.add(cle(c, r)); };
  const voisins = (c, r) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => g[r + j]?.[c + i] !== '#').length;
  // une case ne doit pas boucher un passage : on ne pose rien dans un couloir d'une case de large
  const large = (c, r) => voisins(c, r) >= 3 || (voisins(c, r) === 2 && !((g[r][c - 1] === '#' && g[r][c + 1] === '#') || (g[r - 1][c] === '#' && g[r + 1][c] === '#')));
  pose(start[0], start[1], niveau === 1 ? '<' : '+'); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pris.add(cle(start[0] + i, start[1] + j));
  const dernier = niveau === niveaux, fond = loin.find(([c, r]) => libre(c, r) && large(c, r)) || loin[0];
  const letters = {}, pool = T.monstres.filter((m) => m[2] <= niveau), total = pool.reduce((s, m) => s + m[1], 0), noms = 'abefghijklmnopqrstuvwxyz'; let boss = null;
  pool.forEach((m, k) => { letters[noms[k]] = m[0]; });
  if(dernier&&!T.civil){letters.B=T.chefs?T.chefs[Math.abs(seed)%T.chefs.length]:T.chef;pose(fond[0],fond[1],'B');boss=fond;}else if(!dernier)pose(fond[0],fond[1],'-');
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pris.add(cle(fond[0] + i, fond[1] + j));
  // coffres : au fond des impasses et dans les coins, loin de l'entrée
  const coins = libres.filter(([c, r]) => libre(c, r) && dist[r][c] > 10 && voisins(c, r) <= 2 && (voisins(c, r) === 1 || large(c, r))).sort((a, b) => dist[b[1]][b[0]] - dist[a[1]][a[0]]);
  const chests = [], nC = T.civil?0:Math.min(coins.length, 2 + (niveau > 1 ? 1 : 0));
  for (let k = 0; k < nC; k++) { const [c, r] = coins[Math.floor(k * coins.length / nC)]; if (!libre(c, r)) continue; pose(c, r, 'C');
    const items = [R() < 0.5 ? 'potion_soin' : 'potion_magie']; if (R() < 0.5) items.push('potion_soin');
    if (k === 0 && dernier && R() < 0.5) { const cer = niveaux >= 3 && R() < 0.35 ? 3 : niveaux >= 2 && R() < 0.5 ? 2 : 1, gs = { 1: ['grimoire_trait', 'grimoire_soin', 'grimoire_marteau_sigmar'], 2: ['grimoire_boule', 'grimoire_bouclier', 'grimoire_benediction', 'grimoire_guerison'], 3: ['grimoire_colonne', 'grimoire_rempart'] }[cer]; items.push(gs[Math.floor(R() * gs.length)]); } // le savoir dort au fond
    chests.push({ gold: Math.round((12 + R() * 30) * niveau * (k === 0 ? 1.6 : 1)), items }); }
  // torchères : de loin en loin
  let nT = 0; for (const [c, r] of libres) { if (!libre(c, r) || !large(c, r) || voisins(c, r) > 3) continue; if ((c * 7 + r * 13 + seed) % 23 === 0 && nT < 9) { pose(c, r, 'T'); nT++; } }
  // occupants : par petits groupes, plus nombreux en profondeur, jamais près de l'entrée
  const cand = libres.filter(([c, r]) => libre(c, r) && dist[r][c] > 7), nM = T.civil?0:Math.min(cand.length >> 2, 7 + niveau * 4 + Math.floor(R() * 4)); let nPoses = 0;
  for (let k = 0; k < 200 && nPoses < nM && cand.length; k++) { const [c, r] = cand[Math.floor(R() * cand.length)]; let x = R() * total, mi = 0; while (mi < pool.length - 1 && (x -= pool[mi][1]) > 0) mi++;
    const grp = 1 + Math.floor(R() * 3); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]].slice(0, grp)) if (libre(c + i, r + j) && nPoses < nM) { pose(c + i, r + j, noms[mi]); nPoses++; } }
  return { map: g.map((row) => row.join('')), letters, decor: T.decor, chests, look: T.look, wallH: T.wallH, ambient: T.ambient, torch: T.torch, boss,
    stats: { cases: libres.length, salles: rooms.length, occupants: nPoses, coffres: chests.length, torcheres: nT, profondeur: dist[fond[1]][fond[0]] } }; }

// V3 : seules les premières visites adoptent la nouvelle description. Les anciennes sauvegardes
// n'ont pas de version et conservent exactement leur type, graine, profondeur et cases.
export const FAMILLES_V3=['mine','forteresse','galeries_rats','crypte','caverne','sanctuaire','egouts'];
export function descriptionSouterrain(site,visite){
 const base=donjonDuLieu(site);if(!base)return null;
 if(visite && visite.version!==3)return base;
 if(visite?.version===3&&visite.description)return {...visite.description,version:3};
 let type=base.type;
 if(type==='mine')type=['mine','forteresse','galeries_rats'][base.seed%3];
 if(type==='monastere')type=base.seed%2?'crypte':'forteresse';
 if(type==='egouts'&&base.seed%3===0)type='galeries_rats';
 return {...base,type,version:3,nom:DONJONS[type].nom+' · '+site.name.split(' · ')[0]};
}
const N4=[[1,0],[-1,0],[0,1],[0,-1]];
// Habillage déterministe indépendant du tirage des monstres. Ne modifie pas une seule case de circulation.
export function genererSouterrainV3(type,seed,niveau=1,niveaux=1){
 if(!FAMILLES_V3.includes(type))throw Error('famille V3 inconnue : '+type);
 const lv=genererNiveau(type,seed,niveau,niveaux),g=lv.map.map(r=>r.split('')),R=alea(graine('habillage:'+seed+':'+niveau)),features=[],dangers=[];
 const start=g.flatMap((row,z)=>row.map((ch,x)=>'<+'.includes(ch)?[x,z]:null).filter(Boolean))[0],dist=distances(g,start);
 const mods=modulesFamille(type),free=(x,z)=>g[z]?.[x]==='.',wall=(x,z)=>g[z]?.[x]==='#';
 for(let z=1;z<g.length-1;z++)for(let x=1;x<g[z].length-1;x++){
  if(!free(x,z)||dist[z][x]<4||N4.some(([i,j])=>'<+-CDT'.includes(g[z+j]?.[x+i]||'?')))continue;
  const walls=N4.filter(([i,j])=>wall(x+i,z+j));
  if(walls.length===2&&walls[0][0]!==-walls[1][0]&&walls[0][1]!==-walls[1][1]){ /* angle droit */
    if(R()<.72){const ox=walls[0][0]+walls[1][0],oz=walls[0][1]+walls[1][1];features.push({id:mods[Math.floor(R()*mods.length)],x:x+.5+ox*.25,z:z+.5+oz*.25,yaw:Math.floor(R()*4)*Math.PI/2,scale:.7});}
  }else if(type==='egouts'&&walls.length===2&&R()<.65){features.push({id:'egout_canal',x:x+.5,z:z+.5,yaw:walls[0][0]!==0?0:Math.PI/2,scale:1.75});}
 }
 // Deux dangers signalés maximum, au milieu de chambres ouvertes ; jamais sur une porte, un escalier ni une case étroite.
 const candidats=[];
 for(let z=2;z<g.length-2;z++)for(let x=2;x<g[z].length-2;x++)if(free(x,z)&&dist[z][x]>8&&N4.every(([i,j])=>free(x+i,z+j))&&!features.some(q=>Math.hypot(q.x-x-.5,q.z-z-.5)<1.1))candidats.push({x:x+.5,z:z+.5});
 for(let k=0;k<Math.min(2,candidats.length);k++){const i=Math.floor(R()*candidats.length),q=candidats.splice(i,1)[0];if(dangers.some(a=>Math.hypot(a.x-q.x,a.z-q.z)<4))continue;dangers.push({...q,id:'dalle:'+q.x+':'+q.z,degats:Math.min(8,2+niveau*2)});}
 return {...lv,version:3,features,dangers,stats:{...lv.stats,modules:features.length,dangers:dangers.length}};
}
// État persistant partagé entre exploration 3D et combat tactique. Le danger est non létal.
export function traiterDanger(flags,key,mode,personne,degats){
 const etats=flags.dangersSouterrains??={};if(etats[key])return false;
 if(mode==='desarme'){etats[key]='desarme';return true;}
 if(!personne||personne.hp<=0||personne.mort)return false;
 personne.hp=Math.max(1,personne.hp-degats);etats[key]='declenche';return true;
}

// Les zones d'un donjon entier, prêtes pour DB.zones : { 'donjon:<id>:1': cfg, … }. exitTo/exitPos : où l'on ressort.
export const idDonjon = (id, niveau = 1) => `donjon:${id}:${niveau}`;
export function zonesDuDonjon(id, d, exitTo, exitPos, place) { const out = {};
  for (let n = 1; n <= d.niveaux; n++) { const lv = d.version===3 ? genererSouterrainV3(d.type,d.seed,n,d.niveaux) : genererNiveau(d.type, d.seed, n, d.niveaux), links = {};
    if (n > 1) links['+'] = { to: idDonjon(id, n - 1), link: '-', label: 'Remonter au niveau ' + (n - 1) };
    if (n < d.niveaux) links['-'] = { to: idDonjon(id, n + 1), link: '+', label: 'Descendre au niveau ' + (n + 1) };
    out[idDonjon(id, n)] = { kind: 'dungeon', donjon: d.type, name: d.nom, sub: d.niveaux > 1 ? `Niveau ${n} sur ${d.niveaux}` : DONJONS[d.type].nom, place, exitTo, exitPos, links,
      souterrainVersion:lv.version,features:lv.features,dangers:lv.dangers,ruralSupports:['mine','mine_active','galeries_naines'].includes(d.type),map: lv.map, letters: lv.letters, decor: lv.decor, chests: lv.chests, look: lv.look, wallH: lv.wallH, ambient: lv.ambient, torch: lv.torch, startYaw: 0 }; }
  return out; }

// --- Petits intérieurs ----------------------------------------------------------------------------------------------
// Tout bâtiment isolé se visite : granges des champs, abris à bêtes, maisons incendiées. Une seule pièce, tirée de la
// graine du lieu : du foin, des caisses ou des décombres, parfois des rats, rarement un coffre oublié.
export function petitInterieur(type, seed, w = 4, dd = 3) { const R = alea(seed), W = Math.max(3, Math.min(6, Math.round(w))), D = Math.max(2, Math.min(5, Math.round(dd)));
  const g = vide(W + 2, D + 2); for (let r = 1; r <= D; r++) for (let c = 1; c <= W; c++) g[r][c] = '.';
  const sc = 1 + (W >> 1); g[D][sc] = '<'; const ruine = type === 'ruine', letters = {}, chests = [], furniture = [];
  const libre = () => { for (let k = 0; k < 20; k++) { const c = 1 + Math.floor(R() * W), r = 1 + Math.floor(R() * Math.max(1, D - 1)); if (g[r][c] === '.' && !(r === D && Math.abs(c - sc) <= 1)) return [c, r]; } return null; };
  const meubles = ruine ? ['rubble_large', 'rubble_half', 'rubble_half', 't_table_medium_broken', 'rubble_half'] : type === 'abri' ? ['hay_pile', 't_bucket', 'hay_pile'] : ['hay_pile', 'hay_pile', 't_crate_stack', 't_sack', 't_barrel', 't_crate_large'];
  const nM = Math.min(W * D >> 1, 2 + Math.floor(R() * 3) + (ruine ? 1 : 0)), pris = new Set();
  for (let k = 0; k < nM; k++) { const q = libre(); if (!q || pris.has(q.join())) continue; pris.add(q.join()); furniture.push({ model: meubles[Math.floor(R() * meubles.length)], x: q[0] + 0.5 + (R() - 0.5) * 0.3, z: q[1] + 0.5 + (R() - 0.5) * 0.3, ry: R() * 6.28, solid: 0.28 }); }
  if (R() < (ruine ? 0.3 : 0.15)) { letters.a = 'rat'; for (let k = 0; k < 1 + Math.floor(R() * 3); k++) { const q = libre(); if (q && !pris.has(q.join())) { pris.add(q.join()); g[q[1]][q[0]] = 'a'; } } }
  if (R() < (ruine ? 0.18 : 0.06)) { const q = libre(); if (q && !pris.has(q.join())) { g[q[1]][q[0]] = 'C'; chests.push({ gold: Math.round(4 + R() * (ruine ? 30 : 12)), items: R() < 0.5 ? ['potion_soin'] : [] }); } }
  return { kind: 'dungeon', skin: 'house', cell: 2.4, wallH: ruine ? 3 : 3.4, ambient: ruine ? 0.75 : 0.6, map: g.map((r) => r.join('')), letters, chests, furniture, exitSide: [0, 1], exitLabel: 'Sortir', startYaw: 0,
    look: ruine ? { wall: ['plaster', 1, 0x3c352e], floor: ['path', 1, 0x4a4238], ceil: ['planks', 1, 0x221c18] } : { wall: ['planks', 1, 0x8a6c4c], floor: ['path', 1, 0x8a7a5c], ceil: ['planks', 1, 0x5a4632] },
    name: ruine ? 'Maison incendiée' : type === 'abri' ? 'Abri à bêtes' : 'Grange', sub: ruine ? 'Murs noircis, toit effondré' : 'Dans les champs' }; }

// Dynasties : identités permanentes, mariages, naissances, décès, successions, héritages, orphelins, migrations.
// Module pur. Le générateur (foyers.js) ne sert qu'UNE fois par lieu : à la création de son registre. Ensuite le registre
// est la vérité, gardé dans la sauvegarde ; changer le générateur ne change plus les habitants connus. Chaque personne a
// un identifiant permanent (pid), indépendant de son nom, de son métier et de son domicile ; chaque foyer aussi (id).
// Les liens de parenté sont des identifiants (pere, mere, conj) : la généalogie survit aux décès et aux déménagements.
import { ageDe, AN0, PRENOMS_H, PRENOMS_F, NOMS_NOBLES } from './foyers.js';
import { richesse, VALEUR, jourDesFoyers, embaucher, installer as installerEco } from './foyers-economie.js';

// Seuils et fréquences : tout se règle ici (les taux sont annuels)
export const REGLAGES = {
  etape: 10, // jours entre deux pas démographiques
  ageMariageF: 17, ageMariageH: 20, ageMariageMax: 45, celibat: 0.12, tauxMariage: 0.3, ecartRangMax: 1, seuilAffinite: 0.42,
  dot: 0.25, installation: 20, // part de l'épargne des parents donnée au nouveau foyer ; épargne qu'il faut pour s'installer
  remariage: 0.5, ageRemariageMax: 50,
  fertilite: 0.43, ageFertileMin: 18, ageFertileMax: 43, espacement: 1.6, enfantsMax: 8, mortaliteInfantile: 0.2,
  vieMin: 56, vieEtendue: 30, faimMortalite: 1.2, mortFaim: 0.12, natDisette: 0.45, /* années de vie perdues par année de faim ; risque annuel de mourir quand la maison a vraiment faim ; natalité en temps de disette (×) */
  logisMarge: 1.12, construction: 150, cohabitationMax: 6, caisseVille: 40, caisseTemple: 25, /* (plafond des caisses, par foyer : le surplus part au prince et au culte) */ exode: 0.5, seuilExode: 0.92, colons: 0.25, vacanceColons: 0.15, misereMaxColons: 0.35, hateMariage: 1.6, /* colons : familles venues d'ailleurs quand logis et terres sont vacants (par an, à vacance totale) ; hâte : on se marie plus tôt quand il y a de la place */ /* part des jeunes sans établissement qui s'en vont chaque année quand l'ouvrage manque (pression sous le seuil) */ /* logements du lieu au départ (× foyers) ; prix d'une maison neuve ; au-delà, une maison ne peut plus loger un couple de plus */
  emploisMarge: 1.2, /* emplois hors de la terre au départ (× actifs) : au-delà, l'ouvrage se partage */
  anoblissement: 0.05, richeDepuis: 6, prixTitre: 300, allianceExterieure: 0.5, dotExterieure: 150, /* par an, pour qui y a droit ; années de fortune requises ; ce que coûte le titre ; épouse venue d'une autre province */
  routeKmJour: 25, perilRoute: 0.02, detoursMax: 2, mortsGardes: 600, journal: 60,
};
const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
const NOMS_COLONS = ['Altmann', 'Bauer', 'Decker', 'Engel', 'Frank', 'Gruber', 'Hartmann', 'Jung', 'Kaiser', 'Lindner', 'Maurer', 'Neumann', 'Pfeiffer', 'Roth', 'Sommer', 'Winter'];
const RANG = { marginal: 0, peuple: 1, bourgeois: 2, noble: 3 }, APPOINT_F = ['Tisserande', 'Lavandière', 'Maraîchère', 'Journalier']; // ce que fait une épouse sans métier appris
export const creerDynasties = () => ({ v: 1, seq: 0, lieux: {}, route: [], attente: {}, agg: {} });
const nouveauPid = (D) => 'h' + (++D.seq), nouveauFid = (D) => 'f' + (++D.seq);
const lier = (reg) => { for (const F of reg.foyers) Object.defineProperty(F, 'reg', { value: reg, enumerable: false, configurable: true, writable: true }); return reg; };
export const relier = lier; // après un chargement : rattache chaque foyer à son registre (lien non sauvegardé)
const note = (reg, jour, type, plus = {}) => { const f = { jour, type, ...plus }; reg.journal.push(f); if (reg.journal.length > REGLAGES.journal) reg.journal.shift(); return f; };

// Création du registre d'un lieu, à partir des foyers générés : une seule fois. Les identifiants d'origine sont gardés
// (m.cle, F.cleGen) pour rattacher ce qui existait : mémoire de dialogue, état économique.
/* Les peuples de l'Empire dans un lieu : quelques maisons de nains (artisans, carriers, gens d'armes), de halfelins
   (boulangers, maraîchers, fermiers, gens de maison — le Mootland touche le Stirland) et, rarement, d'elfes (négoce,
   écriture). Une maison est d'un seul peuple ; les nobles, les mendiants et les chambrées du guet restent humains. */
export const NOMS_PEUPLES = {
  nain: { homme: ['Bruni', 'Harek', 'Skorri', 'Dagfin', 'Ketil', 'Orm', 'Hrolf', 'Gunnar', 'Thorgrim', 'Eskil'], femme: ['Dagny', 'Yrsa', 'Gudrun', 'Hilde', 'Sigrun', 'Asta', 'Ragna', 'Thyra'], nom: ['Pierreforge', 'Martelroc', 'Barbe-de-Fer', 'Cœur-d’Enclume', 'Rochenoire', 'Poing-de-Bronze', 'Vieilleveine'], metiers: ['Potier', 'Cordonnier', 'Carrier', 'Mineur', 'Marchande', 'Garde'] },
  halfelin: { homme: ['Pim', 'Odo', 'Hugo', 'Bertin', 'Lubin', 'Tobie', 'Gaspard', 'Fulbert'], femme: ['Lila', 'Rosie', 'Capucine', 'Perrine', 'Margot', 'Ninon', 'Prune', 'Colombe'], nom: ['Bonnepoêle', 'Tourtefine', 'Vertpré', 'Rondelet', 'Grasbouillon', 'Doucemie', 'Courtepaille', 'Belle-Miche'], metiers: ['Boulangère', 'Maraîchère', 'Fermier', 'Servante', 'Marchande', 'Tisserande', 'Tailleur'] },
  elfe: { homme: ['Caradan', 'Thalien', 'Eorlin', 'Ilmar', 'Faelan', 'Aerendir'], femme: ['Aelis', 'Ilwen', 'Maelys', 'Sylwen', 'Nimriel', 'Elora'], nom: ['des Saules', 'Feuille-d’Argent', 'du Val-Brumeux', 'Chant-du-Soir', 'de la Haute-Futaie'], metiers: ['Marchande', 'Scribe', 'Tailleur'] } };
export const PART_PEUPLES = { ville: { nain: 0.035, halfelin: 0.06, elfe: 0.006 }, campagne: { nain: 0.01, halfelin: 0.07, elfe: 0 } }; /* part des maisons, modifiable */
export function peupler(reg) { for (const F of reg.foyers) { if (F.rang === 'noble' || F.chambree || F.institution || F.metier === 'Mendiant' || F.race) continue; const P = PART_PEUPLES[F.ville ? 'ville' : 'campagne'], u = hsh(F.cleGen || F.id, 33), race = u < P.nain ? 'nain' : u < P.nain + P.halfelin ? 'halfelin' : u < P.nain + P.halfelin + P.elfe ? 'elfe' : null; if (!race) continue; donnerPeuple(F, race); } return reg; }
export function donnerPeuple(F, race) { const N = NOMS_PEUPLES[race]; if (!N) return F; const cle = F.cleGen || F.id, ancien = F.metier, pris = []; F.race = race; F.nom = N.nom[Math.floor(hsh(cle, 34) * N.nom.length)]; if (!N.metiers.includes(F.metier)) F.metier = N.metiers[Math.floor(hsh(cle, 35) * N.metiers.length)];
  F.membres.forEach((m, i) => { if (m.lien === 'domestique') return; m.race = race; const L = N[m.sexe]; let p = L[Math.floor(hsh(cle, 36 + i * 7) * L.length)]; for (let k = 0; pris.includes(p) && k < L.length; k++) p = L[(L.indexOf(p) + 1) % L.length]; pris.push(p); m.prenom = p; m.nom = F.nom; if (m.nomNaissance) m.nomNaissance = N.nom[Math.floor(hsh(cle, 37 + i) * N.nom.length)]; if (m.metier === ancien && ancien) m.metier = F.metier; else if (m.metier && !N.metiers.includes(m.metier) && m.lien !== 'chef') m.metier = N.metiers[Math.floor(hsh(cle, 38 + i) * N.metiers.length)]; if (m.lien === 'chef') m.metier = F.metier; }); return F; }
/* Métiers que le générateur ne tire pas : à la création du registre, une part des maisons d'un métier voisin les exerce.
   de : métiers d'origine ; part : part de ces maisons ; si : condition sur le foyer. Une sage-femme par lieu assez peuplé
   (le fossoyeur, lui, tient un poste public : voir fonctionsPubliques). */
export const METIERS_AJOUTES = [{ metier: 'Scieur', de: ['Bûcheron', 'Charbonnier'], part: 0.35 }, { metier: 'Tanneur', de: ['Cordonnier'], part: 0.35 }, { metier: 'Charpentier', de: ['Potier', 'Charretier'], part: 0.3 }, { metier: 'Tonnelier', de: ['Potier', 'Vigneron'], part: 0.25 }, { metier: 'Négociant', de: ['Marchande', 'Fripier'], part: 0.5, si: (F) => F.aisance >= 2 && F.rang === 'bourgeois' }];
export function diversifier(reg) { for (const F of reg.foyers) { if (F.rang === 'noble' || F.chambree || F.institution || F.race) continue; const R = METIERS_AJOUTES.find((r) => r.de.includes(F.metier) && (!r.si || r.si(F)) && hsh((F.cleGen || F.id) + r.metier, 39) < r.part); if (!R) continue; const avant = F.metier; F.metier = R.metier; for (const m of F.membres) if (m.metier === avant) m.metier = R.metier; }
  const femmes = reg.foyers.filter((F) => !F.institution && F.rang !== 'noble').flatMap((F) => F.membres.filter((m) => m.sexe === 'femme' && m.lien === 'conjoint' && AN0 - m.ne >= 30 && m.metier && m.metier !== F.metier)), pers = reg.foyers.reduce((s, F) => s + F.membres.length, 0);
  if (pers >= 12 && femmes.length) femmes.sort((a, b) => hsh(a.pid, 40) - hsh(b.pid, 40)).slice(0, Math.max(1, Math.round(pers / 90))).forEach((m) => { m.metier = 'Sage-femme'; });
  return reg; }
export function creerRegistre(D, zid, generes, an, { etats = {}, pos = () => null, races = true } = {}) { const reg = { zid, foyers: [], morts: {}, libres: [], journal: [], jourDemo: null, domaine: { terres: 0, atelier: 0 } }; // domaine : terres et ateliers sans maître, à racheter
  for (const G of generes) { const F = { id: nouveauFid(D), cleGen: G.id, lieu: zid, nom: G.nom, rang: G.rang, aisance: G.aisance, metier: G.metier, ville: G.ville, temple: G.temple, chambree: G.chambree, pos: pos(G) || { x: 0, z: 6 }, membres: [], eco: etats[G.id] || G.eco || null };
    for (const g of G.membres) { if (g.ne > an) continue; const pid = nouveauPid(D); F.membres.push({ ...g, pid, fid: F.id, pere: null, mere: null, conj: null, celib: hsh(pid, 1) < REGLAGES.celibat, voeu: Math.floor(hsh(pid, 2) * (REGLAGES.enfantsMax + 1)) }); }
    const chef = F.membres.find((m) => m.lien === 'chef'), cj = F.membres.find((m) => m.lien === 'conjoint');
    if (chef && cj) { chef.conj = cj.pid; cj.conj = chef.pid; if (cj.sexe === 'femme') { cj.nomNaissance = cj.nom; } }
    for (const m of F.membres) { if (m.lien === 'enfant') for (const p of [chef, cj]) if (p) m[p.sexe === 'femme' ? 'mere' : 'pere'] = p.pid; if (m.lien === 'aieul' && chef) chef[m.sexe === 'femme' ? 'mere' : 'pere'] = m.pid; }
    if (F.membres.length) reg.foyers.push(F); }
  if (races) { peupler(reg); diversifier(reg); } cadre(reg, an); D.lieux[zid] = reg; return lier(reg); }
/* Le cadre d'un lieu : ses logements, ses emplois hors de la terre, ses caisses (ville, temple). Fixé à la création ; les logements croissent quand on bâtit. */
export function cadre(reg, an = AN0) { reg.logis ??= { total: Math.max(2, Math.round(reg.foyers.length * REGLAGES.logisMarge)), batis: 0 }; reg.caisse ??= { ville: 0, temple: 0 }; reg.pers0 ??= reg.foyers.reduce((s, F) => s + F.membres.length, 0); reg.domaine ??= { terres: 0, atelier: 0 };
  reg.emplois ??= Math.round(4 + REGLAGES.emploisMarge * reg.foyers.reduce((s, F) => s + F.membres.filter((m) => { const a = ageDe(m, an); return a >= 16 && a < 60 && F.rang !== 'noble' && !TERRIENS.includes(m.metier || F.metier || ''); }).length, 0)); return reg; }
const TERRIENS = ['Fermier', 'Vigneron', 'Maraîchère', 'Bergère'];
export const pressionDe = (reg, an) => { const n = reg.foyers.reduce((s, F) => s + (F.rang === 'noble' || F.eco?.parti ? 0 : F.membres.filter((m) => { const a = ageDe(m, an); return a >= 16 && a < 60 && !TERRIENS.includes(m.metier || F.metier || ''); }).length), 0), r = n / Math.max(1, reg.emplois); return r <= 1 ? 1 : Math.max(0.45, 1 / Math.pow(r, 1.3)); };

// ---------------------------------------------------------------------------- Généalogie
export function indexDe(reg) { const I = new Map(); for (const F of reg.foyers) for (const m of F.membres) I.set(m.pid, m); for (const pid in reg.morts) I.set(pid, reg.morts[pid]); return I; }
const parents = (m) => [m.pere, m.mere].filter(Boolean), commun = (a, b) => a.some((x) => b.includes(x));
const grands = (m, I) => parents(m).flatMap((p) => (I.get(p) ? parents(I.get(p)) : []));
export const estParent = (a, b) => parents(b).includes(a.pid); // a est le père ou la mère de b
// Comment a nomme b (« mon mari », « ma tante »…) ; null s'ils ne sont pas parents
export function lienEntre(a, b, I) { const f = b.sexe === 'femme', pa = parents(a), pb = parents(b);
  if (a.conj === b.pid) return f ? 'ma femme' : 'mon mari';
  if (estParent(b, a)) return f ? 'ma mère' : 'mon père'; if (estParent(a, b)) return f ? 'ma fille' : 'mon fils';
  if (commun(pa, pb)) return f ? 'ma sœur' : 'mon frère';
  if (grands(a, I).includes(b.pid)) return f ? 'ma grand-mère' : 'mon grand-père'; if (grands(b, I).includes(a.pid)) return f ? 'ma petite-fille' : 'mon petit-fils';
  const cj = a.conj && I.get(a.conj), cb = b.conj && I.get(b.conj);
  if (cj && estParent(b, cj)) return f ? 'ma belle-mère' : 'mon beau-père'; if (cb && estParent(a, cb)) return f ? 'ma bru' : 'mon gendre';
  if (cj && estParent(cj, b)) return f ? 'ma belle-fille' : 'mon beau-fils'; if (cb && estParent(cb, a)) return f ? 'ma belle-mère' : 'mon beau-père';
  if (pa.some((p) => I.get(p) && commun(parents(I.get(p)), pb))) return f ? 'ma tante' : 'mon oncle'; if (pb.some((p) => I.get(p) && commun(parents(I.get(p)), pa))) return f ? 'ma nièce' : 'mon neveu';
  if (commun(grands(a, I), grands(b, I))) return f ? 'ma cousine' : 'mon cousin';
  if (cj && commun(parents(cj), pb)) return f ? 'ma belle-sœur' : 'mon beau-frère'; if (cb && commun(parents(cb), pa)) return f ? 'ma belle-sœur' : 'mon beau-frère';
  return null; }
export const apparentes = (a, b, I) => { const l = lienEntre(a, b, I); return !!l && !/belle|beau|bru|gendre|femme|mari/.test(l); }; // parents par le sang
export function descendants(pid, reg) { const I = indexDe(reg), out = []; const voir = (p) => { for (const m of I.values()) if (m.pere === p || m.mere === p) { out.push(m); voir(m.pid); } }; voir(pid); return out; }
// Les proches d'un habitant : ceux de sa maison, sa parenté ailleurs dans le lieu, ses morts récents
export function prochesReg(m, F, reg, an, profil) { const I = indexDe(reg), maison = [], ailleurs = [], defunts = [];
  for (const o of F.membres) { if (o === m) continue; const f = o.sexe === 'femme', l = lienEntre(m, o, I) || (F.chambree ? 'mon camarade de chambrée' : o.lien === 'domestique' ? (f ? 'notre servante' : 'notre valet') : m.lien === 'domestique' ? (o.lien === 'chef' ? (f ? 'ma maîtresse' : 'mon maître') : f ? 'la ' + (ageDe(o, an) < 16 ? 'petite' : 'dame') + ' de la maison' : 'le ' + (ageDe(o, an) < 16 ? 'petit' : 'monsieur') + ' de la maison') : o.lien === 'pupille' ? (f ? 'notre pupille' : 'notre pupille') : m.lien === 'pupille' ? (f ? 'ma tutrice' : 'mon tuteur') : f ? 'ma parente' : 'mon parent');
    const ans = ageDe(o, an), p = profil(o, F, an); maison.push({ m: o, lien: l, vivant: true, ans, occupation: p.age === 'enfant' ? null : p.title.toLowerCase() }); }
  for (const G of reg.foyers) if (G !== F) for (const o of G.membres) { const l = lienEntre(m, o, I); if (l && !/cousin|oncle|tante|ni[eè]ce|neveu|belle-s|beau-fr/.test(l)) ailleurs.push({ m: o, lien: l, foyer: G.nom, ans: ageDe(o, an) }); }
  for (const pid in reg.morts) { const o = reg.morts[pid]; if (o.loin) { const l = lienEntre(m, o, I); if (l && /fils|fille|fr[eè]re|s[oœ]ur/.test(l) && an - o.mort < 15) ailleurs.push({ m: o, lien: l, foyer: null, loin: true, ans: ageDe(o, an) }); continue; } if (an - o.mort < 2) { const l = lienEntre(m, o, I) || (o.feuConj === m.pid ? (o.sexe === 'femme' ? 'ma femme' : 'mon mari') : null); if (l) defunts.push({ m: o, lien: l, depuis: an - o.mort }); } }
  return { maison, ailleurs, defunts }; }

// ---------------------------------------------------------------------------- Foyers : liens, succession, héritage
// Les liens de chacun avec le chef de maison (ce que lisent les journées et les revenus)
function reliens(F, reg) { const I = indexDe(reg), c = F.membres.find((m) => m.lien === 'chef'); if (!c) return;
  for (const m of F.membres) { if (m === c || m.lien === 'domestique' || m.lien === 'pupille' || m.lien === 'camarade') continue; const l = lienEntre(c, m, I) || '';
    m.lien = c.conj === m.pid ? 'conjoint' : /fils|fille|petit|pupille|neveu|ni[eè]ce|gendre|bru/.test(l) ? 'enfant' : /p[eè]re|m[eè]re|grand|oncle|tante/.test(l) ? 'aieul' : ageDe(m, AN0) >= 0 && l ? 'parent' : 'parent'; m.rang = F.rang; m.fid = F.id; } }
const adulte = (m, an) => ageDe(m, an) >= 16;
const retirer = (F, m) => { F.membres = F.membres.filter((x) => x !== m); };
function fondre(src, dst) { const a = src.eco, b = dst.eco; if (!a || !b) return; b.ep += a.ep; for (const k of ['terres', 'betail', 'outils', 'atelier']) b[k] += a[k]; if (a.de > 0) { const paye = Math.min(a.de, Math.max(0, b.ep)); b.ep -= paye; if (a.de - paye > 0.5) { b.de += a.de - paye; b.cr = b.cr || a.cr; } } b.atelier = Math.min(b.atelier, 2); }
// Fin d'un foyer : ses biens et ses dettes passent aux héritiers ; sans héritier, déshérence.
function dissoudre(D, reg, F, defunt, an, jour) { const I = indexDe(reg), reste = F.membres.slice(), faits = [];
  const heritiers = () => { const L = []; for (const G of reg.foyers) if (G !== F && G.eco && !G.institution) for (const o of G.membres) if (estParent(defunt, o)) L.push(G); if (!L.length) for (const G of reg.foyers) if (G !== F && G.eco && !G.institution) for (const o of G.membres) if (commun(parents(o), parents(defunt))) L.push(G); return [...new Set(L)]; };
  let accueil = null;
  for (const m of reste) { retirer(F, m); let G = null;
    if (m.lien === 'domestique' || adulte(m, an)) { G = m.lien === 'domestique' ? reg.foyers.find((H) => H !== F && H.eco && H.eco.ai >= 2 && !H.membres.some((o) => o.lien === 'domestique')) : null;
      if (G) { m.lien = 'domestique'; G.membres.push(m); m.fid = G.id; } else { const N = nouveauFoyer(D, reg, m, null, an, F.pos, { ep: 2 }); N.metier = m.metier === 'Servante' ? 'Journalier' : m.metier || 'Journalier'; m.metier = N.metier; } continue; }
    // orphelin : la parenté d'abord, puis le temple, puis une maison qui peut le nourrir
    G = reg.foyers.find((H) => H !== F && !H.institution && H.membres.some((o) => adulte(o, an) && apparentes(m, o, I)));
    let mode = 'famille'; if (!G && F.temple) { G = reg.foyers.find((H) => H.institution) || institution(D, reg, F); mode = 'temple'; }
    if (!G) { G = reg.foyers.filter((H) => H !== F && H.eco && H.eco.ai >= 1 && !H.chambree).sort((a, b) => richesse(b.eco) / b.membres.length - richesse(a.eco) / a.membres.length)[0]; mode = 'tutelle'; }
    if (G) { m.lien = 'pupille'; m.tuteur = G.id; G.membres.push(m); m.fid = G.id; accueil = accueil || G; faits.push(note(reg, jour, 'orphelin', { pid: m.pid, nom: `${m.prenom} ${m.nom}`, chez: G.nom, mode })); } }
  const H = accueil && !accueil.institution ? [accueil] : heritiers();
  if (F.eco) { if (H.length) { const n = H.length, E = F.eco; for (const G of H) fondre({ eco: { ep: E.ep / n, de: E.de / n, cr: E.cr, terres: Math.floor(E.terres / n), betail: Math.floor(E.betail / n), outils: Math.floor(E.outils / n), atelier: n === 1 ? E.atelier : 0 } }, G); reg.domaine.terres += E.terres - Math.floor(E.terres / n) * n; if (n > 1) reg.domaine.atelier += E.atelier; /* ce qui ne se partage pas revient au domaine : rien ne se perd */ faits.push(note(reg, jour, 'heritage', { de: F.nom, a: H.map((G) => G.nom), valeur: Math.round(richesse(E)) })); }
    else { reg.domaine.terres += F.eco.terres; reg.domaine.atelier += F.eco.atelier; faits.push(note(reg, jour, 'desherence', { de: F.nom, valeur: Math.round(richesse(F.eco)), dettePerdue: Math.round(F.eco.de) })); } }
  for (const G of reg.foyers) if (G.eco?.cr === F.id) { G.eco.cr = H[0]?.id || null; if (!H.length) G.eco.de = 0; } // la créance suit l'héritage ; sans héritier, elle s'éteint
  reg.foyers = reg.foyers.filter((G) => G !== F); if (!F.pos?.chez) reg.libres.push(F.pos); return faits; }
function institution(D, reg, F) { const G = { id: nouveauFid(D), lieu: reg.zid, nom: 'orphelins du temple', rang: 'peuple', aisance: 1, metier: null, ville: F.ville, temple: true, institution: true, pos: { ...F.pos, chez: true }, membres: [], eco: null }; reg.foyers.push(G); lier(reg); return G; }
function nouveauFoyer(D, reg, chef, conjoint, an, pos, eco = {}) { const F = { id: nouveauFid(D), lieu: reg.zid, nom: chef.nom, rang: chef.rang || 'peuple', aisance: 1, metier: chef.metier || null, ville: reg.foyers[0]?.ville ?? false, temple: reg.foyers[0]?.temple ?? false, chambree: false, cree: an, pos: reg.libres.length ? reg.libres.shift() : { x: pos?.x ?? 0, z: pos?.z ?? 6, nx: pos?.nx, nz: pos?.nz, dep: pos?.dep, chez: true }, membres: [chef],
    eco: { ep: 0, de: 0, cr: null, terres: 0, betail: 0, outils: 2, atelier: 0, faim: 0, ai: 1, mob: 0, mis: 0, jour: null, impots: 0, journal: [], parti: null, ...eco } };
  chef.lien = 'chef'; chef.fid = F.id; if (conjoint) { conjoint.lien = 'conjoint'; conjoint.fid = F.id; F.membres.push(conjoint); } reg.foyers.push(F); lier(reg); return F; }

function deces(D, reg, F, m, an, jour) { const faits = [note(reg, jour, 'deces', { pid: m.pid, nom: `${m.prenom} ${m.nom}`, age: ageDe(m, an), foyer: F.nom })]; retirer(F, m);
  const I = indexDe(reg), cj = m.conj && I.get(m.conj); if (cj && !cj.mort) { cj.conj = null; cj.veuf = an; cj.feu = m.pid; }
  reg.morts[m.pid] = { pid: m.pid, prenom: m.prenom, nom: m.nom, sexe: m.sexe, ne: m.ne, mort: an, pere: m.pere, mere: m.mere, feuConj: m.conj || null, metier: m.metier || F.metier, ...(m.race ? { race: m.race } : {}) }; if (Object.keys(reg.morts).length > REGLAGES.mortsGardes) elaguer(reg, D);
  if (F.institution) return faits;
  if (m.lien === 'chef' || !F.membres.some((o) => o.lien === 'chef')) { // succession : le conjoint, sinon l'aîné des enfants en âge, sinon un adulte de la maison
    const cand = F.membres.filter((o) => o.lien !== 'domestique' && o.lien !== 'pupille' && adulte(o, an)), s = cand.find((o) => o.pid === m.conj || m.conj === o.pid || o.feu === m.pid) || cand.filter((o) => estParent(m, o)).sort((a, b) => a.ne - b.ne)[0] || cand.sort((a, b) => a.ne - b.ne)[0];
    if (s) { s.lien = 'chef'; const reprise = !s.metier || estParent(m, s); if (reprise && F.metier) s.metier = F.metier; if (m.charge && F.rang === 'noble' && !['maison', 'retraite'].includes(m.charge)) s.charge = m.charge; if (m.sergent) s.sergent = false;
      faits.push(note(reg, jour, 'succession', { foyer: F.nom, pid: s.pid, nom: `${s.prenom} ${s.nom}`, de: `${m.prenom} ${m.nom}`, metier: F.metier, lien: lienEntre(m, s, indexDe(reg)) })); reliens(F, reg); }
    else faits.push(...dissoudre(D, reg, F, m, an, jour)); }
  else if (!F.membres.length) faits.push(...dissoudre(D, reg, F, m, an, jour));
  return faits; }

/* Archives : on n'oublie un mort que s'il n'est plus cité par personne — ni comme père ou mère d'un vivant (ou d'un mort
   qu'on garde), ni comme défunt conjoint, ni par une dette. Les plus anciens partent d'abord. */
export function elaguer(reg, D = null) { const cite = new Set(), partout = D ? [...Object.values(D.lieux).flatMap((q) => q.foyers), ...D.route.map((v) => v.F), ...Object.values(D.attente).flat().map((a) => a.F)] : reg.foyers; /* un mort d'ici peut être le père de quelqu'un parti vivre ailleurs */
  for (const F of partout) { for (const m of F.membres) for (const p of [m.pere, m.mere, m.feu]) if (p) cite.add(p); if (F.eco?.cr) cite.add(F.eco.cr); }
  for (let tour = 0; tour < 2; tour++) for (const pid of [...cite]) { const o = reg.morts[pid]; if (o) for (const p of [o.pere, o.mere]) if (p) cite.add(p); } /* grands-parents : la parenté se lit sur deux générations */
  const anciens = Object.values(reg.morts).filter((o) => !cite.has(o.pid)).sort((a, b) => a.mort - b.mort), trop = Object.keys(reg.morts).length - Math.round(REGLAGES.mortsGardes * 0.8); for (const o of anciens.slice(0, Math.max(0, trop))) delete reg.morts[o.pid]; return reg; }

// ---------------------------------------------------------------------------- Mariages et naissances
const libre = (m, an) => !m.conj && !m.celib && m.lien !== 'pupille' && (m.veuf ? ageDe(m, an) < REGLAGES.ageRemariageMax : ageDe(m, an) < REGLAGES.ageMariageMax) && ageDe(m, an) >= (m.sexe === 'femme' ? REGLAGES.ageMariageF : REGLAGES.ageMariageH);
const heritier = (m, F, an) => m.lien === 'chef' || (m.lien === 'enfant' && !F.membres.some((o) => o !== m && o.lien === 'enfant' && adulte(o, an) && o.ne < m.ne && (o.conj || o.sexe === 'homme' || m.sexe === 'femme')) && F.membres.some((o) => o.lien === 'chef' && estParent(o, m)));
function marier(D, reg, h, Fh, f, Ff, an, jour, dehors = false) { const faits = []; h.conj = f.pid; f.conj = h.pid; delete h.veuf; delete f.veuf; f.nomNaissance = f.nomNaissance || f.nom; let ou;
  const venir = (m, src, dst) => { const suite = src.membres.filter((o) => o !== m && estParent(m, o) && !adulte(o, an) ); retirer(src, m); dst.membres.push(m); m.fid = dst.id; for (const o of suite) { retirer(src, o); dst.membres.push(o); o.fid = dst.id; } // les jeunes enfants d'un premier lit suivent
    if (!src.membres.some((o) => o.lien !== 'domestique')) { for (const o of src.membres.slice()) { retirer(src, o); dst.membres.push(o); o.fid = dst.id; } fondre(src, dst); reg.foyers = reg.foyers.filter((G) => G !== src); if (!src.pos?.chez) reg.libres.push(src.pos); } else if (m.lien === 'chef') { const s = src.membres.filter((o) => o.lien !== 'domestique' && adulte(o, an)).sort((a, b) => a.ne - b.ne)[0]; if (s) { s.lien = 'chef'; reliens(src, reg); } else { const defunt = m; faits.push(...dissoudre(D, reg, src, defunt, an, jour)); } } };
  const dotDe = (G, part = REGLAGES.dot) => { const q = G.eco && G.eco.ep > 0 ? G.eco.ep * part : 0; if (q) G.eco.ep -= q; return q; };
  if (dehors && !heritier(h, Fh, an)) { const q = dotDe(Fh) + dotDe(Ff); retirer(Fh, h); retirer(Ff, f); f.nom = h.nom; h.metier = h.metier || Fh.metier; f.metier = f.metier || APPOINT_F[Math.floor(hsh(f.pid, 11) * APPOINT_F.length)]; ou = nouveauFoyer(D, reg, h, f, an, Fh.pos, { ep: q, ai: Math.max(0, Math.min(Fh.eco?.ai ?? 1, 2)) }); ou.rang = Fh.rang; ou.metier = h.metier; h.rang = f.rang = ou.rang; reliens(Fh, reg); }
  else if (dehors) { const q = dotDe(Ff); retirer(Ff, f); Fh.membres.push(f); f.fid = Fh.id; if (Fh.eco) Fh.eco.ep += q; f.nom = h.nom; f.lien = 'parent'; reliens(Fh, reg); ou = Fh; }
  else if (heritier(h, Fh, an)) { const q = Ff !== Fh ? dotDe(Ff) : 0; venir(f, Ff, Fh); if (Fh.eco) Fh.eco.ep += q; f.nom = h.nom; f.lien = 'parent'; reliens(Fh, reg); ou = Fh; }
  else if (heritier(f, Ff, an)) { const q = dotDe(Fh); venir(h, Fh, Ff); if (Ff.eco) Ff.eco.ep += q; h.lien = 'parent'; reliens(Ff, reg); ou = Ff; } // il entre gendre dans la maison de sa femme ; la maison garde son nom
  else { const terre = (G) => { if (G.eco && G.eco.terres >= 6) { G.eco.terres--; return 1; } return 0; }, q = dotDe(Fh) + dotDe(Ff), t = terre(Fh) + terre(Ff), pos = Fh.pos; retirer(Fh, h); retirer(Ff, f); f.nom = h.nom; h.metier = h.metier || Fh.metier; f.metier = f.metier || APPOINT_F[Math.floor(hsh(f.pid, 11) * APPOINT_F.length)];
    ou = nouveauFoyer(D, reg, h, f, an, pos, { ep: q, terres: t, ai: Math.max(0, Math.min(Fh.eco?.ai ?? 1, Ff.eco?.ai ?? 1, 2)) }); ou.rang = Fh.rang; ou.metier = h.metier; h.rang = f.rang = ou.rang; if (Fh.rang === 'noble') { ou.metier = null; h.charge = ['commandement', 'administration', 'justice'].includes(h.charge) ? h.charge : ['commandement', 'administration', 'justice'][Math.floor(hsh(h.pid, 12) * 3)]; f.charge = 'maison'; ou.cadette = Fh.nom; } /* branche cadette : sans terres, elle vit d'une charge */ reliens(Fh, reg); reliens(Ff, reg); }
  faits.unshift(note(reg, jour, 'mariage', { epoux: `${h.prenom} ${h.nom}`, epouse: `${f.prenom} ${f.nomNaissance}`, pids: [h.pid, f.pid], foyer: ou.nom, nouveau: ou.cree === an })); return faits; }
function mariages(D, reg, an, jour, dt, voisins = []) { const faits = [], I = indexDe(reg), tous = reg.foyers.filter((F) => !F.institution && !F.eco?.parti).flatMap((F) => F.membres.map((m) => [m, F])), femmes = tous.filter(([m]) => m.sexe === 'femme' && libre(m, an));
  // filles à marier des lieux voisins : on va chercher femme au-dehors quand le lieu n'en offre pas (elle quitte alors les siens)
  const dehors = voisins.flatMap((v) => v.foyers.filter((F) => !F.institution && !F.eco?.parti && !F.chambree).flatMap((F) => F.membres.filter((m) => m.sexe === 'femme' && m.lien === 'enfant' && libre(m, an) && F.membres.some((o) => o.lien === 'chef')).map((m) => [m, F, v])));
  const province = (D.lieux ? Object.values(D.lieux) : []).filter((v) => v !== reg && !voisins.includes(v)).flatMap((v) => v.foyers.filter((F) => F.rang === 'noble' && !F.eco?.parti).flatMap((F) => F.membres.filter((m) => m.sexe === 'femme' && m.lien === 'enfant' && libre(m, an) && F.membres.some((o) => o.lien === 'chef')).map((m) => [m, F, v]))); /* la noblesse se marie à l'échelle de la province */
  for (const [h, Fh0] of tous.filter(([m]) => m.sexe === 'homme' && libre(m, an))) { if (hsh(h.pid, 40 + jour) >= REGLAGES.tauxMariage * dt * (h.veuf ? REGLAGES.remariage : 1) * 2.2 * (reg.logis && reg.foyers.length < reg.logis.total * 0.9 ? REGLAGES.hateMariage : 1)) continue; if (h.conj) continue; const Fh = reg.foyers.find((F) => F.membres.includes(h)); if (!Fh) continue;
    if (!heritier(h, Fh, an) && (Fh.eco?.ep ?? 0) < REGLAGES.installation) continue; /* pas de quoi s'installer : on attend */
    const plein = reg.logis && reg.foyers.length >= reg.logis.total, batir = plein && (Fh.eco?.ep ?? 0) >= REGLAGES.construction * 1.5; /* plus de logis libre : il faut pouvoir bâtir, ou attendre */
    let best = null; for (const [f, Fx, autre] of [...femmes, ...dehors, ...(Fh.rang === 'noble' ? province : [])]) { if (f.conj) continue; const Ff = autre ? (Fx.membres.includes(f) ? Fx : null) : reg.foyers.find((F) => F.membres.includes(f)); if (!Ff || Ff === Fh && !Fh.chambree && lienEntre(h, f, I)) continue; if (Math.abs(RANG[Fh.rang] - RANG[Ff.rang]) > REGLAGES.ecartRangMax || lienEntre(h, f, I) || (h.race || 'humain') !== (f.race || 'humain')) continue; /* on se marie dans son peuple */
      const ecart = ageDe(h, an) - ageDe(f, an), s = 1 - Math.abs(RANG[Fh.rang] - RANG[Ff.rang]) * 0.3 - Math.abs((Fh.eco?.ai ?? 1) - (Ff.eco?.ai ?? 1)) * 0.12 - Math.abs(ecart - 3) * 0.025 - (f.veuf && !h.veuf ? 0.15 : 0) - (autre ? 0.2 : 0) - 0.45 + hsh(h.pid + f.pid, 3) * 0.6; if (s > REGLAGES.seuilAffinite - 0.45 + 0.03 && (!best || s > best.s)) best = { f, Ff, s, autre }; }
    if (!best && Fh.rang === 'noble' && heritier(h, Fh, an) && hsh(h.pid, 95 + jour) < REGLAGES.allianceExterieure * dt * 6) { /* nul parti dans la province : une épouse vient d'une autre province, avec sa dot */
      const pid = nouveauPid(D), f = { pid, cle: pid, fid: Fh.id, lien: 'parent', sexe: 'femme', prenom: PRENOMS_F[Math.floor(hsh(pid, 2) * PRENOMS_F.length)], nom: NOMS_NOBLES[Math.floor(hsh(pid, 3) * NOMS_NOBLES.length)], ne: an - 17 - Math.floor(hsh(pid, 4) * 8), terme: 0, sante: 'robuste', metier: null, pere: null, mere: null, conj: null, rang: 'noble', celib: false, voeu: 2 + Math.floor(hsh(pid, 8) * 5), origine: 'hors province', charge: 'maison' }; f.terme = f.ne + REGLAGES.vieMin + REGLAGES.vieEtendue * hsh(pid, 5); f.nomNaissance = f.nom;
      Fh.membres.push(f); if (Fh.eco) Fh.eco.ep += REGLAGES.dotExterieure; h.conj = pid; f.conj = h.pid; delete h.veuf; f.nom = h.nom; reliens(Fh, reg); faits.push(note(reg, jour, 'mariage', { epoux: `${h.prenom} ${h.nom}`, epouse: `${f.prenom} ${f.nomNaissance}`, pids: [h.pid, pid], foyer: Fh.nom, alliance: 'hors province' })); continue; }
    const neuf = best && !heritier(h, Fh, an) && !heritier(best.f, best.Ff, an); if (neuf && plein && !batir && Fh.membres.length >= REGLAGES.cohabitationMax) continue; if (neuf && plein && !batir) { if (hsh(h.pid, 90 + jour) < 0.75) continue; } else if (neuf && plein && batir) { Fh.eco.ep -= REGLAGES.construction; reg.logis.total++; reg.logis.batis++; note(reg, jour, 'construction', { pour: h.nom }); }
    if (best && best.s >= REGLAGES.seuilAffinite - 0.3) { if (best.autre) { best.f.origine = best.autre.zid; note(best.autre, jour, 'mariage_au_loin', { nom: `${best.f.prenom} ${best.f.nom}`, pid: best.f.pid, vers: reg.zid }); } faits.push(...marier(D, reg, h, Fh, best.f, best.Ff, an, jour, !!best.autre)); } }
  return faits; }
function naissances(D, reg, an, jour, dt) { const faits = [];
  for (const F of reg.foyers) { if (F.eco?.parti) continue; for (const w of F.membres.slice()) { if (w.sexe !== 'femme' || !w.conj) continue; const a = ageDe(w, an), p = F.membres.find((o) => o.pid === w.conj); if (!p || a < REGLAGES.ageFertileMin || a > REGLAGES.ageFertileMax || an - (w.dernier ?? -9) < REGLAGES.espacement || (w.nes || 0) >= (w.voeu ?? 3)) continue;
      if (hsh(w.pid, 70 + jour) >= REGLAGES.fertilite * dt * ((F.eco?.faim ?? 0) > 0.4 ? 0.4 : 1)) continue; const pid = nouveauPid(D), s = hsh(pid, 1) < 0.51 ? 'homme' : 'femme', L = NOMS_PEUPLES[w.race]?.[s] || (s === 'femme' ? PRENOMS_F : PRENOMS_H), pris = F.membres.map((o) => o.prenom); let prenom = L[Math.floor(hsh(pid, 2) * L.length)]; for (let i = 0; pris.includes(prenom) && i < L.length; i++) prenom = L[(L.indexOf(prenom) + 1) % L.length];
      const ai = F.eco?.ai ?? F.aisance, e = { pid, cle: pid, fid: F.id, lien: 'enfant', sexe: s, prenom, nom: p.nom, ...(w.race && w.race !== 'humain' ? { race: w.race } : {}), ne: an, terme: hsh(pid, 3) < REGLAGES.mortaliteInfantile ? an + 0.1 + hsh(pid, 4) * 5 : an + REGLAGES.vieMin + REGLAGES.vieEtendue * hsh(pid, 5), sante: hsh(pid, 6) < 0.55 ? 'robuste' : 'fragile', metier: null, pere: p.pid, mere: w.pid, conj: null, rang: F.rang, celib: hsh(pid, 7) < REGLAGES.celibat, voeu: Math.floor(hsh(pid, 8) * (REGLAGES.enfantsMax + 1)), place: hsh(pid, 9) < 0.7,
        instruction: F.rang === 'noble' && ai >= 2 ? 'precepteur' : F.temple && (ai >= 2 || (ai === 1 && hsh(pid, 10) < 0.3)) ? 'temple' : null };
      F.membres.push(e); w.dernier = an; w.nes = (w.nes || 0) + 1; faits.push(note(reg, jour, 'naissance', { pid, nom: `${prenom} ${p.nom}`, foyer: F.nom })); } }
  return faits; }

/* Anoblissement : pas de quota. Un titre s'acquiert là où il y a des institutions (une ville) : par la fortune tenue des
   années (on paie le titre à la ville), ou par le service — sergent blanchi sous le harnois, scribe au service du conseil.
   Le titre, la fortune et la terre restent trois choses : l'anobli garde ses affaires ; le noble ruiné garde son titre. */
function anoblir(reg, an, jour, dt) { const faits = [];
  for (const F of reg.foyers) { const E = F.eco; if (!E || F.institution) continue; E.richeDepuis = E.ai >= 3 ? (E.richeDepuis ?? an) : undefined; if (!F.ville || F.rang === 'noble' || F.rang === 'marginal' || E.parti) continue; const chef = F.membres.find((m) => m.lien === 'chef'); if (!chef) continue; const a = ageDe(chef, an);
    const fortune = F.rang === 'bourgeois' && E.richeDepuis !== undefined && an - E.richeDepuis >= REGLAGES.richeDepuis && E.ep > REGLAGES.prixTitre * 2, service = (chef.sergent && a >= 45) || (chef.metier === 'Scribe' && E.ai >= 2 && a >= 48); if (!fortune && !service) continue;
    if (hsh(F.id, 950 + jour) >= REGLAGES.anoblissement * dt * (service && !fortune ? 0.5 : 1)) continue; if (fortune) { E.ep -= REGLAGES.prixTitre; if (reg.caisse) reg.caisse.ville += REGLAGES.prixTitre; }
    F.rang = 'noble'; F.anobli = an; F.ancienMetier = F.metier; for (const m of F.membres) { if (m.lien !== 'domestique') m.rang = 'noble'; } chef.charge = chef.sergent ? 'commandement' : chef.metier === 'Scribe' ? 'administration' : 'administration'; const cj = F.membres.find((m) => m.pid === chef.conj); if (cj) cj.charge = 'maison';
    faits.push(note(reg, jour, 'anoblissement', { foyer: F.nom, id: F.id, voie: fortune ? 'fortune' : 'service' })); }
  return faits; }

// Un pas démographique d'un lieu (tous les REGLAGES.etape jours) : la faim use, les morts, les naissances, les mariages.
export function pasDemographique(D, reg, jour, an, voisins = [], fleaux = {}) { const dt = REGLAGES.etape / 400, faits = [], epi = fleaux.epidemie || 0, guerre = fleaux.guerre || 0, disette = (fleaux.couverture ?? 1) < 0.92; cadre(reg, an);
  for (const F of reg.foyers.slice()) { if (F.eco?.parti) continue; const faim = F.eco?.faim ?? 0;
    for (const m of F.membres.slice()) { const ag = ageDe(m, an); /* épidémie : surtout les petits et les vieux ; guerre : les hommes en âge de porter les armes */
      if ((epi || guerre) && hsh(m.pid, 900 + jour) < dt * (epi * (ag < 6 || ag >= 60 ? 2 : 1) + (m.sexe === 'homme' && ag >= 16 && ag < 46 ? guerre : 0))) { m.terme = an; m.causeMort = guerre && m.sexe === 'homme' && ag >= 16 && ag < 46 && hsh(m.pid, 901 + jour) < guerre / (guerre + epi + 1e-9) ? 'guerre' : 'épidémie'; }
      if (faim > 0.4 && hsh(m.pid, 905 + jour) < REGLAGES.mortFaim * dt * faim * (ag < 6 || ag >= 60 ? 2.5 : 1)) { m.terme = an; m.causeMort = 'faim'; }
      if (faim > 0.5) m.terme -= REGLAGES.faimMortalite * dt * (ageDe(m, an) < 6 || ageDe(m, an) >= 60 ? 2 : 1); if (an >= m.terme && reg.foyers.includes(F) && F.membres.includes(m)) faits.push(...deces(D, reg, F, m, an, jour)); }
    // un enfant devenu adulte quitte la tutelle ; un adolescent placé apprend le métier de la maison
    for (const m of F.membres) { if (m.lien === 'pupille' && ageDe(m, an) >= 16) { m.lien = F.institution ? 'pupille' : 'parent'; if (F.institution && reg.foyers.includes(F)) { retirer(F, m); const N = nouveauFoyer(D, reg, m, null, an, F.pos, { ep: 3 }); N.metier = m.metier = 'Journalier'; } } if (!m.metier && m.lien === 'enfant' && ageDe(m, an) >= 18 && F.metier) m.metier = F.metier; } }
  faits.push(...naissances(D, reg, an, jour, dt * (disette ? REGLAGES.natDisette : 1)), ...mariages(D, reg, an, jour, dt, voisins), ...anoblir(reg, an, jour, dt));
  /* Trop de bras pour l'ouvrage du lieu : des jeunes sans établissement s'en vont — vers un lieu voisin connu où l'on embauche, sinon au loin. Leur identité est gardée. */
  if ((reg.pression ?? 1) < REGLAGES.seuilExode) for (const F of reg.foyers.slice()) { if (F.institution || F.eco?.parti || F.rang === 'noble') continue; for (const m of F.membres.slice()) { const a = ageDe(m, an); if (m.conj || m.lien === 'chef' || m.lien === 'domestique' || a < 17 || a > 30 || heritier(m, F, an)) continue;
      if (hsh(m.pid, 960 + jour) >= REGLAGES.exode * dt * (1 - reg.pression) * 6) continue; retirer(F, m); delete m.emploi; const v = voisins.filter((q) => (q.pression ?? 1) >= 0.97)[0];
      if (v) { const N = nouveauFoyer(D, reg, m, null, an, F.pos, { ep: 4 }); N.metier = m.metier = m.metier || 'Journalier'; reg.foyers = reg.foyers.filter((G) => G !== N); if (!N.pos?.chez) reg.libres.push(N.pos); D.route.push({ F: N, de: reg.zid, vers: v.zid, nomVers: v.zid, depart: jour, arrivee: jour + 2, detours: 0 }); faits.push(note(reg, jour, 'exode', { pid: m.pid, nom: `${m.prenom} ${m.nom}`, vers: v.zid })); }
      else { reg.morts[m.pid] = { pid: m.pid, prenom: m.prenom, nom: m.nom, sexe: m.sexe, ne: m.ne, mort: an, loin: true, pere: m.pere, mere: m.mere, metier: m.metier || F.metier, ...(m.race ? { race: m.race } : {}) }; reg.partis = (reg.partis || 0) + 1; faits.push(note(reg, jour, 'exode', { pid: m.pid, nom: `${m.prenom} ${m.nom}`, vers: 'au loin' })); } } }
  /* Un lieu dépeuplé attire : des logis vides, de l'ouvrage pour tous, des terres sans maître — une famille vient s'y établir. */
  { const vides = reg.logis.total - reg.foyers.length, part = vides / Math.max(1, reg.logis.total); const pers = reg.foyers.reduce((s, F) => s + F.membres.length, 0), ecoF = reg.foyers.filter((F) => F.eco), mis = ecoF.length ? ecoF.filter((F) => F.eco.ai === 0).length / ecoF.length : 0; /* les colons ne viennent que si le lieu peut les porter : en dessous de son peuplement d'origine, sans disette ni fléau, avec de la terre ou de l'ouvrage libres, et sans misère générale */
    if (part > REGLAGES.vacanceColons && pers < reg.pers0 * 0.9 && (reg.pression ?? 1) >= 0.99 && !epi && !guerre && !disette && mis < REGLAGES.misereMaxColons && (reg.domaine.terres >= 2 || reg.emplois > pers * 0.45) && hsh(reg.zid, 970 + jour) < REGLAGES.colons * dt * part * 4) {
      const nom = NOMS_COLONS[Math.floor(hsh(reg.zid, 971 + jour) * NOMS_COLONS.length)], pers = (sexe, age, k) => { const pid = nouveauPid(D), L = sexe === 'femme' ? PRENOMS_F : PRENOMS_H; return { pid, cle: pid, lien: 'parent', sexe, prenom: L[Math.floor(hsh(pid, 2) * L.length)], nom, ne: an - age - hsh(pid, 3), terme: an + Math.max(8, REGLAGES.vieMin + REGLAGES.vieEtendue * hsh(pid, 5) - age), sante: hsh(pid, 6) < 0.6 ? 'robuste' : 'fragile', metier: null, pere: null, mere: null, conj: null, rang: 'peuple', celib: false, voeu: 2 + Math.floor(hsh(pid, 8) * 5), origine: 'ailleurs', place: true }; };
      const h = pers('homme', 22 + Math.floor(hsh(reg.zid, 972 + jour) * 10)), f = pers('femme', 19 + Math.floor(hsh(reg.zid, 973 + jour) * 9)), terre = Math.min(3, reg.domaine.terres); h.conj = f.pid; f.conj = h.pid; f.nomNaissance = NOMS_COLONS[Math.floor(hsh(f.pid, 9) * NOMS_COLONS.length)];
      h.metier = terre >= 2 ? 'Fermier' : 'Journalier'; f.metier = APPOINT_F[Math.floor(hsh(f.pid, 11) * APPOINT_F.length)]; reg.domaine.terres -= terre; const N = nouveauFoyer(D, reg, h, f, an, reg.foyers[0]?.pos, { ep: 20, terres: terre, betail: terre ? 1 : 0 }); N.metier = h.metier; N.origine = 'ailleurs';
      for (let k = 0, n = Math.floor(hsh(N.id, 4) * 3); k < n; k++) { const e = pers(hsh(N.id, 20 + k) < 0.5 ? 'homme' : 'femme', 1 + k * 2 + Math.floor(hsh(N.id, 30 + k) * 2)); e.pere = h.pid; e.mere = f.pid; e.lien = 'enfant'; e.fid = N.id; N.membres.push(e); f.nes = (f.nes || 0) + 1; } reliens(N, reg);
      faits.push(note(reg, jour, 'colons', { foyer: N.nom, id: N.id, membres: N.membres.length, terres: terre })); } }
  if (reg.caisse) { const n = reg.foyers.length; reg.caisse.ville = Math.min(reg.caisse.ville, REGLAGES.caisseVille * n); reg.caisse.temple = Math.min(reg.caisse.temple, REGLAGES.caisseTemple * n); }
  if (Math.floor(jour / 30) !== Math.floor((jour - REGLAGES.etape) / 30)) { const L = reg.foyers.filter((F) => F.eco && !F.institution); for (const f of embaucher(L, Object.fromEntries(L.map((F) => [F.id, F.eco])), an)) faits.push(note(reg, jour, f.type, f)); } /* une fois par mois : les patrons embauchent */
  reg.foyers = reg.foyers.filter((F) => F.membres.length || F.institution); reg.jourDemo = jour; return faits; }

// ---------------------------------------------------------------------------- Migrations : le foyer voyage vraiment
// Départ : le foyer quitte le registre de son lieu avec ses membres, son argent, ses biens transportables (bétail,
// outils) et ses dettes ; terres et atelier sont vendus à vil prix. Il est en route jusqu'à son jour d'arrivée.
export function partir(D, reg, F, jour, dest, km) { const E = F.eco; if (E) { E.ep += (E.terres * VALEUR.terres + E.atelier * VALEUR.atelier) * 0.5; reg.domaine.terres += E.terres; reg.domaine.atelier += E.atelier; E.terres = 0; E.atelier = 0; E.parti = null; E.cr = null; }
  for (const G of reg.foyers) if (G.eco?.cr === F.id) G.eco.creancierAuLoin = dest.zid; reg.foyers = reg.foyers.filter((G) => G !== F); if (!F.pos?.chez) reg.libres.push(F.pos);
  const v = { F, de: reg.zid, vers: dest.zid, nomVers: dest.nom, depart: jour, arrivee: jour + Math.max(1, Math.ceil(km / REGLAGES.routeKmJour)), detours: 0 }; D.route.push(v); note(reg, jour, 'depart', { foyer: F.nom, id: F.id, vers: dest.nom, membres: F.membres.length }); return v; }
// Un jour de route pour tous les foyers en chemin. risque(v) : péril de la route (0 à 1) ; mieux(v) : null, ou une
// autre destination { zid, nom, km } si celle visée ne vaut plus le voyage. Renvoie les faits du jour.
export function jourDeRoute(D, jour, an, { risque = () => 0, mieux = () => null } = {}) { const faits = [];
  for (const v of D.route.slice()) { const F = v.F, r = risque(v);
    if (hsh(F.id, 500 + jour) < REGLAGES.perilRoute * (0.3 + r * 3)) { const E = F.eco, perte = E ? Math.round(E.ep * (0.3 + 0.4 * hsh(F.id, 501 + jour))) : 0; if (E) { E.ep -= perte; if (E.betail && hsh(F.id, 502 + jour) < 0.5) E.betail--; } faits.push({ jour, type: 'route_pillage', foyer: F.nom, id: F.id, perte });
      if (r > 0.4 && hsh(F.id, 503 + jour) < 0.25) { const m = F.membres.filter((o) => ageDe(o, an) >= 16).sort((a, b) => a.ne - b.ne)[0]; if (m && F.membres.length > 1) { F.membres = F.membres.filter((o) => o !== m); (D.mortsRoute ??= []).push({ pid: m.pid, prenom: m.prenom, nom: m.nom, mort: an, sur: 'la route' }); if (D.mortsRoute.length > 100) D.mortsRoute.shift(); const cj = F.membres.find((o) => o.conj === m.pid); if (cj) { cj.conj = null; cj.veuf = an; cj.feu = m.pid; } if (m.lien === 'chef') { const s = F.membres.filter((o) => ageDe(o, an) >= 16).sort((a, b) => a.ne - b.ne)[0] || F.membres[0]; s.lien = 'chef'; } faits.push({ jour, type: 'route_mort', foyer: F.nom, id: F.id, nom: `${m.prenom} ${m.nom}` }); } } }
    if (jour < v.arrivee) continue; const autre = v.detours < REGLAGES.detoursMax ? mieux(v) : null;
    if (autre) { v.detours++; v.vers = autre.zid; v.nomVers = autre.nom; v.arrivee = jour + Math.max(1, Math.ceil(autre.km / REGLAGES.routeKmJour)); faits.push({ jour, type: 'route_detour', foyer: F.nom, id: F.id, vers: autre.nom }); continue; }
    D.route = D.route.filter((x) => x !== v); faits.push({ jour, type: 'arrivee', foyer: F.nom, id: F.id, de: v.de, vers: v.vers, membres: F.membres.length });
    const reg = D.lieux[v.vers]; if (reg) installerArrivant(reg, F, jour, v.de); else (D.attente[v.vers] ??= []).push({ F, jour, de: v.de }); }
  return faits; }
// Installation d'un foyer arrivé : un logis libre s'il y en a, sinon aux abords ; il garde ses membres et leurs identités.
export function installerArrivant(reg, F, jour, de) { F.lieu = reg.zid; F.origine = de; F.pos = reg.libres.length ? reg.libres.shift() : { ...(reg.foyers[reg.foyers.length - 1]?.pos || { x: 0, z: 6 }), chez: true }; F.ville = reg.foyers[0]?.ville ?? F.ville; F.temple = reg.foyers[0]?.temple ?? F.temple; if (F.eco) { F.eco.mis = 0; F.eco.parti = null; F.eco.journal.push({ jour, type: 'arrivee', de }); } for (const m of F.membres) m.fid = F.id; reg.foyers.push(F); lier(reg); note(reg, jour, 'arrivee', { foyer: F.nom, id: F.id, de, membres: F.membres.length }); }
export function accueillirAttente(D, zid, jour) { const reg = D.lieux[zid], L = D.attente[zid]; if (!reg || !L) return 0; for (const a of L) installerArrivant(reg, a.F, jour, a.de); delete D.attente[zid]; return L.length; }

// ---------------------------------------------------------------------------- Mesures (simulateur, tests, interface)
export function mesures(reg, an) { const P = reg.foyers.flatMap((F) => F.membres), cl = [0, 0, 0, 0], rg = { marginal: 0, peuple: 0, bourgeois: 0, noble: 0 }; let ep = 0, de = 0, terres = 0, betail = 0, ateliers = 0;
  for (const F of reg.foyers) { rg[F.rang] += F.membres.length; if (F.eco) { cl[F.eco.ai] += F.membres.length; ep += F.eco.ep; de += F.eco.de; terres += F.eco.terres; betail += F.eco.betail; ateliers += F.eco.atelier; } } terres += reg.domaine?.terres || 0;
  const ages = [0, 0, 0, 0]; for (const m of P) { const a = ageDe(m, an); ages[a < 13 ? 0 : a < 18 ? 1 : a < 60 ? 2 : 3]++; }
  return { nobles: reg.foyers.filter((F) => F.rang === 'noble').length, anoblis: reg.foyers.filter((F) => F.anobli).length, logis: reg.logis?.total ?? 0, emplois: reg.emplois ?? 0, pression: +(reg.pression ?? 1).toFixed(2), caisses: Math.round((reg.caisse?.ville || 0) + (reg.caisse?.temple || 0)), embauches: P.filter((m) => m.emploi).length, personnes: P.length, foyers: reg.foyers.length, taille: +(P.length / Math.max(1, reg.foyers.length)).toFixed(2), ages, aisance: cl, rangs: rg, maries: P.filter((m) => m.conj).length, veufs: P.filter((m) => m.veuf && !m.conj).length, epargne: Math.round(ep), dettes: Math.round(de), terres, betail, ateliers }; }
// Contrôle de cohérence : chaque personne dans un seul foyer, conjoints réciproques, un chef par foyer, pas de doublon
export function verifier(D) { const err = [], vus = new Set(); const voir = (F, ou) => { if (!F.institution && F.membres.length && F.membres.filter((m) => m.lien === 'chef').length !== 1) err.push(`${ou} ${F.id} : ${F.membres.filter((m) => m.lien === 'chef').length} chef(s)`); for (const m of F.membres) { if (vus.has(m.pid)) err.push('doublon ' + m.pid); vus.add(m.pid); if (m.fid !== F.id) err.push(`${m.pid} : fid ${m.fid} ≠ ${F.id}`); } };
  for (const zid in D.lieux) { const reg = D.lieux[zid], I = indexDe(reg); for (const F of reg.foyers) voir(F, zid); for (const F of reg.foyers) for (const m of F.membres) if (m.conj) { const c = I.get(m.conj); if (!c || c.mort || c.conj !== m.pid) err.push(`${m.pid} : conjoint ${m.conj} non réciproque`); } }
  for (const v of D.route) voir(v.F, 'route'); for (const zid in D.attente) for (const a of D.attente[zid]) voir(a.F, 'attente'); return err; }

// ---------------------------------------------------------------------------- Le jour d'un lieu connu
// Économie des foyers, départs réels, puis (tous les REGLAGES.etape jours) démographie. L : la localité lue dans la
// simulation provinciale ; voisins : [{ id, zid, nom, couverture, prixPain, km }]. Renvoie les faits du jour.
export function jourDuLieu(D, reg, jour, an, L, voisins = []) { cadre(reg, an); const Fs = reg.foyers.filter((F) => F.eco), etats = Object.fromEntries(Fs.map((F) => [F.id, F.eco]));
  if (reg.pressionJour == null || jour - reg.pressionJour >= REGLAGES.etape) { reg.pression = pressionDe(reg, an); reg.pressionJour = jour; }
  const faits = jourDesFoyers(Fs, etats, { ...L, pression: (L.pression ?? 1) * (reg.pression ?? 1) }, { jour, an, voisins, domaine: reg.domaine, caisse: reg.caisse });
  for (const F of Fs) if (F.eco.parti) { const v = voisins.find((q) => q.id === F.eco.parti.vers); if (v && F.membres.length) partir(D, reg, F, jour, { zid: v.zid, nom: v.nom }, v.km ?? 20); else F.eco.parti = null; }
  if (reg.jourDemo == null || jour - reg.jourDemo >= REGLAGES.etape) faits.push(...pasDemographique(D, reg, jour, an, voisins.map((v) => D.lieux[v.zid]).filter((r) => r && r !== reg), { epidemie: L.epidemie, guerre: L.guerre, couverture: L.couverture }));
  reg.jour = jour; return faits; }
// Donne un état économique aux foyers qui n'en ont pas (création du registre) : installation à l'équilibre
export function doter(reg, an) { const L = reg.foyers.filter((F) => !F.eco && !F.institution); if (!L.length) return; const etats = {}; installerEco(L, etats, an); for (const F of L) F.eco = etats[F.id]; }

// ---------------------------------------------------------------------------- Niveau agrégé : toute la province, par mois
// lieux : [{ id, pop, couverture, degats, x, z, connu (registre ou rien) }], lus dans la simulation provinciale. Tient pour
// chaque localité sa population, sa part de misère, ses naissances, ses décès, ses départs et ses arrivées. Un lieu connu
// tire sa part de misère de ses foyers réels : ils sont un échantillon de cette population, pas une population à part.
export const AGREGE = { natalite: 0.034, mortalite: 0.032, surmortalite: 0.09, exode: 0.12, exodeDegats: 0.06, misereBase: 0.18 }; // taux annuels
export function moisAgrege(D, lieux, jour) { const dt = 30 / 400, A = (D.agg ??= {});
  for (const l of lieux) { const a = (A[l.id] ??= { pop: l.pop, misere: AGREGE.misereBase, naissances: 0, deces: 0, departs: 0, arrivees: 0 }), manque = Math.max(0, 1 - (l.couverture ?? 1));
    const n = a.pop * AGREGE.natalite * dt * (1 - manque), m = a.pop * (AGREGE.mortalite + AGREGE.surmortalite * manque) * dt, ex = a.pop * (AGREGE.exode * manque + AGREGE.exodeDegats * (l.degats || 0)) * dt;
    a.pop += n - m; a.naissances += n; a.deces += m; const cible = l.connu ? null : Math.min(0.9, AGREGE.misereBase + manque * 0.8 + (l.degats || 0) * 0.4);
    if (l.connu) { const L = l.connu.foyers.filter((F) => F.eco), tot = L.reduce((s, F) => s + F.membres.length, 0); if (tot) a.misere = L.filter((F) => F.eco.ai === 0).reduce((s, F) => s + F.membres.length, 0) / tot; } else a.misere += (cible - a.misere) * 0.1;
    if (ex > 0.5) { const v = lieux.filter((q) => q !== l && (q.couverture ?? 1) > (l.couverture ?? 1) + 0.05).sort((p, q) => Math.hypot(p.x - l.x, p.z - l.z) - Math.hypot(q.x - l.x, q.z - l.z))[0]; if (v) { const b = (A[v.id] ??= { pop: v.pop, misere: AGREGE.misereBase, naissances: 0, deces: 0, departs: 0, arrivees: 0 }); a.pop -= ex; a.departs += ex; b.pop += ex; b.arrivees += ex; } } }
  D.aggJour = jour; return A; }

/* Réparation d'un registre relu d'une sauvegarde : remet d'aplomb ce qui peut l'être sans rien inventer — rattachement
   au foyer, conjoints non réciproques, foyer sans chef ou à plusieurs chefs, foyers vides, doublons. Rend le nombre de
   corrections ; verifier(D) doit ensuite être vide. */
export function reparer(D) { let n = 0; D.route ??= []; D.attente ??= {}; D.lieux ??= {}; const vus = new Set();
  const soigner = (F) => { F.membres = (F.membres || []).filter((m) => { if (!m?.pid || vus.has(m.pid)) { n++; return false; } vus.add(m.pid); return true; }); for (const m of F.membres) if (m.fid !== F.id) { m.fid = F.id; n++; }
    const chefs = F.membres.filter((m) => m.lien === 'chef'); if (!F.institution && F.membres.length) { if (chefs.length > 1) for (const m of chefs.slice(1)) { m.lien = 'parent'; n++; } if (!chefs.length) { const s = F.membres.filter((m) => m.lien !== 'domestique').sort((a, b) => a.ne - b.ne)[0] || F.membres[0]; s.lien = 'chef'; n++; } } };
  for (const zid in D.lieux) { const reg = D.lieux[zid]; reg.foyers ??= []; reg.morts ??= {}; reg.libres ??= []; reg.journal ??= []; for (const F of reg.foyers) soigner(F); const avant = reg.foyers.length; reg.foyers = reg.foyers.filter((F) => F.membres.length || F.institution); n += avant - reg.foyers.length; lier(reg); cadre(reg);
    const I = indexDe(reg); for (const F of reg.foyers) for (const m of F.membres) if (m.conj) { const c = I.get(m.conj); if (!c || c.mort || c.conj !== m.pid) { if (c && !c.mort && !c.conj) c.conj = m.pid; else { m.conj = null; } n++; } } }
  for (const v of D.route) soigner(v.F); D.route = D.route.filter((v) => v.F.membres.length); for (const zid in D.attente) for (const a of D.attente[zid]) soigner(a.F); return n; }

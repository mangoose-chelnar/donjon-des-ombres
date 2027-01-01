// Les habitants : chacun a un métier, une maison, un lieu de travail et une journée réglée par l'heure.
// La journée varie avec la saison (on travaille plus tard l'été), le jour de la semaine (marché le Marktag,
// office et repos le Festag), le temps qu'il fait (sous la pluie, ceux du dehors restent à l'abri) et les
// événements (la nuit et sous alerte, chacun rentre et le guet tient les portes). Les trajets suivent les rues.
// Seuls les habitants proches de la compagnie marchent vraiment ; les autres sont replacés d'un coup.
import { lanterneDeRue } from './buildings.js';
import { NUIT, estNuit, estBrune, voyageDeNuit, raisonDehors, hebergementCherche, gensDeNuit, METIERS_DE_NUIT, serviceDuGuet } from './nuit.js';
import { equiperVoyageur } from './montures-rendu.js';
import { passageVehicule } from './montures.js';
import { seasonOf, dateOf, doy, doyOf, YEAR, WEEK } from './calendar.js';
import { createActor } from './models.js';
import { anDe, corveeDuJour, effortDe, PNJ_MODELS, TAILLE } from './foyers.js';
import { mendie } from './foyers-economie.js';
import { apparenceDe, gesteDe, momentDe, peupleDe } from './apparence.js';
import { METIERS, activiteDePoste, apparenceMetier } from './metiers.js';
import { marcheOuvert, affluence } from './marches.js';
/* Tenues dynamiques (pack V3.2) : ce qui entoure un habitant — heure, pluie, froid, fête, alerte, deuil dans sa maison, faim */
const deuils = new WeakMap();
function enDeuil(F, an) { if (!F?.reg) return false; const c = deuils.get(F); if (c && Math.abs(c.an - an) < 0.02) return c.v; const ids = new Set(F.membres.map((m) => m.pid)); let v = false; for (const pid in F.reg.morts) { const o = F.reg.morts[pid]; if (o.loin || an - o.mort > 0.5) continue; if (F.membres.some((m) => m.pere === pid || m.mere === pid || m.feu === pid) || ids.has(o.pere) || ids.has(o.mere)) { v = true; break; } } deuils.set(F, { an, v }); return v; }
function envTenue(n, ctx) { const saison = ctx.season || seasonOf(ctx.time); return { heure: (ctx.time / 60) % 24, pluie: ['pluie', 'orage'].includes(ctx.weather), froid: saison === 'hiver' || ctx.weather === 'neige', fete: ctx.fest?.kind || null, alerte: !!ctx.alert, deuil: enDeuil(n.foyer, anDe(ctx.time / 1440)), affame: (n.foyer?.eco?.faim ?? 0) > 0.4, grade: n.grade }; }
function revetir(n, z) { const m = n.membre, M = n.moment, old = n.actor; n.tenueCle = M.cle; if (!old?.estPersonnage) return;
  const spec = apparenceDe(m.pid || m.cle, n.sexe, n.ans ?? 30, { rang: n.rang, aisance: n.aisance, metier: n.age === 'enfant' ? null : n.job, grade: M.contexte === 'guet' ? n.grade : M.contexte === 'maison' || M.contexte === 'soir' || M.contexte === 'fete' || M.contexte === 'office' ? null : n.grade, lien: m.lien, sante: m.sante, saison: ctx0.saison, race: m.race, ...M });
  const neuf = createActor({ kind: 'perso', spec }, n.h || 1.76, 'npc:' + n.id), parent = old.obj.parent; neuf.obj.position.copy(old.obj.position); neuf.obj.rotation.copy(old.obj.rotation); neuf.obj.visible = old.obj.visible; neuf.pose(n.walking ? 'walk' : 'idle'); neuf.activite(old.geste()); if (parent) { parent.remove(old.obj); parent.add(neuf.obj); }
  n.actor = neuf; n.sprite = neuf.obj; n.art = { kind: 'perso', spec }; n.face = spec.portrait; }
const ctx0 = { saison: null };
export { PNJ_MODELS, TAILLE };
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
  Scieur: 'atelier', Tanneur: 'atelier', Charpentier: 'atelier', Tonnelier: 'atelier', 'Négociant': 'marche', 'Sage-femme': 'atelier', Fossoyeur: 'cimetiere',
};
/* Ce qu'on voit faire à l'atelier, métier par métier */
const OUVRAGE = { Scieur: 'scie des planches', Tanneur: 'gratte les peaux', Charpentier: 'taille une poutre', Tonnelier: 'cercle un tonneau', 'Sage-femme': 'prépare ses linges et ses simples', Cordonnier: 'bat le cuir sur sa forme', Potier: 'tourne un pot', Tisserande: 'tisse à son métier', Tailleur: 'coud à sa fenêtre', Scribe: 'copie un acte', Apprenti: "balaie l'atelier", Servante: 'fait le ménage de la maison' };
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
// Ce que fait un habitant à cette heure. ctx : { time, weather (type), alert, fest, season }. Renvoie { at, inside, label }.
// La journée dépend d'abord de qui il est : un enfant joue, apprend ou aide ; un adolescent est en apprentissage ; un
// ancien va au temple, s'assied sur la place et fait la sieste ; un noble se lève tard, se promène, reçoit ; un bourgeois
// tient ses heures et son rang ; les humbles commencent tôt et finissent tard. Les adultes au travail suivent leur métier,
// avec les usages de leur sexe et de leur condition (corvée d'eau, marché, auberge du soir).
export function activity(n, ctx) { if (n.fonction && !n.membre && METIERS[n.fonction]) return activiteDePoste(n.fonction, n.id, { heure: (ctx.time / 60) % 24 + (hsh(n.id, 1) - 0.5) * 0.5, jourSemaine: dateOf(ctx.time).wd, jour: Math.floor(ctx.time / 1440), alerte: !!ctx.alert, pluie: ['pluie', 'orage', 'neige'].includes(ctx.weather), fete: ctx.fest?.kind }); /* qui tient un poste public suit l'horaire de sa fonction */
  const age = n.age || 'adulte', rang = n.rang || 'peuple', ais = n.aisance ?? 1, noble = rang === 'noble', F0 = n.sexe === 'femme', lui = F0 ? 'elle' : 'lui', e2 = F0 ? 'e' : '', M = n.membre || {}, Fy = n.foyer;
  const day = Math.floor(ctx.time / 1440), an = anDe(ctx.time / 1440), hour = (ctx.time / 60) % 24, h = hour + (hsh(n.id, 1) - 0.5) * 0.8, u = (k) => hsh(n.id, day * 31 + 300 + k), wd = dateOf(ctx.time).wd, bad = ['pluie', 'orage', 'neige'].includes(ctx.weather), F = ctx.fest, season = ctx.season || seasonOf(ctx.time), w0 = HOURS[season][0];
  const chez = (label, inside = true) => ({ at: 'home', inside, label }), calme = !ctx.alert && !(F && F.kind !== 'foire');
  const corvee = Fy && calme && corveeDuJour(Fy, day, an) === M.cle, genre = JOBS[Fy?.metier] || 'atelier'; // l'eau du jour : à qui le tour dans la maison
  if (ctx.alert && age !== 'adulte' && !n.grade) return chez(age === 'enfant' ? 'se cache sous le lit' : `s'est enfermé${e2} chez ${lui}`);
  if (age === 'enfant') { // lever 7 h, coucher tôt ; jamais à l'auberge ; à l'abri quand il pleut
    if (h < 7 || h >= 19.5) return chez('dort');
    if (F && F.kind === 'crainte' && h >= 15) return chez('reste près des siens');
    if (F && F.kind === 'joie' && h >= 11) return { at: 'plaza', label: 'court entre les tables de la fête' };
    if (h < 7.8) return chez('avale sa bouillie', false);
    if (wd === 7 && h >= 7.5 && h < 10) return { at: 'temple', label: "s'ennuie à l'office" };
    if (corvee && h < 8.9) return { at: 'well', label: "porte l'eau pour la maison" };
    if (h >= 12 && h < 13) return chez('dîne en famille');
    if (mendie(Fy?.eco) && !bad && h >= 9 && h < 17 && u(19) < 0.6) return { at: 'plaza', label: 'tend la main aux passants' };
    if (bad) return chez(ais === 0 ? 'trie des pois près du feu' : 'joue près du feu');
    if (wd !== 7 && h < 12) { // le matin : l'étude si la famille le peut et qu'il y a où apprendre ; sinon on aide la maison
      if (M.instruction === 'precepteur') return chez('prend sa leçon avec le précepteur');
      if (M.instruction === 'temple') return h >= 8.5 ? { at: 'temple', label: 'apprend ses lettres auprès du prêtre' } : chez('cherche son ardoise', false);
      if ((n.ans ?? 8) < 7) return chez('joue dans les jupes de sa mère', false);
      return genre === 'champs' ? { at: 'field', label: season === 'automne' ? 'glane derrière les moissonneurs' : 'garde les oies' } : genre === 'marche' ? { at: 'plaza', label: "aide à l'étal" } : genre === 'atelier' ? chez("balaie l'atelier", false) : genre === 'mendiant' ? { at: 'plaza', label: 'tend la main aux passants' } : chez('aide à la maison', false); }
    if (h >= 18) return chez('rentre souper', false);
    return noble ? chez('joue au jardin', false) : u(2 + Math.floor(h / 2)) < 0.6 ? { at: 'plaza', label: F0 ? 'joue à la marelle' : 'joue aux osselets' } : chez('joue devant la porte', false); }
  if (age === 'ancien' && !n.job && !(noble && ['terres', 'justice'].includes(M.charge))) { // retiré : lever avant l'aube, temple, banc sur la place, sieste, coucher tôt
    if (h < 5.5 || h >= 19.8) return chez('dort');
    if (F && F.kind === 'crainte' && h >= 14) return h < 16.5 ? { at: 'temple', label: `prie pour les siens (${F.name})` } : chez('égrène ses prières');
    if (F && F.kind === 'joie' && h >= 11 && h < 19) return { at: 'plaza', label: 'regarde danser les jeunes' };
    if (h < 7) return chez('rallume le feu', false);
    if (h < 8.2 || (wd === 7 && h < 10)) return { at: 'temple', label: wd === 7 ? "à l'office du Festag" : 'à la prière du matin' };
    if (corvee && h < 9.2) return { at: 'well', label: "tire l'eau, à petits seaux" };
    if (h >= 12 && h < 13) return chez('dîne');
    if (h >= 13 && h < 15) return chez('fait la sieste');
    if (bad) return chez('reste au coin du feu');
    if (h >= 18.5) return chez('soupe et se couche');
    if (noble) return h < 12 ? chez('dicte son courrier') : { at: 'plaza', label: 'se promène à petits pas' };
    if (ais === 0 && u(3) < 0.4) return { at: 'temple', label: "demande l'aumône sur le parvis" };
    if (Fy && Fy.membres.some((o) => o.lien === 'enfant' && an - o.ne >= 1 && an - o.ne < 7) && u(15) < 0.5) return chez('garde les petits', false);
    if (!F0 && h >= 15.5 && u(4) < 0.35) return { at: 'tavern', inside: u(5) < 0.5, label: "raconte ses campagnes à l'auberge" };
    return u(6 + Math.floor(h / 3)) < 0.6 ? { at: 'plaza', label: F0 ? 'tricote sur le banc de la place' : 'cause sur le banc de la place' } : chez(F0 ? 'file devant sa porte' : 'taille un bâton devant sa porte', false); }
  if (age === 'adolescent' && !n.grade) { // en apprentissage : journée un peu plus courte, courses pour le maître ; le soir, la place
    if (h < 6.2 || h >= 21) return chez('dort');
    if (corvee && h >= w0 - 0.3 && h < w0 + 0.9) return { at: 'well', label: "tire l'eau du jour" };
    if (noble || !n.job) { // jeunesse sans métier : leçons si la famille le peut, sinon la maison
      if (F && F.kind === 'joie' && h >= 11) return { at: 'plaza', label: 'danse à la fête' };
      if (!noble && ais < 2) return h < 12 ? chez('aide à la maison', false) : h < 13 ? chez('dîne') : bad || h >= 19 ? chez('veille au coin du feu') : { at: 'plaza', label: 'cherche à se placer chez un maître' };
      if (h < 8.5) return chez('fait sa toilette'); if (wd === 7 && h < 10) return { at: 'temple', label: "à l'office, au premier rang" };
      if (h < 12) return chez(F0 ? 'apprend la musique et le maintien' : 'apprend les armes et le latin'); if (h < 13) return chez('dîne');
      if (bad || h >= 18.5) return chez('lit près de la fenêtre'); return { at: 'plaza', label: F0 ? 'se promène avec sa gouvernante' : 'se promène, la main sur sa dague neuve' }; }
    const a = activiteMetier(n, ctx, { debut: 0.5, fin: -1, taverne: 0.04, marche: 0.15 });
    if (a.at === 'tavern') return { at: 'plaza', label: 'traîne sur la place avec les autres apprentis' };
    if (!ctx.alert && !bad && h >= 9 && h < 11 && u(7) < 0.3) return { at: 'plaza', label: 'fait une course pour son maître' };
    return a; }
  if (noble && !n.job) { // la noblesse a ses charges : terres, justice, commandement, administration, maison
    const c = M.charge, ruine = ais < 2;
    if (ctx.alert) return c === 'commandement' ? { at: 'gate', label: 'commande la défense des portes' } : chez('fait barrer ses portes');
    if (h < (c === 'commandement' ? 6 : 7.5) || h >= 22.5) return chez('dort');
    if (F && F.kind === 'crainte' && h >= 16) return chez('fait dire des prières dans sa maison');
    if (F && F.kind === 'joie' && h >= 11 && h < 22) return h < 15 ? { at: 'plaza', label: 'préside le banquet' } : { at: 'plaza', label: 'regarde la fête depuis les premiers bancs' };
    if (h < 8.6 && c !== 'commandement') return chez(ruine ? "s'habille seul" + e2 : 'se fait habiller'); if (wd === 7 && h < 11.5) return { at: 'temple', label: "à l'office, au banc seigneurial" };
    if (h >= 12.5 && h < 14) return chez('dîne à sa table');
    if (h >= 19) return chez(ruine ? "soupe d'un bouillon, dans sa vaisselle d'argent" : 'soupe aux chandelles');
    if (c === 'justice') return (wd === 2 || wd === 5) && h < 12.5 ? { at: 'plaza', label: 'rend la justice sur la place' } : h < 12.5 ? chez('instruit les plaintes') : u(8) < 0.5 ? { at: 'temple', label: 'consulte le prêtre sur un serment' } : chez('rédige ses sentences');
    if (c === 'commandement') return h < 9 ? { at: 'gate', label: 'inspecte le guet aux portes' } : h < 12.5 ? { at: 'plaza', label: 'fait manœuvrer la milice' } : u(8) < 0.5 ? { at: 'gate', label: 'vérifie les murs et les rôles de garde' } : chez('reçoit les rapports des sergents', false);
    if (c === 'administration') return h < 12.5 ? (wd === 5 ? { at: 'plaza', label: 'fait lever les taxes du Bezahltag' } : chez('tient les registres de la ville')) : u(8) < 0.5 ? { at: 'plaza', label: 'siège au conseil' } : chez('reçoit les maîtres des métiers', false);
    if (c === 'terres') return bad ? chez('compte les redevances') : h < 12.5 ? chez('reçoit ses fermiers', false) : season === 'hiver' ? chez('règle les baux') : { at: 'field', label: 'parcourt ses terres' };
    if (c === 'maison') return bad ? chez(ruine ? 'reprise le linge de la maison' : 'dirige ses gens') : h < 12.5 ? (wd === 2 ? { at: 'plaza', label: ruine ? 'fait son marché elle-même, le menton haut'.replace('elle-même', F0 ? 'elle-même' : 'lui-même') : 'fait son marché, suivi' + e2 + ' de ses gens' } : chez(ruine ? 'tient sa maison sans domestique' : 'dirige ses gens')) : u(10) < 0.5 ? { at: 'plaza', label: 'fait ses visites' } : { at: 'temple', label: 'porte ses aumônes au temple' };
    return bad ? chez('lit au coin du feu') : h < 12.5 ? { at: 'plaza', label: 'se promène, salué' + e2 + ' de tous' } : !F0 && u(9) < 0.3 ? { at: 'away', inside: true, label: 'parti à la chasse' } : chez('reçoit ses visites'); }
  if (!n.job) { // sans métier : tient la maison
    if (ctx.alert) return chez(`s'est barricadé${e2} chez ${lui}`);
    if (h < 6 || h >= 21.5) return chez('dort');
    if (F && F.kind === 'joie' && h >= 11 && h < 21) return { at: 'plaza', label: 'banquette sur la place' };
    if (wd === 7 && h >= 7.5 && h < 10) return { at: 'temple', label: "à l'office du Festag" };
    if (corvee && h < w0 + 1) return { at: 'well', label: "tire l'eau du jour" };
    if (h >= 12 && h < 13) return chez('dîne'); if (bad) return chez('tient la maison');
    if (wd === 2 && h < 12) return { at: 'plaza', label: 'fait son marché' };
    return h < 18 ? chez('tient la maison', u(11 + Math.floor(h / 3)) < 0.5) : chez('soupe en famille'); }
  // la misère durable pousse à tendre la main : la maison n'a plus ni épargne, ni bien à vendre, ni crédit
  if (mendie(Fy?.eco) && calme && !n.grade && h >= w0 + 1 && h < 18 && u(17 + Math.floor(h / 4)) < 0.65) return { at: u(18) < 0.5 ? 'temple' : 'plaza', label: "demande l'aumône, faute d'ouvrage" };
  /* réactions visibles : quand la maison a faim, on fait la queue au temple pour le pain des pauvres ; après une attaque, on vient aux nouvelles sur la place */
  if ((Fy?.eco?.faim ?? 0) > 0.3 && Fy.temple && calme && !n.grade && h >= 9 && h < 11) return { at: 'temple', label: 'attend la distribution de pain', poste: 'file', geste: 'repos' };
  if ((ctx.etat?.degats ?? 0) > 0.12 && calme && !n.grade && h >= 17 && h < 18.2 && u(23) < 0.35) return { at: 'plaza', label: "vient aux nouvelles de l'attaque", geste: 'parler' };
  // au travail : son métier, réglé par les besoins de sa maison (bouches à nourrir, aisance), son grade, son âge
  const ef = Fy ? effortDe(Fy, an) : 0, maitre = rang === 'bourgeois' && M.lien === 'chef', vieux = age === 'ancien';
  const P = { debut: -ef * 0.6 + (maitre ? 0.5 : 0) + (vieux ? 1 : 0), fin: ef * 0.8 - (maitre ? 0.3 : 0) - (vieux ? 2 : 0), taverne: ais === 0 ? 0.12 : F0 ? 0.14 : maitre ? 0.18 : 0.3, marche: M.lien === 'conjoint' || M.lien === 'domestique' ? 0.6 : undefined };
  if (corvee && h >= w0 + P.debut - 0.7 && h < w0 + P.debut + 0.4) return { at: 'well', label: "tire l'eau du jour" }; // avant l'ouvrage
  if (vieux && calme && h >= 13 && h < 14.6) return chez('fait la sieste');
  if (n.grade === 'recrue' && calme && !bad && h >= 8.5 && h < 11) return { at: 'plaza', label: 'apprend le maniement de la pique' };
  if (ef > 0.5 && calme && !bad && h >= 18.6 && h < 20 && season !== 'hiver' && u(14) < 0.4) return { at: 'field', label: 'ramasse du bois mort' };
  const a = activiteMetier(n, ctx, P);
  if (n.grade === 'veteran' && /ronde/.test(a.label)) return { at: 'gate', label: 'tient le corps de garde' }; // les rondes sont pour les jeunes
  if (n.grade === 'sergent' && a.at === 'gate' && calme && u(16) < 0.5) return { at: 'plaza', label: 'relève les postes' };
  return a; }

function activiteMetier(n, ctx, P) {
  const day = Math.floor(ctx.time / 1440), date = dateOf(ctx.time), hour = (ctx.time / 60) % 24, h = hour + (hsh(n.id, 1) - 0.5) * 1.2, kind = JOBS[n.job || n.title] || 'atelier', guard = kind === 'garde', F0 = n.sexe === 'femme', lui = F0 ? 'elle' : 'lui';
  const u = (k) => hsh(n.id, day * 31 + k), wd = date.wd, season = ctx.season || seasonOf(ctx.time), [w0b, w1b] = HOURS[season], w0 = w0b + (P.debut || 0), w1 = w1b + (P.fin || 0), out = ['champs', 'bois', 'eau', 'marche', 'mendiant'].includes(kind);
  const bad = ['pluie', 'orage', 'neige'].includes(ctx.weather);
  if (ctx.alert) return guard ? { at: 'gate', label: 'tient la porte, en armes' } : { at: 'home', inside: true, label: `s'est barricadé${F0 ? 'e' : ''} chez ${lui}` };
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
    if (guard) return guet(n, hour, ctx, true);
    if (h >= 21.6 && h < 23.3 && u(2) < (P?.taverne ?? 0.12) * 1.5) return { at: 'tavern', inside: true, label: "s'attarde à l'auberge" }; /* l'auberge est le seul endroit animé : ceux qui y vont d'ordinaire y restent tard */
    return { at: 'home', inside: true, label: 'dort' };
  }
  if (h < w0) return { at: 'home', label: 'se prépare devant sa porte' };
  if (guard) { const g = guet(n, hour, ctx, false); return g.service && wd === 2 && h < 13 && g.at !== 'gate' ? { at: 'plaza', label: 'surveille le marché' } : g; }
  if (wd === 7) { // Festag : office le matin, repos ensuite
    if (h >= 7.5 && h < 10) return { at: 'temple', label: "à l'office du Festag" };
    if (h < 18) return bad || u(4) < 0.3 ? { at: 'home', inside: true, label: `se repose chez ${lui}` } : u(4) < 0.65 ? { at: 'plaza', label: 'flâne sur la place' } : { at: 'tavern', inside: u(5) < 0.6, label: "boit à l'auberge" };
  }
  if (h >= 12 && h < 13) return u(6) < 0.25 ? { at: 'tavern', inside: true, label: "dîne à l'auberge" } : { at: 'home', inside: true, label: `dîne chez ${lui}` };
  if (h < w1) { // heures de travail
    if (wd === 2 && h < 13 && kind !== 'marche' && u(7) < (P.marche ?? (kind === 'champs' ? 0.45 : 0.3))) return { at: 'plaza', label: kind === 'champs' ? 'vend ses produits au marché' : 'fait son marché', poste: kind === 'champs' ? 'vendeur' : 'client', geste: kind === 'champs' ? 'parler' : 'porter' };
    if (bad && out && u(8) < 0.65) return u(9) < 0.3 ? { at: 'tavern', inside: true, label: "attend à l'auberge que le temps se lève" } : { at: 'home', inside: true, label: "reste à l'abri" };
    if (season === 'hiver' && kind === 'champs' && u(10) < 0.5) return { at: 'home', inside: u(11) < 0.6, label: 'répare ses outils' };
    if (kind === 'champs') return { at: 'field', label: season === 'automne' ? 'rentre la récolte' : season === 'printemps' ? 'laboure et sème' : season === 'été' ? 'fauche et sarcle' : 'cure les fossés' };
    if (kind === 'bois') return { at: 'away', inside: true, label: F0 ? 'partie pour la journée' : 'parti pour la journée' };
    if (kind === 'eau') return { at: 'well', label: n.job === 'Lavandière' || n.title === 'Lavandière' ? 'bat le linge' : "porte l'eau" };
    if (kind === 'marche') return marcheOuvert({ heure: h, jourSemaine: wd, fete: F?.kind, alerte: ctx.alert, pop: ctx.pop }).ouvert ? { at: 'plaza', label: 'tient son étal', poste: 'vendeur', geste: 'parler' } : { at: 'home', inside: u(13) < 0.5, label: 'range ses marchandises' }; /* à l'étal aux heures du marché, pas autrement */
    if (!bad && u(22 + Math.floor(h)) < affluence({ heure: h, jourSemaine: wd, fete: F?.kind, alerte: ctx.alert, pop: ctx.pop }) * 0.5 && wd !== 2) return { at: 'plaza', label: 'fait son marché', poste: 'client', geste: 'porter' }; /* en ville, un peu de monde aux étals chaque jour */
    if (kind === 'ecurie') return { at: 'stable', label: (n.job || n.title) === 'Postillon' ? 'attelle la diligence' : 'panse les chevaux du relais' };
    if (kind === 'mendiant') return { at: u(12) < 0.5 ? 'temple' : 'plaza', label: "demande l'aumône" };
    if (kind === 'cimetiere') return { at: 'temple', label: 'creuse une fosse au cimetière' };
    return { at: 'home', inside: u(13 + Math.floor(h / 2)) < 0.7, label: OUVRAGE[n.job || n.title] || "travaille à l'atelier" };
  }
  // le soir
  if (h >= 20.8) return { at: 'home', label: `rentre chez ${lui}` };
  const e = u(14);
  if (bad) return e < 0.4 ? { at: 'tavern', inside: true, label: "boit à l'auberge" } : { at: 'home', inside: true, label: 'veille au coin du feu' };
  return e < (P.taverne ?? 0.3) ? { at: 'tavern', inside: e < 0.2, label: "boit à l'auberge" } : e < 0.55 ? { at: 'plaza', label: 'cause sur la place' } : e < 0.75 ? { at: 'home', label: 'prend le frais devant sa porte' } : { at: 'home', inside: true, label: `soupe chez ${lui}` };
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
function spotOf(n, at, z, geste = 'repos', jour = 0, poste = null) {
  /* au marché : le vendeur derrière un étal, le client devant, tournés l'un vers l'autre */
  if (poste && z.etals?.length && (at === 'plaza' || !at)) { const e = z.etals[Math.floor(hsh(n.id, 61 + (poste === 'client' ? jour : 0)) * z.etals.length)], k = (hsh(n.id, 62) - 0.5) * 1.6, tx = -Math.sin(e.a), tz = Math.cos(e.a); return poste === 'vendeur' ? { x: e.vx + tx * k, z: e.vz + tz * k, face: { x: e.cx, z: e.cz } } : { x: e.cx + tx * k * 1.3 - Math.cos(e.a) * hsh(n.id, 63) * 1.2, z: e.cz + tz * k * 1.3 - Math.sin(e.a) * hsh(n.id, 63) * 1.2, face: { x: e.x, z: e.z } }; }
  if(at==='plaza' && z.ateliers?.[n.id]) return z.ateliers[n.id];
  const cfg = z.cfg, j = (k, r) => (hsh(n.id, k) - 0.5) * 2 * r, P = z.people;
  const front = (b, d = 2.2) => { const fx = b.rot != null ? Math.sin(b.rot) : { e: 1, w: -1 }[b.door] || 0, fz = b.rot != null ? Math.cos(b.rot) : { s: 1, n: -1 }[b.door] || 0, dd = (b.rot != null ? b.d : fx ? b.w : b.d) / 2; return { x: b.x + fx * (dd + d) + j(21, 2.2) * fz, z: b.z + fz * (dd + d) - j(21, 2.2) * fx }; };
  const nearestB = (list) => list.slice().sort((a, b) => Math.hypot(a.x - n.home.x, a.z - n.home.z) - Math.hypot(b.x - n.home.x, b.z - n.home.z))[0];
  const plaza = () => { const p = cfg.plaza || { x: 0, z: 0, r: 8 }, a = hsh(n.id, 22) * 6.283, r = 2.5 + hsh(n.id, 23) * Math.max(1, p.r - 3.5); return { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; };
  /* Vie collective (pack V3.3) : sur la place, on ne se tient pas chacun dans son coin. Ceux qui causent forment de petits
     cercles, les enfants jouent ensemble, les recrues s'alignent pour l'exercice, on danse en rond les jours de fête, on
     s'assied côte à côte sur les bancs ; au temple, les fidèles se rangent face au portail. Chaque jour, d'autres groupes. */
  if (at === 'plaza' || !at) { const p = cfg.plaza || { x: 0, z: 0, r: 8 }, cz = z.id + ':' + jour, R = Math.max(1.5, p.r - 3.5), pt = (a, d) => ({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d });
    if (geste === 'parler' || geste === 'repos') { const N = Math.max(2, Math.round(p.r / 4.5)), g = Math.floor(hsh(n.id, 50 + jour) * N), c = pt(hsh(cz + 'c' + g, 1) * 6.283, 2.2 + hsh(cz + 'c' + g, 2) * R), a = hsh(n.id, 51) * 6.283, d = 0.75 + hsh(n.id, 55) * 0.35; return { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, face: c }; }
    if (geste === 'jouer') { const g = Math.floor(hsh(n.id, 52 + jour) * 2), c = pt(hsh(cz + 'j' + g, 1) * 6.283, 2 + hsh(cz + 'j' + g, 2) * R * 0.8), a = hsh(n.id, 51) * 6.283; return { x: c.x + Math.cos(a) * 1.3, z: c.z + Math.sin(a) * 1.3, face: c }; }
    if (geste === 'exercice') { const a = hsh(z.id, 53) * 6.283, c = pt(a, R + 1), i = Math.floor(hsh(n.id, 53) * 8) - 3.5, tx = -Math.sin(a), tz = Math.cos(a); return { x: c.x + tx * i * 1.15, z: c.z + tz * i * 1.15, face: pt(a, R - 4) }; } /* en ligne, face au sergent */
    if (geste === 'danser') { const a = hsh(n.id, 56) * 6.283; return { ...pt(a, Math.min(3.2, R)), face: p }; }
    if (geste === 'assis') { const a = Math.floor(hsh(n.id, 57) * 14) / 14 * 6.283 + hsh(z.id, 58), q = pt(a, p.r - 1.2), k = (Math.floor(hsh(n.id, 59) * 3) - 1) * 0.62; return { x: q.x - Math.sin(a) * k, z: q.z + Math.cos(a) * k, face: p }; } /* trois par banc, tournés vers la place */
    if (geste === 'mendier') { const a = Math.floor(hsh(n.id, 60) * 6) / 6 * 6.283; return { ...pt(a, p.r - 0.8), face: p }; } }
  if (at === 'temple' && poste === 'file') { const b = nearestB(P.temples); if (b) { const fx = b.rot != null ? Math.sin(b.rot) : { e: 1, w: -1 }[b.door] || 0, fz = b.rot != null ? Math.cos(b.rot) : { s: 1, n: -1 }[b.door] || 0, dd = (b.rot != null ? b.d : fx ? b.w : b.d) / 2, i = Math.floor(hsh(n.id, 64) * 14); return { x: b.x + fx * (dd + 1.6 + i * 0.75) + fz * (hsh(n.id, 65) - 0.5) * 0.3, z: b.z + fz * (dd + 1.6 + i * 0.75) - fx * (hsh(n.id, 65) - 0.5) * 0.3, face: b }; } } /* une file, du portail vers la place */
  if (at === 'temple' && geste === 'prier') { const b = nearestB(P.temples); if (b) { const fx = b.rot != null ? Math.sin(b.rot) : { e: 1, w: -1 }[b.door] || 0, fz = b.rot != null ? Math.cos(b.rot) : { s: 1, n: -1 }[b.door] || 0, dd = (b.rot != null ? b.d : fx ? b.w : b.d) / 2, i = Math.floor(hsh(n.id, 54) * 30), rang = Math.floor(i / 6), col = i % 6 - 2.5; return { x: b.x + fx * (dd + 2.6 + rang * 1.05) + fz * col * 0.9, z: b.z + fz * (dd + 2.6 + rang * 1.05) - fx * col * 0.9, face: b }; } } /* en rangs devant le portail */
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
// Le guet : trois quarts (nuit.js : serviceDuGuet). Hors de son quart, le garde dort ; à l'heure de la relève, celui qui
// monte va prendre son poste à la porte et celui qui descend rentre. La ronde passe par la place, la porte, le puits et
// l'auberge, un quart d'heure à chaque endroit. Sous alerte, tout le monde est à son poste.
function guet(n, hour, ctx, nuit) { const S = serviceDuGuet({ cle: n.id, rang: n.guetRang ?? 0, effectif: n.guetN ?? 1, heure: hour }); if (ctx.alert) return { at: 'gate', label: 'tient la porte, en alerte', service: true };
  if (S.releve === 'monte') return { at: 'gate', label: 'vient prendre la relève', service: true }; if (S.releve === 'descend') return { at: 'gate', label: 'passe les consignes à la relève', service: true };
  if (!S.service) return hour >= 19 && hour < 21.5 && hsh(n.id, 71) < 0.4 ? { at: 'tavern', inside: true, label: 'boit sa solde, son quart fini' } : { at: 'home', inside: true, label: hour >= 21.5 || hour < 6 ? 'dort, son quart fini' : 'se repose, hors de son quart' };
  if (S.poste === 'ronde') { const ou = ['plaza', 'gate', 'well', 'tavern'][Math.floor(ctx.time / 15 + hsh(n.id, 72) * 4) % 4]; return { at: ou, label: nuit ? 'fait sa ronde de nuit, lanterne à la main' : 'fait sa ronde', service: true }; }
  return S.poste === 'porte' ? { at: 'gate', label: nuit ? 'monte la garde à la porte' : 'garde la porte', service: true } : { at: 'gate', label: 'veille au corps de garde', service: true }; }
export function updatePeople(z, ctx) {
  if (z.indoor || !z.npcs?.length) return;
  if (!z.guetFait) { z.guetFait = true; const Gs = z.npcs.filter((n) => (JOBS[n.job || n.title] || '') === 'garde'); Gs.forEach((n, i) => { n.guetRang = i; n.guetN = Gs.length; }); } /* l'effectif du guet est celui des gardes du lieu */
  if (!z.people) { // préparation du lieu
    const cfg = z.cfg, B = cfg.buildings || [];
    z.people = { graph: graphOf(cfg), cursor: 0, last: ctx.time, taverns: B.filter((b) => b.use === 'tavern'), stables: B.filter((b) => b.use === 'stable' && !b.dep), temples: B.filter((b) => b.kind === 'temple'), well: B.find((b) => b.kind === 'well') || null,
      fields: [...(cfg.yards || []).filter((y) => ['potager', 'enclos', 'verger'].includes(y.kind)), ...(z.stream?.champsTravail ? z.stream.champsTravail() : (cfg.fields || []).map((f) => ({ x: f.x, z: f.z, hw: f.w / 2, hd: f.d / 2 })))],
      list: z.npcs.filter((n) => n.home && n.role === 'villager') };
    for (const n of z.people.list) n.fresh = true;
  }
  const P = z.people, jump = Math.abs(ctx.time - P.last) > 20; P.last = ctx.time; // un saut dans le temps (repos, voyage) : tout le monde est replacé
  const L = P.list, per = Math.min(L.length, 24); let plans = 0; ctx0.saison = ctx.season || seasonOf(ctx.time); ctx.etat = z.conseq?.etat || null; ctx.pop = z.place?.pop || 0; /* l'état du lieu (dégâts, pénurie) et sa taille : pour le marché et les rassemblements */
  for (let k = 0; k < (jump ? L.length : per); k++) { // chacun reconsidère ce qu'il fait, à tour de rôle
    const n = L[P.cursor = (P.cursor + 1) % L.length], a = activity(n, ctx), key = a.at + (a.inside ? '!' : '');
    n.doing = a.label; n.actor?.activite?.(a.geste || gesteDe(a.label)); n.moment = n.membre ? momentDe(a, envTenue(n, ctx)) : null; if (n.it) n.it.label = `Parler à ${n.name} (${n.title.toLowerCase()}, ${a.label})`;
    if (key === n.goalKey && !n.fresh && !jump) continue;
    const s = spotOf(n, a.at, z, a.geste || gesteDe(a.label), Math.floor(ctx.time / 1440), a.poste); n.faceTo = s.face || null; const far = Math.hypot(n.x - ctx.pos.x, n.z - ctx.pos.z) > 150 && Math.hypot(s.x - ctx.pos.x, s.z - ctx.pos.z) > 150;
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
    if (n.moment && n.moment.cle !== n.tenueCle && (n.inside || d > 28 || n.tenueCle === undefined)) revetir(n, z); /* on change de tenue hors de vue : chez soi, ou au loin */
    const vis = !n.inside && d < 230; n.actor.obj.visible = vis; if (n.it) n.it.hidden = !vis;
    if (vis && d < 110) { if (!n.path && d < 4.5) n.actor.face(Math.atan2(ctx.pos.x - n.x, ctx.pos.z - n.z)); else if (n.path) n.actor.face(n.yaw || 0); else if (n.faceTo) n.actor.face(Math.atan2(n.faceTo.x - n.x, n.faceTo.z - n.z)); /* immobile, on regarde son groupe ; on ne se tourne vers le voyageur que s'il s'approche */ n.actor.update(ctx.dt, ctx.light, false); }
  }
}
function place(n, z) { n.actor.obj.position.set(n.x, z.heightAt(n.x, n.z), n.z); if (n.it) { n.it.x = n.x; n.it.z = n.z; } }

// ---------------------------------------------------------------------------
// La vie sur les routes. Autour de la compagnie, des voyageurs vont d'un lieu à l'autre : paysans, colporteurs,
// pèlerins, marchands, patrouilles. Chacun suit sa route, dit d'où il vient, où il va et ce qu'il transporte ;
// plus la voie est importante, plus on y croise de monde. Personne ne voyage de nuit, sous l'orage ou sous alerte.
// ---------------------------------------------------------------------------
const SD = { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' }, vieux = (model, plus = {}) => (t) => ({ kind: 'model', model, tint: t, ...plus });
/* Ceux qu'on croise sur les routes : chacun a sa fonction (allure, horizon, sujets de dialogue). min : rang de route à partir duquel on le rencontre ; nuit : seulement à la brune */
const WAYFARERS = [
  { title: 'Paysan', min: 0, fonction: 'fermier', geste: 'porter', art: vieux('rogue_hooded'), does: (a, b, p) => `porte ${p} de ${a} au marché de ${b}` },
  { title: 'Colporteur', min: 0, fonction: 'colporteur', art: vieux('mage', { hide: ['Mage_Hat'] }), does: (a, b) => `va de porte en porte, de ${a} à ${b}, sa balle sur le dos` },
  { title: 'Vagabond', min: 0, fonction: 'vagabond', art: vieux('rogue_hooded'), does: (a, b) => `traîne ses savates de ${a} vers ${b}, sans rien qui l'y attende` },
  { title: 'Berger', min: 0, fonction: 'berger', art: vieux('rogue_hooded'), does: (a, b) => `change ses bêtes de pâture, entre ${a} et ${b}` },
  { title: 'Pèlerin', min: 1, fonction: 'pelerin', art: vieux('mage', { hide: ['Mage_Hat'] }), does: (a, b) => `marche de ${a} vers le sanctuaire de ${b}` },
  { title: 'Charretier', min: 1, fonction: 'charretier', geste: 'porter', art: vieux('barbarian'), does: (a, b, p) => `roule ${p} de ${a} à ${b}` },
  { title: 'Messager', min: 1, fonction: 'messager', art: vieux('rogue_hooded'), does: (a, b) => `porte un pli scellé de ${a} à ${b}, sans s'attarder` },
  { title: 'Marchand', min: 2, fonction: 'marchand', art: vieux('barbarian'), does: (a, b, p) => `mène ${p} de ${a} à ${b}` },
  { title: 'Éclaireur', min: 2, fonction: 'eclaireur', art: vieux('rogue_hooded'), does: (a, b) => `reconnaît la route entre ${a} et ${b} pour la garnison` },
  { title: 'Patrouilleur', min: 2, fonction: 'patrouilleur', art: () => ({ kind: 'model', model: 'sd_patrouilleur', clips: SD }), does: (a, b) => `patrouille la route entre ${a} et ${b}` },
  { title: 'Postillon', min: 2, fonction: 'postillon', art: vieux('rogue_hooded'), does: (a, b) => `mène la diligence de ${a} à ${b}, des voyageurs plein la caisse` },
  { title: 'Contrebandier', min: 0, fonction: 'contrebandier', nuit: true, art: vieux('rogue_hooded'), does: (a, b) => `dit porter du sel de ${a} à ${b}, et presse le pas` },
];
const FEMMES = ['Berta', 'Dietlinde', 'Frida', 'Hedwig', 'Jutta', 'Lene', 'Notburga', 'Petra'];
const NAMES = ['Anselm', 'Berta', 'Conrad', 'Dietlinde', 'Emmerich', 'Frida', 'Gunther', 'Hedwig', 'Ignaz', 'Jutta', 'Karl', 'Lene', 'Matthias', 'Notburga', 'Oswin', 'Petra'];
// Un prénom du pays, toujours le même pour une même clé (convois-joueur.js : le marchand d'un convoi)
export function prenomStable(cle) { const name = NAMES[Math.floor(hsh(String(cle), 41) * NAMES.length)]; return { name, fem: FEMMES.includes(name) }; }
// Gens de la nuit : ceux qu'une ville fait vivre après la tombée du jour (nuit.js : gensDeNuit, selon sa taille et l'heure).
// Détaillés seulement là où se trouve le joueur ; ils disparaissent au matin. Le veilleur fait sa ronde, les autres se
// tiennent près de la place et de l'auberge.
// Une personne de la nuit : toujours la même pour un même lieu et un même métier (dehors comme dans la salle de l'auberge)
export function creerGenDeNuit(g, x, zz) { const u = (k) => hsh(g.id, k), M = METIERS[g.fonction], prenom = (g.femme ? FEMMES : NAMES.filter((q) => !FEMMES.includes(q)))[Math.floor(u(5) * (g.femme ? FEMMES.length : NAMES.length - FEMMES.length))], app = apparenceMetier(g.id, g.fonction, { sexe: g.femme ? 'femme' : 'homme', ans: Math.round(M.age[0] + u(6) * (M.age[1] - M.age[0])) }); if (!app) return null;
  const n = { id: g.id, name: prenom, title: M.nom[g.femme ? 1 : 0], role: 'nightfolk', fonction: g.fonction, race: 'humain', face: app.portrait, x, z: zz, doing: METIERS_DE_NUIT[g.fonction].lieu, nuit: true }; n.actor = createActor({ kind: 'perso', spec: app }, g.femme ? 1.69 : 1.76, 'npc:' + g.id); n.actor.activite?.(M.geste || 'repos'); n.sprite = n.actor.obj; n.it = { kind: 'npc', npc: n.id, x, z: zz, r: 3.4, label: `Parler à ${n.name} (${n.title.toLowerCase()})` }; return n; }
// Ceux qui sont dans la salle de l'auberge à cette heure : les habitants que leur emploi du temps y met (« trinque »,
// « s'attarde », « boit sa solde »…) et les gens de la nuit dont c'est la place. Ce sont les mêmes personnes que dehors.
export function clientsDeLaSalle(habitants, lieu, ctx, max = 10) { const hour = (ctx.time / 60) % 24, out = []; for (const n of habitants) { if (out.length >= max) break; if (n.role === 'traveller' || n.role === 'nightfolk' || !n.name) continue; let a = null; try { a = activity(n, ctx); } catch { a = null; } if (a?.at === 'tavern' && a.inside) out.push({ n, doing: a.label }); }
  const nuit = ctx.alert ? [] : gensDeNuit(lieu, hour).filter((g) => METIERS_DE_NUIT[g.fonction].lieu === 'auberge' && g.fonction !== 'videur'); return { habitants: out, nuit }; } /* le videur est à la porte, dehors : jamais deux fois */
// Les lieux de la nuit d'un bourg, choisis une fois parmi ses maisons réelles : l'établissement (une maison proche de la
// place, dans les villes qui en ont un) et le logis de chacun. Rien n'est construit : une lanterne et une enseigne.
function lieuxDeNuit(z) { if (z.nuitLieux) return z.nuitLieux; const B = z.cfg.buildings || [], pz = z.cfg.plaza, maisons = B.filter((b) => b.kind === 'house' && (b.use || 'house') === 'house' && !b.etat && !b.dep), devant = (b, d = 2.2) => { const fx = b.rot != null ? Math.sin(b.rot) : { e: 1, w: -1 }[b.door] || 0, fz = b.rot != null ? Math.cos(b.rot) : { s: 1, n: -1 }[b.door] || 0, dd = (b.rot != null ? b.d : fx ? b.w : b.d) / 2; return { x: b.x + fx * (dd + d), z: b.z + fz * (dd + d), fx, fz }; };
  const proches = maisons.map((b) => [b, Math.hypot(b.x - pz.x, b.z - pz.z)]).filter((q) => q[1] > (pz.r || 10) + 8 && q[1] < 140).sort((a, b) => a[1] - b[1]), etab = z.place.pop >= METIERS_DE_NUIT.tenancier_plaisir.taille && proches.length ? proches[Math.floor(hsh(z.place.id, 81) * Math.min(6, proches.length))][0] : null, L = (z.nuitLieux = { maisons, devant, etab, taverne: B.find((b) => b.use === 'tavern') || null });
  if (etab) { const p = devant(etab, 0.6), l = lanterneDeRue(), x = p.x - p.fz * 1.4, zz = p.z + p.fx * 1.4; l.position.set(x, z.heightAt(x, zz), zz); l.rotation.y = Math.atan2(p.fz, -p.fx); z.group.add(l); (z.lanternes ||= []).push({ x, z: zz }); z.interactables.push({ kind: 'sign', text: 'Une lanterne, des volets clos, de la musique étouffée. Maison de plaisir : on n’y entre pas sans être connu.', x: p.x, z: p.z, r: 2.6, label: 'Regarder la maison à la lanterne' }); }
  return L; }
// Gens de la nuit : ceux qu'une ville fait vivre après la tombée du jour (nuit.js : gensDeNuit, selon sa taille et l'heure).
// Détaillés seulement là où se trouve le joueur. Chacun a son logis (une maison du bourg) : il en sort à son heure,
// gagne son poste par les rues, et y rentre quand sa nuit est finie. Le veilleur tourne : place, porte, puits, auberge.
export function updateGensDeNuit(z, ctx) { if (z.indoor || !z.place?.pop || !z.cfg?.plaza || !z.people?.graph) return; const N = (z.gensDeNuit ||= new Map()), hour = (ctx.time / 60) % 24, K = lieuxDeNuit(z), pz = z.cfg.plaza;
  const L = ctx.alert ? [] : gensDeNuit({ id: z.place.id, pop: z.place.pop }, hour).filter((g) => METIERS_DE_NUIT[g.fonction].lieu !== 'auberge' || g.fonction === 'videur'), ids = new Set(L.map((g) => g.id)); /* musiciens et joueurs sont dans la salle (game.js : peuplerSalle) ; le videur se tient à la porte */
  const retirer = (n) => { z.group.remove(n.actor.obj); N.delete(n.id); const i = z.npcs.indexOf(n); if (i >= 0) z.npcs.splice(i, 1); const j = z.interactables.indexOf(n.it); if (j >= 0) z.interactables.splice(j, 1); };
  const poste = (g, n) => { const u = (k) => hsh(g.id, k), t = K.taverne && K.devant(K.taverne, 2.4), e = K.etab && K.devant(K.etab, 1.6), anneau = (f) => { const a = u(3) * 6.2832, r = (pz.r || 10) * f + 3; return { x: pz.x + Math.cos(a) * r, z: pz.z + Math.sin(a) * r }; };
    if (g.fonction === 'veilleur') { const tour = ['plaza', 'gate', 'well', 'tavern'][Math.floor(ctx.time / 15 + u(72) * 4) % 4]; return spotOf({ ...n, home: n.logis || { x: pz.x, z: pz.z } }, tour, z, 'garde', Math.floor(ctx.time / 1440)); }
    if (g.fonction === 'videur' && t) return { x: t.x + t.fz * 1.6, z: t.z - t.fx * 1.6 }; if (g.fonction === 'compagnie') return t ? { x: t.x - t.fz * (2.5 + u(4) * 3), z: t.z + t.fx * (2.5 + u(4) * 3) } : anneau(0.75); if ((g.fonction === 'tenancier_plaisir' || g.fonction === 'portier') && e) return g.fonction === 'portier' ? { x: e.x + e.fz * 1.1, z: e.z - e.fx * 1.1 } : { x: e.x - e.fz * 1.1, z: e.z + e.fx * 1.1 }; return anneau(g.fonction === 'courtisan' ? 1.6 : 1.2); };
  for (const g of L) { let n = N.get(g.id); if (!n) { const logis = g.fonction === 'tenancier_plaisir' && K.etab ? K.etab : K.maisons.length ? K.maisons[Math.floor(hsh(g.id, 83) * K.maisons.length)] : null, d0 = logis ? K.devant(logis, 1.2) : { x: pz.x, z: pz.z }; n = creerGenDeNuit(g, d0.x, d0.z); if (!n) continue; n.logis = logis; n.g = g; z.group.add(n.actor.obj); z.npcs.push(n); z.interactables.push(n.it); N.set(g.id, n); n.cleBut = null; }
    n.rentre = false; const cle = g.fonction === 'veilleur' ? Math.floor(ctx.time / 15) : 0; if (n.cleBut !== cle) { n.cleBut = cle; const but = poste(g, n); if (but && !z.solidAt?.(but.x, but.z)) { n.path = route(z.people.graph, n.x, n.z, but.x, but.z); n.actor.pose('walk'); } } }
  for (const n of [...N.values()]) { if (!ids.has(n.id) && !n.rentre) { n.rentre = true; const d0 = n.logis ? K.devant(n.logis, 1.2) : null; if (!d0) { retirer(n); continue; } n.path = route(z.people.graph, n.x, n.z, d0.x, d0.z); n.actor.pose('walk'); n.doing = 'rentre se coucher, sa nuit finie'; } /* sa nuit finie, il rentre chez lui par les rues */
    const d = Math.hypot(n.x - ctx.pos.x, n.z - ctx.pos.z), parle = d < 4.5 && !n.rentre;
    if (n.path && !parle) { let step = 1.7 * ctx.dt * (d > 150 ? 3 : 1); while (step > 0 && n.path.length) { const [tx, tz] = n.path[0], l = Math.hypot(tx - n.x, tz - n.z); if (l <= step) { n.x = tx; n.z = tz; step -= l; n.path.shift(); } else { n.x += (tx - n.x) / l * step; n.z += (tz - n.z) / l * step; n.actor.face(Math.atan2(tx - n.x, tz - n.z)); step = 0; } } if (!n.path.length) { n.path = null; n.actor.pose('idle'); if (n.rentre) { retirer(n); continue; } } }
    else if (parle) n.actor.face(Math.atan2(ctx.pos.x - n.x, ctx.pos.z - n.z));
    if (parle !== n.arret) { n.arret = parle; n.actor.pose(parle || !n.path ? 'idle' : 'walk'); }
    n.actor.obj.position.set(n.x, z.heightAt(n.x, n.z), n.z); n.it.x = n.x; n.it.z = n.z; if (d < 110) n.actor.update(ctx.dt, ctx.light, false); } }
export function updateTravellers(z, ctx) {
  if (z.indoor || !z.roadSegs?.length) return;
  const T = (z.travellers = z.travellers || { list: [], t: 0, n: 0 }), hour = (ctx.time / 60) % 24, quiet = hour < 6 || hour > 20 || ctx.alert || ctx.weather === 'orage';
  T.t -= ctx.dt;
  const nuit = estNuit(hour), nocturne = nuit && !ctx.alert && ctx.weather !== 'orage' && T.list.length < 2; /* la nuit, presque personne : un contrebandier, un messager pressé, une patrouille */
  if (T.t <= 0 && T.list.length < 7 && (!quiet || nocturne)) { // un voyageur de plus, sur une voie des environs, hors de vue rapprochée
    T.t = nocturne ? 14 + Math.random() * 20 : 3 + Math.random() * 4;
    const built = (z.cfg.built || 60) + 15, cand = z.roadSegs.filter((s) => { const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, d = Math.hypot(mx - ctx.pos.x, mz - ctx.pos.z); return d > 80 && d < 250 && Math.hypot(mx, mz) > built && Math.random() < 0.2 + 0.2 * s.rank; });
    const s = cand[Math.floor(Math.random() * cand.length)];
    if (s) {
      const segs = z.roadSegs.filter((q) => q.e === s.e), i = segs.indexOf(s), dir = Math.random() < 0.5 ? 1 : -1, from = dir > 0 ? s.e.a : s.e.b, to = dir > 0 ? s.e.b : s.e.a;
      const brune = hour >= 18.5 || hour < 6.5, kinds = WAYFARERS.filter((k) => k.min <= s.rank && (!ctx.simulatedTrade || k.title !== 'Marchand') && (nuit ? voyageDeNuit(k.fonction) : !k.nuit || brune)), k = kinds[Math.floor(Math.random() * kinds.length)] || WAYFARERS.find((q) => q.fonction === 'contrebandier'), tint = ['#a08a60', '#8a9a80', '#b09080', '#7c6a58'][T.n % 4];
      /* on voyage rarement seul : pèlerins, paysans et colporteurs vont à deux ou trois, les patrouilles par deux */
      const nb = nuit ? (k.fonction === 'patrouilleur' ? 2 : 1) : { pelerin: 1 + Math.floor(Math.random() * 3), fermier: 1 + Math.floor(Math.random() * 2), colporteur: 1 + Math.floor(Math.random() * 1.6), patrouilleur: 2, vagabond: 1 + Math.floor(Math.random() * 1.5) }[k.fonction] || 1; let chef = null;
      for (let c = 0; c < nb; c++) {
      const n = { id: `${z.id}:route${T.n++}`, name: NAMES[Math.floor(Math.random() * NAMES.length)], title: k.title, role: 'traveller', travelFrom: from.id, travelTo: to.id, doing: k.does(from.name, to.name, ctx.produce(from)) + (nuit ? ` ; de nuit, parce qu'il ${raisonDehors({ fonction: k.fonction, heure: hour })?.dit || 'le faut'}` : estBrune(hour) ? ` ; le jour baisse : ${{ chambre: 'une chambre l’attend à l’auberge', salle_commune: 'il dormira dans la salle commune', relais: 'il s’arrêtera au relais', temple: 'le temple lui ouvrira sa porte', grange: 'il demandera la grange d’une ferme', abri: 'il connaît un abri', bivouac: 'il campera à l’écart du chemin' }[hebergementCherche({ fonction: k.fonction, lieu: { auberge: (to.pop || 0) >= 250, relais: !!to.relay, temple: (to.pop || 0) >= 400, ferme: true } })]}` : ''), nuit, state: s.state, x: dir > 0 ? s.ax : s.bx, z: dir > 0 ? s.az : s.bz, segs, i, dir, side: (Math.random() - 0.5) * s.w * 0.5 };
      const fem = FEMMES.includes(n.name), u = Math.random(), race = ['patrouilleur', 'eclaireur', 'messager'].includes(k.fonction) ? 'humain' : u < 0.08 ? 'halfelin' : u < 0.12 ? 'nain' : u < 0.14 ? 'elfe' : 'humain', app = apparenceMetier(n.id + n.name, k.fonction, { sexe: fem ? 'femme' : 'homme', race, pluie: ['pluie', 'orage'].includes(ctx.weather), froid: (ctx.season || seasonOf(ctx.time)) === 'hiver' || ctx.weather === 'neige' }); /* chacun a l'allure de sa fonction, est de son peuple, et s'habille pour le temps qu'il fait */
      if (app) { n.face = app.portrait; n.fonction = k.fonction; n.title = METIERS[k.fonction].nom[fem ? 1 : 0] === k.title || fem ? METIERS[k.fonction].nom[fem ? 1 : 0] : k.title; if (race !== 'humain') { n.race = race; n.title = `${n.title} ${peupleDe(race).nom[fem ? 1 : 0]}`; } }
      n.actor = createActor(app ? { kind: 'perso', spec: app } : k.art(tint), app ? (fem ? 1.69 : 1.76) * peupleDe(n.race).taille : 1.85, 'npc:' + n.id); n.actor.activite?.(k.geste || 'repos');
      { const eq = equiperVoyageur(n.actor, k.fonction, app ? (fem ? 1.69 : 1.76) * peupleDe(n.race).taille : 1.85, n.id, { w: s.w, tier: s.e?.tier || (s.e?.cls === 'grande' ? 'grande' : s.e?.cls === 'route' ? 'route' : 'chemin'), surf: s.surf, state: s.state }, passageVehicule); n.actor = eq.acteur; n.vitesse = eq.vitesse; n.allure = eq.allure || 'walk'; if (eq.vehicule) { n.side = 0; n.vehicule = eq.vehicule; } } /* messagers, éclaireurs et patrouilleurs vont à cheval, le marchand à dos de mule, le charretier et le postillon mènent leur attelage — si la voie le permet */
      n.gite = hebergementCherche({ fonction: k.fonction, lieu: { auberge: (to.pop || 0) >= 250, relais: !!to.relay, temple: (to.pop || 0) >= 400, ferme: true } }); n.versNom = to.name; n.jour = n.doing.split(' ; ')[0]; /* où il dormira ce soir, d'après ce que sa destination offre */
      n.sprite = n.actor.obj; n.actor.pose(n.allure); z.group.add(n.actor.obj);
      n.it = { kind: 'npc', npc: n.id, x: n.x, z: n.z, r: 3.6, label: `Parler à ${n.name} (${n.title.toLowerCase()} de passage)` };
      z.npcs.push(n); z.interactables.push(n.it); T.list.push(n);
      if (n.vehicule) n.side = Math.max(0.3, Math.min(1.2, s.w / 2 - 1.3)); /* un attelage tient sa droite */
      if (chef) { n.suit = chef; n.ecart = n.actor.monte ? 3.4 : 1.7 * c; n.side = chef.side + (c % 2 ? 0.8 : -0.8); n.jour = `fait route avec ${chef.name}, vers ${to.name}`; n.doing = n.jour; n.gite = chef.gite; } else chef = n; if (n.vehicule) break; }
    }
  }
  /* au matin, ceux qui ont dormi à la halte ou au bourg en ressortent, chacun à son heure, et reprennent leur route */
  if (T.heberges?.length && !nuit && hour >= NUIT.fin && hour < 10 && !ctx.alert) for (const n of [...T.heberges]) { if (hour < n.depart) continue; T.heberges.splice(T.heberges.indexOf(n), 1); if (n.i < 0 || n.i >= n.segs.length) continue; if (n.cible && !n.cible.bourg) { n.x = n.cible.x; n.z = n.cible.z; } if (n.demiTour) { n.dir = -n.dir; n.demiTour = false; }
    n.arrive = false; n.soir = false; n.cible = null; n.presse = false; n.horsRoute = false; n.camp = false; n.gare = false; n.stopped = false; n.doing = `${n.jour} ; a dormi à la halte et reprend sa route`; n.actor.pose(n.allure || 'walk'); z.group.add(n.actor.obj); z.npcs.push(n); z.interactables.push(n.it); T.list.push(n); }
  if (T.heberges?.length && hour >= 10 && hour < NUIT.brune) T.heberges.length = 0; /* ceux qu'on n'a pas vus repartir sont loin */
  for (const n of [...T.list]) {
    const s = n.segs[n.i], tx = n.dir > 0 ? s.bx : s.ax, tz = n.dir > 0 ? s.bz : s.az, l = Math.hypot(tx - n.x, tz - n.z), d = Math.hypot(n.x - ctx.pos.x, n.z - ctx.pos.z), talk = d < 4.5;
    /* le soir : on gagne la halte la plus proche (ferme, auberge de route, bourg) un peu avant la nuit ; on ne campe au bord du chemin que s'il n'y en a pas à portée. Un groupe fait comme son chef. À l'aube on repart vers la même destination. */
    if (!n.nuit) { const chefN = n.suit && T.list.includes(n.suit) ? n.suit : null, soir = hour >= NUIT.brune || hour < NUIT.fin;
      if (soir && !n.soir) { n.soir = true; if (chefN) n.cible = chefN.cible; else { let best = null, bd = 380; for (const it of z.interactables) { if (!(it.zone && String(it.zone).startsWith('rural-interior:'))) continue; const dd = Math.hypot(it.x - n.x, it.z - n.z); if (dd < bd) { bd = dd; best = { x: it.x, z: it.z, nom: 'la halte' }; } } if (!best && z.place?.pop && Math.hypot(n.x, n.z) < 650) best = { x: 0, z: 0, nom: z.place.name || 'le bourg', bourg: true }; n.cible = best; } if (n.cible) n.doing = `${n.jour} ; le jour baisse : ${n.vehicule ? 'il mène son attelage à' : 'il gagne'} ${n.cible.nom} pour la nuit`; }
      if (!soir && n.soir) { n.soir = false; n.cible = null; n.presse = false; if (n.camp) { n.camp = false; n.side = n.side0 ?? n.side; n.actor.pose(n.allure || 'walk'); } n.doing = n.jour; }
      if (nuit && n.cible && !n.presse && !n.camp) { n.presse = true; n.doing = `${n.jour} ; la nuit l'a surpris : il presse le pas vers ${n.cible.nom}`; }
      const camp = !!n.camp || (nuit && !ctx.alert && !n.cible); if (camp && !n.camp) { n.camp = true; n.side0 = n.side; if (!n.gare) n.side = (n.side0 >= 0 ? 1 : -1) * (5.5 + (n.ecart || 0) * 0.6); n.actor.pose('idle'); n.actor.activite?.('repos'); n.doing = `${n.jour} ; aucune halte à portée : bivouaque au bord du chemin, et repartira à l'aube vers ${n.versNom || 'sa destination'}`; } }
    /* deux attelages qui se croisent : sur une voie large chacun garde sa droite ; sur une voie étroite, celui qui en a la place se range sur le bas-côté et laisse passer */
    if (n.vehicule && !n.camp) { const autre = T.list.find((o) => o !== n && o.vehicule && o.dir !== n.dir && o.segs[0]?.e === n.segs[0]?.e && Math.hypot(o.x - n.x, o.z - n.z) < 22) || [...(z.economicConvoys?.groups.values() || [])].map((g) => g.last && { x: g.last.x, z: g.last.z, convoi: true }).find((o) => o && Math.hypot(o.x - n.x, o.z - n.z) < 22), large = s.w >= 5.2, base = Math.max(0.3, Math.min(1.2, s.w / 2 - 1.3)), cibleCote = autre ? (large ? Math.min(s.w / 2 - 1.1, 1.6) : s.w / 2 + 1.1) : base; n.side += (cibleCote - n.side) * Math.min(1, ctx.dt * 1.5); n.range = !!autre && !large && (autre.convoi || n.id < autre.id); /* sur voie étroite, un seul s'arrête : l'autre passe */ }
    n.actor.distance?.(d); let cap = l > 0.05 ? Math.atan2(tx - n.x, tz - n.z) : n.cap ?? 0; n.cap = cap; /* arrêté sur un point du tracé, on garde son cap */ const suitDePres = n.suit && T.list.includes(n.suit) && !n.suit.camp && Math.hypot(n.suit.x - n.x, n.suit.z - n.z) < (n.ecart || 1.7);
    if (!talk && !n.camp && !n.range && !suitDePres) { const step = (n.vitesse || 1.9) * (n.soir && n.cible ? 1.15 : 1) * ctx.dt, C = n.cible, dc = C ? Math.hypot(C.x - n.x, C.z - n.z) : 0;
      if (C?.bourg && dc < (z.cfg.built || 60) + 6) n.arrive = true; /* entré dans le bourg : il y dort */
      else if (C?.bourg && !n.demiTour && Math.hypot(tx, tz) > dc + 0.5) { n.demiTour = true; n.dir = -n.dir; } /* le bourg est derrière lui : il rebrousse chemin plutôt que de marcher dans la nuit */
      else if (C && !C.bourg && dc < (n.vehicule ? 9 : 2.2)) { if (n.vehicule) { n.camp = true; n.gare = true; n.side0 = n.side; n.actor.pose('idle'); n.doing = `${n.jour} ; a dételé devant la halte pour la nuit`; } else n.arrive = true; } /* arrivé : le piéton entre, l'attelage reste devant la porte */
      else if (C && !C.bourg && Math.hypot(C.x - tx, C.z - tz) > dc - 0.5) { n.x += (C.x - n.x) / dc * step; n.z += (C.z - n.z) / dc * step; n.horsRoute = true; cap = Math.atan2(C.x - n.x, C.z - n.z); n.cap = cap; } /* la route ne rapproche plus : on coupe vers la porte */
      else if (l <= step) { n.x = tx; n.z = tz; n.i += n.dir; } else { n.x += (tx - n.x) / l * step; n.z += (tz - n.z) / l * step; } }
    const arret = talk || n.camp || n.range || suitDePres; if (arret !== n.stopped) { n.stopped = arret; n.actor.pose(arret ? 'idle' : n.allure || 'walk'); }
    const gone = n.arrive || n.i < 0 || n.i >= n.segs.length || d > 330 || (quiet && !n.nuit && !n.camp && !n.cible && d > 120); /* à la nuit tombée les voyageurs du jour ont gagné leur gîte ; ceux de la nuit ont leurs raisons */
    if (gone) { z.group.remove(n.actor.obj); T.list.splice(T.list.indexOf(n), 1); z.npcs.splice(z.npcs.indexOf(n), 1); z.interactables.splice(z.interactables.indexOf(n.it), 1);
      if (n.arrive && (T.heberges ||= []).length < 12) { n.depart = NUIT.fin + 0.3 + hsh(n.id, 77) * 1.4; T.heberges.push(n); } /* il dort à la halte : on le reverra en sortir demain matin, vers la même destination */
      continue; }
    const cote = n.horsRoute ? 0 : n.side, ox = -(tz - n.z) / (l || 1) * cote, oz = (tx - n.x) / (l || 1) * cote;
    n.actor.obj.position.set(n.x + ox, z.heightAt(n.x + ox, n.z + oz), n.z + oz); n.it.x = n.x + ox; n.it.z = n.z + oz;
    /* on se tourne vers qui vous parle — mais une charrette ou un cheval ne pivote pas sur place : seul le conducteur tourne la tête et le buste */
    if (n.actor.cavalier) { n.actor.face(cap); const rel = talk ? Math.atan2(Math.sin(Math.atan2(ctx.pos.x - n.x, ctx.pos.z - n.z) - cap), Math.cos(Math.atan2(ctx.pos.x - n.x, ctx.pos.z - n.z) - cap)) : 0; n.actor.cavalier.obj.rotation.y = Math.max(-1.3, Math.min(1.3, rel)); } else n.actor.face(talk ? Math.atan2(ctx.pos.x - n.x, ctx.pos.z - n.z) : cap);
    if (d < 120) n.actor.update(ctx.dt, ctx.light, false);
  }
}

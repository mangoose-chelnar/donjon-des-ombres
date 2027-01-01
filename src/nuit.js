// Vie nocturne, hébergement et bivouac. Règles pures : elles s'appuient sur la fatigue (fatigue.js : REPOS), le bivouac
// (bivouac.js : qualité du site, cartes, tâches) et la météo ; rien n'est simulé habitant par habitant.
// Le principe : la nuit, être dehors a une raison — une garde, une urgence, un métier de nuit, ou nulle part où dormir.
const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
export const NUIT = { debut: 21, fin: 5.5, brune: 18.5, coucher: 20 }; /* heures : la brune commence, on cherche où dormir, la nuit est faite */
export const estNuit = (h) => h >= NUIT.debut || h < NUIT.fin, estBrune = (h) => h >= NUIT.brune && h < NUIT.debut;

// --- Qui est dehors la nuit, et pourquoi. fonction : celle du référentiel des métiers (ou la catégorie de la troupe).
export const RAISONS_NOCTURNES = {
  garde: { raison: 'garde', dit: 'monte la garde', fonctions: ['garde', 'sergent', 'capitaine', 'milicien', 'patrouilleur', 'veilleur'] },
  urgence: { raison: 'urgence', dit: 'porte un pli qui ne peut attendre', fonctions: ['messager'] },
  metier: { raison: 'métier de nuit', dit: 'fait son métier, qui est de nuit', fonctions: ['aubergiste', 'tavernier', 'serveuse', 'musicien', 'joueur', 'videur', 'courtisan', 'compagnie', 'tenancier_plaisir', 'portier', 'boulanger'] },
  office: { raison: 'office', dit: 'se rend à l’office de nuit', fonctions: ['pretre', 'novice', 'moine'] },
  clandestin: { raison: 'discrétion', dit: 'préfère qu’on ne le voie pas', fonctions: ['contrebandier'] },
  sans_toit: { raison: 'sans toit', dit: 'n’a nulle part où dormir', fonctions: ['vagabond', 'mendiant'] },
};
// La raison qu'a quelqu'un d'être dehors à cette heure, ou null s'il devrait être rentré. o : { fonction, heure, urgence }
export function raisonDehors({ fonction, heure, urgence = false } = {}) { if (!estNuit(heure)) return { raison: 'jour', dit: '' }; for (const R of Object.values(RAISONS_NOCTURNES)) if (R.fonctions.includes(fonction)) { if (R.raison === 'office' && !(heure >= 23 || heure < 1 || (heure >= 4.5 && heure < NUIT.fin))) continue; if (R.raison === 'métier de nuit' && heure >= 3.5 && heure < NUIT.fin && fonction !== 'boulanger') continue; return { raison: R.raison, dit: R.dit }; } return urgence ? { raison: 'urgence', dit: 'court chercher du secours' } : null; }
// Ceux qu'on croise sur les routes la nuit : presque personne, et chacun pour une raison
export const voyageDeNuit = (fonction) => ['contrebandier', 'messager', 'patrouilleur'].includes(fonction);
// À la brune, un voyageur cherche où dormir : l'auberge s'il en a les moyens, sinon la grange, sinon un abri
export function hebergementCherche({ fonction, lieu = {} } = {}) { const moyens = { marchand: 3, messager: 2, postillon: 2, pelerin: 1, eclaireur: 2, colporteur: 1, charretier: 1, fermier: 1, berger: 0, vagabond: 0, contrebandier: 0 }[fonction] ?? 1; if (fonction === 'berger') return 'abri'; if (lieu.relais && moyens >= 2) return 'relais'; if (lieu.auberge && moyens >= 2) return 'chambre'; if (lieu.auberge && moyens >= 1) return 'salle_commune'; if (lieu.temple && fonction === 'pelerin') return 'temple'; if (moyens >= 1 && lieu.ferme) return 'grange'; return lieu.abri ? 'abri' : 'bivouac'; }

// --- Hébergements. securite et confort de 0 à 4 ; repos : la clé de REPOS (fatigue.js) ; prix par tête, multiplié par le
// rang de l'établissement ; ou : qui le propose.
export const HEBERGEMENTS = {
  chambre: { nom: 'chambre d’auberge', securite: 3, confort: 4, repos: 'chambre', prix: 2, ou: 'auberge' },
  salle_commune: { nom: 'salle commune de l’auberge', securite: 3, confort: 2, repos: 'salle_commune', prix: 0.75, ou: 'auberge' },
  relais: { nom: 'relais de diligence', securite: 3, confort: 3, repos: 'auberge', prix: 1.25, ou: 'relais' },
  temple: { nom: 'hospitalité du temple', securite: 2, confort: 2, repos: 'salle_commune', prix: 0.5, ou: 'temple', variable: true },
  grange: { nom: 'grange, avec la permission du fermier', securite: 2, confort: 1, repos: 'grange', prix: 0.5, ou: 'ferme' },
  caserne: { nom: 'caserne', securite: 3, confort: 2, repos: 'salle_commune', prix: 0, ou: 'caserne' },
  caravane: { nom: 'au milieu d’une caravane', securite: 2, confort: 1, repos: 'bivouac', prix: 0, ou: 'caravane', variable: true },
  bivouac: { nom: 'bivouac sauvage', securite: 1, confort: 1, repos: 'bivouac', prix: 0, ou: 'nature', variable: true },
  abri: { nom: 'abri naturel', securite: 1, confort: 1, repos: 'bivouac_sommaire', prix: 0, ou: 'nature', variable: true },
};
export const prixHebergement = (type, tetes = 1, rang = 4) => Math.max(0, Math.round(HEBERGEMENTS[type].prix * rang * Math.max(1, tetes)));
// Peut-on bivouaquer ici ? En ville, non — sauf terrain de campement, camp militaire ou camp de réfugiés. o : { habite
// (dans un bourg), souterrain, campement (emplacement autorisé), refugies, militaire }
export function bivouacPermis(o = {}) { if (o.souterrain || !o.habite) return { ok: true }; if (o.campement) return { ok: true, dit: 'Le terrain de campement est ouvert aux voyageurs.' }; if (o.militaire) return { ok: true, dit: 'Le camp militaire vous fait une place.' }; if (o.refugies) return { ok: true, dit: 'On se serre au camp des réfugiés.' };
  return { ok: false, dit: 'On ne campe pas dans les rues : le guet vous ferait déguerpir.', conseils: [o.auberge ? 'l’auberge (chambre ou salle commune)' : null, o.relais ? 'le relais de diligence' : null, o.temple ? 'le temple, qui accueille les voyageurs' : null, 'ou sortir du bourg pour camper à l’écart'].filter(Boolean) }; }

// --- Le site du bivouac. S'ajoute à qualiteSite (bivouac.js) : ce que le terrain, le vent, l'humidité, la route et le
// matériel changent. t : { humide (marais, fond de vallée), vent (crête, plaine nue), pente, route (à portée de vue),
// predateurs, materiel: { tente, couvertures }, survie (quelqu'un sait camper) }. Rend { note (−2 à +2), visible, notes }.
export function conditionsDuSite(t = {}) { let q = 0; const notes = []; if (t.humide) { q -= 1; notes.push('sol détrempé'); } if (t.vent && !t.abri) { q -= 0.5; notes.push('en plein vent'); } if (t.pente) { q -= 0.5; notes.push('en pente'); } if (t.materiel?.tente) notes.push('sous la tente'); if (t.materiel?.couvertures) notes.push('de bonnes couvertures'); /* leur effet passe par l'abri et le froid du site (bivouac.js : qualiteSite), pas deux fois */ if (t.survie) { q += 0.5; notes.push('un camp bien monté'); } if (t.predateurs) notes.push('des bêtes rôdent'); if (t.route) notes.push('visible de la route');
  return { note: Math.max(-2, Math.min(2, q)), visible: !!t.route || (!!t.vent && !t.abri), notes }; }

// --- Tours de garde. Une nuit se partage entre ceux qui veillent ; chacun dort le reste.
export const REGLES_GARDE = { heures: 8, depart: 22, base: 0.45, parPoint: 0.006 /* par point de caractéristique au-dessus de 30 */, fatigue: { fatigue: -0.05, tres_fatigue: -0.15, epuise: -0.3 }, blessures: -0.25, peuple: { nain: 0.1, elfe: 0.15, halfelin: 0.05, humain: 0 }, nuitNoire: -0.12, pluie: -0.1, feu: 0.08, talent: 0.12, recuperation: 0.06 /* part du repos perdue par heure de veille */ };
// compagnie : [{ nom, veille (faux : exempté) }]. Rend les tours [{ de, a, qui }] et les heures de sommeil de chacun.
export function repartirGardes(compagnie = [], { heures = REGLES_GARDE.heures, depart = REGLES_GARDE.depart, plan = null } = {}) { const noms = compagnie.filter(Boolean).map((c) => c.nom), tout = (t) => Object.fromEntries(noms.map((n) => [n, +(heures - t.filter((q) => q.qui === n).reduce((x, q) => x + q.duree, 0)).toFixed(2)]));
  if (plan) { /* à la main : une suite de tours { qui, heures } ; ce qui dépasse la nuit est coupé, ce qui manque reste sans veilleur */ const tours = []; let h = 0; for (const q of plan) { if (!noms.includes(q.qui) || !(q.heures > 0) || h >= heures) continue; const duree = Math.min(q.heures, heures - h); tours.push({ qui: q.qui, de: (depart + h) % 24, a: (depart + h + duree) % 24, duree }); h += duree; } return { tours, gardee: tours.length > 0, couverte: +(h / heures).toFixed(3), sommeil: tout(tours), manuel: true }; }
  const veilleurs = compagnie.filter((c) => c && c.veille !== false), n = veilleurs.length; if (!n) return { tours: [], sommeil: tout([]), gardee: false, couverte: 0 };
  const duree = heures / n, tours = veilleurs.map((c, i) => ({ qui: c.nom, de: (depart + i * duree) % 24, a: (depart + (i + 1) * duree) % 24, duree })); return { tours, gardee: true, couverte: 1, sommeil: tout(tours) }; }
// Ce que vaut un veilleur, de 0 à 1 : ses sens, son état, son peuple, la nuit qu'il fait. c : { perception (0 à 100 :
// la caractéristique qui sert à guetter), etat (id de fatigue.js), blesse (part de Blessures perdues), race, guet (talent
// ou savoir de vigilance) } ; ctx : { lune (0 nouvelle à 1 pleine), pluie, feu }
export function vigilance(c = {}, ctx = {}) { const R = REGLES_GARDE, r = String(c.race || '').toLowerCase(), peuple = r.startsWith('nain') ? 'nain' : r.startsWith('elf') ? 'elfe' : r.startsWith('half') ? 'halfelin' : 'humain', voitLaNuit = peuple === 'nain' || peuple === 'elfe';
  let v = R.base + ((c.perception ?? 30) - 30) * R.parPoint + (R.fatigue[c.etat] || 0) + (c.blesse || 0) * R.blessures + R.peuple[peuple] + (c.guet ? R.talent : 0); if ((ctx.lune ?? 0.5) < 0.25 && !voitLaNuit) v += R.nuitNoire; if (ctx.pluie) v += R.pluie; if (ctx.feu && !voitLaNuit) v += R.feu; return Math.max(0.05, Math.min(0.95, +v.toFixed(3))); }
// La vigilance de la nuit : celle de chaque tour, et celui qui veille à une heure donnée
/* les heures sans veilleur comptent pour zéro : une nuit à moitié gardée ne vaut que la moitié */
export function vigilanceDeLaNuit(tours, fiches = {}, ctx = {}, heures = REGLES_GARDE.heures) { if (!tours.length) return { moyenne: 0, parTour: [] }; const parTour = tours.map((t) => ({ ...t, v: Math.min(0.95, vigilance(fiches[t.qui], ctx) + (ctx.alarme || 0)) })); return { moyenne: +(parTour.reduce((s, t) => s + t.v * t.duree, 0) / Math.max(heures, parTour.reduce((s, t) => s + t.duree, 0))).toFixed(3), parTour }; }
export const veilleurA = (tours, heure) => tours.find((t) => (t.de <= t.a ? heure >= t.de && heure < t.a : heure >= t.de || heure < t.a)) || null;
// Ce que la veille retire au repos de chacun (multiplicateur du gain de la nuit)
export const reposApresGarde = (heuresDeVeille) => Math.max(0.6, 1 - heuresDeVeille * REGLES_GARDE.recuperation);

// --- Événements de la nuit. Ils viennent de ce qu'il y a autour : le temps qu'il fait, ce qui rôde, la route, les bêtes.
// ctx : { pluie, orage, gel, feu, abri, predateurs, brigands, mortsVivants, route, empire (secteur tenu), betes (nombre),
// vigilance (0 à 1), fete (id de la fête du jour), graine }. Rend au plus deux événements, du plus grave au plus bénin.
export const EVENEMENTS_NUIT = {
  pluie_violente: { dit: 'Une pluie battante noie le camp : on dort mal.', recuperation: -10, si: (c) => (c.orage || c.pluie) && !c.abri, chance: 0.8 },
  gel: { dit: 'Il gèle à pierre fendre : le froid réveille tout le monde avant l’aube.', recuperation: -8, si: (c) => c.gel && !c.chaleur && !(c.feu && c.abri), chance: 0.75 },
  feu_eteint: { dit: 'Le feu s’est éteint dans la nuit.', recuperation: -4, si: (c) => c.feu && c.pluie && !c.abri && !c.boisSec, chance: 0.5 },
  brigands: { dit: 'Des rôdeurs ont fouillé les sacs pendant que le camp dormait.', vol: true, si: (c) => c.brigands, chance: 0.35, esquive: true },
  predateur: { dit: 'Une bête tourne autour du camp ; le veilleur la tient en respect.', reveil: true, si: (c) => c.predateurs, chance: 0.45, esquive: false, silencieux: 'Au matin, des traces tout autour du camp : une bête est venue très près.' },
  animal_affole: { dit: 'Les bêtes s’affolent et tirent sur leurs longes.', reveil: true, fuite: true, si: (c) => (c.betes || 0) > 0 && (c.predateurs || c.orage), chance: 0.4 },
  patrouille: { dit: 'Une patrouille impériale passe au petit matin : on vous interroge, puis on vous laisse.', rencontre: 'patrouille', si: (c) => c.route && c.empire, chance: 0.2 },
  voyageur_egare: { dit: 'Un voyageur égaré, attiré par le feu, demande à finir la nuit près de vous.', rencontre: 'voyageur', si: (c) => c.route && c.feu, chance: 0.12 },
  bruit_suspect: { dit: 'Un bruit dans le noir met tout le monde debout ; ce n’était rien.', reveil: true, recuperation: -3, si: (c) => !!c.hostile, chance: 0.25 },
  cauchemar: { dit: 'La nuit est traversée de mauvais rêves : on se réveille plus las qu’on ne s’est couché.', recuperation: -5, si: (c) => c.mortsVivants || c.fete === 'hexenstag', chance: 0.4 },
};
const GRAVITE = ['brigands', 'animal_affole', 'predateur', 'pluie_violente', 'gel', 'cauchemar', 'bruit_suspect', 'feu_eteint', 'patrouille', 'voyageur_egare'];
export function evenementsNuit(ctx = {}) { const out = []; for (const id of GRAVITE) { const E = EVENEMENTS_NUIT[id]; if (!E.si(ctx)) continue; if (hsh(String(ctx.graine) + id, 5) >= E.chance) continue; const vu = hsh(String(ctx.graine) + id + 'vu', 6) < (ctx.vigilance ?? 0); /* un bon veilleur évite le pire */
    if (E.esquive && vu) { out.push({ id, evite: true, dit: 'Le veilleur a vu des rôdeurs approcher ; ils ont renoncé.' }); continue; } if (id === 'animal_affole' && vu) { out.push({ id, evite: true, dit: 'Les bêtes ont pris peur, mais le veilleur les a calmées.' }); continue; }
    out.push({ id, dit: !vu && E.silencieux ? E.silencieux : E.dit, recuperation: E.recuperation || 0, reveil: !!E.reveil && vu, vol: !!E.vol, fuite: !!E.fuite, rencontre: E.rencontre || null }); if (out.length >= 2) break; } return out; }

// --- Métiers de la nuit : qui anime une ville après la tombée du jour. taille : nombre d'habitants à partir duquel on en
// trouve ; heures : [début, fin] ; lieu : où on les voit ; monde : ce qu'ils savent (leur horizon de connaissance).
// Personnages adultes ; rien d'explicite : ce sont des gens du lieu, avec leurs raisons et leurs soucis.
export const METIERS_DE_NUIT = {
  veilleur: { nom: ['veilleur de nuit', 'veilleuse de nuit'], taille: 300, heures: [21, 5.5], lieu: 'rues', monde: 'ce qui se passe dans les rues la nuit' },
  musicien: { nom: ['musicien', 'musicienne'], taille: 250, heures: [18, 24], lieu: 'auberge', monde: 'les voyageurs de passage, les airs et les nouvelles des routes' },
  joueur: { nom: ['joueur de dés', 'joueuse de dés'], taille: 600, heures: [19, 2], lieu: 'auberge', monde: 'qui a de l’argent, qui en doit' },
  videur: { nom: ['videur', 'videuse'], taille: 600, heures: [18, 2], lieu: 'auberge', monde: 'les querelles et ceux qu’on a mis dehors' },
  compagnie: { nom: ['homme de compagnie', 'fille de compagnie'], taille: 800, heures: [18, 2], lieu: 'quartier populaire', adulte: true, monde: 'les voyageurs, les marchands et les petites gens ; des rumeurs, pas toujours sûres' },
  courtisan: { nom: ['courtisan', 'courtisane'], taille: 4000, heures: [17, 1], lieu: 'quartier bourgeois', adulte: true, monde: 'les notables, leurs dettes et leurs querelles ; des secrets, qu’on ne donne pas pour rien' },
  tenancier_plaisir: { nom: ['tenancier de maison de plaisir', 'tenancière de maison de plaisir'], taille: 2500, heures: [16, 3], lieu: 'établissement', adulte: true, monde: 'qui vient, qui paie, qui a disparu ; ses rapports avec le guet' },
  portier: { nom: ['portier', 'portière'], taille: 2500, heures: [18, 4], lieu: 'établissement', monde: 'les allées et venues, les visages' },
};
// Ceux qu'une localité fait vivre la nuit, à cette heure : d'après sa taille. Stable d'un soir à l'autre pour un même lieu.
export function gensDeNuit(lieu = {}, heure = 22) { const dans = ([a, b]) => (a <= b ? heure >= a && heure < b : heure >= a || heure < b), out = []; for (const [id, M] of Object.entries(METIERS_DE_NUIT)) { if ((lieu.pop || 0) < M.taille || !dans(M.heures)) continue; const n = id === 'veilleur' ? Math.min(4, 1 + Math.floor((lieu.pop || 0) / 3000)) : id === 'compagnie' ? Math.min(3, 1 + Math.floor((lieu.pop || 0) / 5000)) : 1; for (let k = 0; k < n; k++) out.push({ id: `${lieu.id}:nuit:${id}:${k}`, fonction: id, femme: hsh(lieu.id + id + k, 9) < (id === 'videur' || id === 'portier' || id === 'veilleur' ? 0.15 : 0.6), lieu: M.lieu, adulte: true }); } return out; }

// --- Matériel de bivouac (vendu chez les marchands : data.js). Chacun a un effet, et un seul : l'abri (la pluie ne compte
// plus), la chaleur (le froid et le gel ne comptent plus), le feu assuré (du bois sec même sous la pluie ou en marais),
// l'alarme (un fil à clochettes autour du camp : la garde vaut mieux, et un camp sans veilleur n'est plus tout à fait aveugle).
export const MATERIEL_BIVOUAC = {
  tente: { nom: 'Tente de toile', prix: 40, poids: 8, effet: { abri: true, confort: 1 }, dit: 'à l’abri de la pluie et du vent' },
  couvertures: { nom: 'Couvertures de laine', prix: 16, poids: 4, effet: { chaleur: true, confort: 0.5 }, dit: 'le froid et le gel ne réveillent plus personne' },
  petit_bois: { nom: 'Amadou et bois sec', prix: 6, poids: 2, effet: { feu: true }, dit: 'du feu même sous la pluie ou dans les marais' },
  lanterne: { nom: 'Lanterne sourde et huile', prix: 10, poids: 1, effet: { lumiere: true }, dit: 'le veilleur y voit même par nuit noire' },
  clochettes: { nom: 'Fil à clochettes', prix: 12, poids: 1, effet: { alarme: 0.12 }, dit: 'un fil tendu autour du camp : on entend qui approche' },
};
// Ce que le matériel possédé apporte cette nuit. possede(id) → booléen
export function materielDeNuit(possede = () => false) { const o = { abri: false, chaleur: false, feu: false, lumiere: false, alarme: 0, confort: 0, objets: [] }; for (const [id, M] of Object.entries(MATERIEL_BIVOUAC)) if (possede(id)) { o.objets.push(id); if (M.effet.abri) o.abri = true; if (M.effet.chaleur) o.chaleur = true; if (M.effet.feu) o.feu = true; if (M.effet.lumiere) o.lumiere = true; o.alarme += M.effet.alarme || 0; o.confort += M.effet.confort || 0; } return o; }

// --- Rythmes de marche et de repos. Chaque faction a ses heures : [début, fin] de marche, en heures ; si début > fin, la
// marche passe minuit. La simulation reste au pas du jour : ces heures ne servent qu'à placer un groupe entre deux pas,
// si bien qu'il est au même endroit au coucher et au lever (ou l'inverse pour ceux qui marchent de nuit).
export const RYTHMES = {
  empire: { marche: [6, 19], repos: 'bivouac gardé, ou la localité la plus proche', nom: 'diurne' },
  marchands: { marche: [6, 20], repos: 'l’auberge, le relais ou le cercle des chariots', nom: 'diurne' },
  compagnie: { marche: [6, 19], repos: 'bivouac gardé', nom: 'diurne' },
  libre: { marche: [6, 19], repos: 'bivouac', nom: 'diurne' },
  brigands: { marche: [17, 2], repos: 'au camp, le jour ; maraude à la brune', nom: 'crépusculaire' },
  /* les identifiants sont ceux des populations (populations.js) */
  orques: { marche: [16, 2], repos: 'au camp jusqu’à l’après-midi ; en marche le soir et une partie de la nuit', nom: 'vespéral' },
  gobelins: { marche: [19, 5], repos: 'terrés le jour, en marche la nuit', nom: 'nocturne' },
  hommes_betes: { marche: [18, 4], repos: 'au fond des bois le jour', nom: 'nocturne' },
  hommes_rats: { marche: [21, 4], repos: 'sous terre le jour', nom: 'nocturne' },
  morts_vivants: { marche: [20, 6], repos: 'aucun : ils ne dorment pas, mais fuient le plein jour', nom: 'nocturne' },
  faune: { marche: [5, 9], repos: 'au gîte, hors de l’aube et du soir', nom: 'crépusculaire' },
};
export const rythmeDe = (faction) => RYTHMES[faction] || RYTHMES.empire;
const enMarche = (h, [a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b), dureeMarche = ([a, b]) => (a <= b ? b - a : 24 - a + b) * 60;
export const marcheA = (heure, faction) => enMarche(((heure % 24) + 24) % 24, rythmeDe(faction).marche);
// Minutes de marche écoulées depuis le début des temps jusqu'à t (minutes), pour un rythme
function cumulMarche(t, m) { const j = Math.floor(t / 1440), r = t - j * 1440, [a, b] = m.map((h) => h * 60); return j * dureeMarche(m) + (a <= b ? Math.max(0, Math.min(r, b) - a) : Math.min(r, b) + Math.max(0, r - a)); }
// Part du pas quotidien déjà parcourue entre t0 (l'instant du pas) et t (minutes de jeu) : 0 à 1, plate pendant le repos
// Le pas est compté sur la journée où il a été fait (de minuit à minuit), quelle que soit l'heure exacte du calcul : à
// minuit il est entièrement parcouru, et le pas suivant repart du même point.
export function partDeMarche(t0, t, faction) { const j0 = Math.floor(t0 / 1440) * 1440; if (!(t > j0)) return 0; if (t - j0 >= 1440) return 1; const m = rythmeDe(faction).marche; return Math.max(0, Math.min(1, (cumulMarche(t, m) - cumulMarche(j0, m)) / dureeMarche(m))); }

// --- Rythmes des bêtes sauvages : quand elles chassent ou paissent, quand elles sont au gîte. actif : heures d'activité.
export const RYTHMES_ESPECES = { loup: { actif: [19, 6], nom: 'nocturne' }, ours: { actif: [6, 20], nom: 'diurne' }, sanglier: { actif: [20, 5], nom: 'nocturne' }, lynx: { actif: [18, 7], nom: 'nocturne' }, araignee: { actif: [20, 6], nom: 'nocturne' }, cerf: { actif: [5, 21], nom: 'diurne, surtout à l’aube et au soir' }, lapin: { actif: [5, 21], nom: 'diurne' }, rat: { actif: [20, 6], nom: 'nocturne' }, chauve_souris: { actif: [20, 5], nom: 'nocturne' } };
// Ce qu'une bête fait à cette heure : { actif, portee } ; portee multiplie la distance à laquelle elle remarque une proie
export function activiteEspece(type, heure) { const k = Object.keys(RYTHMES_ESPECES).find((e) => String(type).startsWith(e)); if (!k) return { actif: true, portee: 1 }; const actif = enMarche(heure, RYTHMES_ESPECES[k].actif); return { actif, portee: actif ? 1.2 : 0.55, rythme: RYTHMES_ESPECES[k].nom }; }
// Les bêtes de la compagnie : ce qu'une nuit leur rend, selon l'espèce (le bœuf rumine longtemps, la mule se remet vite)
export const REPOS_BETES = { cheval_selle: 1, cheval_voyage: 1, destrier: 0.9, cheval_trait: 1, poney: 1.05, mule: 1.15, ane: 1.1, boeuf: 0.8 };

// --- Le guet : trois quarts de huit heures. Chaque garde appartient à un quart (stable) ; hors de son quart il dort à la
// caserne ou chez lui. Autour de l'heure de relève, celui qui monte rejoint son poste et celui qui descend le quitte.
export const QUARTS = [{ id: 'jour', de: 6, a: 14 }, { id: 'soir', de: 14, a: 22 }, { id: 'nuit', de: 22, a: 6 }];
export const POSTES_DE_NUIT = ['porte', 'ronde', 'corps_de_garde'];
// cle : identifiant stable du garde ; rang : son rang dans la garnison du lieu (0, 1, 2…) ; effectif : nombre de gardes.
// Avec moins de trois gardes, on ne peut tenir trois quarts : un seul homme veille la nuit, les autres le jour.
export function serviceDuGuet({ cle, rang = 0, effectif = 3, heure }) { const n = Math.max(1, effectif), q = n >= 3 ? rang % 3 : n === 2 ? (rang === 0 ? 2 : 0) : 2, Q = QUARTS[q], h = ((heure % 24) + 24) % 24, dans = enMarche(h, [Q.de, Q.a]) || (n < 3 && q === 0 && enMarche(h, [14, 22])) /* à deux, celui de jour tient aussi le soir */, releve = Math.min(Math.abs(h - Q.de), 24 - Math.abs(h - Q.de)) < 0.25 ? 'monte' : Math.min(Math.abs(h - (n < 3 && q === 0 ? 22 : Q.a)), 24 - Math.abs(h - (n < 3 && q === 0 ? 22 : Q.a))) < 0.25 ? 'descend' : null;
  const poste = POSTES_DE_NUIT[Math.floor(hsh(String(cle), 11) * 3 + Math.floor(h / 2)) % 3]; /* on tourne toutes les deux heures : porte, ronde, corps de garde */
  return { quart: Q.id, service: dans, releve, poste: dans ? (n < 3 || Math.ceil((n - q) / 3) <= 1 ? 'porte' : Math.floor(rang / 3) === 0 ? 'porte' : poste) : 'repos' }; } /* le premier de chaque quart tient la porte ; les autres tournent */

// --- Lumières. Part des fenêtres éclairées selon l'heure et l'usage de la maison : on veille tard à l'auberge, on se
// couche tôt chez le paysan, et à la caserne une lampe brûle toute la nuit.
export function fenetresEclairees(heure, usage = 'maison') { const h = ((heure % 24) + 24) % 24, soir = h >= 17.5 || h < 5.5; if (!soir) return 0; const fin = { tavern: 26, auberge: 26, caserne: 30, temple: 24, maison: 21.5, ferme: 20.5, atelier: 20, shop: 20 }[usage] ?? 21.5, t = h < 12 ? h + 24 : h; if (t >= fin) return usage === 'maison' ? 0.04 : 0; /* un malade, un nouveau-né, un insomniaque */ return Math.max(0, Math.min(1, (t - 17.5) / 1.2)) * (usage === 'tavern' || usage === 'auberge' ? 1 : usage === 'maison' ? 0.7 : 0.55); }

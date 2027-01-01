// Compétences de la compagnie hors conversation : repérer et examiner les lieux remarquables, marcher, camper, passer
// inaperçu. Aucune compétence nouvelle : les talents (EFFETS, carrieres/jeu.js), les savoir-faire permanents
// (knowHowIds) et les caractéristiques acquises (valeur) du catalogue des carrières. Les fonctions lisent l'état et
// rendent un résultat ; c'est le jeu qui l'applique. Les tirages sont déterministes (graine : lieu et jour).
import { progressionDe, effet } from './carrieres/jeu.js';
import { valeur } from './carrieres/moteur.js';
import { stableNumber } from './dialogue-horizon.js';

const vivants = (party) => (party || []).filter((c) => c && !c.mort && (c.hp ?? 1) > 0);
const sait = (ch, k) => { const p = progressionDe(ch); return (p.knowHowIds || []).includes(k) || (p.learnedTalentIds || []).includes(k); }; // savoir-faire permanent ou talent appris
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// Le meilleur de la compagnie pour une valeur : { ch, v }
const meilleur = (party, f) => vivants(party).map((ch) => ({ ch, v: f(ch) })).sort((a, b) => b.v - a.v)[0] || { ch: null, v: 0 };

// --- Repérer --------------------------------------------------------------------------------------------------------
export const RAYON_DECOUVERTE = 45; // mètres : on découvre un lieu en passant à côté (règle existante du jeu)
// Vue perçante (+15 %) : le meilleur œil de la compagnie porte plus loin
export const rayonDecouverte = (party) => Math.round(RAYON_DECOUVERTE * (1 + meilleur(party, (ch) => effet(ch, 'vue')).v / 100));
// Repérage à distance : Initiative acquise (perception) + Observation + Recherche, moins la distance ; une fois par lieu et
// par jour. Rend le guetteur, ou null.
export const PORTEE_REPERAGE = 140;
export function chanceReperage(ch, distance) { return clamp(Math.round(valeur(progressionDe(ch), 'I') / 2 + effet(ch, 'perception') + effet(ch, 'recherche') + (sait(ch, 'PISTAGE_BASE') ? 5 : 0) - Math.max(0, distance - RAYON_DECOUVERTE) / 4), 0, 90); }
export function reperer(party, site, distance, jour) {
  if (distance > PORTEE_REPERAGE) return null; const b = meilleur(party, (ch) => chanceReperage(ch, distance));
  return b.ch && stableNumber(site.id + ':reperage:' + jour) * 100 < b.v ? { qui: b.ch.name, chance: b.v } : null;
}

// --- Lire un lieu remarquable --------------------------------------------------------------------------------------
// Un même lieu se lit différemment selon la compagnie : chaque lecture a sa compétence, son lecteur (le meilleur de la
// compagnie parmi ceux qui ont ce qu'il faut) et ses quatre issues. Un demi-succès donne une lecture incomplète ou
// fausse (notée « incertaine », et fausse sans que le joueur le sache) ; un échec ne bloque rien : un autre jour, un autre
// compagnon, un habitant ou une carte de bivouac peuvent y suppléer. Rien n'est inventé : l'âge vient de la patine, le
// dessous du souterrain du lieu, les camps et les traces des groupes de la simulation.
import { issue as issueDe, reussi } from './social.js';
const DIRS = ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'];
export const direction = (dx, dz) => DIRS[Math.round(((Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360) / 45) % 8];
const km = (m) => (m < 1000 ? Math.round(m / 50) * 50 + ' m' : (Math.round(m / 100) / 10).toString().replace('.', ',') + ' km');
const AGES = ['plus récent qu’il n’y paraît', 'ancien, de plusieurs générations', 'vieux de plusieurs siècles', 'très ancien, d’avant l’Empire peut-être'];
const classeAge = (a) => (a > .85 ? 3 : a > .7 ? 2 : a > .55 ? 1 : 0);
const VIGIES = ['tour', 'refuge', 'observatoire'];
const INT = (ch) => valeur(progressionDe(ch), 'INT'), INI = (ch) => valeur(progressionDe(ch), 'I');
const a = (ch, t) => (progressionDe(ch).learnedTalentIds || []).includes(t);
// L'effectif estimé d'après le nombre réel (jamais inventé)
export const effectif = (n) => (!(n > 0) ? '' : n <= 3 ? 'quelques-uns' : n <= 7 ? 'une demi-douzaine' : n <= 14 ? 'une dizaine' : n <= 30 ? 'une vingtaine' : 'plusieurs dizaines');
const nomGroupe = (g) => (g.kind === 'faune' ? 'des bêtes' + (g.espece ? ' (' + g.espece + ')' : '') : g.faction === 'brigands' ? 'des brigands' : g.faction === 'orques' ? 'des orques' : g.faction === 'gobelins' ? 'des gobelins' : 'une bande armée');
// Les lectures possibles et ce qu'il faut pour chacune (nature : action volontaire, faite en examinant le lieu)
export const LECTURES = {
  age: { nom: 'âge du lieu', qui: () => true, chance: (ch, x) => INT(ch) + effet(ch, 'histoire') + (x.ancien ? effet(ch, 'ruines') : 0) + effet(ch, 'archives') / 2 + (sait(ch, 'LECTURE_BASE') ? 5 : 0) + (sait(ch, 'ARCHIVES_BASE') || sait(ch, 'RECHERCHE_BASE') ? 5 : 0) - 15, si: (x) => x.patine?.ancien != null },
  facture: { nom: 'facture de l’ouvrage', qui: () => true, chance: (ch, x) => INT(ch) + (sait(ch, 'MATERIAUX_BASE') || sait(ch, 'ATELIER_BASE') ? 15 : 0) + effet(ch, 'ruines') - 10, si: (x) => !!x.nain },
  dessous: { nom: 'ce qui dort dessous', qui: () => true, chance: (ch) => INI(ch) / 2 + effet(ch, 'perception') + effet(ch, 'recherche') + (sait(ch, 'PISTAGE_BASE') ? 5 : 0) + 10, si: (x) => !!x.souterrain },
  habitants: { nom: 'qui le hante', qui: (ch) => effet(ch, 'histoire') + effet(ch, 'ruines') > 0 || sait(ch, 'FORMATION_ARCANIQUE') || sait(ch, 'FORMATION_RELIGIEUSE'), chance: (ch) => INT(ch) + effet(ch, 'ruines') + (sait(ch, 'FORMATION_RELIGIEUSE') || sait(ch, 'FORMATION_ARCANIQUE') ? 10 : 0) - 10, si: (x, deja) => !!x.souterrain && x.habitants?.length && reussi(deja.dessous?.issue) },
  passage: { nom: 'un second accès', qui: (ch) => a(ch, 'R-FUR-05') || a(ch, 'F-MOB-02'), chance: (ch) => INI(ch) / 2 + effet(ch, 'perception') + 20, si: (x, deja) => !!x.souterrain && reussi(deja.dessous?.issue) },
  horizon: { nom: 'ce qu’on voit de là-haut', qui: () => true, chance: (ch) => INI(ch) / 2 + effet(ch, 'perception') + effet(ch, 'vue') / 2 + 10, si: (x) => VIGIES.includes(x.site.type) && x.groupes?.some((g) => g.kind !== 'faune' && g.d > 300) },
  traces: { nom: 'les traces alentour', qui: (ch) => a(ch, 'F-PIS-04') || sait(ch, 'PISTAGE_BASE') || sait(ch, 'CHASSE_BASE'), chance: (ch) => INI(ch) / 2 + effet(ch, 'perception') + effet(ch, 'recherche') + 15, si: (x) => x.groupes?.some((g) => g.d <= 1500) },
};
// x : { site, info, patine, souterrain, nain, habitants: [noms], groupes: [{ id, kind, faction, espece, pop, gx, gz, d }], jour }
// deja : les lectures déjà faites ({ id: { issue, jour } }). Rend les nouvelles lectures et les découvertes à noter.
export function lectureLieu(party, x, deja = {}) {
  const out = [], site = x.site, ancien = ['ruines', 'ancien', 'étrange'].includes(x.info?.cat), X = { ...x, ancien }, vus = { ...deja }; // une lecture réussie en ouvre d'autres (le dessous, puis qui le hante)
  for (const [id, L] of Object.entries(LECTURES)) {
    const avant = deja[id], mouvant = id === 'horizon' || id === 'traces'; if (avant && (!mouvant && (reussi(avant.issue) || avant.issue === 'partielle') || avant.jour === x.jour)) continue; // une bonne lecture reste ; un échec se retente le lendemain ; traces et horizon (les groupes bougent) se relisent chaque jour
    if (!L.si(X, vus)) continue;
    const b = meilleur(vivants(party).filter((ch) => L.qui(ch)), (ch) => clamp(Math.round(L.chance(ch, X)), 5, 95)); if (!b.ch) continue;
    const I = issueDe(b.v, x.de?.(id) ?? 1 + Math.floor(stableNumber(site.id + ':' + id + ':' + x.jour) * 100)) /* x.de : dé imposé (tests) */, r = { id, nom: L.nom, issue: I, par: b.ch.name, chance: b.v, jour: x.jour, premiere: !reussi(avant?.issue) };
    const qui = b.ch.name;
    if (id === 'age' && I !== 'echec') { const k = classeAge(x.patine.ancien), lu = I === 'partielle' ? Math.min(3, k + 1) : k; r.texte = qui + (I === 'partielle' ? ' croit le lieu ' : ' juge le lieu ') + AGES[lu] + '.'; r.exact = lu === k; }
    if (id === 'facture' && I !== 'echec') r.texte = I === 'partielle' ? 'L’ouvrage est solide et ancien, peut-être nain.' : 'La facture est naine, sans doute possible.';
    if (id === 'dessous' && I !== 'echec') { r.texte = I === 'partielle' ? 'Le sol sonne creux par endroits : il y a quelque chose dessous.' : qui + ' trouve l’accès : ' + x.souterrain.nom.split(' · ')[0].toLowerCase() + ' sous le lieu' + (x.souterrain.niveaux > 1 ? ', sur plusieurs niveaux.' : '.');
      r.decouverte = { cle: 'dessous:' + site.id, type: 'souterrain', topic: 'souterrains', texte: (I === 'partielle' ? 'il y a quelque chose sous ' : 'il y a ' + x.souterrain.nom.split(' · ')[0].toLowerCase() + ' sous ') + site.name.split(' · ')[0] + '.', court: 'un souterrain sous ' + site.name.split(' · ')[0], gx: site.gx, gz: site.gz, rayon: 0, certitude: I === 'partielle' ? 'incertain' : 'sûr', exact: true, ref: { type: 'souterrain', site: site.id } }; }
    if (id === 'habitants' && I !== 'echec') r.texte = I === 'partielle' ? 'Des signes qui ne trompent pas : quelque chose vit en bas, et ce n’est pas amical.' : qui + ' reconnaît les signes : ' + x.habitants.slice(0, 2).join(' et ') + ', sans doute.';
    if (id === 'passage' && I !== 'echec') { r.texte = I === 'partielle' ? 'Une faille entre les pierres pourrait mener en bas, peut-être.' : qui + ' repère un second accès, à l’écart : on pourra descendre sans se faire voir.'; r.passage = I !== 'partielle';
      r.decouverte = { cle: 'passage:' + site.id, type: 'passage', topic: 'souterrains', texte: 'un second accès mène sous ' + site.name.split(' · ')[0] + '.', court: 'un passage discret', gx: site.gx, gz: site.gz, rayon: 0, certitude: I === 'partielle' ? 'incertain' : 'sûr', exact: true, ref: { type: 'souterrain', site: site.id } }; }
    if ((id === 'horizon' || id === 'traces') && I !== 'echec') {
      const g = (x.groupes || []).filter((q) => (id === 'horizon' ? q.kind !== 'faune' && q.d > 300 : q.d <= 1500)).sort((p, q) => p.d - q.d)[0];
      const dir = direction(g.gx - site.gx, g.gz - site.gz), dist = I === 'partielle' ? g.d * 1.5 : g.d, faux = id === 'traces' && I === 'partielle', lu = faux ? (g.kind === 'faune' ? 'des hommes' : 'des bêtes') : nomGroupe(g);
      r.texte = id === 'horizon' ? 'Du haut de ' + (x.info?.nom || 'l’ouvrage').toLowerCase() + ', ' + qui + ' aperçoit des fumées ' + dir + (I === 'partielle' ? ', loin.' : ', à ' + km(dist) + ' environ : ' + nomGroupe(g) + '.')
        : qui + ' relève des traces ' + (I === 'nette' ? 'fraîches ' : '') + 'menant ' + dir + (I === 'partielle' ? ' ; ce sont ' + lu + ', semble-t-il.' : ', à ' + km(dist) + ' : ' + lu + (effectif(g.pop) ? ', ' + effectif(g.pop) + ' peut-être' : '') + '.');
      const ang = Math.atan2(g.gx - site.gx, g.gz - site.gz), gx = I === 'partielle' ? site.gx + Math.sin(ang) * dist : g.gx, gz = I === 'partielle' ? site.gz + Math.cos(ang) * dist : g.gz;
      r.decouverte = { cle: (g.kind === 'faune' ? 'faune:' : 'groupe:') + g.id, type: faux ? (g.kind === 'faune' ? 'camp' : 'faune') : g.kind === 'faune' ? 'faune' : 'camp', topic: (faux ? g.kind !== 'faune' : g.kind === 'faune') ? 'nature' : 'securite', texte: lu + ' ' + dir + ' de ' + site.name.split(' · ')[0] + (I === 'partielle' ? '' : ', à ' + km(dist)) + '.', court: lu + ' près de ' + site.name.split(' · ')[0], gx: Math.round(gx), gz: Math.round(gz), rayon: I === 'nette' ? 150 : I === 'reussite' ? 400 : 1000, certitude: I === 'partielle' ? 'incertain' : 'sûr', exact: !faux && I !== 'partielle', ref: { type: g.kind === 'faune' ? 'faune' : 'bande', spot: g.id, faction: g.faction || null } };
    }
    out.push(r); vus[id] = { issue: I, jour: x.jour };
  }
  return out;
}
// Compatibilité : l'ancien examen (une lecture d'ensemble) rendu par les lectures
export function examiner(party, site, { info = {}, patine = null, souterrain = null, nain = null, jour = 0 } = {}) {
  const L = lectureLieu(party, { site, info, patine, souterrain, nain, jour }), ok = L.filter((r) => reussi(r.issue));
  return { reussi: ok.length > 0, qui: L[0]?.par || null, chance: L[0]?.chance || 0, lignes: L.filter((r) => r.texte).map((r) => r.texte), lectures: L };
}

// --- Marcher --------------------------------------------------------------------------------------------------------
// Part de fatigue en moins pour ce personnage : Marche, Infatigable ; par mauvais temps, Résistance climatique
export function allegementMarche(ch, { pluie = false, froid = false } = {}) { return clamp((effet(ch, 'fatigueMarche') + (pluie || froid ? effet(ch, 'fatigueMeteo') : 0)) / 100, 0, .45); }

// --- Passer inaperçu -------------------------------------------------------------------------------------------------
// La compagnie se repère à son membre le plus bruyant : Pas silencieux et Ombre, Marche silencieuse en terrain naturel.
// Rend le facteur appliqué à la portée de détection des monstres (1 : aucun effet).
export function facteurDetection(party, { naturel = true } = {}) {
  const L = vivants(party); if (!L.length) return 1;
  return Math.max(...L.map((ch) => 1 - clamp((effet(ch, 'bruit') + (naturel ? effet(ch, 'bruitNature') : 0)) / 100, 0, .4)));
}

// --- Camper -----------------------------------------------------------------------------------------------------------
// Ce que les compétences ajoutent à la nuit : cartes ouvertes par un savoir-faire (en plus de la classe), fourrage mieux
// fait par qui sait cueillir, sommeil mieux gardé par qui sent le danger, repos amélioré par qui sait monter un abri.
export const CARTES_SAVOIR = { pistes: ['PISTAGE_BASE', 'F-PIS-04'], collets: ['PIEGES_BASE'], priere: ['FORMATION_RELIGIEUSE'], grimoire: ['FORMATION_ARCANIQUE'] };
// Le profil de bivouac d'un personnage : ce que le bivouac (bivouac.js) lit pour ses cartes et sa nuit
export function profilBivouac(ch) {
  if (!ch || ch.mort) return { ouvre: [] };
  return { ouvre: Object.keys(CARTES_SAVOIR).filter((k) => CARTES_SAVOIR[k].some((s) => sait(ch, s))), cueille: effet(ch, 'cueillette') > 0 || sait(ch, 'RECOLTE_BASE'), danger: effet(ch, 'danger') > 0, abri: effet(ch, 'reposCamp') > 0, camp: sait(ch, 'CAMP_BASE') };
}

// --- Enquêter ----------------------------------------------------------------------------------------------------------
// Qui, dans la compagnie, sait mener une enquête de voisinage (savoir-faire d'enquête, de commérage ou de contacts) :
// la relance « Qui d'autre pourrait savoir ? » obtient alors un nom un peu moins sûr (dialogues.js, relance).
export const SAVOIRS_ENQUETE = ['ENQUETE_BASE', 'COMMÉRAGE_BASE', 'CONTACTS_BASE'];
export const enqueteur = (party) => vivants(party).find((ch) => SAVOIRS_ENQUETE.some((k) => sait(ch, k)))?.name || null;

// Lire les traces autour du bivouac (carte « Pistes relevées ») : la même lecture que sur un lieu, depuis le camp
export function lectureTraces(party, { id, gx, gz, nom = 'votre camp' }, groupes, jour) {
  const site = { id: 'bivouac:' + id, gx, gz, name: nom, type: 'bivouac' };
  return lectureLieu(party, { site, info: {}, groupes: (groupes || []).map((g) => ({ ...g, d: Math.hypot(g.gx - gx, g.gz - gz) })), jour }, {}).filter((r) => r.id === 'traces');
}

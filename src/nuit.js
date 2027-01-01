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
  salle_commune: { nom: 'salle commune de l’auberge', securite: 3, confort: 2, repos: 'auberge', prix: 0.75, ou: 'auberge' },
  relais: { nom: 'relais de diligence', securite: 3, confort: 3, repos: 'auberge', prix: 1.25, ou: 'relais' },
  temple: { nom: 'hospitalité du temple', securite: 2, confort: 2, repos: 'auberge', prix: 0.5, ou: 'temple', variable: true },
  grange: { nom: 'grange, avec la permission du fermier', securite: 2, confort: 1, repos: 'grange', prix: 0.5, ou: 'ferme' },
  caserne: { nom: 'caserne', securite: 3, confort: 2, repos: 'auberge', prix: 0, ou: 'caserne' },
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
export function conditionsDuSite(t = {}) { let q = 0; const notes = []; if (t.humide) { q -= 1; notes.push('sol détrempé'); } if (t.vent && !t.abri) { q -= 0.5; notes.push('en plein vent'); } if (t.pente) { q -= 0.5; notes.push('en pente'); } if (t.materiel?.tente) { q += 1; notes.push('sous la tente'); } if (t.materiel?.couvertures) { q += 0.5; notes.push('de bonnes couvertures'); } if (t.survie) { q += 0.5; notes.push('un camp bien monté'); } if (t.predateurs) notes.push('des bêtes rôdent'); if (t.route) notes.push('visible de la route');
  return { note: Math.max(-2, Math.min(2, q)), visible: !!t.route || (!!t.vent && !t.abri), notes }; }

// --- Tours de garde. Une nuit se partage entre ceux qui veillent ; chacun dort le reste.
export const REGLES_GARDE = { heures: 8, depart: 22, base: 0.45, parPoint: 0.006 /* par point de caractéristique au-dessus de 30 */, fatigue: { fatigue: -0.05, tres_fatigue: -0.15, epuise: -0.3 }, blessures: -0.25, peuple: { nain: 0.1, elfe: 0.15, halfelin: 0.05, humain: 0 }, nuitNoire: -0.12, pluie: -0.1, feu: 0.08, talent: 0.12, recuperation: 0.06 /* part du repos perdue par heure de veille */ };
// compagnie : [{ nom, veille (faux : exempté) }]. Rend les tours [{ de, a, qui }] et les heures de sommeil de chacun.
export function repartirGardes(compagnie = [], { heures = REGLES_GARDE.heures, depart = REGLES_GARDE.depart } = {}) { const veilleurs = compagnie.filter((c) => c && c.veille !== false), n = veilleurs.length; if (!n) return { tours: [], sommeil: Object.fromEntries(compagnie.map((c) => [c.nom, heures])), gardee: false };
  const duree = heures / n, tours = veilleurs.map((c, i) => ({ qui: c.nom, de: (depart + i * duree) % 24, a: (depart + (i + 1) * duree) % 24, duree })); return { tours, gardee: true, sommeil: Object.fromEntries(compagnie.map((c) => [c.nom, +(heures - (veilleurs.includes(c) ? duree : 0)).toFixed(2)])) }; }
// Ce que vaut un veilleur, de 0 à 1 : ses sens, son état, son peuple, la nuit qu'il fait. c : { perception (0 à 100 :
// la caractéristique qui sert à guetter), etat (id de fatigue.js), blesse (part de Blessures perdues), race, guet (talent
// ou savoir de vigilance) } ; ctx : { lune (0 nouvelle à 1 pleine), pluie, feu }
export function vigilance(c = {}, ctx = {}) { const R = REGLES_GARDE, r = String(c.race || '').toLowerCase(), peuple = r.startsWith('nain') ? 'nain' : r.startsWith('elf') ? 'elfe' : r.startsWith('half') ? 'halfelin' : 'humain', voitLaNuit = peuple === 'nain' || peuple === 'elfe';
  let v = R.base + ((c.perception ?? 30) - 30) * R.parPoint + (R.fatigue[c.etat] || 0) + (c.blesse || 0) * R.blessures + R.peuple[peuple] + (c.guet ? R.talent : 0); if ((ctx.lune ?? 0.5) < 0.25 && !voitLaNuit) v += R.nuitNoire; if (ctx.pluie) v += R.pluie; if (ctx.feu && !voitLaNuit) v += R.feu; return Math.max(0.05, Math.min(0.95, +v.toFixed(3))); }
// La vigilance de la nuit : celle de chaque tour, et celui qui veille à une heure donnée
export function vigilanceDeLaNuit(tours, fiches = {}, ctx = {}) { if (!tours.length) return { moyenne: 0, parTour: [] }; const parTour = tours.map((t) => ({ ...t, v: vigilance(fiches[t.qui], ctx) })); return { moyenne: +(parTour.reduce((s, t) => s + t.v * t.duree, 0) / parTour.reduce((s, t) => s + t.duree, 0)).toFixed(3), parTour }; }
export const veilleurA = (tours, heure) => tours.find((t) => (t.de <= t.a ? heure >= t.de && heure < t.a : heure >= t.de || heure < t.a)) || null;
// Ce que la veille retire au repos de chacun (multiplicateur du gain de la nuit)
export const reposApresGarde = (heuresDeVeille) => Math.max(0.6, 1 - heuresDeVeille * REGLES_GARDE.recuperation);

// --- Événements de la nuit. Ils viennent de ce qu'il y a autour : le temps qu'il fait, ce qui rôde, la route, les bêtes.
// ctx : { pluie, orage, gel, feu, abri, predateurs, brigands, mortsVivants, route, empire (secteur tenu), betes (nombre),
// vigilance (0 à 1), fete (id de la fête du jour), graine }. Rend au plus deux événements, du plus grave au plus bénin.
export const EVENEMENTS_NUIT = {
  pluie_violente: { dit: 'Une pluie battante noie le camp : on dort mal.', recuperation: -10, si: (c) => c.orage || (c.pluie && !c.abri), chance: 0.8 },
  gel: { dit: 'Il gèle à pierre fendre : le froid réveille tout le monde avant l’aube.', recuperation: -8, si: (c) => c.gel && !c.feu, chance: 0.75 },
  feu_eteint: { dit: 'Le feu s’est éteint dans la nuit.', recuperation: -4, si: (c) => c.feu && c.pluie && !c.abri, chance: 0.5 },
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

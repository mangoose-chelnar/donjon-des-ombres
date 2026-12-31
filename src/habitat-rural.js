// Habitat rural : la composition commune des fermes, hameaux et moulins. Module pur. Les deux générateurs — lieux-dits
// habités (province.js, une zone et un nœud économique) et dépendances d'une localité (sites ruraux, posées dans le
// terrain) — lisent ici de quoi est fait un lieu : ses bâtiments, leurs dimensions, ses matériaux, et les aménagements
// qui le distinguent selon le milieu (plaine, forêt, montagne, marais), le peuple et sa propre clé.
// Ce qui ne change jamais pour un lieu donné : l'ordre et la place de ses bâtiments (identifiants, portes, intérieurs).
// Ce qui varie d'un lieu à l'autre : matériaux, proportions, aménagements. Aucune production n'est décrite ici.
const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
export const MILIEUX = ['plaine', 'foret', 'montagne', 'marais'];
// Le milieu d'un lieu, d'après le biome réel (terrain.js biomeAt : parts de forêt, collines, montagne, marais)
export const milieuDe = (b) => (!b ? 'plaine' : (b.marsh ?? 0) > 0.4 ? 'marais' : (b.forest ?? 0) > 0.48 ? 'foret' : (b.hills ?? 0) > 0.45 || (b.mount ?? 0) > 0.12 ? 'montagne' : 'plaine');
// Techniques de construction : chaque peuple a les siennes ; le milieu choisit parmi elles. Humains et halfelins partagent
// le torchis et le bois ; nains et montagnards partagent la pierre sèche et la lauze — sans que les proportions se confondent.
export const TECHNIQUES = {
  humain: { murs: { plaine: 'torchis', foret: 'bois', montagne: 'pierre', marais: 'bois' }, toit: { plaine: 'chaume', foret: 'bardeau', montagne: 'lauze', marais: 'roseau' }, hauteur: 1 },
  halfelin: { murs: { plaine: 'torchis', foret: 'bois', montagne: 'torchis', marais: 'bois' }, toit: { plaine: 'chaume', foret: 'chaume', montagne: 'chaume', marais: 'roseau' }, hauteur: 0.78 },
  nain: { murs: { plaine: 'pierre', foret: 'pierre', montagne: 'pierre', marais: 'pierre' }, toit: { plaine: 'lauze', foret: 'lauze', montagne: 'lauze', marais: 'lauze' }, hauteur: 0.86 },
};
TECHNIQUES.elfe = { murs: { plaine: 'bois', foret: 'bois', montagne: 'bois', marais: 'bois' }, toit: { plaine: 'bardeau', foret: 'bardeau', montagne: 'bardeau', marais: 'roseau' }, hauteur: 1.08 };
// Ce que chaque peuple cultive ou exploite de préférence. Ce sont des PRÉFÉRENCES (des poids), jamais des interdits : un
// nain peut tenir une ferme, un halfelin une carrière — c'est seulement plus rare. Aucun site existant n'est modifié.
export const PREFERENCES_RURALES = {
  humain: { ferme: 3, hameau: 3, bergerie: 2, etable: 2, porcherie: 2, verger: 1.5, scierie: 2.5, charbonniere: 2, moulin: 2, mine: 1, carriere: 1, relais: 2 }, /* agriculture, élevage, exploitation forestière */
  halfelin: { verger: 4, ferme: 3, porcherie: 2.5, etable: 2, bergerie: 1.5, moulin: 2, relais: 2, hameau: 2, scierie: 0.4, charbonniere: 0.3, mine: 0.2, carriere: 0.2 }, /* maraîchage, vergers, élevage, alimentation */
  nain: { carriere: 4, mine: 4, bergerie: 2, etable: 1, moulin: 1, charbonniere: 1.5, relais: 1, hameau: 1, ferme: 0.5, porcherie: 0.5, scierie: 0.5, verger: 0.2 }, /* carrières, mines, forges, élevage montagnard */
  elfe: { scierie: 2, verger: 3, charbonniere: 0.3, hameau: 1.5, ferme: 0.6, bergerie: 0.6, etable: 0.3, porcherie: 0.2, moulin: 0.4, mine: 0.1, carriere: 0.1, relais: 0.5 }, /* activités forestières, apiculture, herboristerie */
};
export const ACTIVITES_A_VENIR = { nain: ['forge'], elfe: ['rucher', 'herboristerie'], halfelin: ['potager', 'fournil'] }; /* types de sites que ces peuples appelleront, quand ils existeront */
// Le peuple qui tient le plus volontiers un site de ce type, parmi ceux présents (parts : { peuple: part de la population })
export function peuplePourSite(type, cle, parts = { humain: 1 }) { const L = Object.entries(parts).filter(([p, v]) => v > 0 && PREFERENCES_RURALES[p]).map(([p, v]) => [p, v * (PREFERENCES_RURALES[p][type] ?? 1)]), tot = L.reduce((a, x) => a + x[1], 0); if (!tot) return 'humain'; let u = hsh(String(cle), 23) * tot; for (const [p, v] of L) { if ((u -= v) < 0) return p; } return L[L.length - 1][0]; }
// Part de chaque peuple parmi ceux qui tiennent un site isolé, selon l'implantation. Base : la part des maisons de campagne
// (dynasties.js) ; les nains tiennent surtout la montagne, les halfelins les plaines — davantage vers le Moot, au sud.
export const IMPLANTATION_PEUPLES = { nain: { montagne: 6, foret: 0.6, plaine: 0.5, marais: 0.2 }, halfelin: { plaine: 1, foret: 0.5, montagne: 0.15, marais: 0.3, sud: 3 } };
export function partsPeuples(milieu, pays, base = { nain: 0.01, halfelin: 0.07 }) { const I = IMPLANTATION_PEUPLES, nain = base.nain * (I.nain[milieu] ?? 1), halfelin = base.halfelin * (I.halfelin[milieu] ?? 1) * (pays === 'sud' ? I.halfelin.sud : 1); return { humain: Math.max(0, 1 - nain - halfelin), nain, halfelin }; }
// Aménagements propres à chaque milieu : ce qui fait qu'un hameau forestier ne ressemble pas à un hameau de plaine
export const AMENAGEMENTS = { plaine: ['meule', 'champ', 'puits', 'cloture', 'meule', 'charrette'], foret: ['tas_de_bois', 'billes', 'sechoir', 'tas_de_bois', 'cloture', 'souche'], montagne: ['muret', 'enclos', 'abreuvoir', 'pierres', 'muret', 'tas_de_bois'], marais: ['sechoir', 'tourbe', 'barque', 'tourbe', 'cloture', 'tas_de_bois'] };
// Plans de base. « lieu-dit » : repère de la zone (x vers l'est, z vers le sud, portes nommées) ; « dependance » : repère du
// site (façade vers +z). Les deux décrivent le même lieu — logis, grange, moulin — à l'endroit où chaque générateur l'a
// toujours posé, pour que rien ne bouge dans les parties existantes.
const PLANS = {
  ferme: {
    'lieu-dit': { batiments: [{ role: 'logis', id: 'g0', x: -7, z: -4, w: 9, d: 7, h: 4.2, porte: 'e', usage: 'house', cave: 0.4 }, { role: 'grange', id: 'g1', x: 9, z: -3, w: 9, d: 8, h: 4.6, porte: 'w', usage: 'stable' }], fixes: [{ role: 'puits', x: 1, z: 6 }], places: [[-15, 7], [15, 8], [-3, -15], [7, 13], [-14, -13], [16, -12]], extent: 22 },
    dependance: { batiments: [{ role: 'logis', x: -7, z: -8, w: 7, d: 6 }, { role: 'grange', x: 7, z: -8, w: 9, d: 7 }], fixes: [], places: [[-13, 6], [3, 6], [-15, -3], [15, -2], [0, -16], [-4, 12]] } },
  moulin: {
    'lieu-dit': { batiments: [{ role: 'moulin', id: 'g0', x: 0, z: -9, w: 7, d: 7, h: 9, porte: 's', usage: 'mill' }, { role: 'logis', id: 'g1', x: -12, z: 4, w: 8, d: 7, h: 4.2, porte: 'e', usage: 'house', enseigne: 'Maison du meunier' }], fixes: [], places: [[10, 5], [-4, 13], [12, -4], [-14, -8]], extent: 24 },
    dependance: { batiments: [{ role: 'moulin', x: 0, z: -8, w: 9, d: 7 }], fixes: [{ role: 'sacs', x: -6, z: 2 }], places: [[-11, -4], [10, 4], [-9, 9]] } },
  hameau: {
    'lieu-dit': null, /* un hameau habité suit le plan de village (rues, parcelles) : seuls ses aménagements viennent d'ici */
    dependance: { batiments: [{ role: 'logis', x: -11, z: -9, w: 7, d: 6 }, { role: 'logis', x: 0, z: -12, w: 7, d: 6 }, { role: 'logis', x: 11, z: -9, w: 7, d: 6 }, { role: 'logis', x: -11, z: 5, w: 7, d: 6 }, { role: 'logis', x: 11, z: 5, w: 7, d: 6 }], fixes: [], places: [[-5, 12], [0, -2], [-18, -2], [18, -2], [5, 13], [0, -19]] } },
};
export const TYPES_HABITAT = Object.keys(PLANS);
// La composition d'un lieu. o : { cle (identifiant du lieu), milieu, peuple, implantation, nature (moulin : 'eau' | 'vent'), aisance }
export function composition(type, o = {}) { const P = PLANS[type]; if (!P) return null; const imp = o.implantation || 'dependance', cle = String(o.cle || type), milieu = MILIEUX.includes(o.milieu) ? o.milieu : 'plaine', peuple = TECHNIQUES[o.peuple] ? o.peuple : 'humain', T = TECHNIQUES[peuple], plan = P[imp];
  const murs = T.murs[milieu], toit = T.toit[milieu], elements = [], places = plan ? plan.places : PLANS.hameau.dependance.places, libre = imp === 'dependance';
  for (const [i, b] of (plan?.batiments || []).entries()) { const k = libre ? 0.92 + hsh(cle, 11 + i) * 0.16 : 1, kd = libre ? 0.92 + hsh(cle, 31 + i) * 0.16 : 1; /* proportions propres au lieu ; les lieux-dits gardent leurs dimensions (portes, intérieurs) */
    elements.push({ ...b, w: +(b.w * k).toFixed(2), d: +(b.d * kd).toFixed(2), h: b.h ?? +((b.role === 'grange' ? 3.4 : 3) * T.hauteur * (libre ? 0.94 + hsh(cle, 51 + i) * 0.14 : 1)).toFixed(2), murs: b.role === 'grange' && murs === 'torchis' ? 'bois' : murs, toit, batiment: true, index: i, ...(b.role === 'moulin' ? { nature: o.nature || 'vent' } : {}) }); }
  for (const f of plan?.fixes || []) elements.push({ ...f, fixe: true });
  /* aménagements : deux à quatre, tirés dans ceux du milieu, posés sur les places libres du plan — jamais devant une porte */
  const choix = AMENAGEMENTS[milieu], n = Math.min(places.length, 2 + Math.floor(hsh(cle, 3) * 3)), ordre = places.map((p, i) => [hsh(cle, 70 + i), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), debut = Math.floor(hsh(cle, 5) * choix.length);
  for (let i = 0; i < n; i++) elements.push({ role: choix[(debut + i) % choix.length], x: ordre[i][0], z: ordre[i][1], angle: +(hsh(cle, 90 + i) * 6.283).toFixed(2), amenagement: true });
  return { type, implantation: imp, milieu, peuple, murs, toit, extent: plan?.extent ?? null, variante: Math.floor(hsh(cle, 7) * 1000), elements }; }
export const batimentsDe = (C) => (C ? C.elements.filter((e) => e.batiment) : []);
export const amenagementsDe = (C) => (C ? C.elements.filter((e) => e.amenagement || e.fixe) : []);

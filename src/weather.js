// Météo et saisons : un service commun au monde, pas un effet autour du joueur. Le temps qu'il fait en un point et à un
// instant se calcule sans état (meteoA) : tout système peut le demander pour un voyageur, une armée ou un village, que le
// joueur soit là ou non, et une sauvegarde rechargée retrouve le même ciel. Trois niveaux : le climat de la région
// (tendance de plusieurs jours), des fronts qui traversent la province d'ouest en est, et le microclimat du lieu
// (altitude, milieu, eau, heure). Les champs sont continus dans l'espace et le temps : deux lieux voisins ont des temps
// voisins et l'on passe du ciel clair à l'orage par degrés. L'hiver couvre le pays de neige.
import * as THREE from '../vendor/three.module.min.js';

import { seasonOf, landscape, SEASONS } from './calendar.js';
export { seasonOf, SEASONS };
export const WEATHER = {
  clair: { label: 'temps clair', grey: 0, fog: 1, light: 1 },
  nuageux: { label: 'ciel partagé', grey: 0.25, fog: 0.95, light: 0.93 },
  couvert: { label: 'ciel couvert', grey: 0.55, fog: 0.8, light: 0.8 },
  brume: { label: 'brouillard', grey: 0.6, fog: 0.26, near: 4, light: 0.75 },
  pluie: { label: 'pluie', grey: 0.75, fog: 0.55, light: 0.65, fall: 'pluie' },
  orage: { label: 'orage', grey: 0.9, fog: 0.42, light: 0.5, fall: 'pluie', flash: true },
  gresil: { label: 'grésil', grey: 0.7, fog: 0.5, light: 0.7, fall: 'neige' },
  neige: { label: 'neige', grey: 0.6, fog: 0.38, light: 0.8, fall: 'neige' },
};
const h3 = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
// Bruit lissé à trois dimensions (deux d'espace, une de temps) : continu, donc sans saut d'une case ou d'une heure à l'autre
function bruit(x, y, z, g) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = lis(x - i), v = lis(y - j), w = lis(z - k), L = (a, b, c) => h3(a + g * 17.3, b - g * 5.1, c + g * 9.7);
  return mix(mix(mix(L(i, j, k), L(i + 1, j, k), u), mix(L(i, j + 1, k), L(i + 1, j + 1, k), u), v), mix(mix(L(i, j, k + 1), L(i + 1, j, k + 1), u), mix(L(i, j + 1, k + 1), L(i + 1, j + 1, k + 1), u), v), w); }

// --- Réglages de l'atmosphère : seule source. Valeurs d'équilibrage, non un modèle validé. ---
export const ATMOSPHERE = {
  region: { echelle: 170000, vie: 4 * 1440 },                      /* climat régional : 170 km, quatre jours */
  front: { echelle: 55000, vie: 20 * 60, vitesse: 22, cap: [0.94, -0.34] }, /* fronts : 55 km, 22 km/h vers l'est-nord-est */
  local: { echelle: 9000, vie: 6 * 60 },                           /* microclimat : 9 km, six heures */
  gradient: 0.65,                                                   /* °C perdus par 100 m d'altitude */
  /* part du temps par saison, basses terres : clair, partagé, couvert, précipitations (pluie et neige), orage ; le reste est le brouillard */
  saisons: { printemps: [22, 25, 20, 25, 5], 'été': [38, 23, 15, 12, 10], automne: [16, 20, 25, 25, 4], hiver: [12, 18, 25, 36, 1] },
  /* températures de plaine : moyenne du jour et demi-écart entre le creux de 3 h et le plus chaud de 15 h */
  temperatures: { printemps: [9, 6.5, -2], 'été': [20.5, 7.5, -2.5], automne: [7, 6, -1], hiver: [-3, 5.5, 2] }, /* troisième valeur : ce qu'un ciel couvert ajoute (l'hiver il garde la chaleur, l'été il la retient) */
  milieux: { /* perturbation : décale vers le mauvais temps ; brume : penchant au brouillard ; vent : facteur ; chaud : °C ; ecart : amplitude du jour */
    plaine: { perturbation: -0.02, brume: 0.08, vent: 1.1, chaud: 0, ecart: 1 },
    foret: { perturbation: 0.02, brume: 0.11, vent: 0.5, chaud: -0.5, ecart: 0.75 },
    marais: { perturbation: 0.02, brume: 0.17, vent: 0.9, chaud: 0, ecart: 0.85 },
    collines: { perturbation: 0.04, brume: 0.09, vent: 1.25, chaud: 0, ecart: 1 },
    montagne: { perturbation: 0.07, brume: 0.08, vent: 1.6, chaud: 0, ecart: 1.1 },
    haute_montagne: { perturbation: 0.1, brume: 0.06, vent: 1.9, chaud: 0, ecart: 1.1 },
    vallee: { perturbation: 0, brume: 0.2, vent: 0.7, chaud: -0.5, ecart: 1.15 },
    riviere: { perturbation: 0, brume: 0.17, vent: 0.9, chaud: 0, ecart: 0.9 },
    ville: { perturbation: 0, brume: 0.05, vent: 0.6, chaud: 1, ecart: 0.9 },
  },
  sylvanie: { estDe: 395000, brume: 0.1, perturbation: 0.05, magie: 0.07 }, /* marches de l'est : brumes tenaces, ciel lourd, surnaturel moins rare */
  brouillard: { seuil: 0.7, saisons: { printemps: -0.03, 'été': -0.06, automne: 0.08, hiver: 0.06 } },
  magie: { echelle: 90000, vie: 6 * 1440, seuil: 0.84 },           /* perturbations surnaturelles : rares, par poches de 90 km */
  souterrain: { temperature: 10, humidite: 0.85 },
};
const A = ATMOSPHERE, MILIEU_DU_BIOME = { plain: 'plaine', forest: 'foret', marsh: 'marais', hills: 'collines' };
export const milieuDe = (biome, o = {}) => (o.alt > 1500 ? 'haute_montagne' : o.alt > 600 ? 'montagne' : o.ville ? 'ville' : o.riviere ? 'riviere' : o.vallee ? 'vallee' : MILIEU_DU_BIOME[biome] || 'plaine');
// Perturbation brute en un point : région lente + front qui avance + grain local
function brute(time, gx, gz) { const f = A.front, d = f.vitesse * 1000 / 60 * time;
  return 0.34 * bruit(gx / A.region.echelle, gz / A.region.echelle, time / A.region.vie, 1) + 0.5 * bruit((gx - f.cap[0] * d) / f.echelle, (gz - f.cap[1] * d) / f.echelle, time / f.vie, 2) + 0.16 * bruit(gx / A.local.echelle, gz / A.local.echelle, time / A.local.vie, 3); }
// Répartition de la perturbation, mesurée une fois : elle rend « u » uniforme entre 0 et 1, pour que les parts par saison soient tenues
let REP = null; function rang(v) { if (!REP) { REP = []; for (let i = 0; i < 6000; i++) REP.push(brute(i * 977.3, (i * 7919) % 600000, (i * 104729) % 600000)); REP.sort((a, b) => a - b); } let a = 0, b = REP.length; while (a < b) { const m = (a + b) >> 1; if (REP[m] < v) a = m + 1; else b = m; } const x = a <= 0 ? 0 : a >= REP.length ? REP.length - 1 : a - 1 + (v - REP[a - 1]) / ((REP[a] - REP[a - 1]) || 1); return clamp(x / (REP.length - 1)); }
// Valeurs de saison sans à-coup : interpolées d'un cœur de saison au suivant (année de 400 jours)
const COEURS = [['hiver', 16], ['printemps', 116], ['été', 216], ['automne', 316]];
function deSaison(table, doy, forcee) { if (forcee) return table[forcee].slice(); let k = 0; while (k < 4 && COEURS[k][1] <= doy) k++; const a = COEURS[(k + 3) % 4], b = COEURS[k % 4], da = ((doy - a[1]) % 400 + 400) % 400, t = da / 100; return table[a[0]].map((v, i) => mix(v, table[b[0]][i], t)); }
const NEB = [0.05, 0.4, 0.8, 1, 1]; /* nébulosité au milieu de chaque classe */

// Le temps qu'il fait en un point du monde. time : minutes de jeu ; gx, gz : mètres ; o : { biome, alt (m au-dessus de la
// plaine), ville, riviere, vallee, saison (imposée) }. Sans état et déterministe : même réponse pour les mêmes arguments.
export function meteoA(time, gx = 0, gz = 0, o = {}) {
  const land = landscape(time, o.biome), doy = land.doy, heure = ((time / 60) % 24 + 24) % 24, alt = Math.max(0, o.alt || 0), milieu = milieuDe(o.biome, o), M = A.milieux[milieu], est = gx > A.sylvanie.estDe, saison = o.saison || seasonOf(time);
  const u = clamp(rang(brute(time, gx, gz)) + M.perturbation + (est ? A.sylvanie.perturbation : 0), 0, 0.9999);
  /* classe du ciel le long de la perturbation */
  const parts = deSaison(A.saisons, doy, o.saison), tot = parts.reduce((a, b) => a + b, 0); let c = 0, bas = 0; for (let acc = 0; c < 5; c++) { bas = acc; acc += parts[c] / tot; if (u < acc) break; } c = Math.min(c, 4); const dans = clamp((u - bas) / (parts[c] / tot || 1));
  const nebulosite = clamp(c === 0 ? NEB[0] + dans * 0.18 : mix((NEB[c - 1] + NEB[c]) / 2, (NEB[c] + NEB[Math.min(4, c + 1)]) / 2, dans)), precipitation = c === 3 ? 0.15 + 0.6 * dans : c === 4 ? 0.8 + 0.2 * dans : 0;
  /* vent : porté par les fronts, freiné ou excité par le milieu */
  const f = A.front, d = f.vitesse * 1000 / 60 * time, vb = bruit((gx - f.cap[0] * d) / (f.echelle * 0.7), (gz - f.cap[1] * d) / (f.echelle * 0.7), time / (f.vie * 0.6), 4);
  const force = clamp((0.08 + 0.5 * vb + 0.32 * u * u + (c === 4 ? 0.15 : 0)) * M.vent), cap = (Math.atan2(f.cap[0], -f.cap[1]) * 180 / Math.PI + (bruit(gx / A.region.echelle, gz / A.region.echelle, time / 1440, 5) - 0.5) * 120 + 360) % 360;
  /* température : saison, heure (creux vers 3 h, plus chaud vers 15 h), humeur de la région, ciel, altitude, milieu */
  const [moy, demi, nuage] = deSaison(A.temperatures, doy, o.saison), humeur = (bruit(gx / A.region.echelle, gz / A.region.echelle, time / (3 * 1440), 6) - 0.5) * 12;
  const temperature = Math.round(10 * (moy + humeur + demi * M.ecart * (1 - 0.45 * nebulosite) * Math.cos((heure - 15) / 24 * 2 * Math.PI) - A.gradient * alt / 100 + M.chaud - 1.5 * precipitation + (nebulosite - 0.5) * nuage)) / 10;
  const humidite = clamp(0.3 + 0.45 * u + (milieu === 'marais' ? 0.2 : milieu === 'foret' || milieu === 'riviere' || milieu === 'vallee' ? 0.1 : 0) + (heure < 8 || heure > 21 ? 0.07 : 0) + (precipitation ? 0.12 : 0));
  /* brouillard : air humide, calme, fraîcheur de la nuit et du matin, eaux et creux */
  const matin = heure >= 4 && heure < 9 ? 0.16 * (1 - Math.abs(heure - 6.5) / 2.5) + 0.06 : heure >= 21 || heure < 4 ? 0.07 : heure < 11 ? 0.03 : -0.08;
  const penchant = 0.62 * bruit(gx / A.local.echelle, gz / A.local.echelle, time / (A.local.vie * 1.6), 7) + 0.18 * humidite + matin + M.brume + (est ? A.sylvanie.brume : 0) + A.brouillard.saisons[saison] - 0.3 * force - (temperature > 18 ? 0.1 : 0);
  const brouillard = precipitation > 0.5 ? 0 : clamp((penchant - A.brouillard.seuil) / 0.12);
  /* surnaturel : rare, par poches ; moins rare en Sylvanie */
  const mg = bruit(gx / A.magie.echelle, gz / A.magie.echelle, time / A.magie.vie, 8) * 0.8 + 0.2 * bruit(gx / A.magie.echelle, gz / A.magie.echelle, time / 1440, 9), seuilM = A.magie.seuil - (est ? A.sylvanie.magie : 0), magie = mg > seuilM ? { force: +clamp((mg - seuilM) / 0.05).toFixed(2), nom: brouillard ? 'brume surnaturelle' : c >= 3 ? 'tempête de magie' : 'lueurs dans le ciel' } : null;
  /* le temps, en un mot */
  const type = c === 4 ? (temperature <= 0 ? 'neige' : 'orage') : c === 3 ? (temperature <= 0.5 ? 'neige' : temperature <= 2 ? 'gresil' : 'pluie') : brouillard > 0 ? 'brume' : c === 2 ? 'couvert' : c === 1 ? 'nuageux' : 'clair';
  /* manteau de neige : la saison, la chute en cours, et la hauteur (neige qui tient quand la moyenne du lieu passe sous zéro) */
  const enneigement = clamp(Math.max(type === 'neige' ? 1 : 0, o.saison === 'hiver' ? 0.85 : o.saison ? 0 : land.snow, alt > 300 ? (3 - (moy - A.gradient * alt / 100)) / 3 : 0));
  const visibilite = Math.round(type === 'brume' ? mix(600, 60, brouillard) : type === 'neige' ? mix(2500, 300, precipitation) : type === 'orage' ? 1500 : type === 'pluie' || type === 'gresil' ? mix(8000, 1800, precipitation) : mix(30000, 12000, nebulosite));
  const matinee = heure >= 4 && heure < 9, P = [];
  if (temperature < 0) P.push('gel'); if (matinee && temperature < 0 && c <= 1) P.push('gelée matinale'); if (matinee && temperature >= 1 && c <= 1 && humidite > 0.5 && force < 0.35) P.push('rosée');
  if (temperature > -3 && temperature < 1 && (precipitation > 0 || brouillard > 0)) P.push('verglas'); if (c === 4 && temperature > 8 && dans > 0.6) P.push('grêle'); if (temperature > 28) P.push('canicule');
  if (force > 0.8) P.push('tempête'); if (type === 'neige' && force > 0.6) P.push(alt > 600 ? 'blizzard' : 'congères'); if (alt > 600 && enneigement > 0.5 && (precipitation > 0.5 || temperature > 3)) P.push('risque d’avalanche');
  if (brouillard > 0 && (milieu === 'vallee' || milieu === 'riviere')) P.push('brouillard de vallée'); if (magie) P.push(magie.nom);
  return { type, saison, milieu, altitude: alt, heure, perturbation: u, pression: Math.round(1032 - 44 * u), nebulosite, precipitation, temperature, humidite, vent: { force, cap: Math.round(cap), beaufort: Math.round(force * 10) }, brouillard, visibilite, enneigement, gel: temperature < 0, phenomenes: P, magie, land };
}
// Pluie tombée sur une durée (heures), par sondages : crue, sécheresse, galeries noyées. Plus coûteux : à la demande.
export function cumulPluie(time, gx, gz, heures = 48, o = {}) { const n = Math.max(4, Math.min(24, Math.round(heures / 4))); let s = 0; for (let i = 0; i < n; i++) s += meteoA(time - (i + 0.5) * heures * 60 / n, gx, gz, o).precipitation; return s / n; }
export const risquesDuLieu = (time, gx, gz, o = {}) => { const j2 = cumulPluie(time, gx, gz, 48, o), j20 = cumulPluie(time, gx, gz, 480, o); return { crue: j2 > 0.3 && !!o.riviere, inondation: j2 > 0.4, secheresse: j20 < 0.02 && seasonOf(time) === 'été', pluie48: +j2.toFixed(2) }; };
// Sous terre : pas de ciel. Température stable, air humide, courants d'air près des bouches ; l'eau vient de la surface.
export function meteoSouterraine(time, gx = 0, gz = 0, o = {}) { const S = A.souterrain, prof = Math.max(1, o.profondeur || 1), dessus = meteoA(time, gx, gz, o), j2 = cumulPluie(time, gx, gz, 48, o);
  return { type: 'souterrain', souterrain: true, temperature: Math.round(mix(S.temperature, dessus.temperature, 0.25 / prof) * 10) / 10, humidite: clamp(S.humidite + 0.1 * j2), courant: +(dessus.vent.force * 0.35 / prof).toFixed(2), visibilite: null, precipitation: 0, inondation: j2 > 0.4, phenomenes: j2 > 0.4 ? ['eaux montantes'] : [], magie: dessus.magie }; }
// Ce que la météo fait aux systèmes du jeu : une seule table de coefficients, lue par qui en a besoin (déplacement,
// fatigue, bivouac aujourd'hui ; perception, tir, combat, agriculture, transport, faune et hordes à leurs lots).
export function effetsMeteo(w) { if (!w || w.souterrain) return { pluie: false, froid: false, chaleur: false, vent: false, boue: 0, neige: 0, glissant: false, visibilite: 1, ouie: 1, tir: 1, allure: 1, traces: false, abriCherche: false };
  const pluie = w.precipitation > 0 && w.type !== 'neige' && w.type !== 'gresil', neige = w.type === 'neige' ? 1 : w.enneigement > 0.5 ? 0.6 : 0, boue = pluie ? 0.4 + 0.6 * w.precipitation : 0;
  return { pluie, froid: w.temperature < 3, chaleur: w.temperature > 28, vent: w.vent.force > 0.6, boue, neige, glissant: w.phenomenes.includes('verglas') || (pluie && w.precipitation > 0.6),
    visibilite: clamp(w.visibilite / 12000, 0.05, 1), ouie: clamp(1 - 0.5 * w.precipitation - 0.4 * Math.max(0, w.vent.force - 0.5)), tir: clamp(1 - 0.35 * w.vent.force - 0.3 * w.precipitation - 0.5 * w.brouillard, 0.2, 1),
    allure: clamp(1 - 0.25 * boue - 0.3 * neige - (w.vent.force > 0.8 ? 0.15 : 0), 0.4, 1), traces: neige > 0 || boue > 0.5, abriCherche: w.precipitation > 0.5 || w.vent.force > 0.8 || w.temperature < -8 || w.temperature > 30 }; }
// Ce qu'une espèce ou une faction fait du temps : réglable, lu à leurs lots (A38, A39, A41). Rien n'est branché ici.
export const SENSIBILITES = { morts_vivants: { brumeDeNuit: 1.25 }, hommes_rats: { grandJour: 0.7, pluieLongue: 'galeries noyées' }, vivants: { canicule: 'fatigue', tempete: 'abri' }, magiques: { tempeteDeMagie: 'trouble' } };

// Le temps pour le rendu et les règles du jeu : meteoA, plus l'aspect (gris, brume, lumière, chute). `force` impose un temps
// ou une saison (essais, extensions). Signature d'origine conservée ; `o` ajoute l'altitude et le milieu fin.
let dernier = null;
export function weatherAt(time, biome, gx = 0, gz = 0, force, o = {}) {
  const cle = Math.floor(time) + '|' + biome + '|' + Math.round(gx / 20) + '|' + Math.round(gz / 20) + '|' + (force?.type || '') + (force?.season || '') + '|' + Math.round((o.alt || 0) / 10) + (o.ville ? 'v' : '') + (o.riviere ? 'r' : ''); if (dernier?.cle === cle) return dernier.w;
  const m = meteoA(time, gx, gz, { ...o, biome, saison: force?.season }), type = force?.type && WEATHER[force.type] ? force.type : m.type, B = WEATHER[type], impose = type !== m.type;
  const w = { ...m, type, season: m.saison, snow: m.enneigement, ...B };
  if (!impose) { /* aspect continu : le ciel se charge et la brume s'épaissit par degrés */
    w.grey = clamp(0.5 * B.grey + 0.5 * (0.62 * m.nebulosite + 0.3 * m.precipitation)); if (type === 'brume') { w.fog = mix(0.6, 0.2, m.brouillard); w.near = mix(12, 3, m.brouillard); }
    w.light = clamp(0.5 * B.light + 0.5 * (1 - 0.3 * m.nebulosite - 0.2 * m.precipitation)); w.label = m.phenomenes.includes('blizzard') ? 'blizzard' : m.phenomenes.includes('tempête') && type !== 'orage' ? 'tempête' : type === 'brume' && m.brouillard < 0.4 ? 'brume' : B.label; }
  dernier = { cle, w }; return w;
}

const AUTUMN = new THREE.Color(0xb8742a), BARE = new THREE.Color(0x5a4a3a);
const SNOW_ON = { grass: 1, path: 0.6, roof: 0.85, cobble: 0.5, rock: 0.5 }; // part de neige selon la matière
export function createWeather(scene) {
  const N = 1400, pos = new Float32Array(N * 3), vel = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 26; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; vel[i] = 0.7 + Math.random() * 0.6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  // la pluie : des traits obliques plutôt que des points, pour qu'on la voie tomber
  const NR = 900, rp = new Float32Array(NR * 6), rs = new Float32Array(NR * 3); for (let i = 0; i < NR; i++) { rs[i * 3] = (Math.random() - 0.5) * 50; rs[i * 3 + 1] = Math.random() * 24; rs[i * 3 + 2] = (Math.random() - 0.5) * 50; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xb8c8dc, transparent: true, opacity: 0.55, fog: false, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const cur = { grey: 0, fog: 1, near: 45, light: 1, snow: 0 }; let flash = 0, scan = 0, lastSnow = -1, lastLight = -1;
  const grey = new THREE.Color();
  return {
    cur,
    // w : résultat de weatherAt (ou null à l'intérieur) ; renvoie le facteur de lumière
    update(dt, w, cam, group, daylight, time) {
      const k = Math.min(1, dt * 0.6), t = w || { grey: 0, fog: 1, light: 1, snow: 0 };
      cur.grey += (t.grey - cur.grey) * k; cur.fog += (t.fog - cur.fog) * k; cur.light += (t.light - cur.light) * k; cur.snow += (t.snow - cur.snow) * Math.min(1, dt * 0.25);
      const fall = w?.fall; pts.visible = fall === 'neige'; rain.visible = fall === 'pluie';
      if (rain.visible) {
        const storm = w.flash ? 1.5 : 1;
        for (let i = 0; i < NR; i++) { rs[i * 3 + 1] -= 24 * storm * dt; rs[i * 3] += 3 * storm * dt; if (rs[i * 3 + 1] < -2) { rs[i * 3 + 1] = 22; rs[i * 3] = (Math.random() - 0.5) * 50; rs[i * 3 + 2] = (Math.random() - 0.5) * 50; }
          rp[i * 6] = rs[i * 3]; rp[i * 6 + 1] = rs[i * 3 + 1]; rp[i * 6 + 2] = rs[i * 3 + 2]; rp[i * 6 + 3] = rs[i * 3] - 0.14 * storm; rp[i * 6 + 4] = rs[i * 3 + 1] + 1.1; rp[i * 6 + 5] = rs[i * 3 + 2]; }
        rg.attributes.position.needsUpdate = true; rain.position.set(cam.position.x, cam.position.y - 6, cam.position.z);
      }
      if (fall === 'neige') {
        const rain = false, sp = 1.7;
        mat.size = rain ? 0.09 : 0.2; mat.color.set(rain ? 0x9fb4c8 : 0xffffff); mat.opacity = rain ? 0.6 : 0.9;
        for (let i = 0; i < N; i++) {
          pos[i * 3 + 1] -= sp * vel[i] * dt;
          if (!rain) { pos[i * 3] += Math.sin(time * 0.8 + i) * 0.5 * dt; pos[i * 3 + 2] += Math.cos(time * 0.6 + i * 1.7) * 0.5 * dt; }
          if (pos[i * 3 + 1] < -2) { pos[i * 3 + 1] = 24; pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; }
        }
        geo.attributes.position.needsUpdate = true; pts.position.set(cam.position.x, cam.position.y - 6, cam.position.z);
      }
      flash = Math.max(0, flash - dt * 3); if (w?.flash && Math.random() < dt / 9) flash = 1; // éclair
      // Manteau de neige : on éclaircit les matières qui la retiennent (sol, toits, feuillages), au fil de la lumière du jour
      scan -= dt;
      if (group && (scan <= 0 || Math.abs(cur.snow - lastSnow) > 0.01 || Math.abs(daylight - lastLight) > 0.02)) {
        const full = scan <= 0; if (full) scan = 2.5; lastSnow = cur.snow; lastLight = daylight;
        const seen = new Set();
        group.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) {
          if (seen.has(m) || !m.emissive) continue; seen.add(m);
          if (m.userData.snowW === undefined) { const c = m.color || { r: 1, g: 1, b: 1 }; m.userData.snowW = SNOW_ON[m.map?.name] ?? (!m.map && c.g > c.r * 1.12 && c.g > c.b * 1.12 ? 0.6 : 0); }
          if (m.userData.snowW) m.emissive.setScalar(m.userData.snowW * cur.snow * 0.62 * (0.25 + 0.75 * daylight));
          const L = w?.land; if (L && m.color) { // saisons : l'herbe change de teinte, les feuillages roussissent puis tombent
            if (m.map?.name === 'grass') m.color.setRGB(L.grass[0], L.grass[1], L.grass[2]);
            else if (m.userData.snowW === 0.6 && !m.map) { if (!m.userData.base) m.userData.base = m.color.clone(); m.color.copy(m.userData.base).lerp(AUTUMN, L.leaf * 0.85).lerp(BARE, L.bare * 0.8); }
          }
        } });
      }
      return cur.light + flash * 1.5;
    },
    tint(color) { grey.setScalar(0.1 + 0.75 * (color.r + color.g + color.b) / 3); /* un ciel couvert reste sombre la nuit */ color.lerp(grey, cur.grey); if (flash > 0.5) color.lerp(new THREE.Color(0xdfe6ff), 0.6); return color; },
    clear(group) { group?.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.emissive && m.userData.snowW) m.emissive.setScalar(0); }); pts.visible = false; rain.visible = false; },
  };
}

// ---------------------------------------------------------------------------
// Les deux lunes. Mannslieb, blanche, suit un cycle régulier de 25 jours. Morrslieb, verdâtre, est erratique :
// sa taille et son éclat changent d'une nuit à l'autre sans règle. Leur lumière éclaire la nuit : une nuit de
// pleine Mannslieb est claire, une nuit sans lune est d'encre, et Morrslieb grosse verdit le pays.
// ---------------------------------------------------------------------------
export const MANN_CYCLE = 25;
export function moons(time, force) {
  const day = time / 1440, ph = ((day + 6) % MANN_CYCLE) / MANN_CYCLE;              // 0 = nouvelle, 0,5 = pleine
  const mann = { phase: ph, lit: (1 - Math.cos(ph * 2 * Math.PI)) / 2 };
  const n = Math.floor(day + 0.5), r1 = h3(n, 7.3, 1.1), r2 = h3(n, 2.9, 5.7);       // change à chaque nuit (bascule à midi)
  const morr = { lit: r1 < 0.25 ? 0 : (r1 - 0.25) / 0.75, size: 0.6 + r2 * 1.3, rise: 18 + r2 * 6 };
  morr.full = morr.lit > 0.75 && morr.size > 1.4;                                  // « pleine » : grosse et brillante, nuit de mauvais augure
  const names = ['nouvelle', 'en croissant', 'au premier quartier', 'gibbeuse', 'pleine', 'gibbeuse', 'au dernier quartier', 'en croissant'];
  mann.label = 'Mannslieb ' + names[Math.round(ph * 8) % 8];
  morr.label = morr.lit < 0.05 ? '' : morr.full ? 'Morrslieb pleine' : morr.size > 1.3 ? 'Morrslieb grosse' : 'Morrslieb pâle';
  if (force === 'pleines') { mann.lit = 1; mann.phase = 0.5; mann.label = 'Mannslieb pleine'; morr.lit = 1; morr.size = 1.8; morr.full = true; morr.label = 'Morrslieb pleine'; } // Hexenstag, Geheimnistag
  return { mann, morr, light: 0.07 + 0.5 * mann.lit + 0.2 * morr.lit * Math.min(1.4, morr.size), green: Math.min(1, 0.55 * morr.lit * morr.size / (0.3 + mann.lit)) };
}

export function createSky(scene) {
  const disc = (px) => { const c = document.createElement('canvas'); c.width = c.height = px; const t = new THREE.CanvasTexture(c); return { c, t, key: '' }; };
  const mk = (d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: d.t, transparent: true, fog: false, depthWrite: false })); m.renderOrder = -5; m.visible = false; scene.add(m); return m; };
  const dm = disc(96), dr = disc(96), mann = mk(dm), morr = mk(dr);
  const draw = (d, col, shade, lit, waxing) => { // disque éclairé d'un côté : le terminateur est une demi-ellipse
    const g = d.c.getContext('2d'), R = d.c.width / 2 - 3, cx = d.c.width / 2; g.clearRect(0, 0, d.c.width, d.c.width);
    g.fillStyle = shade; g.beginPath(); g.arc(cx, cx, R, 0, 6.2832); g.fill();
    g.fillStyle = col; g.beginPath(); const s = waxing ? 1 : -1, k = 1 - 2 * lit; // k : -1 pleine … 1 nouvelle
    g.arc(cx, cx, R, -Math.PI / 2, Math.PI / 2, s < 0); g.ellipse(cx, cx, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (s > 0)); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.13)'; for (const [x, y, r] of [[0.3, -0.25, 0.2], [-0.2, 0.3, 0.26], [0.05, 0.05, 0.12], [-0.4, -0.3, 0.1]]) { g.beginPath(); g.arc(cx + x * R, cx + y * R, r * R, 0, 6.2832); g.fill(); }
    d.t.needsUpdate = true;
  };
  // étoiles
  const N = 420, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * 6.2832, e = Math.asin(Math.random() * 0.95 + 0.04), r = 340; sp[i * 3] = Math.cos(a) * Math.cos(e) * r; sp[i * 3 + 1] = Math.sin(e) * r; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.frustumCulled = false; stars.renderOrder = -6; scene.add(stars);
  const place = (m, hour, rise, span, tilt, size, cam, vis, distance=1) => { // course d'est en ouest ; t : part de la traversée
    const t = (((hour - rise) % 24) + 24) % 24 / span; m.visible = vis > 0.02 && t >= 0 && t <= 1; if (!m.visible) return;
    const el = 0.1 + Math.sin(t * Math.PI) * tilt, az = Math.PI * t, r = 320*distance; // lever à l'est (+x), culmination au sud (+z), coucher à l'ouest
    m.position.set(cam.position.x + Math.cos(az) * Math.cos(el) * r, cam.position.y + Math.sin(el) * r, cam.position.z + Math.sin(az) * Math.cos(el) * r * 0.8);
    m.scale.setScalar(size*distance); m.lookAt(cam.position); m.material.opacity = vis;
  };
  return {
    update(time, cam, night, grey, indoor, force, distance=1) {
      if (indoor) { mann.visible = morr.visible = false; stars.material.opacity = 0; return; }
      const mo = moons(time, force), hour = (time / 60) % 24, clear = Math.max(0, 1 - grey * 1.15), vis = night * clear;
      const km = Math.round(mo.mann.phase * 32) + '', kr = Math.round(mo.morr.lit * 16) + ':' + Math.round(mo.morr.size * 8);
      if (dm.key !== km) { dm.key = km; draw(dm, '#eef0f4', 'rgba(60,66,84,0.55)', mo.mann.lit, mo.mann.phase < 0.5); }
      if (dr.key !== kr) { dr.key = kr; draw(dr, '#9fe08a', 'rgba(30,60,36,0.5)', mo.morr.lit, true); }
      place(mann, hour, 18.5, 12, 0.85, 26, cam, vis,distance);
      place(morr, hour, mo.morr.rise, 9, 0.55, 13 * mo.morr.size, cam, mo.morr.lit < 0.05 ? 0 : vis,distance);
      stars.position.copy(cam.position); stars.scale.setScalar(distance); stars.material.opacity = vis * 0.9;
    },
  };
}

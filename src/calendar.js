// Calendrier impérial. L'année compte 400 jours : douze mois de 32 ou 33 jours et six jours intercalaires qui
// n'appartiennent à aucun mois ni à aucune semaine (Hexenstag, Mitterfruhl, Sonnstill, Geheimnistag, Mittherbst,
// Mondstille). La semaine a huit jours. La partie commence le 32 Erntezeit 2522, deux jours avant Mittherbst.
// Les saisons changent le paysage peu à peu : voir landscape().
export const YEAR = 400, START_DOY = 264, START_YEAR = 2522;
export const WEEK = ['Wellentag', 'Aubentag', 'Marktag', 'Backertag', 'Bezahltag', 'Konistag', 'Angestag', 'Festag'];
// [nom, nombre de jours] ; 1 jour sans mois = jour intercalaire
export const MONTHS = [['Hexenstag', 1], ['Nachexen', 32], ['Jahrdrung', 33], ['Mitterfruhl', 1], ['Pflugzeit', 33], ['Sigmarzeit', 33], ['Sommerzeit', 33], ['Sonnstill', 1], ['Vorgeheim', 33],
  ['Geheimnistag', 1], ['Nachgeheim', 32], ['Erntezeit', 33], ['Mittherbst', 1], ['Brauzeit', 33], ['Kaldezeit', 33], ['Ulriczeit', 33], ['Mondstille', 1], ['Vorhexen', 33]];
const FIRST = []; { let d = 0; for (const [, n] of MONTHS) { FIRST.push(d); d += n; } }
export const dayIndex = (time) => Math.floor(time / 1440);
export const doy = (time) => (((dayIndex(time) + START_DOY) % YEAR) + YEAR) % YEAR;
export const doyOf = (name, dom = 1) => FIRST[MONTHS.findIndex((m) => m[0] === name)] + dom - 1;
const inter = (d) => MONTHS.some((m, i) => m[1] === 1 && FIRST[i] === d);
// Date d'un instant : { label, month, dom, feast (jour intercalaire), weekday (ou null), year, doy }
export function dateOf(time) {
  const abs = dayIndex(time) + START_DOY, year = START_YEAR + Math.floor(abs / YEAR), d = ((abs % YEAR) + YEAR) % YEAR;
  let i = MONTHS.length - 1; while (FIRST[i] > d) i--;
  const [name, n] = MONTHS[i], feast = n === 1;
  let ord = Math.floor(abs / YEAR) * (YEAR - 6) + d; for (let k = 0; k < MONTHS.length; k++) if (MONTHS[k][1] === 1 && FIRST[k] <= d) ord--; // jours ordinaires écoulés
  const weekday = feast ? null : WEEK[((ord % 8) + 8) % 8];
  return { label: feast ? `${name} ${year}` : `${weekday} ${d - FIRST[i] + 1} ${name} ${year}`, month: name, dom: feast ? 0 : d - FIRST[i] + 1, feast, weekday, wd: feast ? -1 : ((ord % 8) + 8) % 8, year, doy: d };
}
// Saisons, de fête en fête : printemps de Mitterfruhl à Sonnstill, été jusqu'à Mittherbst, automne jusqu'à Mondstille, hiver ensuite
export const SEASONS = ['hiver', 'printemps', 'été', 'automne'];
export const seasonOf = (time) => { const d = doy(time); return d < 66 || d >= 366 ? 'hiver' : d < 166 ? 'printemps' : d < 266 ? 'été' : 'automne'; };
const ramp = (d, a, b) => Math.max(0, Math.min(1, (d - a) / (b - a)));
// Le paysage au fil de l'année, sans à-coup : neige, teinte de l'herbe, feuillages.
//   snow : manteau de neige (0 à 1) · grass : teinte [r, v, b] de l'herbe · leaf : roussissement · bare : chute des feuilles
export function landscape(time, biome) {
  const d = doy(time), w = (d + 34) % YEAR; // w : jours écoulés depuis Mondstille (le cœur de l'hiver commence là)
  const early = biome === 'hills' ? 14 : 0;   // les collines blanchissent plus tôt et dégèlent plus tard
  const snow = d >= 340 - early ? ramp(d, 340 - early, 372 - early) * 0.85 : d < 70 + early ? 0.85 * (1 - ramp(d, 40 + early, 70 + early)) : 0;
  const keys = [[0, [0.84, 0.86, 0.8]], [66, [0.86, 0.92, 0.8]], [95, [0.9, 1.1, 0.84]], [150, [1, 1.05, 0.86]], [215, [1.1, 1.02, 0.76]], [266, [1.08, 0.96, 0.72]], [320, [1, 0.88, 0.7]], [366, [0.86, 0.86, 0.78]], [400, [0.84, 0.86, 0.8]]];
  let k = 0; while (keys[k + 1][0] <= d) k++; const t = (d - keys[k][0]) / (keys[k + 1][0] - keys[k][0]), grass = keys[k][1].map((v, i) => v + (keys[k + 1][1][i] - v) * t);
  const leaf = d >= 240 && d < 366 ? ramp(d, 240, 300) : 0, bare = d >= 310 ? ramp(d, 310, 360) : d < 100 ? 1 - ramp(d, 66, 100) : 0;
  return { snow, grass, leaf, bare, doy: d, w };
}

// Saison de la végétation : le modèle d'arbre à montrer. Elle suit le feuillage plutôt que le calendrier : les
// feuilles roussissent avant Mittherbst, tombent en Kaldezeit et ne reviennent qu'après Mitterfruhl.
export const VEG_SEASONS = ['printemps', 'ete', 'automne', 'hiver'];
export function vegSeason(time) { const L = landscape(time), d = L.doy; return L.bare > 0.5 ? 'hiver' : L.leaf > 0.3 ? 'automne' : d >= 66 && d < 150 ? 'printemps' : 'ete'; }

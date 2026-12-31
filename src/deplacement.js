// Déplacement : la vitesse d'un groupe à pied selon le terrain, l'allure et sa fatigue. Règles pures, sans rendu.
// La plaine est la référence (Mouvement × 1 mètre par seconde) ; les routes donnent des bonus, seuls les terrains
// difficiles ralentissent. Les coefficients ne se cumulent pas : une route en forêt vaut son coefficient de route.
export const MOUVEMENT = { humain: 4, nain: 3, halfelin: 4, elfe: 5 }; /* caractéristique M par peuple */
// Ce que vaut un point de Mouvement, en mètres par seconde : un humain (M 4) fait 8 m/s en plaine à la marche normale —
// l'allure du jeu avant les coefficients de terrain, que le joueur a demandé de retrouver. Les rapports entre terrains,
// allures et montures ne changent pas ; seuls les temps de trajet sont divisés par deux.
export const METRES_PAR_MOUVEMENT = 2;
export const mouvementDe = (c) => { if (c?.M) return c.M; const r = String(c?.race || '').toLowerCase(); return MOUVEMENT[Object.keys(MOUVEMENT).find((k) => r.startsWith(k.slice(0, 4)))] ?? MOUVEMENT.humain; };
// vitesse : coefficient sur le Mouvement ; fatigue : coût relatif par kilomètre. route : la voie porte elle-même le terrain.
export const TERRAINS = {
  chaussee: { nom: 'chaussée impériale', vitesse: 1.75, fatigue: 0.65, route: true, dur: true },
  pavee: { nom: 'route pavée', vitesse: 1.6, fatigue: 0.65, route: true, dur: true },
  route: { nom: 'route entretenue', vitesse: 1.5, fatigue: 0.75, route: true },
  chemin: { nom: 'chemin de terre', vitesse: 1.3, fatigue: 0.85, route: true },
  sentier: { nom: 'sentier', vitesse: 1.15, fatigue: 0.95, route: true },
  rue: { nom: 'rue', vitesse: 1, fatigue: 0.9 }, /* en ville : pas de bonus, pour ne pas traverser un bourg en courant d'air */
  interieur: { nom: 'intérieur', vitesse: 0.8, fatigue: 1 }, /* 6,4 m/s pour un humain : on ne court pas dans les maisons ni sous terre */
  plaine: { nom: 'plaine', vitesse: 1, fatigue: 1 },
  prairie: { nom: 'prairie', vitesse: 1, fatigue: 1 },
  champ: { nom: 'champs cultivés', vitesse: 0.95, fatigue: 1.1 },
  foret_claire: { nom: 'forêt claire', vitesse: 0.9, fatigue: 1.2 },
  foret_dense: { nom: 'forêt dense', vitesse: 0.75, fatigue: 1.5 },
  collines: { nom: 'collines', vitesse: 0.85, fatigue: 1.25 },
  pierrier: { nom: 'pierrier', vitesse: 0.65, fatigue: 1.7 },
  montagne: { nom: 'montagne escarpée', vitesse: 0.5, fatigue: 2 },
  marais: { nom: 'marécage', vitesse: 0.5, fatigue: 2.5 },
  neige: { nom: 'neige profonde', vitesse: 0.5, fatigue: 2 },
};
export const REGLES_DEPLACEMENT = { degradee: 0.5, boueuse: 0.25, /* part du bonus routier qui reste */ gue: 0.6, descente: { max: 1.1, pente: 0.12 }, montee: { seuil: 0.06, k: 2.2, min: 0.4 }, escarpe: 0.45, pierreux: 0.3, foretDense: 0.72, foretClaire: 0.35, collines: 0.5, marais: 0.5 };
// Voie du jeu (palier du réseau, revêtement) → terrain
export function terrainDeVoie(v) { if (!v) return null; const t = v.tier || 'chemin'; return t === 'chaussee' ? 'chaussee' : t === 'grande' ? (v.surf === 'pave' ? 'pavee' : 'route') : t === 'route' ? (v.surf === 'pave' ? 'pavee' : 'route') : t === 'sentier' ? 'sentier' : 'chemin'; }
// Le terrain sous les pieds. o : { interieur, rue, voie:{tier,surf,state}, biome:{forest,marsh,hills}, culture (nature de la
// parcelle), pente (dénivelé par mètre dans le sens de la marche, positif en montée), raideur (pente du sol, quel que soit le
// sens), neige (profonde), gue, combat }. Rend { id, nom, vitesse, fatigue, notes }.
export function terrainSous(o = {}) { const R = REGLES_DEPLACEMENT, notes = [];
  let id = o.interieur ? 'interieur' : o.voie ? terrainDeVoie(o.voie) : o.rue ? 'rue' : null;
  if (!id) { const b = o.biome || {}, raide = o.raideur || 0; id = o.neige ? 'neige' : b.marsh > R.marais ? 'marais' : raide > R.escarpe ? 'montagne' : raide > R.pierreux && b.hills > R.collines ? 'pierrier' : b.forest > R.foretDense ? 'foret_dense' : b.forest > R.foretClaire ? 'foret_claire' : b.hills > R.collines ? 'collines' : o.culture ? (['pature', 'fauche', 'friche', 'jachere'].includes(o.culture) ? 'prairie' : 'champ') : 'plaine'; }
  const T = TERRAINS[id]; let vitesse = T.vitesse, fatigue = T.fatigue;
  if (T.route) { let part = 1; if (o.voie?.state === 'abandonnée') { part = R.degradee; notes.push('voie dégradée'); } else if (o.voie?.state === 'boueuse' && !T.dur) { part = R.boueuse; notes.push('voie boueuse'); } if (o.neige) { part = Math.min(part, R.boueuse); notes.push('neige'); }
    if (part < 1) { vitesse = 1 + (vitesse - 1) * part; fatigue = 1 - (1 - fatigue) * part; }
    if (o.combat) { vitesse = Math.min(1, vitesse); notes.push('combat : pas de bonus routier'); } }
  if (!o.interieur) { const p = o.pente || 0; if (p > R.montee.seuil && id !== 'montagne') { const k = Math.max(R.montee.min, 1 / (1 + (p - R.montee.seuil) * R.montee.k)); vitesse *= k; fatigue /= k; notes.push('montée'); } else if (p < -0.02 && p > -R.descente.pente * 2) { vitesse *= Math.min(R.descente.max, 1 + Math.min(-p, R.descente.pente) / R.descente.pente * (R.descente.max - 1)); notes.push('descente'); }
    if (o.gue) { vitesse *= R.gue; fatigue *= 1.3; notes.push('gué'); } }
  return { id, nom: T.nom, vitesse: +vitesse.toFixed(3), fatigue: +fatigue.toFixed(3), notes }; }
// Allures : vitesse relative, fatigue relative par kilomètre, et ce qu'elles prennent au souffle (points par seconde)
export const ALLURES = {
  prudente: { nom: 'marche prudente', vitesse: 0.65, fatigue: 0.7, souffle: 0 },
  normale: { nom: 'marche normale', vitesse: 1, fatigue: 1, souffle: 0 },
  rapide: { nom: 'marche rapide', vitesse: 1.35, fatigue: 1.6, souffle: 0 },
  course: { nom: 'course', vitesse: 1.8, fatigue: 3, souffle: 0.9 },
  sprint: { nom: 'sprint', vitesse: 2.5, fatigue: 6, souffle: 5 },
};
export const ORDRE_ALLURES = ['prudente', 'normale', 'rapide', 'course']; /* celles qu'on choisit ; le sprint se tient à la touche */
// Vitesse du groupe en mètres par seconde : M moyen des valides × terrain × allure × ce que la fatigue retire
export function vitesseGroupe(Ms, terrain, allure = 'normale', malusFatigue = 1) { const m = Ms.length ? Ms.reduce((a, b) => a + b, 0) / Ms.length : MOUVEMENT.humain; return m * METRES_PAR_MOUVEMENT * (terrain?.vitesse ?? 1) * (ALLURES[allure] || ALLURES.normale).vitesse * malusFatigue; }
// La carte de bivouac du jour peut aider la marche : une seule carte, un seul bonus, plafonné. V : { vitesse (part en
// plus), terrains: { id: part de vitesse en plus }, endurance (part de fatigue en moins) } ; rend le terrain corrigé.
export const PLAFOND_CARTE = { vitesse: 0.1, terrain: 0.3, endurance: 0.25 };
export function avecCarte(terrain, V) { if (!V || !terrain) return terrain; const P = PLAFOND_CARTE, t = Math.min(P.terrain, V.terrains?.[terrain.id] || 0), g = Math.min(P.vitesse, V.vitesse || 0), k = Math.max(1 + g, 1 + t); /* le plus fort des deux, pas leur somme */ return k === 1 ? terrain : { ...terrain, vitesse: +(terrain.vitesse * k).toFixed(3), notes: [...(terrain.notes || []), 'carte de bivouac'] }; }
export const minutesPour = (km, ms) => km * 1000 / ms / 60;

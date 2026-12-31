// Campements de brigands : le plan d'un camp (décor, postes, rôles) et ce que chacun y fait. Règles pures.
// D'après le pack « Brigands et Campements V1 » (CC0). Le plan ne crée personne : il répartit les défenseurs que le site
// matérialise déjà sur les effectifs du camp, et ne déplace ni le site ni sa population.
export const ROLES_BRIGANDS = {
  chef: { nom: 'chef de bande', modele: 'brigand_chef', type: 'brigand', repos: 'idle' },
  guetteur: { nom: 'guetteur', modele: 'brigand_guetteur', type: 'brigand', repos: 'watch' },
  arbaletrier: { nom: 'arbalétrier', modele: 'brigand_arbaletrier', type: 'brigand_tireur', repos: 'idle' },
  pillard: { nom: 'pillard', modele: 'brigand_pillard', type: 'pillard', repos: 'idle' },
  eclaireuse: { nom: 'éclaireuse', modele: 'brigand_eclaireuse', type: 'brigand_tireur', repos: 'watch' },
  routier: { nom: 'déserteur', modele: 'brigand_routier', type: 'brigand', repos: 'guard' },
};
export const ORDRE_ROLES = Object.keys(ROLES_BRIGANDS);
export const DECOR_CAMP = ['foyer', 'abri', 'tente', 'caisse', 'sacs', 'lit_de_camp', 'rondins', 'tonneau', 'table', 'cloture', 'guet', 'chariot_abandonne'].map((k) => 'camp_' + k);
export const MODELES_BRIGANDS = [...ORDRE_ROLES.map((r) => ROLES_BRIGANDS[r].modele), ...DECOR_CAMP];
// L'apparence d'un rôle pour le moteur : le modèle porte déjà ses armes ; au repos le guetteur veille, le déserteur monte la garde
export const artDeRole = (role) => { const R = ROLES_BRIGANDS[role]; return R ? { kind: 'model', model: R.modele, clips: { idle: R.repos, walk: 'walk', run: 'run', attack: 'attack', hit: 'hit' } } : null; };
const hash = (s) => { let h = 2166136261; for (const k of String(s)) { h ^= k.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }, fini = (n) => (Number.isFinite(n) ? n : 0);
// ids : les défenseurs que le moteur allait de toute façon faire paraître (douze au plus) ; pop : l'effectif réel du site.
// Rend le décor (modèles et places locales, en mètres), les défenseurs avec rôle, type et poste, et la ronde.
export function planCampBrigands({ id, ids = [], pop = ids.length, angle = 0, ruine = false, petit = false, affectations = {} } = {}) {
  if (ruine) return { id, ruine: true, assets: [], defenseurs: [], points: {}, patrouille: [] };
  const vifs = ids.slice(0, Math.max(0, Math.min(12, Math.floor(fini(pop)), ids.length))), vus = new Set(); for (const k of vifs) { if (typeof k !== 'string' || vus.has(k)) throw Error('identité de défenseur invalide ou en double'); vus.add(k); }
  const a = fini(angle), ca = Math.cos(a), sa = Math.sin(a), R = petit ? 0.75 : 1, place = (x, z) => ({ x: (x * ca + z * sa) * R, z: (-x * sa + z * ca) * R }), assets = [], pose = (m, x, z, yaw = 0) => assets.push({ model: 'camp_' + m, ...place(x, z), yaw: a + yaw });
  pose('foyer', 0, 0); pose('abri', -5, 4, 0.2); pose('tente', 5, 4, -0.3); pose('caisse', -5, 2, 0.1); pose('sacs', -4, 2); pose('lit_de_camp', 5.1, 4.2); pose('rondins', -2.8, 4.5); pose('tonneau', -6, 3);
  if (!petit) { pose('table', 0, 5); pose('cloture', 6, -1, 0.3); pose('guet', -6, -3); pose('cloture', -3, -5, -0.4); pose('tente', 6, 7, 0.2); pose('chariot_abandonne', 9, 3, 0.6); }
  const P = { chef: petit ? [-2, 2] : [0, 4], guetteur: [-6, -3.9], arbaletrier: [6, -2.5], pillard: [2, 1], eclaireuse: [5, -5], routier: [-3, 1] }, points = Object.fromEntries(Object.entries(P).map(([k, [x, z]]) => [k, place(x, z)]));
  const defenseurs = vifs.map((uid, i) => { const role = ROLES_BRIGANDS[affectations[uid]] ? affectations[uid] : ORDRE_ROLES[i % ORDRE_ROLES.length], p = points[role], d = i >= 6 ? place(1.4 * Math.cos(i), 1.4 * Math.sin(i)) : { x: 0, z: 0 }; return { id: uid, role, model: ROLES_BRIGANDS[role].modele, type: ROLES_BRIGANDS[role].type, poste: { x: p.x + d.x, z: p.z + d.z }, phase: (hash(id + ':' + uid) % 1000) / 1000 }; });
  return { id, ruine: false, assets, defenseurs, points, patrouille: [[5, -5], [8, 0], [5, 7], [-4, 7], [-8, 0], [-5, -5]].map(([x, z]) => place(x, z)) }; }
// Ce que fait un brigand de camp. Le moteur dit ce qu'il perçoit vraiment : pas de télépathie, pas d'alerte sans témoin.
export const REGLES_CAMP = { porteeAlerte: 30 /* mètres : on s'appelle à la voix */, vigilance: 1.5 /* un camp alerté voit plus loin */, repli: 0.25 };
export function decisionCamp({ role, percoitDanger = false, alerteRecue = false, sante = 1, moral = 1, ennemiVisible = false, jour = true } = {}) {
  if (!percoitDanger && !alerteRecue) return { etat: role === 'eclaireuse' ? 'ronde' : role === 'guetteur' ? 'veille' : jour ? 'activite' : 'repos', emetAlerte: false };
  const emetAlerte = percoitDanger; if (sante < REGLES_CAMP.repli || moral < REGLES_CAMP.repli) return { etat: 'repli', emetAlerte };
  if (role === 'chef') return { etat: 'rassembler', emetAlerte }; if (role === 'guetteur') return { etat: 'rejoindre_groupe', emetAlerte };
  if (role === 'arbaletrier' || role === 'eclaireuse') return { etat: ennemiVisible ? 'soutien' : 'regroupement', emetAlerte };
  return { etat: ennemiVisible ? 'protection' : 'regroupement', emetAlerte }; }
// Qui entend l'alerte : les compagnons du même camp, à portée de voix de celui qui a vu
export const entendAlerte = (emetteur, autre) => !!emetteur && !!autre && emetteur !== autre && emetteur.spot != null && emetteur.spot === autre.spot && Math.hypot(emetteur.x - autre.x, emetteur.z - autre.z) <= REGLES_CAMP.porteeAlerte;

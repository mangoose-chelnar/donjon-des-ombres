// Les hommes-bêtes : seize archétypes, d'après le cahier des charges du lot A12. Données pures : base anatomique, rôle,
// rang, habitats, emploi du temps, profil de combat, sens, besoins, hiérarchie, rapport au temps qu'il fait.
// Ils n'obéissent ni à la magie (morts-vivants) ni à la peur et à l'intérêt (hommes-rats), mais à la force, à l'instinct
// et à la domination. Le jeu en lit aujourd'hui : l'emploi du temps et la météo (portée de détection), le moral (sang-froid
// du moteur tactique existant), la composition des hardes et leur meneur. Le reste — embuscade collective, instinct primal,
// frénésie, domination et rupture de harde, poursuite, ressources, migrations, rituels, événements — est enregistré ici
// pour les lots qui l'emploieront (A38 moral, A39 tactiques, A41 hordes, A28 habitats, chantier B), sans moteur parallèle.
// Emploi du temps, par tranches de trois heures (0–3 h … 21–24 h) : 0 = repos, 1 = activité normale, 2 = activité intense.
//                0–3  3–6  6–9  9–12 12–15 15–18 18–21 21–24   raid · retour · quête de nourriture, garde · repos au bois ·
const HARDE =    [2,   1,   1,   0,   1,    1,    1,    2];  // entretien, repas · reconnaissance · rassemblement · embuscades
const GUETTEUR = [2,   1,   2,   0,   1,    2,    1,    2];  // éclaireurs et coureurs : dehors à l'aube et en fin de jour
const CHEF =     [2,   1,   1,   0,   1,    1,    2,    2];  // rassemble la harde le soir
const RITUEL =   [2,   2,   0,   0,   1,    1,    2,    2];  // le chaman veille jusqu'à l'aube
const MONSTRE =  [2,   1,   0,   0,   1,    1,    1,    2];  // dort lourdement le jour
const BETE =     [2,   2,   1,   0,   0,    1,    2,    2];  // chasse au crépuscule et à l'aube
const VOL =      [0,   1,   2,   2,   1,    2,    2,    0];  // la harpie chasse à vue : de jour
const A = (nom, base, role, rang, cycle, combat, sens, habitats, plus = {}) => ({ nom, base, role, rang, cycle, combat, sens, habitats, besoins: { nourriture: true, repos: true, abri: true }, ...plus });
const C = (agressivite, moral, tactique, plus = {}) => ({ agressivite, moral, tactique, fuite: moral < 90, meute: true, ...plus });
const S = (vision, ouie, odorat, magie) => ({ vision, ouie, odorat, magie });
const BOIS = ['foret_profonde', 'campement', 'pierre_de_harde'], REPAIRE = ['repaire_monstrueux', 'foret_profonde'], SACRE = ['pierre_de_harde', 'sanctuaire_du_chaos', 'campement'];
export const ARCHETYPES = {
  ungor: A('Ungor', 'caprin léger', 'infanterie légère, éclaireur, chasseur', 1, GUETTEUR, C(45, 30, 'harcèlement collectif', { harcele: true }), S(75, 85, 75, 10), [...BOIS, 'village_devaste']),
  pillard: A('Pillard ungor', 'caprin léger', 'archer, harceleur', 1, GUETTEUR, C(50, 35, 'tir et repli', { harcele: true }), S(85, 85, 70, 10), BOIS),
  gor: A('Gor', 'caprin massif', 'guerrier de la harde', 2, HARDE, C(80, 65, 'assaut direct', { frenesie: 40 }), S(70, 75, 85, 10), [...BOIS, 'village_devaste']),
  bestigor: A('Bestigor', 'caprin massif', 'infanterie lourde d’élite', 3, HARDE, C(85, 85, 'percée lourde', { garde: 'seigneur' }), S(75, 65, 75, 10), BOIS),
  wargor: A('Wargor', 'caprin massif', 'champion, chef secondaire', 4, CHEF, C(85, 85, 'commandement', { domine: 15 }), S(80, 80, 85, 20), BOIS, { commande: ['gor', 'ungor', 'pillard'] }),
  seigneur: A('Seigneur des bêtes', 'caprin massif', 'chef de harde', 6, CHEF, C(95, 95, 'assaut coordonné', { domine: 25 }), S(85, 85, 90, 30), BOIS, { commande: ['wargor', 'bestigor', 'gor', 'ungor', 'pillard'], defiable: true }),
  chaman: A('Chaman des hardes', 'caprin massif', 'magie, rituels, pierres des hardes', 5, RITUEL, C(45, 65, 'magie et soutien'), S(65, 70, 70, 95), SACRE, { autorite: 'indépendante' }),
  minotaure: A('Minotaure', 'bovin', 'infanterie monstrueuse', 3, MONSTRE, C(95, 90, 'charge et frénésie', { frenesie: 80, charge: true }), S(55, 70, 95, 10), REPAIRE),
  doombull: A('Seigneur minotaure', 'bovin', 'commandant monstrueux', 5, MONSTRE, C(100, 95, 'domination', { frenesie: 90, charge: true, domine: 20 }), S(65, 75, 95, 20), REPAIRE, { commande: ['minotaure'], autorite: 'indépendante' }),
  centigor: A('Centigor', 'hybride quadrupède', 'raid, charge, attaque de flanc', 2, GUETTEUR, C(80, 65, 'attaque de flanc', { harcele: true, charge: true }), S(80, 80, 85, 10), ['lisiere', 'foret_profonde', 'campement']),
  chien_chaos: A('Chien du Chaos', 'canidé mutant', 'pisteur, poursuivant', 0, BETE, C(85, 60, 'poursuite', { poursuit: true }), S(70, 95, 100, 20), ['campement', 'foret_profonde']),
  razorgor: A('Razorgor', 'suidé mutant', 'bête de choc', 0, BETE, C(95, 80, 'charge brutale', { charge: true, frenesie: 60 }), S(50, 70, 90, 10), REPAIRE),
  tuskgor: A('Tuskgor', 'suidé mutant', 'animal de harde', 0, BETE, C(70, 55, 'défense territoriale'), S(55, 75, 95, 5), ['campement', 'foret_profonde']),
  harpie: A('Harpie', 'humanoïde ailé', 'prédateur aérien', 0, VOL, C(75, 40, 'harcèlement aérien', { harcele: true, poursuit: true }), S(95, 75, 50, 10), ['falaise', 'repaire_monstrueux', 'village_devaste']),
  cygor: A('Cygor', 'géant cyclopéen', 'monstre, jet de rochers', 0, MONSTRE, C(85, 85, 'attaque à distance'), S(30, 65, 60, 100), REPAIRE),
  ghorgon: A('Ghorgon', 'géant à quatre bras', 'monstre colossal', 0, MONSTRE, C(100, 100, 'destruction', { frenesie: 100, incontrolable: true }), S(65, 75, 95, 20), REPAIRE),
};
export const BASES = [...new Set(Object.values(ARCHETYPES).map((a) => a.base))]; /* neuf bases anatomiques */
// La harde tient par la force de son chef ; chaman et seigneur minotaure ont une autorité à eux.
export const HIERARCHIE = { principe: 'force, instinct, domination', chaine: ['seigneur', 'wargor', 'bestigor', 'gor', 'ungor'], independants: ['chaman', 'doombull'], defi: 'un chef affaibli peut être défié par un rival' };
export const HABITATS = { foret_profonde: 'chasse, embuscades, patrouilles', pierre_de_harde: 'centre religieux, rassemblement', campement: 'repos, repas, préparation des raids', village_devaste: 'pillage, occupation temporaire', repaire_monstrueux: 'minotaures, ghorgons et autres monstres', sanctuaire_du_chaos: 'rituels, mutations, corruption' };
export const RESSOURCES = { nourriture: 'entretien de la population', armes: 'équipement des guerriers', trophees: 'prestige du chef', territoire: 'chasse et protection', corruption: 'influence surnaturelle', autorite: 'cohésion de la harde', effectifs: 'capacité de combat et de raid' };
export const EVENEMENTS = { rassemblement: 'ordre du seigneur ou du chaman', raid_nocturne: 'cible vulnérable détectée', embuscade: 'passage de voyageurs', migration: 'manque de nourriture ou pression militaire', duel_de_domination: 'chef affaibli ou rival puissant', division: 'conflit de succession', rituel: 'activité du chaman', chasse_collective: 'réserves faibles', frenesie: 'perte de contrôle d’un monstre', grande_harde: 'rassemblement de plusieurs tribus', siege: 'supériorité numérique suffisante', dispersion: 'défaite majeure' };
// Chaque monstre du bestiaire relève d'un archétype
export const ARCHETYPE_DE = { ungor: 'ungor', ungor_pillard: 'pillard', gor: 'gor', bestigor: 'bestigor', wargor: 'wargor', seigneur_betes: 'seigneur', chaman_hardes: 'chaman', minotaure: 'minotaure', doombull: 'doombull', centigor: 'centigor', chien_chaos: 'chien_chaos', razorgor: 'razorgor', tuskgor: 'tuskgor', harpie: 'harpie', cygor: 'cygor', ghorgon: 'ghorgon' };
export const archetypeHommeBete = (type) => ARCHETYPES[ARCHETYPE_DE[type]] || null;
export const activiteHommeBete = (type, heure) => { const a = archetypeHommeBete(type); return a ? a.cycle[Math.floor((((heure % 24) + 24) % 24) / 3)] : null; };
// Ce que le temps qu'il fait change à leur humeur (w : météo du lieu, effets : effetsMeteo(w) ; les deux viennent de
// weather.js, que ce module n'importe pas). Un coefficient par créature, pas un comportement imposé à toute la harde :
// les bêtes et les monstres craignent moins la pluie, la harpie ne vole pas dans la tempête, la nuit décuple les raids.
export const METEO = { pluieForte: 0.8, tempete: 0.6, canicule: 0.75, neige: 1.1, brouillard: 1, magie: 1.2 };
export function humeurMeteo(type, w, effets) { const a = archetypeHommeBete(type); if (!a || !w || w.souterrain) return 1; let k = 1; const rude = a.rang === 0 ? 0.5 : 1 /* bêtes et monstres : à demi sensibles */, m = (v) => 1 + (v - 1) * rude;
  if (w.precipitation > 0.6 && effets?.pluie) k *= m(METEO.pluieForte); if (w.vent?.force > 0.8) k *= a.base === 'humanoïde ailé' ? 0.3 : m(METEO.tempete); if (effets?.chaleur && w.heure >= 9 && w.heure < 18) k *= m(METEO.canicule); if (effets?.neige > 0) k *= METEO.neige; if (w.magie) k *= a.sens.magie >= 90 ? 1.4 : METEO.magie; return +k.toFixed(3); }
export const PORTEE_ACTIVITE = [0.6, 0.9, 1.15];
// Portée de détection : l'heure (emploi du temps) et le temps qu'il fait
export const porteeHommeBete = (type, heure, w, effets) => { const v = activiteHommeBete(type, heure); return v == null ? 1 : +(PORTEE_ACTIVITE[v] * humeurMeteo(type, w, effets)).toFixed(3); };
// Sang-froid pour le moteur tactique (0 : ne rompt jamais ; 1 : rompt au premier revers), tiré du moral de la fiche
export const sangFroid = (type) => { const a = archetypeHommeBete(type); return a ? +(1 - a.combat.moral / 100).toFixed(2) : null; };
export const sensDominant = (type) => { const a = archetypeHommeBete(type); return a ? Object.entries(a.sens).sort((x, y) => y[1] - x[1])[0][0] : null; };
// Composition d'une harde et son meneur : seule source, lue par le jeu (bandes proches) et par le terrain (rôdeurs, camps)
/* Une bande montre au plus douze membres, pris dans l'ordre : les derniers rangs (chaman, tuskgor, razorgor) ne paraissent que dans les grandes hardes. */
export const HARDE_TYPE = ['gor', 'ungor', 'ungor_pillard', 'gor', 'ungor', 'chien_chaos', 'bestigor', 'gor', 'centigor', 'chaman_hardes', 'tuskgor', 'razorgor', 'minotaure', 'harpie'];
export const MENEUR_HARDE = 'wargor', GRAND_MENEUR = 'seigneur_betes', GRANDE_HARDE = 30; /* à partir de trente têtes, c'est un seigneur des bêtes qui mène */
export const meneurDeHarde = (effectif) => (effectif >= GRANDE_HARDE ? GRAND_MENEUR : effectif >= 10 ? MENEUR_HARDE : null);
// Monstres errants : un seul, rarement, là où les hommes-bêtes tiennent le pays. th : menace du secteur ({ faction, level }) ;
// milieu : 'forest', 'hills'… ; a, b : deux tirages entre 0 et 1 propres au lieu. Fréquence : ERRANTS.chance × niveau de menace par
// parcelle de 96 m (soit, dans un secteur tenu à moitié, un monstre pour deux cents parcelles environ), rien ailleurs.
export const ERRANTS = { chance: 0.01, foret: [['razorgor', 6], ['ghorgon', 1]], hauteurs: [['razorgor', 3], ['cygor', 2]] };
export function monstreErrant(th, milieu, a, b) { if (!th || th.faction !== 'hommes_betes' || !(th.level > 0.1) || a >= ERRANTS.chance * th.level) return null; const L = milieu === 'forest' ? ERRANTS.foret : milieu === 'hills' ? ERRANTS.hauteurs : null; if (!L) return null; let r = b * L.reduce((s, x) => s + x[1], 0); for (const [t, p] of L) { if ((r -= p) < 0) return t; } return L[0][0]; }

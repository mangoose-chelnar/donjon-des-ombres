// Les démons du Chaos : vingt-quatre archétypes, cinq affiliations, d'après le cahier des charges du lot A13. Données pures.
// Ce ne sont pas des populations : des manifestations, que la corruption, les vents de magie et leurs ancrages font tenir
// dans le monde. Ni sommeil, ni faim, ni fatigue ; ils ne naissent pas, on les invoque ; ils ne meurent pas, on les bannit.
// Le jeu en lit aujourd'hui : l'affiliation et le cycle de manifestation (portée de détection, avec la météo surnaturelle
// du gestionnaire existant), le moral (sang-froid du moteur tactique), l'absence de fatigue et la vulnérabilité au sacré
// (déjà en place pour tout ce qui est marqué « demon »), et leur venue dans les poches de magie surnaturelle. Le reste —
// instabilité, ancrages, failles, invocation, rivalités, corruption des territoires, capacités propres, événements — est
// enregistré ici pour les lots qui l'emploieront (A28 habitats, A38 moral, A39 tactiques, A41 populations et territoires,
// magie, chantier B), sans moteur parallèle.
// Cycle de manifestation, par tranches de trois heures (0–3 h … 21–24 h) : 0 = faible, 1 = normale, 2 = intense.
export const AFFILIATIONS = {
  khorne: { nom: 'Khorne', domaine: 'sang, guerre, résistance, frénésie', cycle: [2, 2, 1, 1, 1, 1, 2, 2], capacites: ['frénésie', 'résistance à la magie', 'charge', 'poursuite'], rivaux: ['slaanesh'], milieu: 'hills', habitat: 'champ_de_bataille_corrompu' },
  tzeentch: { nom: 'Tzeentch', domaine: 'magie, changement, mutations, illusions', cycle: [2, 2, 1, 0, 1, 1, 2, 2], capacites: ['projectiles', 'mutation', 'division des horreurs', 'illusions'], rivaux: ['nurgle'], milieu: 'forest', habitat: 'ruines_des_mutations' },
  nurgle: { nom: 'Nurgle', domaine: 'pestilence, endurance, contamination, attrition', cycle: [1, 1, 1, 1, 1, 1, 1, 1], capacites: ['résistance', 'aura de pestilence', 'contamination', 'affaiblissement'], rivaux: ['tzeentch'], milieu: 'marsh', habitat: 'marais_pestilentiel' },
  slaanesh: { nom: 'Slaanesh', domaine: 'excès, fascination, rapidité, précision', cycle: [2, 2, 0, 0, 1, 1, 2, 2], capacites: ['vitesse', 'esquive', 'fascination', 'attaque de flanc'], rivaux: ['khorne'], milieu: 'plain', habitat: 'palais_des_tentations' },
  indivis: { nom: 'Chaos indivis', domaine: 'démons indépendants ou propres à ce monde', cycle: [2, 1, 1, 1, 1, 1, 2, 2], capacites: ['propres à chacun'], rivaux: [], milieu: null, habitat: 'faille_du_chaos' },
};
const A = (nom, affiliation, base, role, tactique, agressivite, moral, sens, rang, plus = {}) => ({ nom, affiliation, base, role, tactique, agressivite, moral, sens: { vision: sens[0], ouie: sens[1], odorat: sens[2], magie: sens[3] }, rang, ...plus });
// rang : 1 mineurs, bêtes, montures · 2 hérauts et commandants · 3 démons majeurs (les Puissances restent hors simulation)
export const ARCHETYPES = {
  sanguinaire: A('Sanguinaire', 'khorne', 'humanoïde cornu', 'infanterie', 'assaut direct', 95, 95, [80, 75, 85, 50], 1),
  chien_khorne: A('Chien de Khorne', 'khorne', 'bête de chasse', 'pistage et poursuite', 'poursuite', 95, 85, [75, 95, 100, 70], 1),
  equarrisseur: A('Équarrisseur', 'khorne', 'monture monstrueuse', 'cavalerie monstrueuse', 'charge', 95, 95, [70, 70, 80, 40], 1),
  heraut_khorne: A('Héraut de Khorne', 'khorne', 'humanoïde cornu', 'commandement', 'commandement', 100, 100, [85, 80, 85, 60], 2, { commande: ['sanguinaire', 'chien_khorne', 'equarrisseur'] }),
  buveur_sang: A('Buveur de sang', 'khorne', 'démon colossal', 'démon majeur', 'destruction', 100, 100, [95, 90, 90, 100], 3, { majeur: true }),
  horreur_rose: A('Horreur rose', 'tzeentch', 'corps mutant', 'infanterie magique', 'magie', 60, 85, [70, 65, 10, 95], 1, { division: 'horreur_bleue' }),
  horreur_bleue: A('Horreur bleue', 'tzeentch', 'corps mutant', 'harcèlement magique', 'harcèlement', 65, 80, [65, 65, 10, 90], 1),
  incendiaire: A('Incendiaire', 'tzeentch', 'corps mutant', 'tir de zone', 'tir', 80, 85, [80, 50, 0, 95], 1),
  hurleur: A('Hurleur', 'tzeentch', 'créature volante', 'attaque aérienne', 'passes rapides', 85, 80, [90, 70, 20, 85], 1),
  duc_changement: A('Duc du changement', 'tzeentch', 'démon colossal', 'démon majeur', 'magie avancée', 80, 100, [95, 90, 80, 100], 3, { majeur: true }),
  portepeste: A('Portepeste', 'nurgle', 'corps putréfié', 'infanterie', 'attrition', 70, 100, [55, 60, 85, 75], 1),
  nurgling: A('Nurgling', 'nurgle', 'petites créatures', 'nuée', 'submersion collective', 65, 80, [65, 75, 90, 60], 1),
  bete_nurgle: A('Bête de Nurgle', 'nurgle', 'bête amorphe', 'bête', 'contamination', 80, 90, [45, 60, 95, 70], 1),
  mouche_peste: A('Mouche de la peste', 'nurgle', 'créature volante', 'harcèlement aérien', 'harcèlement', 75, 85, [85, 70, 90, 65], 1),
  grand_immonde: A('Grand Immonde', 'nurgle', 'démon colossal', 'démon majeur', 'corruption', 85, 100, [95, 90, 95, 100], 3, { majeur: true }),
  demonette: A('Démonette', 'slaanesh', 'humanoïde élancé', 'infanterie rapide', 'attaque rapide', 85, 85, [95, 90, 80, 85], 1),
  veneuse: A('Veneuse', 'slaanesh', 'monture monstrueuse', 'cavalerie', 'débordement', 90, 85, [95, 90, 85, 80], 1),
  bete_slaanesh: A('Bête de Slaanesh', 'slaanesh', 'bête de chasse', 'poursuite', 'poursuite', 90, 80, [85, 90, 95, 80], 1),
  heraut_slaanesh: A('Héraut de Slaanesh', 'slaanesh', 'humanoïde élancé', 'commandement', 'manipulation', 85, 95, [95, 95, 80, 90], 2, { commande: ['demonette', 'veneuse', 'bete_slaanesh'] }),
  gardien_secrets: A('Gardien des secrets', 'slaanesh', 'démon colossal', 'démon majeur', 'duel', 95, 100, [100, 90, 85, 100], 3, { majeur: true }),
  faucheuse: A('Faucheuse de velours', 'indivis', 'humanoïde élancé', 'combat rapproché', 'combat rapproché', 85, 90, [90, 85, 70, 70], 1, { original: true, penchant: 'slaanesh' }),
  oracle: A('Oracle des éclats', 'indivis', 'corps mutant', 'magie', 'magie', 65, 90, [75, 60, 20, 95], 1, { original: true, penchant: 'tzeentch' }),
  forgeron: A('Forgeron des cendres', 'indivis', 'humanoïde cornu', 'combat lourd', 'combat lourd', 90, 95, [70, 70, 75, 60], 2, { original: true, penchant: 'khorne' }),
  prince_demon: A('Prince démon', 'indivis', 'humanoïde cornu', 'commandement', 'commandement', 95, 100, [95, 95, 85, 95], 2, { commande: 'ses propres forces' }),
};
export const BASES = [...new Set(Object.values(ARCHETYPES).map((a) => a.base))];
export const BIOLOGIE = { vivant: false, nourriture: false, sommeil: false, fatigue: false, reproduction: false, mort: 'bannissement' };
export const HIERARCHIE = { rangs: ['Puissances du Chaos (hors simulation)', 'démons majeurs', 'hérauts et commandants', 'démons mineurs, bêtes, montures, créatures invoquées'], rivalites: [['khorne', 'slaanesh'], ['nurgle', 'tzeentch']], alliances: 'temporaires, possibles' };
export const HABITATS = { faille_du_chaos: 'ouverture, ancrage majeur', sanctuaire_d_invocation: 'rituels, invocations', champ_de_bataille_corrompu: 'Khorne', marais_pestilentiel: 'Nurgle', ruines_des_mutations: 'Tzeentch', palais_des_tentations: 'Slaanesh', desolations_du_chaos: 'terres perdues', village_corrompu: 'cultes, possession' };
export const RESSOURCES = { energie_magique: 'maintien', corruption: 'expansion', ancrages: 'stabilité', influence: 'cultes', effectifs_manifestes: 'force militaire', autorite: 'cohésion', puissance_rituelle: 'invocation' };
export const EVENEMENTS = { invocation_mineure: 'rituel cultiste', ouverture_de_faille: 'accumulation de corruption', incursion: 'faille stable', manifestation_majeure: 'concentration magique', guerre_des_puissances: 'forces rivales', contamination: 'Nurgle', mutation: 'Tzeentch', frenesie_collective: 'Khorne', fascination_collective: 'Slaanesh', possession: 'événement surnaturel', fermeture_de_faille: 'destruction ou purification', bannissement_collectif: 'perte de stabilité', invasion: 'plusieurs ancrages actifs', tempete_du_chaos: 'perturbation exceptionnelle', purification_regionale: 'intervention des factions opposées' };
// Chaîne de la simulation à venir : corruption et vents de magie → faille ou invocation → manifestation → expansion ou bannissement
export const CHAINE = ['corruption et vents de magie', 'faille ou invocation', 'population manifestée', 'expansion ou bannissement'];
// Instabilité démoniaque (prototype du cahier des charges) : corruption et vents de 0 à 100. Non branchée : c'est elle qui
// remplacera la fuite quand le moral aura son lot (A38) ; la stabilité d'un lieu viendra des territoires (A41).
export const ETATS_STABILITE = [[70, 'stable'], [40, 'affaiblie'], [15, 'critique'], [0, 'bannissement imminent']];
export function stabilite({ corruption = 0, vents = 0, ancrage = false, commandant = false } = {}) { const v = Math.max(0, Math.min(100, corruption * 0.45 + vents * 0.25 + (ancrage ? 20 : 0) + (commandant ? 10 : 0))); return { valeur: Math.round(v * 10) / 10, etat: ETATS_STABILITE.find(([s]) => v >= s)[1] }; }
// Chaque monstre du bestiaire relève d'un archétype (mêmes identifiants)
export const archetypeDemon = (type) => ARCHETYPES[type] || null;
export const sangFroidDemon = (type) => { const a = archetypeDemon(type); return a ? +(1 - a.moral / 100).toFixed(2) : null; };
export const sensDominant = (type) => { const a = archetypeDemon(type); return a ? Object.entries(a.sens).sort((x, y) => y[1] - x[1])[0][0] : null; };
// Niveau de manifestation (0, 1 ou 2) : l'heure selon l'affiliation, renforcée par une tempête de magie (w.magie, du
// gestionnaire météo). Ni chaleur ni froid ne comptent ; le brouillard et la tempête naturelle gênent la vue et la marche.
export function manifestation(type, heure, w) { const a = archetypeDemon(type); if (!a) return null; let v = AFFILIATIONS[a.affiliation].cycle[Math.floor((((heure % 24) + 24) % 24) / 3)]; if (w?.magie) v = Math.min(2, v + 1); return v; }
export const PORTEE_MANIFESTATION = [0.7, 1, 1.2], METEO = { brouillard: 0.85, tempete: 0.9 };
export const porteeDemon = (type, heure, w) => { const v = manifestation(type, heure, w); if (v == null) return 1; let k = PORTEE_MANIFESTATION[v]; if (w && !w.souterrain) { if (w.brouillard > 0.3) k *= METEO.brouillard; if (w.vent?.force > 0.8) k *= METEO.tempete; } return +k.toFixed(3); };
// Venue des démons : seulement là où le temps est surnaturel (poche de magie du gestionnaire météo), par petites bandes de la
// puissance qu'appelle le milieu ; très rarement, et seulement dans une poche forte, un démon majeur, seul.
// magie : { force 0..1 } ou null ; milieu : 'marsh', 'hills', 'forest', 'plain' ; a, b : deux tirages entre 0 et 1 propres au lieu.
export const BANDES = { khorne: ['sanguinaire', 'sanguinaire', 'chien_khorne', 'sanguinaire', 'equarrisseur', 'heraut_khorne'], tzeentch: ['horreur_rose', 'horreur_bleue', 'horreur_bleue', 'incendiaire', 'hurleur', 'horreur_rose'], nurgle: ['portepeste', 'nurgling', 'nurgling', 'portepeste', 'mouche_peste', 'bete_nurgle'], slaanesh: ['demonette', 'demonette', 'bete_slaanesh', 'demonette', 'veneuse', 'heraut_slaanesh'] };
export const MAJEURS = { khorne: 'buveur_sang', tzeentch: 'duc_changement', nurgle: 'grand_immonde', slaanesh: 'gardien_secrets' };
export const VENUE = { chance: 0.05, majeur: 0.04, forceMajeur: 0.6 }; /* par parcelle de 96 m dans une poche de magie : une bande pour vingt parcelles à pleine force ; un majeur pour vingt-cinq bandes */
export const puissanceDuMilieu = (milieu) => Object.keys(AFFILIATIONS).find((k) => AFFILIATIONS[k].milieu === milieu) || null;
export function manifestationSauvage(magie, milieu, a, b) { if (!magie || !(magie.force > 0)) return null; const p = puissanceDuMilieu(milieu); if (!p || a >= VENUE.chance * magie.force) return null; if (magie.force >= VENUE.forceMajeur && b < VENUE.majeur) return [MAJEURS[p]]; return BANDES[p].slice(0, 2 + Math.floor(b * 3)); }

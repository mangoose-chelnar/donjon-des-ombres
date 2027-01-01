// Les morts-vivants : huit archétypes, d'après le cahier des charges « Les morts-vivants de Sylvanie ». Données pures :
// rôle, habitats, cycle d'activité par tranches de trois heures, profil de combat, sens, hiérarchie. Le jeu n'en lit pour
// l'instant que le cycle (portée de détection) ; habitats, tactiques et hiérarchie sont des données prêtes pour les lots
// qui les emploieront (A28 cryptes, A33 occupants, A39 tactiques de faction), sans moteur parallèle ici.
// Cycle : 0 = dormance, 1 = garde ou activité passive, 2 = activité maximale ; tranches 0–3 h, 3–6 h, … 21–24 h.
export const ARCHETYPES = {
  zombie: { nom: 'Zombie', role: 'infanterie de masse', habitats: ['cimetiere', 'fosse', 'village_abandonne'], cycle: [2, 2, 1, 0, 0, 0, 1, 2], combat: { agressivite: 'forte', coordination: 'faible', fuite: 'non', tactique: 'submersion' }, sens: { vision: 20, ouie: 70, odorat: 40, magie: 0 }, lie: true },
  squelette: { nom: 'Guerrier squelette', role: 'infanterie régulière', habitats: ['crypte', 'ruine', 'champ_de_bataille'], cycle: [2, 2, 1, 1, 1, 1, 2, 2], combat: { agressivite: 'moyenne', coordination: 'forte', fuite: 'non', tactique: 'formation' }, sens: { vision: 60, ouie: 50, odorat: 0, magie: 50 }, lie: true },
  goule: { nom: 'Goule des cryptes', role: 'prédateur opportuniste', habitats: ['catacombe', 'grotte', 'charnier'], cycle: [2, 2, 1, 0, 0, 1, 2, 2], combat: { agressivite: 'forte', coordination: 'moyenne', fuite: 'oui', tactique: 'embuscade' }, sens: { vision: 70, ouie: 80, odorat: 90, magie: 0 }, lie: false, vivant: true },
  loup_funeste: { nom: 'Loup funeste', role: 'éclaireur et poursuivant', habitats: ['foret', 'route_isolee'], cycle: [2, 2, 1, 0, 0, 1, 2, 2], combat: { agressivite: 'forte', coordination: 'forte', fuite: 'rare', tactique: 'encerclement' }, sens: { vision: 70, ouie: 90, odorat: 100, magie: 20 }, lie: true },
  spectre: { nom: 'Spectre des cairns', role: 'assassin surnaturel', habitats: ['tombeau', 'lieu_maudit'], cycle: [2, 2, 0, 0, 0, 0, 1, 2], combat: { agressivite: 'forte', coordination: 'faible', fuite: 'rare', tactique: 'terreur' }, sens: { vision: 40, ouie: 30, odorat: 0, magie: 100 }, lie: false },
  garde: { nom: 'Garde des cryptes', role: 'infanterie lourde d’élite', habitats: ['mausolee', 'forteresse'], cycle: [1, 1, 1, 1, 1, 1, 1, 1], combat: { agressivite: 'moyenne', coordination: 'forte', fuite: 'non', tactique: 'défense' }, sens: { vision: 60, ouie: 50, odorat: 0, magie: 50 }, lie: true },
  necromancien: { nom: 'Nécromancien', role: 'soutien magique et commandement', habitats: ['laboratoire', 'crypte', 'tour'], cycle: [2, 1, 0, 0, 1, 1, 2, 2], combat: { agressivite: 'variable', coordination: 'forte', fuite: 'oui', tactique: 'invocation' }, sens: { vision: 60, ouie: 60, odorat: 20, magie: 90 }, lie: false, vivant: true, commande: ['zombie', 'squelette', 'garde', 'loup_funeste'] },
  vampire: { nom: 'Seigneur vampire', role: 'commandant', habitats: ['chateau', 'manoir', 'forteresse'], cycle: [2, 2, 0, 0, 0, 0, 2, 2], combat: { agressivite: 'variable', coordination: 'très forte', fuite: 'oui', tactique: 'adaptation' }, sens: { vision: 90, ouie: 90, odorat: 90, magie: 90 }, lie: false, commande: ['necromancien', 'zombie', 'squelette', 'garde', 'loup_funeste'] },
};
// Hiérarchie : qui commande qui. La mort d'un commandant désorganise ceux qui lui sont liés (lie: true) ; les goules
// gardent leur autonomie. Le roi revenant du bestiaire tient le commandement militaire.
export const HIERARCHIE = ['vampire', 'necromancien', 'roi_revenant', 'troupes'];
// Chaque monstre du bestiaire relève d'un archétype
export const ARCHETYPE_DE = { zombie: 'zombie', zombie_noye: 'zombie', zombie_soldat: 'zombie', squelette: 'squelette', squelette_garde: 'squelette', squelette_archer: 'squelette', squelette_mage: 'squelette', squelette_sprite: 'squelette', goule: 'goule', goule_cryptes: 'goule', loup_funeste: 'loup_funeste', spectre: 'spectre', garde_cryptes: 'garde', roi_revenant: 'garde', necromancien: 'necromancien', vampire: 'vampire' };
// Une extension peut ajouter sa goule, son zombie, son squelette ou son spectre : le préfixe du nom suffit
export const archetypeDe = (type) => ARCHETYPES[ARCHETYPE_DE[type] || (/^(goule|zombie|squelette|spectre)/.exec(String(type)) || [])[1]] || null;
// Niveau d'activité à cette heure (0, 1 ou 2), ou null pour ce qui n'est pas un mort-vivant du pack
export function activiteMortVivant(type, heure) { const A = archetypeDe(type); if (!A) return null; return A.cycle[Math.floor((((heure % 24) + 24) % 24) / 3)]; }
// Ce que l'activité fait à la distance de détection : en dormance on ne remarque presque rien, en pleine activité davantage
export const PORTEE_ACTIVITE = [0.5, 0.85, 1.15];
export const porteeMortVivant = (type, heure) => { const a = activiteMortVivant(type, heure); return a == null ? 1 : PORTEE_ACTIVITE[a]; };
// Le sens dominant d'un archétype (pour les lots de détection à venir)
export const sensDominant = (type) => { const A = archetypeDe(type); return A ? Object.entries(A.sens).sort((a, b) => b[1] - a[1])[0][0] : null; };

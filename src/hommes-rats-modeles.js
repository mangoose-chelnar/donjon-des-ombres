// Pack hommes-rats (A11) — écrit par tools/generer-hommes-rats.mjs : ne pas modifier à la main.
export const MODELES_HR = {
 "esclave": {
  "modele": "hr_esclave",
  "nom": "Esclave",
  "archetype": "esclave",
  "clan": "aucun",
  "taille": 1.43,
  "hauteur": 1.66,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "death"
  ]
 },
 "guerrier": {
  "modele": "hr_guerrier",
  "nom": "Guerrier des clans",
  "archetype": "guerrier",
  "clan": "guerre",
  "taille": 1.74,
  "hauteur": 1.74,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "vermine": {
  "modele": "hr_vermine",
  "nom": "Vermine de choc",
  "archetype": "vermine",
  "clan": "guerre",
  "taille": 2.06,
  "hauteur": 2.86,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "coureur": {
  "modele": "hr_coureur",
  "nom": "Coureur nocturne",
  "archetype": "coureur",
  "clan": "ombres",
  "taille": 1.59,
  "hauteur": 1.59,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "death"
  ]
 },
 "egoutier": {
  "modele": "hr_egoutier",
  "nom": "Coureur d’égout",
  "archetype": "egoutier",
  "clan": "ombres",
  "taille": 1.67,
  "hauteur": 1.67,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "death"
  ]
 },
 "assassin": {
  "modele": "hr_assassin",
  "nom": "Assassin",
  "archetype": "assassin",
  "clan": "ombres",
  "taille": 1.79,
  "hauteur": 1.79,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "death"
  ]
 },
 "moine": {
  "modele": "hr_moine",
  "nom": "Moine de la peste",
  "archetype": "moine",
  "clan": "peste",
  "taille": 1.74,
  "hauteur": 1.74,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "maitre_meute": {
  "modele": "hr_maitre_meute",
  "nom": "Maître de meute",
  "archetype": "maitre_meute",
  "clan": "betes",
  "taille": 1.91,
  "hauteur": 1.91,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "seigneur": {
  "modele": "hr_seigneur",
  "nom": "Seigneur de guerre",
  "archetype": "seigneur",
  "clan": "guerre",
  "taille": 2.21,
  "hauteur": 3.17,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "prophete": {
  "modele": "hr_prophete",
  "nom": "Prophète gris",
  "archetype": "prophete",
  "clan": "prophetes",
  "taille": 1.92,
  "hauteur": 2.32,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "cast",
   "roar",
   "death"
  ]
 },
 "technomage": {
  "modele": "hr_technomage",
  "nom": "Technomage",
  "archetype": "technomage",
  "clan": "machines",
  "taille": 1.74,
  "hauteur": 2.11,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "cast",
   "death"
  ]
 },
 "tireur": {
  "modele": "hr_tireur",
  "nom": "Tireur au long fusil",
  "archetype": "tireur",
  "clan": "machines",
  "taille": 1.71,
  "hauteur": 1.71,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "shoot",
   "death"
  ]
 },
 "mitrailleur": {
  "modele": "hr_mitrailleur",
  "nom": "Servant de mitraille",
  "archetype": "mitrailleur",
  "clan": "machines",
  "taille": 1.78,
  "hauteur": 1.78,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "shoot",
   "death"
  ]
 },
 "encenseur": {
  "modele": "hr_encenseur",
  "nom": "Encenseur à peste",
  "archetype": "encenseur",
  "clan": "peste",
  "taille": 1.81,
  "hauteur": 1.81,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "rat_ogre": {
  "modele": "hr_rat_ogre",
  "nom": "Rat-ogre",
  "archetype": "rat_ogre",
  "clan": "betes",
  "taille": 2.78,
  "hauteur": 2.78,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "rat_geant": {
  "modele": "hr_rat_geant",
  "nom": "Rat géant",
  "archetype": "rat_geant",
  "clan": "betes",
  "animations": [
   "repos",
   "marche",
   "course",
   "observation",
   "alimentation",
   "attaque",
   "blessure",
   "mort",
   "sommeil"
  ]
 }
};
export const artHommeRat = (cle) => { const o = MODELES_HR[cle], a = o.animations; if (a.includes('marche')) return { kind: 'model', model: o.modele, clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } }; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: a.includes('cast') ? 'cast' : a.includes('shoot') ? 'shoot' : 'attack', hit: 'hit', death: 'death' } }; };

// Pack morts-vivants (A10) — écrit par tools/generer-morts-vivants.mjs : ne pas modifier à la main.
export const MODELES_MV = {
 "squelette_guerrier": {
  "modele": "mv_squelette_guerrier",
  "nom": "Guerrier squelette",
  "archetype": "squelette",
  "taille": 1.85,
  "hauteur": 1.85,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "death"
  ]
 },
 "squelette_garde": {
  "modele": "mv_squelette_garde",
  "nom": "Garde des tertres",
  "archetype": "squelette",
  "taille": 1.87,
  "hauteur": 1.87,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "death"
  ]
 },
 "squelette_arbaletrier": {
  "modele": "mv_squelette_arbaletrier",
  "nom": "Arbalétrier squelette",
  "archetype": "squelette",
  "taille": 1.79,
  "hauteur": 1.79,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "death"
  ]
 },
 "squelette_acolyte": {
  "modele": "mv_squelette_acolyte",
  "nom": "Acolyte décharné",
  "archetype": "squelette",
  "taille": 1.83,
  "hauteur": 2.19,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "cast",
   "death"
  ]
 },
 "zombie_pillard": {
  "modele": "mv_zombie_pillard",
  "nom": "Zombie",
  "archetype": "zombie",
  "taille": 1.89,
  "hauteur": 1.89,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "death"
  ]
 },
 "zombie_eclaireuse": {
  "modele": "mv_zombie_eclaireuse",
  "nom": "Zombie",
  "archetype": "zombie",
  "taille": 1.67,
  "hauteur": 1.67,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "death"
  ]
 },
 "zombie_routier": {
  "modele": "mv_zombie_routier",
  "nom": "Zombie",
  "archetype": "zombie",
  "taille": 1.87,
  "hauteur": 1.87,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "death"
  ]
 },
 "goule_cryptes": {
  "modele": "mv_goule_cryptes",
  "nom": "Goule des cryptes",
  "archetype": "goule",
  "taille": 1.95,
  "hauteur": 1.95,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "goule_charnier": {
  "modele": "mv_goule_charnier",
  "nom": "Goule des charniers",
  "archetype": "goule",
  "taille": 2.12,
  "hauteur": 2.12,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "garde_cryptes": {
  "modele": "mv_garde_cryptes",
  "nom": "Garde des cryptes",
  "archetype": "garde",
  "taille": 1.96,
  "hauteur": 1.96,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "roar",
   "death"
  ]
 },
 "spectre_cairns": {
  "modele": "mv_spectre_cairns",
  "nom": "Spectre des cairns",
  "archetype": "spectre",
  "taille": 1.79,
  "hauteur": 1.79,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "roar",
   "death"
  ]
 },
 "necromancien": {
  "modele": "mv_necromancien",
  "nom": "Nécromancien",
  "archetype": "necromancien",
  "taille": 1.76,
  "hauteur": 2.16,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "cast",
   "death"
  ]
 },
 "vampire": {
  "modele": "mv_vampire",
  "nom": "Seigneur vampire",
  "archetype": "vampire",
  "taille": 1.99,
  "hauteur": 1.99,
  "animations": [
   "idle",
   "walk",
   "run",
   "attack",
   "hit",
   "watch",
   "guard",
   "roar",
   "death"
  ]
 }
};
export const artMortVivant = (cle) => { const o = MODELES_MV[cle], a = o.animations; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: a.includes('run') ? 'run' : 'walk', attack: a.includes('cast') ? 'cast' : 'attack', hit: 'hit', death: 'death' } }; };

// Pack gobelins (A08) — écrit par tools/generer-gobelins.mjs : ne pas modifier à la main.
// taille : du sol au sommet du crâne ou du casque (le jeu met le corps à l'échelle d'après elle).
export const GOBELINS = {
 "gobelin_guerrier": {
  "modele": "pv_gobelin_guerrier",
  "nom": "Guerrier gobelin",
  "famille": "gobelin",
  "taille": 1.42,
  "hauteur": 1.42,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "roar",
   "death"
  ]
 },
 "gobelin_pillard": {
  "modele": "pv_gobelin_pillard",
  "nom": "Pillard gobelin",
  "famille": "gobelin",
  "taille": 1.37,
  "hauteur": 1.37,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "roar",
   "death"
  ]
 },
 "gobelin_eclaireur": {
  "modele": "pv_gobelin_eclaireur",
  "nom": "Éclaireur gobelin",
  "famille": "gobelin",
  "taille": 1.4,
  "hauteur": 1.73,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "death"
  ]
 },
 "gobelin_archer": {
  "modele": "pv_gobelin_archer",
  "nom": "Archer gobelin",
  "famille": "gobelin",
  "taille": 1.39,
  "hauteur": 1.39,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "shoot",
   "death"
  ]
 },
 "gobelin_chaman": {
  "modele": "pv_gobelin_chaman",
  "nom": "Chaman gobelin",
  "famille": "gobelin",
  "taille": 1.46,
  "hauteur": 1.86,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "cast",
   "roar",
   "death"
  ]
 },
 "hobgobelin_guerrier": {
  "modele": "pv_hobgobelin_guerrier",
  "nom": "Guerrier hobgobelin",
  "famille": "hobgobelin",
  "taille": 1.88,
  "hauteur": 1.9,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "roar",
   "death"
  ]
 },
 "hobgobelin_pillard": {
  "modele": "pv_hobgobelin_pillard",
  "nom": "Pillard hobgobelin",
  "famille": "hobgobelin",
  "taille": 1.86,
  "hauteur": 1.86,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "roar",
   "death"
  ]
 },
 "hobgobelin_eclaireur": {
  "modele": "pv_hobgobelin_eclaireur",
  "nom": "Éclaireur hobgobelin",
  "famille": "hobgobelin",
  "taille": 1.86,
  "hauteur": 2.42,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "death"
  ]
 },
 "hobgobelin_archer": {
  "modele": "pv_hobgobelin_archer",
  "nom": "Archer hobgobelin",
  "famille": "hobgobelin",
  "taille": 1.86,
  "hauteur": 1.86,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "shoot",
   "death"
  ]
 },
 "snotling_guerrier": {
  "modele": "pv_snotling_guerrier",
  "nom": "Guerrier snotling",
  "famille": "snotling",
  "taille": 0.98,
  "hauteur": 0.98,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "roar",
   "death"
  ]
 },
 "snotling_pillard": {
  "modele": "pv_snotling_pillard",
  "nom": "Pillard snotling",
  "famille": "snotling",
  "taille": 0.95,
  "hauteur": 0.95,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "roar",
   "death"
  ]
 },
 "snotling_eclaireur": {
  "modele": "pv_snotling_eclaireur",
  "nom": "Éclaireur snotling",
  "famille": "snotling",
  "taille": 0.96,
  "hauteur": 1.17,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "death"
  ]
 }
};
// L'art d'un monstre de la famille : le modèle, sa taille de corps, et ses animations (attaque : tir pour l'archer, sort pour le chaman)
export const artGobelin = (cle) => { const o = GOBELINS[cle]; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: o.animations.includes('shoot') ? 'shoot' : o.animations.includes('cast') ? 'cast' : 'attack', hit: 'hit', death: 'death' } }; };
export const MODELES_GOBELINS = ["pv_gobelin_guerrier","pv_gobelin_pillard","pv_gobelin_eclaireur","pv_gobelin_archer","pv_gobelin_chaman","pv_hobgobelin_guerrier","pv_hobgobelin_pillard","pv_hobgobelin_eclaireur","pv_hobgobelin_archer","pv_snotling_guerrier","pv_snotling_pillard","pv_snotling_eclaireur"];

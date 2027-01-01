// Pack orques (A07) — écrit par tools/generer-orques.mjs : ne pas modifier à la main.
// taille : du sol au sommet du crâne ou du casque (le jeu met le corps à l'échelle d'après elle, pas d'après la lance ou l'étendard).
export const ORQUES = {
 "guerrier": {
  "modele": "pv_orque_guerrier",
  "nom": "Guerrier orque",
  "taille": 2.17,
  "hauteur": 2.17,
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
 "pillard": {
  "modele": "pv_orque_pillard",
  "nom": "Pillard orque",
  "taille": 2.11,
  "hauteur": 2.11,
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
 "eclaireur": {
  "modele": "pv_orque_eclaireur",
  "nom": "Éclaireur orque",
  "taille": 2.11,
  "hauteur": 2.64,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "death"
  ]
 },
 "archer": {
  "modele": "pv_orque_archer",
  "nom": "Archer orque",
  "taille": 2.13,
  "hauteur": 2.13,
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
 "brute": {
  "modele": "pv_orque_brute",
  "nom": "Brute orque",
  "taille": 2.34,
  "hauteur": 2.34,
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
 "chaman": {
  "modele": "pv_orque_chaman",
  "nom": "Chaman orque",
  "taille": 2.13,
  "hauteur": 2.67,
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
 "chef": {
  "modele": "pv_orque_chef",
  "nom": "Chef de guerre orque",
  "taille": 2.44,
  "hauteur": 3.66,
  "animations": [
   "idle",
   "walk",
   "attack",
   "block",
   "hit",
   "roar",
   "death"
  ]
 }
};
// L'art d'un monstre orque : le modèle, sa taille de corps, et ses animations (attaque : tir pour l'archer, sort pour le chaman)
export const artOrque = (role) => { const o = ORQUES[role]; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: o.animations.includes('shoot') ? 'shoot' : o.animations.includes('cast') ? 'cast' : 'attack', hit: 'hit', death: 'death' } }; };
export const MODELES_ORQUES = ["pv_orque_guerrier","pv_orque_pillard","pv_orque_eclaireur","pv_orque_archer","pv_orque_brute","pv_orque_chaman","pv_orque_chef"];

// Pack hommes-bêtes (A12) — écrit par tools/generer-hommes-betes.mjs : ne pas modifier à la main.
export const MODELES_HB = {
 "ungor": {
  "modele": "hb_ungor",
  "nom": "Ungor",
  "base": "caprin léger",
  "taille": 1.37,
  "hauteur": 1.84,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "death"
  ]
 },
 "pillard": {
  "modele": "hb_pillard",
  "nom": "Pillard ungor",
  "base": "caprin léger",
  "taille": 1.42,
  "hauteur": 1.6,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "shoot",
   "death"
  ]
 },
 "gor": {
  "modele": "hb_gor",
  "nom": "Gor",
  "base": "caprin massif",
  "taille": 1.99,
  "hauteur": 1.99,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "bestigor": {
  "modele": "hb_bestigor",
  "nom": "Bestigor",
  "base": "caprin massif",
  "taille": 2.08,
  "hauteur": 3.16,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "wargor": {
  "modele": "hb_wargor",
  "nom": "Wargor",
  "base": "caprin massif",
  "taille": 2.13,
  "hauteur": 3.33,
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
  "modele": "hb_seigneur",
  "nom": "Seigneur des bêtes",
  "base": "caprin massif",
  "taille": 2.32,
  "hauteur": 3.25,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "chaman": {
  "modele": "hb_chaman",
  "nom": "Chaman des hardes",
  "base": "caprin massif",
  "taille": 1.81,
  "hauteur": 2.47,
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
 "minotaure": {
  "modele": "hb_minotaure",
  "nom": "Minotaure",
  "base": "bovin",
  "taille": 2.6,
  "hauteur": 2.8,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "doombull": {
  "modele": "hb_doombull",
  "nom": "Seigneur minotaure",
  "base": "bovin",
  "taille": 2.94,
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
 "cygor": {
  "modele": "hb_cygor",
  "nom": "Cygor",
  "base": "géant cyclopéen",
  "taille": 4.18,
  "hauteur": 5.91,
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
 "ghorgon": {
  "modele": "hb_ghorgon",
  "nom": "Ghorgon",
  "base": "géant à quatre bras",
  "taille": 4.64,
  "hauteur": 5.11,
  "animations": [
   "idle",
   "walk",
   "attack",
   "hit",
   "roar",
   "death"
  ]
 },
 "harpie": {
  "modele": "hb_harpie",
  "nom": "Harpie",
  "base": "humanoïde ailé",
  "taille": 2.14,
  "hauteur": 2.6,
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
 "chien_chaos": {
  "modele": "hb_chien_chaos",
  "nom": "Chien du Chaos",
  "base": "canidé mutant",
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
 },
 "tuskgor": {
  "modele": "hb_tuskgor",
  "nom": "Tuskgor",
  "base": "suidé mutant",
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
 },
 "razorgor": {
  "modele": "hb_razorgor",
  "nom": "Razorgor",
  "base": "suidé mutant",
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
 },
 "centigor": {
  "modele": "hb_centigor",
  "nom": "Centigor",
  "base": "hybride quadrupède",
  "animations": [
   "idle",
   "walk",
   "run",
   "graze",
   "rest",
   "attack",
   "hit",
   "death"
  ]
 }
};
export const artHommeBete = (cle) => { const o = MODELES_HB[cle], a = o.animations; if (a.includes('marche')) return { kind: 'model', model: o.modele, clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } }; if (a.includes('graze')) return { kind: 'model', model: o.modele, clips: { idle: 'idle', walk: 'walk', run: 'run', attack: 'attack', hit: 'hit', death: 'death' } }; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: a.includes('run') ? 'run' : 'walk', attack: a.includes('cast') ? 'cast' : a.includes('shoot') ? 'shoot' : 'attack', hit: 'hit', death: 'death' } }; };

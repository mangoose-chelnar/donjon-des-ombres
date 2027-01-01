// Pack trolls, ogres et géants (A09) — écrit par tools/generer-grands.mjs : ne pas modifier à la main.
export const GRANDS = {
 "troll_guerrier": {
  "modele": "pv_troll_guerrier",
  "nom": "Troll de pierre",
  "famille": "troll",
  "taille": 2.73,
  "hauteur": 2.73,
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
 "troll_pillard": {
  "modele": "pv_troll_pillard",
  "nom": "Troll des cols",
  "famille": "troll",
  "taille": 2.77,
  "hauteur": 2.77,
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
 "troll_eclaireur": {
  "modele": "pv_troll_eclaireur",
  "nom": "Troll des marais",
  "famille": "troll",
  "taille": 2.69,
  "hauteur": 3.36,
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
 "ogre_brute": {
  "modele": "pv_ogre_brute",
  "nom": "Ogre",
  "famille": "ogre",
  "taille": 2.57,
  "hauteur": 2.57,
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
 "ogre_boucher": {
  "modele": "pv_ogre_boucher",
  "nom": "Ogre boucher",
  "famille": "ogre",
  "taille": 2.67,
  "hauteur": 3.29,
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
 "geant_collines": {
  "modele": "pv_geant_collines",
  "nom": "Géant des collines",
  "famille": "geant",
  "taille": 4.35,
  "hauteur": 4.35,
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
 "geant_borgne": {
  "modele": "pv_geant_borgne",
  "nom": "Géant borgne",
  "famille": "geant",
  "taille": 4.66,
  "hauteur": 4.66,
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
export const artGrand = (cle) => { const o = GRANDS[cle]; return { kind: 'model', model: o.modele, taille: o.taille, clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: 'attack', hit: 'hit', death: 'death' } }; };
export const MODELES_GRANDS = ["pv_troll_guerrier","pv_troll_pillard","pv_troll_eclaireur","pv_ogre_brute","pv_ogre_boucher","pv_geant_collines","pv_geant_borgne"];

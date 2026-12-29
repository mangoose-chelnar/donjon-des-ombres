// Soldats de l'Empire, fabriqués par tools/generer-soldats.mjs (modèles originaux, CC0) : assets/models/sd_<type>.glb
// Onze os communs, neuf animations : repos, marche, course, faction, salut, alerte, attaque, blessure, mort.
export const SOLDATS = {"milicien":"Milicien","garde":"Garde de porte","patrouilleur":"Patrouilleur","hallebardier":"Hallebardier","arbaletrier":"Arbalétrier","sergent":"Sergent","officier":"Officier","banniere":"Porte-bannière"};
// Hauteur de chaque modèle, arme comprise (le jeu met un modèle à l'échelle d'après sa hauteur totale)
export const HAUTEUR = {"milicien":2.71,"garde":2.48,"patrouilleur":1.83,"hallebardier":2.48,"arbaletrier":1.83,"sergent":1.93,"officier":1.98,"banniere":3};
export const SOLDAT_MODELS = Object.keys(SOLDATS).map((id) => 'sd_' + id);
const CLIPS = { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' };
// Apparence d'un soldat pour createActor ; garde : true pour la pose de faction au repos
export const soldat = (type, garde) => ({ kind: 'model', model: 'sd_' + (SOLDATS[type] ? type : 'patrouilleur'), clips: garde ? { ...CLIPS, idle: 'faction' } : CLIPS });

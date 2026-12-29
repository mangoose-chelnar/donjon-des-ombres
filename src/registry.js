// Registre du contenu. Tout le contenu du jeu (y compris le jeu de base) passe par registerExtension().
import { ITEMS, SPELLS, CLASS_SPELLS, SPELL_START, MAGIE, MONSTERS, HEROES, CLASSES, LOOT_TABLE } from './data.js';
import { RECIPES } from './interiors.js';
import { registerDialoguePack } from './dialogue-registre.js';

export const DB = {
  items: ITEMS, spells: SPELLS, classSpells: CLASS_SPELLS, spellStart: SPELL_START, magie: MAGIE, monsters: MONSTERS, classes: CLASSES,
  heroes: HEROES, loot: LOOT_TABLE,
  zones: {}, npcs: {}, quests: {}, shops: {}, roles: {}, interiors: RECIPES, province: { list: [], byId: {} }, localites: [], rivieres: [], // localites, rivieres : apportées par des extensions de province
  map: { outline: [], rivers: [], forests: [], hills: [], borders: [], roads: [], places: {} },
  hooks: [], extensions: [], errors: [], startZone: null,
};

// Fusion profonde. Une clé terminée par « + » ajoute à un tableau existant au lieu de le remplacer
// (ex. { zones: { leicheberg: { 'spawns+': [['loup', 10, 60]] } } }).
export function merge(dst, src) {
  for (const k in src) {
    const v = src[k];
    if (k.endsWith('+')) { const kk = k.slice(0, -1); dst[kk] = (dst[kk] || []).concat(v); }
    else if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) merge(dst[k], v);
    else dst[k] = v;
  }
  return dst;
}

const MERGED = ['items', 'spells', 'classSpells', 'monsters', 'classes', 'zones', 'npcs', 'quests', 'shops', 'map', 'interiors', 'roles'];
export function registerExtension(ext) {
  if(ext.dialogue)registerDialoguePack({...ext.dialogue,id:ext.dialogue.id||ext.id});
  for (const k of MERGED) if (ext[k]) merge(DB[k], ext[k]);
  if (ext.heroes) DB.heroes = ext.heroes;
  if (ext.loot) DB.loot.push(...ext.loot);
  if (ext.localites) DB.localites.push(...ext.localites); // localités et rivières d'une extension de province
  if (ext.rivieres) DB.rivieres.push(...ext.rivieres);
  if (ext.hooks) DB.hooks.push(ext.hooks);
  if (ext.startZone) DB.startZone = ext.startZone;
  DB.extensions.push({ id: ext.id, name: ext.name || ext.id, version: ext.version || '' });
}

// Charge le contenu de base puis les extensions listées dans extensions/manifest.json.
export async function loadContent() {
  const B = globalThis.__DDO; // version en un seul fichier (jouer.html) : le contenu est déjà dans la page
  if (B) { registerExtension(B.base); for (const e of B.extensions) { try { registerExtension(e); } catch (err) { DB.errors.push(`${e.id} : ${err.message}`); } } return; }
  registerExtension((await import('../content/base.js')).default);
  let list = [];
  try { list = await (await fetch('extensions/manifest.json')).json(); } catch (e) { /* pas de manifeste : jeu de base seul */ }
  for (const path of list) {
    try { const url = '../extensions/' + path; registerExtension((await import(url)).default); }
    catch (e) { console.error('Extension en échec :', path, e); DB.errors.push(`${path} : ${e.message}`); }
  }
}


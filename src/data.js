import { artOrque } from './orques.js';
import { artGobelin } from './gobelins.js';
import { artGrand } from './grands.js';
import { artMortVivant } from './morts-vivants-modeles.js';
import { artHommeRat } from './hommes-rats-modeles.js';
import { artHommeBete } from './hommes-betes-modeles.js';
import { artDemon } from './demons-modeles.js';
import { SOLDATS, HAUTEUR, soldat } from './soldats.js';
import { ARCANA } from './magie-catalogue.js';
// Données du jeu : classes, objets, sorts, bestiaire, héros de départ.

import { MATERIEL_BIVOUAC } from './nuit.js';
export const STAT_NAMES = {
  CC: 'Capacité de Combat', CT: 'Capacité de Tir', F: 'Force', E: 'Endurance',
  Ag: 'Agilité', Int: 'Intelligence', FM: 'Force Mentale',
};

export const CLASSES = {
  soldat: { name: "Soldat de l'Empire", hpL: 9, mpL: 0, grow: ['CC', 'F', 'E'] },
  brisefer: { name: 'Brise-fer nain', hpL: 11, mpL: 0, grow: ['CC', 'E', 'FM'] },
  pretresse: { name: 'Prêtresse de Sigmar', hpL: 6, mpL: 4, grow: ['FM', 'CC', 'Int'] },
  sorcier: { name: 'Sorcier flamboyant', hpL: 4, mpL: 6, grow: ['Int', 'FM', 'Ag'] },
  // Classes du moteur pour les personnages créés par profession (voir src/carrieres) : le métier s'affiche à leur place
  forestier: { name: 'Forestier', hpL: 8, mpL: 0, grow: ['CT', 'Ag', 'E'] },
  filou: { name: 'Filou', hpL: 7, mpL: 0, grow: ['Ag', 'CC', 'Int'] },
  lettre: { name: 'Lettré', hpL: 5, mpL: 0, grow: ['Int', 'FM', 'Ag'] },
};

// type : weapon | ranged | armor | trinket | potion | quest
export const ITEMS = {
  dague: { name: 'Dague', type: 'weapon', dmg: [1, 5], speed: 0.9, mod: -1, price: 12 },
  epee: { name: 'Épée de fantassin', type: 'weapon', dmg: [3, 9], speed: 1.2, mod: 0, price: 45, who: ['soldat', 'forestier', 'filou'] },
  epee_reik: { name: 'Lame de Wurtbad', type: 'weapon', dmg: [5, 13], speed: 1.2, mod: 1, price: 160, who: ['soldat', 'filou'] },
  hallebarde: { name: 'Hallebarde', type: 'weapon', dmg: [5, 15], speed: 1.7, mod: 2, price: 110, who: ['soldat'] },
  hache: { name: 'Hache naine', type: 'weapon', dmg: [4, 10], speed: 1.3, mod: 1, price: 50, who: ['brisefer'] },
  hache_runique: { name: 'Hache runique', type: 'weapon', dmg: [7, 15], speed: 1.3, mod: 2, price: 240, who: ['brisefer'] },
  marteau: { name: 'Marteau de guerre', type: 'weapon', dmg: [3, 8], speed: 1.4, mod: 0, price: 40, who: ['pretresse', 'soldat', 'brisefer', 'forestier'] },
  marteau_beni: { name: 'Marteau béni', type: 'weapon', dmg: [5, 11], speed: 1.4, mod: 1, price: 180, who: ['pretresse'], holy: true },
  baton: { name: 'Bâton de sorcier', type: 'weapon', dmg: [1, 6], speed: 1.2, mod: -1, price: 15, who: ['sorcier', 'pretresse', 'lettre', 'forestier'] },

  arbalete: { name: 'Arbalète', type: 'ranged', dmg: [4, 10], speed: 2.0, fe: 4, price: 70, who: ['soldat', 'brisefer', 'forestier', 'filou'] },
  arc: { name: 'Arc court', type: 'ranged', dmg: [2, 7], speed: 1.3, fe: 3, price: 35, who: ['soldat', 'pretresse', 'forestier', 'filou'] },
  pistolet: { name: 'Pistolet de Nuln', type: 'ranged', dmg: [7, 16], speed: 2.6, fe: 5, price: 190, who: ['soldat', 'brisefer', 'filou'] },

  robe: { name: 'Robe du Collège', type: 'armor', def: 0, price: 20, who: ['sorcier', 'lettre'] },
  cuir: { name: 'Armure de cuir', type: 'armor', def: 1, price: 30, who: ['soldat', 'brisefer', 'pretresse', 'forestier', 'filou', 'lettre'] },
  mailles: { name: 'Cotte de mailles', type: 'armor', def: 2, price: 110, who: ['soldat', 'brisefer', 'pretresse', 'forestier'] },
  plaques: { name: 'Armure de plaques', type: 'armor', def: 3, price: 300, who: ['soldat', 'brisefer'] },

  amulette: { name: 'Amulette de Sigmar', type: 'trinket', def: 1, bonus: { FM: 10 }, price: 120 },
  anneau: { name: 'Anneau de vif-argent', type: 'trinket', bonus: { Ag: 10 }, price: 90 },
  talisman: { name: 'Talisman de malepierre scellé', type: 'trinket', bonus: { Int: 10 }, price: 150 },

  potion_soin: { name: 'Potion de soin', type: 'potion', heal: 4, price: 18 },
  pansement: { name: 'Pansements et charpie', type: 'soin', price: 3 },
  sangles: { name: 'Sangles et bâts de portage', type: 'outil', price: 18 },
  /* matériel de bivouac (nuit.js : MATERIEL_BIVOUAC) : prix et noms y sont ; ici seulement ce que la boutique doit savoir */
  ...Object.fromEntries(Object.entries(MATERIEL_BIVOUAC).map(([id, M]) => [id, { name: M.nom, type: 'outil', price: M.prix, poids: M.poids, desc: M.dit }])), /* donne au bivouac la carte « Bâts et courroies » */
  potion_magie: { name: 'Élixir des Vents', type: 'potion', mana: 22, price: 24 },

  relique: { name: 'Marteau de saint Ottokar', type: 'quest', price: 0 },
};

// Magie : puissante et rare. Cinq cercles : la magie mineure (0), puis les cercles 1 à 4. Un lanceur n'accède à un cercle
// qu'à un certain niveau (MAGIE), et il ne connaît que les sorts qu'il a appris : deux au départ, les autres dans des
// grimoires, rares. Les sorts des cercles 3 et 4 demandent une incantation (channel, en secondes) pendant laquelle un
// coup reçu peut la rompre, et ils peuvent se retourner contre le lanceur (risk, en %). Un sort du quatrième cercle
// change le cours d'un combat ; on n'en trouve presque jamais.
//   kind : bolt (projectile, radius = explosion) · heal · healall · buff · storm (zone autour de la cible, met en déroute)
//          · wrath (zone autour du lanceur)
export const SPELLS = {
  etincelle: { name: 'Étincelle', cercle: 0, cost: 1, dmg: [3, 6], kind: 'bolt', color: '#ffb060', stat: 'Int', desc: 'Magie mineure : une braise vive piquée sur une cible.' },
  trait: { name: 'Trait de feu', cercle: 1, cost: 4, dmg: [10, 18], kind: 'bolt', color: '#ff8a2a', stat: 'Int', desc: 'Un dard de flammes frappe une cible.' },
  boule: { name: 'Boule de feu', cercle: 2, cost: 9, dmg: [18, 32], kind: 'bolt', radius: 6, color: '#ff5a10', stat: 'Int', desc: "Explose et brûle tout ce qui se trouve à six mètres du point d'impact." },
  bouclier: { name: "Bouclier d'Aqshy", cercle: 2, cost: 8, kind: 'buff', buff: 'shield', dur: 120, stat: 'Int', desc: 'Un voile ardent protège la compagnie (+3 armure).' },
  colonne: { name: 'Colonne de flammes', cercle: 3, cost: 16, dmg: [34, 58], kind: 'storm', radius: 9, channel: 1.5, risk: 5, color: '#ff4a08', stat: 'Int', desc: 'Après une courte incantation, le feu jaillit du sol sur neuf mètres autour de la cible.' },
  tempete: { name: 'Tempête de braises', cercle: 4, cost: 30, dmg: [70, 120], kind: 'storm', radius: 22, rout: 14, channel: 3.5, risk: 8, color: '#ff3000', stat: 'Int', desc: 'Le ciel prend feu sur vingt-deux mètres. Ce qui survit prend la fuite. Longue incantation.' },
  reconfort: { name: 'Réconfort', cercle: 0, cost: 1, heal: [4, 8], kind: 'heal', stat: 'FM', desc: 'Magie mineure : une prière qui apaise une blessure.' },
  soin: { name: 'Soin', cercle: 1, cost: 4, heal: [16, 26], kind: 'heal', stat: 'FM', desc: 'Referme les plaies du compagnon le plus blessé.' },
  marteau_sigmar: { name: 'Marteau de Sigmar', cercle: 1, cost: 5, dmg: [10, 18], kind: 'bolt', color: '#ffe9a0', stat: 'FM', holy: true, desc: 'Un marteau de lumière. Dégâts doublés contre les morts-vivants.' },
  benediction: { name: 'Bénédiction', cercle: 2, cost: 8, kind: 'buff', buff: 'bless', dur: 120, stat: 'FM', desc: 'Sigmar guide vos bras (+15 au toucher).' },
  guerison: { name: 'Guérison des fidèles', cercle: 2, cost: 10, heal: [14, 24], kind: 'healall', stat: 'FM', desc: 'Soigne toute la compagnie.' },
  rempart: { name: 'Rempart de foi', cercle: 3, cost: 16, kind: 'buff', buff: 'ward', dur: 12, channel: 1.5, risk: 5, stat: 'FM', desc: 'Pendant douze secondes, aucun coup ne blesse la compagnie.' },
  colere: { name: 'Colère de Sigmar', cercle: 4, cost: 30, dmg: [40, 70], kind: 'wrath', radius: 30, rout: 16, heal: [18, 26], channel: 3.5, risk: 8, color: '#fff2b0', stat: 'FM', holy: true, desc: 'Une lumière terrible sur trente mètres : morts-vivants et démons sont foudroyés, les autres frappés et mis en déroute, la compagnie soignée. Longue incantation.' },
};
Object.assign(SPELLS, ARCANA);
// Sorts qu'une classe peut apprendre ; START : ceux qu'elle connaît au départ ; MAGIE : niveaux où s'ouvrent les cercles 1 à 4
export const CLASS_SPELLS = {
  sorcier: ['etincelle', 'trait', 'boule', 'bouclier', 'colonne', 'tempete'],
  pretresse: ['reconfort', 'soin', 'marteau_sigmar', 'benediction', 'guerison', 'rempart', 'colere'],
};
export const SPELL_START = { sorcier: ['etincelle', 'trait'], pretresse: ['reconfort', 'soin'] };
export const MAGIE = { sorcier: [1, 5, 9, 14], pretresse: [1, 6, 11, 16] };
// Grimoires : un par sort des cercles 1 à 4. On y apprend le sort, une fois, si la classe le permet.
for (const [id, s] of Object.entries(SPELLS)) if (s.cercle >= 1) ITEMS['grimoire_' + id] = { name: 'Grimoire : ' + s.name, type: 'grimoire', spell: id, cercle: s.cercle, price: [0, 140, 450, 1500, 6000][s.cercle] };

// art : paramètres passés à art.js
export const MONSTERS = {
  // --- Créatures en modèles 3D animés (packs KayKit, CC0) ---
  squelette: { name: 'Squelette', hp: 16, dmg: [2, 6], acc: 65, def: 5, armor: 0, speed: 3.6, xp: 16, gold: [0, 5], h: 1.75, aggro: 22, undead: true, art: artMortVivant('squelette_guerrier') },
  squelette_garde: { name: 'Garde des tertres', hp: 28, dmg: [3, 8], acc: 68, def: 8, armor: 2, speed: 3.4, xp: 30, gold: [2, 10], h: 1.9, aggro: 22, undead: true, art: artMortVivant('squelette_garde') },
  squelette_archer: { name: 'Arbalétrier squelette', hp: 14, dmg: [3, 7], acc: 60, def: 8, armor: 0, speed: 3.6, xp: 24, gold: [1, 8], h: 1.8, aggro: 30, ranged: 16, undead: true, art: artMortVivant('squelette_arbaletrier') },
  squelette_mage: { name: 'Acolyte décharné', hp: 18, dmg: [4, 9], acc: 70, def: 8, armor: 0, speed: 3.4, xp: 36, gold: [4, 14], h: 1.85, aggro: 30, ranged: 18, undead: true, art: artMortVivant('squelette_acolyte') },
  brigand: { name: 'Brigand', hp: 16, dmg: [2, 6], acc: 66, def: 14, armor: 0, speed: 4.6, xp: 14, gold: [3, 10], h: 1.8, aggro: 24, art: { kind: 'model', model: 'brigand_routier', clips: { idle: 'idle', walk: 'walk', run: 'run', attack: 'attack', hit: 'hit' } } }, /* modèles du pack Brigands V1 : les armes font partie du modèle */
  brigand_tireur: { name: 'Brigand arbalétrier', hp: 12, dmg: [2, 7], acc: 60, def: 12, armor: 0, speed: 4.2, xp: 16, gold: [3, 10], h: 1.8, aggro: 30, ranged: 16, art: { kind: 'model', model: 'brigand_arbaletrier', clips: { idle: 'idle', walk: 'walk', run: 'run', attack: 'attack', hit: 'hit' } } },
  pillard: { name: 'Pillard', hp: 30, dmg: [4, 10], acc: 70, def: 8, armor: 1, speed: 4.4, xp: 32, gold: [5, 16], h: 2.0, aggro: 24, art: { kind: 'model', model: 'brigand_pillard', clips: { idle: 'idle', walk: 'walk', run: 'run', attack: 'attack', hit: 'hit' } } },
  roi_revenant: { name: 'Seigneur des tertres', hp: 170, B: 24, E: 5, dmg: [8, 17], acc: 76, def: 5, armor: 3, speed: 3.8, xp: 320, gold: [80, 140], h: 3.1, aggro: 30, boss: true, undead: true, loot: 'hache_runique', art: artMortVivant('garde_cryptes') },
  // --- Créatures en sprites dessinés (disponibles pour les extensions) ---
  // Faune sauvage (24 mammifères, CC0). prey : l'animal fuit au lieu d'attaquer ; meat : rations de gibier ; group : taille de la harde
  loup: { name: 'Loup', hp: 16, dmg: [3, 7], acc: 66, def: 12, armor: 0, speed: 6.4, xp: 14, gold: [0, 0], h: 1.0, aggro: 24, group: 3, art: { kind: 'model', model: 'an_loup', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  ours: { name: 'Ours brun', hp: 95, dmg: [8, 16], acc: 66, def: 12, armor: 0, speed: 5.2, xp: 120, gold: [0, 0], h: 1.75, aggro: 16, meat: 5, art: { kind: 'model', model: 'an_ours', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  sanglier: { name: 'Sanglier', hp: 36, dmg: [5, 11], acc: 66, def: 12, armor: 0, speed: 6.0, xp: 36, gold: [0, 0], h: 1.1, aggro: 12, meat: 4, group: 2, art: { kind: 'model', model: 'an_sanglier', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  lynx: { name: 'Lynx', hp: 22, dmg: [4, 9], acc: 66, def: 12, armor: 0, speed: 6.6, xp: 26, gold: [0, 0], h: 0.9, aggro: 11, art: { kind: 'model', model: 'an_lynx', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  cerf: { name: 'Cerf', hp: 26, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 7.2, xp: 8, gold: [0, 0], h: 1.75, aggro: 0, prey: true, flee: 22, meat: 4, art: { kind: 'model', model: 'an_cerf', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  biche: { name: 'Biche', hp: 18, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 7.2, xp: 6, gold: [0, 0], h: 1.5, aggro: 0, prey: true, flee: 22, meat: 3, group: 3, art: { kind: 'model', model: 'an_biche', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  chevreuil: { name: 'Chevreuil', hp: 12, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 7.4, xp: 4, gold: [0, 0], h: 1.05, aggro: 0, prey: true, flee: 20, meat: 2, group: 2, art: { kind: 'model', model: 'an_chevreuil', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  daim: { name: 'Daim', hp: 16, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 7.2, xp: 5, gold: [0, 0], h: 1.3, aggro: 0, prey: true, flee: 20, meat: 3, group: 3, art: { kind: 'model', model: 'an_daim', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  marcassin: { name: 'Marcassin', hp: 5, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 5.5, xp: 1, gold: [0, 0], h: 0.45, aggro: 0, prey: true, flee: 10, meat: 1, group: 3, art: { kind: 'model', model: 'an_marcassin', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  renard: { name: 'Renard', hp: 8, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 7.0, xp: 2, gold: [0, 0], h: 0.6, aggro: 0, prey: true, flee: 14, art: { kind: 'model', model: 'an_renard', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  blaireau: { name: 'Blaireau', hp: 9, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 3.8, xp: 3, gold: [0, 0], h: 0.42, aggro: 0, prey: true, flee: 8, art: { kind: 'model', model: 'an_blaireau', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  lievre: { name: 'Lièvre', hp: 4, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 8.5, xp: 1, gold: [0, 0], h: 0.45, aggro: 0, prey: true, flee: 14, meat: 1, art: { kind: 'model', model: 'an_lievre', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  lapin: { name: 'Lapin', hp: 3, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 7.0, xp: 1, gold: [0, 0], h: 0.3, aggro: 0, prey: true, flee: 10, meat: 1, group: 3, art: { kind: 'model', model: 'an_lapin', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  ecureuil: { name: 'Écureuil', hp: 2, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 6.0, xp: 1, gold: [0, 0], h: 0.25, aggro: 0, prey: true, flee: 8, art: { kind: 'model', model: 'an_ecureuil', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  herisson: { name: 'Hérisson', hp: 3, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 1.6, xp: 1, gold: [0, 0], h: 0.2, aggro: 0, prey: true, flee: 4, art: { kind: 'model', model: 'an_herisson', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  loutre: { name: 'Loutre', hp: 6, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 5.0, xp: 2, gold: [0, 0], h: 0.33, aggro: 0, prey: true, flee: 10, group: 2, art: { kind: 'model', model: 'an_loutre', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  castor: { name: 'Castor', hp: 8, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 3.4, xp: 2, gold: [0, 0], h: 0.44, aggro: 0, prey: true, flee: 9, group: 2, art: { kind: 'model', model: 'an_castor', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  martre: { name: 'Martre', hp: 4, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 6.5, xp: 1, gold: [0, 0], h: 0.3, aggro: 0, prey: true, flee: 10, art: { kind: 'model', model: 'an_martre', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  belette: { name: 'Belette', hp: 2, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 6.0, xp: 1, gold: [0, 0], h: 0.14, aggro: 0, prey: true, flee: 7, art: { kind: 'model', model: 'an_belette', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  bouquetin: { name: 'Bouquetin', hp: 24, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 6.8, xp: 8, gold: [0, 0], h: 1.3, aggro: 0, prey: true, flee: 24, meat: 3, group: 3, art: { kind: 'model', model: 'an_bouquetin', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  chamois: { name: 'Chamois', hp: 16, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 7.6, xp: 5, gold: [0, 0], h: 1.1, aggro: 0, prey: true, flee: 26, meat: 2, group: 3, art: { kind: 'model', model: 'an_chamois', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  marmotte: { name: 'Marmotte', hp: 4, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 4.5, xp: 1, gold: [0, 0], h: 0.38, aggro: 0, prey: true, flee: 16, group: 2, art: { kind: 'model', model: 'an_marmotte', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  souris: { name: 'Souris', hp: 1, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 4.0, xp: 1, gold: [0, 0], h: 0.09, aggro: 0, prey: true, flee: 4, group: 2, art: { kind: 'model', model: 'an_souris', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  rat_sauvage: { name: 'Rat sauvage', hp: 2, dmg: [1, 2], acc: 66, def: 12, armor: 0, speed: 5.0, xp: 1, gold: [0, 0], h: 0.17, aggro: 0, prey: true, flee: 6, art: { kind: 'model', model: 'an_rat', clips: { idle: 'repos', walk: 'marche', run: 'course', attack: 'attaque', hit: 'blessure', death: 'mort' } } },
  rat: { name: 'Rat géant', hp: 8, dmg: [1, 4], acc: 65, def: 15, armor: 0, speed: 6.5, xp: 7, gold: [0, 0], h: 0.7, aggro: 18, art: artHommeRat('rat_geant') },
  // Animaux domestiques (sprites dessinés, élevage des sites ruraux). domestic : ne bloque pas le repos ;
  // seul le taureau est agressif (aggro > 0, pas de prey), les autres fuient.
  mouton: { name: 'Mouton', hp: 8, dmg: [0, 0], acc: 0, def: 12, armor: 0, speed: 2.8, xp: 2, gold: [0, 0], h: 0.9, aggro: 0, prey: true, flee: 7, meat: 2, domestic: true, art: { kind: 'beast', body: 'mouton', fur: '#e8e4d8', belly: '#f0ece0' } },
  cochon: { name: 'Cochon', hp: 12, dmg: [0, 0], acc: 0, def: 12, armor: 0, speed: 3.2, xp: 3, gold: [0, 0], h: 0.7, aggro: 0, prey: true, flee: 6, meat: 3, domestic: true, art: { kind: 'beast', body: 'cochon', fur: '#d8a0a0', belly: '#e8b8b8' } },
  vache: { name: 'Vache', hp: 22, dmg: [0, 0], acc: 0, def: 12, armor: 0, speed: 3.5, xp: 5, gold: [0, 0], h: 1.3, aggro: 0, prey: true, flee: 9, meat: 4, domestic: true, art: { kind: 'beast', body: 'vache', fur: '#8a5a3a', belly: '#e8dcc8' } },
  taureau: { name: 'Taureau', hp: 48, dmg: [6, 14], acc: 66, def: 10, armor: 1, speed: 5.5, xp: 30, gold: [0, 0], h: 1.5, aggro: 13, meat: 6, domestic: true, art: { kind: 'beast', body: 'taureau', fur: '#3a2a1a', belly: '#5a4a3a' } },
  // Jeunes (printemps) : versions réduites, plus vifves, restent près des adultes
  agneau: { name: 'Agneau', hp: 4, dmg: [0, 0], acc: 0, def: 12, armor: 0, speed: 3.5, xp: 1, gold: [0, 0], h: 0.55, aggro: 0, prey: true, flee: 5, meat: 1, domestic: true, young: true, art: { kind: 'beast', body: 'mouton', fur: '#f0ece0', belly: '#f8f4e8' } },
  porcelet: { name: 'Porcelet', hp: 6, dmg: [0, 0], acc: 0, def: 12, armor: 0, speed: 4.0, xp: 1, gold: [0, 0], h: 0.45, aggro: 0, prey: true, flee: 4, meat: 1, domestic: true, young: true, art: { kind: 'beast', body: 'cochon', fur: '#e8b8b8', belly: '#f0c8c8' } },
  veau: { name: 'Veau', hp: 10, dmg: [0, 0], acc: 0, def: 12, armor: 0, speed: 4.5, xp: 2, gold: [0, 0], h: 0.8, aggro: 0, prey: true, flee: 7, meat: 2, domestic: true, young: true, art: { kind: 'beast', body: 'vache', fur: '#a07050', belly: '#f0e8d8' } },
  // Peaux-vertes (atelier modulaire, CC0) : trois tenues par famille (guerrier, pillard, éclaireur)
  snotling: { name: 'Snotling', hp: 5, dmg: [1, 3], acc: 55, def: 20, armor: 0, speed: 5.2, xp: 5, gold: [0, 2], h: 0.85, aggro: 20, art: artGobelin('snotling_guerrier') },
  snotling_pillard: { name: 'Snotling chapardeur', hp: 6, dmg: [1, 4], acc: 58, def: 20, armor: 0, speed: 5.4, xp: 6, gold: [1, 4], h: 0.85, aggro: 20, art: artGobelin('snotling_pillard') },
  gobelin: { name: 'Gobelin', hp: 12, dmg: [2, 5], acc: 65, def: 10, armor: 0, speed: 4.4, xp: 14, gold: [2, 8], h: 1.35, aggro: 24, art: artGobelin('gobelin_guerrier') },
  gobelin_pillard: { name: 'Pillard gobelin', hp: 14, dmg: [2, 6], acc: 66, def: 10, armor: 1, speed: 4.4, xp: 17, gold: [4, 12], h: 1.35, aggro: 24, art: artGobelin('gobelin_pillard') },
  gobelin_archer: { name: 'Archer gobelin', hp: 9, dmg: [2, 6], acc: 60, def: 10, armor: 0, speed: 4.0, xp: 16, gold: [2, 9], h: 1.35, aggro: 30, ranged: 18, art: artGobelin('gobelin_archer') },
  hobgobelin: { name: 'Hobgobelin', hp: 20, dmg: [3, 8], acc: 68, def: 12, armor: 1, speed: 4.8, xp: 24, gold: [3, 12], h: 1.75, aggro: 26, art: artGobelin('hobgobelin_guerrier') },
  hobgobelin_pillard: { name: 'Pillard hobgobelin', hp: 23, dmg: [4, 9], acc: 70, def: 12, armor: 1, speed: 4.8, xp: 28, gold: [5, 16], h: 1.75, aggro: 26, art: artGobelin('hobgobelin_pillard') },
  hobgobelin_eclaireur: { name: 'Éclaireur hobgobelin', hp: 16, dmg: [3, 8], acc: 66, def: 14, armor: 0, speed: 5.0, xp: 26, gold: [3, 12], h: 1.75, aggro: 32, ranged: 17, art: artGobelin('hobgobelin_eclaireur') },
  /* pack gobelins (A08) : éclaireur et chaman gobelins, archer hobgobelin, snotling fureteur */
  gobelin_eclaireur: { name: 'Éclaireur gobelin', hp: 10, dmg: [2, 6], acc: 64, def: 12, armor: 0, speed: 4.8, xp: 15, gold: [2, 9], h: 1.35, aggro: 32, art: artGobelin('gobelin_eclaireur') },
  gobelin_chaman: { name: 'Chaman gobelin', hp: 11, dmg: [3, 7], acc: 66, def: 10, armor: 0, speed: 4.0, xp: 30, gold: [5, 16], h: 1.4, aggro: 30, ranged: 16, art: artGobelin('gobelin_chaman') },
  hobgobelin_archer: { name: 'Archer hobgobelin', hp: 17, dmg: [3, 8], acc: 66, def: 12, armor: 0, speed: 4.6, xp: 28, gold: [4, 14], h: 1.75, aggro: 32, ranged: 20, art: artGobelin('hobgobelin_archer') },
  snotling_eclaireur: { name: 'Snotling fureteur', hp: 5, dmg: [1, 3], acc: 56, def: 22, armor: 0, speed: 5.6, xp: 6, gold: [0, 3], h: 0.85, aggro: 26, art: artGobelin('snotling_eclaireur') },
  orque: { name: 'Orque', hp: 38, dmg: [5, 12], acc: 70, def: 6, armor: 2, speed: 4.4, xp: 46, gold: [5, 18], h: 2.05, aggro: 26, art: artOrque('guerrier') },
  orque_pillard: { name: 'Pillard orque', hp: 44, dmg: [6, 13], acc: 72, def: 6, armor: 2, speed: 4.4, xp: 54, gold: [8, 24], h: 2.05, aggro: 26, art: artOrque('pillard') },
  orque_eclaireur: { name: 'Éclaireur orque', hp: 30, dmg: [4, 11], acc: 66, def: 8, armor: 1, speed: 4.6, xp: 44, gold: [5, 16], h: 1.98, aggro: 32, ranged: 16, art: artOrque('eclaireur') },
  /* pack orques (A07) : archer, brute, chaman, chef de guerre */
  orque_archer: { name: 'Archer orque', hp: 28, dmg: [4, 10], acc: 64, def: 8, armor: 1, speed: 4.4, xp: 46, gold: [5, 16], h: 2.0, aggro: 34, ranged: 22, art: artOrque('archer') },
  orque_brute: { name: 'Brute orque', hp: 58, dmg: [8, 16], acc: 68, def: 4, armor: 3, speed: 4.0, xp: 78, gold: [8, 26], h: 2.2, aggro: 24, art: artOrque('brute') },
  orque_chaman: { name: 'Chaman orque', hp: 30, dmg: [5, 11], acc: 70, def: 8, armor: 0, speed: 4.0, xp: 70, gold: [10, 30], h: 2.0, aggro: 32, ranged: 18, art: artOrque('chaman') },
  orque_chef: { name: 'Chef de guerre orque', hp: 95, dmg: [9, 18], acc: 76, def: 6, armor: 3, speed: 4.2, xp: 170, gold: [30, 80], h: 2.4, aggro: 30, art: artOrque('chef') },
  troll: { name: 'Troll', hp: 120, B: 25, E: 6, dmg: [9, 18], acc: 66, def: 2, armor: 2, speed: 3.6, xp: 190, gold: [10, 40], h: 3.1, aggro: 24, art: artGrand('troll_guerrier') },
  troll_pillard: { name: 'Troll des cols', hp: 140, B: 27, E: 6, dmg: [10, 20], acc: 68, def: 2, armor: 3, speed: 3.6, xp: 220, gold: [15, 50], h: 3.2, aggro: 24, art: artGrand('troll_pillard') },
  /* pack trolls, ogres et géants (A09) ; règle du jeu : aucun monstre au-delà de 30 Blessures ni de 8 en Force */
  troll_marais: { name: 'Troll des marais', hp: 105, B: 23, E: 6, dmg: [8, 17], acc: 66, def: 3, armor: 1, speed: 3.8, xp: 180, gold: [8, 34], h: 3.0, aggro: 26, art: artGrand('troll_eclaireur') },
  ogre: { name: 'Ogre', hp: 105, B: 22, E: 5, dmg: [9, 17], acc: 68, def: 3, armor: 2, speed: 3.9, xp: 170, gold: [20, 60], h: 2.75, aggro: 26, art: artGrand('ogre_brute') },
  ogre_boucher: { name: 'Ogre boucher', hp: 125, B: 24, E: 5, dmg: [10, 20], acc: 70, def: 3, armor: 2, speed: 3.8, xp: 210, gold: [25, 70], h: 2.85, aggro: 26, art: artGrand('ogre_boucher') },
  geant: { name: 'Géant des collines', hp: 260, B: 28, F: 8, E: 7, dmg: [14, 28], acc: 64, def: 0, armor: 2, speed: 3.4, xp: 520, gold: [40, 120], h: 4.4, aggro: 34, art: artGrand('geant_collines') },
  geant_borgne: { name: 'Géant borgne', hp: 300, B: 30, F: 8, E: 7, dmg: [15, 30], acc: 60, def: 0, armor: 3, speed: 3.3, xp: 600, gold: [50, 150], h: 4.7, aggro: 30, art: artGrand('geant_borgne') },
  /* pack hommes-bêtes (A12) ; règle du jeu : 30 Blessures et Force 8 au plus. L'identifiant « ungor » est conservé pour les sauvegardes : c'est désormais un vrai ungor, plus léger que l'ancien « homme-bête ». */
  ungor: { name: 'Ungor', hp: 18, dmg: [3, 7], acc: 66, def: 14, armor: 0, speed: 5.4, xp: 20, gold: [1, 8], h: 1.4, aggro: 26, art: artHommeBete('ungor') },
  ungor_pillard: { name: 'Pillard ungor', hp: 14, dmg: [3, 7], acc: 64, def: 14, armor: 0, speed: 5.2, xp: 24, gold: [1, 8], h: 1.42, aggro: 32, ranged: 18, art: artHommeBete('pillard') },
  gor: { name: 'Gor', hp: 32, dmg: [5, 11], acc: 72, def: 10, armor: 1, speed: 5.0, xp: 40, gold: [4, 14], h: 2.0, aggro: 28, art: artHommeBete('gor') },
  bestigor: { name: 'Bestigor', hp: 52, dmg: [7, 13], acc: 76, def: 10, armor: 3, speed: 4.8, xp: 72, gold: [8, 24], h: 2.1, aggro: 28, art: artHommeBete('bestigor') },
  wargor: { name: 'Wargor', hp: 66, B: 16, dmg: [7, 14], acc: 78, def: 12, armor: 2, speed: 5.0, xp: 120, gold: [15, 45], h: 2.15, aggro: 30, art: artHommeBete('wargor') },
  seigneur_betes: { name: 'Seigneur des bêtes', hp: 105, B: 24, F: 6, dmg: [9, 17], acc: 80, def: 12, armor: 3, speed: 5.0, xp: 290, gold: [40, 120], h: 2.3, aggro: 32, art: artHommeBete('seigneur') },
  chaman_hardes: { name: 'Chaman des hardes', hp: 30, dmg: [6, 13], acc: 74, def: 10, armor: 0, speed: 4.6, xp: 110, gold: [10, 40], h: 1.8, aggro: 32, ranged: 18, art: artHommeBete('chaman') },
  minotaure: { name: 'Minotaure', hp: 115, B: 20, F: 6, dmg: [10, 18], acc: 76, def: 6, armor: 2, speed: 5.4, xp: 230, gold: [10, 40], h: 2.6, aggro: 30, art: artHommeBete('minotaure') },
  doombull: { name: 'Seigneur minotaure', hp: 175, B: 26, F: 7, dmg: [12, 22], acc: 80, def: 6, armor: 3, speed: 5.2, xp: 430, gold: [60, 150], h: 2.95, aggro: 32, boss: true, art: artHommeBete('doombull') },
  centigor: { name: 'Centigor', hp: 42, dmg: [6, 12], acc: 72, def: 14, armor: 1, speed: 7.6, xp: 64, gold: [4, 16], h: 2.5, aggro: 34, art: artHommeBete('centigor') },
  chien_chaos: { name: 'Chien du Chaos', hp: 20, dmg: [4, 9], acc: 70, def: 14, armor: 0, speed: 7.2, xp: 22, gold: [0, 0], h: 1.1, aggro: 36, group: 3, art: artHommeBete('chien_chaos') },
  tuskgor: { name: 'Tuskgor', hp: 42, dmg: [5, 11], acc: 68, def: 10, armor: 1, speed: 6.2, xp: 44, gold: [0, 0], h: 1.25, aggro: 22, art: artHommeBete('tuskgor') },
  razorgor: { name: 'Razorgor', hp: 85, B: 16, dmg: [8, 15], acc: 72, def: 8, armor: 2, speed: 6.4, xp: 130, gold: [0, 0], h: 1.9, aggro: 28, art: artHommeBete('razorgor') },
  harpie: { name: 'Harpie', hp: 22, dmg: [4, 9], acc: 72, def: 22, armor: 0, speed: 7.0, xp: 36, gold: [0, 4], h: 2.2, aggro: 40, art: artHommeBete('harpie') },
  cygor: { name: 'Cygor', hp: 200, B: 28, F: 8, dmg: [12, 22], acc: 62, def: 2, armor: 2, speed: 3.6, xp: 520, gold: [20, 80], h: 4.2, aggro: 40, ranged: 24, boss: true, art: artHommeBete('cygor') },
  ghorgon: { name: 'Ghorgon', hp: 240, B: 30, F: 8, dmg: [14, 24], acc: 74, def: 2, armor: 2, speed: 4.4, xp: 640, gold: [20, 80], h: 4.6, aggro: 36, boss: true, art: artHommeBete('ghorgon') },
  squelette_sprite: { name: 'Squelette', hp: 18, dmg: [3, 7], acc: 65, def: 5, armor: 1, speed: 3.4, xp: 20, gold: [0, 6], h: 1.8, aggro: 20, undead: true, art: { kind: 'humanoid', skin: '#d8d2bc', body: '#bdb69e', legs: '#bdb69e', weapon: 'sword', eyes: '#40e0ff', bones: true, shield: '#5a3a2a' } },
  skaven: { name: 'Guerrier des clans', hp: 22, dmg: [3, 8], acc: 72, def: 15, armor: 1, speed: 5.4, xp: 26, gold: [3, 12], h: 1.7, aggro: 24, art: artHommeRat('guerrier') },
  skaven_frondeur: { name: 'Coureur nocturne', hp: 14, dmg: [3, 7], acc: 62, def: 15, armor: 0, speed: 5.0, xp: 24, gold: [3, 10], h: 1.6, aggro: 30, ranged: 15, art: artHommeRat('coureur') },
  /* pack hommes-rats (A11) ; règle du jeu : 30 Blessures et Force 8 au plus. Tout ce qui s'appelle skaven est couard au combat (combat-ia.js). */
  skaven_esclave: { name: 'Esclave homme-rat', hp: 10, dmg: [1, 5], acc: 58, def: 12, armor: 0, speed: 5.2, xp: 10, gold: [0, 2], h: 1.45, aggro: 20, art: artHommeRat('esclave') },
  skaven_vermine: { name: 'Vermine de choc', hp: 46, dmg: [6, 12], acc: 74, def: 10, armor: 3, speed: 5.0, xp: 62, gold: [8, 24], h: 2.0, aggro: 26, art: artHommeRat('vermine') },
  skaven_egoutier: { name: 'Coureur d’égout', hp: 18, dmg: [3, 8], acc: 74, def: 18, armor: 0, speed: 6.0, xp: 30, gold: [3, 12], h: 1.68, aggro: 28, art: artHommeRat('egoutier') },
  skaven_assassin: { name: 'Assassin homme-rat', hp: 26, dmg: [6, 12], acc: 82, def: 22, armor: 0, speed: 6.4, xp: 80, gold: [10, 30], h: 1.8, aggro: 30, art: artHommeRat('assassin') },
  skaven_moine: { name: 'Moine de la peste', hp: 28, dmg: [4, 10], acc: 70, def: 6, armor: 0, speed: 5.2, xp: 40, gold: [2, 10], h: 1.74, aggro: 30, art: artHommeRat('moine') },
  skaven_encenseur: { name: 'Encenseur à peste', hp: 32, dmg: [6, 13], acc: 68, def: 6, armor: 0, speed: 5.0, xp: 60, gold: [4, 14], h: 1.8, aggro: 30, art: artHommeRat('encenseur') },
  skaven_maitre_meute: { name: 'Maître de meute', hp: 34, dmg: [4, 10], acc: 72, def: 10, armor: 1, speed: 5.0, xp: 56, gold: [6, 20], h: 1.9, aggro: 26, art: artHommeRat('maitre_meute') },
  skaven_technomage: { name: 'Technomage', hp: 24, dmg: [5, 12], acc: 72, def: 10, armor: 1, speed: 4.6, xp: 90, gold: [15, 45], h: 1.74, aggro: 32, ranged: 18, art: artHommeRat('technomage') },
  skaven_tireur: { name: 'Tireur au long fusil', hp: 16, dmg: [6, 13], acc: 66, def: 10, armor: 0, speed: 4.6, xp: 50, gold: [6, 18], h: 1.7, aggro: 38, ranged: 28, art: artHommeRat('tireur') },
  skaven_mitrailleur: { name: 'Servant de mitraille', hp: 20, dmg: [3, 8], acc: 58, def: 8, armor: 1, speed: 4.2, xp: 55, gold: [6, 18], h: 1.78, aggro: 32, ranged: 16, art: artHommeRat('mitrailleur') },
  skaven_seigneur: { name: 'Seigneur de guerre', hp: 90, B: 22, F: 6, dmg: [8, 16], acc: 78, def: 12, armor: 3, speed: 5.0, xp: 240, gold: [40, 110], h: 2.2, aggro: 30, art: artHommeRat('seigneur') },
  skaven_prophete: { name: 'Prophète gris', hp: 60, B: 18, dmg: [7, 15], acc: 76, def: 12, armor: 0, speed: 4.6, xp: 280, gold: [50, 140], h: 1.92, aggro: 34, ranged: 20, art: artHommeRat('prophete') },
  // Bestiaire des Landres (CC0) : créatures du marais et démons
  goule: { name: 'Goule du bourbier', hp: 42, dmg: [5, 11], acc: 66, def: 6, armor: 1, speed: 3.6, xp: 44, gold: [0, 8], h: 2.0, aggro: 22, art: artMortVivant('goule_charnier') },
  /* pack morts-vivants (A10) ; règle du jeu : 30 Blessures et Force 8 au plus. La goule et le nécromancien sont vivants. */
  goule_cryptes: { name: 'Goule des cryptes', hp: 34, dmg: [4, 10], acc: 68, def: 10, armor: 0, speed: 4.4, xp: 40, gold: [0, 6], h: 1.8, aggro: 26, art: artMortVivant('goule_cryptes') },
  zombie: { name: 'Zombie', hp: 24, dmg: [3, 7], acc: 55, def: 0, armor: 0, speed: 2.6, xp: 16, gold: [0, 4], h: 1.8, aggro: 16, undead: true, art: artMortVivant('zombie_pillard') },
  zombie_noye: { name: 'Zombie des marais', hp: 22, dmg: [3, 7], acc: 55, def: 0, armor: 0, speed: 2.6, xp: 16, gold: [0, 4], h: 1.7, aggro: 16, undead: true, art: artMortVivant('zombie_eclaireuse') },
  zombie_soldat: { name: 'Soldat relevé', hp: 28, dmg: [3, 8], acc: 58, def: 2, armor: 1, speed: 2.8, xp: 20, gold: [0, 6], h: 1.82, aggro: 16, undead: true, art: artMortVivant('zombie_routier') },
  garde_cryptes: { name: 'Garde des cryptes', hp: 60, dmg: [6, 13], acc: 72, def: 8, armor: 3, speed: 3.4, xp: 80, gold: [6, 24], h: 1.95, aggro: 22, undead: true, art: artMortVivant('garde_cryptes') },
  spectre: { name: 'Spectre des cairns', hp: 34, dmg: [5, 10], acc: 74, def: 16, armor: 0, speed: 4.6, xp: 90, gold: [0, 0], h: 1.9, aggro: 30, undead: true, art: artMortVivant('spectre_cairns') },
  necromancien: { name: 'Nécromancien', hp: 30, dmg: [5, 11], acc: 72, def: 8, armor: 0, speed: 3.8, xp: 110, gold: [20, 60], h: 1.78, aggro: 32, ranged: 18, art: artMortVivant('necromancien') },
  vampire: { name: 'Seigneur vampire', hp: 150, B: 26, F: 7, E: 5, dmg: [9, 18], acc: 80, def: 12, armor: 2, speed: 5.0, xp: 400, gold: [100, 220], h: 1.95, aggro: 34, boss: true, undead: true, art: artMortVivant('vampire') },
  loup_funeste: { name: 'Loup funeste', hp: 22, dmg: [4, 9], acc: 68, def: 12, armor: 0, speed: 6.6, xp: 24, gold: [0, 0], h: 1.1, aggro: 30, group: 3, undead: true, art: artMortVivant('loup_funeste') },
  faucheuse: { name: 'Faucheuse de velours', hp: 34, dmg: [6, 13], acc: 76, def: 16, armor: 1, speed: 5.6, xp: 60, gold: [0, 0], h: 2.1, aggro: 28, demon: true, art: artDemon('faucheuse') },
  oracle: { name: 'Oracle des éclats', hp: 28, dmg: [5, 12], acc: 70, def: 14, armor: 0, speed: 4.4, xp: 64, gold: [0, 0], h: 2.2, aggro: 32, ranged: 16, demon: true, art: artDemon('oracle') },
  forgeron: { name: 'Forgeron des cendres', hp: 190, B: 26, dmg: [10, 20], acc: 78, def: 6, armor: 4, speed: 3.8, xp: 380, gold: [60, 120], h: 3.0, aggro: 30, boss: true, demon: true, art: artDemon('forgeron') },
  /* pack démons du Chaos (A13) ; règle du jeu : 30 Blessures et Force 8 au plus. Tous marqués « demon » : sans fatigue, vulnérables au sacré. Les trois ci-dessus sont les démons d'origine du projet, inchangés. */
  sanguinaire: { name: 'Sanguinaire', hp: 34, dmg: [6, 13], acc: 78, def: 10, armor: 1, speed: 5.6, xp: 70, gold: [0, 0], h: 1.95, aggro: 30, demon: true, art: artDemon('sanguinaire') },
  chien_khorne: { name: 'Chien de Khorne', hp: 30, dmg: [6, 12], acc: 74, def: 14, armor: 1, speed: 7.4, xp: 60, gold: [0, 0], h: 1.2, aggro: 40, demon: true, art: artDemon('chien_khorne') },
  equarrisseur: { name: 'Équarrisseur', hp: 120, B: 20, F: 6, dmg: [10, 19], acc: 74, def: 6, armor: 4, speed: 6.4, xp: 260, gold: [0, 0], h: 2.6, aggro: 32, demon: true, art: artDemon('equarrisseur') },
  heraut_khorne: { name: 'Héraut de Khorne', hp: 90, B: 20, F: 6, dmg: [9, 17], acc: 82, def: 12, armor: 2, speed: 5.4, xp: 300, gold: [0, 0], h: 2.3, aggro: 32, demon: true, art: artDemon('heraut_khorne') },
  buveur_sang: { name: 'Buveur de sang', hp: 260, B: 30, F: 8, dmg: [15, 26], acc: 84, def: 8, armor: 3, speed: 5.6, xp: 900, gold: [0, 0], h: 4.8, aggro: 40, boss: true, demon: true, art: artDemon('buveur_sang') },
  horreur_rose: { name: 'Horreur rose', hp: 26, dmg: [5, 11], acc: 70, def: 12, armor: 0, speed: 4.8, xp: 60, gold: [0, 0], h: 1.3, aggro: 32, ranged: 16, demon: true, art: artDemon('horreur_rose') },
  horreur_bleue: { name: 'Horreur bleue', hp: 12, dmg: [3, 7], acc: 66, def: 14, armor: 0, speed: 5.0, xp: 24, gold: [0, 0], h: 0.8, aggro: 30, ranged: 12, group: 2, demon: true, art: artDemon('horreur_bleue') },
  incendiaire: { name: 'Incendiaire', hp: 30, dmg: [7, 14], acc: 66, def: 10, armor: 0, speed: 4.4, xp: 90, gold: [0, 0], h: 1.5, aggro: 36, ranged: 20, demon: true, art: artDemon('incendiaire') },
  hurleur: { name: 'Hurleur', hp: 24, dmg: [5, 11], acc: 74, def: 22, armor: 0, speed: 8.5, xp: 50, gold: [0, 0], h: 1.6, aggro: 42, demon: true, art: artDemon('hurleur') },
  duc_changement: { name: 'Duc du changement', hp: 220, B: 28, F: 7, dmg: [12, 22], acc: 80, def: 14, armor: 1, speed: 5.0, xp: 900, gold: [0, 0], h: 4.5, aggro: 44, ranged: 24, boss: true, demon: true, art: artDemon('duc_changement') },
  portepeste: { name: 'Portepeste', hp: 60, dmg: [4, 10], acc: 68, def: 4, armor: 2, speed: 3.8, xp: 70, gold: [0, 0], h: 1.77, aggro: 26, demon: true, art: artDemon('portepeste') },
  nurgling: { name: 'Nurgling', hp: 8, dmg: [1, 4], acc: 60, def: 12, armor: 0, speed: 4.6, xp: 8, gold: [0, 0], h: 0.5, aggro: 24, group: 5, demon: true, art: artDemon('nurgling') },
  bete_nurgle: { name: 'Bête de Nurgle', hp: 110, B: 18, dmg: [6, 13], acc: 66, def: 2, armor: 2, speed: 3.6, xp: 180, gold: [0, 0], h: 1.5, aggro: 28, demon: true, art: artDemon('bete_nurgle') },
  mouche_peste: { name: 'Mouche de la peste', hp: 40, dmg: [5, 11], acc: 70, def: 18, armor: 1, speed: 7.0, xp: 90, gold: [0, 0], h: 2.0, aggro: 38, demon: true, art: artDemon('mouche_peste') },
  grand_immonde: { name: 'Grand Immonde', hp: 300, B: 30, F: 7, dmg: [12, 22], acc: 72, def: 2, armor: 3, speed: 3.2, xp: 900, gold: [0, 0], h: 3.6, aggro: 36, boss: true, demon: true, art: artDemon('grand_immonde') },
  demonette: { name: 'Démonette', hp: 26, dmg: [6, 12], acc: 82, def: 24, armor: 0, speed: 7.2, xp: 70, gold: [0, 0], h: 1.83, aggro: 34, demon: true, art: artDemon('demonette') },
  veneuse: { name: 'Veneuse', hp: 60, dmg: [7, 14], acc: 80, def: 20, armor: 1, speed: 8.4, xp: 150, gold: [0, 0], h: 2.6, aggro: 38, demon: true, art: artDemon('veneuse') },
  bete_slaanesh: { name: 'Bête de Slaanesh', hp: 34, dmg: [6, 12], acc: 78, def: 20, armor: 0, speed: 8.0, xp: 80, gold: [0, 0], h: 1.1, aggro: 40, demon: true, art: artDemon('bete_slaanesh') },
  heraut_slaanesh: { name: 'Héraut de Slaanesh', hp: 70, B: 16, dmg: [8, 15], acc: 84, def: 24, armor: 0, speed: 7.0, xp: 280, gold: [0, 0], h: 2.1, aggro: 34, demon: true, art: artDemon('heraut_slaanesh') },
  gardien_secrets: { name: 'Gardien des secrets', hp: 230, B: 28, F: 7, dmg: [14, 24], acc: 86, def: 18, armor: 1, speed: 6.4, xp: 900, gold: [0, 0], h: 4.6, aggro: 40, boss: true, demon: true, art: artDemon('gardien_secrets') },
  prince_demon: { name: 'Prince démon', hp: 180, B: 26, F: 7, dmg: [12, 22], acc: 82, def: 12, armor: 3, speed: 5.6, xp: 700, gold: [0, 0], h: 3.05, aggro: 36, boss: true, demon: true, art: artDemon('prince_demon') },
  /* pack soldats impériaux (A14) : des vivants, qui se fatiguent et peuvent rompre ; règle du jeu : 30 Blessures et Force 8 au plus. Présents au bestiaire pour le combat ; ils ne rôdent nulle part en ennemis. */
  imp_milicien: { name: SOLDATS.milicien, hp: 14, dmg: [2, 6], acc: 58, def: 8, armor: 0, speed: 4.6, xp: 10, gold: [1, 2], h: HAUTEUR.milicien, aggro: 26, empire: true, art: soldat('milicien') },
  imp_garde: { name: SOLDATS.garde, hp: 22, dmg: [3, 8], acc: 66, def: 10, armor: 2, speed: 4.8, xp: 20, gold: [1, 2], h: HAUTEUR.garde, aggro: 26, empire: true, art: soldat('garde') },
  imp_patrouilleur: { name: SOLDATS.patrouilleur, hp: 22, dmg: [3, 8], acc: 68, def: 12, armor: 1, speed: 5.0, xp: 22, gold: [1, 2], h: HAUTEUR.patrouilleur, aggro: 26, empire: true, art: soldat('patrouilleur') },
  imp_eclaireur: { name: SOLDATS.eclaireur, hp: 18, ranged: 20, dmg: [3, 7], acc: 70, def: 16, armor: 0, speed: 5.4, xp: 24, gold: [1, 3], h: HAUTEUR.eclaireur, aggro: 28, empire: true, art: soldat('eclaireur') },
  imp_archer: { name: SOLDATS.archer, hp: 18, ranged: 22, dmg: [3, 8], acc: 72, def: 12, armor: 0, speed: 5.0, xp: 24, gold: [1, 3], h: HAUTEUR.archer, aggro: 28, empire: true, art: soldat('archer') },
  imp_sergent_garde: { name: SOLDATS.sergent_garde, hp: 28, dmg: [4, 9], acc: 72, def: 12, armor: 2, speed: 4.8, xp: 36, gold: [1, 4], h: HAUTEUR.sergent_garde, aggro: 26, empire: true, art: soldat('sergent_garde') },
  imp_lancier: { name: SOLDATS.lancier, hp: 24, dmg: [4, 9], acc: 68, def: 12, armor: 1, speed: 4.8, xp: 24, gold: [1, 3], h: HAUTEUR.lancier, aggro: 26, empire: true, art: soldat('lancier') },
  imp_epeiste: { name: SOLDATS.epeiste, hp: 26, dmg: [4, 10], acc: 72, def: 14, armor: 2, speed: 4.8, xp: 28, gold: [1, 3], h: HAUTEUR.epeiste, aggro: 26, empire: true, art: soldat('epeiste') },
  imp_hallebardier: { name: SOLDATS.hallebardier, hp: 28, dmg: [5, 11], acc: 72, def: 10, armor: 2, speed: 4.6, xp: 32, gold: [1, 4], h: HAUTEUR.hallebardier, aggro: 26, empire: true, art: soldat('hallebardier') },
  imp_joueur_epee: { name: SOLDATS.joueur_epee, hp: 46, dmg: [7, 14], acc: 80, def: 12, armor: 4, speed: 4.4, xp: 90, gold: [1, 11], h: HAUTEUR.joueur_epee, aggro: 26, empire: true, art: soldat('joueur_epee') },
  imp_arbaletrier: { name: SOLDATS.arbaletrier, hp: 20, ranged: 24, dmg: [4, 10], acc: 70, def: 8, armor: 1, speed: 4.6, xp: 30, gold: [1, 3], h: HAUTEUR.arbaletrier, aggro: 30, empire: true, art: soldat('arbaletrier') },
  imp_arquebusier: { name: SOLDATS.arquebusier, hp: 20, ranged: 26, dmg: [5, 12], acc: 66, def: 8, armor: 1, speed: 4.6, xp: 34, gold: [1, 4], h: HAUTEUR.arquebusier, aggro: 32, empire: true, art: soldat('arquebusier') },
  imp_banniere: { name: SOLDATS.banniere, hp: 28, dmg: [3, 8], acc: 66, def: 10, armor: 2, speed: 4.6, xp: 40, gold: [1, 5], h: HAUTEUR.banniere, aggro: 26, empire: true, art: soldat('banniere') },
  imp_musicien: { name: SOLDATS.musicien, hp: 18, dmg: [2, 6], acc: 60, def: 10, armor: 0, speed: 4.8, xp: 16, gold: [1, 2], h: HAUTEUR.musicien, aggro: 26, empire: true, art: soldat('musicien') },
  imp_sergent: { name: SOLDATS.sergent, hp: 34, dmg: [5, 11], acc: 76, def: 12, armor: 2, speed: 4.8, xp: 50, gold: [1, 6], h: HAUTEUR.sergent, aggro: 26, empire: true, art: soldat('sergent') },
  imp_officier: { name: SOLDATS.officier, hp: 60, B: 14, dmg: [7, 14], acc: 80, def: 14, armor: 3, speed: 4.8, xp: 140, gold: [1, 17], h: HAUTEUR.officier, aggro: 26, empire: true, art: soldat('officier') },
  imp_pistolier: { name: SOLDATS.pistolier, hp: 26, ranged: 12, dmg: [4, 10], acc: 70, def: 14, armor: 2, speed: 5.4, xp: 44, gold: [1, 5], h: HAUTEUR.pistolier, aggro: 28, empire: true, art: soldat('pistolier') },
  imp_escorteur: { name: SOLDATS.escorteur, hp: 26, ranged: 24, dmg: [5, 12], acc: 68, def: 12, armor: 2, speed: 5.0, xp: 46, gold: [1, 5], h: HAUTEUR.escorteur, aggro: 30, empire: true, art: soldat('escorteur') },
  imp_chevalier: { name: SOLDATS.chevalier, hp: 56, dmg: [8, 15], acc: 80, def: 12, armor: 4, speed: 4.6, xp: 120, gold: [1, 15], h: HAUTEUR.chevalier, aggro: 26, empire: true, art: soldat('chevalier') },
  imp_reiksguard: { name: SOLDATS.reiksguard, hp: 66, dmg: [8, 16], acc: 84, def: 14, armor: 4, speed: 4.6, xp: 160, gold: [1, 20], h: HAUTEUR.reiksguard, aggro: 26, empire: true, art: soldat('reiksguard') },
  imp_loup_blanc: { name: SOLDATS.loup_blanc, hp: 64, dmg: [9, 17], acc: 82, def: 10, armor: 4, speed: 4.6, xp: 160, gold: [1, 20], h: HAUTEUR.loup_blanc, aggro: 26, empire: true, art: soldat('loup_blanc') },
  imp_demigriffon: { name: SOLDATS.demigriffon, hp: 80, B: 18, dmg: [10, 18], acc: 82, def: 10, armor: 4, speed: 4.8, xp: 200, gold: [1, 25], h: HAUTEUR.demigriffon, aggro: 26, empire: true, art: soldat('demigriffon') },
  imp_ingenieur: { name: SOLDATS.ingenieur, hp: 20, ranged: 12, dmg: [3, 8], acc: 66, def: 10, armor: 0, speed: 4.6, xp: 40, gold: [1, 5], h: HAUTEUR.ingenieur, aggro: 28, empire: true, art: soldat('ingenieur') },
  imp_maitre_ingenieur: { name: SOLDATS.maitre_ingenieur, hp: 30, ranged: 14, dmg: [4, 10], acc: 72, def: 12, armor: 1, speed: 4.6, xp: 90, gold: [1, 11], h: HAUTEUR.maitre_ingenieur, aggro: 28, empire: true, art: soldat('maitre_ingenieur') },
  imp_servant: { name: SOLDATS.servant, hp: 16, dmg: [2, 6], acc: 58, def: 8, armor: 0, speed: 4.6, xp: 14, gold: [1, 2], h: HAUTEUR.servant, aggro: 26, empire: true, art: soldat('servant') },
  imp_chirurgien: { name: SOLDATS.chirurgien, hp: 16, dmg: [1, 5], acc: 55, def: 10, armor: 0, speed: 4.6, xp: 20, gold: [1, 2], h: HAUTEUR.chirurgien, aggro: 26, empire: true, art: soldat('chirurgien') },
  imp_pretre_sigmar: { name: SOLDATS.pretre_sigmar, hp: 50, holy: true, dmg: [7, 13], acc: 78, def: 12, armor: 2, speed: 4.8, xp: 120, gold: [1, 15], h: HAUTEUR.pretre_sigmar, aggro: 26, empire: true, art: soldat('pretre_sigmar') },
  imp_repurgateur: { name: SOLDATS.repurgateur, hp: 40, ranged: 12, dmg: [6, 12], acc: 80, def: 16, armor: 1, speed: 5.0, xp: 130, gold: [1, 16], h: HAUTEUR.repurgateur, aggro: 28, empire: true, art: soldat('repurgateur') },
  imp_sorcier: { name: SOLDATS.sorcier, hp: 28, ranged: 20, dmg: [6, 14], acc: 72, def: 10, armor: 0, speed: 4.4, xp: 130, gold: [1, 16], h: HAUTEUR.sorcier, aggro: 28, empire: true, art: soldat('sorcier') },
  imp_flagellant: { name: SOLDATS.flagellant, hp: 30, dmg: [5, 12], acc: 70, def: 2, armor: 0, speed: 5.2, xp: 40, gold: [1, 5], h: HAUTEUR.flagellant, aggro: 26, empire: true, art: soldat('flagellant') },
  imp_general: { name: SOLDATS.general, hp: 90, B: 22, dmg: [8, 16], acc: 84, def: 14, armor: 4, speed: 4.8, xp: 320, gold: [1, 40], h: HAUTEUR.general, aggro: 26, empire: true, art: soldat('general') },
  imp_grand_maitre: { name: SOLDATS.grand_maitre, hp: 100, B: 24, dmg: [9, 18], acc: 86, def: 14, armor: 4, speed: 4.8, xp: 360, gold: [1, 45], h: HAUTEUR.grand_maitre, aggro: 26, empire: true, art: soldat('grand_maitre') },
  rat_ogre: { name: 'Rat-ogre', hp: 170, B: 22, E: 5, dmg: [8, 18], acc: 78, def: 5, armor: 2, speed: 4.6, xp: 320, gold: [80, 140], h: 3.4, aggro: 30, boss: true, art: artHommeRat('rat_ogre') },
};

export const HEROES = [
  { name: 'Markus', cls: 'soldat', race: 'Humain', stats: { CC: 40, CT: 35, F: 35, E: 35, Ag: 30, Int: 25, FM: 30 }, equip: { weapon: 'epee', ranged: null, armor: 'cuir', trinket: null }, face: { skin: '#e0b090', hair: '#5a3a20', hat: 'helm', body: '#3f7a30' } },
  { name: 'Borin', cls: 'brisefer', race: 'Nain', stats: { CC: 45, CT: 25, F: 40, E: 45, Ag: 20, Int: 25, FM: 40 }, equip: { weapon: 'hache', ranged: null, armor: 'mailles', trinket: null }, face: { skin: '#d8a080', hair: '#c05a18', beard: '#c05a18', hat: 'helm', body: '#586070' } },
  { name: 'Elsbeth', cls: 'pretresse', race: 'Humaine', stats: { CC: 32, CT: 25, F: 30, E: 30, Ag: 30, Int: 32, FM: 45 }, equip: { weapon: 'marteau', ranged: null, armor: 'cuir', trinket: null }, face: { skin: '#ecc4a4', hair: '#d8c070', long: true, body: '#e8e0d0' } },
  { name: 'Aldric', cls: 'sorcier', race: 'Humain', stats: { CC: 25, CT: 30, F: 25, E: 25, Ag: 35, Int: 45, FM: 40 }, equip: { weapon: 'baton', ranged: null, armor: 'robe', trinket: null }, face: { skin: '#e4b898', hair: '#d04010', beard: '#d04010', hat: 'hood', hatColor: '#b83010', body: '#b83010' } },
];

export const SHOP_STOCK = ['pansement', 'sangles', ...Object.keys(MATERIEL_BIVOUAC), 'grimoire_arc_mineure_2','grimoire_arc_bataille_1','grimoire_arc_flamme_1','grimoire_arc_foi_1','grimoire_arc_guerison_1','potion_soin', 'potion_magie', 'dague', 'arc', 'arbalete', 'pistolet', 'hallebarde', 'epee_reik', 'hache_runique', 'marteau_beni', 'mailles', 'plaques', 'anneau', 'amulette', 'grimoire_marteau_sigmar', 'grimoire_boule', 'grimoire_benediction'];

export const LOOT_TABLE = ['potion_soin', 'potion_soin', 'potion_magie', 'dague', 'arc', 'anneau', 'potion_soin', 'potion_magie', 'grimoire_marteau_sigmar', 'grimoire_trait']; // un grimoire du premier cercle de loin en loin

export const xpForLevel = (lvl) => 80 * lvl * lvl; // XP totale requise pour passer au niveau lvl+1
export const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));


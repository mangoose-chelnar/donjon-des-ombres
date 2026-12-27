// Données du jeu : classes, objets, sorts, bestiaire, héros de départ.

export const STAT_NAMES = {
  CC: 'Capacité de Combat', CT: 'Capacité de Tir', F: 'Force', E: 'Endurance',
  Ag: 'Agilité', Int: 'Intelligence', FM: 'Force Mentale',
};

export const CLASSES = {
  soldat: { name: "Soldat de l'Empire", hpL: 9, mpL: 0, grow: ['CC', 'F', 'E'] },
  brisefer: { name: 'Brise-fer nain', hpL: 11, mpL: 0, grow: ['CC', 'E', 'FM'] },
  pretresse: { name: 'Prêtresse de Sigmar', hpL: 6, mpL: 4, grow: ['FM', 'CC', 'Int'] },
  sorcier: { name: 'Sorcier flamboyant', hpL: 4, mpL: 6, grow: ['Int', 'FM', 'Ag'] },
};

// type : weapon | ranged | armor | trinket | potion | quest
export const ITEMS = {
  dague: { name: 'Dague', type: 'weapon', dmg: [1, 5], speed: 0.9, price: 12 },
  epee: { name: 'Épée de fantassin', type: 'weapon', dmg: [3, 9], speed: 1.2, price: 45, who: ['soldat'] },
  epee_reik: { name: 'Lame de Wurtbad', type: 'weapon', dmg: [5, 13], speed: 1.2, price: 160, who: ['soldat'] },
  hallebarde: { name: 'Hallebarde', type: 'weapon', dmg: [5, 15], speed: 1.7, price: 110, who: ['soldat'] },
  hache: { name: 'Hache naine', type: 'weapon', dmg: [4, 10], speed: 1.3, price: 50, who: ['brisefer'] },
  hache_runique: { name: 'Hache runique', type: 'weapon', dmg: [7, 15], speed: 1.3, price: 240, who: ['brisefer'] },
  marteau: { name: 'Marteau de guerre', type: 'weapon', dmg: [3, 8], speed: 1.4, price: 40, who: ['pretresse', 'soldat', 'brisefer'] },
  marteau_beni: { name: 'Marteau béni', type: 'weapon', dmg: [5, 11], speed: 1.4, price: 180, who: ['pretresse'], holy: true },
  baton: { name: 'Bâton de sorcier', type: 'weapon', dmg: [1, 6], speed: 1.2, price: 15, who: ['sorcier', 'pretresse'] },

  arbalete: { name: 'Arbalète', type: 'ranged', dmg: [4, 10], speed: 2.0, price: 70, who: ['soldat', 'brisefer'] },
  arc: { name: 'Arc court', type: 'ranged', dmg: [2, 7], speed: 1.3, price: 35, who: ['soldat', 'pretresse'] },
  pistolet: { name: 'Pistolet de Nuln', type: 'ranged', dmg: [7, 16], speed: 2.6, price: 190, who: ['soldat', 'brisefer'] },

  robe: { name: 'Robe du Collège', type: 'armor', def: 1, price: 20, who: ['sorcier'] },
  cuir: { name: 'Armure de cuir', type: 'armor', def: 2, price: 30, who: ['soldat', 'brisefer', 'pretresse'] },
  mailles: { name: 'Cotte de mailles', type: 'armor', def: 4, price: 110, who: ['soldat', 'brisefer', 'pretresse'] },
  plaques: { name: 'Armure de plaques', type: 'armor', def: 6, price: 300, who: ['soldat', 'brisefer'] },

  amulette: { name: 'Amulette de Sigmar', type: 'trinket', def: 1, bonus: { FM: 10 }, price: 120 },
  anneau: { name: 'Anneau de vif-argent', type: 'trinket', bonus: { Ag: 10 }, price: 90 },
  talisman: { name: 'Talisman de malepierre scellé', type: 'trinket', bonus: { Int: 10 }, price: 150 },

  potion_soin: { name: 'Potion de soin', type: 'potion', heal: 28, price: 18 },
  potion_magie: { name: 'Élixir des Vents', type: 'potion', mana: 22, price: 24 },

  relique: { name: 'Marteau de saint Ottokar', type: 'quest', price: 0 },
};

export const SPELLS = {
  trait: { name: 'Trait de feu', cost: 4, dmg: [6, 13], kind: 'bolt', color: '#ff8a2a', stat: 'Int', lvl: 1, desc: 'Un dard de flammes frappe une cible.' },
  boule: { name: 'Boule de feu', cost: 11, dmg: [10, 22], kind: 'bolt', radius: 5, color: '#ff5a10', stat: 'Int', lvl: 2, desc: 'Explose et brûle tout ce qui se trouve autour du point d\'impact.' },
  bouclier: { name: "Bouclier d'Aqshy", cost: 9, kind: 'buff', buff: 'shield', dur: 120, stat: 'Int', lvl: 3, desc: 'Un voile ardent protège la compagnie (+3 armure).' },
  soin: { name: 'Soin', cost: 5, heal: [14, 24], kind: 'heal', stat: 'FM', lvl: 1, desc: 'Referme les plaies du compagnon le plus blessé.' },
  marteau_sigmar: { name: 'Marteau de Sigmar', cost: 7, dmg: [7, 15], kind: 'bolt', color: '#ffe9a0', stat: 'FM', holy: true, lvl: 1, desc: 'Un marteau de lumière. Dégâts doublés contre les morts-vivants.' },
  benediction: { name: 'Bénédiction', cost: 9, kind: 'buff', buff: 'bless', dur: 120, stat: 'FM', lvl: 3, desc: 'Sigmar guide vos bras (+15 au toucher).' },
};

export const CLASS_SPELLS = {
  sorcier: ['trait', 'boule', 'bouclier'],
  pretresse: ['soin', 'marteau_sigmar', 'benediction'],
};

// art : paramètres passés à art.js
export const MONSTERS = {
  loup: { name: 'Loup des collines', hp: 14, dmg: [2, 6], acc: 70, def: 5, armor: 0, speed: 6.2, xp: 12, gold: [0, 0], h: 1.3, aggro: 26, art: { kind: 'beast', fur: '#6b6258', belly: '#8d8478' } },
  rat: { name: 'Rat géant', hp: 8, dmg: [1, 4], acc: 65, def: 15, armor: 0, speed: 6.5, xp: 7, gold: [0, 0], h: 0.8, aggro: 18, art: { kind: 'beast', fur: '#4a3b33', belly: '#6a5648', rat: true } },
  gobelin: { name: 'Gobelin', hp: 12, dmg: [2, 5], acc: 65, def: 10, armor: 0, speed: 4.4, xp: 14, gold: [2, 8], h: 1.35, aggro: 24, art: { kind: 'humanoid', skin: '#5f9a3a', body: '#5a4632', legs: '#3d3226', ears: true, weapon: 'club', eyes: '#ff3020' } },
  gobelin_archer: { name: 'Archer gobelin', hp: 9, dmg: [2, 6], acc: 60, def: 10, armor: 0, speed: 4.0, xp: 16, gold: [2, 9], h: 1.35, aggro: 30, ranged: 16, art: { kind: 'humanoid', skin: '#5f9a3a', body: '#3b4a2a', legs: '#3d3226', ears: true, weapon: 'bow', hat: 'hood', hatColor: '#2c2c2c', eyes: '#ff3020' } },
  ungor: { name: 'Homme-bête', hp: 30, dmg: [4, 10], acc: 70, def: 10, armor: 1, speed: 4.8, xp: 34, gold: [4, 14], h: 2.0, aggro: 26, art: { kind: 'humanoid', skin: '#7a5a3c', body: '#6a4a30', legs: '#4a3424', horns: true, weapon: 'spear', eyes: '#ffd020', bulky: true } },
  squelette: { name: 'Squelette', hp: 18, dmg: [3, 7], acc: 65, def: 5, armor: 1, speed: 3.4, xp: 20, gold: [0, 6], h: 1.8, aggro: 20, undead: true, art: { kind: 'humanoid', skin: '#d8d2bc', body: '#bdb69e', legs: '#bdb69e', weapon: 'sword', eyes: '#40e0ff', bones: true, shield: '#5a3a2a' } },
  skaven: { name: 'Guerrier des clans', hp: 22, dmg: [3, 8], acc: 72, def: 15, armor: 1, speed: 5.4, xp: 26, gold: [3, 12], h: 1.7, aggro: 24, art: { kind: 'humanoid', skin: '#6a5546', body: '#7a2a22', legs: '#4a3a30', snout: true, tail: true, weapon: 'sword', eyes: '#ff4030', shield: '#6b5a2a' } },
  skaven_frondeur: { name: 'Frondeur skaven', hp: 14, dmg: [3, 7], acc: 62, def: 15, armor: 0, speed: 5.0, xp: 24, gold: [3, 10], h: 1.6, aggro: 30, ranged: 15, art: { kind: 'humanoid', skin: '#75604e', body: '#3e4a2c', legs: '#4a3a30', snout: true, tail: true, weapon: 'none', hat: 'hood', hatColor: '#3e4a2c', eyes: '#70ff40' } },
  rat_ogre: { name: 'Rat-ogre', hp: 170, dmg: [8, 18], acc: 78, def: 5, armor: 2, speed: 4.6, xp: 320, gold: [80, 140], h: 3.4, aggro: 30, boss: true, art: { kind: 'humanoid', skin: '#5e4a3e', body: '#6e5848', legs: '#4e3e34', snout: true, tail: true, weapon: 'none', eyes: '#ff2010', bulky: true, claws: true } },
};

export const HEROES = [
  { name: 'Markus', cls: 'soldat', race: 'Humain', stats: { CC: 40, CT: 35, F: 35, E: 35, Ag: 30, Int: 25, FM: 30 }, equip: { weapon: 'epee', ranged: null, armor: 'cuir', trinket: null }, face: { skin: '#e0b090', hair: '#5a3a20', hat: 'helm', body: '#3f7a30' } },
  { name: 'Borin', cls: 'brisefer', race: 'Nain', stats: { CC: 45, CT: 25, F: 40, E: 45, Ag: 20, Int: 25, FM: 40 }, equip: { weapon: 'hache', ranged: null, armor: 'mailles', trinket: null }, face: { skin: '#d8a080', hair: '#c05a18', beard: '#c05a18', hat: 'helm', body: '#586070' } },
  { name: 'Elsbeth', cls: 'pretresse', race: 'Humaine', stats: { CC: 32, CT: 25, F: 30, E: 30, Ag: 30, Int: 32, FM: 45 }, equip: { weapon: 'marteau', ranged: null, armor: 'cuir', trinket: null }, face: { skin: '#ecc4a4', hair: '#d8c070', long: true, body: '#e8e0d0' } },
  { name: 'Aldric', cls: 'sorcier', race: 'Humain', stats: { CC: 25, CT: 30, F: 25, E: 25, Ag: 35, Int: 45, FM: 40 }, equip: { weapon: 'baton', ranged: null, armor: 'robe', trinket: null }, face: { skin: '#e4b898', hair: '#d04010', beard: '#d04010', hat: 'hood', hatColor: '#b83010', body: '#b83010' } },
];

export const SHOP_STOCK = ['potion_soin', 'potion_magie', 'dague', 'arc', 'arbalete', 'pistolet', 'hallebarde', 'epee_reik', 'hache_runique', 'marteau_beni', 'mailles', 'plaques', 'anneau', 'amulette'];

export const LOOT_TABLE = ['potion_soin', 'potion_soin', 'potion_magie', 'dague', 'arc', 'anneau'];

export const xpForLevel = (lvl) => 80 * lvl * lvl; // XP totale requise pour passer au niveau lvl+1
export const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

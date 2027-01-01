// Contenu de base : Stirland oriental (Leicheberg et le Tumulus des Ombres).
// Ce fichier est lui-même une extension : tout ce qu'il fait, une extension tierce peut le faire.
import { SHOP_STOCK } from '../src/data.js';

// ---------------------------------------------------------------------------
// Carte du Stirland (coordonnées normalisées 0..1, relevées sur une carte de la province).
// Pour étendre le monde : voir extensions/README.md.
// ---------------------------------------------------------------------------
const STIRLAND = {
  outline: [[.055, .30], [.16, .24], [.30, .262], [.41, .244], [.525, .233], [.60, .198], [.625, .127], [.71, .106], [.805, .11], [.82, .233], [.86, .255], [.86, .396], [.87, .537], [.875, .68], [.85, .778], [.82, .863], [.725, .873], [.65, .842], [.62, .764], [.645, .714], [.72, .665], [.72, .622], [.69, .573], [.615, .552], [.545, .615], [.45, .665], [.35, .636], [.26, .60], [.215, .545], [.10, .566], [.07, .566], [.047, .46]],
  rivers: [
    { name: 'Stir', pts: [[.055, .30], [.16, .244], [.22, .304], [.305, .286], [.41, .272], [.525, .237], [.60, .198], [.625, .134], [.71, .12], [.80, .113], [.82, .233], [.86, .251]] },
    { name: 'Reik', pts: [[.055, .30], [.07, .44], [.08, .566]] },
    { name: 'Aver', pts: [[.095, .566], [.215, .545], [.26, .60], [.35, .636], [.44, .665], [.545, .619]] },
    { name: 'Bief de l\'Aver', pts: [[.72, .665], [.79, .672], [.84, .735]] },
    { name: '', pts: [[.62, .764], [.65, .827], [.72, .859]] },
  ],
  forests: [[.15, .34, .075], [.11, .43, .05], [.66, .21, .06], [.785, .318, .04], [.845, .46, .022], [.80, .66, .03], [.33, .30, .03], [.45, .29, .03]],
  hills: [[.19, .40, 'Collines de Zapa'], [.33, .47, 'Stirhügel'], [.715, .393, 'Collines de Leithag'], [.825, .47, 'Collines Hantées']],
  borders: [[.36, .225, 'Talabecland'], [.04, .40, 'Reikland'], [.15, .60, 'Wissenland'], [.28, .655, 'Averland'], [.63, .635, 'Le Moot'], [.885, .45, 'Sylvanie'], [.85, .16, 'Ostermark']],
  // Routes : listes d'identifiants de lieux reliés.
  roads: [['leicheberg', 'swartzhafen'], ['leicheberg', 'hirtenfeld', 'texing', 'grusserl', 'swartzhafen'], ['wurtbad', 'potting', 'worden', 'halstedt', 'vorchdorf'], ['halstedt', 'tenneck', 'raab', 'zipf', 'marburg'], ['zipf', 'langwald'], ['nuln', 'wolfsbach', 'franzen'], ['flensburg', 'lochen', 'potting']],
  // `atlas` : longitude et latitude du lieu dans l'Atlas of the Old World (atlasoftheoldworld.com), référence géographique du projet.
  places: {
    nuln: { name: 'Nuln', atlas: [1.577, 48.000], x: .088, y: .58, city: true },
    wurtbad: { name: 'Wurtbad', atlas: [4.463, 50.301], x: .418, y: .27, city: true },
    flensburg: { name: 'Flensburg', atlas: [3.705, 49.327], x: .225, y: .425 },
    lochen: { name: 'Lochen', atlas: [3.510, 49.235], x: .28, y: .407 },
    wolfsbach: { name: 'Wolfsbach', atlas: [2.981, 48.166], x: .255, y: .548 },
    franzen: { name: 'Franzen', atlas: [3.966, 48.120], x: .375, y: .63 },
    worden: { name: 'Wörden', x: .442, y: .495 },
    halstedt: { name: 'Halstedt', atlas: [5.194, 48.289], x: .518, y: .545 },
    tenneck: { name: 'Tenneck', atlas: [5.084, 48.311], x: .56, y: .49 },
    marburg: { name: 'Marburg', atlas: [6.071, 50.233], x: .598, y: .244 },
    zipf: { name: 'Zipf', atlas: [6.723, 50.297], x: .68, y: .325 },
    thalheim: { name: 'Thalheim', atlas: [6.724, 50.754], x: .672, y: .152 },
    langwald: { name: 'Langwald', atlas: [6.601, 49.554], x: .775, y: .385 },
    siegfriedhof: { name: 'Siegfriedhof', atlas: [7.756, 49.931], x: .84, y: .255 },
    leicheberg: { name: 'Leicheberg', atlas: [8.362, 49.075], x: .797, y: .53, zone: 'leicheberg' },
    swartzhafen: { name: 'Swartzhafen', x: .802, y: .647 },
    hirtenfeld: { name: 'Hirtenfeld', atlas: [7.296, 48.576], x: .73, y: .573 },
    texing: { name: 'Texing', atlas: [7.302, 48.506], x: .722, y: .608 },
    grusserl: { name: 'Grusserl', atlas: [7.291, 48.439], x: .75, y: .647 },
    vorchdorf: { name: 'Vorchdorf', atlas: [5.159, 48.190], x: .552, y: .559 },
    raab: { name: 'Raab', atlas: [5.231, 48.271], x: .605, y: .435 },
    potting: { name: 'Pötting', atlas: [4.560, 50.031], x: .44, y: .431 },
  },
};

function recrue(api, cls, cost, text) { const r = api.recrue(cls); return { text, options: r && !r.deja ? [{ label: r.pleine ? 'La compagnie est au complet (quatre)' : `Engager ${r.nom}, ${r.classe.toLowerCase()} (${cost} co)`, go: () => api.recruit(cls, cost) }] : [] }; }

const CRYPT_MAP = [
  '##############################',
  '#<...#.......#####...k....####',
  '#....D...g...#...#........#C.#',
  '#.T..#.......D.s.D....T...D..#',
  '######..g....#...#........####',
  '######.......###D###..j...####',
  '###########D####.####....#####',
  '#C...r.###...###.#######D#####',
  '#.......D..T...D.....#.....###',
  '#..r....###..s####...#..k..###',
  '####D######...####.k.#.....###',
  '#.....#####...#####..###D#####',
  '#.a...#########...#..#...B...#',
  '#..g..D.....k..D..D..D..T...R#',
  '#.....#########...#..#.......#',
  '####.##.C.#####.r.#..#########',
  '####....r.#####...#..#########',
  '##############################',
];

const ZONES = {
  leicheberg: {
    kind: 'outdoor', name: 'Leicheberg', sub: 'Collines Hantées, Stirland oriental', place: 'leicheberg',
    size: 120, start: { x: 0, z: 30, yaw: 0 }, temple: { x: 8, z: -2 },
    // Le bourg complet est généré autour de ce cœur ; on garde les Collines Hantées dégagées à l'est.
    keepOut: [[78, -58, 75], [60, 10, 30]], sector: (x, z) => x < 46,
    paths: [[[0, 36], [0, 0]], [[0, 0], [30, -30], [70, -52]], [[0, 0], [-60, 6], [-119, 10]], [[0, 36], [-5, 119]]],
    plaza: { x: 0, z: 2, r: 13 },
    hill: { x: 78, z: -58, h: 8, s: 900 },
    buildings: [
      { kind: 'house', x: -16, z: -8, w: 12, d: 9, h: 5, door: 's', sign: 'Le Pendu Souriant', use: 'tavern', keeper: 'otto', floors: 1, cellar: { name: 'Cave du Pendu Souriant', chest: { gold: 15, items: ['potion_soin'] } } },
      { kind: 'temple', x: 16, z: -12, w: 10, d: 14, h: 7, door: 'w', sign: 'Chapelle de Sigmar', use: 'temple', keeper: 'odric', cellar: { name: 'Crypte de la chapelle', label: 'Descendre à la crypte', spawns: ['squelette', 'squelette'], chest: { gold: 35, items: ['potion_magie'] } } },
      { kind: 'house', x: -15, z: 13, w: 8, d: 7, h: 4, door: 'e', sign: 'Échoppe de Greta', use: 'shop', keeper: 'greta' },
      { kind: 'house', x: 13, z: 14, w: 7, d: 7, h: 4, door: 'w' },
      { kind: 'house', x: 25, z: 8, w: 7, d: 6, h: 4, door: 's' },
      { kind: 'house', x: -28, z: 13, w: 7, d: 7, h: 4.5, door: 'e', sign: 'Maison abandonnée', cellar: { spawns: ['squelette'], chest: { gold: 22, items: ['dague'] } } },
      { kind: 'house', x: 10, z: 28, w: 8, d: 6, h: 4, door: 'w' },
      { kind: 'well', x: 0, z: 3 },
      { kind: 'barrow', x: 78, z: -58, to: 'tumulus' },
      { kind: 'house', id: 'forge', x: -31, z: -9, w: 8, d: 7, h: 4.5, door: 'e', sign: 'Forge Eisenfaust', use: 'forge', keeper: 'gunther', cellar: true },
      { kind: 'house', id: 'ecurie', x: 30, z: -5, w: 10, d: 7, h: 4.5, door: 's', sign: 'Écurie du relais', use: 'stable', keeper: 'ruprecht' },
    ],
    npcs: [
      { id: 'otto', name: 'Otto Krammer', title: 'Tavernier du Pendu Souriant', x: -14, z: -1.5, art: { kind: 'model', model: 'barbarian', hold: ['Mug'], hide: ['Barbarian_Hat', 'Barbarian_Cape'], tint: '#e8dcc8' }, face: { skin: '#e0b090', body: '#e8e0c8', legs: '#5a4030', hair: '#3a2a1a', beard: '#3a2a1a', bulky: true, sleeve: '#e8e0c8' } },
      { id: 'greta', name: 'Greta Hollweg', title: 'Marchande', x: -9, z: 13, art: { kind: 'model', model: 'rogue_hooded', tint: '#c890b0' }, face: { skin: '#ecc4a4', body: '#7a3a5a', legs: '#4a2a3a', hair: '#8a4a20', long: true } },
      { id: 'odric', name: 'Père Odric', title: 'Prêtre de Sigmar', x: 9, z: -9, art: { kind: 'model', model: 'mage', hold: ['2H_Staff'], tint: '#f0e8d8' }, face: { skin: '#dcb090', body: '#e8e0d0', legs: '#c8c0b0', beard: '#c0c0c0', longBeard: true, weapon: 'hammer', trim: '#c8a020' } },
      { id: 'brandt', name: 'Capitaine Brandt', title: 'Milice du Stirland', x: 4, z: 9, art: { kind: 'model', model: 'knight', hold: ['1H_Sword', 'Rectangle_Shield'], tint: '#a8d090' }, face: { skin: '#d8a888', body: '#3f7a30', legs: '#c8b030', hat: 'helm', weapon: 'spear', sleeve: '#c8b030' } },
      { id: 'gunther', name: 'Gunther Eisenfaust', title: 'Forgeron', x: -25, z: -9, art: { kind: 'model', model: 'barbarian', hide: ['Barbarian_Hat', 'Barbarian_Cape'], tint: '#c8a890' }, face: { skin: '#d8a078', hair: '#2a2018', beard: '#2a2018', body: '#5a4030' } },
      { id: 'ruprecht', name: 'Ruprecht', title: 'Palefrenier du relais', x: 30, z: 0, art: { kind: 'model', model: 'rogue_hooded', tint: '#b8a070' }, face: { skin: '#e0b090', hair: '#a07030', hat: 'cap', hatColor: '#6a5030', body: '#7a6a40' } },
      // Compagnons à recruter : chacun attend près de ce qui lui ressemble (absent s'il fait déjà partie de la compagnie)
      { id: 'recrue_soldat', recrue: 'soldat', name: 'Markus', title: 'Soldat sans emploi', x: 3, z: 15, art: { kind: 'model', model: 'knight', hold: ['1H_Sword', 'Rectangle_Shield'] }, face: { skin: '#e0b090', hair: '#5a3a20', hat: 'helm', body: '#3f7a30' } },
      { id: 'recrue_brisefer', recrue: 'brisefer', name: 'Borin', title: 'Brise-fer nain', x: -24, z: -3, h: 1.45, art: { kind: 'model', model: 'barbarian', tint: '#c8a070' }, face: { skin: '#d8a080', hair: '#c05a18', beard: '#c05a18', hat: 'helm', body: '#586070' } },
      { id: 'recrue_pretresse', recrue: 'pretresse', name: 'Elsbeth', title: 'Prêtresse de Sigmar', x: 16, z: -3, art: { kind: 'model', model: 'mage', hide: ['Mage_Hat'], tint: '#f0e8d0' }, face: { skin: '#ecc4a4', hair: '#d8c070', long: true, body: '#e8e0d0' } },
      { id: 'recrue_sorcier', recrue: 'sorcier', name: 'Aldric', title: 'Sorcier flamboyant', x: -10, z: 5, art: { kind: 'model', model: 'mage', tint: '#e07050' }, face: { skin: '#e4b898', hair: '#d04010', beard: '#d04010', hat: 'hood', hatColor: '#b83010', body: '#b83010' } },
      { id: 'paysan', name: 'Vieux Jochen', title: 'Berger', x: -5, z: 20, art: { kind: 'model', model: 'rogue_hooded', tint: '#a08a60' }, face: { skin: '#d8a888', body: '#6a5a3a', legs: '#4a3a2a', hair: '#b0b0b0', hat: 'cap', hatColor: '#5a4a30', weapon: 'staff' } },
    ],
    spawns: [
      ['brigand', 38, 28], ['brigand', 42, 31], ['brigand_tireur', 40, 24],
      ['brigand', -48, -38], ['pillard', -52, -34],
      ['squelette', 34, -34], ['squelette', 38, -38], ['squelette_archer', 40, -32],
      ['squelette', 62, -50], ['squelette', 66, -46], ['squelette_archer', 60, -44], ['squelette_garde', 72, -44], ['squelette_garde', 84, -48],
      ['pillard', 70, 50], ['brigand', 76, 54], ['pillard', -70, 60],
      ['squelette_garde', 96, -20], ['squelette', 100, -26], ['brigand', -80, -70], ['brigand_tireur', -84, -66], ['brigand', -40, 70], ['brigand', -44, 74], ['brigand_tireur', -38, 76],
    ],
    // Décors : `props` place un modèle précis, `scatter` en sème plusieurs dans un disque.
    props: [
      { model: 'post_lantern', x: 3, z: 34, s: 1.4 }, { model: 'post_lantern', x: -3, z: -14, s: 1.4 },
      { model: 'wheelbarrow', x: -8, z: 8, s: 1.3, ry: 0.6 }, { model: 'barrel', x: -11, z: -2.6, s: 1.3, solid: 0.6 }, { model: 'crate_A_big', x: -18, z: -2.8, s: 1.3, solid: 0.7 },
      { model: 'weaponrack', x: 6.5, z: 10.5, s: 1.4, ry: 1.2 }, { model: 'sack', x: -9, z: 15.5, s: 1.4 }, { model: 'shrine_candles', x: 9.5, z: -15, s: 1, ry: -1.57 },
      { model: 'post_skull', x: 52, z: -36, s: 1 }, { model: 'post_skull', x: 73, z: -47, s: 1 }, { model: 'post_skull', x: 83, z: -47, s: 1 },
    ],
    scatter: [
      { models: ['grave_A', 'grave_B', 'gravestone', 'gravemarker_A', 'gravemarker_A'], x: 58, z: -34, r: 10, n: 18, s: 0.85 },
      { models: ['tree_dead_large', 'tree_dead_medium'], x: 78, z: -58, r: 34, n: 18, s: 2.4, solid: 0.5 },
      { models: ['skull', 'ribcage', 'gravemarker_A'], x: 78, z: -44, r: 9, n: 8, s: 0.9 },
      { models: ['rock_single_A', 'rock_single_C'], x: 60, z: 10, r: 60, n: 26, s: 3, solid: 1 },
    ],
    signs: [
      { x: -112, z: 12, text: 'Prendre la route de Hirtenfeld', to: 'hirtenfeld', at: { x: 100, z: 0, yaw: Math.PI / 2 } },
      { x: -3, z: 112, text: 'Prendre la route de Swartzhafen', to: 'swartzhafen', at: { x: 0, z: -100, yaw: Math.PI } },
    ],
  },
  tumulus: {
    kind: 'dungeon', name: 'Tumulus des Ombres', sub: 'Sous les Collines Hantées', place: 'leicheberg',
    map: CRYPT_MAP, exitTo: 'leicheberg', exitPos: { x: 78, z: -47, yaw: Math.PI },
    letters: { g: 'squelette', a: 'squelette_archer', s: 'squelette_garde', k: 'squelette_garde', j: 'squelette_mage', r: 'squelette', B: 'roi_revenant' },
    decor: ['barrel_large', 'rubble_half', 'rubble_large', 'crates_stacked', 'coffin', 'pillar', 'trunk_large_A', 'table_medium_broken', 'sword_shield', 'skull', 'ribcage'],
    chests: [{ gold: 40, items: ['potion_soin', 'mailles'] }, { gold: 25, items: ['potion_magie', 'arc'] }, { gold: 60, items: ['talisman', 'potion_soin'] }],
  },
};


const npcs = {
  // Compagnons à recruter : ce qu'ils disent, et leur solde d'engagement
  recrue_soldat: { talk: (api) => recrue(api, 'soldat', 25, "« La milice n'a plus de quoi payer ses hommes, et je ne sais faire que ça : tenir une ligne. Si vous prenez la route, il vous faut quelqu'un devant. »") },
  recrue_brisefer: { talk: (api) => recrue(api, 'brisefer', 40, "« J'ai une dette envers le forgeron et une rancune envers ce qui grouille sous ces collines. Réglez la première, je m'occupe de la seconde. »") },
  recrue_pretresse: { talk: (api) => recrue(api, 'pretresse', 15, "« Les morts ne reposent plus, et le père Odric est trop vieux pour aller voir pourquoi. Une offrande à la chapelle, et je marche avec vous. »") },
  recrue_sorcier: { talk: (api) => recrue(api, 'sorcier', 30, "« Le Collège m'a envoyé étudier les lueurs des Collines Hantées, sans un sou pour le voyage. Payez mon ardoise à l'auberge et mon feu est à vous. »") },
  otto: {
    talk: (api) => ({
      text: "« Bienvenue au Pendu Souriant, étrangers. La bière est tiède, mais les lits n'ont pas de puces. Enfin, presque pas. »",
      options: [
        { label: 'Louer une chambre pour la nuit (10 co)', go: () => api.inn(10) },
        { label: api.foodOffer?.(5) ?? 'Acheter une ration (5 co)', go: () => api.buyFood(5) },
        { label: 'Quelles sont les rumeurs ?', go: () => ({ text: "« Des lueurs vertes sur les Collines Hantées, la nuit. Des brigands sur les routes, aussi, depuis que la milice n'ose plus sortir. Le père Odric dit qu'on a profané le vieux tumulus, au nord-est. Le comte von Stolpe réclame une croisade contre la Sylvanie à la cour de Wurtbad, mais personne ne l'écoute. Moi, je dis qu'à deux pas de là-bas, mieux vaut ne pas creuser. »" }) },
      ],
    }),
  },
  greta: {
    talk: (api) => ({
      text: "« Lames de Wurtbad, poudre de Nuln, potions de Zipf ! Tout ce qu'il faut pour revenir vivant des collines. »",
      options: [{ label: 'Voir les marchandises', go: () => api.shop('greta', 'Échoppe de Greta') }],
    }),
  },
  odric: {
    talk: (api) => {
      const q = api.quest('relique');
      const heal = { label: 'Demander des soins pour la compagnie (15 co)', go: () => api.heal(15) };
      if (!q) return {
        text: "« Sigmar vous envoie ! Des morts qui marchent ont emporté le marteau de saint Ottokar, relique de notre chapelle, dans le vieux tumulus au nord-est du village. Sans lui, les morts des collines ne dorment plus. Rapportez-le, je vous en conjure. »",
        options: [{ label: 'Nous retrouverons la relique.', go: () => { api.setQuest('relique', { s: 'active' }); api.log('Nouvelle quête : La relique de saint Ottokar', 'good'); return { text: "« Suivez le chemin qui part vers le nord-est. Prenez garde : celui qui dort là-dessous fut un seigneur, autrefois, et il n'aime pas qu'on le dérange. »" }; } }, heal],
      };
      if (q.s === 'active' && api.has('relique')) return {
        text: "« Le marteau ! Loué soit Sigmar. Vous avez rendu la paix à Leicheberg. Prenez ceci, et que le Comte Électeur entende parler de vous. »",
        options: [{ label: 'Remettre la relique', go: () => { api.take('relique'); api.setQuest('relique', { s: 'done' }); api.gold(150); api.give('amulette'); api.xp(300); return { text: "« Le Stirland est vaste et ses routes peu sûres. D'autres que nous auront besoin de vous, à Swartzhafen, à Hirtenfeld, à Wurtbad… »" }; } }],
      };
      if (q.s === 'active') return { text: "« Le tumulus est au nord-est, au bout du chemin. Que Sigmar guide vos pas. »", options: [heal] };
      return { text: "« Sigmar veille sur vous, héros de Leicheberg. »", options: [heal] };
    },
  },
  brandt: {
    talk: (api) => {
      const q = api.quest('patrouille');
      if (!q) return {
        text: "« Milice du Stirland. Les brigands et les morts des collines s'enhardissent autour du village, et je n'ai que quatre hommes. Abattez-en six, et la bourse de la milice vous sera ouverte. »",
        options: [{ label: 'Nous nous en chargeons.', go: () => { api.setQuest('patrouille', { s: 'active', n: 0 }); api.log('Nouvelle quête : Patrouille autour de Leicheberg', 'good'); } }],
      };
      if (q.s === 'active' && q.n >= 6) return {
        text: "« Six de moins. Bon travail. Voici votre solde. »",
        options: [{ label: 'Prendre la récompense', go: () => { api.setQuest('patrouille', { s: 'done' }); api.gold(60); api.xp(120); } }],
      };
      if (q.s === 'active') return { text: `« ${q.n} sur six. Continuez, les routes ne se nettoieront pas toutes seules. »` };
      return { text: "« Les routes sont plus sûres grâce à vous. Pour l'instant. »" };
    },
  },
  gunther: {
    talk: (api) => ({
      text: "« Acier de Nuln, trempé ici même. Les lames de la milice sortent de cette enclume, et elles tiennent mieux que celles des morts d'en face. »",
      options: [{ label: 'Voir les armes et armures', go: () => api.shop('forge', 'Forge Eisenfaust') }],
    }),
  },
  ruprecht: {
    talk: (api) => ({
      text: "« Plus un cheval à louer : la milice a tout réquisitionné pour ses patrouilles. Il me reste du foin, de l'avoine, et de quoi remplir vos besaces. »",
      options: [
        { label: api.foodOffer?.(4) ?? 'Acheter une ration (4 co)', go: () => api.buyFood(4) },
        { label: 'Quand les chevaux reviendront-ils ?', go: () => ({ text: "« Quand les routes de Hirtenfeld et de Swartzhafen seront sûres. Autant dire pas cette saison. »" }) },
      ],
    }),
  },
  paysan: {
    talk: () => ({ text: "« Mes brebis ne veulent plus monter sur les collines. Elles sentent les morts, voyez-vous. Si vous allez au tumulus, emportez de quoi vous soigner, et reposez-vous avant d'y entrer. »" }),
  },
};

// Dialogues par métier, pour les habitants des bourgs générés. `npc` est l'habitant qui parle.
const roles = {
  innkeeper: { talk: (api, npc) => {
    const here = api.here(), near = here ? api.province.nearest(here, 3) : [];
    return { text: `« Bienvenue. Une chambre, un repas chaud, et des nouvelles si vous payez à boire. »`, options: [
      { label: 'Louer une chambre pour la nuit (8 co)', go: () => api.inn(8, 'chambre') },
      { label: 'Dormir dans la salle commune (3 co)', go: () => api.inn(3, 'salle_commune') },
      api.services ? { label: 'Les services de la maison…', go: () => api.services() } : { label: api.foodOffer?.(4) ?? 'Acheter une ration (4 co)', go: () => api.buyFood(4) },
      { label: 'Où mènent les routes ?', go: () => ({ text: near.length ? '« ' + near.map((n) => `${n.s.name} est à ${Math.round(n.km)} km`).join(', ') + '. Regardez votre carte avant de partir, et emportez des vivres. »' : '« Nulle part où j\'irais. »' }) },
    ] };
  } },
  merchant: { talk: (api, npc) => { const c = api.commerce?.(npc.trade); // boutique selon le métier : ce qu'elle vend et ce qu'on y dit
    if (!c) return { text: '« Tout ce qu\'il faut pour la route, et le reste se commande à Wurtbad. »', options: [{ label: 'Voir les marchandises', go: () => api.shop('general', npc.name) }] };
    return { text: c.dit, options: [...(c.stock ? [{ label: 'Voir les marchandises', go: () => api.shop(c.stock, npc.name) }] : []), ...(c.vivres ? [{ label: api.foodOffer?.(c.vivres) ?? `Acheter une ration (${c.vivres} co)`, go: () => api.buyFood(c.vivres) }] : [])] }; } },
  smith: { talk: (api, npc) => ({ text: '« Lames, fers et clous. Si c\'est en métal, je le fais ou je le répare. »', options: [{ label: 'Voir les armes et armures', go: () => api.shop('forge', npc.name) }, ...(api.ferrer ? [{ label: 'Faire ferrer les bêtes (6 co par bête)', go: () => api.ferrer() }] : [])] }) },
  groom: { talk: (api) => {
    const lines = api.coach.lines();
    const fmt = (m) => (m < 600 ? `${Math.round(m / 60)} h` : `${Math.ceil(m / 1440)} jour${m >= 2880 ? 's' : ''}`);
    return { text: lines.length ? '« La diligence part quand elle est pleine. Grande route, relais et couvert compris. »' : '« Pas de diligence ici : elle ne s\'arrête que dans les villes. J\'ai de quoi garnir vos besaces pour la route. »', options: [
      ...lines.map((l) => ({ label: `Diligence pour ${l.to.name} : ${Math.round(l.km)} km, ${fmt(l.minutes)} (${l.price} co) — ${l.departs.length ? 'passages à ' + l.departs.map((h) => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}`).join(', ') : 'plus de voiture aujourd\'hui'}${l.relays ? ', ' + l.relays + ' relais' : ''}`, go: () => api.coach.take(l.to.id) })),
      { label: 'Passer la nuit au relais (5 co)', go: () => api.inn(5, 'relais') },
      ...(api.ecurie ? [{ label: 'Les écuries : bêtes, harnais, pension…', go: () => api.ecurie() }] : []),
      { label: api.foodOffer?.(4) ?? 'Acheter une ration (4 co)', go: () => api.buyFood(4) },
    ] };
  } },
  steward: { talk: (api, npc) => ({ text: '« Monseigneur ne reçoit pas. Mais sa maison est ouverte aux gens de bien : la table et le gîte, contre une obole pour les gardes. »', options: [{ label: 'Demander le gîte pour la nuit (12 co)', go: () => api.inn(12) }, { label: 'Quelles nouvelles de la province ?', go: () => ({ text: '« Les routes de l\'est se vident. On parle de morts qui marchent jusque sous les murs de Leicheberg, et le comte von Stolpe réclame des hommes que Wurtbad ne lui envoie pas. »' }) }] }) },
  miller: { talk: (api) => ({ text: api.moulinIci?.()?.nature === 'eau' ? `« Tant que ${api.moulinIci().cours ? 'la ' + api.moulinIci().cours : 'la rivière'} coule, la meule tourne. Farine, pain, galettes de route : servez-vous. »` : '« Tant que le vent souffle, la meule tourne. Farine, pain, galettes de route : servez-vous. »', /* le meunier parle de son moulin tel qu'il est : à eau près d'un cours d'eau, à vent ailleurs */ options: [{ label: api.foodOffer?.(3) ?? 'Acheter une ration (3 co)', go: () => api.buyFood(3) }] }) },
  farmer: { talk: (api) => ({ text: '« On est loin de tout, ici. Si vous payez, il y a de la soupe et une place dans le foin. »', options: [{ label: 'Dormir dans la grange (4 co)', go: () => api.inn(4, 'grange') }, { label: api.foodOffer?.(3) ?? 'Acheter une ration (3 co)', go: () => api.buyFood(3) }] }) },
  abbot: { talk: (api) => ({ text: '« La règle nous commande d\'accueillir le voyageur. Reposez-vous, soignez-vous, et laissez ce que vous pouvez pour les pauvres. »', options: [{ label: 'Demander l\'hospitalité pour la nuit (5 co)', go: () => api.inn(5, 'temple') }, { label: 'Demander des soins (10 co)', go: () => api.heal(10) }] }) },
  priest: { talk: (api) => ({ text: '« Que Sigmar vous garde. Les routes du Stirland ne sont plus sûres pour personne. »', options: [{ label: 'Demander des soins pour la compagnie (15 co)', go: () => api.heal(15) }] }) },
  // Le marchand d'un convoi de l'économie : ce qu'il transporte, où il va ; on peut l'escorter — ou le piller
  convoyeur: { talk: (api, npc) => api.convoiNode(npc) },
  // Gens de la nuit : veilleur, musicien, joueur, videur, gens de compagnie, courtisane, tenancier, portier. Chacun parle de
  // ce qu'il voit de sa place ; ce qu'il rapporte est une rumeur, pas toujours sûre. Rien d'explicite.
  nightfolk: { talk: (api, npc) => { const D = { veilleur: '« Tout est calme. Rentrez donc : les honnêtes gens dorment à cette heure. »', musicien: '« Un air pour la route ? J’en ai entendu de toutes les provinces, et les nouvelles avec. »', joueur: '« Une partie ? Non ? Alors laissez-moi à ma chance. »', videur: '« Pas d’histoires ce soir. Ceux qui en cherchent dorment dehors. »', compagnie: '« Bonsoir, étranger. Ici on voit passer bien du monde, et l’on entend ce qui se dit. »', courtisan: '« Ma conversation a un prix, et mes silences aussi. Que cherchez-vous à savoir ? »', tenancier_plaisir: '« Maison honnête, clientèle discrète. Le guet le sait et s’en accommode. »', portier: '« On n’entre pas sans être connu. Passez votre chemin, ou dites qui vous envoie. »' };
    return { text: D[npc.fonction] || '« Bonsoir. »', options: [{ label: 'Que se dit-il, ce soir ?', go: () => ({ text: (api.rumeurDeNuit?.(npc) || '« Rien qui vaille qu’on en parle. »') }) }] }; } },
  // Voyageur croisé sur la route : il dit d'où il vient, où il va, ce qu'il porte et l'état du chemin
  traveller: { talk: (api, npc) => ({ text: `${npc.name}, ${npc.title.toLowerCase()}, ${npc.doing}. « Bien le bonjour ! ${npc.state === 'boueuse' ? 'La route est un bourbier, prenez garde à vos bottes.' : npc.state === 'abandonnée' ? "Plus personne n'entretient ce chemin, et l'on y fait de mauvaises rencontres." : npc.state === 'dégradée' ? 'Le chemin est défoncé, mais il passe.' : 'La route est bonne, Sigmar soit loué.'} »` }) },
  // Batelier d'un port fluvial : passages vers les ports voisins, en aval et en amont
  boatman: { talk: (api) => {
    const lines = api.boat.lines(), fmt = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`);
    return { text: lines.length ? '« La rivière porte mieux qu\'un cheval, et sans cahots. Où voulez-vous aller ? Compter le double de temps pour remonter le courant. »' : '« Pas de bateau à louer aujourd\'hui. »',
      options: lines.map((l) => ({ label: `${l.down ? 'Descendre' : 'Remonter'} ${l.river} jusqu'à ${l.to.name} : ${Math.round(l.km)} km, ${fmt(l.minutes)} (${l.price} co)`, go: () => api.boat.take(l.to.id) })) };
  } },
  villager: { talk: (api, npc) => {
    const here = api.here(), pop = here ? api.province.gamePop(here) : 0;
    const lines = [`« ${here?.name || 'Ici'} ? ${pop} âmes, et tout le monde se connaît. »`, '« On dit que les morts marchent, du côté de la Sylvanie. Moi, je ferme ma porte à la nuit tombée. »', '« Le comte ne pense à nous que pour lever l\'impôt. »', '« Si vous cherchez du travail, voyez l\'aubergiste : c\'est là que passent les nouvelles. »'];
    // l'habitant dit ce qu'il est en train de faire
    const nf = api.nextFestival?.(); if (nf && nf.in <= 6) lines.push(`« Dans ${nf.in === 1 ? 'un jour' : nf.in + ' jours'}, c'est ${nf.name}. ${nf.kind === 'crainte' ? 'Fermez bien vos volets, ce soir-là.' : 'Vous devriez rester : on mangera et on boira sur la place.'} »`);
    const doing = npc.doing ? ` (${npc.title}, ${npc.doing}.)` : '';
    return { text: lines[(npc.name.length + Math.floor(api.day?.() || 0)) % lines.length] + doing };
  } },
};

const quests = {
  relique: {
    name: 'La relique de saint Ottokar',
    text: (q, api) => q.s === 'done' ? 'Vous avez rendu le marteau au père Odric.' : api.has('relique') ? 'Rapportez le marteau au père Odric, à la chapelle de Leicheberg.' : 'Retrouvez le marteau de saint Ottokar dans le tumulus, au nord-est de Leicheberg.',
  },
  patrouille: {
    name: 'Patrouille autour de Leicheberg',
    text: (q) => q.s === 'done' ? 'Le capitaine Brandt vous a payé votre solde.' : q.n >= 6 ? 'Retournez voir le capitaine Brandt.' : `Abattez des créatures hostiles autour du village (${q.n}/6).`,
  },
};

export default {
  id: 'base', name: 'Stirland oriental', version: '0.1.0',
  startZone: 'leicheberg',
  map: STIRLAND,
  zones: ZONES,
  npcs, quests,
  roles,
  shops: { general: SHOP_STOCK, greta: SHOP_STOCK, tailleur: ['cuir', 'robe'], apothicaire: ['pansement', 'potion_soin', 'potion_magie', 'grimoire_soin', 'grimoire_marteau_sigmar'], libraire: ['grimoire_trait', 'grimoire_soin', 'grimoire_marteau_sigmar', 'grimoire_boule', 'grimoire_bouclier', 'grimoire_benediction', 'grimoire_guerison'], forge: ['epee_reik', 'hallebarde', 'hache_runique', 'marteau', 'marteau_beni', 'dague', 'cuir', 'mailles', 'plaques'] },
  hooks: {
    kill(api, m) {
      const q = api.quest('patrouille');
      if (q && q.s === 'active' && !api.G.zone.indoor) { q.n++; if (q.n === 6) api.log('Patrouille accomplie : retournez voir le capitaine Brandt.', 'good'); }
    },
  },
};

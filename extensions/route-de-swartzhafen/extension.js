// Extension d'exemple : ouvre la route du sud, de Leicheberg à Swartzhafen (le long du Black Run).
// Elle montre tout ce qu'une extension peut faire : nouvelle zone, nouveau monstre, nouvel objet,
// PNJ avec dialogue et boutique, quête avec crochet, et retouche d'une zone existante.
export default {
  id: 'route-de-swartzhafen', name: 'Route de Swartzhafen', version: '0.1.0',

  items: {
    lame_morr: { name: 'Lame bénie de Morr', type: 'weapon', dmg: [4, 11], speed: 1.2, price: 200, who: ['soldat'], holy: true },
  },
  monsters: {
    /* Un monstre propre à l'extension, sous son propre identifiant : il ne remplace plus la goule du jeu (les deux
       définitions portaient le même nom et se mélangeaient). Il reprend le modèle du pack morts-vivants. */
    goule_du_bief: { name: 'Goule du Bief', hp: 26, dmg: [4, 9], acc: 72, def: 12, armor: 0, speed: 5.6, xp: 30, gold: [0, 6], h: 1.6, aggro: 24,
      art: { kind: 'model', model: 'mv_goule_cryptes', clips: { idle: 'idle', walk: 'walk', run: 'walk', attack: 'attack', hit: 'hit', death: 'death' } } },
  },
  shops: { liesel: ['potion_soin', 'potion_magie', 'lame_morr', 'cuir'] },

  zones: {
    swartzhafen: {
      kind: 'outdoor', name: 'Swartzhafen', sub: 'Sur le Bief de l\'Aver, à l\'ombre de la Sylvanie', place: 'swartzhafen', settlement: 'schwarzhafen', // rattache la zone à la localité de l'Atlas
      size: 110, start: { x: 0, z: -98, yaw: Math.PI },
      paths: [[[0, -109], [0, 0]], [[0, 0], [46, 34]], [[0, 0], [-40, 20]]],
      plaza: { x: 0, z: 0, r: 10 },
      buildings: [
        { kind: 'house', x: -12, z: -8, w: 9, d: 7, h: 4.5, door: 'e' },
        { kind: 'house', x: 12, z: -6, w: 8, d: 8, h: 4, door: 'w' },
        { kind: 'house', x: -10, z: 12, w: 7, d: 7, h: 4, door: 'e' },
        { kind: 'house', x: 13, z: 12, w: 10, d: 7, h: 5, door: 'w' },
        { kind: 'well', x: 0, z: 1 },
      ],
      npcs: [
        { id: 'liesel', name: 'Liesel Vogt', title: 'Passeuse du Bief', x: 5, z: 5, art: { kind: 'model', model: 'rogue_hooded', tint: '#8098c0' }, face: { skin: '#e0b898', body: '#3a5a7a', legs: '#2a3a4a', hair: '#2a2018', long: true, hat: 'cap', hatColor: '#2a3a4a' } },
      ],
      spawns: [['goule_du_bief', 44, 36], ['goule_du_bief', 48, 30], ['goule_du_bief', 52, 38], ['goule_du_bief', 60, 10], ['goule_du_bief', 64, 14], ['brigand', -44, 24], ['brigand_tireur', -48, 20], ['squelette', 30, -60], ['squelette_garde', 34, -64]],
      scatter: [{ models: ['grave_A', 'grave_B', 'gravestone', 'gravemarker_A', 'fence_broken'], x: 52, z: 30, r: 12, n: 20, s: 0.85 }, { models: ['tree_dead_large', 'tree_dead_medium'], x: 56, z: 24, r: 22, n: 8, s: 2.4, solid: 0.5 }],
      signs: [{ x: 3, z: -103, text: 'Reprendre la route de Leicheberg', to: 'leicheberg', at: { x: -4, z: 104, yaw: 0 } }],
    },
    // Retouche d'une zone du jeu de base : la clé « spawns+ » ajoute au tableau existant.
    leicheberg: { 'spawns+': [['goule_du_bief', -20, 96], ['goule_du_bief', -16, 100]] },
  },

  npcs: {
    liesel: {
      talk: (api) => {
        const q = api.quest('goules');
        const shop = { label: 'Voir ses marchandises', go: () => api.shop('liesel', 'Le bac de Liesel') };
        if (!q) return {
          text: "« Vous venez de Leicheberg ? Alors vous savez ce qui sort des collines. Ici, ce sont les goules : elles déterrent nos morts à l'est du village. Débarrassez-nous de quatre d'entre elles et je vous paierai comme il faut. »",
          options: [{ label: 'Marché conclu.', go: () => { api.setQuest('goules', { s: 'active', n: 0 }); api.log('Nouvelle quête : Les goules du Bief', 'good'); } }, shop],
        };
        if (q.s === 'active' && q.n >= 4) return {
          text: "« Quatre ! Morr vous le rendra. Tenez, ceci vient du temple de Siegfriedhof. »",
          options: [{ label: 'Prendre la récompense', go: () => { api.setQuest('goules', { s: 'done' }); api.gold(80); api.give('lame_morr'); api.xp(200); } }],
        };
        return { text: q.s === 'done' ? "« Le bac est à vous quand vous voudrez passer en Sylvanie. Si vous y tenez vraiment. »" : `« ${q.n} sur quatre. Elles rôdent à l'est, près du vieux cimetière. »`, options: [shop] };
      },
    },
  },
  quests: {
    goules: { name: 'Les goules du Bief', text: (q) => q.s === 'done' ? 'Liesel vous a récompensés.' : q.n >= 4 ? 'Retournez voir Liesel à Swartzhafen.' : `Tuez des goules autour de Swartzhafen (${q.n}/4).` },
  },
  hooks: {
    kill(api, m) { const q = api.quest('goules'); if (q && q.s === 'active' && (m.type === 'goule_du_bief' || m.type === 'goule')) q.n++ /* toute goule compte pour la quête */; },
  },
};

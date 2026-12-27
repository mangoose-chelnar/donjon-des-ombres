# Extensions

Tout le contenu du jeu passe par le même mécanisme, y compris le jeu de base (`content/base.js`).
Une extension est un module JavaScript qui exporte un objet. Pour l'activer, ajoutez son chemin
à `extensions/manifest.json` :

```json
["route-de-swartzhafen/extension.js", "mon-extension/extension.js"]
```

Les extensions sont chargées dans l'ordre du manifeste, après le jeu de base. Une extension qui
échoue est ignorée et signalée dans le menu du jeu ; les autres continuent de fonctionner.

## Ce qu'une extension peut déclarer

| Clé | Contenu |
| --- | --- |
| `id`, `name`, `version` | Identité, affichée dans le menu |
| `items` | Objets : armes, armures, talismans, potions, objets de quête |
| `monsters` | Bestiaire (statistiques + apparence du sprite) |
| `spells`, `classSpells`, `classes` | Sorts et classes |
| `zones` | Zones extérieures (`kind: 'outdoor'`) ou donjons (`kind: 'dungeon'`) |
| `map` | Carte du Stirland : `places`, `roads`, `rivers`, `forests`, `hills`, `borders` |
| `npcs` | Dialogues : `{ talk(api) => ({ text, options: [{ label, go }] }) }` |
| `quests` | Journal : `{ name, text(etat, api) }` |
| `shops` | Stocks de boutique : `{ idBoutique: [idObjet, ...] }` |
| `loot` | Objets ajoutés au butin aléatoire |
| `hooks` | Crochets : `kill(api, monstre)`, `zoneEnter(api, idZone)`, `relic(api)` |
| `startZone`, `heroes` | Remplacent la zone de départ ou la compagnie initiale |

## Ajouter ou retoucher

Les objets sont fusionnés en profondeur avec ce qui existe déjà : redéclarer
`monsters.gobelin.hp` ne change que les points de vie du gobelin. Un tableau remplace l'ancien,
sauf si la clé se termine par `+`, auquel cas il s'y ajoute :

```js
zones: { leicheberg: { 'spawns+': [['loup', 10, 60]] } }
```

## Apparence des créatures et des habitants

Le champ `art` accepte un modèle 3D animé ou un sprite dessiné :

```js
art: { kind: 'model', model: 'skeleton_warrior', attach: { handslotr: 'skeleton_blade' }, tint: '#7a9a8a' }
art: { kind: 'humanoid', skin: '#5f9a3a', body: '#5a4632', ears: true, weapon: 'club' }
```

Pour un modèle : `hold` liste les objets intégrés à montrer en main, `hide` les pièces à masquer,
`attach` accroche un autre modèle à une main, `tint` et `glow` le colorent, `clips` remplace une
animation (par exemple `{ attack: 'Spellcast_Shoot' }`). Les modèles sont dans `assets/models/`.
Une zone extérieure peut aussi poser des décors : `props` (un par un) et `scatter` (semis).

## Relier les zones

Un panneau avec `to` devient un passage. Si la zone visée n'existe pas, le jeu annonce que la
route n'est pas encore ouverte : il suffit qu'une extension enregistre une zone portant cet
identifiant pour l'ouvrir. Le jeu de base attend ainsi `hirtenfeld` à l'ouest de Leicheberg.

```js
signs: [{ x: 3, z: -103, text: 'Reprendre la route de Leicheberg', to: 'leicheberg', at: { x: -4, z: 104, yaw: 0 } }]
```

Repères : `x` croît vers l'est, `z` vers le sud ; `yaw: 0` regarde au nord, `Math.PI` au sud.
Une zone avec `place: 'idDuLieu'` apparaît comme ouverte sur la carte du Stirland.

## Donjons

Un donjon est un plan en texte, une case faisant 4 m : `#` mur, `.` sol, `<` sortie,
`D` porte, `C` coffre (contenu dans `chests`, dans l'ordre de lecture), `T` brasero, `R` relique.
Les autres lettres sont des monstres, selon la table `letters` de la zone.

## L'objet `api`

`api.quest(id)`, `api.setQuest(id, etat)`, `api.has(objet)`, `api.give(objet)`, `api.take(objet)`,
`api.gold(n)`, `api.xp(n)`, `api.pay(cout)`, `api.shop(id, titre)`, `api.inn(cout)`,
`api.heal(cout)`, `api.travel(zone, position)`, `api.log(texte, 'good' | 'bad' | 'dim')`,
ainsi que `api.G` (état de la partie) et `api.DB` (tout le contenu enregistré).

Voir `route-de-swartzhafen/extension.js` pour un exemple complet.

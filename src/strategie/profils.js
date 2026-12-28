// SPDX-License-Identifier: CC0-1.0
// Game balancing values; fictional factions / abstract combat only.
export const FACTIONS={
 orques:{nom:'Orques',couleur:'#718b37',aggression:.92,caution:.22,cohesion:.68,adapt:.62,power:1.28,repro:.018,food:.8,source:'reproduction',minHorde:28,habitats:['forest','dense_forest','rock'],bias:[.05,.10,.55,-.10,.10,.05],reward:[1.2,.35,.30]},
 gobelins:{nom:'Gobelins',couleur:'#95ad55',aggression:.55,caution:.79,cohesion:.44,adapt:.89,power:.76,repro:.033,food:.65,source:'reproduction',minHorde:18,habitats:['forest','dense_forest','marsh','rock'],bias:[.04,.23,.15,.38,.20,.10],reward:[.55,1,.48]},
 morts_vivants:{nom:'Morts-vivants',couleur:'#8d85ab',aggression:.86,caution:.02,cohesion:.98,adapt:.25,power:1.05,repro:.024,food:0,source:'rituel',minHorde:24,habitats:['marsh','rock','dense_forest'],bias:[.04,.05,.54,-.48,.24,.0],reward:[1.35,.04,.32]},
 brigands:{nom:'Brigands',couleur:'#bd8b55',aggression:.48,caution:.88,cohesion:.61,adapt:.93,power:.91,repro:.022,food:1,source:'recrutement',minHorde:12,habitats:['forest','plain','field'],bias:[.10,.22,.21,.53,.18,.18],reward:[.42,1.22,1.05]},
 hommes_betes:{nom:'Hommes-bêtes',couleur:'#aa6555',aggression:.75,caution:.43,cohesion:.53,adapt:.73,power:1.12,repro:.022,food:.9,source:'reproduction',minHorde:22,habitats:['dense_forest','forest','rock'],bias:[.08,.22,.34,.08,.28,.10],reward:[.96,.6,.35]},
 empire:{nom:'Empire',couleur:'#527ba7',aggression:.50,caution:.70,cohesion:.90,adapt:.85,power:1.1,source:'recrutement',food:1,habitats:['field','plain','forest'],bias:[.05,.2,.4,.25,.12,.15],reward:[1,1,1]}
};
export const HORDE_ACTIONS=['attendre','migrer','objectif_hostile','repli','regroupement','ravitaillement'];
export const CAMP_ACTIONS=['attendre','recruter','former_horde','renforcer','reparer','evacuer'];
export const ARMEE_ACTIONS=['patrouiller','renforcer','intervenir','repli','retour','repos'];
export const FAUNE_ACTIONS=['rester','chercher_nourriture','migrer','fuir','chasser','se_reposer'];
export const COMMANDE_ACTIONS=['surveiller','mobiliser','renforcer','patrouille','ravitailler','demobiliser'];
const herb=['cerf','biche','chevreuil','daim','sanglier','marcassin','lievre','lapin','ecureuil','castor','bouquetin','chamois','marmotte','souris'];
export function guild(id){return ['loup','ours','lynx','renard','martre','belette','blaireau','loutre'].includes(id)?'predateur':herb.includes(id)?'herbivore':'omnivore'}

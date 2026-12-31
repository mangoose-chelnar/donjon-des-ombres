// Le peuple qui tient chaque site rural : tiré une fois de son identifiant, de son type et de son implantation
// (milieu, pays). Rien n'est enregistré : le même site donne toujours le même peuple.
import { biomeAt } from './terrain.js';
import { archOf } from './province.js';
import { PART_PEUPLES } from './dynasties.js';
import { milieuDe, partsPeuples, peuplePourSite } from './habitat-rural.js';
const cache = new Map();
export function peupleRural(s) { let p = cache.get(s.id); if (!p) { p = peuplePourSite(s.type, s.id, partsPeuples(milieuDe(biomeAt(s.gx, s.gz)), archOf(s), PART_PEUPLES.campagne)); cache.set(s.id, p); } return p; }

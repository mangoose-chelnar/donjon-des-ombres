// Sources politiques et pack de dialogue « politique ». Les relations sont lues dans les gestionnaires existants
// (économie, stratégie) : aucune n'est inventée. Un pack de province en ajoute par `registerSourcePolitique`.
import { registerSourcePolitique, entite, faitsPolitiques, actesConnus, entitesDe } from './politique.js';
import { voisinAbondant, enPenurie } from './economie-province.js';
import { registerDialoguePack } from './dialogue-registre.js';
import './dialogue-contenu.js'; // le sujet « réputation locale » vient du pack société
import { HOSTILES } from './missions-modeles.js';

// Disette ici, abondance chez un voisin : intérêts divergents entre deux localités (le grain et son prix)
registerSourcePolitique({ id: 'economie', read(monde) {
  const e = monde.econ, out = []; if (!e?.settlements) return out;
  for (const t of e.settlements) {
    if (monde.x != null && Math.hypot(t.x / 1000 - monde.x, t.z / 1000 - monde.z) > 40) continue; // économie en mètres, politique en km // seulement autour de la conversation
    if (!enPenurie(e, t.id)) continue; const v = voisinAbondant(e, t.id); if (!v) continue;
    out.push({ id: 'grain:' + t.id + ':' + v.id, type: 'interet', niveau: 'village', a: entite('village', t.id), b: entite('village', v.id), objet: 'grain', x: t.x / 1000, z: t.z / 1000, secret: .15,
      detail: 'À ' + t.nom + ' on manque de grain, alors que ' + v.nom + ' en a de reste ; mais là-bas on vend cher et l’on se méfie des acheteurs.', short: t.nom + ' et ' + v.nom + ' ne s’entendent pas sur le grain.' });
  }
  return out;
} });
// Les bandes hostiles actives près d'ici sont en guerre ouverte avec l'Empire : affaire publique
registerSourcePolitique({ id: 'factions', read(monde) {
  return (monde.factionsProches || []).filter((f) => HOSTILES[f]).map((f) => ({ id: 'guerre:' + f, type: 'rivalite', niveau: 'faction', a: entite('empire'), b: entite('faction', f), objet: 'le pays', x: monde.x, z: monde.z, secret: 0,
    detail: 'La garde et les patrouilles de l’Empire font la chasse à ' + HOSTILES[f] + ' dans la contrée.', short: 'L’Empire est en guerre avec ' + HOSTILES[f] + '.' }));
} });

// Ce que la conversation doit savoir de la politique, préparé une fois par contexte (lecture seule de l'état)
// Actes : ceux d'ici ; ceux d'ailleurs, le réseau des nouvelles les apporte déjà (s'il existe)
export function contextePolitique(flags, monde, npc, opts) {
  const pol = flags?.politique || { actes: [] }, ou = { x: monde.x, z: monde.z, jour: opts.jour, horizonKm: opts.horizonKm, lieu: opts.ou?.id ?? null, nouvelles: monde.nouvelles ?? null };
  const relations = faitsPolitiques(monde, npc, { ...opts, x: monde.x, z: monde.z });
  const actes = actesConnus(pol, ou).filter((a) => !ou.nouvelles || a.lieu === ou.lieu).slice(0, 3).map((a) => ({ id: 'rep:' + a.id, topic: 'reputation_locale', day: a.jour, quality: a.jour === opts.jour ? .95 : .7, hops: a.jour === opts.jour ? 0 : 1, ttl: 40, source: 'ce qu’on raconte', secret: 0, news: true,
    detail: 'On raconte que votre compagnie ' + a.raison + (a.delta < 0 ? '. Ça ne vous fait pas que des amis.' : '. On vous en sait gré.'), short: 'On parle de votre compagnie : elle ' + a.raison + '.', ref: { type: 'acte', acte: a.id } }));
  return { relations, actes, siens: entitesDe(npc, opts.ou || {}) };
}

registerDialoguePack({ id: 'politique', description: 'Puissances, alliances, rivalités et réputation de la compagnie, selon l’horizon du PNJ',
  topics: { politique: { label: 'Qui tient le pays ?', words: 'politique pouvoir seigneur comte bourgmestre conseil alliance allies rivalite rivaux guilde faction querelle', aliases: ['qui commande ici', 'qui sont vos rivaux', 'qui tient le pays'], knowledge: 'rumeurs', skills: { notable: .95, marchand: .8, pretre: .75, aubergiste: .8, garde: .7, artisan: .5, paysan: .4, habitant: .4 } } },
  providers: [{ id: 'relations', topics: ['politique'], read: (c) => (c.politique?.relations || []).map((f) => ({ ...f, key: f.id })) },
    { id: 'actes', topics: ['reputation_locale'], read: (c) => (c.politique?.actes || []).map((f) => ({ ...f, key: f.id })) }] });

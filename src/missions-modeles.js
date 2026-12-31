// Modèles de missions génériques (toutes provinces). Chacun naît d'un fait que le commanditaire connaît ou d'un besoin
// réel lu dans l'économie, et ne s'achève que sur ce que le monde montre. Une province, un peuple ou une faction
// en ajoute par `registerMissionModel` (extensions), sans réentraîner aucun réseau.
import { registerMissionModel } from './missions.js';

export const HOSTILES = { brigands: 'les brigands', gobelins: 'les gobelins', hommes_betes: 'les hommes-bêtes', orques: 'les orques', morts_vivants: 'les morts' };
// Les faits que ce PNJ tient pour sûrs : déjà appris de lui-même, ou vus ici et à sa portée (son métier le tient au courant)
export function faitsSurs(c, pred) {
  const out = [], vus = new Set();
  for (const f of [...(c.m?.knowledge || []), ...(c.ctx?.facts || [])]) {
    if (!f?.ref || vus.has(f.id) || !pred(f)) continue; vus.add(f.id);
    const appris = c.m?.knowledge?.some((k) => k.id === f.id);
    if (!appris && (f.hops ?? 0) > 1) continue; // une rumeur venue de loin ne fait pas lever une récompense
    if (!appris && (c.skill?.(f.topic) ?? 0) < .55 && !f.temoin) continue;
    out.push(f);
  }
  return out.sort((a, b) => b.day - a.day);
}

// 1. Une bande a frappé : la traquer. Commanditaire : la garde, un notable, un marchand ou un paysan du lieu frappé.
registerMissionModel({
  id: 'traque_bande', nom: 'Traquer une bande', approches: ['combat', 'enquete', 'infiltration', 'negociation'],
  commanditaires: ['garde', 'notable', 'marchand', 'paysan', 'artisan', 'aubergiste'],
  depuis(c) {
    const f = faitsSurs(c, (f) => (f.ref.type === 'defense' && f.ref.etat === 'pillee' || f.ref.type === 'evenement' && f.ref.evt === 'raid_reussi') && f.ref.spot && HOSTILES[f.ref.faction])[0];
    if (!f) return null;
    const b = c.monde.bande?.(f.ref.spot); if (!b || b.fini) return null; // la bande n'existe plus : rien à proposer
    const local = f.ref.type === 'defense', qui = HOSTILES[f.ref.faction], victime = ['paysan', 'artisan'].includes(c.role);
    if (victime && !local) return null; // un paysan ou un artisan ne paie que pour ce qui l'a frappé lui
    return {
      cle: f.ref.spot, connaissance: f.id, urgence: local ? .9 : .7, base: local ? 120 : 90, jours: local ? 6 : 8,
      raison: local ? 'Le bourg vient d’être pillé par ' + qui + '.' : 'On rapporte un raid de ' + qui + ' dans le canton.',
      texte: (local ? 'Ils nous ont pillés, et ils reviendront. ' : 'Un raid a frappé près d’ici. ') + 'Débarrassez-nous de cette bande de ' + qui.replace(/^les /, '') + '. Par les armes, ou en trouvant d’abord leur repaire ; certains disent même qu’on peut racheter ce qu’ils ont pris.',
      objectif: { type: 'bande', spot: f.ref.spot, faction: f.ref.faction, secteur: f.ref.secteur ?? null },
      conditions: [{ id: 'prisonniers', dit: 'Ramener le chef vivant, si possible', negociable: true }],
      consequences: { succes: [{ type: 'reputation', niveau: 'village', ref: c.ctx.placeId, delta: .15, raison: 'a détruit une bande de pillards' }, { type: 'reputation', niveau: 'province', ref: 'stirland', delta: .03, raison: 'a détruit une bande de pillards' }],
        echec: [{ type: 'reputation', niveau: 'village', ref: c.ctx.placeId, delta: -.08, raison: 'n’a pas tenu parole contre les pillards' }] },
    };
  },
  // Accomplie : la bande n'existe plus et la compagnie y a pris part (ses coups sont comptés par le jeu)
  resolu: (o, monde) => { const b = monde.bande?.(o.objectif.spot); return !!b?.fini && b.coups > 0; },
  // Réglée par d'autres : la bande a disparu sans que la compagnie s'en mêle (patrouille, autre groupe, migration)
  obsolete: (o, monde) => { const b = monde.bande?.(o.objectif.spot); return !!b?.fini && !(b.coups > 0); },
});

// 2. Les vivres manquent ici, un voisin en a : aller négocier une livraison. Besoin réel lu dans l'économie.
registerMissionModel({
  id: 'commande_vivres', nom: 'Négocier des vivres', approches: ['negociation', 'diplomatie', 'enquete'],
  commanditaires: ['marchand', 'aubergiste', 'notable', 'pretre'],
  depuis(c) {
    const f = faitsSurs(c, (f) => f.topic === 'commerce' && f.ref.type === 'marche' && f.ref.penurie)[0];
    if (!f) return null;
    const voisin = c.monde.abondance?.(c.ctx.placeId); if (!voisin) return null; // personne n'a de quoi vendre : pas de mission
    return {
      cle: c.ctx.placeId + ':' + voisin.id + ':' + Math.floor(c.ctx.day / 10), connaissance: f.id, urgence: .65, base: 70, jours: 6,
      raison: 'Les vivres manquent ici ; ' + voisin.nom + ' en a de reste.',
      texte: 'Nos réserves fondent. On dit qu’à ' + voisin.nom + ' les greniers sont pleins, mais ils vendent cher et se méfient de nous. Allez leur parler en mon nom et obtenez une livraison à un prix honnête.',
      objectif: { type: 'visite', lieu: voisin.id, lieuNom: voisin.nom, relation: voisin.relation || null },
      conditions: [{ id: 'prix_plafond', dit: 'Ne pas promettre plus de ' + Math.round(voisin.prix * 1.2) + ' couronnes le lot', negociable: true }],
      consequences: { succes: [{ type: 'economie', action: 'livraison', de: voisin.id, vers: c.ctx.placeId, bien: 'grain', qte: 40 }, { type: 'reputation', niveau: 'village', ref: c.ctx.placeId, delta: .1, raison: 'a obtenu des vivres en temps de disette' }, { type: 'reputation', niveau: 'village', ref: voisin.id, delta: .05, raison: 'a conclu un marché honnête' }],
        echec: [{ type: 'reputation', niveau: 'village', ref: c.ctx.placeId, delta: -.05, raison: 'n’a pas rapporté les vivres promis' }] },
    };
  },
  resolu: (o, monde) => (monde.arrivee?.(o.objectif.lieu) ?? -1) >= o.accepte,
  obsolete: (o, monde) => monde.penurie?.(o.commanditaire.lieu) === false, // un convoi est arrivé entre-temps
});

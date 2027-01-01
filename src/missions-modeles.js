// Modèles de missions génériques (toutes provinces). Chacun naît d'un fait que le commanditaire connaît ou d'un besoin
// réel lu dans l'économie, et ne s'achève que sur ce que le monde montre. Une province, un peuple ou une faction
// en ajoute par `registerMissionModel` (extensions), sans réentraîner aucun réseau.
import { registerMissionModel, etapeFaite } from './missions.js';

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
    // Un camp que la compagnie a repéré et signalé (decouvertes.js) suffit à la garde ou à un notable pour proposer la traque
    const f = faitsSurs(c, (f) => (f.ref.type === 'defense' && f.ref.etat === 'pillee' || f.ref.type === 'evenement' && f.ref.evt === 'raid_reussi' || f.ref.type === 'bande' && ['garde', 'notable'].includes(c.role)) && f.ref.spot && HOSTILES[f.ref.faction])[0];
    if (!f) return null;
    const b = c.monde.bande?.(f.ref.spot); if (!b || b.fini) return null; // la bande n'existe plus : rien à proposer
    const local = f.ref.type === 'defense', signale = f.ref.type === 'bande', qui = HOSTILES[f.ref.faction], victime = ['paysan', 'artisan'].includes(c.role);
    if (victime && !local) return null; // un paysan ou un artisan ne paie que pour ce qui l'a frappé lui
    return {
      cle: f.ref.spot, connaissance: f.id, urgence: local ? .9 : signale ? .6 : .7, base: local ? 120 : signale ? 80 : 90, jours: local ? 6 : 8,
      raison: local ? 'Le bourg vient d’être pillé par ' + qui + '.' : signale ? 'Vous avez repéré un camp de ' + qui.replace(/^les /, '') + ' près d’ici.' : 'On rapporte un raid de ' + qui + ' dans le canton.',
      texte: (local ? 'Ils nous ont pillés, et ils reviendront. ' : signale ? 'Un camp de ' + qui.replace(/^les /, '') + ', si près ? Il ne faut pas les laisser s’installer. ' : 'Un raid a frappé près d’ici. ') + 'Débarrassez-nous de cette bande de ' + qui.replace(/^les /, '') + '. Par les armes, ou en trouvant d’abord leur repaire ; certains disent même qu’on peut racheter ce qu’ils ont pris.',
      objectif: { type: 'bande', spot: f.ref.spot, faction: f.ref.faction, secteur: f.ref.secteur ?? null },
      objet: 'bande:' + f.ref.spot, // une autre mission sur la même bande est rivale (intérêts contraires possibles)
      conditions: [{ id: 'prisonniers', dit: 'Ramener le chef vivant, si possible', negociable: true }],
      consequences: { succes: [{ type: 'reputation', niveau: 'village', ref: c.ctx.placeId, delta: .15, raison: 'a détruit une bande de pillards' }, { type: 'reputation', niveau: 'province', ref: 'stirland', delta: .03, raison: 'a détruit une bande de pillards' }],
        echec: [{ type: 'reputation', niveau: 'village', ref: c.ctx.placeId, delta: -.08, raison: 'n’a pas tenu parole contre les pillards' }] },
    };
  },
  // Accomplie : la bande n'existe plus et la compagnie y a pris part (ses coups sont comptés par le jeu)
  resolu: (o, monde) => { const b = monde.bande?.(o.objectif.spot); return !!b?.fini && (b.coups > 0 || o.voie === 'autorite'); }, // ou la patrouille qu'elle a fait venir
  part: (o, monde) => (monde.bande?.(o.objectif.spot)?.coups > 0 ? 1 : o.partAutorite ?? 1),
  // Réglée par d'autres : la bande a disparu sans que la compagnie s'en mêle (patrouille, autre groupe, migration)
  obsolete: (o, monde) => { const b = monde.bande?.(o.objectif.spot); return !!b?.fini && !(b.coups > 0) && o.voie !== 'autorite'; },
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

// 2 bis. Un convoi exposé : le marchand qui le mène (ou un marchand du lieu qui l'attend) paie pour qu'on l'escorte.
// Le convoi est celui de l'économie ; la mission s'achève quand il est livré avec la compagnie à ses côtés.
registerMissionModel({
  id: 'escorte_convoi', nom: 'Escorter un convoi', approches: ['combat', 'diplomatie'], commanditaires: ['marchand', 'aubergiste', 'notable', 'artisan'],
  depuis(c) {
    const cv = c.npc?.convoi ? c.monde.convoiEnRoute?.(c.npc.convoi) : c.monde.convoiExpose?.(c.ctx.placeId); if (!cv || cv.risque < .15) return null; // route sûre : personne ne paie des épées pour rien
    return {
      cle: cv.id, urgence: cv.risque >= .5 ? .8 : .6, base: cv.prime, jours: cv.etapes + 3,
      raison: 'Un convoi de ' + cv.bienNom + ' va de ' + cv.deNom + ' à ' + cv.versNom + ' par une route peu sûre.',
      texte: (cv.attaque ? 'On nous a déjà attaqués une fois.' : 'La route n’est pas sûre.') + ' Menez ce convoi de ' + cv.bienNom + ' jusqu’à ' + cv.versNom + ' : restez auprès des chariots jusqu’à l’arrivée.',
      objectif: { type: 'convoi', convoi: cv.id, lieu: cv.vers, lieuNom: cv.versNom },
      consequences: { succes: [{ type: 'reputation', niveau: 'village', ref: cv.vers, delta: .08, raison: 'a escorté un convoi jusqu’à bon port' }], echec: [{ type: 'reputation', niveau: 'village', ref: cv.de, delta: -.05, raison: 'a abandonné un convoi qu’il devait escorter' }] },
    };
  },
  resolu: (o, monde) => { const s = monde.convoi?.(o.objectif.convoi), vu = monde.escorte?.(o.objectif.convoi); return o.statut === 'acceptee' && !!s?.livre && vu != null && s.jour - vu <= 1; }, // livré, et la compagnie était là la veille ou le jour même
  obsolete: (o, monde) => { const s = monde.convoi?.(o.objectif.convoi); if (!s || s.enRoute) return false; const vu = monde.escorte?.(o.objectif.convoi); return !(o.statut === 'acceptee' && s.livre && vu != null && s.jour - vu <= 1); }, // arrivé sans la compagnie, pillé, ou perdu de vue
});

// 3. Le butin volé : le marchand ou l'aubergiste pillé veut récupérer ses biens, quitte à traiter. Quête à étapes,
// information incomplète (il ne sait pas où est le butin), deux résolutions (reprendre par la force, ou racheter
// par un receleur) et un rival possible : la garde, qui ne veut pas qu'on traite avec des brigands.
const VOIX_DU_BOURG = ['aubergiste', 'mendiant', 'habitant', 'artisan'];
registerMissionModel({
  id: 'butin_vole', nom: 'Retrouver le butin volé', approches: ['enquete', 'negociation', 'combat', 'infiltration'],
  commanditaires: ['marchand', 'aubergiste'],
  depuis(c) {
    const f = faitsSurs(c, (f) => f.ref.type === 'defense' && f.ref.etat === 'pillee' && f.ref.spot && f.ref.faction === 'brigands')[0];
    if (!f) return null; const b = c.monde.bande?.(f.ref.spot); if (!b || b.fini) return null;
    return {
      cle: f.ref.spot + ':' + c.npc.id, connaissance: f.id, urgence: .72, base: 110, jours: 10, objet: 'bande:' + f.ref.spot,
      raison: 'Les brigands ont emporté ses marchandises lors du pillage.',
      texte: 'Ces brigands ont emporté tout mon stock. Je ne sais pas où ils l’ont mis : quelqu’un en ville doit bien le savoir. Rapportez-le-moi, par la force ou en le rachetant, peu m’importe.',
      objectif: { type: 'butin', spot: f.ref.spot },
      etapes: [{ id: 'receleur', dit: 'Trouver qui revend le butin' }, { id: 'rachat', dit: 'Racheter le butin, ou le reprendre aux brigands' }],
      consequences: { succes: [{ type: 'reputation', niveau: 'village', ref: c.ctx.placeId, delta: .06, raison: 'a rendu ses biens à un marchand pillé' }], echec: [] },
    };
  },
  resolu: (o, monde) => etapeFaite(o, 'rachat') || (() => { const b = monde.bande?.(o.objectif.spot); return !!b?.fini && b.coups > 0; })(),
  obsolete: (o, monde) => { const b = monde.bande?.(o.objectif.spot); return !!b?.fini && !(b.coups > 0) && !etapeFaite(o, 'rachat'); },
  // Un tiers du bourg, bien informé, peut mettre sur la piste du receleur, puis servir d'intermédiaire
  tiers(o, c) {
    if (c.npc.id === o.commanditaire.id || c.ctx.placeId !== o.commanditaire.lieu || !VOIX_DU_BOURG.includes(c.role) || (c.skill?.('rumeurs') ?? 0) < .6) return [];
    if (!etapeFaite(o, 'receleur')) return [{ id: 'receleur', label: 'Qui revend le butin des pillards ?' }];
    if (!etapeFaite(o, 'rachat')) return [{ id: 'racheter', label: 'Racheter le butin (' + Math.round(o.prix * .6) + ' couronnes)' }];
    return [];
  },
  acteTiers(o, c, acte, { franchir }) {
    if (acte === 'receleur') { franchir('receleur'); return { text: 'Un receleur passe ici le soir. Je peux lui faire dire que vous cherchez ce qu’on a volé ; il en voudra cher.', effets: [] }; }
    if (acte === 'racheter') {
      const cout = Math.round(o.prix * .6); if ((c.bourse ?? 0) < cout) return { text: 'Il veut ' + cout + ' couronnes, et vous ne les avez pas.', effets: [] };
      franchir('rachat');
      return { text: 'Marché fait. Le butin vous attend ; portez-le à son propriétaire. Mais la garde n’aimera pas savoir qu’on a payé ces gens-là.', effets: [{ type: 'or', montant: -cout, id: o.id + ':rachat' },
        { type: 'reputation', niveau: 'province', ref: 'stirland', delta: -.02, raison: 'a traité avec des brigands', id: o.id + ':traite' }], rivalite: true }; // les commanditaires rivaux le prennent mal (dialogue-missions)
    }
    return null;
  },
});

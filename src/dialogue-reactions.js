// B05 : réactions des PNJ aux événements du monde. Une réaction est une courte phrase d'attitude qui suit un fait que le
// PNJ connaît ; elle n'est jamais un fait (aucun nom, lieu, nombre, date ni cause), n'entre ni dans le contrat de faits
// ni dans la mémoire, et ne change rien au monde. Le moteur la choisit ; le modèle de parole ne la voit pas.
// Elle se compose de ce qui existe : l'enjeu (profil de métier de B04, objectifs de caractere()), le tempérament
// (traits de caractere()), l'aisance, la relation (B03, par l'humeur de la voix) et le registre de la voix (B04).
import { stableNumber } from './dialogue-horizon.js';
import { prixEquilibre } from './economie.js';
import { caractere } from './pnj-initiative.js';
import { minusculeInitiale } from './dialogue-voix.js';

// Seuils validés (dialogue seulement) : sous 80 % du prix d'équilibre, bon marché ; au-dessus de 125 %, cher
export const SEUILS_PRIX = { bas: .8, haut: 1.25 };
export function appreciationPrix(bien, prix) {
  const eq = prixEquilibre(bien); if (!Number.isFinite(eq) || eq <= 0 || !Number.isFinite(prix)) return null; // sans équilibre exploitable, rien
  const r = prix / eq; return r < SEUILS_PRIX.bas ? 'bas' : r > SEUILS_PRIX.haut ? 'haut' : null;
}
const VIVRES = new Set(['pain', 'grain', 'farine', 'viande']);
const MILITAIRE = { raid_reussi: ['raid', 'mauvais'], raid_repousse: ['raid', 'bon'], horde_formee: ['bandes', 'mauvais'], affrontement: ['bandes', 'mauvais'], escarmouche: ['bandes', 'mauvais'], camp_detruit: ['bandes', 'bon'], camp_evacue: ['bandes', 'bon'], mobilisation_empire: ['guerre', 'mauvais'] };
const ECONOMIE = { penurie: ['vivres', 'mauvais'], perte_convoi: ['convois', 'mauvais'], convoi_bloque: ['convois', 'mauvais'], convoi_pille: ['convois', 'mauvais'], convoi_secouru: ['convois', 'bon'], livraison: ['convois', 'bon'], route_modifiee: ['routes', 'mauvais'] };

// Ce qu'un fait touche : { domaine, sens, sous } ou null. Lu sur la référence du fait (gestionnaire d'origine) ou son id.
export function enjeuDe(f) {
  if (!f) return null; const R = f.ref || {}, id = String(f.id || '');
  if (R.type === 'fin') { const e = enjeuDe({ id: id.replace(/^fin:/, ''), ref: R.de || {} }); return e && { ...e, sens: 'bon' }; }
  if (R.type === 'marche') { if (R.penurie) return { domaine: 'vivres', sens: 'mauvais' }; const a = appreciationPrix('pain', R.prix); return a && { domaine: 'prix', sens: a === 'haut' ? 'mauvais' : 'bon', sous: 'vivres' }; }
  if (R.type === 'etals') { const A = Object.entries(R.prix || {}).map(([k, p]) => appreciationPrix(k, p)).filter(Boolean), h = A.filter((a) => a === 'haut').length, b = A.length - h; return A.length ? { domaine: 'prix', sens: h >= b ? 'mauvais' : 'bon', sous: 'materiaux' } : null; }
  if (R.type === 'militaire' && MILITAIRE[R.evt]) { const [d, s] = MILITAIRE[R.evt]; return { domaine: d, sens: s }; }
  if (R.type === 'economie' && ECONOMIE[R.evt]) { const [d, s] = ECONOMIE[R.evt]; return { domaine: d, sens: s }; }
  if (R.type === 'patrouille') return { domaine: 'patrouille', sens: 'bon' };
  if (R.type === 'defense') return R.etat === 'pillee' ? { domaine: 'raid', sens: 'mauvais' } : R.etat === 'repoussee' ? { domaine: 'raid', sens: 'bon' } : { domaine: 'bandes', sens: 'mauvais' };
  if (/:defense:pillee/.test(id)) return { domaine: 'raid', sens: 'mauvais' };
  if (/:defense:repoussee/.test(id)) return { domaine: 'raid', sens: 'bon' };
  if (/:defense:alerte|:menace:/.test(id)) return { domaine: 'bandes', sens: 'mauvais' };
  if (/:degats:/.test(id)) return { domaine: 'degats', sens: 'mauvais' };
  if (/^convois:.*:(attaques|immobilises|pilles):/.test(id)) return { domaine: 'convois', sens: 'mauvais' };
  if (/^convois:.*:sauves:/.test(id)) return { domaine: 'convois', sens: 'bon' };
  if (/^grain:/.test(id)) return { domaine: 'politique', sens: 'mauvais' };
  if (/^guerre:/.test(id)) return { domaine: 'guerre', sens: 'mauvais' };
  return null;
}

// Enjeux des treize profils (validés). « prix:vivres » : seulement le prix des vivres. « malheur » : ce qui frappe les gens.
export const ENJEUX = {
  aubergiste: ['vivres', 'prix:vivres', 'convois', 'routes', 'raid', 'bandes'],
  marchand: ['prix', 'convois', 'routes'],
  paysan: ['vivres', 'prix:vivres', 'raid'],
  forestier: ['bandes'],
  artisan: ['prix:materiaux', 'degats'],
  garde: ['raid', 'bandes', 'patrouille'],
  pretre: ['malheur'],
  batelier: ['routes', 'convois'],
  voyageur: ['routes', 'bandes'],
  notable: ['raid', 'politique', 'guerre'],
  erudit: ['guerre', 'politique'],
  mendiant: ['vivres', 'prix:vivres'],
  habitant: ['vivres', 'raid'],
};
// Les enjeux personnels existants (objectifs de caractere()) complètent ceux du profil
const OBJECTIFS = { nourrir_les_siens: ['vivres', 'prix:vivres'], proteger_le_bourg: ['raid', 'bandes'], obtenir_reparation: ['raid', 'degats'], faire_affaire: ['prix', 'convois'] };
export function concerne(E, enjeux) {
  if (!E) return false; const L = new Set(enjeux);
  if (L.has(E.domaine) || (E.sous && L.has(E.domaine + ':' + E.sous))) return true;
  return L.has('malheur') && E.sens === 'mauvais' && ['raid', 'vivres', 'degats'].includes(E.domaine);
}

// Phrases : opinions, craintes et soulagements, jamais un fait. Variantes par registre : c (courant), s (soutenu), f (familier).
const P = (c, s = c, f = c) => ({ c, s, f });
export const PHRASES = {
  'vivres:mauvais': { inquiet: [P('Pourvu que le pain ne vienne pas à manquer.', 'Je crains pour les vivres, je l’avoue.', 'Pourvu qu’on ait de quoi manger.')], ferme: [P('Il faudra se serrer la ceinture, je suppose.', 'Il faudra ménager les réserves, à mon sens.', 'Va falloir se serrer la ceinture, j’imagine.')], neutre: [P('Les temps sont durs.', 'Ce sont des temps difficiles.', 'C’est dur, en ce moment.')] },
  'vivres:bon': { neutre: [P('Tant mieux, on respire un peu.', 'C’est un soulagement.', 'Ouf, tant mieux.')] },
  'prix:mauvais:vivres': { neutre: [P('Le pain est cher, en ce moment.', 'Le pain se paie cher, ces temps-ci.', 'Il est cher, le pain, en ce moment.')] },
  'prix:bon:vivres': { neutre: [P('Au moins, le pain n’est pas cher en ce moment.', 'Le pain est à bon prix, ces temps-ci.', 'Au moins, le pain est pas cher.')] },
  'prix:mauvais:materiaux': { neutre: [P('Les matériaux sont chers, en ce moment.', 'Les matériaux se paient cher, ces temps-ci.', 'C’est cher, les matériaux, en ce moment.')] },
  'prix:bon:materiaux': { neutre: [P('Les matériaux sont bon marché, en ce moment.', 'Les matériaux sont à bon prix, ces temps-ci.', 'C’est pas cher, les matériaux, en ce moment.')] },
  'convois:mauvais': { inquiet: [P('J’espère que les gens du convoi s’en sont tirés.', 'J’espère que les convoyeurs s’en sont tirés.', 'J’espère que les gars du convoi s’en sont tirés.')], ferme: [P('Les routes ne sont guère sûres, à ce qu’il semble.', 'Les routes ne semblent guère sûres.', 'Les routes sont pas bien sûres, on dirait.')], neutre: [P('C’est une mauvaise affaire pour tout le monde.', 'C’est une fâcheuse affaire.', 'Sale affaire.')] },
  'convois:bon': { neutre: [P('Tant mieux pour ceux qui attendaient la marchandise.', 'Voilà une bonne nouvelle pour ceux qui attendaient.', 'Tant mieux pour ceux qui attendaient.')] },
  'routes:mauvais': { inquiet: [P('Je n’aimerais pas prendre la route en ce moment.', 'Je ne voudrais pas voyager en ce moment.', 'J’aimerais pas être sur les chemins en ce moment.')], ferme: [P('Mieux vaut voyager accompagné, à mon avis.', 'Il vaut mieux voyager accompagné, à mon sens.', 'Vaut mieux pas voyager seul, à mon avis.')], neutre: [P('Ça complique les voyages.', 'Cela complique les voyages.', 'Ça complique les choses.')] },
  'routes:bon': { neutre: [P('Tant mieux pour ceux qui voyagent.', 'Voilà qui arrange les voyageurs.', 'Tant mieux pour ceux qui voyagent.')] },
  'raid:mauvais': { inquiet: [P('Pourvu que ça ne recommence pas.', 'Espérons que cela ne se reproduise pas.', 'Pourvu que ça recommence pas.')], ferme: [P('Il faudrait que la garde y mette bon ordre, à mon avis.', 'Il faudrait y mettre bon ordre, à mon sens.', 'Faudrait que la garde y mette bon ordre, à mon avis.')], neutre: [P('Pauvres gens.', 'Ces pauvres gens…', 'Pauvres gens.')] },
  'raid:bon': { neutre: [P('Voilà qui rassure un peu.', 'Voilà qui est rassurant.', 'Bon, ça rassure un peu.')] },
  'bandes:mauvais': { inquiet: [P('Ça ne me dit rien qui vaille.', 'Cela ne me dit rien qui vaille.', 'Ça me dit rien qui vaille.')], ferme: [P('S’ils s’approchent, il faudra se défendre, à mon avis.', 'S’ils s’approchent, il faudra se défendre, à mon sens.', 'S’ils s’approchent, faudra se défendre, à mon avis.')], neutre: [P('Ce sont de mauvaises nouvelles.', 'Ce sont de fâcheuses nouvelles.', 'C’est pas une bonne nouvelle.')] },
  'bandes:bon': { neutre: [P('Bon débarras, si vous voulez mon avis.', 'Voilà une menace de moins, semble-t-il.', 'Bon débarras.')] },
  'patrouille:bon': { neutre: [P('Ça rassure de les voir passer.', 'Leur passage rassure.', 'Ça rassure de les voir.')] },
  'degats:mauvais': { neutre: [P('Reconstruire demandera de l’ouvrage, j’imagine.', 'Il faudra du temps pour réparer, j’imagine.', 'Va y avoir de l’ouvrage pour réparer, j’imagine.')] },
  'politique:mauvais': { neutre: [P('Ce genre de querelle n’arrange personne.', 'Ce genre de querelle ne sert personne.', 'Ces histoires arrangent personne.')] },
  'guerre:mauvais': { inquiet: [P('Espérons que cela ne dure pas.', 'Espérons que cela ne dure pas.', 'Pourvu que ça dure pas.')], neutre: [P('Ce sont des temps troublés.', 'Nous vivons des temps troublés.', 'C’est des temps troublés.')] },
};
// Tournures propres à un profil, quand son enjeu est au cœur de l'événement (toujours une opinion)
export const PROPRES = {
  marchand: { 'convois:mauvais': P('Voilà qui ne va pas arranger mes affaires.', 'Voilà qui ne sert guère mes affaires.', 'Ça va pas arranger mes affaires.'), 'convois:bon': P('Voilà une bonne nouvelle pour les affaires.'), 'prix:mauvais': P('Les prix sont hauts ; ça ne fait pas les affaires de tout le monde.'), 'prix:bon': P('Les prix sont bas : bon pour les acheteurs, moins pour nous.') },
  garde: { 'raid:mauvais': P('À mon avis, il faudrait surveiller les environs de plus près.'), 'bandes:mauvais': P('Il faudra ouvrir l’œil, à mon avis.'), 'raid:bon': P('Voilà du bon travail.'), 'patrouille:bon': P('C’est bien, qu’on se montre sur les routes.') },
  notable: { 'raid:mauvais': P('C’est aux autorités d’y mettre bon ordre.', 'C’est aux autorités d’y mettre bon ordre.'), 'guerre:mauvais': P('Que l’Empire fasse son devoir.') },
  pretre: { 'raid:mauvais': P('Que Sigmar protège ces pauvres gens.'), 'vivres:mauvais': P('Que Sigmar veille sur ceux qui ont faim.'), 'degats:mauvais': P('Que Sigmar leur donne courage.') },
  forestier: { 'bandes:mauvais': P('Mieux vaut être prudent dans les bois, en ce moment.') },
  voyageur: { 'bandes:mauvais': P('Mieux vaut éviter de voyager seul, en ce moment.'), 'routes:mauvais': P('Je vais devoir revoir mon chemin, j’en ai peur.') },
};
export const INDIFFERENCE = P('Ça ne me regarde guère.', 'Cela ne me concerne guère.', 'Ça me regarde pas trop.');
const reg = (x, r) => x[r === 'soutenu' ? 's' : r === 'familier' ? 'f' : 'c'];

// La réaction d'un PNJ à un fait qu'il vient de dire, ou null. o : { npc, m, fact, action, ctx, V, humeur, role }
export function reactionDe({ npc, m, fact, action, ctx = {}, V, humeur = 'neutre' }) {
  if (!V || !fact || !['franc', 'prudent', 'rumeur'].includes(action)) return null; // jamais sur un refus, une ignorance, une déformation
  const E = enjeuDe(fact), jour = ctx.day ?? 0, cle = (npc.id || npc.name) + ':' + fact.id;
  const R = (m.reactions ??= {}); // déjà réagi à ce fait un autre jour : on ne se répète pas ; le même jour, la même réponse
  if (R[fact.id] != null && R[fact.id] !== jour) return null;
  for (const [k, j] of Object.entries(R)) if (jour - j > 30) delete R[k]; // borne
  const K = caractere(npc, m, { role: V.role, ctx, m }), perso = K.objectifs.flatMap((o) => OBJECTIFS[o.id] || []);
  const enjeux = [...(ENJEUX[V.role] || ENJEUX.habitant), ...perso], touche = concerne(E, enjeux), tirage = stableNumber(cle + ':' + jour + ':reaction');
  if (humeur === 'mefiant') return null; // il garde ses sentiments pour lui devant une compagnie dont il se méfie (B03)
  let p = touche ? .55 : 0; if (humeur === 'familier') p += .15; if (V.chaleur === 'froid') p *= .6; if ((fact.hops || 0) >= 2) p *= .6; // loin, on s'émeut moins
  let x = null;
  if (touche && tirage < p) {
    const k = E.domaine + ':' + E.sens, T = K.traits, ton = T.prudent > .6 ? 'inquiet' : T.hardi > .6 || T.rancunier > .65 ? 'ferme' : 'neutre';
    const propre = PROPRES[V.role]?.[k];
    const L = PHRASES[k + (E.sous ? ':' + E.sous : '')] || PHRASES[k], liste = L ? (L[ton] || L.neutre || Object.values(L)[0]) : null;
    const choix = propre && (!liste || stableNumber(cle + ':propre') < .7) ? propre : liste ? liste[Math.floor(stableNumber(cle + ':p') * liste.length) % liste.length] : null;
    if (!choix) return null; x = reg(choix, V.registre);
  } else if (!touche && E && action === 'franc' && tirage < .08) x = reg(INDIFFERENCE, V.registre);
  if (!x) return null;
  R[fact.id] = jour;
  // Une nouvelle incertaine garde son incertitude : la réaction passe au conditionnel
  return action === 'rumeur' && x !== reg(INDIFFERENCE, V.registre) ? 'Si c’est vrai, ' + minusculeInitiale(x) : x;
}

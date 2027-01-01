// Actes sociaux dans la conversation : quels actes ont un enjeu ici (au plus quatre), qui parle, et ce qu'il en coûte.
// Les enjeux sont ceux que le moteur connaît déjà : une offre de mission (prix, délai), un fait refusé, un recours à
// l'autorité contre une bande, une accusation étayée par une étape de quête, un compromis entre commanditaires rivaux,
// un faux compte rendu. Les effets passent par le gestionnaire des missions, la politique, la mémoire et l'économie.
import { detailChance, orateurs, choixCompte, issue, reussi, etatSocial, noterMensonge, noterPromesse, bilanSocial, estimation, LIBELLES_SOCIAUX } from './social.js';
import { etatMissions, missionsActives, franchirEtape, etapeFaite, OUVERTES } from './missions.js';
import { appliquer, mondeMissions } from './dialogue-missions.js';
import { getMemory, profession, skillFor, revelerFait } from './dialogues.js';
import { etatPolitique, inscrire, entite } from './politique.js';
import { decouvertes, signaler } from './decouvertes.js';
import { progressionDe, effet } from './carrieres/jeu.js';
import { valeur } from './carrieres/moteur.js';
import { degre, libelleDegre, nomCompetence } from './competences-sociales.js';

const q = (s) => '« ' + s + ' »';
const AUTORITES = ['garde', 'notable'];
const LIBELLES_RUSE = { faux_compte: 'Prétendre que c’est fait', fait: 'Se dire envoyé par le bailli', offre: 'Se vanter d’exploits passés' }; // le joueur sait quel mensonge il fait
function contexte(flags, npc, ctx, monde) { const { m } = getMemory(flags.dialogues, npc, ctx); return { npc, role: profession(npc), m, ctx, monde, flags, skill: (t) => skillFor(npc, t) }; }
const offres = (flags) => etatMissions(flags).offres;
// Une tentative par enjeu et par PNJ : changer d'orateur, de jour ou reposer la question ne la renouvelle pas.
// Un échec ou un demi-succès se retente après REPRISE jours, plus difficilement ; une réussite clôt l'enjeu.
export const REPRISE = 7;
export const cleEnjeu = (npc, e) => npc.id + '|' + e.cible + ':' + (e.mission || e.fait || '') + (e.acte === 'engager' ? ':parole' : '') + (e.acte === 'mentir' && e.cible === 'fait' ? ':ruse' : '');
function tente(S, npc, e, jour) { const t = S.tentes[cleEnjeu(npc, e)]; if (!t) return { bloque: false, repris: 0 }; return { bloque: t.clos || jour - t.jour < REPRISE, repris: t.n }; }
function noterTentative(S, npc, e, jour, I) { const k = cleEnjeu(npc, e), t = (S.tentes[k] ??= { n: 0 }); t.n++; t.jour = jour; t.issue = I; if (reussi(I)) t.clos = true;
  const cles = Object.keys(S.tentes); if (cles.length > 300) for (const x of cles.slice(0, cles.length - 300)) if (S.tentes[x].clos || jour - S.tentes[x].jour > REPRISE) delete S.tentes[x]; }

// Les enjeux présents, du plus pressant au moins pressant
export function enjeux(flags, npc, ctx, monde, { mission = null } = {}) {
  const c = contexte(flags, npc, ctx, monde), O = offres(flags), out = [], d = c.m.dernier, S = etatSocial(flags);
  // Signaler ce que la compagnie a repéré (un camp d'abord) : pas de test, l'habitant l'apprend ; la garde surtout
  const pres = (d) => !Number.isFinite(monde?.x) || !Number.isFinite(d.gx) || Math.hypot(d.gx / 1000 - monde.x, d.gz / 1000 - monde.z) < 15;
  const sig = decouvertes(flags).filter((d) => ['camp', 'souterrain', 'faune'].includes(d.type) && !d.signale?.[ctx.placeId] && pres(d)).sort((a, b) => (b.type === 'camp') - (a.type === 'camp'))[0];
  if (sig && (sig.type !== 'camp' || AUTORITES.includes(c.role) || c.role === 'aubergiste')) out.push({ acte: 'signaler', cible: 'decouverte', cle: sig.cle, sur: true, court: sig.court });
  if (S.dettes[npc.id] > 0) out.push({ acte: 'rembourser', cible: 'dette', montant: S.dettes[npc.id], sur: true }); // payer ce qu'on doit : pas de test
  const o = mission && O[mission];
  if (o?.statut === 'proposee' && o.commanditaire.id === npc.id) {
    // Le prix (une tentative, par l'acte choisi) et la parole donnée ; se vanter d'exploits passe après (quatre actes au plus)
    const prix = o.demandes.social ? [] : [{ acte: 'marchander', cible: 'offre', mission: o.id }, { acte: 'persuader', cible: 'offre', mission: o.id }, { acte: 'intimider', cible: 'offre', mission: o.id }];
    out.push(...prix); if (!o.demandes.parole) out.push({ acte: 'engager', cible: 'offre', mission: o.id }); if (!o.demandes.social) out.push({ acte: 'mentir', cible: 'offre', mission: o.id, dit: 'Nous avons déjà détruit des bandes bien pires.' });
  }
  if (o?.statut === 'acceptee' && o.commanditaire.id === npc.id && ['traque_bande', 'butin_vole'].includes(o.modele) && !o.compteMenti) out.push({ acte: 'mentir', cible: 'faux_compte', mission: o.id, dit: 'C’est fait : la bande ne vous ennuiera plus.' });
  if (d && d.day === ctx.day && ['refus', 'prudent'].includes(d.action) && d.fact && c.m.knowledge.some((k) => k.id === d.fact)) {
    for (const a of ['persuader', 'rassurer', 'corrompre', 'intimider']) out.push({ acte: a, cible: 'fait', fait: d.fact });
    out.push({ acte: 'mentir', cible: 'fait', fait: d.fact, dit: 'Nous sommes envoyés par le bailli.' });
  }
  if (AUTORITES.includes(c.role)) for (const x of missionsActives(etatMissions(flags))) {
    if (x.modele === 'traque_bande' && !x.voie && !x.autoriteTentee) out.push({ acte: 'autorite', cible: 'patrouille', mission: x.id });
    if (x.modele === 'butin_vole' && etapeFaite(x, 'receleur') && !etapeFaite(x, 'rachat') && !x.accuse) out.push({ acte: 'accuser', cible: 'receleur', mission: x.id, preuve: true });
    const rivale = x.modele === 'butin_vole' && (x.rivales || []).map((id) => O[id]).find((r) => r && OUVERTES.has(r.statut) && r.commanditaire.id === npc.id);
    if (rivale && !x.compromis) out.push({ acte: 'compromis', cible: 'rivalite', mission: x.id, rivale: rivale.id });
  }
  // Au plus quatre, sans doublon d'acte (le plus pressant gagne)
  const vu = new Set(); return out.filter((e) => e.sur || !tente(S, npc, e, ctx.day).bloque).filter((e) => !vu.has(e.acte) && vu.add(e.acte)).slice(0, 4);
}
// Les choix à montrer : l'acte, le meilleur orateur et sa chance ; l'orateur choisi par le joueur s'il y en a un
export function choixSociaux(flags, npc, ctx, monde, party, { mission = null, orateur = null, equipement = {}, detail = false } = {}) {
  const c = contexte(flags, npc, ctx, monde), S = etatSocial(flags);
  if (S.rompus?.[npc.id] === ctx.day) return []; // rupture : plus d'acte social avec lui aujourd'hui
  return enjeux(flags, npc, ctx, monde, { mission }).map((e) => {
    const base = { ...e, id: e.acte + ':' + (e.mission || e.fait || '') };
    if (e.sur) return { ...base, id: e.acte + ':' + (e.cle || ''), label: e.acte === 'signaler' ? 'Signaler ' + e.court : 'Rembourser ' + e.montant + ' couronnes', orateur: 0, chance: 100, choix: false, mods: [] };
    const L = orateurs(party, e.acte, c, { ...equipement, repaire: !!(e.mission && offres(flags)[e.mission]?.repaire), preuve: e.preuve, somme: e.acte === 'corrompre' ? 15 : 0, repris: tente(S, npc, e, ctx.day).repris }), o = (orateur != null && L.find((x) => x.i === orateur)) || L[0];
    const lib = LIBELLES_RUSE[e.cible] && e.acte === 'mentir' ? LIBELLES_RUSE[e.cible] : LIBELLES_SOCIAUX[e.acte];
    return { ...base, competence: nomCompetence(e.acte), label: lib + (o ? ' — ' + o.nom + (nomCompetence(e.acte) ? ', ' + nomCompetence(e.acte).toLowerCase() : '') + ' (' + (detail ? o.chance + ' %' : estimation(o.chance)) + ')' : ''), orateur: o?.i ?? 0, chance: o?.chance ?? 5, estimation: estimation(o?.chance ?? 5), choix: choixCompte(L),
      mods: (o?.mods || []).filter((x) => x.v).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)) };
  });
}
// Les modificateurs principaux, en clair (mode détaillé)
export const detailMods = (mods, n = 4) => mods.slice(0, n).map((x) => x.lib + ' ' + (x.v > 0 ? '+' : '−') + Math.abs(x.v)).join(', ');

// Jouer un acte. Rend { text, issue } ; les effets sont appliqués (une fois chacun) par les gestionnaires concernés.
export function jouer(flags, npc, ctx, monde, e, { party = [], d100 = Math.floor(Math.random() * 100) + 1, jeu = {}, bourse = 0, equipement = {} } = {}) {
  const c = contexte(flags, npc, ctx, monde), ch = party[e.orateur] || party[0], S = etatSocial(flags), j = ctx.day, nom = npc.name;
  if (e.acte === 'signaler') { const d = decouvertes(flags).find((x) => x.cle === e.cle); if (!d || !signaler(flags, e.cle, ctx.placeId, j)) return { text: q('Vous me l’avez déjà dit.'), issue: 'echec', chance: 100, orateur: ch?.name || 'vous', bloque: true };
    const tr = missionsActives(etatMissions(flags)).find((o) => o.modele === 'traque_bande' && d.ref?.spot && o.objectif.spot === d.ref.spot); if (tr && d.exact) tr.repaire = j; // le repaire localisé : la garde saura où frapper
    appliquer(flags, [{ type: 'affinite', npc: npc.id, delta: AUTORITES.includes(c.role) ? .08 : .03, id: 'soc:' + npc.id + ':signale:' + e.cle }], jeu, ctx, npc);
    return { text: q(d.type === 'camp' ? (tr ? 'Vous savez où ils se terrent ? Voilà qui change tout.' : 'Merci. Je ferai passer le mot, on se tiendra sur nos gardes.') : d.type === 'souterrain' ? 'Sous ' + (d.lieuNom || 'ce lieu') + ' ? On s’en doutait un peu. Je n’irais pas y fourrer mon nez.' : 'Bon à savoir. Les chasseurs seront contents.'), issue: 'reussite', chance: 100, orateur: ch?.name || 'vous' }; }
  if (e.sur) { if (bourse < e.montant) return { text: q('Revenez quand vous aurez de quoi.'), issue: 'echec', chance: 100, orateur: ch?.name || 'vous' };
    S.dettes[npc.id] = 0; appliquer(flags, [{ type: 'or', montant: -e.montant, id: 'soc:' + npc.id + ':rembourse:' + j }, { type: 'affinite', npc: npc.id, delta: .2, id: 'soc:' + npc.id + ':rembourse:' + j + ':a' }], jeu, ctx, npc);
    return { text: q('Bon. Le compte est soldé. Je ne l’oublierai pas, mais le compte est soldé.'), issue: 'reussite', chance: 100, orateur: ch?.name || 'vous' }; }
  const T = tente(S, npc, e, j); if (T.bloque) return { text: q('Nous en avons déjà parlé.'), issue: 'echec', chance: 0, orateur: ch?.name || 'vous', bloque: true };
  const ch0 = detailChance(ch, e.acte, c, { ...equipement, repaire: !!(e.mission && offres(flags)[e.mission]?.repaire), arme: equipement.arme?.(ch), armure: equipement.armure?.(ch), preuve: e.preuve, somme: e.acte === 'corrompre' ? 15 : 0, repris: T.repris }).chance, I = issue(ch0, d100), ok = reussi(I), Dg = degre(ch0, d100);
  noterTentative(S, npc, e, j, I); let fait = null;
  const eff = [], aff = (d, k) => eff.push({ type: 'affinite', npc: npc.id, delta: d, id: 'soc:' + npc.id + ':' + k + ':' + j }), rep = (d, raison, k, niveau = 'village', ref = ctx.placeId) => eff.push({ type: 'reputation', niveau, ref, delta: d, raison, id: 'soc-rep:' + npc.id + ':' + k + ':' + j });
  let text = '';
  const O = offres(flags), o = e.mission ? O[e.mission] : null, qui = ch?.name || 'vous';
  // A. Sur une offre : le prix, la parole donnée
  if (e.cible === 'offre' && o?.statut === 'proposee') {
    if (e.acte === 'engager') { o.demandes.parole = I;
      if (ok || I === 'partielle') { const ech = j + Math.max(1, Math.ceil((o.echeance - j) * .7)); noterPromesse(S, { id: o.id + ':parole', npc: npc.id, nom, lieu: ctx.placeId, mission: o.id, echeance: ech, jour: j });
        if (ok) { o.avance = Math.max(o.avance, Math.round(o.prix * .3)); o.prix = Math.min(o.moyens, Math.round(o.prix * 1.1)); }
        text = ok ? 'Votre parole me suffit. Je vous avance ' + o.avance + ' couronnes, et je compte sur vous d’ici ' + (ech - j) + ' jours.' : 'Bon. Je retiens votre parole : d’ici ' + (ech - j) + ' jours.'; }
      else text = 'Des promesses, j’en entends tous les jours.';
    } else { o.demandes.social = I; const avant = o.prix;
      const k = { nette: 1.35, reussite: 1.2, partielle: 1.08, echec: 1 }[I] * (e.acte === 'intimider' && ok ? 1.1 : 1);
      if (e.acte === 'mentir') { if (ok) { o.prix = Math.min(o.moyens, Math.round(avant * 1.25)); noterMensonge(S, { id: o.id + ':competence', npc: npc.id, nom, lieu: ctx.placeId, jour: j, verif: { type: 'mission', mission: o.id } }); text = 'Vraiment ? Alors vous valez bien ' + o.prix + ' couronnes.'; } else { aff(-.3, 'mensonge'); text = 'Vous me prenez pour un idiot ? Le prix reste le même.'; } }
      else if (e.acte === 'intimider') { S.menaces[npc.id] = j;
        if (ok) { o.prix = Math.min(o.moyens, Math.round(avant * k)); aff(-.3, 'intimide'); rep(-.03, 'a menacé ' + nom, 'menace'); text = 'Bon, bon… ' + o.prix + ' couronnes. Pas la peine de le prendre sur ce ton.'; }
        else if (I === 'partielle') { aff(-.2, 'intimide'); text = 'Je ne me laisserai pas faire. Le prix reste ' + o.prix + ' couronnes.'; }
        else { aff(-.4, 'intimide'); o.statut = 'refusee'; o.fin = j; rep(c.role === 'garde' ? -.06 : -.03, 'a menacé ' + nom, 'menace'); text = 'Dehors ! Je trouverai quelqu’un d’autre, et tout le bourg saura comment vous traitez les gens.'; } }
      else { if (I !== 'echec') o.prix = Math.min(o.moyens, Math.round(avant * k)); if (e.acte === 'marchander' && I === 'nette') o.avance = Math.max(o.avance, Math.round(o.prix * .3)); if (I === 'echec') aff(-.05, 'marchande');
        text = o.prix > avant ? (I === 'partielle' ? 'Allons, un petit effort : ' : 'Vous savez parler. ') + o.prix + ' couronnes' + (o.avance ? ', dont ' + o.avance + ' d’avance' : '') + '.' : 'Non. ' + o.prix + ' couronnes, c’est mon dernier mot.'; }
    }
  }
  // B. Un fait refusé : on peut l'obtenir, sans rien inventer (c'est le fait que le PNJ sait)
  else if (e.cible === 'fait') {
    const somme = 15, f = c.m.knowledge.find((k) => k.id === e.fait);
    if (!f) text = 'De quoi parlez-vous ?';
    else if (e.acte === 'corrompre' && bourse < somme) text = 'Vous n’avez même pas de quoi.';
    else {
      if (e.acte === 'corrompre' && I !== 'echec') eff.push({ type: 'or', montant: -somme, id: 'soc:' + npc.id + ':pot:' + j });
      if (e.acte === 'intimider') { S.menaces[npc.id] = j; aff(ok ? -.3 : -.4, 'intimide'); if (!ok) rep(-.03, 'a menacé ' + nom, 'menace'); }
      if (e.acte === 'mentir' && ok) noterMensonge(S, { id: 'soc:' + npc.id + ':mandat:' + j, npc: npc.id, nom, lieu: ctx.placeId, jour: j, verif: { type: 'mandat' } });
      if (e.acte === 'mentir' && !ok) aff(-.3, 'mensonge');
      if (e.acte === 'corrompre' && I === 'echec') { aff(-.3, 'pot'); if (AUTORITES.includes(c.role)) rep(-.06, 'a tenté d’acheter ' + nom, 'pot'); }
      if (e.acte === 'rassurer' && ok) aff(.1, 'rassure');
      // Le fait repasse par le contrat de faits : même phrase, même provenance et même certitude qu'une réponse ordinaire ;
      // un secret ne sort en entier que sur une réussite nette, la menace peut faire déformer.
      const r = I === 'echec' ? null : revelerFait(flags.dialogues, npc, ctx, f.id, I, e.acte);
      if (r && r.action !== 'refus') { fait = r; text = ({ corrompre: 'Bon… entre nous, alors. ', intimider: 'D’accord, d’accord ! ', rassurer: 'Puisque vous le prenez ainsi… ' }[e.acte] || 'Soit. ') + (I === 'partielle' ? 'Je ne vous dirai pas tout. ' : '') + r.text.replace(/^« | »$/g, ''); }
      else text = e.acte === 'corrompre' ? 'Gardez votre argent. Pour qui me prenez-vous ?' : e.acte === 'intimider' ? 'Vos menaces ne me font pas peur.' : I === 'echec' ? 'Non. N’insistez pas.' : 'Cela, je le garde pour moi.';
    }
  }
  // C. Recours à l'autorité : la garde envoie une patrouille (simulation) ; la mission compte si la bande tombe
  else if (e.cible === 'patrouille' && o?.statut === 'acceptee') { o.autoriteTentee = I;
    if (I !== 'echec') { eff.push({ type: 'securite', action: 'patrouille', spot: o.objectif.spot, secteur: o.objectif.secteur, faction: o.objectif.faction, force: (I === 'partielle' ? 12 : 30) + (o.repaire ? 15 : 0), id: o.id + ':patrouille' }); o.voie = 'autorite'; o.partAutorite = I === 'partielle' ? .3 : .5; }
    text = I === 'echec' ? 'Nous n’avons pas d’hommes à perdre pour vos affaires.' : I === 'partielle' ? 'Je peux détacher quelques hommes, pas plus. Ne comptez pas sur eux pour tout faire.' : 'Vous avez raison. J’envoie une patrouille ; s’ils tombent, vous en aurez votre part.';
  }
  // D. Accusation étayée : la garde saisit le butin chez le receleur ; les brigands le sauront
  else if (e.cible === 'receleur' && o?.statut === 'acceptee') { o.accuse = I;
    if (ok) { franchirEtape(etatMissions(flags), o.id, 'rachat', j); o.voieRachat = 'autorite'; rep(-.1, 'a dénoncé le receleur des brigands', 'denonce', 'faction', 'brigands'); rep(.04, 'a fait saisir le butin des pillards', 'saisie');
      eff.push({ type: 'affinite', npc: o.commanditaire.id, delta: .15, id: o.id + ':rendu' }); aff(.1, 'denonce'); // la volée retrouve son bien ; la garde tient son receleur
      text = 'Le receleur ? Nous allons lui rendre visite. Le butin sera rendu à son propriétaire.'; }
    else text = I === 'partielle' ? 'Votre histoire se tient, mais il me faut plus. Revenez avec autre chose.' : 'Ce ne sont que des on-dit. Je n’arrête personne sur des on-dit.';
  }
  // E. Médiation entre commanditaires rivaux : la garde tolère le rachat, contre le nom du receleur
  else if (e.cible === 'rivalite' && o) { o.compromis = I;
    if (ok) { const r = O[e.rivale]; o.rivales = o.rivales.filter((x) => x !== e.rivale); if (r) r.rivales = r.rivales.filter((x) => x !== o.id); aff(.05, 'compromis'); text = 'Soit : rendez son bien à la marchande, mais donnez-moi le nom de ce receleur. Je m’occuperai de lui ensuite.'; }
    else text = I === 'partielle' ? 'Je fermerai les yeux une fois. Pas deux.' : 'Si vous payez ces chiens, ne remettez pas les pieds au corps de garde.';
    if (I === 'partielle') { const r = O[e.rivale]; o.rivales = o.rivales.filter((x) => x !== e.rivale); if (r) r.rivales = r.rivales.filter((x) => x !== o.id); aff(-.05, 'compromis'); }
  }
  // F. Faux compte rendu : le commanditaire paie s'il vous croit ; le monde le démentira peut-être
  else if (e.cible === 'faux_compte' && o?.statut === 'acceptee') { o.compteMenti = I;
    if (ok) { const du = o.prix - o.avance; eff.push({ type: 'or', montant: du, id: o.id + ':faux' }); o.statut = 'accomplie'; o.cru = true; o.fin = j; etatMissions(flags).payees[o.id] = j;
      noterMensonge(S, { id: o.id + ':faux', npc: npc.id, nom, lieu: ctx.placeId, jour: j, paye: du, verif: { type: 'bande_detruite', spot: o.objectif.spot } }); text = 'Enfin ! Voici ' + du + ' couronnes. Je savais que je pouvais compter sur vous.'; }
    else { aff(-.35, 'faux'); text = 'Vraiment ? On m’a dit tout autre chose. Revenez quand ce sera vrai.'; }
  }
  else text = 'Hm ?';
  // Les degrés extrêmes : une faveur de plus sur une réussite exceptionnelle (actes amicaux) ; un échec catastrophique
  // rompt la conversation pour la journée, et fait scandale si l'on a menacé, acheté ou trompé la garde ou un notable.
  if (Dg === 'exceptionnelle' && ['persuader', 'marchander', 'rassurer', 'engager', 'compromis'].includes(e.acte)) { aff(.05, 'faveur'); text += ' Revenez me voir quand vous voudrez.'; }
  if (Dg === 'catastrophe') { for (const k in S.rompus) if (S.rompus[k] < j) delete S.rompus[k]; S.rompus[npc.id] = j; aff(-.1, 'rupture');
    if (AUTORITES.includes(c.role) && ['intimider', 'corrompre', 'mentir'].includes(e.acte)) rep(-.05, 'a fait scandale chez ' + nom, 'scandale');
    text += ' Cette conversation est terminée.'; }
  appliquer(flags, eff, jeu, ctx, npc);
  return { text: q(text), issue: I, degre: Dg, degreLib: libelleDegre(Dg), competence: nomCompetence(e.acte), chance: ch0, orateur: qui, ...(fait ? { action: fait.action, fact: fait.fact, mapHint: fait.mapHint } : {}) };
}
// Une intention sociale tapée sans enjeu en cours : le moteur répond qu'il n'y a rien à obtenir (aucun jet, aucun fait).
// Une menace gratuite laisse tout de même un froid.
const SANS_ENJEU = {
  persuader: 'Me convaincre de quoi ? Je ne vois pas où vous voulez en venir.', marchander: 'Marchander quoi ? Je ne vous ai rien proposé.',
  intimider: 'Je ne vois pas ce que vous me voulez. Passez votre chemin.', mentir: 'Ah. Si vous le dites.', corrompre: 'Gardez votre argent : je n’ai rien à vous vendre.',
  rassurer: 'Je ne suis pas inquiet, merci.', engager: 'Promettre quoi ? Nous n’avons rien convenu.', accuser: 'Accuser qui, et de quoi ? Sans affaire ni preuve, je n’écoute pas.',
  autorite: 'Pour quoi faire ? Il n’y a rien que je puisse ordonner pour vous.',
};
export function sansEnjeu(flags, npc, ctx, acte, { jeu = {} } = {}) {
  if (acte === 'intimider') appliquer(flags, [{ type: 'affinite', npc: npc.id, delta: -.1, id: 'soc:' + npc.id + ':menace-gratuite:' + ctx.day }], jeu, ctx, npc);
  const rompu = etatSocial(flags).rompus?.[npc.id] === ctx.day; // la conversation a été rompue aujourd'hui
  return { action: 'refus', text: q(rompu ? 'Je n’ai plus rien à vous dire aujourd’hui.' : SANS_ENJEU[acte] || 'Hm ?'), acte, degre: null, sansEnjeu: true };
}
// Les suites qui mûrissent : mensonges démentis, promesses tenues ou trahies (appelé à chaque conversation)
export function suites(flags, monde, ctx, npc, jeu = {}) {
  const O = offres(flags), m2 = { ...monde, offre: (id) => O[id] };
  const eff = bilanSocial(flags, m2, ctx.day); appliquer(flags, eff, jeu, ctx, npc);
  return eff;
}
// Confidence possible ou ignorance réelle : un compagnon attentif (Initiative acquise, Observation) sent la différence
// entre un PNJ qui retient ce qu'il sait (on peut le convaincre) et un PNJ qui n'y a pas accès (inutile d'insister).
export function retenue(flags, npc, ctx, party) {
  const { m } = getMemory(flags.dialogues, npc, ctx), d = m.dernier; if (!d || d.day !== ctx.day) return null;
  const sait = d.fact && m.knowledge.some((k) => k.id === d.fact), retient = ['refus', 'prudent'].includes(d.action) && sait, ignore = d.action === 'ignorance';
  if (!retient && !ignore) return null;
  const b = (party || []).filter((ch) => ch && !ch.mort).map((ch) => ({ ch, v: valeur(progressionDe(ch), 'I') / 2 + effet(ch, 'perception') + effet(ch, 'recherche') / 2 })).sort((a, b) => b.v - a.v)[0];
  if (!b || b.v < 20) return null; // il faut un œil exercé (Observation, Recherche) ou une vive Initiative
  return { retient, qui: b.ch.name, texte: retient ? b.ch.name + ' (intuition) le sent : il en sait plus qu’il ne le dit.' : b.ch.name + ' (intuition) le croit : il n’en sait vraiment rien.' };
}

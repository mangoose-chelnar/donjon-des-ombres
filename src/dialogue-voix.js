// Voix des PNJ (B04) : comment un PNJ dit ce que le moteur a décidé, jamais quoi. Le fait, sa certitude, ses
// négations, ses repères et sa source viennent du moteur ; la voix ne choisit que le cadre (accueil, ouï-dire, refus,
// ignorance) et la formule d'adresse. Les dimensions se composent au lieu de se multiplier :
//   métier (13 profils, quelques particularités par métier) → vocabulaire de l'accueil et du refus ;
//   rang du PNJ et peuple → registre (soutenu, courant, familier) ;
//   peuple → quelques usages, pas chez tous (une voix par personne, tirée de son identifiant) ;
//   tempérament (personnalité de la mémoire de conversation) → chaleur ou froideur ;
//   mémoire (registre des relations, B03) → familiarité, reconnaissance, méfiance ;
//   rang de l'orateur → formule d'adresse seulement (aucune chance, aucun accès aux faits ne change).
// Un même PNJ garde sa voix d'une rencontre à l'autre (tirages stables sur son identifiant) et varie ses tournures
// (tirages sur le jour et la visite). Les enfants gardent leurs propres mots (dialogues.js).
import { stableNumber } from './dialogue-horizon.js';

// Début de phrase qu'on peut mettre en minuscule sans toucher à un nom propre
const MOTS_BAS = new Set('le la les l un une des du de d il ils elle elles on ce cet cette ces c aucun aucune tout tous toute toutes nous vous leur leurs son sa ses mon ma mes notre nos quelque quelques certains certaines plusieurs deux trois la plupart rien personne pas plus une voici voilà y en'.split(' '));
export function minusculeInitiale(t) { const m = String(t).match(/^([\p{L}]+)/u); return m && MOTS_BAS.has(m[1].toLowerCase()) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
const que = (s) => (/^[aeiouéèêh]/i.test(s) ? 'qu’' : 'que ') + s;
const sansPoint = (s) => String(s).replace(/[.!…]+$/, '');

export const REGISTRES = ['soutenu', 'courant', 'familier'];
// Le registre de base de chacun des 13 profils de savoir (dialogues.js, PROFILES)
export const REGISTRE_PROFIL = { notable: 'soutenu', erudit: 'soutenu', pretre: 'soutenu', marchand: 'courant', aubergiste: 'courant', artisan: 'courant', garde: 'courant', voyageur: 'courant', habitant: 'courant', batelier: 'familier', paysan: 'familier', forestier: 'familier', mendiant: 'familier' };
// Peuples présents (extensible : un peuple ajouté plus tard n'a qu'à déclarer ses usages ici) ; part : proportion des
// personnes de ce peuple qui en gardent les tournures, pour éviter la caricature ; registre : déplacement éventuel.
export const PEUPLES_VOIX = {
  humain: { part: 0, ouvertures: [] },
  nain: { part: .5, ouvertures: ['Bah ! ', 'Hm. '], accueil: { inconnu: ['Hm. Que me veut-on{adr} ?', { t: 'Parlez{adr}, j’ai de l’ouvrage.', si: 'travail' }], revu: [{ t: 'Encore vous{adr}. Parlez, j’ai de l’ouvrage.', si: 'travail' }, 'Encore vous{adr}. Parlez.'] } },
  halfelin: { part: .5, ouvertures: ['Ma foi, '], accueil: { inconnu: ['Bien le bonjour{adr} ! Que puis-je pour vous ?'], revu: ['Ah, vous revoilà{adr} ! Vous avez mangé, au moins ?'] } },
  elfe: { part: .6, registre: +1, ouvertures: [], accueil: { inconnu: ['Vous cherchez quelque chose, voyageur ?'], revu: ['Nos chemins se croisent encore. Parlez.'] } },
};
export const peupleVoix = (race) => (race === 'halfling' ? 'halfelin' : PEUPLES_VOIX[race] ? race : 'humain');

// Les 13 profils : accueil (premier contact, revu) et refus propres (toujours négatifs) ; le reste vient du registre
export const VOIX = {
  aubergiste: { inconnu: [{ t: 'Bienvenue{adr}. Que puis-je vous servir ?', si: 'travail' }, 'Entrez{adr}. Que puis-je pour vous ?'], revu: ['Ah, c’est vous{adr}. Que vous faut-il ?'], refus: [{ t: 'Ce qui se dit dans ma salle ne sort pas d’ici.', si: 'salle' }] },
  marchand: { inconnu: [{ t: 'Le bonjour{adr}. On cherche quelque chose ?', si: 'travail' }, { t: 'Approchez{adr}. Que puis-je pour vous ?', si: 'travail' }, 'Le bonjour{adr}. Que puis-je pour vous ?'], revu: [{ t: 'Vous revoilà{adr}. Les affaires vous ramènent ?', si: 'travail' }, 'Vous revoilà{adr}.'], refus: ['Cela ne se discute pas avec n’importe qui.'] },
  paysan: { inconnu: ['Le bonjour{adr}.', 'Vous voulez quoi{adr} ?'], revu: ['C’est encore vous{adr}. Qu’y a-t-il ?'], refus: ['Ça, j’en parle pas.'] },
  forestier: { inconnu: ['Que voulez-vous{adr} ?', 'Le bonjour{adr}. Qu’est-ce qui vous amène ?'], revu: ['Encore vous{adr}. Qu’est-ce qui vous amène ?'], refus: ['Je ne parle pas de ces choses-là.'] },
  artisan: { inconnu: [{ t: 'Bonjour{adr}. Faites vite, l’ouvrage n’attend pas.', si: 'travail' }, 'Bonjour{adr}. Que puis-je pour vous ?'], revu: ['Je vous reconnais{adr}. Que vous faut-il ?'], refus: ['Je préfère ne pas en parler.'] },
  garde: { inconnu: [{ t: 'Halte{adr}. Que voulez-vous ?', si: 'travail' }, 'Oui{adr} ? Parlez.'], revu: ['Vous encore{adr}. Qu’y a-t-il ?'], refus: ['Je n’ai pas à vous répondre là-dessus.'] },
  pretre: { inconnu: ['Que Sigmar vous garde{adr}. Que puis-je pour vous ?'], revu: ['Sigmar vous ramène{adr}. Parlez.'], refus: ['Cela ne me regarde pas de le dire.'] },
  batelier: { inconnu: ['Salut{adr}. Vous voulez quoi ?'], revu: ['Tiens, vous revoilà{adr}.'], refus: ['Ça se raconte pas au premier venu.'] },
  voyageur: { inconnu: ['Bonjour{adr}. Que puis-je pour vous ?', 'Salut à vous{adr}. Qu’y a-t-il ?'], revu: ['Nos routes se recroisent{adr}.'], refus: ['Je préfère ne pas en dire plus.'] },
  notable: { inconnu: ['Je vous écoute{adr}. Soyez bref.', 'Bien le bonjour{adr}. Que désirez-vous ?'], revu: ['Je vous reconnais{adr}. Que désirez-vous ?'], refus: [{ t: 'Ce ne sont pas des affaires dont on parle en public.', si: 'secret' }, 'Je ne vous en dirai pas davantage.'] },
  erudit: { inconnu: ['Bonjour{adr}. En quoi puis-je vous éclairer ?'], revu: ['Vous revenez avec des questions{adr} ?'], refus: ['Je ne m’avancerai pas sur ce sujet.'] },
  mendiant: { inconnu: [{ t: 'Une petite pièce{adr} ? Bon. Que voulez-vous ?', si: 'travail' }, 'Bonjour{adr}. Qu’est-ce qu’on peut pour vous, nous autres ?'], revu: ['C’est vous{adr} ! Vous revenez voir le vieux ?'], refus: ['Ça, je le garde pour moi. N’insistez pas.'] },
  habitant: { inconnu: ['Bien le bonjour{adr}. Que puis-je pour vous ?'], revu: ['Je vous reconnais{adr}. Que cherchez-vous aujourd’hui ?'], refus: ['Je préfère ne pas en parler.'] },
};
// Quelques particularités de métier (clés de METIERS) : une tournure d'accueil de plus, rien d'autre.
// Une formule qui évoque un lieu, une activité ou une situation porte une condition `si` : elle ne sert que si le contexte
// du moteur la justifie (travail : le PNJ est à son poste ; salle : l'aubergiste, à son poste, tient le fait de ceux qui passent chez lui ;
// secret : le fait est confidentiel). Sinon, la voix prend une formule neutre de son profil ou de son registre.
export const PARTICULARITES = {
  forgeron: [{ t: 'Parlez{adr}, le fer n’attend pas.', si: 'travail' }], armurier: [{ t: 'Bonjour{adr}. Une lame, une maille ?', si: 'travail' }], meunier: ['Que voulez-vous au meunier{adr} ?'],
  boutiquier: [{ t: 'Vous cherchez quelque chose{adr} ?', si: 'travail' }], colporteur: [{ t: 'Approchez{adr}, approchez !', si: 'travail' }], changeur: [{ t: 'Vos pièces, ou vos questions{adr} ?', si: 'travail' }],
  cuisinier: [{ t: 'Faites vite{adr}, la cuisine n’attend pas.', si: 'travail' }], serveuse: [{ t: 'Je vous sers quoi{adr} ?', si: 'travail' }], bourgmestre: [{ t: 'Soyez brefs{adr} : les affaires de la ville n’attendent pas.', si: 'travail' }],
  bailli: ['Je vous écoute{adr}. Au fait.'], sergent: [{ t: 'Au rapport{adr}. Que voulez-vous ?', si: 'travail' }], herboriste: [{ t: 'Que cherchez-vous{adr} ? Une herbe, un remède ?', si: 'travail' }],
  fossoyeur: [{ t: 'Pas pour moi, j’espère{adr} ?', si: 'travail' }], berger: ['Le bonjour{adr}. Que voulez-vous au berger ?'], apprenti: ['Oui{adr} ? Je peux vous aider, je crois.'],
};
// Ce qui dépend du registre : cadres des réponses (le fait est repris tel quel), ignorance, refus générique. Un ouï-dire
// garde toujours sa marque de doute et sa réserve (« pas certain », « rien n'est sûr ») : le contrôle `sensGarde` les compte.
export const CADRES = {
  soutenu: { rumeur: ['Il se dit {f} Rien n’est certain.', 'On raconte {f} Rien n’est sûr.'], prudent: ['{F}', 'Je puis vous dire ceci : {F}'], ignorance: ['Je ne sais rien de sûr à ce propos.'], refus: ['Je préfère ne pas m’étendre sur ce sujet.'] },
  courant: { rumeur: ['On m’a dit {f} Je n’en suis pas certain.', '{Fs}, à ce qu’on raconte. Je n’en suis pas sûr.'], prudent: ['{F}'], ignorance: ['Je n’en sais rien de sûr.'], refus: ['Je préfère ne pas en parler.'] },
  familier: { rumeur: ['J’ai entendu dire {f} J’en mettrais pas ma main au feu.', 'Paraît {f} Mais j’y étais pas.'], prudent: ['{F}', '{F} C’est ce que je sais.'], ignorance: ['J’en sais rien de sûr, moi.', 'Je n’en sais rien de sûr.'], refus: ['Ça, je préfère pas en parler.'] },
};
// Adresse selon le rang de l'orateur et le registre du PNJ (la politesse, pas l'accès)
const ADRESSE = {
  noble: { soutenu: ['Messire', 'Madame'], courant: ['Messire', 'Madame'], familier: ['mon bon seigneur', 'ma bonne dame'] },
  bourgeois: { soutenu: ['Maître', 'Maîtresse'], courant: ['Maître', 'Maîtresse'], familier: ['maître', 'maîtresse'] },
  peuple: { soutenu: null, courant: null, familier: ['l’ami', 'l’amie'] },
  marginal: { soutenu: null, courant: null, familier: ['l’ami', 'l’amie'] },
};

const tirer = (L, cle) => L[Math.floor(stableNumber(cle) * L.length) % L.length];
// Le contexte établi par le moteur qui autorise une formule située
export const CONDITIONS = {
  travail: (c) => !!c.auTravail,
  // une confidence de la salle : l'aubergiste est à son poste et tient le fait de seconde main, par ceux qui passent chez lui
  salle: (c) => !!c.auTravail && !!c.fact && (c.fact.hops || 0) > 0 && /salle|auberge|client|voyageur|raconte|relais/i.test(c.fact.source || ''),
  secret: (c) => (c.fact?.secret ?? 0) >= .5,
};
export const texteDe = (x) => (typeof x === 'string' ? x : x.t);
export const permise = (x, c = {}) => typeof x === 'string' || !!CONDITIONS[x.si]?.(c);
const choisir = (L, cle, c) => { const P = L.filter((x) => permise(x, c)); return P.length ? texteDe(tirer(P, cle)) : null; };
// À son poste : le PNJ travaille (activité du moment), il n'est ni chez lui, ni à table, ni au lit, ni à l'office
const HORS_POSTE = /dort|rentr|chez (lui|elle|soi)|d[iî]ne|soupe|mange|office|prie|enferm|ne se montre|repos|flâne|promène|se couche/i;
export const auTravail = (npc) => !!npc?.doing && !HORS_POSTE.test(npc.doing);
// L'identité de voix d'une personne : stable (son identifiant), composée de son métier, de son rang, de son peuple et de son tempérament
export function identiteVoix(npc, role, m = {}) {
  const id = npc?.id || npc?.name || '?', peuple = peupleVoix(npc?.race), P = PEUPLES_VOIX[peuple], rang = npc?.foyer?.rang || npc?.rang || null;
  let r = REGISTRES.indexOf(REGISTRE_PROFIL[role] || 'courant');
  if (rang === 'noble') r = 0; else if (rang === 'marginal') r = 2;
  const culture = P.part > 0 && stableNumber(id + ':voix-peuple') < P.part; // pas tous : une voix par personne
  if (culture && P.registre) r = Math.max(0, r - P.registre);
  const s = m?.personality?.social ?? .5;
  return { id, role: VOIX[role] ? role : 'habitant', fonction: npc?.fonction || null, peuple, culture, registre: REGISTRES[r], chaleur: s > .62 ? 'chaleureux' : s < .38 ? 'froid' : 'neutre' };
}
// La relation vue par la voix (B03) : familiarité, méfiance ; rien de chiffré n'est dit
export function humeurDe(rel, dims) {
  if (!rel || !dims) return 'neutre';
  if (dims.rancune >= .25 || dims.confiance <= -.25 || dims.affinite <= -.25) return 'mefiant';
  if (dims.affinite >= .3 || dims.gratitude >= .3) return 'familier';
  return 'neutre';
}
export function adresse(V, orateur, humeur = 'neutre') {
  if (humeur === 'familier' && V.registre !== 'soutenu') return orateur?.femme ? 'mon amie' : 'mon ami';
  if (humeur === 'mefiant') return null; // la méfiance se passe de politesses
  const A = ADRESSE[orateur?.rang || 'peuple']?.[V.registre]; return A ? A[orateur?.femme ? 1 : 0] : null;
}
const adr = (t, a) => t.replace('{adr}', a ? ', ' + a : '');

const CHALEUR = { soutenu: ['Je suis heureux de vous recevoir.', 'Prenez votre temps.'], courant: ['Ça fait plaisir de voir du monde.', 'Prenez votre temps.'], familier: ['Ça fait plaisir, un peu de visite.', 'Allez, parlez donc.'] };
// L'accueil : profil, particularité de métier, usage du peuple, tempérament et mémoire
export function accueilVoix(V, { revu = false, humeur = 'neutre', orateur = null, jour = 0, visite = 0, contexte = {} } = {}) {
  const A = adresse(V, orateur, humeur), k = V.id + ':accueil:' + jour + ':' + visite;
  if (humeur === 'mefiant') return adr(tirer(revu ? ['Encore vous{adr}. Que voulez-vous ?', 'Vous{adr}. Faites vite.'] : ['Que voulez-vous{adr} ?'], k), A);
  let L = [...(VOIX[V.role][revu ? 'revu' : 'inconnu'])];
  if (!revu && V.fonction && PARTICULARITES[V.fonction]) L.push(...PARTICULARITES[V.fonction]);
  const P = PEUPLES_VOIX[V.peuple]; if (V.culture && P.accueil) L = [...L, ...P.accueil[revu ? 'revu' : 'inconnu']];
  let t = adr(choisir(L, k, contexte) || 'Bonjour{adr}. Que puis-je pour vous ?', A);
  // Le tempérament : un froid s'en tient à sa première phrase ; un chaleureux ajoute un mot aimable (sans rien promettre)
  if (V.chaleur === 'froid') t = t.match(/^[^.!?]*[.!?]/)?.[0] || t;
  if (V.chaleur === 'chaleureux') t += ' ' + tirer(CHALEUR[V.registre], k + ':ch');
  if (humeur === 'familier' && revu) t = 'Ah, content de vous revoir. ' + t;
  return t;
}
// Le cadre d'une réponse qui porte un fait : le texte du fait est repris tel quel, avec sa certitude
export function cadreVoix(V, action, fact, { jour = 0, n = 0, humeur = 'neutre', contexte = {} } = {}) {
  const C = CADRES[V.registre], k = V.id + ':' + action + ':' + fact?.id + ':' + jour + ':' + n, court = fact?.short || '', bas = minusculeInitiale(court);
  const remplir = (t) => t.replace('{f}', que(bas)).replace('{Fs}', sansPoint(court)).replace('{F}', court);
  const ouvre = (t) => { const P = PEUPLES_VOIX[V.peuple]; if (!V.culture || !P.ouvertures.length || stableNumber(k + ':ouv') > .4) return t; const o = tirer(P.ouvertures, k + ':o'); return o.endsWith(', ') ? o + minusculeInitiale(t) : o + t; };
  if (action === 'rumeur') return ouvre(remplir(tirer(C.rumeur, k)));
  if (action === 'prudent') return humeur === 'mefiant' ? court : ouvre(remplir(tirer(C.prudent, k)));
  if (action === 'refus') { const propre = humeur !== 'mefiant' && V.chaleur !== 'froid' && stableNumber(k + ':r') < .5 ? choisir(VOIX[V.role].refus, k, { ...contexte, fact }) : null; return propre || tirer(C.refus, k); } // le refus du métier seulement si le contexte le justifie
  if (action === 'franc') return ouvre(fact.detail);
  return null; // déformé : la phrase du moteur (sa propre tournure de doute)
}
export const ignoranceVoix = (V, k) => tirer(CADRES[V.registre].ignorance, V.id + ':ign:' + k);

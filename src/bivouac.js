// Bivouac. Module pur. Le bivouac est un savoir-faire de la compagnie (il survit aux départs et aux recrues) : elle gagne
// de l'expérience en campant vraiment, monte en rang, et possède un deck de cartes. Chaque nuit : le terrain donne la
// qualité du site, chacun a sa tâche, on tire des cartes et on en garde une. Tout bonus s'efface au bivouac suivant.
const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
export const RANGS = [{ xp: 0, nom: 'Bleus', dit: 'Trois cartes tirées, une gardée.' }, { xp: 30, nom: 'Routiers', dit: 'Feu discret : la nuit est moins risquée.' }, { xp: 90, nom: 'Coureurs des bois', dit: 'Quatre cartes tirées ; la pluie ne gâte plus le repos.' }, { xp: 200, nom: 'Vétérans', dit: 'Deux tours de guet : une attaque ne surprend plus.' }, { xp: 400, nom: 'Vieille compagnie', dit: 'Une carte peut être mise de côté pour la nuit suivante.' }];
export const rangDe = (xp) => { let r = 0; for (let i = 0; i < RANGS.length; i++) if (xp >= RANGS[i].xp) r = i; return r; };
// Les tâches du soir. Chaque compagnon en tient une ; par défaut celle de son métier, et elle ne change que si on le veut.
export const TACHES = { guet: { nom: 'Guet', dit: 'Moins de risques, et l’on n’est pas surpris.' }, cuisine: { nom: 'Feu et cuisine', dit: 'Chacun récupère une Blessure de plus.' }, soins: { nom: 'Soins', dit: 'Les blessures se referment plus vite.' }, entretien: { nom: 'Entretien des armes', dit: 'Premier coup du lendemain plus rude.' }, fourrage: { nom: 'Fourrage', dit: 'Une chance de trouver de quoi manger.' }, etude: { nom: 'Étude', dit: 'Un peu d’expérience pour celui qui étudie.' } };
const TACHE_DE = { soldat: 'guet', brisefer: 'entretien', pretresse: 'soins', sorcier: 'etude', forestier: 'fourrage', filou: 'guet', lettre: 'etude' };
export const tacheParDefaut = (c, i = 0) => TACHE_DE[c?.cls] || ['guet', 'cuisine', 'entretien', 'fourrage'][i % 4];
// Le deck. cout : ce que la carte demande (ration, feu visible = risque) ; exige : ce qu'il faut pour l'avoir en main ;
// effet : bonus pour la journée du lendemain. source : d'où elle vient (base, rang, classe d'un compagnon, découverte).
export const CARTES = {
  ragout: { nom: 'Ragoût du soir', texte: 'Un vrai repas chaud. Chacun récupère deux Blessures de plus.', cout: { ration: 1 }, effet: { soin: 2 }, source: 'base' },
  veillee: { nom: 'Veillée d’armes', texte: 'On répète les passes d’armes. +5 pour toucher demain.', effet: { toucher: 5 }, cout: { sommeil: 1 }, source: 'base' },
  aube: { nom: 'Départ avant l’aube', texte: 'On lève le camp tôt : deux heures gagnées.', effet: { marche: 2 }, source: 'base' },
  feu_eteint: { nom: 'Feu éteint', texte: 'Ni feu ni bruit. Aucun bonus, mais presque aucun risque.', effet: { discret: 0.75 }, source: 'base' },
  histoires: { nom: 'Histoires au coin du feu', texte: 'On se raconte la route. Le bivouac rapporte davantage d’expérience.', effet: { xp: 4 }, cout: { feu: 1 }, source: 'base' },
  affutage: { nom: 'Affûtage', texte: 'Lames et pointes refaites. +1 aux dégâts du premier coup de chacun.', effet: { degats: 1 }, source: 'base' },
  grand_feu: { nom: 'Grand feu', texte: 'Un feu clair : on dort chaud, la fatigue s’efface. Mais on le voit de loin.', effet: { repos: 1 }, cout: { feu: 2 }, source: 'rang', rang: 1 },
  pistes: { nom: 'Pistes relevées', texte: 'On lit le terrain alentour : un lieu des environs est repéré.', effet: { piste: 1 }, source: 'classe', classe: 'forestier' },
  collets: { nom: 'Collets posés', texte: 'Du gibier au matin : une ration, si la chance s’en mêle.', effet: { ration: 0.7 }, source: 'classe', classe: 'forestier' },
  priere: { nom: 'Prière à Sigmar', texte: 'Les blessures légères se referment dans la nuit.', effet: { panser: 1 }, source: 'classe', classe: 'pretresse' },
  runes: { nom: 'Veille du brise-fer', texte: 'Le nain ne dort que d’un œil. Aucune surprise possible cette nuit.', effet: { garde: 1 }, source: 'classe', classe: 'brisefer' },
  grimoire: { nom: 'Étude du grimoire', texte: 'Le sorcier étudie : sa réserve de magie est pleine au matin, et il gagne en savoir.', effet: { magie: 1, etude: 6 }, cout: { sommeil: 1 }, source: 'classe', classe: 'sorcier' },
  tours: { nom: 'Tours de garde serrés', texte: 'Relèves courtes, tous dorment un peu moins mais bien. +5 pour toucher, aucune surprise.', effet: { toucher: 5, garde: 1 }, source: 'rang', rang: 3 },
  festin: { nom: 'Festin de route', texte: 'On mange comme à la ville : trois Blessures de plus, fatigue effacée.', cout: { ration: 2, feu: 1 }, effet: { soin: 3, repos: 1 }, source: 'rang', rang: 2 },
  abri: { nom: 'Abri de branchages', texte: 'Une hutte montée à la hâte : la pluie et le froid ne comptent plus.', effet: { abri: 1 }, source: 'rang', rang: 2 },
  cache: { nom: 'Camp dissimulé', texte: 'Appris d’un braconnier. Le camp ne se voit pas à dix pas, et l’on n’y est jamais surpris.', effet: { discret: 0.5, garde: 1 }, source: 'decouverte' },
  tisane: { nom: 'Tisane des bois', texte: 'Recette d’une herboriste. Une Blessure de plus pour chacun, et la fatigue s’efface.', effet: { soin: 1, repos: 1 }, source: 'decouverte' },
  /* --- Voyage : une carte, un bonus pour la journée du lendemain (jamais cumulé avec une autre ; plafonds dans deplacement.js) */
  pas_cadence: { nom: 'Pas cadencé', texte: 'Le soldat règle le pas de tous. Demain, la route fatigue moins.', effet: { voyage: { endurance: 0.15 } }, source: 'classe', classe: 'soldat' },
  marche_forcee: { nom: 'Marche forcée', texte: 'On partira d’un pas vif et on le tiendra : la compagnie va plus vite demain.', effet: { voyage: { vitesse: 0.1 } }, cout: { sommeil: 1 }, source: 'rang', rang: 2 },
  charges: { nom: 'Charges réparties', texte: 'On refait les sacs : chacun porte ce qu’il peut, et un peu mieux.', effet: { voyage: { charge: 0.15 } }, source: 'base' },
  grasse_matinee: { nom: 'Lever tard', texte: 'On laisse le soleil monter. La nuit repose davantage, mais la journée commence tard.', effet: { recuperation: 12, marche: -1 }, source: 'base' },
  itineraire: { nom: 'Itinéraire reconnu', texte: 'Le forestier a repéré les passages : bois et collines se traversent mieux demain.', effet: { voyage: { terrains: { foret_claire: 0.15, foret_dense: 0.25, collines: 0.15, pierrier: 0.2 } } }, source: 'classe', classe: 'forestier' },
  pas_nain: { nom: 'Pas des montagnes', texte: 'Le nain mène la marche : lent, régulier, sans une halte de trop. La route fatigue moins, la montagne aussi.', effet: { voyage: { endurance: 0.12, terrains: { montagne: 0.25, pierrier: 0.25 } } }, source: 'classe', classe: 'brisefer' },
  passes_marais: { nom: 'Passes du marais', texte: 'Appris d’un tourbier : où poser le pied, où ne pas le poser.', effet: { voyage: { terrains: { marais: 0.3 } } }, source: 'decouverte' },
  raquettes: { nom: 'Trace dans la neige', texte: 'Appris d’un charbonnier des hauts : on ouvre la trace à tour de rôle.', effet: { voyage: { terrains: { neige: 0.3 } } }, source: 'decouverte' },
  onguent: { nom: 'Onguent des marcheurs', texte: 'Recette d’un colporteur : pieds graissés, courroies refaites. La nuit repose davantage.', effet: { recuperation: 10 }, source: 'decouverte' },
  /* matériel de bivouac (nuit.js : MATERIEL_BIVOUAC) : chacun ouvre une carte à qui le possède */
  camp_dresse: { nom: 'Camp dressé', texte: 'Tentes tendues, rigoles creusées : on dort comme sous un toit.', effet: { recuperation: 8 }, source: 'objet', objet: 'tente' },
  veillee_chaude: { nom: 'Veillée sous la laine', texte: 'Roulés dans les couvertures, au plus près des braises.', effet: { recuperation: 5, repos: 1 }, source: 'objet', objet: 'couvertures' },
  fil_tendu: { nom: 'Fil tendu', texte: 'Les clochettes posées avec soin, loin du feu : nul n’approche sans bruit.', effet: { garde: 1, discret: 0.75 }, source: 'objet', objet: 'clochettes' },
  bat: { nom: 'Bâts et courroies', texte: 'Avec de bonnes sangles, la charge se porte mieux.', effet: { voyage: { charge: 0.25 } }, source: 'objet', objet: 'sangles' },
  pansage: { nom: 'Bêtes bouchonnées', texte: 'On étrille, on vérifie les fers et les sangles. Demain, la route pèse moins à tout le monde.', effet: { voyage: { endurance: 0.1 }, recuperation: 6 }, source: 'objet', objet: 'monture' },
  bat_equilibre: { nom: 'Bâts équilibrés', texte: 'La charge est refaite bête par bête : elles portent davantage.', effet: { voyage: { charge: 0.2 } }, source: 'objet', objet: 'bete_de_bat' },
  chants: { nom: 'Vieux chants de marche', texte: 'Appris d’un routier. La compagnie repart d’un bon pas : deux heures gagnées, +3 pour toucher.', effet: { marche: 2, toucher: 3 }, source: 'decouverte' },
};
export const REGLES_BIVOUAC = { risqueBase: 0.12, risqueHostile: 0.3, feu: 0.08, guet: 0.5, discretRang: 0.7, xpNuit: 3, xpDure: 3, xpAttaque: 6, fatigueMax: 3, malusFatigue: 0, /* le malus de fatigue vient désormais de l'état de chacun (fatigue.js) : une seule source */ heures: 8 };
export const creerBivouac = () => ({ xp: 0, cartes: Object.keys(CARTES).filter((k) => CARTES[k].source === 'base'), taches: {}, fatigue: 0, jour: null, gardee: null, nuits: 0 });

// La qualité du site, de 0 (mauvais) à 4 (excellent). t : { abri, eau, bois, hostile, pluie, froid, souterrain, route }
export function qualiteSite(t = {}, rang = 0) { let q = 2; const notes = []; if (t.abri) { q++; notes.push('à l’abri'); } if (t.eau) { q += 0.5; notes.push('de l’eau'); } if (t.campeur) { q += 0.5; notes.push('camp bien monté'); } if (t.bois) { q += 0.5; notes.push('du bois'); } if (t.pluie && rang < 2) { q -= 1; notes.push('sous la pluie'); } if (t.froid) { q -= 0.5; notes.push('dans le froid'); } if (t.hostile) { q -= 1; notes.push('en terre hostile'); } if (t.souterrain) { q -= 0.5; notes.push('sous terre'); } if (t.route) notes.push('près de la route');
  return { note: Math.max(0, Math.min(4, Math.round(q))), dit: ['Mauvais endroit', 'Endroit médiocre', 'Endroit correct', 'Bon endroit', 'Excellent endroit'][Math.max(0, Math.min(4, Math.round(q)))], notes }; }

// Les cartes que la compagnie peut tirer ce soir : celles qu'elle possède, celles de son rang, celles de ses compagnons
// possede(objet) : la compagnie a-t-elle cet objet (cartes d'équipement)
export function deckDe(B, compagnie = [], possede = null) { const r = rangDe(B.xp), cls = new Set(compagnie.filter((c) => c && !c.mort).map((c) => c.cls)), ouvre = new Set(compagnie.filter((c) => c && !c.mort).flatMap((c) => c.ouvre || [])); /* ouvre : cartes qu'un savoir-faire acquis donne (competences-terrain.js) */ return Object.keys(CARTES).filter((k) => { const c = CARTES[k]; return c.source === 'base' ? true : c.source === 'rang' ? r >= c.rang : c.source === 'classe' ? cls.has(c.classe) || ouvre.has(k) : c.source === 'objet' ? !!possede?.(c.objet) : B.cartes.includes(k); }); }
// La main du soir : tirée au sort dans le deck (trois cartes, quatre à partir du rang 3), plus la carte mise de côté
export function tirer(B, compagnie, graine, possede = null) { const deck = deckDe(B, compagnie, possede), n = Math.min(deck.length, rangDe(B.xp) >= 2 ? 4 : 3), ordre = deck.map((k) => [hsh(String(graine) + k, 7), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), main = ordre.slice(0, n); if (B.gardee && deck.includes(B.gardee) && !main.includes(B.gardee)) main.push(B.gardee); return main; }
export function jouable(k, ressources = {}) { const c = CARTES[k]?.cout || {}; return (ressources.rations ?? 0) >= 1 + (c.ration || 0) ? null : (c.ration ? 'il faut des rations en plus' : null); }

// La nuit. B : le bivouac de la compagnie ; carte : celle qu'on garde (ou null) ; ctx : { compagnie, terrain, menace (0 à 1,
// ce qui rôde vraiment), rations, graine }. Rend ce qui s'est passé ; modifie B (expérience, fatigue, bonus du jour).
export function nuit(B, carte, ctx = {}) { const R = REGLES_BIVOUAC, C = CARTES[carte] || { effet: {}, cout: {} }, e = C.effet || {}, co = C.cout || {}, cie = (ctx.compagnie || []).filter((c) => c && !c.mort), r0 = rangDe(B.xp), site = qualiteSite({ ...ctx.terrain, campeur: (ctx.compagnie || []).some((c) => c && !c.mort && c.camp) && !ctx.terrain?.habite, pluie: ctx.terrain?.pluie && !e.abri, froid: ctx.terrain?.froid && !e.abri }, r0);
  const taches = cie.map((c, i) => B.taches[c.name] || tacheParDefaut(c, i)), n = (t) => taches.filter((x) => x === t).length, qui = (t, k) => cie.some((c, i) => taches[i] === t && c[k]) /* compétences de terrain (competences-terrain.js) */, nourri = (ctx.rations ?? 0) >= 1, rations = nourri ? 1 + (co.ration || 0) : 0;
  let risque = (R.risqueBase + (ctx.terrain?.hostile ? R.risqueHostile : 0)) * (0.4 + (ctx.menace ?? 0.5) * 1.2) + (co.feu || 0) * R.feu; if (n('guet')) risque *= R.guet; if (qui('guet', 'danger')) risque *= 0.8; /* Sens du danger au guet */ if (r0 >= 1) risque *= R.discretRang; if (e.discret) risque *= 1 - e.discret; if (ctx.terrain?.abri) risque *= 0.7; if (ctx.terrain?.habite) risque *= 0.25; /* en lieu habité, le guet du bourg veille aussi */ risque = ctx.menace === 0 ? 0 : Math.max(0, Math.min(0.9, risque)); /* rien ne rôde : rien n'arrive */
  const attaque = hsh(String(ctx.graine) + 'attaque', 3) < risque, surpris = attaque && !(n('guet') || e.garde || r0 >= 3);
  const soin = (cie.some((c) => c.abri) && !ctx.terrain?.habite && !ctx.terrain?.souterrain ? 1 : 0) /* Abri amélioré */ + (nourri ? 1 : 0) + (site.note >= 3 ? 1 : 0) + (n('cuisine') && nourri ? 1 : 0) + (e.soin || 0) - (attaque ? 1 : 0) - (surpris ? 1 : 0), heures = R.heures - (e.marche || 0) + (attaque ? 1 : 0);
  const mauvaise = !nourri || site.note <= 1 || surpris || (co.sommeil && site.note <= 2); B.fatigue = e.repos ? 0 : mauvaise ? Math.min(R.fatigueMax, B.fatigue + 1) : Math.max(0, B.fatigue - 1);
  const xp = ctx.terrain?.habite ? 0 : R.xpNuit + (site.note <= 1 || ctx.terrain?.hostile || ctx.terrain?.pluie ? R.xpDure : 0) + (attaque ? R.xpAttaque : 0) + (e.xp || 0); B.xp += xp; B.nuits++; const r1 = rangDe(B.xp);
  const ration = (n('fourrage') && hsh(String(ctx.graine) + 'fourrage', 4) < 0.35 + (ctx.terrain?.bois ? 0.2 : 0) + (qui('fourrage', 'cueille') ? 0.15 : 0) ? 1 : 0) + (e.ration && hsh(String(ctx.graine) + 'collets', 5) < e.ration ? 1 : 0);
  B.jour = { voyage: e.voyage || null, carte: carte || null, toucher: (e.toucher || 0) + (B.fatigue >= 2 ? R.malusFatigue : 0), degats: (e.degats || 0) + (n('entretien') ? 1 : 0), premierCoup: {}, fin: ctx.maintenant != null ? ctx.maintenant + heures * 60 + 16 * 60 : null }; if (B.gardee === carte) B.gardee = null; /* le bonus vaut pour la journée qui suit */
  return { site, taches, carte: carte || null, rationsMangees: rations, rationsTrouvees: ration, soin: Math.max(0, soin), panser: !!e.panser || n('soins') > 0, magie: !!e.magie, etude: (e.etude || 0) + n('etude') * 2, etudiants: cie.filter((c, i) => taches[i] === 'etude').map((c) => c.name), piste: !!e.piste, heures, risque: +risque.toFixed(2), attaque, surpris, xp, rang: r1, monte: r1 > r0, fatigue: B.fatigue, recuperation: e.recuperation || 0, bonus: B.jour }; }
// Bonus du jour au combat : pour toucher (toute la journée) et aux dégâts (premier coup de chacun)
const actif = (J, t) => !!J && (J.fin == null || t == null || t <= J.fin);
// Le bonus de voyage du jour (une carte au plus) : { vitesse, endurance, terrains, charge } ou null
export const bonusVoyage = (B, t) => (actif(B?.jour, t) ? B.jour.voyage || null : null);
export const bonusToucher = (B, t) => (actif(B?.jour, t) ? B.jour.toucher || 0 : 0);
export function bonusDegats(B, nom, t) { const J = B?.jour; if (!actif(J, t) || !J.degats || J.premierCoup[nom]) return 0; J.premierCoup[nom] = true; return J.degats; }
// Une carte apprise en chemin (d'un routier, d'un livre…) entre dans le deck pour de bon
export function apprendre(B, k) { if (!CARTES[k] || B.cartes.includes(k)) return false; B.cartes.push(k); return true; }
// Services d'auberge, payants : ce qu'ils coûtent et ce qu'ils font. prix : multiplié par le rang de l'établissement
export const SERVICES = { repas: { nom: 'Un repas chaud', parTete: true, prix: 2, dit: 'Chacun récupère deux Blessures.', effet: { soin: 2 } }, bain: { nom: 'Un bain et du linge propre', parTete: true, prix: 3, dit: 'La fatigue de la route s’efface.', effet: { repos: 1 } }, tournee: { nom: 'Payer une tournée', prix: 2, dit: 'Les langues se délient : une nouvelle des environs.', effet: { rumeur: 1 } }, armes: { nom: 'Faire fourbir les armes', parTete: true, prix: 4, dit: '+1 aux dégâts du premier coup de chacun, demain.', effet: { degats: 1 } }, routier: { nom: 'Écouter un vieux routier', prix: 6, dit: 'Il enseigne un tour de bivouac, si la compagnie ne le sait pas déjà.', effet: { carte: true } } };
export const prixService = (k, tetes = 1) => (SERVICES[k] ? SERVICES[k].prix * (SERVICES[k].parTete ? Math.max(1, tetes) : 1) : 0);
// Toutes les auberges n'ont pas leur vieux routier : une sur trois environ, et chacun enseigne son tour à lui
export function routierDe(idLieu) { const D = Object.keys(CARTES).filter((k) => CARTES[k].source === 'decouverte'); return hsh(String(idLieu), 11) < 0.34 ? D[Math.floor(hsh(String(idLieu), 12) * D.length)] : null; }
// Une nuit dans un lit : la fatigue s'efface ; les bonus de la veille aussi, sauf ce qu'on vient de payer à l'auberge
export function nuitAuberge(B) { B.fatigue = 0; if (!B.jour?.service) B.jour = null; else B.jour.toucher = 0; }
export function service(B, k, plus = {}) { const S = SERVICES[k]; if (!S) return null; const e = S.effet; if (e.repos) B.fatigue = 0; if (e.degats) { B.jour = { toucher: B.jour?.toucher || 0, degats: Math.max(B.jour?.degats || 0, e.degats), premierCoup: {}, service: true, fin: plus.fin ?? null }; } const appris = e.carte && plus.carte ? apprendre(B, plus.carte) : false; return { ...e, appris, dejaSu: !!e.carte && !appris }; }

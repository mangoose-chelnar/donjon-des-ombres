// Métiers et fonctions (pack PNJ V3.1). Module pur. Chaque fonction relie quatre choses : une allure reconnaissable sans
// lire le nom (tenue, coiffe, accessoire, carrure), un geste de travail, un lieu de travail, et un profil de connaissances
// pour les dialogues. Les personnages particuliers du jeu (aubergistes, forgerons, prêtres, gardes…) y trouvent leur
// allure d'après leur rôle ou leur titre (fonctionDe) ; l'atelier (personnages.html) montre le catalogue entier.
import { personneDe, tenueDe, LIVREE, peupleDe } from './apparence.js';
import { NOMS_PEUPLES } from './dynasties.js';
const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
const BLANC = '#ece6d6', CUIR = '#4a3626', NOIR = '#22201e', BURE = '#6a5a48', OR = '#c8a040', SIGMAR = '#e8e0c8', ROUGE = '#8a2a2a';
// nom : [masculin, féminin] ; profil : connaissances de dialogue ; lieu : où il travaille ; geste : ce qu'on le voit faire ;
// a : aisance (0 à 3) ; age : [min, max] ; corps : carrure imposée ; t : ce qui distingue sa tenue
export const METIERS = {
  // --- Auberge
  aubergiste: { f: 'Auberge', nom: ['Aubergiste', 'Aubergiste'], profil: 'aubergiste', lieu: 'auberge', geste: 'parler', a: 2, age: [32, 60], corps: 'fort', t: { pieces: ['tablier'], tablier: BLANC, coiffe: null, accessoire: 'chope', brasNus: true } },
  serveuse: { f: 'Auberge', nom: ['Serveur', 'Serveuse'], profil: 'aubergiste', lieu: 'auberge', geste: 'porter', a: 1, age: [16, 35], t: { pieces: ['tablier'], tablier: '#cfc6ae', accessoire: 'chope' } },
  cuisinier: { f: 'Auberge', nom: ['Cuisinier', 'Cuisinière'], profil: 'aubergiste', lieu: 'auberge', geste: 'marteler', a: 1, age: [25, 60], corps: 'fort', t: { haut: BLANC, pieces: ['tablier'], tablier: BLANC, coiffe: 'toque', coiffeCouleur: BLANC, accessoire: 'pain', brasNus: true } },
  palefrenier: { f: 'Auberge', nom: ['Palefrenier', 'Palefrenière'], profil: 'voyageur', lieu: 'ecurie', geste: 'balayer', a: 0, age: [14, 50], t: { pieces: [], coiffe: 'bonnet', accessoire: 'fourche', bottes: true } },
  // --- Artisanat
  forgeron: { f: 'Artisanat', nom: ['Forgeron', 'Forgeronne'], profil: 'artisan', lieu: 'forge', geste: 'marteler', a: 1, age: [25, 58], corps: 'fort', t: { haut: '#5a5048', pieces: ['tablier'], tablier: CUIR, coiffe: null, accessoire: 'marteau', brasNus: true, suie: true } },
  armurier: { f: 'Artisanat', nom: ['Armurier', 'Armurière'], profil: 'artisan', lieu: 'forge', geste: 'marteler', a: 2, age: [30, 60], corps: 'moyen', t: { haut: '#4a4e58', pieces: ['tablier', 'bourse'], tablier: CUIR, coiffe: 'calotte', coiffeCouleur: CUIR, accessoire: 'marteau', embleme: LIVREE.acier } },
  menuisier: { f: 'Artisanat', nom: ['Menuisier', 'Menuisière'], profil: 'artisan', lieu: 'atelier', geste: 'marteler', a: 1, age: [22, 60], t: { pieces: ['tablier'], tablier: '#b89a62', coiffe: 'bonnet', coiffeCouleur: '#8a6a3a', accessoire: 'hache' } },
  tanneur: { f: 'Artisanat', nom: ['Tanneur', 'Tanneuse'], profil: 'artisan', lieu: 'atelier', geste: 'laver', a: 0, age: [20, 55], t: { haut: '#6a5238', pieces: ['tablier'], tablier: '#3a2a1c', coiffe: null, accessoire: null, brasNus: true, suie: true } },
  tailleur: { f: 'Artisanat', nom: ['Tailleur', 'Couturière'], profil: 'artisan', lieu: 'atelier', geste: 'assis', a: 2, age: [22, 62], corps: 'mince', t: { pieces: ['bourse', 'galon'], coiffe: 'calotte', accessoire: 'etoffe' } },
  apprenti: { f: 'Artisanat', nom: ['Apprenti', 'Apprentie'], profil: 'artisan', lieu: 'atelier', geste: 'balayer', a: 0, age: [13, 17], t: { pieces: ['tablier'], tablier: '#9a8e74', coiffe: null, accessoire: 'balai' } },
  meunier: { f: 'Artisanat', nom: ['Meunier', 'Meunière'], profil: 'artisan', lieu: 'moulin', geste: 'porter', a: 2, age: [28, 60], corps: 'fort', t: { haut: '#d8d2c0', bas: '#b8b2a0', pieces: ['tablier'], tablier: BLANC, coiffe: 'bonnet', coiffeCouleur: BLANC, accessoire: null } },
  // --- Commerce
  marchand: { f: 'Commerce', nom: ['Marchand', 'Marchande'], profil: 'marchand', lieu: 'etal', geste: 'parler', a: 2, age: [25, 62], t: { pieces: ['bourse', 'cape'], coiffe: 'beret', accessoire: 'bourse' } },
  colporteur: { f: 'Commerce', nom: ['Colporteur', 'Colporteuse'], profil: 'marchand', lieu: 'route', geste: 'porter', a: 1, age: [18, 55], t: { pieces: ['baluchon'], coiffe: 'capuchon', accessoire: 'baton_berger' } },
  boutiquier: { f: 'Commerce', nom: ['Boutiquier', 'Boutiquière'], profil: 'marchand', lieu: 'boutique', geste: 'parler', a: 2, age: [25, 65], t: { pieces: ['tablier', 'bourse'], tablier: '#6a7a5a', coiffe: 'calotte', accessoire: 'registre' } },
  changeur: { f: 'Commerce', nom: ['Changeur', 'Changeuse'], profil: 'marchand', lieu: 'boutique', geste: 'assis', a: 3, age: [35, 68], corps: 'mince', t: { haut: NOIR, robe: NOIR, pieces: ['chaine', 'bourse'], coiffe: 'calotte', coiffeCouleur: NOIR, accessoire: 'bourse' } },
  // --- Religion
  pretre: { f: 'Religion', nom: ['Prêtre de Sigmar', 'Prêtresse de Sigmar'], profil: 'pretre', lieu: 'temple', geste: 'prier', a: 2, age: [28, 70], t: { haut: SIGMAR, robe: SIGMAR, pieces: ['embleme', 'cape'], embleme: ROUGE, cape: ROUGE, coiffe: null, coiffure: 'ras', accessoire: 'marteau', sansCoiffe: true } },
  novice: { f: 'Religion', nom: ['Novice', 'Novice'], profil: 'pretre', lieu: 'temple', geste: 'balayer', a: 0, age: [14, 22], t: { haut: '#b8b0a0', robe: '#b8b0a0', pieces: ['corde'], coiffe: null, coiffure: 'bol', accessoire: 'livre', sansCoiffe: true } },
  moine: { f: 'Religion', nom: ['Moine', 'Moniale'], profil: 'pretre', lieu: 'abbaye', geste: 'prier', a: 0, age: [22, 75], t: { haut: BURE, robe: BURE, pieces: ['corde'], coiffe: 'capuchon', coiffeCouleur: BURE, coiffure: 'tonsure', accessoire: 'livre' } },
  abbe: { f: 'Religion', nom: ['Père abbé', 'Mère abbesse'], profil: 'pretre', lieu: 'abbaye', geste: 'parler', a: 2, age: [50, 78], t: { haut: '#3a342e', robe: '#3a342e', pieces: ['corde', 'chaine'], coiffe: null, coiffure: 'tonsure', accessoire: 'canne', sansCoiffe: true } },
  pelerin: { f: 'Religion', nom: ['Pèlerin', 'Pèlerine'], profil: 'voyageur', lieu: 'route', geste: 'prier', a: 0, age: [20, 70], t: { haut: '#8a7e68', pieces: ['cape', 'baluchon'], cape: '#6e6454', coiffe: 'feutre', coiffeCouleur: '#5a5044', accessoire: 'baton_berger', embleme: SIGMAR } },
  // --- Administration
  bourgmestre: { f: 'Administration', nom: ['Bourgmestre', 'Bourgmestre'], profil: 'notable', lieu: 'place', geste: 'parler', a: 3, age: [40, 70], corps: 'fort', t: { haut: '#5a1f2f', robe: '#5a1f2f', pieces: ['chaine', 'galon', 'bourse'], coiffe: 'beret', coiffeCouleur: NOIR, accessoire: null } },
  bailli: { f: 'Administration', nom: ['Bailli', 'Baillive'], profil: 'notable', lieu: 'place', geste: 'parler', a: 3, age: [35, 65], t: { haut: '#1f2f5a', pieces: ['cape', 'galon', 'echarpe'], cape: NOIR, coiffe: 'feutre', coiffeCouleur: NOIR, accessoire: 'canne' } },
  percepteur: { f: 'Administration', nom: ['Percepteur', 'Perceptrice'], profil: 'notable', lieu: 'place', geste: 'assis', a: 2, age: [30, 62], corps: 'mince', t: { haut: '#3a3a40', pieces: ['bourse', 'sacoche'], coiffe: 'calotte', coiffeCouleur: NOIR, accessoire: 'registre' } },
  greffier: { f: 'Administration', nom: ['Greffier', 'Greffière'], profil: 'erudit', lieu: 'place', geste: 'assis', a: 1, age: [20, 60], corps: 'mince', t: { haut: '#4a4640', robe: '#4a4640', pieces: [], coiffe: 'calotte', coiffeCouleur: '#2a2824', accessoire: 'registre' } },
  // --- Armée
  recrue: { f: 'Armée', nom: ['Recrue', 'Recrue'], profil: 'garde', lieu: 'porte', geste: 'exercice', a: 1, age: [16, 20], grade: 'recrue' },
  milicien: { f: 'Armée', nom: ['Milicien', 'Milicienne'], profil: 'garde', lieu: 'porte', geste: 'garde', a: 1, age: [20, 50], t: { haut: '#6a6248', pieces: ['tabard'], coiffe: 'casque', coiffeCouleur: LIVREE.cuir, accessoire: 'lance', militaire: true } },
  garde: { f: 'Armée', nom: ['Garde', 'Garde'], profil: 'garde', lieu: 'porte', geste: 'garde', a: 1, age: [21, 45], grade: 'soldat' },
  sergent: { f: 'Armée', nom: ['Sergent', 'Sergente'], profil: 'garde', lieu: 'porte', geste: 'garde', a: 2, age: [30, 55], grade: 'sergent' },
  officier: { f: 'Armée', nom: ['Capitaine', 'Capitaine'], profil: 'garde', lieu: 'chateau', geste: 'parler', a: 3, age: [30, 60], t: { haut: LIVREE.tunique, bas: NOIR, pieces: ['cuirasse', 'echarpe', 'cape', 'galon'], cape: ROUGE, coiffe: 'plumet', coiffeCouleur: LIVREE.acier, accessoire: null, militaire: true, bottes: true } },
  veteran: { f: 'Armée', nom: ['Vétéran', 'Vétérane'], profil: 'garde', lieu: 'porte', geste: 'garde', a: 1, age: [46, 64], grade: 'veteran' },
  // --- Noblesse
  seigneur: { f: 'Noblesse', nom: ['Seigneur', 'Dame'], profil: 'notable', lieu: 'chateau', geste: 'parler', a: 3, age: [28, 68], rang: 'noble', t: { pieces: ['chaine'] } },
  ecuyer: { f: 'Noblesse', nom: ['Écuyer', 'Écuyère'], profil: 'garde', lieu: 'chateau', geste: 'garde', a: 2, age: [15, 24], rang: 'noble', t: { pieces: ['tabard', 'galon'], coiffe: 'beret', accessoire: 'lance', militaire: true, bottes: true } },
  intendant: { f: 'Noblesse', nom: ['Intendant', 'Intendante'], profil: 'notable', lieu: 'chateau', geste: 'parler', a: 2, age: [35, 68], t: { haut: '#3a3a44', pieces: ['chaine', 'bourse'], coiffe: 'calotte', coiffeCouleur: NOIR, accessoire: 'registre' } },
  domestique: { f: 'Noblesse', nom: ['Valet', 'Servante'], profil: 'habitant', lieu: 'chateau', geste: 'balayer', a: 1, age: [15, 55], t: { haut: '#4a4e58', pieces: ['tablier'], tablier: BLANC, accessoire: 'balai' } },
  // --- Marginalité
  mendiant: { f: 'Marginalité', nom: ['Mendiant', 'Mendiante'], profil: 'mendiant', lieu: 'parvis', geste: 'mendier', a: 0, age: [25, 75], corps: 'mince', t: { pieces: ['haillons'], coiffe: 'capuchon', accessoire: 'canne', nus: true } },
  vagabond: { f: 'Marginalité', nom: ['Vagabond', 'Vagabonde'], profil: 'voyageur', lieu: 'route', geste: 'repos', a: 0, age: [18, 60], t: { pieces: ['haillons', 'baluchon', 'cape'], cape: '#5a5244', coiffe: 'feutre', coiffeCouleur: '#4a443a', accessoire: 'baton_berger' } },
  refugie: { f: 'Marginalité', nom: ['Réfugié', 'Réfugiée'], profil: 'habitant', lieu: 'place', geste: 'assis', a: 0, age: [18, 65], t: { pieces: ['baluchon'], coiffe: null, accessoire: null, bandage: true } },
  rebouteux: { f: 'Marginalité', nom: ['Rebouteux', 'Rebouteuse'], profil: 'erudit', lieu: 'route', geste: 'parler', a: 0, age: [40, 78], t: { haut: '#5e5a44', pieces: ['cape', 'sacoche'], cape: '#3e4a3a', coiffe: 'capuchon', coiffeCouleur: '#3e4a3a', accessoire: 'fagot' } },
  // --- Transports
  cocher: { f: 'Transports', nom: ['Cocher', 'Cochère'], profil: 'voyageur', lieu: 'relais', geste: 'assis', a: 1, age: [25, 60], t: { haut: '#3e4658', pieces: ['cape'], cape: '#2e3442', coiffe: 'feutre', coiffeCouleur: NOIR, accessoire: 'baton_berger', bottes: true } },
  postillon: { f: 'Transports', nom: ['Postillon', 'Postillonne'], profil: 'voyageur', lieu: 'relais', geste: 'porter', a: 1, age: [16, 40], corps: 'mince', t: { haut: ROUGE, pieces: ['galon'], coiffe: 'bonnet', coiffeCouleur: ROUGE, accessoire: 'sacoche', bottes: true } },
  batelier: { f: 'Transports', nom: ['Batelier', 'Batelière'], profil: 'batelier', lieu: 'quai', geste: 'biner', a: 1, age: [20, 60], corps: 'fort', t: { haut: '#4a6272', pieces: [], coiffe: 'bonnet', coiffeCouleur: '#3a4a58', accessoire: 'rame', brasNus: true, nus: true } },
  debardeur: { f: 'Transports', nom: ['Débardeur', 'Débardeuse'], profil: 'batelier', lieu: 'quai', geste: 'porter', a: 0, age: [18, 50], corps: 'fort', t: { pieces: ['baluchon'], coiffe: 'capuchon', accessoire: null, brasNus: true } },
  // --- Santé
  herboriste: { f: 'Santé', nom: ['Herboriste', 'Herboriste'], profil: 'erudit', lieu: 'boutique', geste: 'parler', a: 1, age: [25, 72], t: { haut: '#4e6a4a', pieces: ['tablier', 'sacoche'], tablier: '#8a9a70', coiffe: 'paille', coiffeCouleur: '#c8ae5a', accessoire: 'panier' } },
  apothicaire: { f: 'Santé', nom: ['Apothicaire', 'Apothicaire'], profil: 'erudit', lieu: 'boutique', geste: 'parler', a: 2, age: [30, 70], corps: 'mince', t: { haut: '#3a4a52', robe: '#3a4a52', pieces: ['tablier', 'bourse'], tablier: BLANC, coiffe: 'calotte', coiffeCouleur: NOIR, accessoire: 'fiole' } },
  chirurgien: { f: 'Santé', nom: ['Chirurgien-barbier', 'Chirurgienne'], profil: 'erudit', lieu: 'boutique', geste: 'marteler', a: 2, age: [28, 65], t: { haut: BLANC, pieces: ['tablier', 'sacoche'], tablier: '#a84a44', coiffe: 'calotte', coiffeCouleur: '#6a2a2a', accessoire: 'fiole', brasNus: true } },
  // --- Campagne (déjà en jeu : tenanciers de fermes)
  fermier: { f: 'Campagne', nom: ['Fermier', 'Fermière'], profil: 'paysan', lieu: 'ferme', geste: 'biner', a: 1, age: [22, 62], t: { pieces: [], coiffe: 'paille', coiffeCouleur: '#c8ae5a', accessoire: 'fourche' } },
};
export const FAMILLES = [...new Set(Object.values(METIERS).map((m) => m.f))];
const FEMMES = ['Anna', 'Berta', 'Clara', 'Elsa', 'Frieda', 'Gisela', 'Greta', 'Hilda', 'Ilse', 'Katrin', 'Marta', 'Ottilie', 'Sigrid', 'Ulrike', 'Liesel', 'Hedwig', 'Margit', 'Trude', 'Johanna', 'Elke', 'Brunhilde', 'Lotte', 'Dietlinde', 'Frida', 'Jutta', 'Lene', 'Notburga', 'Petra', 'Elsbeth'];
export const sexeDuNom = (nom = '') => (/^(Sœur|Mère|Dame|Prêtresse)\b/.test(nom) || FEMMES.includes(String(nom).replace(/^(Frère|Sœur|Père|Mère|Dame|Sieur|Maître|Capitaine) /, '').split(' ')[0]) ? 'femme' : 'homme');

// La fonction d'un personnage du jeu, d'après son rôle et son titre ; null s'il n'en a pas de connue
const PAR_ROLE = { innkeeper: 'aubergiste', smith: 'forgeron', groom: 'palefrenier', priest: 'pretre', miller: 'meunier', farmer: 'fermier', steward: 'intendant', abbot: 'abbe', boatman: 'batelier' };
const PAR_TITRE = [[/chirurgien|barbier/, 'chirurgien'], [/apothicaire/, 'apothicaire'], [/herboris/, 'herboriste'], [/rebouteu/, 'rebouteux'], [/changeu/, 'changeur'], [/colport/, 'colporteur'], [/armuri/, 'armurier'], [/forgeron|maréchal/, 'forgeron'], [/menuisi|charpent|charron/, 'menuisier'], [/tanneu|bourrel|sellier/, 'tanneur'], [/tailleu|couturi|fripi/, 'tailleur'], [/meuni/, 'meunier'],
  [/cuisini/, 'cuisinier'], [/serveu|servante d'auberge/, 'serveuse'], [/taverni|aubergist/, 'aubergiste'], [/palefreni|maître de relais/, 'palefrenier'], [/postillon/, 'postillon'], [/cocher/, 'cocher'], [/bateli|passeur/, 'batelier'], [/débardeu/, 'debardeur'],
  [/abbé|abbesse/, 'abbe'], [/novice/, 'novice'], [/moine|moniale|frère|sœur/, 'moine'], [/pèlerin/, 'pelerin'], [/prêtre|prêtresse/, 'pretre'], [/bourgmestre|échevin/, 'bourgmestre'], [/bailli/, 'bailli'], [/percepteu/, 'percepteur'], [/greffi|scribe/, 'greffier'], [/intendant/, 'intendant'],
  [/capitaine|officier/, 'officier'], [/sergent/, 'sergent'], [/vétéran/, 'veteran'], [/recrue/, 'recrue'], [/milice|milicien/, 'milicien'], [/garde|soldat|guet|hallebardier|arbalétrier/, 'garde'], [/écuyer/, 'ecuyer'], [/seigneur|dame|sieur|baron/, 'seigneur'], [/valet|domestique|servante/, 'domestique'],
  [/mendiant/, 'mendiant'], [/vagabond/, 'vagabond'], [/réfugié/, 'refugie'], [/librair/, 'greffier'], [/marchand|négociant/, 'marchand'], [/boutiqui|épici|boulang|bouch|merci/, 'boutiquier'], [/apprenti/, 'apprenti'], [/fermi|berger|paysan/, 'fermier']];
export function fonctionDe(npc) { if (!npc) return null; if (npc.fonction && METIERS[npc.fonction]) return npc.fonction; const t = String(npc.title || '').toLowerCase(); for (const [re, f] of PAR_TITRE) if (re.test(t)) return f; return PAR_ROLE[npc.role] || (npc.role === 'merchant' ? 'boutiquier' : null); }

// L'allure d'une fonction pour une personne donnée. cle : identité stable ; plus : { sexe, ans, saison, contexte }
export function apparenceMetier(cle, fonction, plus = {}) { const M = METIERS[fonction]; if (!M) return null; const sexe = plus.sexe || (hsh(cle, 61) < 0.3 ? 'femme' : 'homme'), ans = plus.ans ?? Math.round(M.age[0] + hsh(cle, 62) * (M.age[1] - M.age[0]));
  const P = personneDe(cle, sexe, ans, plus.race); if (M.corps && P.age === 'adulte') P.morphologie = `adulte_${sexe}_${M.corps}`; const o = M.t || {}; if (o.coiffure && sexe === 'homme') P.coiffure = o.coiffure;
  const T = tenueDe(P, { rang: M.rang || (M.a >= 2 ? 'bourgeois' : 'peuple'), aisance: plus.aisance ?? M.a, grade: M.grade, metier: null, saison: plus.saison, contexte: plus.contexte });
  if (!M.grade) { if (o.haut) T.haut = o.haut; if (o.bas) T.bas = o.bas; if (o.robe) { T.bas = o.robe; T.pieces = T.pieces.filter((p) => !/^(tunique|pourpoint|jupe)/.test(p)); T.pieces.push('robe'); }
    for (const p of o.pieces || []) if (!T.pieces.includes(p)) T.pieces.push(p); if (o.tablier) T.tablierCouleur = o.tablier; if (o.cape) T.capeCouleur = o.cape; if (o.embleme) T.embleme = o.embleme;
    if ('coiffe' in o || o.sansCoiffe) { T.coiffe = o.coiffe || null; T.coiffeCouleur = o.coiffeCouleur || (o.coiffe ? T.coiffeCouleur || T.haut : null); } else if (o.coiffeCouleur) T.coiffeCouleur = o.coiffeCouleur;
    if ('accessoire' in o) T.accessoire = o.accessoire; for (const k of ['brasNus', 'suie', 'bandage', 'militaire']) if (o[k]) T[k] = true; if (o.bottes) T.chaussures = 'bottes'; if (o.nus) T.chaussures = 'nus'; if (M.a === 0) T.rapiece = true; }
  const chapeau = /casque|plumet/.test(T.coiffe || '') ? 'helm' : T.coiffe === 'capuchon' ? 'hood' : T.coiffe ? 'cap' : null;
  if (P.race === 'halfelin') T.chaussures = 'nus'; if (P.race === 'elfe' && !/casque|plumet/.test(T.coiffe || '')) T.coiffe = null;
  return { ...P, fonction, tenue: T, geste: M.geste, portrait: { skin: P.peau, hair: /calvitie|ras|tonsure/.test(P.coiffure) ? null : P.cheveux, long: /long|tresse|chignon/.test(P.coiffure), beard: ['pleine', 'longue', 'courte', 'collier'].includes(P.barbe) ? P.cheveux : null, body: T.haut, eyes: P.visage.yeux, hat: chapeau, hatColor: T.coiffeCouleur } }; }

/* Des fonctions où l'on rencontre volontiers un autre peuple : part des tenanciers, modifiable */
export const PEUPLES_FONCTIONS = { aubergiste: { halfelin: 0.18 }, cuisinier: { halfelin: 0.3 }, serveuse: { halfelin: 0.15 }, boutiquier: { halfelin: 0.12 }, fermier: { halfelin: 0.1 }, forgeron: { nain: 0.25 }, armurier: { nain: 0.35 }, changeur: { nain: 0.15 }, tailleur: { halfelin: 0.08, elfe: 0.04 }, apothicaire: { elfe: 0.05 }, greffier: { elfe: 0.04 }, herboriste: { elfe: 0.08, halfelin: 0.1 }, marchand: { nain: 0.05, halfelin: 0.05, elfe: 0.02 }, colporteur: { halfelin: 0.1 } };
export function peupleDeFonction(cle, fonction) { const P = PEUPLES_FONCTIONS[fonction]; if (!P) return 'humain'; let u = hsh(cle, 63); for (const [race, part] of Object.entries(P)) { if (u < part) return race; u -= part; } return 'humain'; }
// Habille un personnage du jeu selon sa fonction : rend { art, face, h, geste, fonction }, ou null s'il n'en a pas
export function habiller(npc, plus = {}) { const f = fonctionDe(npc); if (!f) return null; const cle = String(npc.id || npc.name), sexe = sexeDuNom(npc.name), race = plus.race || (plus.peuples ? peupleDeFonction(cle, f) : 'humain'), spec = apparenceMetier(cle, f, { sexe, ...plus, race }), N = NOMS_PEUPLES[race], TAILLES = { enfant: 1.2, adolescent: 1.58, adulte: 1.78, ancien: 1.68 };
  return { fonction: f, race, nom: N ? `${N[sexe][Math.floor(hsh(cle, 64) * N[sexe].length)]} ${N.nom[Math.floor(hsh(cle, 65) * N.nom.length)]}` : null, titre: N ? `${npc.title} ${peupleDe(race).nom[sexe === 'femme' ? 1 : 0]}` : null, art: { kind: 'perso', spec }, face: spec.portrait, h: TAILLES[spec.age] * (sexe === 'femme' ? 0.95 : 1) * peupleDe(race).taille, geste: spec.geste }; }

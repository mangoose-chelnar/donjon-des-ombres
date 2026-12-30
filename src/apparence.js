// Apparence d'un personnage (pack PNJ Stirland V3). Module pur : il ne dessine rien, il DÉCRIT — morphologie, visage,
// coiffure, barbe, pièces de tenue, accessoire — à partir de l'identité permanente de la personne et de sa situation du
// jour. Ce qui tient à la personne (visage, cheveux, carrure) vient de son identité et ne change pas : on la reconnaît.
// Ce qui tient à sa situation (tenue, coiffe, outil) suit son âge, son rang, sa fortune du jour, son métier, son grade.
// src/personnages.js construit le modèle articulé d'après cette description ; les portraits de dialogue en sont tirés.
const hsh = (s, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
const pris = (L, cle, k) => L[Math.floor(hsh(cle, k) * L.length)];
const melange = (c1, c2, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c1.slice(i, i + 2), 16) * (1 - k) + parseInt(c2.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

export const PEAUX = ['#e6b89a', '#dba98a', '#e9c4a8', '#cf9a7a', '#f0cdb4', '#c98f70'];
export const CHEVEUX = ['#1e1a16', '#3a2a1a', '#5a3d24', '#7a4a22', '#9a4a1c', '#8a6a34', '#b89a50', '#d8c070'], GRIS = ['#8a8a86', '#b4b4ae', '#dcdcd4'];
export const COIFFURES = { homme: ['ras', 'court', 'court', 'bol', 'mi-long', 'long', 'queue', 'calvitie', 'tonsure'], femme: ['chignon', 'chignon', 'tresse', 'deux-tresses', 'long', 'mi-long', 'couronne'], enfant: ['court', 'bol', 'mi-long', 'deux-tresses', 'tresse'] };
export const BARBES = ['rase', 'rase', 'rase', 'moustache', 'bouc', 'courte', 'courte', 'pleine', 'longue', 'favoris', 'collier'];
// Les quatorze morphologies : [taille relative, carrure, hanches, épaisseur des membres, tête, voûte, ventre]
export const MORPHOLOGIES = {
  enfant_homme: [1, 0.74, 0.78, 0.78, 1.34, 0, 0.1], enfant_femme: [1, 0.72, 0.8, 0.76, 1.34, 0, 0.1],
  adolescent_homme: [1, 0.86, 0.84, 0.84, 1.12, 0, 0], adolescent_femme: [1, 0.8, 0.9, 0.8, 1.12, 0, 0],
  adulte_homme_mince: [1, 0.94, 0.86, 0.86, 1, 0, 0], adulte_homme_moyen: [1, 1.04, 0.94, 1, 1, 0, 0.15], adulte_homme_fort: [1.01, 1.16, 1.08, 1.18, 1.02, 0, 0.5],
  adulte_femme_mince: [1, 0.82, 0.92, 0.8, 1, 0, 0], adulte_femme_moyen: [1, 0.86, 1.04, 0.9, 1, 0, 0.12], adulte_femme_fort: [1, 0.94, 1.2, 1.06, 1.02, 0, 0.4],
  ancien_homme_mince: [0.98, 0.9, 0.86, 0.8, 1.02, 0.32, 0], ancien_homme_moyen: [0.99, 1, 0.98, 0.94, 1.02, 0.22, 0.35],
  ancien_femme_mince: [0.98, 0.78, 0.9, 0.76, 1.02, 0.34, 0], ancien_femme_moyen: [0.99, 0.84, 1.06, 0.9, 1.02, 0.24, 0.3],
};
// Teintes des étoffes selon la fortune : toile écrue des pauvres, teintures ordinaires, belles teintures, étoffes riches
export const ETOFFES = [['#8a7a5c', '#7a6a52', '#9a8a6a', '#6e6250', '#857560', '#74695a'], ['#6f7f56', '#7a5a44', '#5f6f7f', '#8a6a3a', '#7f5f5f', '#586a58', '#8a7448'], ['#3f5f8a', '#7a2f3a', '#2f6a55', '#6a3f7a', '#8a5a20', '#46627a'], ['#5a1f2f', '#1f2f5a', '#2a4a2f', '#3a1f4a', '#20262e', '#6a2a1a']];
const BAS = [['#5e5444', '#6a5e4a', '#4e4638'], ['#4a4236', '#5a4a3a', '#3e4a4a'], ['#2e3440', '#4a2a2a', '#3a3a30'], ['#1e2230', '#2e1a22', '#20281e']];
export const LIVREE = { tunique: '#3a6a3a', parement: '#d8c040', acier: '#9aa0a8', cuir: '#5a4028' }; // couleurs du guet du Stirland
const ATELIER = ['Tisserande', 'Apprenti', 'Cordonnier', 'Tailleur', 'Potier', 'Boulangère', 'Servante', 'Lavandière', 'Scieur', 'Tanneur', 'Charpentier', 'Tonnelier', 'Sage-femme'], CHAMPS = ['Fermier', 'Journalier', 'Vigneron', 'Maraîchère', 'Bergère'], ROUTE = ['Bûcheron', 'Charbonnier', 'Charretier', 'Colporteur', 'Mendiant', 'Bergère', 'Batelier', 'Pêcheur', 'Postillon'];
const OUTIL = { Fermier: 'houe', Journalier: 'fourche', Vigneron: 'panier', 'Maraîchère': 'panier', 'Bergère': 'baton_berger', 'Bûcheron': 'hache', Charbonnier: 'hache', Carrier: 'pioche', Mineur: 'pioche', Cordonnier: 'marteau', Potier: 'panier', Tailleur: 'etoffe', Tisserande: 'pelote', 'Boulangère': 'pain', Servante: 'balai', 'Lavandière': 'linge', "Porteuse d'eau": 'seau', Scribe: 'registre', Marchande: 'bourse', Fripier: 'etoffe', Colporteur: 'sacoche', Charretier: 'sacoche', 'Pêcheur': 'panier', Batelier: 'rame', Palefrenier: 'fourche', Postillon: 'sacoche', Mendiant: null, Scieur: 'hache', Tanneur: null, Charpentier: 'marteau', Tonnelier: 'marteau', 'Négociant': 'registre', 'Sage-femme': 'panier', Fossoyeur: 'houe' };

// Les peuples de l'Empire. taille, carrure, hanches, membres, tête, jambes : rapportés à l'humain ; ages : années vécues
// pour une année de vie humaine (la simulation compte en âges humains ; on dit l'âge du peuple).
export const PEUPLES = {
  humain: { nom: ['humain', 'humaine'], taille: 1, carrure: 1, hanches: 1, membres: 1, tete: 1, jambes: 1, ventre: 0, ages: 1 },
  nain: { nom: ['nain', 'naine'], taille: 0.8, carrure: 1.3, hanches: 1.22, membres: 1.34, tete: 1.18, jambes: 0.8, ventre: 0.2, ages: 2.2 },
  halfelin: { nom: ['halfelin', 'halfeline'], taille: 0.63, carrure: 0.96, hanches: 1.12, membres: 0.96, tete: 1.24, jambes: 0.9, ventre: 0.35, ages: 1.25 },
  elfe: { nom: ['elfe', 'elfe'], taille: 1.04, carrure: 0.88, hanches: 0.9, membres: 0.84, tete: 0.96, jambes: 1.03, ventre: 0, ages: 4 },
};
export const peupleDe = (race) => PEUPLES[race] || PEUPLES.humain, ageDuPeuple = (ans, race) => Math.round(ans * peupleDe(race).ages);
// La personne : ce qui ne change pas (ou seulement avec l'âge). cle : son identité permanente.
export function personneDe(cle, sexe, ans, race = 'humain') { const P = personneHumaine(cle, sexe, ans); if (!PEUPLES[race] || race === 'humain') return { ...P, race: 'humain' }; P.race = race; const adulte = P.age === 'adulte' || P.age === 'ancien';
  if (race === 'nain') { if (adulte) P.morphologie = `${P.age}_${sexe}_${P.age === 'ancien' ? 'moyen' : hsh(cle, 11) < 0.5 ? 'moyen' : 'fort'}`; if (sexe === 'homme' && ans >= 16) { P.barbe = pris(['longue', 'longue', 'pleine'], cle, 18); if (P.coiffure !== 'calvitie') P.coiffure = pris(['long', 'queue', 'mi-long'], cle, 15); } else if (P.age !== 'enfant') P.coiffure = pris(['deux-tresses', 'tresse', 'couronne'], cle, 15); if (!/^#(8a8a86|b4b4ae|dcdcd4)$/.test(P.cheveux)) P.cheveux = pris(['#9a4a1c', '#7a4a22', '#3a2a1a', '#1e1a16', '#8a6a34'], cle, 12); P.peau = pris(['#dba98a', '#cf9a7a', '#c98f70'], cle, 17); P.visage.nez *= 1.3; P.visage.largeur *= 1.06; }
  if (race === 'halfelin') { if (adulte) P.morphologie = `${P.age}_${sexe}_${P.age === 'ancien' || hsh(cle, 11) < 0.55 ? 'moyen' : 'fort'}`; P.barbe = sexe === 'homme' && ans >= 30 && hsh(cle, 18) < 0.35 ? 'favoris' : 'rase'; P.coiffure = sexe === 'femme' && P.age !== 'enfant' && hsh(cle, 15) < 0.4 ? 'chignon' : 'boucles'; P.visage.largeur *= 1.08; P.visage.machoire = Math.max(0.95, P.visage.machoire); P.pieds = 'velus'; }
  if (race === 'elfe') { if (adulte) P.morphologie = `${P.age}_${sexe}_mince`; P.barbe = 'rase'; P.coiffure = pris(sexe === 'femme' ? ['long', 'long', 'tresse', 'couronne'] : ['long', 'long', 'queue'], cle, 15); P.cheveux = pris(['#d8c070', '#e8e0c0', '#b89a50', '#3a2a1a', '#c8c8c0', '#1e1a16'], cle, 12); P.peau = pris(['#f0d8c4', '#ecd0b8', '#e6c8ae'], cle, 17); P.visage.largeur *= 0.92; P.visage.machoire = Math.min(0.9, P.visage.machoire); P.visage.sourcils = true; P.oreilles = 'pointues'; }
  return P; }
function personneHumaine(cle, sexe, ans) { const age = ans < 13 ? 'enfant' : ans < 18 ? 'adolescent' : ans < 60 ? 'adulte' : 'ancien', carrure = hsh(cle, 11), corps = age === 'adulte' ? (carrure < 0.3 ? 'mince' : carrure < 0.78 ? 'moyen' : 'fort') : age === 'ancien' ? (carrure < 0.5 ? 'mince' : 'moyen') : '';
  const teinte = pris(CHEVEUX, cle, 12), blanchi = ans >= 68 ? GRIS[1 + Math.floor(hsh(cle, 13) * 2)] : ans >= 52 + hsh(cle, 14) * 12 ? GRIS[Math.floor(hsh(cle, 13) * 2)] : teinte;
  const coiffure = age === 'enfant' ? pris(COIFFURES.enfant.filter((c) => sexe === 'femme' || !/tresse/.test(c)), cle, 15) : sexe === 'homme' && ans >= 40 && hsh(cle, 16) < (ans - 35) / 90 ? 'calvitie' : pris(COIFFURES[sexe], cle, 15);
  return { cle, sexe, ans, age, morphologie: `${age}_${sexe}${corps ? '_' + corps : ''}`, peau: pris(PEAUX, cle, 17), cheveux: blanchi, coiffure,
    barbe: sexe === 'homme' && ans >= 20 ? pris(BARBES, cle, 18) : 'rase',
    visage: { largeur: 0.92 + hsh(cle, 19) * 0.18, hauteur: 0.94 + hsh(cle, 20) * 0.14, nez: 0.75 + hsh(cle, 21) * 0.7, ecart: 0.85 + hsh(cle, 22) * 0.3, sourcils: hsh(cle, 23) < 0.5, machoire: 0.82 + hsh(cle, 24) * 0.3, yeux: pris(['#2a2018', '#3a2a1a', '#2a3a4a', '#3a4a30', '#4a3a2a'], cle, 25) } }; }

// La tenue : ce qui suit la situation. s : { rang, aisance (0 à 3), metier, grade, lien, charge, noble, sante, saison, contexte }
// contexte : 'travail' (défaut), 'maison', 'fete', 'guet'. Rend les pièces et leurs couleurs.
export function tenueDe(P, s = {}) { const cle = P.cle, a = Math.max(0, Math.min(3, s.aisance ?? 1)), f = P.sexe === 'femme', noble = s.rang === 'noble', job = s.metier || '', fete = s.contexte === 'fete', maison = s.contexte === 'maison';
  const c1 = pris(ETOFFES[Math.min(3, a + (fete && a < 3 ? 1 : 0))], cle, 31), c2 = f ? pris(ETOFFES[a], cle, 32) : pris(BAS[a], cle, 32), chemise = a >= 2 ? '#e8e2d2' : a === 1 ? '#cfc6ae' : '#b0a488', T = { haut: c1, bas: c2, chemise, pieces: [], coiffe: null, chaussures: a === 0 ? (hsh(cle, 33) < 0.45 ? 'nus' : 'sabots') : 'bottes', cuir: a >= 2 ? '#2e2218' : '#5a4028', accessoire: null };
  if (s.grade && P.age !== 'enfant' && !maison) { // le guet : livrée, cuirasse, casque ; le sergent a son écharpe, le vétéran sa cape et ses cicatrices
    Object.assign(T, { haut: LIVREE.tunique, bas: '#3e3a30', chaussures: 'bottes', coiffe: s.grade === 'recrue' ? 'bonnet' : 'casque', coiffeCouleur: s.grade === 'recrue' ? LIVREE.tunique : LIVREE.acier, militaire: true });
    T.pieces.push('tabard'); if (s.grade !== 'recrue') T.pieces.push('cuirasse'); if (s.grade === 'sergent') T.pieces.push('echarpe'); if (s.grade === 'veteran' || s.grade === 'sergent') T.pieces.push('cape');
    T.capeCouleur = '#4a4a44'; T.accessoire = s.grade === 'sergent' ? 'hallebarde' : hsh(cle, 34) < 0.5 ? 'lance' : 'hallebarde'; T.bouclier = s.grade === 'soldat' && hsh(cle, 35) < 0.5; T.cicatrice = (s.grade === 'veteran' || s.grade === 'sergent') && hsh(cle, 36) < 0.6;
    if (s.alerte) { T.coiffe = 'casque'; T.coiffeCouleur = LIVREE.acier; if (!T.pieces.includes('cuirasse')) T.pieces.push('cuirasse'); T.bouclier = true; } /* prise d'armes : tout le monde casqué, cuirassé, bouclier au bras */
    if ((s.pluie || s.froid) && !T.pieces.includes('cape')) T.pieces.push('cape'); if (s.deuil) T.pieces.push('brassard'); if (P.race === 'halfelin') T.chaussures = 'nus'; return T; }
  if (f) { T.pieces.push(P.age === 'enfant' ? 'jupe-courte' : 'jupe'); if (P.age !== 'enfant' && !noble && (s.lien !== 'enfant' || P.ans >= 20)) { T.coiffe = 'coiffe'; T.coiffeCouleur = a >= 1 ? '#ece6d6' : '#c8bea6'; } if (noble && a >= 2 && P.age !== 'enfant') { T.coiffe = 'atour'; T.coiffeCouleur = c1; T.pieces.push('galon'); } }
  else { T.pieces.push(a >= 2 || P.age === 'enfant' ? 'pourpoint' : 'tunique'); if (noble && a >= 2 && P.age !== 'enfant') { T.coiffe = 'beret'; T.coiffeCouleur = c1; T.pieces.push('galon'); } }
  if ((noble && a >= 2) || (a >= 2 && fete)) { T.pieces.push('cape'); T.capeCouleur = pris(ETOFFES[3], cle, 37); }
  if (a >= 2 && P.age !== 'enfant') T.pieces.push('bourse');
  if (P.age !== 'enfant' && !noble && !fete && !maison) { if (ATELIER.includes(job)) { T.pieces.push('tablier'); T.tablierCouleur = job === 'Boulangère' ? '#e4dcc8' : a === 0 ? '#9a8e74' : '#b8ae94'; }
    if (!T.coiffe) T.coiffe = CHAMPS.includes(job) && s.saison !== 'hiver' ? 'paille' : ROUTE.includes(job) ? 'capuchon' : a >= 1 && hsh(cle, 38) < 0.5 ? 'bonnet' : null; if (T.coiffe && !T.coiffeCouleur) T.coiffeCouleur = T.coiffe === 'paille' ? '#c8ae5a' : T.coiffe === 'capuchon' ? pris(ETOFFES[Math.min(1, a)], cle, 39) : pris(ETOFFES[a], cle, 39);
    T.accessoire = OUTIL[job] ?? null; }
  if (s.saison === 'hiver' && !T.pieces.includes('cape') && a >= 1) { T.pieces.push('cape'); T.capeCouleur = pris(ETOFFES[Math.min(1, a)], cle, 40); }
  if (P.age === 'ancien' && s.sante === 'fragile') T.accessoire = 'canne'; if (P.age === 'enfant') T.accessoire = a >= 2 && hsh(cle, 41) < 0.5 ? 'jouet_cheval' : null;
  if (a === 0) T.rapiece = true;
  /* --- ce que le moment change (pack V3.2) */
  const hors = !maison, sansOutil = fete || maison || s.contexte === 'office' || s.contexte === 'soir';
  if (sansOutil) { T.pieces = T.pieces.filter((p) => p !== 'tablier'); if (!['canne', 'jouet_cheval'].includes(T.accessoire)) T.accessoire = null; if (maison && ['paille', 'capuchon', 'bonnet'].includes(T.coiffe)) T.coiffe = null; }
  if (s.contexte === 'office' && !f && T.coiffe !== 'casque') T.coiffe = null; /* à l'office, les hommes se découvrent */
  if (fete && a < 2 && P.age !== 'ancien') { T.pieces.push('ruban'); T.rubanCouleur = pris(['#b03a3a', '#3a6ab0', '#c8a040', '#3a8a4a'], cle, 42); }
  if (s.pluie && hors) { if (!['coiffe', 'atour', 'casque'].includes(T.coiffe)) { T.coiffe = 'capuchon'; T.coiffeCouleur = pris(ETOFFES[Math.min(1, a)], cle, 39); } if (!T.pieces.includes('cape')) { T.pieces.push('cape'); T.capeCouleur = a === 0 ? '#7a6e58' : pris(ETOFFES[Math.min(1, a)], cle, 40); } }
  if (s.froid && hors) { if (!T.coiffe && P.age !== 'enfant') { T.coiffe = 'bonnet'; T.coiffeCouleur = pris(ETOFFES[Math.min(1, a)], cle, 39); } if (a >= 1 && !T.pieces.includes('cape')) { T.pieces.push('cape'); T.capeCouleur = pris(ETOFFES[Math.min(1, a)], cle, 40); } if (a >= 1) T.chaussures = 'bottes'; }
  if (s.nuit && hors && !T.accessoire && a >= 1 && P.age !== 'enfant') T.accessoire = 'lanterne';
  if (s.deuil && P.age !== 'enfant') { T.deuil = true; if (a >= 1) { T.haut = '#2a2826'; if (f) T.bas = '#2e2c2a'; if (T.coiffe === 'coiffe') T.coiffeCouleur = '#3a3836'; T.pieces = T.pieces.filter((p) => p !== 'ruban' && p !== 'galon'); } else T.pieces.push('brassard'); } /* le deuil : en noir quand on le peut, un brassard sinon */
  if (s.alerte && hors && !f && P.age === 'adulte' && !noble) T.accessoire = pris(['fourche', 'hache', 'faux'], cle, 43); /* alerte : on prend ce qu'on a sous la main */
  if (s.affame) T.pale = true;
  /* --- ce que le peuple change : la mise des nains, des halfelins, des elfes */
  if (P.race === 'nain') { T.chaussures = 'bottes'; T.pieces.push('ceinturon'); T.cuir = '#3a2a1c'; if (!T.coiffe && !f && P.age !== 'enfant' && hsh(cle, 44) < 0.5 && hors) { T.coiffe = 'capuchon'; T.coiffeCouleur = pris(ETOFFES[Math.min(1, a)], cle, 39); } }
  if (P.race === 'halfelin') { T.chaussures = 'nus'; T.rapiece = a === 0; if (!f && P.age !== 'enfant' && !T.pieces.includes('tablier')) { T.pieces.push('gilet'); T.giletCouleur = pris(['#a8442e', '#c8a040', '#3a6a8a', '#5a8a3a', '#8a4a7a'], cle, 45); } if (['paille', 'capuchon'].includes(T.coiffe) && hsh(cle, 46) < 0.5) T.coiffe = null; }
  if (P.race === 'elfe') { T.rapiece = false; if (T.coiffe !== 'casque') T.coiffe = null; if (!T.pieces.includes('cape') && hors) T.pieces.push('cape'); T.capeCouleur = pris(['#5a6a58', '#4a5a50', '#6a6a5a', '#3e4e56'], cle, 47); T.chaussures = 'bottes'; T.pieces = T.pieces.filter((p) => p !== 'bourse'); if (!T.pieces.includes('galon')) { T.pieces.push('galon'); T.galonCouleur = '#c8ccd0'; } }
  return T; }

// Description complète, et ce que le portrait de dialogue en retient
export function apparenceDe(cle, sexe, ans, situation = {}) { const P = personneDe(cle, sexe, ans, situation.race), T = tenueDe(P, situation);
  if (T.pale) { P.peau = melange(P.peau, '#b8b4a4', 0.42); if (/_(moyen|fort)$/.test(P.morphologie)) P.morphologie = P.morphologie.replace(/_(moyen|fort)$/, '_mince'); } /* la faim : le teint gris, le corps amaigri */
  const chapeau = T.coiffe === 'casque' ? 'helm' : T.coiffe === 'capuchon' ? 'hood' : T.coiffe ? 'cap' : null;
  return { ...P, tenue: T, portrait: { skin: P.peau, hair: P.coiffure === 'calvitie' || P.coiffure === 'ras' ? null : P.cheveux, long: /long|tresse|chignon/.test(P.coiffure), beard: ['pleine', 'longue', 'courte', 'collier'].includes(P.barbe) ? P.cheveux : null, body: T.haut, eyes: P.visage.yeux, hat: chapeau, hatColor: T.coiffeCouleur } }; }

// Le geste qui va avec ce que fait un habitant (son activité du moment, telle que l'emploi du temps la dit)
export function gesteDe(label = '') { const l = String(label).toLowerCase();
  if (/danse/.test(l)) return 'danser'; if (/joue|marelle|osselets|court entre/.test(l)) return 'jouer';
  if (/aumône|tend la main|charité/.test(l)) return 'mendier'; if (/pique|manœuvr|exerc/.test(l)) return 'exercice';
  if (/garde la porte|monte la garde|corps de garde|veille|tient la porte|inspecte|relève les postes|ronde/.test(l)) return 'garde';
  if (/prie|prière|office|égrène/.test(l)) return 'prier'; if (/linge|lave/.test(l)) return 'laver'; if (/balai/.test(l)) return 'balayer';
  if (/fauche|sarcle|laboure|sème|cure les|récolte|glane|bois mort|oies|terres/.test(l)) return 'biner';
  if (/scie des|balaie|ménage/.test(l)) return 'balayer'; if (/tisse|coud|copie|pèse|registre du|rôles/.test(l)) return 'assis'; if (/gratte|taille une|cercle|bat le cuir|tourne un|creuse|rasoir/.test(l)) return 'marteler'; if (/cueille/.test(l)) return 'biner'; if (/scrute|attend un pli/.test(l)) return 'garde';
  if (/eau|seau|panse|attelle|linges/.test(l)) return 'porter'; if (/atelier|répare|outils/.test(l)) return 'marteler';
  if (/banc|tricote|file |boit|trinque|banquette|soupe|dîne|sieste|raconte|taille un bâton|comptes|registres|lettres|leçon/.test(l)) return 'assis';
  if (/cause|marchande|marché|reçoit|justice|étal|conseil|foire|visites|salué/.test(l)) return 'parler'; return 'repos'; }

// Le moment, d'après ce que fait un habitant et ce qui se passe autour de lui (pack V3.2). act : { at, inside, label } ;
// env : { heure, pluie, froid, fete ('joie' | 'crainte' | 'foire' | null), alerte, deuil, affame, grade }. Rend la part de
// situation qui change la tenue, et une clé : tant qu'elle ne change pas, la tenue reste la même.
export function momentDe(act = {}, env = {}) { const h = env.heure ?? 12, nuit = h >= 20.5 || h < 5.5, at = act.at, garde = !!env.grade && (at === 'gate' || at === 'plaza' && /garde|ronde|veille|surveille|relève|pique|corps de garde/.test(act.label || ''));
  const contexte = env.alerte ? (env.grade ? 'guet' : 'travail') : garde ? 'guet' : env.fete === 'joie' && h >= 8.5 && (at === 'plaza' || at === 'temple' || at === 'tavern' || at === 'home') ? 'fete' : at === 'temple' && /office|pri[eè]re|prie/.test(act.label || '') ? 'office' : at === 'tavern' ? 'soir' : at === 'home' && /atelier|travaille|répare|outils|balaie|comptes|registres|scie|gratte|taille une|cercle|bat le cuir|tourne un|tisse|coud|copie|linges|ménage/.test(act.label || '') && !env.grade ? 'travail' : at === 'home' || (env.grade && !garde) ? 'maison' : 'travail'; /* l'artisan qui travaille chez lui est au travail */
  const m = { contexte, pluie: !!env.pluie, froid: !!env.froid, nuit, deuil: !!env.deuil, alerte: !!env.alerte, affame: !!env.affame };
  return { ...m, cle: [contexte, m.pluie ? 'p' : '', m.froid ? 'f' : '', nuit ? 'n' : '', m.deuil ? 'd' : '', m.alerte ? 'a' : '', m.affame ? 'h' : ''].join('|') }; }

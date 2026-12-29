// Moteur de progression : vocations, professions, arbres. Fonctions pures sur la progression d'un personnage
// (CharacterProgression). Aucune ne modifie quoi que ce soit si une vérification échoue : on valide tout, puis on
// applique d'un bloc. Chaque achat porte un identifiant de transaction ; le rejouer ne débite pas deux fois.
// Règles : docs/systeme-vocations-professions.txt (sections 2 à 4, 10 et 16).
import { STATS, VOCATIONS, BRANCHES, TALENTS, CARRIERES, SAVOIR_FAIRE, ADMISSIONS, DEBOUCHES, RECONVERSIONS } from './catalogue.js';

export const CONFIG = { coutStat: 100, coutMetier: 200, base: [100, 100, 100, 200, 200, 200, 300, 300, 400, 500],
  bornes: { M: [1, 12], F: [1, 10], E: [1, 10], B: [1, 40], A: [1, 5] }, bornePct: [1, 95],
  profilSecours: { M: 4, CC: 30, CT: 30, F: 3, E: 3, B: 8, I: 30, A: 1, DEX: 30, CD: 30, INT: 30, CL: 30, FM: 30, SOC: 30 } };
export const SCHEMA = 1;
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
export const STAT = byId(STATS), VOCATION = byId(VOCATIONS), BRANCHE = byId(BRANCHES), TALENT = byId(TALENTS), CARRIERE = byId(CARRIERES);
const EDGE = new Map(DEBOUCHES.map((e) => [e.from + '>' + e.to, e]));
// formations exigées par certains rangs (section 4)
const FORMATION = [{ branch: 'L-MAG', from: 4, id: 'FORMATION_ARCANIQUE' }, { branch: 'L-THE', from: 5, id: 'FORMATION_RELIGIEUSE' }];
export const NIVEAU = (rang) => (rang <= 3 ? 'Initié' : rang <= 6 ? 'Confirmé' : rang <= 8 ? 'Expert' : 'Maître');

const ok = (extra = {}) => ({ ok: true, ...extra }), non = (code, message, extra = {}) => ({ ok: false, code, message, ...extra });
const stay = (p) => p.careerHistory[p.careerHistory.length - 1];

// --- Création ---------------------------------------------------------------------------------------------------------
// profil : les 14 caractéristiques de départ (ce qui manque vient du profil de secours). La profession initiale est gratuite.
export function creer(characterId, careerId, profil = {}, now = 0) { const c = CARRIERE[careerId]; if (!c) return non('METIER_INCONNU', 'Profession inconnue.'); if (c.tier !== 'I') return non('METIER_AVANCE', 'Une profession avancée ne se choisit pas à la création.');
  const p = { schemaVersion: SCHEMA, characterId, currentCareerId: careerId, creationProfile: { ...CONFIG.profilSecours, ...profil }, advancementByStat: {}, xp: 0, specializationPoints: 0,
    learnedRankByBranch: {}, learnedTalentIds: [], choicesByTalent: {}, knowHowIds: [], learnedSpellIds: [], careerHistory: [], purchaseHistory: [], claimedRewardIds: [], milestones: [], transactions: {},
    admissionProofs: [], admissionAttemptsByDestination: {}, admissionTrainingFlags: {}, persistentFlags: {}, staySeq: 0 };
  ouvrirSejour(p, careerId, now, 'CREATION'); return ok({ progression: p }); }
function ouvrirSejour(p, careerId, now, route) { p.staySeq++; p.currentCareerStayId = `${p.characterId}:s${p.staySeq}`; p.currentCareerId = careerId;
  p.careerHistory.push({ stayId: p.currentCareerStayId, careerId, route, enteredAt: now, exitedAt: null, statPurchasesCount: 0, talentPurchasesCount: 0, earnedMilestones: 0, learnedTalentIds: [], xpSpent: 0, psSpent: 0 });
  for (const k of CARRIERE[careerId].knowHow) if (!p.knowHowIds.includes(k)) p.knowHowIds.push(k); } // savoir-faire permanents, sans doublon

// --- Lecture ----------------------------------------------------------------------------------------------------------
export const carriere = (p) => CARRIERE[p.currentCareerId];
export const rang = (p, branchId) => p.learnedRankByBranch[branchId] || 0;
export const valeur = (p, stat) => (p.creationProfile[stat] ?? 0) + (p.advancementByStat[stat] || 0); // valeur permanente, hors équipement
export const aTalent = (p, id) => p.learnedTalentIds.includes(id);
export function prix(careerId, branchId, r) { const c = CARRIERE[careerId], k = c?.coefficients[branchId]; return k ? Math.ceil(CONFIG.base[r - 1] * k / 100) : null; }
// Ce que coûtent les rangs encore accessibles d'une branche, et la branche entière en théorie
export function coutsBranche(p, branchId) { const c = carriere(p), cap = c.caps[branchId] ?? 0, r0 = rang(p, branchId); let reste = 0; for (let r = r0 + 1; r <= cap; r++) reste += prix(c.id, branchId, r) || 0;
  let theorique = 0; for (let r = 1; r <= 10; r++) theorique += prix(c.id, branchId, r) || 0; return { prochain: r0 < 10 ? prix(c.id, branchId, r0 + 1) : null, reference: r0 < 10 ? CONFIG.base[r0] : null, reste, theorique }; }

// --- Récompenses ------------------------------------------------------------------------------------------------------
// Une récompense identifiée ne s'accorde qu'une fois ; `jalon` l'inscrit comme jalon significatif du séjour en cours.
export function recompenser(p, rewardId, xp = 0, ps = 0, jalon = false) { if (rewardId && p.claimedRewardIds.includes(rewardId)) return non('DEJA_ACCORDEE', 'Récompense déjà accordée.'); if (!(xp >= 0) || !(ps >= 0)) return non('MONTANT', 'Montant invalide.');
  if (rewardId) p.claimedRewardIds.push(rewardId); p.xp += Math.floor(xp); p.specializationPoints += Math.floor(ps); if (jalon) { p.milestones.push({ id: rewardId, stayId: p.currentCareerStayId }); stay(p).earnedMilestones++; } return ok({ xp: p.xp, ps: p.specializationPoints }); }

// --- Acheter un rang --------------------------------------------------------------------------------------------------
// L'état d'une case de l'arbre, avec le motif s'il y a blocage (pour l'interface et pour l'achat : mêmes règles)
export function etatTalent(p, talentId) { const t = TALENT[talentId]; if (!t) return { etat: 'inconnu' }; const c = carriere(p), b = BRANCHE[t.branchId], r0 = rang(p, t.branchId);
  if (t.rank <= r0) return { etat: 'acquis' }; if (b.vocationId !== c.vocationId) return { etat: 'ancienne', motif: 'Arbre d\'une autre vocation : consultable, non achetable.' };
  if (t.rank > r0 + 1) return { etat: 'verrouille', motif: `Il faut d'abord le rang ${t.rank - 1}.` };
  if (!c.coefficients[t.branchId] || t.rank > (c.caps[t.branchId] ?? 0)) return { etat: 'plafond', motif: `Plafond de la profession : rang ${c.caps[t.branchId] ?? 0}.` };
  const f = FORMATION.find((q) => q.branch === t.branchId && t.rank >= q.from); if (f && !p.knowHowIds.includes(f.id)) return { etat: 'formation', motif: `Formation requise : ${SAVOIR_FAIRE[f.id] ? f.id.replace('FORMATION_', 'formation ').toLowerCase() : f.id}.` };
  const cout = prix(c.id, t.branchId, t.rank); return p.specializationPoints >= cout ? { etat: 'achetable', cout } : { etat: 'ps', cout, motif: `Il manque ${cout - p.specializationPoints} PS.` }; }
export function acheterTalent(p, branchId, transactionId, choix = null, now = 0) { const b = BRANCHE[branchId]; if (!b) return non('BRANCHE_INCONNUE', 'Branche inconnue.'); if (!transactionId) return non('TRANSACTION', 'Identifiant de transaction manquant.');
  if (p.transactions[transactionId]) return ok({ rejoue: true, ps: p.specializationPoints, rang: rang(p, branchId) }); // double clic : un seul débit
  const r = rang(p, branchId) + 1; if (r > 10) return non('RANG_MAX', 'Branche déjà maîtrisée.'); const t = TALENT[b.talentIds[r - 1]], e = etatTalent(p, t.id);
  if (e.etat !== 'achetable') return non({ ancienne: 'VOCATION', verrouille: 'RANG_PRECEDENT', plafond: 'PLAFOND', formation: 'FORMATION_MANQUANTE', ps: 'PS_INSUFFISANTS' }[e.etat] || 'REFUS', e.motif || 'Achat impossible.');
  if (t.type === 'C' && !(typeof choix === 'string' && choix.length && choix.length < 40)) return non('CHOIX_REQUIS', 'Ce talent demande un choix.');
  const c = carriere(p); p.specializationPoints -= e.cout; p.learnedRankByBranch[branchId] = r; p.learnedTalentIds.push(t.id); if (t.type === 'C') p.choicesByTalent[t.id] = choix;
  const s = stay(p); s.talentPurchasesCount++; s.learnedTalentIds.push(t.id); s.psSpent += e.cout; p.transactions[transactionId] = 1;
  p.purchaseHistory.push({ transactionId, type: 'talent', targetId: t.id, rankOrStatIncrement: r, currency: 'PS', actualCost: e.cout, careerId: c.id, affinityAtPurchase: c.affinities[branchId], timestamp: now });
  return ok({ talent: t.id, cout: e.cout, ps: p.specializationPoints, rang: r }); }

// --- Acheter une caractéristique ---------------------------------------------------------------------------------------
export function etatStat(p, statId) { const s = STAT[statId]; if (!s) return { etat: 'inconnu' }; const c = carriere(p), plafond = c.plan[statId] || 0, acquis = p.advancementByStat[statId] || 0, [, max] = s.pct ? CONFIG.bornePct : CONFIG.bornes[statId] || [0, 1e9];
  if (acquis + s.step > plafond) return { etat: 'plafond', plafond, acquis, motif: plafond ? `Plan de la profession atteint (+${plafond}).` : 'Hors du plan de cette profession.' };
  if (valeur(p, statId) + s.step > max) return { etat: 'borne', plafond, acquis, motif: `Limite générale : ${max}.` };
  return p.xp >= CONFIG.coutStat ? { etat: 'achetable', plafond, acquis, cout: CONFIG.coutStat } : { etat: 'xp', plafond, acquis, cout: CONFIG.coutStat, motif: `Il manque ${CONFIG.coutStat - p.xp} XP.` }; }
export function acheterStat(p, statId, transactionId, now = 0) { if (!STAT[statId]) return non('STAT_INCONNUE', 'Caractéristique inconnue.'); if (!transactionId) return non('TRANSACTION', 'Identifiant de transaction manquant.');
  if (p.transactions[transactionId]) return ok({ rejoue: true, xp: p.xp, valeur: valeur(p, statId) }); const e = etatStat(p, statId);
  if (e.etat !== 'achetable') return non({ plafond: 'PLAFOND', borne: 'BORNE', xp: 'XP_INSUFFISANT' }[e.etat] || 'REFUS', e.motif || 'Achat impossible.');
  const s = STAT[statId]; p.xp -= e.cout; p.advancementByStat[statId] = (p.advancementByStat[statId] || 0) + s.step; const st = stay(p); st.statPurchasesCount++; st.xpSpent += e.cout; p.transactions[transactionId] = 1;
  p.purchaseHistory.push({ transactionId, type: 'stat', targetId: statId, rankOrStatIncrement: s.step, currency: 'XP', actualCost: e.cout, careerId: p.currentCareerId, affinityAtPurchase: null, timestamp: now });
  return ok({ stat: statId, valeur: valeur(p, statId), xp: p.xp }); }

// --- Changer de profession ----------------------------------------------------------------------------------------------
export function route(fromId, toId) { const e = EDGE.get(fromId + '>' + toId); if (e) return { rule: e.rule, edge: e }; if ((RECONVERSIONS[fromId] || []).includes(toId)) return { rule: 'RI', edge: null }; return null; }
export const debouches = (careerId) => [...DEBOUCHES.filter((e) => e.from === careerId).map((e) => ({ to: e.to, rule: e.rule })), ...(RECONVERSIONS[careerId] || []).map((to) => ({ to, rule: 'RI' }))];
export const acces = (careerId) => [...DEBOUCHES.filter((e) => e.to === careerId).map((e) => ({ from: e.from, rule: e.rule })), ...Object.entries(RECONVERSIONS).filter(([, l]) => l.includes(careerId)).map(([from]) => ({ from, rule: 'RI' }))];
// Plus rien à acheter dans la profession (hors manque de solde) : la sortie d'impasse vers une initiale est permise
export function impasse(p) { const c = carriere(p); if (STATS.some((s) => ['achetable', 'xp'].includes(etatStat(p, s.id).etat))) return false;
  return !VOCATION[c.vocationId].branchIds.some((b) => { const r = rang(p, b); return r < 10 && ['achetable', 'ps'].includes(etatTalent(p, BRANCHE[b].talentIds[r]).etat); }); }
const preuve = (p, toId) => p.admissionProofs.some((q) => q.destination === toId && q.stayId === p.currentCareerStayId && q.characterId === p.characterId);
// Toutes les conditions d'une candidature, chacune avec son état : l'interface les affiche, l'achat les exige
export function candidature(p, toId) { const from = carriere(p), to = CARRIERE[toId]; if (!to) return { possible: false, route: null, manques: ['ROUTE_INTERDITE'], conditions: [] }; if (toId === from.id) return { possible: false, route: null, manques: ['ROUTE_INTERDITE'], conditions: [{ code: 'ROUTE_INTERDITE', ok: false, texte: 'Vous exercez déjà cette profession.' }] };
  const r = route(from.id, toId); if (!r) return { possible: false, route: null, manques: ['ROUTE_INTERDITE'], conditions: [{ code: 'ROUTE_INTERDITE', ok: false, texte: `${to.name} n'est pas un débouché de ${from.name}.` }] };
  const s = stay(p), cond = [], add = (code, okv, texte) => cond.push({ code, ok: !!okv, texte }), achats = s.statPurchasesCount + s.talentPurchasesCount;
  add('XP_INSUFFISANT', p.xp >= CONFIG.coutMetier, `${CONFIG.coutMetier} XP (vous en avez ${p.xp})`);
  if (r.rule === 'DI') add('ACTIVITE_INSUFFISANTE', achats >= 1 || impasse(p), 'Au moins un achat (rang ou caractéristique) depuis l\'entrée dans la profession, ou plus rien à y apprendre');
  if (r.rule === 'DA') { const e = r.edge, voc = VOCATION[from.vocationId];
    add('ACTIVITE_INSUFFISANTE', s.statPurchasesCount >= 3 || s.earnedMilestones >= 3, `Trois gains de caractéristique depuis l'entrée (${s.statPurchasesCount}), ou trois jalons (${s.earnedMilestones})`);
    add('BRANCHE_AFFINITAIRE_INSUFFISANTE', voc.branchIds.some((b) => ['P', 'F'].includes(from.affinities[b]) && rang(p, b) >= 3), 'Une branche principale ou favorable de la vocation au rang 3');
    if (e.rank || e.gain) add('QUALIFICATION_INSUFFISANTE', (e.rank && rang(p, e.rank.branch) >= e.rank.min) || (e.gain && (p.advancementByStat[e.gain.stat] || 0) >= e.gain.min), [e.rank && `${BRANCHE[e.rank.branch].name} au rang ${e.rank.min}`, e.gain && `${STAT[e.gain.stat].name} +${e.gain.min} acquis`].filter(Boolean).join(', ou '));
    if (e.training) add('FORMATION_MANQUANTE', p.knowHowIds.includes(e.training), e.training === 'FORMATION_ARCANIQUE' ? 'Formation arcanique acquise' : 'Formation religieuse acquise');
    add('PREUVE_ADMISSION_MANQUANTE', preuve(p, toId), `Épreuve d'admission : ${ADMISSIONS[toId].activity} (${ADMISSIONS[toId].mentor})`); }
  if (r.rule === 'RI') { add('JALONS_INSUFFISANTS', s.earnedMilestones >= 2, `Deux jalons significatifs depuis l'entrée (${s.earnedMilestones})`); add('PREUVE_ADMISSION_MANQUANTE', preuve(p, toId), `Épreuve de reconversion : ${ADMISSIONS[toId].activity} (${ADMISSIONS[toId].mentor})`); }
  const manques = cond.filter((c) => !c.ok).map((c) => c.code); return { possible: !manques.length, route: r.rule, manques, conditions: cond, cout: CONFIG.coutMetier }; }
export function changerProfession(p, toId, transactionId, now = 0) { if (!transactionId) return non('TRANSACTION', 'Identifiant de transaction manquant.'); if (p.transactions[transactionId]) return ok({ rejoue: true, xp: p.xp, carriere: p.currentCareerId });
  const c = candidature(p, toId); if (!c.possible) return non(c.manques[0], c.conditions.filter((q) => !q.ok).map((q) => q.texte).join(' ; ') || 'Transition interdite.', { manques: c.manques });
  const s = stay(p), from = p.currentCareerId, pr = p.admissionProofs.find((q) => q.destination === toId && q.stayId === p.currentCareerStayId);
  p.xp -= CONFIG.coutMetier; s.exitedAt = now; s.xpSpent += CONFIG.coutMetier; p.transactions[transactionId] = 1;
  p.purchaseHistory.push({ transactionId, type: 'metier', targetId: toId, rankOrStatIncrement: null, currency: 'XP', actualCost: CONFIG.coutMetier, careerId: from, affinityAtPurchase: null, route: c.route, proofId: pr?.id || null, stayId: s.stayId, timestamp: now });
  ouvrirSejour(p, toId, now, c.route); return ok({ carriere: toId, route: c.route, xp: p.xp }); }

// --- Épreuve d'admission (scène de mentorat de secours) -----------------------------------------------------------------
// Un test d100 sur la caractéristique du profil, à difficulté normale. Après un échec, il faut un jalon ou un repos long
// avant de réessayer ; après deux échecs, un entraînement encadré accorde la preuve sans jet (pas de verrou aléatoire).
export function etatEpreuve(p, toId) { const a = p.admissionAttemptsByDestination[p.currentCareerStayId + '>' + toId] || { echecs: 0, attente: false }; return { acquise: preuve(p, toId), echecs: a.echecs, attente: a.attente, entrainement: a.echecs >= 2, profil: ADMISSIONS[toId] }; }
export function tenterEpreuve(p, toId, d100, now = 0) { const pr = ADMISSIONS[toId]; if (!pr || !route(p.currentCareerId, toId)) return non('ROUTE_INTERDITE', 'Aucune route vers cette profession.'); const e = etatEpreuve(p, toId); if (e.acquise) return ok({ deja: true });
  const key = p.currentCareerStayId + '>' + toId, a = (p.admissionAttemptsByDestination[key] = p.admissionAttemptsByDestination[key] || { echecs: 0, attente: false });
  const accorder = (mode) => { p.admissionProofs.push({ id: `PREUVE_${toId}:${p.currentCareerStayId}`, destination: toId, characterId: p.characterId, stayId: p.currentCareerStayId, validationMode: mode, validatedAt: now }); return ok({ reussite: true, mode }); };
  if (a.echecs >= 2) return accorder('ENTRAINEMENT'); if (a.attente) return non('ATTENTE', 'Après un échec, il faut un jalon ou un repos long avant de réessayer.');
  const base = valeur(p, pr.stat) * (STAT[pr.stat].pct ? 1 : 10), seuil = Math.max(5, Math.min(95, base)); if (!(d100 >= 1 && d100 <= 100)) return non('JET', 'Jet invalide.');
  if (d100 <= seuil) return accorder('EPREUVE'); a.echecs++; a.attente = a.echecs < 2; return ok({ reussite: false, seuil, jet: d100, echecs: a.echecs }); }
export function reposLong(p) { for (const k in p.admissionAttemptsByDestination) if (k.startsWith(p.currentCareerStayId + '>')) p.admissionAttemptsByDestination[k].attente = false; }

// --- Sauvegarde ---------------------------------------------------------------------------------------------------------
// Contrôle d'une progression chargée : rien n'est réparé en silence, les défauts sont rendus tels quels
export function verifier(p) { const d = []; if (!p || typeof p !== 'object') return ['progression absente']; if (!CARRIERE[p.currentCareerId]) d.push('profession inconnue : ' + p.currentCareerId);
  for (const [b, r] of Object.entries(p.learnedRankByBranch || {})) { if (!BRANCHE[b]) { d.push('branche inconnue : ' + b); continue; } if (!(r >= 0 && r <= 10)) d.push('rang hors limites : ' + b); for (let k = 0; k < r; k++) if (!p.learnedTalentIds.includes(BRANCHE[b].talentIds[k])) d.push('talent manquant sous le rang : ' + BRANCHE[b].talentIds[k]); }
  for (const t of p.learnedTalentIds || []) { const q = TALENT[t]; if (!q) d.push('talent inconnu : ' + t); else if ((p.learnedRankByBranch[q.branchId] || 0) < q.rank) d.push('talent au-dessus du rang : ' + t); }
  for (const s of Object.keys(p.advancementByStat || {})) if (!STAT[s]) d.push('caractéristique inconnue : ' + s); if (!(p.xp >= 0) || !(p.specializationPoints >= 0)) d.push('solde négatif'); if (!p.careerHistory?.length) d.push('historique absent'); return d; }

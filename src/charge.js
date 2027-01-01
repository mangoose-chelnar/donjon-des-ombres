// Charge : ce que chacun porte et ce qu'il peut porter. Règles pures. Les poids sont en livres de marche (une unité vaut
// à peu près un kilo) ; ils servent à la fatigue, jamais à interdire de ramasser. Les sacs de la compagnie (objets, vivres,
// or) se répartissent entre ses membres valides.
export const POIDS = { type: { weapon: 3, ranged: 4, armor: 6, trinket: 0.2, potion: 0.5, soin: 0.3, grimoire: 2, quest: 0.5, outil: 2 }, objet: { robe: 2, cuir: 6, mailles: 12, plaques: 20, arbalete: 6, pistolet: 2, baton: 2, hache: 4, marteau: 4 }, ration: 1, pieces: 0.01, barda: 4 /* couverture, gamelle, outre : ce que chacun a toujours sur le dos */ };
export const REGLES_CHARGE = { base: 16, parForce: 0.45, nain: 5, halfelin: -3, seuil: 0.7 /* part du portage au-delà de laquelle la charge pèse */, fatigue: 0.5 /* par unité de dépassement */, surcharge: 1, vitesseSurcharge: 0.85, cartes: { max: 0.25 } };
export const poidsObjet = (id, def) => def?.poids ?? POIDS.objet[id] ?? POIDS.type[def?.type] ?? 1; /* un objet peut dire son poids (tente, couvertures…) */
// Ce qu'un personnage peut porter sans peine
export function portage(c = {}) { const R = REGLES_CHARGE, r = String(c.race || '').toLowerCase(); return Math.max(8, Math.round((R.base + (c.F ?? 30) * R.parForce + (r.startsWith('nain') ? R.nain : r.startsWith('half') ? R.halfelin : 0)) * 10) / 10); }
// Le poids de ce qu'il a sur lui : armes, armure, breloque, barda
export function poidsPorte(equip = {}, definitions = () => null) { let p = POIDS.barda; for (const k of ['weapon', 'ranged', 'armor', 'trinket']) if (equip[k]) p += poidsObjet(equip[k], definitions(equip[k])); return +p.toFixed(1); }
// Le poids des sacs communs : objets, vivres, or
export function poidsSacs({ objets = [], rations = 0, pieces = 0 } = {}, definitions = () => null) { return +(objets.reduce((a, id) => a + poidsObjet(id, definitions(id)), 0) + rations * POIDS.ration + pieces * POIDS.pieces).toFixed(1); }
// La charge de chacun. membres : [{ nom, portage, porte }] (les valides) ; sacs : poids commun ; bonus : part de portage en
// plus (une carte de bivouac, plafonnée). Les sacs vont d'abord à ceux qui ont de la marge : c'est la répartition des charges.
export function repartir(membres, sacs = 0, bonus = 0) { const B = Math.min(REGLES_CHARGE.cartes.max, Math.max(0, bonus)), L = membres.map((m) => ({ ...m, portage: +(m.portage * (1 + B)).toFixed(1), sac: 0 })); let reste = sacs;
  for (let tour = 0; tour < 40 && reste > 0.01; tour++) { const libres = L.filter((m) => m.porte + m.sac < m.portage * REGLES_CHARGE.seuil - 0.01); if (!libres.length) break; const part = Math.min(reste / libres.length, Math.min(...libres.map((m) => m.portage * REGLES_CHARGE.seuil - m.porte - m.sac))); for (const m of libres) m.sac += part; reste -= part * libres.length; }
  if (reste > 0.01) { const tot = L.reduce((a, m) => a + m.portage, 0) || 1; for (const m of L) m.sac += reste * m.portage / tot; } /* au-delà, chacun prend selon sa force */
  return L.map((m) => { const total = +(m.porte + m.sac).toFixed(1), ratio = +(total / m.portage).toFixed(3); return { nom: m.nom, portage: m.portage, porte: m.porte, sac: +m.sac.toFixed(1), total, ratio, etat: etatCharge(ratio).id }; }); }
export const ETATS_CHARGE = [{ id: 'leger', nom: 'léger', seuil: 0 }, { id: 'charge', nom: 'chargé', seuil: REGLES_CHARGE.seuil }, { id: 'surcharge', nom: 'surchargé', seuil: REGLES_CHARGE.surcharge }];
export const etatCharge = (ratio) => [...ETATS_CHARGE].reverse().find((e) => ratio >= e.seuil) || ETATS_CHARGE[0];
// Ce que la charge ajoute au coût de la route (terme du facteur personnel de fatigue) et ce qu'elle retire à la marche
export const fatigueDeCharge = (ratio) => Math.max(0, ratio - REGLES_CHARGE.seuil) * REGLES_CHARGE.fatigue;
export const vitesseDeCharge = (ratios) => (ratios.length && ratios.reduce((a, r) => a + (r > REGLES_CHARGE.surcharge ? REGLES_CHARGE.vitesseSurcharge : 1), 0) / ratios.length) || 1;

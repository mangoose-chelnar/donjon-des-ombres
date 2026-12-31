import {defenseLocale} from './defense-localites.js';
import {populationsState,sectorAt} from './populations.js';
// Conséquences visibles de la simulation. L'économie et les populations savent ce qui est arrivé à chaque localité
// (dégâts d'un raid, pénurie, voisins sinistrés) ; ce module en tire l'état que le monde montre quand on y entre :
// maisons incendiées, chantiers de réparation, barricades, étals vides ou garnis, réfugiés, soldats blessés.
// Le tirage est stable : la même maison reste brûlée tant que les dégâts ne sont pas réparés.
import { economieState } from './economie-province.js';
import { ruralRecord } from './sites-ruraux-vie.js';
import { etatDepuisDonnees } from './construction-regles.js';

const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
export const tirage = (id, k) => h32(id + ':' + k);

// État d'une localité, ou null si l'économie ne la connaît pas (encore)
export function etatLocalite(id) { const e = economieState(), t = e?.settlements.find((q) => q.id === id); if (!t) return null;
  const defense=defenseLocale(populationsState(),id,sectorAt(t.x,t.z));
  const degats = t.damage || 0, penurie = t.shortageDays > 0 ? Math.min(1, 0.4 + t.shortageDays / 20) : 0;
  // réfugiés : ceux des localités voisines plus durement frappées (à moins de 12 km), accueillis ici
  let refugies = 0, origine = null, pire = 0; for (const o of e.settlements) { if (o === t || !(o.damage > 0.15) || o.damage <= degats) continue; const d = Math.hypot(o.x - t.x, o.z - t.z); if (d > 12000) continue; refugies += o.damage * Math.min(8, 2 + o.pop / 150) * (1 - d / 14000); if (o.damage > pire) { pire = o.damage; origine = o.nom; } }
  refugies = Math.min(6, Math.round(refugies));
  const pain = (t.stock?.pain || 0) + (t.stock?.grain || 0) / 1.25, prospere = !degats && !t.shortageDays && (t.foodCoverage ?? 1) >= 1 && pain > t.pop * 0.5 * 20; // trois semaines de vivres devant soi
  return { eco: t, id, nom: t.nom, degats, brulees: degats * 0.75, chantiers: degats > 0.02 ? Math.min(0.22, degats * 0.5) : 0, defense, barricades: degats > 0.12 || defense.alerte, penurie, couverture: t.foodCoverage ?? 1,
    refugies, origine, blesses: degats > 0.2 ? Math.min(4, Math.round(degats * 6)) : 0, prospere, jours: t.shortageDays || 0 }; }

// Ce que devient un bâtiment : 'brule', 'chantier', 'abandonne', 'delabre' ou null. Temples, châteaux et palais tiennent.
// Incendies et chantiers viennent des dégâts ; l'abandon et le délabrement, des mêmes dégâts et de la pénurie qui dure —
// des données de la localité entière, réparties sur ses maisons par un tirage stable, sans rien suivre maison par maison.
export const REGLES_DECLIN_BOURG = { abandon: { parDegats: 0.15, joursFranchise: 14, parJour: 1 / 120, max: 0.25 }, delabre: { parDegats: 0.2, parPenurie: 0.3, max: 0.4 } };
export function partsDeclin(etat) { const D = REGLES_DECLIN_BOURG, j = etat?.jours || 0; return { abandonne: Math.min(D.abandon.max, (etat?.degats || 0) * D.abandon.parDegats + Math.max(0, j - D.abandon.joursFranchise) * D.abandon.parJour), delabre: Math.min(D.delabre.max, (etat?.degats || 0) * D.delabre.parDegats + (etat?.penurie || 0) * D.delabre.parPenurie) }; }
export function sortDuBatiment(etat, b) { if (!etat || b.kind !== 'house') return null; const cle = `${Math.round(b.x)},${Math.round(b.z)}`;
  if (etat.degats) { const u = tirage(etat.id, cle); if (u < etat.brulees) return 'brule'; if (u < etat.brulees + etat.chantiers) return 'chantier'; }
  if ((b.use || 'house') !== 'house') return null; /* les maisons de service restent tenues : on y trouve toujours ce qu'on y cherchait */
  const P = partsDeclin(etat); if (!P.abandonne && !P.delabre) return null; const v = tirage(etat.id, 'declin:' + cle);
  return v < P.abandonne ? 'abandonne' : v < P.abandonne + P.delabre ? 'delabre' : null; }
// L'état d'un site rural pour celui qui le regarde : ses propres dégâts (raids), et ce que vit la localité dont il dépend
export function etatSiteRural(s) { const t = economieState()?.settlements.find((q) => q.id === s.parent), r = ruralRecord(populationsState(), s.id);
  return { etat: etatDepuisDonnees({ degats: r?.damage || 0, degatsLocalite: t?.damage || 0, penurie: t?.shortageDays || 0 }), prospere: !!t && !t.damage && !t.shortageDays && (t.foodCoverage ?? 1) >= 1 }; }

// Phrase d'arrivée, pour le journal
export function constat(etat, n) { if (!etat) return null; const out = [];
  if(etat.defense?.etat==='pillee')out.push('un pillage récent est signalé');else if(etat.defense?.etat==='repoussee')out.push('la défense a repoussé un raid');else if(etat.defense?.alerte)out.push('le guet est en alerte');
  if (n?.brulees) out.push(`${n.brulees} maison${n.brulees > 1 ? 's' : ''} incendiée${n.brulees > 1 ? 's' : ''}` + (n.chantiers ? `, ${n.chantiers} en réparation` : ''));
  if (etat.penurie) out.push(`les vivres manquent depuis ${etat.jours} jour${etat.jours > 1 ? 's' : ''}`);
  if (etat.refugies && etat.origine) out.push(`des réfugiés de ${etat.origine} campent sur la place`);
  return out.length ? `${etat.nom} : ${out.join(' ; ')}.` : null; }

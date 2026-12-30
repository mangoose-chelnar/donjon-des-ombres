// Marchés et étals. Module pur. Un marché n'invente rien : ses étals montrent ce que la localité produit vraiment
// (capacités de la simulation provinciale), leurs prix sont ceux du jour, un étal est garni ou vide selon les stocks
// réels, et l'on y apprend d'où viennent les convois attendus. Simple à dessein : ni achats simulés entre habitants,
// ni caisse d'étal — le commerce du joueur passe par les stocks de la localité.
import { GOODS } from './economie.js';
export const BIENS = {
  pain: { nom: 'Pain et galettes', etal: 'boulanger', couleur: '#c89a52', capacite: (t) => t.four / Math.max(1, t.pop) / 0.03, vivres: true },
  grain: { nom: 'Grains et farine', etal: 'grainetier', couleur: '#d8c078', capacite: (t) => (t.champs / Math.max(1, t.pop) / 0.12 + t.moulin / Math.max(1, t.pop) / 0.04) / 2, vivres: true },
  viande: { nom: 'Viande et salaisons', etal: 'boucher', couleur: '#9a4a40', capacite: (t) => t.elevage / Math.max(1, t.pop) / 0.008 },
  bois: { nom: 'Bois et charbon', etal: 'bûcheron', couleur: '#6a4a2a', capacite: (t) => t.foret / Math.max(1, t.pop) / 0.02 },
  outils: { nom: 'Outils et ferrures', etal: 'taillandier', couleur: '#8a8e96', capacite: (t) => t.forge / Math.max(1, t.pop) / 0.004 },
};
export const BASE = Object.fromEntries(Object.keys(BIENS).map((k) => [k, GOODS[k].base])); /* les prix de base sont ceux de la simulation, jamais recopiés */
export const REGLES_MARCHE = { jourDeMarche: 2, ouverture: 7, fermeture: 14, quotidienDes: 1500, ouvertureVille: 8, fermetureVille: 13, cher: 1.6, rare: 2.6 }; // Marktag ; en ville, quelques étals chaque jour
export const nombreEtals = (pop, rayonPlace = 10) => (rayonPlace < 8 ? 0 : pop >= 1500 ? 5 : pop >= 400 ? 3 : pop >= 120 ? 2 : 0);

// Les étals d'un lieu : ce qu'il produit le mieux d'abord, le pain toujours s'il y a un four. t : la localité.
export function composerMarche(t, n) { if (!t || n <= 0) return []; const rang = Object.keys(BIENS).map((k) => ({ k, s: BIENS[k].capacite(t) || 0 })).filter((x) => x.s > 0.05).sort((a, b) => b.s - a.s || a.k.localeCompare(b.k));
  const ordre = rang.map((x) => x.k); if (ordre.includes('pain')) { ordre.splice(ordre.indexOf('pain'), 1); ordre.unshift('pain'); } if (!ordre.length) ordre.push('pain');
  return Array.from({ length: n }, (_, i) => ({ i, bien: ordre[i % ordre.length], nom: BIENS[ordre[i % ordre.length]].nom, double: i >= ordre.length })); }

// Le marché est-il ouvert ? env : { heure, jourSemaine, fete ('foire' | 'joie' | 'crainte' | null), alerte, pop }
export function marcheOuvert(env = {}) { const R = REGLES_MARCHE, h = env.heure ?? 12; if (env.alerte) return { ouvert: false, raison: 'alerte' }; if (env.fete === 'crainte') return { ouvert: false, raison: 'crainte' };
  if (env.fete === 'foire') return { ouvert: h >= 7 && h < 19, tous: true, raison: 'foire' }; if (env.jourSemaine === R.jourDeMarche) return { ouvert: h >= R.ouverture && h < R.fermeture, tous: true, raison: 'marché' };
  if ((env.pop || 0) >= R.quotidienDes && env.jourSemaine !== 7) return { ouvert: h >= R.ouvertureVille && h < R.fermetureVille, tous: false, raison: 'quotidien' }; return { ouvert: false, raison: 'hors marché' }; }

// L'état d'un étal à cet instant : ouvert ou bâché, garni ou vide, prix du jour, ce qu'on y apprend.
// t : la localité (stock, prix, pop) ; convois : ceux de la simulation ({ to, from, good, qty }) ; noms : id → nom de lieu
export function etatEtal(etal, t, env = {}, convois = [], noms = {}) { const M = marcheOuvert({ ...env, pop: t?.pop }), B = BIENS[etal.bien], prix = t?.prix?.[etal.bien] ?? BASE[etal.bien], rel = prix / BASE[etal.bien], stock = t?.stock?.[etal.bien] ?? 0;
  const tenu = M.ouvert && (M.tous || etal.i % 2 === 0); if (!tenu) return { ouvert: false, garni: false, prix: Math.round(prix), raison: M.ouvert ? 'pas ce jour' : M.raison, texte: M.raison === 'alerte' ? "L'étal est abandonné : on a sonné l'alerte." : M.raison === 'crainte' ? 'Personne ne vend un jour pareil. Les étals sont bâchés.' : 'L’étal est bâché. Le marché se tient le Marktag, du matin à la mi-journée.' };
  const vide = stock < Math.max(1, (t?.pop || 0) * 0.002), abondance = vide ? 'vide' : rel >= REGLES_MARCHE.rare ? 'rare' : rel >= REGLES_MARCHE.cher ? 'cher' : rel <= 0.75 ? 'abondant' : 'ordinaire';
  const attendu = convois.filter((c) => c.to === t?.id && c.good === etal.bien).sort((a, b) => b.qty - a.qty)[0], parti = convois.filter((c) => c.from === t?.id && c.good === etal.bien)[0];
  const nouvelle = attendu ? ` On attend un convoi de ${noms[attendu.from] || 'la province'}.` : parti ? ` Il en part vers ${noms[parti.to] || 'la province'}.` : '';
  const dit = { vide: `« Plus rien à vendre. ${etal.bien === 'pain' || etal.bien === 'grain' ? 'Les greniers sont vides.' : 'Revenez quand les charrettes seront passées.'} »`, rare: `« ${B.nom} : ${Math.round(prix)} couronnes le lot, et encore, il n'y en aura pas pour tout le monde. »`, cher: `« ${B.nom} : ${Math.round(prix)} couronnes le lot. C'est cher, mais c'est le prix du jour. »`, abondant: `« ${B.nom} : ${Math.round(prix)} couronnes le lot seulement. On ne sait plus où les mettre ! »`, ordinaire: `« ${B.nom} : ${Math.round(prix)} couronnes le lot, comme toujours. »` }[abondance];
  return { ouvert: true, garni: !vide, abondance, prix: Math.round(prix), vivres: !!B.vivres && !vide, texte: dit + nouvelle, raison: M.raison }; }

// Y a-t-il foule ? Part des habitants qui vont au marché à cette heure (pour l'emploi du temps) : simple et crédible
export function affluence(env = {}) { const M = marcheOuvert(env); if (!M.ouvert) return 0; return M.raison === 'foire' ? 0.6 : M.tous ? 0.35 : 0.12; }

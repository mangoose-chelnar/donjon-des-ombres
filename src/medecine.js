// Médecine. Module pur. Dans l'esprit du jeu de rôle sur table : on ne guérit pas en dormant une nuit. Un blessé léger se
// remet seul, lentement ; un blessé grave a besoin qu'on s'occupe de lui ; une blessure critique sérieuse ne guérit pas
// sans quelqu'un qui sait opérer. Les premiers soins sont un test (compétence du soigneur, formé ou non, pansements) ;
// en ville, rebouteux, herboristes, sages-femmes, apothicaires, chirurgiens et prêtres vendent leur savoir.
export const REGLES_MEDECINE = { facile: 20 /* panser est une tâche courante */, maladroit: 91 /* le profane qui tire 91 ou plus aggrave */, nonForme: -20, sansPansement: -10, soiMeme: -10, maladresse: 30, rendMax: 3, horsLieu: -20, minutes: 10,
  difficulte: { mineure: 20, moderee: 10, grave: 0, tres_grave: -10, mortelle: -20 }, seule: ['mineure', 'moderee'] /* celles qui guérissent avec le seul repos */ };
// État d'un blessé : indemne, légèrement ou gravement blessé (au tiers de ses Blessures ou moins, ou porteur d'une blessure critique sérieuse)
export function etatDe(hp, max, blessures = []) { if (blessures.some((b) => !REGLES_MEDECINE.seule.includes(b.g) && !b.traitee) || hp <= Math.floor(max / 3)) return hp >= max && !blessures.length ? 'indemne' : 'grave'; return hp >= max && !blessures.length ? 'indemne' : 'leger'; }
// Blessures rendues par une nuit. Léger : deux s'il a mangé, une sinon. Grave : une seule, et seulement s'il a mangé et
// qu'on a veillé sur lui (un soigneur au bivouac, ou un lit). Un lit en rend une de plus.
export function recuperation(etat, { nourri = true, veille = false, lit = false } = {}) { if (etat === 'indemne') return 0; const base = etat === 'leger' ? (nourri ? 2 : 1) : nourri && (veille || lit) ? 1 : 0; return base + (lit ? 1 : 0); }
// Premiers soins : un test sous la compétence du soigneur. s : { competence, forme, pansement, soiMeme, bonus (au test), plus (Blessures en plus) }
export function premiersSoins(s, d100) { const R = REGLES_MEDECINE, cible = Math.max(5, Math.min(95, (s.competence || 0) + R.facile + (s.forme ? 0 : R.nonForme) + (s.pansement ? 0 : R.sansPansement) + (s.soiMeme ? R.soiMeme : 0) + (s.bonus || 0))), marge = cible - d100, reussi = d100 <= cible;
  return { cible, reussi, marge, rend: reussi ? Math.min(R.rendMax, 1 + Math.floor(marge / 20)) + (s.plus || 0) : !s.forme && d100 >= R.maladroit ? -1 : 0, maladresse: !reussi && !s.forme && d100 >= R.maladroit, hemorragieArretee: reussi }; }
// Opérer une blessure critique. Il faut savoir (chirurgie) pour les blessures graves et au-delà ; hors d'un lieu équipé, c'est plus dur.
export function operer(b, s, d100) { const R = REGLES_MEDECINE, seule = R.seule.includes(b.g); if (!seule && !s.chirurgie) return { possible: false, raison: 'il faut un chirurgien' }; if (b.traitee) return { possible: false, raison: 'déjà soignée' };
  const cible = Math.max(5, Math.min(95, (s.competence || 0) + (s.forme ? 0 : R.nonForme) + (s.equipe ? 0 : R.horsLieu) + (R.difficulte[b.g] ?? 0) + (s.bonus || 0))), reussi = d100 <= cible, rate = !reussi && d100 - cible >= R.maladresse;
  if (reussi) { b.traitee = true; b.repos = Math.max(1, Math.ceil(b.repos / 2)); b.malus = Math.max(5, Math.round(b.malus / 10) * 5); } else if (rate) b.repos++; return { possible: true, cible, reussi, rate }; }
// Une nuit pour les blessures critiques : les légères se referment d'elles-mêmes, les autres seulement une fois soignées.
// Rend { gueries, restent, bloquees } ; modifie la liste.
export function nuitBlessures(blessures, { lit = false, soigne = false } = {}) { const R = REGLES_MEDECINE; let gueries = 0, bloquees = 0; for (const b of blessures) { if (R.seule.includes(b.g) || b.traitee) b.repos -= 1 + (lit ? 1 : 0) + (soigne && R.seule.includes(b.g) ? 1 : 0); else bloquees++; }
  for (let i = blessures.length - 1; i >= 0; i--) if (blessures[i].repos <= 0) { blessures.splice(i, 1); gueries++; } return { gueries, restent: blessures.length, bloquees }; }
// Ceux qui soignent en ville. competence : leur valeur au test ; opere : jusqu'où ils savent opérer ; prix en couronnes.
const ORDRE = ['mineure', 'moderee', 'grave', 'tres_grave', 'mortelle'];
export const PRATICIENS = {
  rebouteux: { nom: 'rebouteux', competence: 45, plus: 0, opere: 'grave', soins: 2, chirurgie: 0.7, dit: '« Asseyez-vous là. Ça va tirer un peu. »' },
  sage_femme: { nom: 'sage-femme', competence: 50, plus: 0, opere: 'moderee', soins: 2, chirurgie: 0.7, dit: '« J’ai recousu pire que ça. Montrez. »' },
  herboriste: { nom: 'herboriste', competence: 50, plus: 1, opere: 'moderee', soins: 3, chirurgie: 0.8, pansements: 3, dit: '« Un cataplasme, du repos, et pas de vin. »' },
  apothicaire: { nom: 'apothicaire', competence: 55, plus: 1, opere: 'moderee', soins: 4, chirurgie: 1, pansements: 3, dit: '« Onguents et simples. Dites-moi où vous avez mal. »' },
  chirurgien: { nom: 'chirurgien-barbier', competence: 70, plus: 1, opere: 'mortelle', soins: 3, chirurgie: 1, dit: '« Rasoir, lancette ou scie : à chaque mal son outil. Qu’est-ce qui vous amène ? »' },
};
export const TARIF_OPERATION = { mineure: 4, moderee: 8, grave: 15, tres_grave: 25, mortelle: 40 };
export const saitOperer = (P, g) => ORDRE.indexOf(g) <= ORDRE.indexOf(P.opere);
export const prixOperation = (P, g) => Math.max(1, Math.round(TARIF_OPERATION[g] * P.chirurgie));
// Le prêtre : ses prières referment les plaies ; les blessures légères disparaissent, les autres sont comme opérées.
export function prieres(blessures) { for (let i = blessures.length - 1; i >= 0; i--) { const b = blessures[i]; if (REGLES_MEDECINE.seule.includes(b.g)) blessures.splice(i, 1); else if (!b.traitee) { b.traitee = true; b.repos = Math.max(1, Math.ceil(b.repos / 2)); b.malus = Math.max(5, Math.round(b.malus / 10) * 5); } } return blessures.length; }
// La compétence d'un compagnon, d'après ses talents de médecine. talents : identifiants appris ; int : son Intelligence
export function soigneurDe(int, talents = [], pretre = false) { const a = (id) => talents.includes(id); return { competence: int, forme: a('L-MED-01') || pretre, plus: (a('L-MED-03') ? 1 : 0) + (a('L-MED-10') ? 1 : 0), bonus: a('L-MED-10') ? 10 : 0, chirurgie: a('L-MED-05'), bonusChirurgie: (a('L-MED-08') ? 10 : 0) + (a('L-MED-10') ? 10 : 0) }; }

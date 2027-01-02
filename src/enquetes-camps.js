// B06 — Premier type d'objet d'enquête : les camps et les bandes de la simulation (populations.js, strategie/monde.js).
// Niveaux : rumeur (le fait « menace » du canton, déjà existant, dialogue-province.js), traces, secteur, rapport, emplacement.
import { registerDialoguePack } from './dialogue-registre.js';
import { direction } from './competences-terrain.js';
import { FACTION } from './dialogue-nouvelles.js';
import { declarerEnquete, savoirsEnquete, tirage, jourDialogue, fonctionDe } from './enquetes.js';
import './dialogue-contenu.js'; // le sujet « securite » et les packs de base doivent exister

const km = (m) => (m < 1000 ? 'à moins d’un kilomètre d’ici' : 'à ' + Math.round(m / 1000) + ' km d’ici environ');
const kmPrecis = (m) => (m < 1000 ? 'à ' + Math.round(m / 100) * 100 + ' m d’ici' : 'à ' + (Math.round(m / 100) / 10).toString().replace('.', ',') + ' km d’ici');
const ou = (c, p, precis = false) => { const dx = p.gx - c.here.gx, dz = p.gz - c.here.gz, d = Math.hypot(dx, dz); return (d < 300 ? 'tout près' : direction(dx, dz)) + ', ' + (precis ? kmPrecis(d) : km(d)); };
// Un point décalé de façon stable autour du camp, à l'intérieur du rayon annoncé (le camp reste dans le cercle)
const autour = (o, rayon, ...k) => { const a = tirage(o.id, o.site, ...k, 'a') * 2 * Math.PI, r = rayon * (.15 + .45 * tirage(o.id, o.site, ...k, 'r')); return { gx: o.gx + Math.cos(a) * r, gz: o.gz + Math.sin(a) * r }; };
const nomBande = (f) => FACTION[f] || 'bandes armées';
const effectif = (n, f) => { const h = f === 'brigands' ? 'hommes' : 'combattants', de = h === 'hommes' ? 'd’' : 'de '; return n < 15 ? 'une dizaine ' + de + h : n < 25 ? 'une vingtaine ' + de + h : n < 40 ? 'une trentaine ' + de + h : n < 70 ? 'une cinquantaine ' + de + h : 'une troupe nombreuse'; };
const quand = (c, j) => { const a = c.day - j; return a <= 0 ? 'aujourd’hui' : a === 1 ? 'hier' : 'il y a ' + a + ' jours'; };
// Le dernier jour d'un cycle régulier (observation renouvelée tant que l'objet reste là), à partir d'un premier jour
const cycle = (premier, periode, day) => (premier > day ? null : premier + periode * Math.floor((day - premier) / periode));

// Qui fait quoi (métiers.js ; à défaut, le titre)
const BOIS = /\b(bucheron|charbonnier|scieur|eclaireur|berger|chasseur|braconnier|forestier|garde-chasse)\b/;
const GARNISON = /\b(garde|sergent|officier|veteran|sentinelle|patrouilleur|milicien|recrue|capitaine|soldat)\b/;
const CHEFS = /\b(sergent|officier|veteran|capitaine)\b/;
const AUTORITE = /\b(bourgmestre|bailli|seigneur|intendant|noble)\b/;
const MARGE = /\b(contrebandier|contrebandiere)\b/;
export const RAYON_CAMP = 12000; // hors du secteur et des voisins, au-delà de cette distance, aucun PNJ d'ici n'a de raison de connaître un camp
export const CONTREBANDE = { km: 6, jours: 7, chance: { brigands: .55, autre: .3 } }; // éligibilité validée (6 km, 7 jours) ; l'acquisition reste un tirage
export const TRACES = { periode: 14, delai: 3, chance: { eclaireur: .55, autre: .4 }, km: 5 };

declarerEnquete('camp', {
  topic: 'securite',
  // Les camps réels de la simulation (populations.js), là où ils sont installés aujourd'hui, dans le voisinage
  objets: (c) => { const S = c.sim, out = []; if (!S?.spots || !S.sites) return out;
    for (const p of S.spots) { const at = S.sites[p.id]; if (p.kind !== 'camp' || p.status === 'detruit' || !(p.pop > 0) || !Array.isArray(at) || p.faction === 'empire') continue;
      const d = Math.hypot(at[0] - c.here.gx, at[1] - c.here.gz), voisin = c.sector && (p.sector === c.sector.id || (c.sector.neighbors || []).includes(p.sector)); if (d > RAYON_CAMP && !voisin) continue; // son secteur et les voisins (garnison, autorité), ou à portée
      out.push({ id: p.id, faction: p.faction, pop: p.pop, sector: p.sector, gx: at[0], gz: at[1], d, site: Math.round(at[0] / 50) + '_' + Math.round(at[1] / 50), depuis: jourDialogue(S, c.day, p.depuis ?? 0) }); }
    return out; },
  niveaux: {
    // Des traces : un homme des bois qui travaille dans le secteur du camp peut tomber dessus ; chaque indice a sa chance
    traces: { rang: 1, rayon: 3000, secret: .3, qualite: .8, ttl: 20, temoin: true, metiers: (f) => BOIS.test(f),
      savoir: (npc, c, o, id) => { if (!(o.sector === c.sector?.id || o.d <= TRACES.km * 1000)) return null;
        const p = /eclaireur/.test(fonctionDe(npc)) ? TRACES.chance.eclaireur : TRACES.chance.autre, out = [];
        for (const indice of ['foyer', 'passages', 'coupes']) {
          const n = Math.floor((c.day - o.depuis) / TRACES.periode);
          for (let k = n; k >= Math.max(0, n - 6); k--) { if (tirage(id, o.id, o.site, indice, k) >= p) continue;
            const j = o.depuis + k * TRACES.periode + Math.floor(tirage(id, o.id, o.site, indice, k, 'j') * TRACES.periode);
            if (j > c.day || j < o.depuis + TRACES.delai) continue;
            out.push({ jour: j, indice, source: 'ce que j’ai vu dans les bois', raison: 'travail', ...autour(o, 1500, indice) }); break; }
        }
        return out; },
      texte: (o, s, c) => { const l = ou(c, s), T = { foyer: 'J’ai trouvé les cendres d’un grand feu, et ce n’était pas celui d’un charbonnier, ' + l + '.', passages: 'Des sentiers ont été piétinés par beaucoup de monde, ' + l + '. Pas des bêtes.', coupes: 'Quelqu’un abat du jeune bois et pose des collets, ' + l + '. Ce n’est aucun de nous.' };
        return { detail: T[s.indice], short: 'J’ai vu des traces suspectes dans les bois.', court: 'des traces dans les bois (' + { foyer: 'un feu', passages: 'des passages', coupes: 'des coupes' }[s.indice] + ')' }; } },
    // Le secteur des recherches : la garnison sait où chercher quand ses patrouilles ont réellement signalé la bande
    secteur: { rang: 2, rayon: 1500, secret: .5, qualite: .8, ttl: 20, metiers: (f) => GARNISON.test(f),
      savoir: (npc, c, o, id) => { const S = c.sim, q = S.sectors?.[o.sector], ici = c.sector; if (!q || !ici || !(o.sector === ici.id || (ici.neighbors || []).includes(o.sector))) return null;
        if (!((q.intel?.[o.faction] ?? 0) >= 3) || !Number.isInteger(q.lastReport)) return null;
        const j = jourDialogue(S, c.day, q.lastReport); if (j < o.depuis) return null; // un rapport d'avant l'installation ne dit rien de ce camp-ci
        if (!CHEFS.test(fonctionDe(npc)) && tirage(id, o.id, o.site, 'secteur', j) >= .7) return null; // toute la garnison n'est pas mise dans la confidence
        return { jour: j, source: 'les rapports des patrouilles', raison: 'rapport de patrouille', ...autour(o, 1500, 'secteur', j) }; },
      texte: (o, s, c) => ({ detail: 'Les patrouilles ont signalé des ' + nomBande(o.faction) + ' ' + ou(c, s) + '. C’est dans ce secteur que nous cherchons.', short: 'Les patrouilles cherchent une bande dans les environs.', distorted: 'Il y aurait des ' + nomBande(o.faction) + ' partout dans la région, à entendre les patrouilles.', court: 'le secteur des recherches de la garnison' }) },
    // Le rapport confidentiel : seulement l'autorité du secteur, et seulement si la garnison a réellement fait un rapport
    rapport: { rang: 2, rayon: 1500, secret: .8, qualite: .82, ttl: 30, metiers: (f) => AUTORITE.test(f),
      savoir: (npc, c, o) => { const S = c.sim; if (!c.sector || o.sector !== c.sector.id) return null;
        const e = (S.events || []).findLast?.((x) => x.type === 'alerte_imperiale' && x.secteur === o.sector && x.faction === o.faction && jourDialogue(S, c.day, x.jour) >= o.depuis);
        if (!e) return null; const j = jourDialogue(S, c.day, e.jour);
        return { jour: j, source: 'le rapport de la garnison', raison: 'rapport reçu', pop: o.pop, ...autour(o, 1500, 'rapport', e.jour) }; },
      texte: (o, s, c) => ({ detail: 'Le rapport de la garnison, reçu ' + quand(c, s.jour) + ', fait état d’' + effectif(s.pop ?? o.pop, o.faction) + ' — des ' + nomBande(o.faction) + ' — retranchés ' + ou(c, s) + '.', short: 'La garnison m’a fait un rapport. Il n’est pas destiné au public.', court: 'le rapport de la garnison' }) },
    // L'emplacement exact : un contrebandier qui vit près d'un camp installé ; éligible ne veut pas dire informé
    emplacement: { rang: 3, rayon: 0, secret: .85, qualite: .9, ttl: 40, temoin: true, cache: true, metiers: (f) => MARGE.test(f),
      savoir: (npc, c, o, id) => { if (o.d > CONTREBANDE.km * 1000 || c.day - o.depuis < CONTREBANDE.jours) return null;
        const brig = o.faction === 'brigands'; if (tirage(id, o.id, o.site, 'emplacement') >= (brig ? CONTREBANDE.chance.brigands : CONTREBANDE.chance.autre)) return null;
        const j = cycle(o.depuis + CONTREBANDE.jours + Math.floor(tirage(id, o.id, o.site, 'emplacement', 'j') * 7), 7, c.day) /* il les revoit chaque semaine */; if (j == null) return null;
        return { jour: j, source: brig ? 'mes affaires avec eux' : 'les sentiers que je suis seul à prendre', raison: brig ? 'commerce' : 'sentiers', gx: o.gx, gz: o.gz }; },
      texte: (o, s, c) => { const l = ou(c, s, true), faux = (() => { const D = ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'], i = D.indexOf(direction(s.gx - c.here.gx, s.gz - c.here.gz)); return D[(i + 3 + 8) % 8]; })();
        return { detail: (s.raison === 'commerce' ? 'Je fais affaire avec eux, de temps en temps. ' : 'Je passe par des sentiers où personne ne va. ') + 'Leur camp est ' + l + '. Vous ne le tenez pas de moi.', short: 'Je sais où ils se terrent. Ça ne regarde personne.', distorted: 'Leur camp ? Quelque part ' + faux + ', dans les bois. Je n’en sais pas plus.', court: 'le camp des ' + nomBande(o.faction) }; } }
  }
});
registerDialoguePack({ id: 'enquetes', description: 'B06 : ce que chaque habitant sait d’un camp caché, comment il le sait et avec quelle précision',
  providers: [{ id: 'camps', topics: ['securite'], read: (c) => savoirsEnquete('camp', c) }] });

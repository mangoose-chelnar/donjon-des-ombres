// Découvertes de la compagnie : ce qu'elle a repéré ou compris elle-même (un camp, des traces de bêtes, ce qui dort sous un
// lieu, un second accès). Un carnet, pas un simulateur : chaque entrée vient d'un état réel du monde (un groupe de la
// simulation, un souterrain du lieu), avec ce que la compagnie en croit (sûr, incertain) et, à part, si c'est exact
// (jamais montré). Le carnet alimente le journal, la carte, et le contrat de faits : une découverte signalée à un
// habitant devient un fait de ce lieu (ouï-dire de la compagnie), qui voyage ensuite par le réseau des nouvelles.
import { registerDialoguePack } from './dialogue-registre.js';
import './dialogue-contenu.js'; // les sujets de base (sécurité, nature, lieux, souterrains) doivent exister

export function etatDecouvertes(flags) { if (!flags.decouvertes || flags.decouvertes.v !== 1) flags.decouvertes = { v: 1, liste: [] }; return flags.decouvertes; }
const RANG = { 'sûr': 2, incertain: 1 };
// d : { cle, type, topic, texte, court, gx, gz, rayon, jour, par, certitude ('sûr'|'incertain'), exact (bool), ref, lieuNom }
// Une même chose se note une fois ; une meilleure lecture remplace une moins bonne (une erreur peut être corrigée).
export function noterDecouverte(flags, d) {
  const S = etatDecouvertes(flags), i = S.liste.findIndex((x) => x.cle === d.cle);
  if (i >= 0) { const v = S.liste[i]; if (RANG[d.certitude] < RANG[v.certitude] || (RANG[d.certitude] === RANG[v.certitude] && (v.exact || !d.exact) && !(d.rayon < v.rayon))) return null; /* B06 : une indication plus précise de la même source remplace la plus vague */ S.liste[i] = { ...v, ...d, corrige: !v.exact && d.exact ? d.jour : v.corrige, signale: v.signale }; return S.liste[i]; }
  S.liste.push(d); if (S.liste.length > 200) S.liste.splice(S.liste.findIndex((x) => x.type !== 'passage'), 1); return d;
}
export const decouvertes = (flags, type = null) => (flags.decouvertes?.liste || []).filter((d) => !type || d.type === type);
export const decouverte = (flags, cle) => (flags.decouvertes?.liste || []).find((d) => d.cle === cle) || null;
// Raconter une découverte dans un lieu : elle y devient un fait, une fois par lieu
export function signaler(flags, cle, lieu, jour) { const d = decouverte(flags, cle); if (!d) return false; d.signale ??= {}; if (d.signale[lieu] != null) return false; d.signale[lieu] = jour; return true; }

// Contrat de faits : ce que la compagnie a raconté ici. Ouï-dire (hops 1), qualité selon ce qu'elle en croyait ; une
// découverte erronée se répète comme telle, et un habitant n'en sait jamais plus que ce qu'on lui a dit.
export function faitsSignales(c) {
  const lieu = c.here?.id ?? c.placeId, out = [];
  for (const d of c.decouvertes?.liste || []) { const j = d.signale?.[lieu]; if (j == null || j > c.day) continue;
    // Une confidence d'habitant (B06) redite par la compagnie reste un ouï-dire de seconde main, qui ne court pas le pays
    out.push({ key: 'cie:' + d.cle, topic: d.topic, day: j, quality: d.ouidire ? .5 : d.certitude === 'sûr' ? .8 : .55, ttl: 20, hops: d.ouidire ? 2 : 1, source: 'la compagnie (conversation)', news: d.type === 'camp', secret: d.ouidire ? .3 : .1, urgency: d.type === 'camp' ? .7 : .3,
      detail: (d.ouidire ? 'Des voyageurs le tiennent de quelqu’un : ' : 'Des voyageurs l’ont vu de leurs yeux : ') + d.texte, short: 'Des voyageurs parlent de ' + d.court + '.', lieu: d.lieuNom || undefined, ref: d.ref && d.exact ? { ...d.ref } : undefined }); } // une lecture fausse se répète, mais ne fait lever aucune mission
  return out;
}
registerDialoguePack({ id: 'decouvertes', description: 'Ce que la compagnie a repéré et raconté aux habitants (camps, traces, souterrains)',
  topics: { signalements: { label: 'Ce que des voyageurs ont signalé', words: 'signale signalement voyageurs vu repere camp traces passage souterrain', aliases: ['qu est ce qu on vous a signale', 'des voyageurs ont vu'], knowledge: 'rumeurs', skills: { garde: .8, aubergiste: .8, notable: .7, marchand: .6 } } },
  providers: [{ id: 'signalees', topics: ['signalements', 'securite', 'nature', 'lieux', 'souterrains'], news: true, read: (c) => faitsSignales(c).flatMap((f) => [f, { ...f, key: f.key + ':s', topic: 'signalements', ref: undefined }]) }] });

// Pour la carte : les repères de la compagnie (position et incertitude), sans dire s'ils sont exacts
export const reperesCarte = (flags) => decouvertes(flags).filter((d) => Number.isFinite(d.gx)).map((d) => ({ gx: d.gx, gz: d.gz, rayon: d.rayon || 0, type: d.type, nom: d.court, sur: d.certitude === 'sûr' }));

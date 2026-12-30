// Format commun des sauvegardes. Module pur. Une partie est faite de deux documents — la « partie » (compagnie, lieux
// connus, registres des habitants) et la « province » (populations, économie, guerre souterraine) — qui portent la même
// marque { id, seq } : l'identifiant de la partie, fixé à sa création, et le numéro de la sauvegarde. Les stockages
// (navigateur, IndexedDB, disque) gardent le même état de référence ; au chargement on prend la plus récente sauvegarde
// valide, et une province n'est acceptée que si elle appartient à la même partie.
export const FORMAT = 'donjon-des-ombres', VERSION_ENVELOPPE = 1;
// Somme de contrôle d'un texte (FNV-1a sur 32 bits, plus la longueur) : détecte un fichier tronqué ou altéré
export function somme(t) { if (t == null) return null; let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0') + ':' + t.length; }
export const nouvelId = (alea = Math.random, maintenant = Date.now()) => 'p' + maintenant.toString(36) + Math.floor(alea() * 2176782336).toString(36).padStart(6, '0');
export const marqueDe = (partie) => { const m = partie?.flags?.sauvegarde; return m && typeof m.id === 'string' ? { id: m.id, seq: m.seq | 0 } : null; };
// La marque portée par le texte d'une province, lue sans l'analyser en entier (elle pèse plus d'un mégaoctet)
export function marqueProvince(texte) { if (typeof texte !== 'string') return null; const m = /"sauvegarde":\{"id":"([^"\\]+)","seq":(\d+)\}/.exec(texte); return m ? { id: m[1], seq: +m[2] } : null; }
// Une partie a-t-elle la forme attendue ? Rend null si oui, sinon la raison.
export function defautPartie(d) { if (!d || typeof d !== 'object') return 'vide'; if (!Array.isArray(d.party) || !d.party.length) return 'sans compagnie'; if (d.party.some((c) => !c || typeof c.name !== 'string' || !c.stats)) return 'compagnon illisible'; if (!Number.isFinite(d.time)) return 'sans date'; if (!Number.isFinite(d.gold) || !Array.isArray(d.bag)) return 'sans bourse ni sac'; if (d.flags != null && typeof d.flags !== 'object') return 'état illisible'; if (!d.pos || !Number.isFinite(d.pos.x) || !Number.isFinite(d.pos.z)) return 'sans position'; return null; }
// La province convient-elle à cette partie ? 'ok' | 'ancienne' (sans marque : sauvegarde d'avant le format commun) |
// 'avance' (même partie, mais écrite après : acceptée, elle a quelques heures d'avance) | 'etrangere' (autre partie : refusée)
export function accordProvince(marque, texte) { const p = marqueProvince(texte); if (!p) return 'ancienne'; if (!marque) return 'ancienne'; if (p.id !== marque.id) return 'etrangere'; return p.seq > marque.seq ? 'avance' : 'ok'; }
// L'enveloppe : la partie complète en un seul texte, pour l'exporter, l'importer ou l'écrire d'un bloc sur le disque
export function enveloppe(partie, province = null) { const tp = JSON.stringify(partie), m = marqueDe(partie); return JSON.stringify({ format: FORMAT, enveloppe: VERSION_ENVELOPPE, id: m?.id ?? null, seq: m?.seq ?? 0, v: partie.v ?? null, sommes: { partie: somme(tp), province: somme(province) }, partie: tp, province }); }
// Ouvre un texte de sauvegarde, quel que soit son âge : enveloppe, ou partie seule (anciens exports et stockages).
// Rend { ok, partie, province, marque, ancien, raison }.
export function ouvrir(texte) { let d; if (typeof texte !== 'string' || !texte) return { ok: false, raison: 'vide' }; try { d = JSON.parse(texte); } catch (e) { return { ok: false, raison: 'texte tronqué ou altéré' }; }
  if (d && d.format === FORMAT) { if (typeof d.partie !== 'string' || somme(d.partie) !== d.sommes?.partie) return { ok: false, raison: 'partie altérée (somme de contrôle)' }; let partie; try { partie = JSON.parse(d.partie); } catch (e) { return { ok: false, raison: 'partie illisible' }; } const def = defautPartie(partie); if (def) return { ok: false, raison: def };
    let province = typeof d.province === 'string' ? d.province : null, note = null; if (province && somme(province) !== d.sommes?.province) { province = null; note = 'province altérée : elle sera reconstruite'; } else if (province && accordProvince(marqueDe(partie), province) === 'etrangere') { province = null; note = 'province d’une autre partie : écartée'; }
    return { ok: true, partie, province, marque: marqueDe(partie), ancien: false, note }; }
  const def = defautPartie(d); return def ? { ok: false, raison: def } : { ok: true, partie: d, province: null, marque: marqueDe(d), ancien: true, note: null }; }
// La province d'une enveloppe, si sa propre somme est juste — même quand la partie voisine est abîmée : on sauve ce qui peut l'être
export function provinceDe(texte) { try { const d = JSON.parse(texte); return d?.format === FORMAT && typeof d.province === 'string' && somme(d.province) === d.sommes?.province ? d.province : null; } catch (e) { return null; } }
// Parmi plusieurs copies de la partie (dans l'ordre de préférence), la plus récente qui soit valide. Les copies d'une
// autre partie que la première valide sont écartées : on ne mélange pas deux parties.
export function choisirPartie(candidats) { const lus = candidats.map((c, i) => ({ ...c, rang: i, o: ouvrir(c.texte) })), bons = lus.filter((c) => c.o.ok); if (!bons.length) return { choix: null, ecartes: lus.map((c) => ({ source: c.source, raison: c.o.raison })) };
  const id = bons[0].o.marque?.id ?? null, memes = bons.filter((c) => (c.o.marque?.id ?? null) === id), choix = memes.slice().sort((a, b) => (b.o.marque?.seq ?? -1) - (a.o.marque?.seq ?? -1) || a.rang - b.rang)[0];
  return { choix: { source: choix.source, ...choix.o }, ecartes: lus.filter((c) => c !== choix && (!c.o.ok || (c.o.marque?.id ?? null) !== id)).map((c) => ({ source: c.source, raison: c.o.ok ? 'autre partie' : c.o.raison })) }; }
// Parmi plusieurs copies de la province, la plus récente qui appartienne à la partie et se lise. lisible : (texte) => booléen
export function choisirProvince(marque, candidats, lisible = (t) => { try { return !!JSON.parse(t); } catch (e) { return false; } }) { const ecartes = [], bons = [];
  candidats.forEach((c, rang) => { if (typeof c.texte !== 'string' || !c.texte) return; const a = accordProvince(marque, c.texte); if (a === 'etrangere') return ecartes.push({ source: c.source, raison: 'autre partie' }); bons.push({ ...c, rang, accord: a, seq: marqueProvince(c.texte)?.seq ?? -1 }); });
  for (const c of bons.sort((a, b) => b.seq - a.seq || a.rang - b.rang)) { if (lisible(c.texte)) return { choix: { source: c.source, texte: c.texte, accord: c.accord, seq: c.seq }, ecartes }; ecartes.push({ source: c.source, raison: 'illisible' }); } return { choix: null, ecartes }; }

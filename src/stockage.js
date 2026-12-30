// Stockage de la partie dans IndexedDB (navigateur) : pas de plafond à 5 Mo comme le stockage local. La partie y est
// rangée en morceaux : « partie » (tout sauf les registres des lieux) et un enregistrement par localité (« reg:<lieu> »),
// réécrit seulement quand ce lieu a changé. La lecture recompose la partie. Sans IndexedDB, tout renvoie null.
const BASE = 'donjon-des-ombres', MAGASIN = 'sauvegarde'; let ouverte = null; const ecrits = new Map();
function ouvrir() { if (ouverte) return ouverte; ouverte = new Promise((res) => { try { if (typeof indexedDB === 'undefined') return res(null); const r = indexedDB.open(BASE, 1); r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } }); return ouverte; }
const tx = async (mode, f) => { const db = await ouvrir(); if (!db) return null; return new Promise((res) => { try { const t = db.transaction(MAGASIN, mode), q = f(t.objectStore(MAGASIN)); t.oncomplete = () => res(q && 'result' in q ? q.result : true); t.onerror = t.onabort = () => res(null); } catch (e) { res(null); } }); };
export const idbEcrire = (cle, texte) => tx('readwrite', (s) => s.put(texte, cle)), idbLire = (cle) => tx('readonly', (s) => s.get(cle)), idbCles = () => tx('readonly', (s) => s.getAllKeys()), idbSupprimer = (cle) => tx('readwrite', (s) => s.delete(cle));
/* Sépare une partie en morceaux : { partie (sans les registres), registres: { lieu: registre } } */
export function decouper(d) { const lieux = d?.flags?.dyn?.lieux || {}; return { partie: d?.flags?.dyn ? { ...d, flags: { ...d.flags, dyn: { ...d.flags.dyn, lieux: {}, lieuxAilleurs: Object.keys(lieux) } } } : d, registres: lieux }; }
export function recomposer(partie, registres) { if (!partie?.flags?.dyn) return partie; const { lieuxAilleurs, ...dyn } = partie.flags.dyn; return { ...partie, flags: { ...partie.flags, dyn: { ...dyn, lieux: { ...dyn.lieux, ...registres } } } }; }
/* Écrit la partie, ses registres modifiés, la province (si elle est donnée) et le manifeste en UNE transaction : la base
   contient toujours un état entier, celui d'avant ou celui d'après, jamais un mélange (fermeture brutale comprise). */
export async function ecrirePartie(d, province = null) { const { partie, registres } = decouper(d), cles = (await idbCles()) || [], neufs = [], m = d?.flags?.sauvegarde || null;
  for (const zid in registres) { const t = JSON.stringify(registres[zid]); if (ecrits.get(zid) !== t) neufs.push([zid, t]); } /* seuls les lieux qui ont changé sont réécrits */
  const ok = await tx('readwrite', (s) => { for (const [zid, t] of neufs) s.put(t, 'reg:' + zid); for (const k of cles) if (String(k).startsWith('reg:') && !(String(k).slice(4) in registres)) s.delete(k); /* une nouvelle partie n'hérite pas des lieux de l'ancienne */
    if (province) s.put(province, 'province'); s.put(JSON.stringify({ id: m?.id ?? null, seq: m?.seq ?? 0 }), 'manifeste'); return s.put(JSON.stringify(partie), 'partie'); });
  if (!ok) return null; for (const [zid, t] of neufs) ecrits.set(zid, t); return neufs.length; }
export const lireProvince = () => idbLire('province').then((t) => (typeof t === 'string' ? t : null), () => null);
export async function lirePartie() { const brut = await idbLire('partie'); if (!brut) return null; let partie; try { partie = JSON.parse(brut); } catch (e) { return null; } const registres = {};
  for (const zid of partie?.flags?.dyn?.lieuxAilleurs || []) { const t = await idbLire('reg:' + zid); if (t) try { registres[zid] = JSON.parse(t); ecrits.set(zid, t); } catch (e) { /* registre illisible : le lieu sera recréé */ } }
  return recomposer(partie, registres); }

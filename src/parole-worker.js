// Worker du modèle de parole : le calcul ne bloque jamais l'image du jeu. La génération avance jeton par jeton et rend
// la main entre deux pas : une demande annulée (question suivante, fermeture du dialogue) s'arrête vraiment.
import { lireModele } from './parole-modele.js';
let modele = null, enCours = null;
const annulees = new Set(), file = [], pause = () => new Promise((r) => setTimeout(r, 0));
async function traiter() {
  if (enCours) return;
  while (file.length) {
    const data = file.shift(); if (annulees.delete(data.id)) continue; enCours = data.id;
    let texte = null; // trois essais au plus : une réplique refusée par le contrôle laisse place à un autre tirage
    try {
      for (let essai = 0; essai < 3 && !texte && modele && !annulees.has(data.id); essai++) {
        const it = modele.repondrePas(data.demande, { graine: data.graine + essai * 101 });
        for (let r = it.next(), n = 0; ; r = it.next(), n++) { if (r.done) { texte = r.value; break; } if (n % 4 === 3) { await pause(); if (annulees.has(data.id)) break; } }
      }
    } catch (e) { texte = null; }
    enCours = null;
    if (annulees.delete(data.id)) continue; // personne n'attend plus cette réplique
    self.postMessage({ type: 'reponse', id: data.id, texte });
  }
}
self.onmessage = async ({ data }) => {
  if (data.type === 'charger') {
    try { const r = await fetch(data.url); if (!r.ok) throw new Error('poids absents (' + r.status + ')'); modele = lireModele(await r.arrayBuffer()); self.postMessage({ type: 'pret', msParJeton: modele.vitesse() }); }
    catch (e) { self.postMessage({ type: 'erreur', message: String(e?.message || e) }); }
    return;
  }
  if (data.type === 'annuler') { if (enCours === data.id || file.some((d) => d.id === data.id)) annulees.add(data.id); return; }
  if (data.type === 'parler') { file.push(data); traiter(); }
};

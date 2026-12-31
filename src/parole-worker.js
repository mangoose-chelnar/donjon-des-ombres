// Worker du modèle de parole : le calcul ne bloque jamais l'image du jeu.
import { lireModele } from './parole-modele.js';
let modele = null;
self.onmessage = async ({ data }) => {
  if (data.type === 'charger') {
    try { const r = await fetch(data.url); if (!r.ok) throw new Error('poids absents (' + r.status + ')'); modele = lireModele(await r.arrayBuffer()); self.postMessage({ type: 'pret' }); }
    catch (e) { self.postMessage({ type: 'erreur', message: String(e?.message || e) }); }
    return;
  }
  if (data.type === 'parler') {
    let texte = null; // trois essais au plus : une réplique refusée par le contrôle laisse place à un autre tirage
    try { for (let essai = 0; essai < 3 && !texte && modele; essai++) texte = modele.repondre(data.demande, { graine: data.graine + essai * 101 }); } catch (e) { texte = null; }
    self.postMessage({ type: 'reponse', id: data.id, texte });
  }
};

// Démarrage : charge le contenu (base + extensions), puis lance le rendu et l'interface.
import { loadContent } from './registry.js';
import * as Game from './game.js';
import { initUI } from './ui.js';
import { DB } from './registry.js';
import { preloadModels, modelsOf } from './models.js';
import { zoneModels } from './world.js';
import { generateInteriors } from './interiors.js';
import { initProvince } from './province.js';
import LOCALITES from '../content/stirland-localites.js';
import RIVIERES from '../content/stirland-rivieres.js';
import { initRivers } from './rivers.js';

async function main() {
  const canvas = document.getElementById('view');
  await loadContent();
  generateInteriors();
  // Province de base, plus les localités et les rivières apportées par des extensions (autres provinces)
  initRivers([...RIVIERES, ...(DB.rivieres || [])]);
  initProvince([...LOCALITES, ...(DB.localites || [])]);
  const need = [...zoneModels(), ...Object.values(DB.monsters).flatMap((d) => modelsOf(d.art))];
  const boot = document.getElementById('boot');
  await preloadModels(need, (n, total) => { if (boot) boot.textContent = `Chargement des modèles… ${n}/${total}`; });
  try { Game.initRenderer(canvas); } catch (e) { throw new Error('WebGL indisponible sur cet appareil (' + e.message + ')'); }
  Game.initInput(canvas);
  // Conserve la partie quand la page est republiée (hébergement en artefact) ; facultatif.
  const hot = window.claude?.hot;
  try { hot?.snapshot?.(() => (Game.G.started ? Game.serialize() : {})); Game.setMemSave(hot?.data); } catch (e) { /* facultatif */ }
  await Promise.race([Game.idbSave(), new Promise((r) => setTimeout(r, 1500))]).catch(() => {}); /* partie gardée dans IndexedDB, si le stockage local n'a rien ou n'a qu'une partie tronquée */
  await Promise.race([Game.diskSave(), new Promise((r) => setTimeout(r, 1500))]).catch(() => {}); // partie gardée sur disque par « node serveur.js », si le navigateur n'en a pas
  initUI();
  requestAnimationFrame(Game.frame);
  try { hot?.ready?.((d) => { if (!Game.G.started) { Game.setMemSave(d); initUI.title?.(); } }); } catch (e) { /* facultatif */ }
  addEventListener('pagehide', () => Game.save(true, true));
  window.__game = Game; // pratique pour le débogage et les extensions
}
main().catch((e) => { console.error(e); window.bootError?.(e.message || String(e)); });

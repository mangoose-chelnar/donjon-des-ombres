// Démarrage : charge le contenu (base + extensions), puis lance le rendu et l'interface.
import { loadContent } from './registry.js';
import * as Game from './game.js';
import { initUI } from './ui.js';

async function main() {
  const canvas = document.getElementById('view');
  await loadContent();
  try { Game.initRenderer(canvas); } catch (e) { throw new Error('WebGL indisponible sur cet appareil (' + e.message + ')'); }
  Game.initInput(canvas);
  // Conserve la partie quand la page est republiée (hébergement en artefact) ; facultatif.
  const hot = window.claude?.hot;
  try { hot?.snapshot?.(() => (Game.G.started ? Game.serialize() : {})); Game.setMemSave(hot?.data); } catch (e) { /* facultatif */ }
  initUI();
  requestAnimationFrame(Game.frame);
  try { hot?.ready?.((d) => { if (!Game.G.started) { Game.setMemSave(d); initUI.title?.(); } }); } catch (e) { /* facultatif */ }
  addEventListener('pagehide', () => Game.save(true));
  window.__game = Game; // pratique pour le débogage et les extensions
}
main().catch((e) => { console.error(e); window.bootError?.(e.message || String(e)); });

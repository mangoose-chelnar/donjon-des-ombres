// Démarrage : charge le contenu (base + extensions), puis lance le rendu et l'interface.
import { loadContent } from './registry.js';
import * as Game from './game.js';
import { initUI } from './ui.js';

const canvas = document.getElementById('view');
await loadContent();
Game.initRenderer(canvas);
Game.initInput(canvas);

// Conserve la partie quand la page est republiée (hébergement en artefact).
const hot = window.claude?.hot;
try { hot?.snapshot?.(() => (Game.G.started ? Game.serialize() : {})); } catch (e) { /* facultatif */ }
const boot = (d) => { Game.setMemSave(d); initUI(); requestAnimationFrame(Game.frame); };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
addEventListener('pagehide', () => Game.save(true));
window.__game = Game; // pratique pour le débogage et les extensions

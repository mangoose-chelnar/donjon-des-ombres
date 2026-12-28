// Trace d'avance toutes les routes de la province sur une grille commune (voir traceAll dans src/province.js)
// et écrit content/stirland-routes.js. À relancer quand les localités, les rivières ou les coûts changent :
//   node tools/tracer-routes.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { registerExtension, DB } = await import(root + 'src/registry.js');
const rivers = await import(root + 'src/rivers.js'); rivers.initRivers((await import(root + 'content/stirland-rivieres.js')).default);
registerExtension((await import(root + 'content/base.js')).default);
const P = await import(root + 'src/province.js'); P.initProvince((await import(root + 'content/stirland-localites.js')).default);
const t = Date.now(), routes = P.traceAll(), fine = P.traceMountains(routes);
writeFileSync(root + 'content/stirland-routes.js', '// Tracés des routes : pour chaque route « a>b », la case de départ puis une suite de pas (0 à 7 : huit directions),\n// sur une grille de ' + P.GRID + ' m. Fichier produit par tools/tracer-routes.mjs ; ne pas modifier à la main.\nexport default { routes: ' + JSON.stringify(routes) + ',\n// passages de montagne refaits sur une grille de ' + P.FINE + ' m : [case d\'entrée, case de sortie, départ puis pas (0 à f : seize directions)]\nfine: ' + JSON.stringify(fine) + ' };\n');
console.log(Object.keys(fine).length + ' routes de montagne refaites ; ' + Object.keys(routes).length + ' routes tracées sur ' + DB.province.edges.length + ' en ' + (Date.now() - t) + ' ms');

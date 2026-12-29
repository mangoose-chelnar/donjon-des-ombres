# Kit modulaire de vieillissement des lieux remarquables (V3)

Le générateur ajoute une couche 3D de patines au kit de construction V2, sans changer l'identifiant, l'emplacement, la taille, les points d'examen ou les collisions des 300 sites.
- Mousse et lichens, lierre à feuilles et tiges, fissures irrégulières, traces d'humidité, marques fictives érodées, racines, gravats, herbes sauvages, fougères, champignons et bois mort.
- Le niveau d'humidité, l'ancienneté et la végétation sont déterministes par site. Dans le moteur, le vrai biome (forêt, marais, montagne) et l'altitude modulent la densité de patine.
- Les patines de façade suivent le repère et la hauteur de la pièce porteuse. Les éléments du sol suivent le relief. Les détails sont des maillages non bloquants, groupés par site et chargés avec la parcelle.

## Exporter
`node tools/export-kit-lieux.mjs assets-patines-lieux --patines` produit 36 nouveaux GLB (12 familles × 3 variantes) et 14 assemblages vieillis, avec manifest. Les modules de façade ont leur face décorée vers +Z, leur origine au centre du volume, unités en mètres. Les modules de sol se posent à H + hauteur/2. Les exports utilisent des profils de milieu par défaut selon le type de site ; en jeu le vrai biome est utilisé.

`node tools/test-kit-lieux.mjs assets-patines-lieux` valide les 50 fichiers GLB. `node tools/test-patine-lieux.mjs` contrôle les profils secs/humides, la reproductibilité, les dimensions et les collisions inchangées. `node tools/test-lieux-remarquables.mjs` contrôle les 300 géométries, points d'examen et un lieu dans le streamer réel.

## Limites
Les patines sont volontairement stylisées et statiques (couleurs de sommets et petits maillages), pas des textures photographiques, de vrais matériaux mouillés réfléchissants ni une simulation de vieillissement dans le temps. Les inscriptions sont inventées, non des textes historiques. Des petites surfaces peuvent intersecter/rester en retrait sur les maçonneries irrégulières. Les collisions restent celles du modèle de construction ; FPS et affichage dans le navigateur à mesurer. Ressources originales sous CC0-1.0.

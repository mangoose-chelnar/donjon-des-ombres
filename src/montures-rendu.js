// Les bêtes de la compagnie, visibles : elles suivent en file quand on marche, broutent où on les a laissées devant un
// bâtiment ou un donjon, se tiennent près du camp au bivouac. Affichage seulement : aucune règle ici (voir montures.js).
// La bête que l'on monte n'est pas dessinée : la vue est celle du cavalier.
import { createActor, hasModel, prop } from './models.js';
import { formation } from './montures.js';
const ATTACHES = { selle: ['att_selle'], bride: ['att_bride'], sacoches: ['att_sacoche_g', 'att_sacoche_d'], bat: ['att_bat'], couverture: ['att_couverture'], harnais: ['att_harnais'], barde: ['att_barde'] };
export const modeleDe = (type) => 'mt_' + type;
export const MODELES_MONTURES = (types) => [...types.map(modeleDe), ...Object.keys(ATTACHES).map((k) => 'mt_' + k), 'mt_charrette', 'mt_chariot', 'mt_diligence'];
function fabriquer(b) { if (!hasModel(modeleDe(b.type))) return null; const a = createActor({ kind: 'model', model: modeleDe(b.type), clips: { idle: 'idle', walk: 'walk', run: 'run', graze: 'graze', rest: 'rest' } }, 1, 'monture:' + b.type), corps = a.obj.children[0]; corps.scale.setScalar(1); /* taille réelle du modèle */
  for (const k of b.equip) for (const [j, nom] of (ATTACHES[k] || []).entries()) { const n = corps.getObjectByName(nom), p = n && prop('mt_' + k); if (!p) continue; p.scale.setScalar(1); if (j) p.scale.x = -1; /* la sacoche de droite est celle de gauche retournée */ n.add(p); }
  return a; }
export function creerSuite(scene) { const acteurs = new Map(); /* id → { a, cle, x, z, yaw } */
  const retirer = (id) => { const q = acteurs.get(id); if (q) { scene.remove(q.a.obj); acteurs.delete(id); } };
  return {
    // betes : [{ id, type, equip, montee, garde }] ; pos, yaw : la compagnie ; zone : identifiant de la zone ; repos : au bivouac
    update(dt, { betes = [], pos, yaw, heightAt, indoor, zone, light = 1, vitesse = 0, repos = false }) {
      const vues = new Set(), suiveuses = indoor ? [] : betes.filter((b) => !b.garde && !b.montee), places = formation(betes.some((b) => b.montee) ? 'compagnie_montee' : 'groupe_mixte', suiveuses.length, 1), sn = Math.sin(yaw), cs = Math.cos(yaw);
      const montrer = (b, cx, cz, pose, fixe) => { vues.add(b.id); const cle = b.type + ':' + b.equip.join('+'); let q = acteurs.get(b.id); if (q && q.cle !== cle) { retirer(b.id); q = null; } if (!q) { const a = fabriquer(b); if (!a) return; scene.add(a.obj); q = { a, cle, x: cx, z: cz, yaw }; acteurs.set(b.id, q); }
        const dx = cx - q.x, dz = cz - q.z, d = Math.hypot(dx, dz); let p = pose; if (!fixe && d > 0.35) { const pas = Math.min(d, Math.max(2.5, vitesse * 1.15) * dt); q.x += dx / d * pas; q.z += dz / d * pas; q.yaw = Math.atan2(dx, dz); p = vitesse > 6 ? 'run' : 'walk'; if (d > 40) { q.x = cx; q.z = cz; } } else if (fixe) { q.x = cx; q.z = cz; }
        q.a.obj.position.set(q.x, heightAt(q.x, q.z), q.z); q.a.face(q.yaw); q.a.pose(p); q.a.update(dt, light, false); };
      /* derrière la compagnie : la marche regarde vers (-sin, -cos) ; « derrière » est donc (+sin, +cos) */
      suiveuses.forEach((b, i) => { const f = places[i]; montrer(b, pos.x + sn * f.z + cs * f.x, pos.z + cs * f.z - sn * f.x, repos ? 'rest' : 'idle', false); });
      if (!indoor) { let k = 0; for (const b of betes) if (b.garde && !b.garde.pension && b.garde.zone === zone && b.garde.x != null) { montrer(b, b.garde.x + (k % 4) * 1.9, b.garde.z + Math.floor(k / 4) * 2.6, 'graze', true); k++; } } /* celles qui attendent ici, côte à côte */
      for (const id of [...acteurs.keys()]) if (!vues.has(id)) retirer(id); },
    nombre: () => acteurs.size, places: () => [...acteurs.entries()].map(([id, q]) => ({ id, x: q.x, z: q.z })),
    dispose() { for (const id of [...acteurs.keys()]) retirer(id); } }; }

// Les bêtes de la compagnie, visibles : elles suivent en file quand on marche, broutent où on les a laissées devant un
// bâtiment ou un donjon, se tiennent près du camp au bivouac. Affichage seulement : aucune règle ici (voir montures.js).
// La bête que l'on monte n'est pas dessinée : la vue est celle du cavalier.
import { createActor, hasModel, prop } from './models.js';
import { formation } from './montures.js';
const ATTACHES = { selle: ['att_selle'], bride: ['att_bride'], sacoches: ['att_sacoche_g', 'att_sacoche_d'], bat: ['att_bat'], couverture: ['att_couverture'], harnais: ['att_harnais'], barde: ['att_barde'] };
export const modeleDe = (type) => 'mt_' + type;
export const MODELES_MONTURES = (types) => [...types.map(modeleDe), ...types.map((t) => modeleDe(t) + '_lod1'), ...Object.keys(ATTACHES).map((k) => 'mt_' + k), 'mt_charrette', 'mt_chariot', 'mt_diligence'];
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

// --- Bêtes, cavaliers et attelages pour tous ceux qu'on croise (voyageurs, écuries, relais). Même interface qu'un acteur :
// obj, pose, face, update, activite. Deux niveaux de détail par bête, basculés nettement avec zone morte.
import * as THREE from '../vendor/three.module.min.js';
import { lodMonture, ANIMAUX, VEHICULES, EQUIPAGES } from './montures.js';
export const VUE = { x: 0, z: 0 }; /* où est la compagnie : le jeu le tient à jour */
const tmp = new THREE.Vector3();
const H = (s) => { let h = 2166136261; for (const k of String(s)) { h ^= k.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 2000) / 1000 - 1; };
export function creerBete(type, equip = [], cle = '') { const fait = (suffixe) => { const nom = modeleDe(type) + suffixe; if (!hasModel(nom)) return null; const a = createActor({ kind: 'model', model: nom, clips: { idle: 'idle', walk: 'walk', run: 'run', graze: 'graze', rest: 'rest' } }, 1, 'bete:' + nom), corps = a.obj.children[0]; corps.scale.setScalar(1); for (const k of equip) for (const [j, n] of (ATTACHES[k] || []).entries()) { const noeud = corps.getObjectByName(n), p = noeud && prop('mt_' + k); if (!p) continue; p.scale.setScalar(1); if (j) p.scale.x = -1; noeud.add(p); } return a; };
  const pres = fait(''); if (!pres) return null; let loin = null, niveau = 0, mode = 'idle'; const obj = new THREE.Group(), decalage = H(cle + type); obj.add(pres.obj);
  const selle = pres.obj.children[0].getObjectByName('att_cavalier'), assise = selle ? selle.getWorldPosition(new THREE.Vector3()).sub(pres.obj.getWorldPosition(new THREE.Vector3())) : new THREE.Vector3(0, 1.5, 0);
  return { obj, type, assise, niveau: () => niveau, pose(k) { mode = k; (niveau ? loin : pres).pose(k); }, face() {}, update(dt, light, distance) { if (typeof distance !== 'number') { obj.getWorldPosition(tmp); distance = Math.hypot(tmp.x - VUE.x, tmp.z - VUE.z); } /* sans distance fournie : celle de la compagnie */ const n = lodMonture(distance, niveau, decalage); if (n !== niveau) { if (n && !loin) { loin = fait('_lod1'); if (loin) obj.add(loin.obj); } if (!n || loin) { niveau = n; pres.obj.visible = !n; if (loin) loin.obj.visible = !!n; (n ? loin : pres).pose(mode); } } (niveau ? loin : pres).update(dt, light, false); } }; }
// Un cavalier sur sa bête : le personnage existant, assis, posé sur la selle. taille : celle du personnage (mètres)
export function monterActeur(acteur, type, equip, taille = 1.76, cle = '') { const b = creerBete(type, equip, cle); if (!b) return acteur; const obj = new THREE.Group(); obj.add(b.obj); acteur.activite?.('assis'); acteur.obj.position.set(0, b.assise.y - taille * 0.2, b.assise.z - 0.05); obj.add(acteur.obj); let d = 0;
  return { obj, monte: true, bete: b, cavalier: acteur, isModel: acteur.isModel, pose(k) { b.pose(k === 'idle' ? 'idle' : k); acteur.pose('idle'); }, face(a) { obj.rotation.y = a; }, activite() {}, geste: () => 'assis', distance(v) { d = v; }, update(dt, light) { b.update(dt, light, d); acteur.update(dt, light, false); } }; }
// Une bête à l'attache (écurie, relais, marché) : au repos, visible de loin en niveau de détail réduit
export function beteALAttache(type, equip, cle, pose = 'rest') { const b = creerBete(type, equip, cle); if (!b) return null; b.pose(pose); return { obj: b.obj, bete: b, update(dt, light) { b.update(dt, light); } }; }
// Un attelage : le véhicule, ses bêtes devant le timon, le meneur sur le siège
export function attelerActeur(acteur, vehicule, betes, cle = '') { const p = prop('mt_' + vehicule); if (!p) return acteur; const obj = new THREE.Group(), L = [], timon = vehicule === 'charrette' ? 2.5 : 3.1; p.scale.setScalar(1); obj.add(p);
  betes.forEach((t, i) => { const b = creerBete(t, ['harnais', 'bride'], cle + i); if (!b) return; const rang = Math.floor(i / 2), seul = betes.length === 1 || (i === betes.length - 1 && betes.length % 2); b.obj.position.set(seul ? 0 : (i % 2 ? -0.62 : 0.62), 0, timon - 1.1 + rang * 2.5); obj.add(b.obj); L.push(b); });
  acteur.activite?.('assis'); acteur.obj.position.set(0, vehicule === 'charrette' ? 0.62 : vehicule === 'chariot' ? 1.25 : 1.5, vehicule === 'charrette' ? 0.5 : 0.75); obj.add(acteur.obj); let d = 0;
  return { obj, attele: true, vehicule, betes: L, cavalier: acteur, isModel: acteur.isModel, pose(k) { for (const b of L) b.pose(k); acteur.pose('idle'); }, face(a) { obj.rotation.y = a; }, activite() {}, geste: () => 'assis', distance(v) { d = v; }, update(dt, light) { for (const b of L) b.update(dt, light, d); acteur.update(dt, light, false); } }; }
// L'équipage d'un voyageur d'après sa fonction (montures.js : EQUIPAGES). voie : la voie où il paraît (largeur, palier, état)
export function equiperVoyageur(acteur, fonction, taille, cle, voie, passage) { const E = EQUIPAGES[fonction]; if (!E) return { acteur, vitesse: null }; if (E.vehicule) { const P = passage(E.vehicule, { voie }); if (!P.passe) return { acteur, vitesse: null }; const a = attelerActeur(acteur, E.vehicule, E.betes, cle); return a === acteur ? { acteur, vitesse: null } : { acteur: a, vitesse: Math.min(...E.betes.map((t) => ANIMAUX[t].M)) * VEHICULES[E.vehicule].mouvement * 0.5, vehicule: E.vehicule }; }
  const a = monterActeur(acteur, E.bete, E.equip, taille, cle); return a === acteur ? { acteur, vitesse: null } : { acteur: a, vitesse: ANIMAUX[E.bete].M * (E.allure === 'run' ? 0.9 : 0.45), allure: E.allure || 'walk' }; }

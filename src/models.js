// Modèles 3D (glTF) et « acteurs » : un acteur est un monstre ou un PNJ affiché soit par un
// modèle animé (art.kind === 'model'), soit par un sprite dessiné (art.kind 'humanoid' ou 'beast').
// Le jeu ne manipule que l'interface commune : obj, pose(), face(), update(), die().
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { clone as cloneSkinned } from '../vendor/SkeletonUtils.js';
import { monsterFrames } from './art.js';

const cache = {};
const low = (n) => String(n).toLowerCase(); // les fichiers sont en minuscules, les noms dans les données sont libres
const loader = new GLTFLoader();

// Certains hébergeurs ne servent pas les fichiers .glb. S'il existe, assets/models/pack.json
// (produit par tools/pack-models.mjs : { nom: glb en base64 }) est utilisé à leur place.
let pack;
async function getPack() {
  if (pack === undefined) pack = fetch('assets/models/pack.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return pack;
}

// Charge les modèles nommés (assets/models/<nom>.glb). Un modèle absent est signalé puis ignoré.
export async function preloadModels(names, onProgress) {
  const list = [...new Set(names.filter(Boolean).map(low))].filter((n) => !cache[n]);
  let done = 0;
  for (const n of list) { // un par un : moins de mémoire en pointe que tout en parallèle
    try {
      const p = await getPack(), packed = p?.[n];
      const g = packed ? await loader.parseAsync(decode(packed), '') : await loader.loadAsync(`assets/models/${n}.glb`);
      if (packed) delete p[n];
      const box = new THREE.Box3().setFromObject(g.scene);
      g.scene.traverse((o) => { if (o.isMesh) o.frustumCulled = !o.isSkinnedMesh; });
      cache[n] = { scene: g.scene, clips: g.animations, height: box.max.y - Math.min(0, box.min.y) || 1, box };
    } catch (e) { console.warn('Modèle introuvable :', n, e.message); }
    onProgress?.(++done, list.length);
  }
}
function decode(b64) {
  const bin = atob(b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
export const hasModel = (n) => !!cache[low(n)];

// Décor statique : copie d'un modèle, mise à l'échelle. Renvoie null si le modèle manque.
export function prop(name, scale = 1) {
  const c = cache[low(name)]; if (!c) return null;
  const o = c.scene.clone(true);
  o.scale.setScalar(scale);
  return o;
}

// Noms de modèles dont un art a besoin (pour le préchargement).
export function modelsOf(art) {
  if (!art || art.kind !== 'model') return [];
  return [art.model, ...Object.values(art.attach || {})];
}

const CLIPS = { idle: 'Idle', walk: 'Walking_A', run: 'Running_A', attack: '1H_Melee_Attack_Chop', hit: 'Hit_A', death: 'Death_A' };
const HAND = /^handslot[lr]$/;

function canvasTex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}
const spriteFrames = {};

export function createActor(art, h, key = JSON.stringify(art)) {
  return art.kind === 'model' && cache[low(art.model)] ? modelActor(art, h) : spriteActor(art, h, key);
}

function modelActor(art, h) {
  const src = cache[low(art.model)];
  const body = cloneSkinned(src.scene);
  const obj = new THREE.Group();
  obj.add(body); body.scale.setScalar(h / src.height);
  const mats = [], tint = art.tint ? new THREE.Color(art.tint) : null;
  const dress = (o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    if (tint) o.material.color.multiply(tint);
    if (art.glow) { o.material.emissive = new THREE.Color(art.glow); o.material.emissiveIntensity = 0.35; }
    o.userData.em = o.material.emissive.clone(); o.userData.ei = o.material.emissiveIntensity;
    mats.push(o);
  };
  const hold = art.hold || [], hide = art.hide || [];
  body.traverse((o) => {
    if (o.isMesh && ((o.parent && HAND.test(o.parent.name) && !hold.includes(o.name)) || hide.includes(o.name))) o.visible = false;
    dress(o);
  });
  for (const [slot, name] of Object.entries(art.attach || {})) { // objets tenus : { handslotr: 'skeleton_blade' }
    const bone = body.getObjectByName(slot), p = prop(name);
    if (bone && p) { p.traverse(dress); bone.add(p); }
  }
  const mixer = new THREE.AnimationMixer(body), actions = {};
  const names = { ...CLIPS, ...(art.clips || {}) };
  for (const k in names) { const c = src.clips.find((x) => x.name === names[k]); if (c) actions[k] = mixer.clipAction(c); }
  let base = null, once = null, dead = false, flash = 0;
  const loop = (k) => {
    if (dead || base === k || !actions[k]) return;
    const a = actions[k]; a.reset().setLoop(THREE.LoopRepeat).fadeIn(0.2).play();
    if (base && actions[base]) actions[base].fadeOut(0.2);
    base = k;
  };
  const shot = (k, hold) => {
    if (dead || !actions[k]) return;
    if (once) once.stop();
    once = actions[k]; once.reset().setLoop(THREE.LoopOnce, 1); once.clampWhenFinished = !!hold; once.timeScale = art.speed?.[k] || 1.25; once.play();
  };
  mixer.addEventListener('finished', (e) => { if (e.action === once && !dead) { once.fadeOut(0.15); once = null; } });
  loop('idle');
  return {
    obj, isModel: true, aspect: 0.55, deathTime: 2.2,
    pose(k) { k === 'attack' || k === 'hit' ? shot(k) : loop(k); },
    face(yaw) { obj.rotation.y = yaw; },
    die() { if (base && actions[base]) actions[base].fadeOut(0.1); shot('death', true); dead = true; },
    update(dt, light, hurt, dying) {
      mixer.update(dt);
      const f = hurt ? 1 : 0;
      if (f !== flash) { flash = f; for (const m of mats) { if (f) { m.material.emissive.set(0xff2010); m.material.emissiveIntensity = 0.8; } else { m.material.emissive.copy(m.userData.em); m.material.emissiveIntensity = m.userData.ei; } } }
      if (dying !== undefined && dying < 0.6) obj.position.y -= dt * 1.5; // le corps s'enfonce avant de disparaître
    },
  };
}

function spriteActor(art, h, key) {
  const fr = (spriteFrames[key] = spriteFrames[key] || monsterFrames(art).map((c) => ({ t: canvasTex(c), a: c.width / c.height })));
  const obj = new THREE.Sprite(new THREE.SpriteMaterial({ map: fr[0].t, alphaTest: 0.5 }));
  obj.center.set(0.5, 0); obj.scale.set(h * fr[0].a, h, 1);
  let anim = 0;
  return {
    obj, isModel: false, aspect: fr[0].a, deathTime: 0.45,
    pose(k) { if (k === 'attack') anim = 0.3; },
    face() {},
    die() {},
    update(dt, light, hurt, dying) {
      anim -= dt;
      const want = fr[anim > 0 ? 1 : 0].t;
      if (obj.material.map !== want) obj.material.map = want;
      if (dying !== undefined) { const k = Math.max(0, dying / 0.45); obj.scale.y = h * (0.15 + 0.85 * k); obj.material.color.setRGB(k, k * 0.3, k * 0.3); }
      else obj.material.color.setRGB(light, hurt ? light * 0.25 : light, hurt ? light * 0.25 : light);
    },
  };
}

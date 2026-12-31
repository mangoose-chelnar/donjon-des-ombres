// Flou des lointains. Le décor est rendu dans une image avec sa profondeur, puis une passe plein écran adoucit ce qui est
// loin : net de près, de plus en plus flou à mesure qu'on s'éloigne. Les changements de représentation des arbres lointains
// (modèle → image) et la limite du décor s'y fondent. Rien n'est flou à courte distance : on doit lire le terrain et les
// ennemis. La passe coûte une image plein écran de plus ; elle se coupe d'elle-même quand la cadence baisse.
import * as THREE from '../vendor/three.module.min.js';
// Où commence le flou et où il est complet, en mètres, selon la qualité du rendu (q de 0,5 à 1) ; force en pixels
export function reglagesFlou(q = 1, seuilImage = 105) { const debut = Math.max(40, seuilImage * 0.55), fin = Math.max(debut + 30, seuilImage * 1.1); /* le flou est complet là où les arbres deviennent des images : leur grain et leur changement s'y fondent */ return { debut: +debut.toFixed(1), fin: +fin.toFixed(1), force: q >= 0.95 ? 3 : 2.4, actif: q >= 0.74 }; }
// Part de flou (0 à 1) à une distance donnée : la même courbe que dans le nuanceur, pour les essais
export function partDeFlou(distance, { debut, fin }) { const t = Math.max(0, Math.min(1, (distance - debut) / (fin - debut))); return t * t * (3 - 2 * t); }
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FS = `#include <packing>
varying vec2 vUv; uniform sampler2D tImage; uniform sampler2D tProfondeur; uniform vec2 pas; uniform float proche; uniform float loin; uniform float debut; uniform float fin; uniform float force;
float partA(vec2 uv) { float d = texture2D(tProfondeur, uv).x; float z = -perspectiveDepthToViewZ(d, proche, loin); return smoothstep(debut, fin, z); }
void main() { float c = partA(vUv); vec4 net = texture2D(tImage, vUv);
  if (c < 0.02) { gl_FragColor = net; } else {
    vec3 somme = net.rgb; float poids = 1.0; float r = c * force;
    for (int i = 0; i < 12; i++) { float a = float(i) * 2.399963; float k = sqrt((float(i) + 0.5) / 12.0); vec2 uv = vUv + vec2(cos(a), sin(a)) * k * r * pas; float w = max(partA(uv), 0.06); /* un premier plan net ne bave pas sur le fond */ somme += texture2D(tImage, uv).rgb * w; poids += w; }
    gl_FragColor = vec4(somme / poids, 1.0); }
  #include <colorspace_fragment>
}`;
export function creerFlou(renderer) { const taille = new THREE.Vector2(); renderer.getDrawingBufferSize(taille); let cible = null, ok = true;
  const faire = (w, h) => { cible?.depthTexture?.dispose(); cible?.dispose(); cible = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthBuffer: true }); cible.texture.colorSpace = THREE.SRGBColorSpace; cible.depthTexture = new THREE.DepthTexture(w, h); cible.depthTexture.type = THREE.UnsignedIntType; };
  faire(Math.max(1, taille.x), Math.max(1, taille.y));
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tImage: { value: null }, tProfondeur: { value: null }, pas: { value: new THREE.Vector2() }, proche: { value: 0.1 }, loin: { value: 400 }, debut: { value: 75 }, fin: { value: 200 }, force: { value: 2.2 } } });
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); plan.frustumCulled = false; sc.add(plan);
  return { get disponible() { return ok; },
    // Rend la scène avec le flou des lointains. Rend false si la passe n'a pas pu se faire (l'appelant rend alors normalement).
    rendre(scene, camera, R) { if (!ok) return false; try { renderer.getDrawingBufferSize(taille); if (cible.width !== taille.x || cible.height !== taille.y) faire(Math.max(1, taille.x), Math.max(1, taille.y));
        renderer.setRenderTarget(cible); renderer.render(scene, camera); renderer.setRenderTarget(null);
        const u = mat.uniforms; u.tImage.value = cible.texture; u.tProfondeur.value = cible.depthTexture; u.pas.value.set(1 / cible.width, 1 / cible.height); u.proche.value = camera.near; u.loin.value = camera.far; u.debut.value = R.debut; u.fin.value = R.fin; u.force.value = R.force * renderer.getPixelRatio();
        renderer.render(sc, cam); return true; } catch (e) { ok = false; renderer.setRenderTarget(null); return false; } },
    dispose() { cible?.depthTexture?.dispose(); cible?.dispose(); mat.dispose(); plan.geometry.dispose(); } }; }

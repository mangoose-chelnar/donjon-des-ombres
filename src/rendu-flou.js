// Flou atmosphérique léger, indépendant des silhouettes des arbres.
// Estimation spatiale des objets affichés, actualisée à cadence lente.
import * as THREE from '../vendor/three.module.min.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function reglagesFlou(q=1,objets=0){
  const n=Number.isFinite(objets)?Math.max(0,objets):0,densite=clamp((n-150)/1050,0,1);
  // Même dans une forêt dense, rien ne devient flou avant 110 m.
  const debut=180-70*densite,fin=debut+110;
  return {debut:+debut.toFixed(1),fin:+fin.toFixed(1),force:+(1.1+1.1*densite).toFixed(2),actif:q>=.74,objets:Math.round(n)};
}
// Estimation : seuls les objets dont le volume touche le champ de caméra et
// le volume de visibilité comptent. Un lot instancié contribue ses instances
// (approximation conservative aux bords), pas une seule commande GPU.
export function estimerObjetsVisibles(scene,camera,limite=Infinity){
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const centre=new THREE.Vector3(),sphere=new THREE.Sphere();
  let n=0;
  scene.traverseVisible(o=>{
    if(!o.isMesh&&!o.isSprite)return;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    if(mats.every(m=>m?.fog===false||m?.visible===false))return;
    if(o.isInstancedMesh&&o.count===0)return;
    let b;
    if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();b=o.boundingSphere;}
    else{if(!o.geometry?.boundingSphere)o.geometry?.computeBoundingSphere();b=o.geometry?.boundingSphere;}
    if(!b)return;
    sphere.copy(b).applyMatrix4(o.matrixWorld);
    if(!frustum.intersectsSphere(sphere))return;
    centre.copy(sphere.center).applyMatrix4(camera.matrixWorldInverse);
    if(-centre.z-sphere.radius>limite)return;
    n+=o.isInstancedMesh?o.count:1;
  });
  return n;
}
export function creerDensiteFlou(){return {objets:0,cible:0,attente:0,initialise:false};}
export function actualiserDensiteFlou(s,dt,mesurer){
  const t=clamp(Number.isFinite(dt)?dt:0,0,.25);
  s.attente-=t;
  if(s.attente<=0){s.cible=Math.max(0,mesurer());s.attente=.65;if(!s.initialise){s.objets=s.cible;s.initialise=true;}}
  s.objets+=(s.cible-s.objets)*(1-Math.exp(-t/1.5));
  return s.objets;
}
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

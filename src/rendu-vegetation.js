// Politique commune du rendu de végétation. Aucune donnée de terrain ou de jeu n'est modifiée.
import * as THREE from '../vendor/three.module.min.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function qualiteVegetation(q) { return Number.isFinite(q) ? clamp(q, .5, 3) : 1; }
export function seuilsVegetation(q = 1) {
  q = qualiteVegetation(q);
  return { proche: clamp(24 * q, 14, 48), image: clamp(105 * q, 60, 180) };
}
export function niveauVegetation(distance, ancien, seuils) {
  const { proche, image } = seuils;
  // Hystérésis symétrique aux deux seuils ; initialisation sans état inventé.
  if (distance > image * (ancien === 2 ? .88 : ancien == null ? 1 : 1.12)) return 2;
  if (distance < proche * (ancien === 0 ? 1.12 : ancien == null ? 1 : .88)) return 0;
  return 1;
}

// Zones de fondu en mètres, et marge correspondant aux 7 m entre reconstructions.
export const MARGE_VEGETATION = 7;
// Demi-largeur, en mètres, de la fenêtre où un arbre passe d'une représentation à l'autre (près, loin)
export const FENETRE_FONDU = [0.02, 0.02]; /* quasi nulle : chaque arbre change d'un coup, à son propre seuil. Une fenêtre plus large laissait une trame de points visible sur les arbres arrêtés dedans. */
export function bandesVegetation(q = 1) {
  const {proche,image}=seuilsVegetation(q);
  const a=Math.max(3,proche*.16), b=Math.max(10,image*.12);
  return [proche-a,proche+a,image-b,image+b];
}
export function candidatsVegetation(distance, bandes, marge=MARGE_VEGETATION) {
  const [a,b,c,d]=bandes;
  return [distance<=b+marge?0:null, distance>=a-marge&&distance<=d+marge?1:null, distance>=c-marge?2:null].filter(v=>v!==null);
}
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function poidsVegetation(distance,[a,b,c,d]) {
  const p=1-smooth(a,b,distance),r=1-smooth(c,d,distance);
  return [p,r-p,1-r];
}

// Le même motif ordonné est utilisé par les deux représentations : au même
// pixel leurs masques sont complémentaires, sans transparence triée ni bruit temporel.
export function materialTransition(base,n,uniformes) {
  const material=base.clone();
  material.onBeforeCompile=shader=>{
    shader.uniforms.lodPosition=uniformes.position;
    shader.uniforms.lodBandes=uniformes.bandes;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vLodCentre;\nflat varying float vLodH;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLodCentre=instanceMatrix[3].xz;\nvLodH=fract(sin(dot(floor(instanceMatrix[3].xz*4.0),vec2(12.9898,78.233)))*43758.5453);'); /* le tirage de l'arbre est fait une fois, au sommet, et transmis sans interpolation : calculé au pixel, il variait d'un pixel à l'autre et mouchetait l'arbre */
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vLodCentre;
flat varying float vLodH;
uniform vec2 lodPosition;
uniform vec4 lodBandes;
#define LOD_DEMI_A ${FENETRE_FONDU[0].toFixed(2)}
#define LOD_DEMI_B ${FENETRE_FONDU[1].toFixed(2)}
float lodBayer2(vec2 p) { return mod(p.x+p.y,2.0)*2.0+p.y; }
float lodBayer4(vec2 p) { p=mod(floor(p),4.0);return (4.0*lodBayer2(mod(p,2.0))+lodBayer2(floor(p/2.0))+.5)/16.0; }
`).replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
float lodD=distance(lodPosition,vLodCentre);
// Chaque arbre a son propre seuil dans la bande, et ne se tramé que sur une fenêtre étroite autour de ce seuil :
// le fondu ne dure que le temps de la franchir. Un arbre immobile dans la bande n'est plus tramé en permanence.
float lodH=vLodH;
float lodSA=mix(lodBandes.x+LOD_DEMI_A,lodBandes.y-LOD_DEMI_A,lodH),lodSB=mix(lodBandes.z+LOD_DEMI_B,lodBandes.w-LOD_DEMI_B,lodH);
float lodA=1.0-smoothstep(lodSA-LOD_DEMI_A,lodSA+LOD_DEMI_A,lodD);
float lodB=1.0-smoothstep(lodSB-LOD_DEMI_B,lodSB+LOD_DEMI_B,lodD);
float lodR=lodBayer4(gl_FragCoord.xy);
${['if(lodR>=lodA) discard;','if(lodR<lodA || lodR>=lodB) discard;','if(lodR<lodB) discard;'][n]}
`);
  };
  material.customProgramCacheKey=()=> 'vegetation-fondu-v5-'+n;
  return material;
}

// Extension des couleurs sous les pixels transparents : évite le halo noir
// au filtrage linéaire et aux mipmaps. Les deux vues ne se contaminent pas.
export function dilaterImposteur(rgba,w,h) {
  const out=new Uint8Array(rgba), seen=new Uint8Array(w*h), queue=new Int32Array(w*h);
  let head=0,tail=0;
  for(let i=0;i<w*h;i++) if(out[i*4+3]>0){seen[i]=1;queue[tail++]=i;}
  const mid=Math.floor(w/2);
  while(head<tail){
    const i=queue[head++],x=i%w,y=Math.floor(i/w),k=i*4;
    for(const j of [x>0&&x!==mid?i-1:-1,x<w-1&&x!==mid-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1]){
      if(j<0||seen[j])continue;
      seen[j]=1;queue[tail++]=j;out[j*4]=out[k];out[j*4+1]=out[k+1];out[j*4+2]=out[k+2];
    }
  }
  return out;
}
export function textureImposteur(canvas) {
  const w=canvas.width,h=canvas.height,rgba=canvas.getContext('2d').getImageData(0,0,w,h).data;
  const tex=new THREE.DataTexture(dilaterImposteur(rgba,w,h),w,h,THREE.RGBAFormat);
  tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=true;tex.magFilter=THREE.LinearFilter;
  tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}

// La qualité automatique ne remonte pas pendant la session. Une baisse demande
// six secondes de ralentissement soutenu, puis un délai de récupération de 12 s.
// Revenir en auto ou imposer une qualité est explicite (pas de va-et-vient).
export function creerReglageRendu() { return { q: 1, auto: true, ms: 16.7, lent: 0, pause: 0 }; }
export function reglerRendu(s, q) {
  if (q === 'auto') { s.auto = true; s.q = 1; }
  else if (Number.isFinite(q)) { s.auto = false; s.q = qualiteVegetation(q); }
  s.lent = 0; s.pause = 12;
  return s.q;
}
export function observerRendu(s, dt) {
  if (!Number.isFinite(dt) || dt <= 0) return s.q;
  // Ne pas confondre reprise d'un onglet / changement de zone et ralentissement.
  if (dt > .5) { s.lent = 0; return s.q; }
  s.ms += (dt * 1000 - s.ms) * Math.min(1, dt / 1.5);
  s.pause = Math.max(0, s.pause - dt);
  if (!s.auto || s.pause > 0) { s.lent = 0; return s.q; }
  if (s.ms > 1000 / 32) s.lent += dt; else s.lent = 0;
  if (s.lent >= 6 && s.q > .5) {
    s.q = Math.max(.5, s.q - .25); s.lent = 0; s.pause = 12;
  }
  return s.q;
}

function plansCroises() {
  const g = new THREE.BufferGeometry(), p = [], uv = [], nn = [];
  const quad = (ux, uz, u0) => {
    const v = [[-.5,0,0,0],[.5,0,1,0],[.5,1,1,1],[-.5,0,0,0],[.5,1,1,1],[-.5,1,0,1]];
    for (const k of [0,1,2,3,4,5,0,2,1,3,5,4]) {
      const [s,y,u,vv] = v[k]; p.push(s*ux,y,s*uz); uv.push(u0+u*.5,vv); nn.push(0,1,0);
    }
  };
  quad(1,0,0); quad(0,-1,.5);
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3)); return g;
}

export const estMineral = sp => /^(r_|rn_|h_)/.test(sp || '');
const positif = (x, def) => Number.isFinite(x) && x > 0 ? x : def;

// Un seul lot par espèce et représentation ; capacité extensible. Les géométries
// fournies par le cache des modèles sont empruntées, jamais détruites ici.
export function creerVegetation(group, mats, veg = null) {
  const lots = new Map(), absents = new Set(), ownedGeo = [], ownedMat = [];
  const ownG = g => (ownedGeo.push(g),g), ownM = m => (ownedMat.push(m),m);
  const cross = ownG(plansCroises());
  const tronc = ownG(new THREE.CylinderGeometry(.22,.34,3,6));
  const feuilles = ownG(new THREE.ConeGeometry(2.1,6.4,7));
  const pierre = ownG(new THREE.DodecahedronGeometry(1,0));
  const rocheSecours = ownM(new THREE.MeshLambertMaterial({color:0x77746b}));
  const m4 = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0,1,0),
    pos = new THREE.Vector3(), scale = new THREE.Vector3(), color = new THREE.Color();
  let season = veg?.season || 'ete', qualite = 1, result = {}, disposed = false;
  const uniformes={position:{value:new THREE.Vector2()},bandes:{value:new THREE.Vector4(...bandesVegetation(1))}};
  const transitions=new Map(), descriptions=new Map();
  function transition(sp,n,desc) {
    return lot('fondu:'+n+':'+sp,()=>({g:desc.g,im:desc.im,m:materialTransition(desc.m,n,uniformes),proprietaireMaterial:true}));
  }
  function position(px,pz){uniformes.position.value.set(px,pz);}
  const make = (g,m,capacity) => {
    const f = new THREE.InstancedMesh(g,m,capacity);
    f.frustumCulled = false; f.count = 0; f.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(f); return f;
  };
  function retirer(key,b) {
    group.remove(b.mesh); b.mesh.dispose();
    if (b.proprietaireMaterial) b.mesh.material.dispose();
    lots.delete(key);
  }
  function lot(key, factory) {
    if (lots.has(key)) return lots.get(key);
    if (absents.has(key)) return null;
    const cfg = factory();
    if (!cfg?.g) { absents.add(key); return null; }
    const b = { ...cfg, mesh: make(cfg.g,cfg.m,64), n:0, capacity:64 };
    lots.set(key,b); return b;
  }
  function append(b, matrix, col) {
    if (b.n >= b.capacity) {
      const old = b.mesh, n = b.capacity * 2, next = make(old.geometry,old.material,n);
      next.instanceMatrix.array.set(old.instanceMatrix.array);
      if (old.instanceColor) {
        next.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);
        next.instanceColor.array.set(old.instanceColor.array);
      }
      group.remove(old); old.dispose(); b.mesh=next; b.capacity=n;
    }
    b.mesh.setMatrixAt(b.n,matrix);
    if (col) b.mesh.setColorAt(b.n,col);
    b.n++;
  }
  // Les descriptions testent la disponibilité sans créer de lots GPU vides.
  // Les matériaux d'image de base appartiennent à ce cache, pas aux lots.
  function description(sp,n) {
    const key=n+':'+sp;
    if(descriptions.has(key))return descriptions.get(key);
    let cfg;
    if(n===0)cfg={g:veg.geoHi?.(sp,season),m:mats.veg};
    else if(n===1)cfg={g:veg.geo?.(sp,season),m:mats.veg};
    else {const im=veg.image?.(sp,season);if(im)cfg={g:cross,im,m:new THREE.MeshLambertMaterial({map:im.tex,alphaTest:.5,alphaToCoverage:true,side:THREE.FrontSide}),possedeMaterial:true};}
    const result=cfg?.g?cfg:null;descriptions.set(key,result);return result;
  }
  function viderDescriptions(){
    for(const cfg of descriptions.values())if(cfg?.possedeMaterial)cfg.m.dispose();
    descriptions.clear();transitions.clear();
  }
  function get(sp,n) {
    if (!veg) return null;
    if (estMineral(sp)) return lot('fixe:'+sp,()=>({g:veg.rock?.(sp),m:mats.rockProp||mats.veg}));
    return lot(n+':'+sp,()=>description(sp,n));
  }
  function secours(t,sp,s,sy) {
    if (estMineral(sp)) {
      const b=lot('secours:roche',()=>({g:pierre,m:rocheSecours}));
      append(b,m4.compose(pos.set(t.x,t.y+s*.35,t.z),rot,scale.set(s,sy,s))); return;
    }
    const a=lot('secours:tronc',()=>({g:tronc,m:mats.bark}));
    const b=lot('secours:feuilles',()=>({g:feuilles,m:mats.leaf}));
    append(a,m4.compose(pos.set(t.x,t.y+1.4*sy,t.z),rot,scale.set(s,sy*(t.dead ? .8 : 1),s)));
    if (!t.dead) {
      const k=.75+(Number.isFinite(t.k)?t.k:0)*.5;
      append(b,m4.compose(pos.set(t.x,t.y+5.2*sy,t.z),rot,scale.set(s,sy,s)),color.setRGB(.13*k,.3*k,.12*k));
    }
  }
  return {
    setDetail(q) { qualite=qualiteVegetation(q); uniformes.bandes.value.set(...bandesVegetation(qualite)); return qualite; },
    position,
    setLight(f){
      if(mats.veg&&'emissiveIntensity' in mats.veg)mats.veg.emissiveIntensity=f;
      for(const [key,b] of lots)if(/^fondu:[01]:/.test(key)&&'emissiveIntensity' in b.mesh.material)b.mesh.material.emissiveIntensity=f;
    },
    setSeason(s) {
      if (s===season) return false; season=s;
      for (const [key,b] of lots) if (/^(?:fondu:)?[012]:/.test(key)) retirer(key,b);
      for (const key of absents) if (/^(?:fondu:)?[012]:/.test(key)) absents.delete(key);
      viderDescriptions(); return true;
    },
    rebuild(items, px, pz) {
      if(disposed) throw new Error('Végétation libérée');
      const stats={total:0,detaille:0,simplifie:0,image:0,fixe:0,secours:0,invalides:0,changements:0,fondu:0,instancesTransition:0};
      position(px,pz); const bandes=bandesVegetation(qualite);
      const seuils=seuilsVegetation(qualite);
      for (const b of lots.values()) b.n=0;
      for (const t of items) {
        stats.total++;
        if (![t.x,t.y,t.z].every(Number.isFinite)) { stats.invalides++; continue; }
        const sp=t.sp||'', fixe=estMineral(sp), ancien=t.lv;
        const s=positif(t.sc, .8+(positif(t.s,1)-1)*.36), k=Number.isFinite(t.k)?t.k:0,
          sy=positif(t.sc,s*(.92+k*.16));
        rot.setFromAxisAngle(up,k*6.28);
        let b=null, n=fixe?1:niveauVegetation(Math.hypot(t.x-px,t.z-pz),ancien,seuils);
        // L'espèce doit avoir les trois représentations pour que le masque
        // complémentaire soit sûr. Sinon le repli exclusif V1 reste valable.
        if (!fixe && veg) {
          if(!transitions.has(sp)) transitions.set(sp,[0,1,2].map(n=>description(sp,n)).every(Boolean));
          if(transitions.get(sp)){
            const distance=Math.hypot(t.x-px,t.z-pz),candidats=candidatsVegetation(distance,bandes);
            const poids=poidsVegetation(distance,bandes);
            n=poids.indexOf(Math.max(...poids));
            for(const v of candidats){
              const b=transition(sp,v,description(sp,v));
              if(b.im)scale.set(b.im.w*s,b.im.h*sy,b.im.w*s);else scale.set(s,sy,s);
              append(b,m4.compose(pos.set(t.x,t.y-.05,t.z),rot,scale));
            }
            if(poids.filter(p=>p>0).length>1)stats.fondu++;
            stats.instancesTransition+=candidats.length-1;
            stats[['detaille','simplifie','image'][n]]++;if(ancien!=null&&ancien!==n)stats.changements++;
            t.lv=n;continue;
          }
        }
        // Essayer les alternatives une seule fois ; un modèle absent ne crée jamais
        // une seconde représentation. Les roches restent hors des transitions végétales.
        if (fixe) b=get(sp,1);
        else for (const v of [n, ...(n===0?[1,2]:n===1?[0,2]:[1,0])]) {
          b=get(sp,v); if (b) { n=v;break; }
        }
        if (b) {
          if (b.im) scale.set(b.im.w*s,b.im.h*sy,b.im.w*s); else scale.set(s,sy,s);
          append(b,m4.compose(pos.set(t.x,t.y-.05,t.z),rot,scale));
          if (fixe) stats.fixe++;
          else { stats[['detaille','simplifie','image'][n]]++; if(ancien!=null && ancien!==n) stats.changements++; t.lv=n; }
        } else { secours(t,sp,s,sy); stats.secours++; }
      }
      for (const b of lots.values()) {
        b.mesh.count=b.n; b.mesh.instanceMatrix.needsUpdate=true;
        if(b.mesh.instanceColor) b.mesh.instanceColor.needsUpdate=true;
      }
      result={...stats,lots:lots.size,instances:[...lots.values()].reduce((s,b)=>s+b.n,0),capacite:[...lots.values()].reduce((s,b)=>s+b.capacity,0)};
      return {...result};
    },
    stats:()=>({...result}),
    detail:()=>({qualite,detaille:Math.round(seuilsVegetation(qualite).proche),image:Math.round(seuilsVegetation(qualite).image)}),
    dispose() {
      if(disposed)return;disposed=true;
      for(const [key,b] of lots) retirer(key,b);
      viderDescriptions();
      for(const g of ownedGeo)g.dispose();
      for(const m of ownedMat)m.dispose();
      absents.clear();
    }
  };
}

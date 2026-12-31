// Politique commune du rendu de végétation. Aucune donnée de terrain ou de jeu n'est modifiée.
import * as THREE from '../vendor/three.module.min.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function qualiteVegetation(q) { return Number.isFinite(q) ? clamp(q, .5, 3) : 1; }
// Une seule silhouette 3D par espèce et saison. Les variations de qualité
// n'affectent plus les modèles. Les petits lots spatiaux sont éliminés par
// le frustum de Three plutôt que de déguiser les arbres en deux plans.
export const CELLULE_VEGETATION=192;
export const celluleVegetation=(x,z)=>Math.floor(x/CELLULE_VEGETATION)+','+Math.floor(z/CELLULE_VEGETATION);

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

export const estMineral = sp => /^(r_|rn_|h_)/.test(sp || '');
const positif = (x, def) => Number.isFinite(x) && x > 0 ? x : def;

// Lots par espèce et cellule ; capacité extensible. Les géométries
// fournies par le cache des modèles sont empruntées, jamais détruites ici.
export function creerVegetation(group, mats, veg = null) {
  const lots = new Map(), descriptions=new Map(), ownedGeo = [], ownedMat = [];
  const ownG = g => (ownedGeo.push(g),g), ownM = m => (ownedMat.push(m),m);
  const tronc = ownG(new THREE.CylinderGeometry(.22,.34,3,6));
  const feuilles = ownG(new THREE.ConeGeometry(2.1,6.4,7));
  const pierre = ownG(new THREE.DodecahedronGeometry(1,0));
  const rocheSecours = ownM(new THREE.MeshLambertMaterial({color:0x77746b}));
  const m4 = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0,1,0),
    pos = new THREE.Vector3(), scale = new THREE.Vector3(), color = new THREE.Color();
  let season = veg?.season || 'ete', qualite = 1, result = {}, disposed = false;
  const axeVue=new THREE.Vector3(),oeil=new THREE.Vector3(),centreLot=new THREE.Vector3();
  // Conservé pour les appels des anciens ateliers ; aucun suivi de la caméra
  // n'est nécessaire pour les silhouettes fixes.
  function position(){}
  const make = (g,m,capacity) => {
    const f = new THREE.InstancedMesh(g,m,capacity);
    f.frustumCulled = true; f.count = 0; f.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(f); return f;
  };
  function retirer(key,b) {
    group.remove(b.mesh); b.mesh.dispose();
    lots.delete(key);
  }
  function lot(key, factory) {
    if (lots.has(key)) return lots.get(key);
    const cfg = factory();
    if (!cfg?.g) return null;
    const b = { ...cfg, niveau:cfg.n, mesh: make(cfg.g,cfg.m,64), n:0, capacity:64 };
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
  // Résolution unique, indépendante du joueur. Le low-poly est préféré
  // pour que toute une forêt reste abordable. Haute géométrie uniquement
  // si le modèle low-poly manque ; jamais de bascule vers une image.
  function description(sp) {
    if(descriptions.has(sp))return descriptions.get(sp);
    let cfg=null;
    if(veg){
      if(estMineral(sp)){const g=veg.rock?.(sp);if(g)cfg={g,m:mats.rockProp||mats.veg,n:'fixe'};}
      else {const g=veg.geo?.(sp,season);if(g)cfg={g,m:mats.veg,n:1};else {const hi=veg.geoHi?.(sp,season);if(hi)cfg={g:hi,m:mats.veg,n:0};}}
    }
    descriptions.set(sp,cfg);return cfg;
  }
  function viderDescriptions(){descriptions.clear();}
  function get(sp,t) {
    const cfg=description(sp);
    return cfg?lot(cfg.n+':'+sp+'@'+celluleVegetation(t.x,t.z),()=>cfg):null;
  }
  function secours(t,sp,s,sy) {
    if (estMineral(sp)) {
      const b=lot('secours:roche@'+celluleVegetation(t.x,t.z),()=>({g:pierre,m:rocheSecours}));
      append(b,m4.compose(pos.set(t.x,t.y+s*.35,t.z),rot,scale.set(s,sy,s))); return;
    }
    const a=lot('secours:tronc@'+celluleVegetation(t.x,t.z),()=>({g:tronc,m:mats.bark}));
    const b=lot('secours:feuilles@'+celluleVegetation(t.x,t.z),()=>({g:feuilles,m:mats.leaf}));
    append(a,m4.compose(pos.set(t.x,t.y+1.4*sy,t.z),rot,scale.set(s,sy*(t.dead ? .8 : 1),s)));
    if (!t.dead) {
      const k=.75+(Number.isFinite(t.k)?t.k:0)*.5;
      append(b,m4.compose(pos.set(t.x,t.y+5.2*sy,t.z),rot,scale.set(s,sy,s)),color.setRGB(.13*k,.3*k,.12*k));
    }
  }
  return {
    setDetail(q) { qualite=qualiteVegetation(q); return qualite; },
    position,
    setLight(f){if(mats.veg&&'emissiveIntensity' in mats.veg)mats.veg.emissiveIntensity=f;},
    setSeason(s) {
      if(s===season)return false;season=s;
      for(const [key,b] of lots)if(/^[01]:/.test(key))retirer(key,b);
      viderDescriptions();return true;
    },
    rebuild(items, px, pz) {
      if(disposed) throw new Error('Végétation libérée');
      const stats={total:0,detaille:0,simplifie:0,image:0,fixe:0,secours:0,invalides:0,changements:0,fondu:0,instancesTransition:0};
      for(const b of lots.values())b.n=0;
      for(const t of items){
        stats.total++;
        if(![t.x,t.y,t.z].every(Number.isFinite)){stats.invalides++;continue;}
        const sp=t.sp||'',ancien=t.lv,s=positif(t.sc,.8+(positif(t.s,1)-1)*.36),k=Number.isFinite(t.k)?t.k:0,sy=positif(t.sc,s*(.92+k*.16));
        rot.setFromAxisAngle(up,k*6.28);
        const b=get(sp,t);
        if(b){
          append(b,m4.compose(pos.set(t.x,t.y-.05,t.z),rot,scale.set(s,sy,s)));
          if(b.niveau==='fixe')stats.fixe++;
          else {const n=b.niveau;stats[n===0?'detaille':'simplifie']++;if(ancien!=null&&ancien!==n)stats.changements++;t.lv=n;}
        }else{secours(t,sp,s,sy);stats.secours++;}
      }
      let triangles=0,instances=0,capacite=0;
      for(const [key,b] of lots){
        if(!b.n){retirer(key,b);continue;}
        b.mesh.count=b.n;b.mesh.instanceMatrix.needsUpdate=true;
        if(b.mesh.instanceColor)b.mesh.instanceColor.needsUpdate=true;
        // Recalcul après remplissage, indispensable à la bonne élimination des lots hors champ.
        b.mesh.computeBoundingSphere();
        instances+=b.n;capacite+=b.capacity;
        triangles+=b.n*(b.mesh.geometry.index?.count??b.mesh.geometry.attributes.position.count)/3;
      }
      result={...stats,lots:lots.size,instances,capacite,triangles,mode:'3d-fixe'};
      return {...result};
    },
    // La brume de Three dépend de la profondeur sur l'axe de caméra.
    // Ne jamais cacher un lot dont une partie peut encore être visible.
    // La marge de 10 m ne concerne que le retrait d'objets déjà noyés.
    visibilite(camera,portee=Infinity){
      let masques=0,instancesMasquees=0;
      if(camera&&Number.isFinite(portee)){
        camera.getWorldDirection(axeVue);camera.getWorldPosition(oeil);group.updateWorldMatrix(true,false);
        const echelle=group.matrixWorld.getMaxScaleOnAxis();
        for(const b of lots.values()){
          const bb=b.mesh.boundingSphere;
          const d=centreLot.copy(bb.center).applyMatrix4(group.matrixWorld).sub(oeil).dot(axeVue);
          b.mesh.visible=d-bb.radius*echelle<=portee+10;
          if(!b.mesh.visible){masques++;instancesMasquees+=b.n;}
        }
      } else for(const b of lots.values())b.mesh.visible=true;
      result.lotsMasques=masques;result.instancesMasquees=instancesMasquees;
    },
    stats:()=>({...result}),
    detail:()=>({qualite,mode:'3d-fixe'}),
    dispose() {
      if(disposed)return;disposed=true;
      for(const [key,b] of lots) retirer(key,b);
      viderDescriptions();
      for(const g of ownedGeo)g.dispose();
      for(const m of ownedMat)m.dispose();
    }
  };
}

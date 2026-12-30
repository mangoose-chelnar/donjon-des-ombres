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
  function get(sp,n) {
    if (!veg) return null;
    if (estMineral(sp)) return lot('fixe:'+sp,()=>({g:veg.rock?.(sp),m:mats.rockProp||mats.veg}));
    if (n===0) return lot('0:'+sp,()=>({g:veg.geoHi?.(sp,season),m:mats.veg}));
    if (n===1) return lot('1:'+sp,()=>({g:veg.geo?.(sp,season),m:mats.veg}));
    return lot('2:'+sp,()=>{
      const im=veg.image?.(sp,season);
      return im ? {g:cross,im,m:new THREE.MeshLambertMaterial({map:im.tex,alphaTest:.5,side:THREE.FrontSide}),proprietaireMaterial:true} : null;
    });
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
    setDetail(q) { qualite=qualiteVegetation(q); return qualite; },
    setSeason(s) {
      if (s===season) return false; season=s;
      for (const [key,b] of lots) if (/^[012]:/.test(key)) retirer(key,b);
      for (const key of absents) if (/^[012]:/.test(key)) absents.delete(key);
      return true;
    },
    rebuild(items, px, pz) {
      if(disposed) throw new Error('Végétation libérée');
      const stats={total:0,detaille:0,simplifie:0,image:0,fixe:0,secours:0,invalides:0,changements:0};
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
      for(const g of ownedGeo)g.dispose();
      for(const m of ownedMat)m.dispose();
      absents.clear();
    }
  };
}

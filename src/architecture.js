// Grammaire originale de petits corps de logis. Repère de façade : +z.
// Aucun accès, terrain, voisin, usage ou identifiant n'est modifié.
export const FORMES_COMPOSEES = Object.freeze(['l', 't', 'u']);
export function graineArchitecture(b) {
  let n = 2166136261;
  for (const c of `arch2:${b.id || ''}:${b.x}:${b.z}:${b.use || b.kind}`) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0;
  return n / 4294967296;
}

export function corpsComposes(F, D, forme, miroir = false) {
  if (!Number.isFinite(F) || !Number.isFinite(D) || F < 7 || D < 6 || !FORMES_COMPOSEES.includes(forme)) return null;
  // Le corps de rue conserve toute sa façade, y compris le seuil historique.
  const avant = D * 0.6, arriere = D - avant;
  const corps = [{ role: 'principal', x: 0, z: (D - avant) / 2, w: F, d: avant }];
  const aile = (x, w) => ({ role: 'aile', x, z: -D / 2 + arriere / 2, w, d: arriere });
  if (forme === 'l') corps.push(aile((miroir ? -1 : 1) * F * 0.24, F * 0.52));
  if (forme === 't') corps.push(aile(0, F * 0.46));
  if (forme === 'u') corps.push(aile(-F * 0.35, F * 0.30), aile(F * 0.35, F * 0.30));
  return corps;
}

// Un toit à croupes de longueur variable : quatre pans, faîtage sur l'axe long.
// Coordonnées en mètres, renvoyées pour le rendu et les tests indépendants de Three.
export function pansCroupes(w, d, h) {
  if (![w, d, h].every(v => Number.isFinite(v) && v > 0)) throw new RangeError('Dimensions de toit invalides');
  const a = [-w/2,0,-d/2], b = [w/2,0,-d/2], c = [w/2,0,d/2], e = [-w/2,0,d/2];
  const r = Math.abs(w-d)/2;
  const p = w>=d ? [-r,h,0] : [0,h,-r], q = w>=d ? [r,h,0] : [0,h,r];
  const faces = w>=d ? [[a,b,q,p],[b,c,q],[c,e,p,q],[e,a,p]] : [[a,b,p],[b,c,q,p],[c,e,q],[e,a,p,q]];
  // Sur un carré les deux extrémités se confondent : ne pas générer de triangle nul.
  return faces.map(f => f.filter((v,i) => !i || v.some((v0,k)=>v0!==f[i-1][k])));
}

export function profilDependance(b) {
  if (!b.dep || b.kind !== 'house' || b.use !== 'stable') return null;
  return /^e\d+$/.test(b.id || '') || /^Entrepôt/i.test(b.sign || '') ? 'entrepot' : 'grange';
}

export function enrichirPlan(b, F, D, A, plan) {
  const { V, Rd, door, use } = plan;
  const dep = profilDependance(b);
  if (dep && V.length === 1 && !Rd.length) {
    const v = V[0];
    // Ni nouvelles portes ni volumes supplémentaires : les ouvertures sont décoratives.
    return { ...plan, forme: dep, V: [{ ...v, ridge: 'z', roof: 'gable', rh: Math.min(F,D)*(dep==='grange'?.55:.43),
      chimney: false, shutters: 0, win: { f:false,b:false,l:false,r:false }, timber:false, wall:'bois', decor:dep }] };
  }
  // Ne pas retoucher les maisons mitoyennes, les pilotis, les galeries, les bâtiments
  // écrits à la main, les locaux de service ou les formes déjà composées.
  if (b.kind !== 'house' || use !== 'house' || b.shape || b.row || b.mill || b.coursive || A.stilts ||
      !/^g\d+$/.test(b.id || '') || V.length !== 1 || Rd.length) return plan;
  const v = V[0];
  if (v.storeys < 2 || v.jetty || v.x !== 0 || v.z !== 0 || v.w !== F || v.d !== D || door.x !== 0 || door.z !== D/2) return plan;
  const u = graineArchitecture(b), chance = A.composed ?? .45;
  if (u >= chance) return plan;
  const k = u/chance, forme = k<.35?'l':k<.75?'t':'u';
  const corps = corpsComposes(F,D,forme,k<.175);
  if (!corps) return plan;
  const V2 = corps.map((c,i) => i===0 ? { ...v, ...c, ridge:'x', win:{...v.win,b:false}, dormers:false } :
    { ...v, ...c, storeys:v.storeys-1, ridge:'z', rh:Math.min(v.sh*.78,c.w*.42), roof:'gable', jetty:0, chimney:false, dormers:false,
      doorX:null, win:{f:false,b:true,l:true,r:true} });
  return { ...plan, V:V2, forme };
}

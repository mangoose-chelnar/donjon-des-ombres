// Ce que la compagnie sait du pays. La grande carte et la carte des alentours ne montrent que cela ; le reste est sous
// la brume. On apprend de trois façons :
//   - en y allant : le terrain parcouru se dévoile (cases de 250 m), les lieux traversés sont connus ;
//   - en voyant : une enseigne aperçue de près est notée ; un lieu proche du chemin est repéré ;
//   - par ouï-dire : les habitants indiquent les commerces de leur bourg et les localités voisines.
// Tout tient dans G.flags.carte = { vu: { 'cx,cz': 1 }, lieux: { id: 1 vu | 2 ouï-dire }, commerces: { lieu: { bâtiment: 1 } } }.
import { DB } from './registry.js';
import * as Prov from './province.js';
import { biomeAt } from './terrain.js';
import { RIVERS } from './rivers.js';

export const CASE = 250;
export function carte(flags) { const c = (flags.carte = flags.carte || {}); c.vu = c.vu || {}; c.lieux = c.lieux || {}; c.commerces = c.commerces || {}; c.renseignements=c.renseignements||{}; return c; }
const NOTOIRE = 2500; // une ville de cette taille est connue de tous

// Le lieu est-il connu ? 1 : on y est passé ou on l'a vu ; 2 : on en a entendu parler ; 0 : inconnu
export function lieuConnu(flags, s) { const c = carte(flags); return flags.visited?.[s.id] ? 1 : c.lieux[s.id] || (!s.type && Prov.gamePop(s) >= NOTOIRE ? 2 : 0); }

// La compagnie est en (gx, gz) : le terrain alentour se dévoile, les lieux proches sont repérés
export function explorer(flags, gx, gz) { const c = carte(flags), cx = Math.floor(gx / CASE), cz = Math.floor(gz / CASE), k0 = cx + ',' + cz; if (c.ici === k0) return false; c.ici = k0;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j <= 5) c.vu[(cx + i) + ',' + (cz + j)] = 1;
  for (const s of Prov.placesNear ? Prov.placesNear(gx, gz, 1500) : []) if (!c.lieux[s.id] || c.lieux[s.id] === 2) c.lieux[s.id] = 1;
  return true; }

// Commerces et services d'un lieu : ce qui porte une enseigne
const SERVICE = { tavern: 'Auberge', temple: 'Temple', shop: 'Boutique', forge: 'Forge', stable: 'Écurie', mill: 'Moulin', keep: 'Château', palace: 'Palais' };
export const COULEUR = { tavern: '#c8862a', temple: '#e8e0c0', shop: '#3f8a5a', forge: '#b04a30', stable: '#8a6a3a', mill: '#d8c070', keep: '#6a6a78', palace: '#7a5aa0' };
export function commercesDe(s) { const z = Prov.layoutOf(s); return (z.buildings || []).filter((b) => !b.dep && (b.use && b.use !== 'house' || b.kind === 'temple' || b.kind === 'keep' || b.kind === 'palace')).map((b) => { const use = b.kind === 'temple' ? 'temple' : b.kind === 'keep' ? 'keep' : b.kind === 'palace' ? 'palace' : b.use; return { id: b.id, use, nom: b.sign || SERVICE[use] || 'Enseigne', genre: SERVICE[use] || 'Enseigne', x: b.x, z: b.z, gx: s.gx + b.x, gz: s.gz + b.z }; }).filter((b) => SERVICE[b.use]); }
export function commercesConnus(flags, s) { const k = carte(flags).commerces[s.id] || {}; return commercesDe(s).filter((b) => k[b.id]); }
// On passe près d'une enseigne : elle est notée. Rend celles qui viennent de l'être.
export function voirEnseignes(flags, s, x, z, r = 28) { const k = (carte(flags).commerces[s.id] = carte(flags).commerces[s.id] || {}), out = []; for (const b of commercesDe(s)) if (!k[b.id] && Math.hypot(b.x - x, b.z - z) < r) { k[b.id] = 1; out.push(b); } return out; }
// Seule une réponse effective du dialogue autorise un renseignement.
export function noterIndication(flags,hint,source,day){
 if(!hint||!Number.isInteger(hint.level)||hint.level<1||hint.level>3||!Number.isFinite(hint.radius))return null;
 const s=Prov.settlement(hint.id);if(!s)return null;
 const c=carte(flags),old=c.renseignements[s.id];
 if(lieuConnu(flags,s)===1||old&&old.level>=hint.level&&old.radius<=hint.radius)return null;
 c.lieux[s.id]=2;
 c.renseignements[s.id]={level:hint.level,radius:Math.min(12000,Math.max(hint.level===3?0:1000,hint.radius)),source:String(source||'habitant').slice(0,100),day};
 return s;
}
export function positionConnue(flags,s){
 const k=lieuConnu(flags,s),r=carte(flags).renseignements[s.id];
 if(!k)return null;
 if(k===1||r?.level===3)return {gx:s.gx,gz:s.gz,exact:true,radius:0,level:k===1?4:3};
 // On arrondit les coordonnées plutôt que de dessiner le vrai point sous un cercle.
 const radius=r?.radius||4000,step=radius;
 return {gx:Math.round(s.gx/step)*step,gz:Math.round(s.gz/step)*step,exact:false,radius,level:r?.level||1};
}
// Les enseignes ne sont indiquées que sur une réponse locale acceptée.
export function indications(flags,s,sujet){
 if(sujet!=='commerce')return null;
 const c=carte(flags),k=(c.commerces[s.id]=c.commerces[s.id]||{});
 const neufs=commercesDe(s).filter(b=>!k[b.id]).slice(0,3);
 for(const b of neufs)k[b.id]=2;
 return neufs.length?{quoi:'commerces',noms:neufs.map(b=>b.nom)}:null;
}
// --- Carte des alentours : centrée sur la compagnie, à quatre échelles ---------------------------------------------
export const ECHELLES = [400, 1200, 4000, 12000]; // demi-largeur de la vue, en mètres
export function dessinerAlentours(cv, G, zoom, extra = {}) { const g = cv.getContext('2d'), W = cv.width, H = cv.height, c = carte(G.flags), here = G.zone?.place, R = ECHELLES[zoom] ?? ECHELLES[1];
  if (!here) { g.fillStyle = '#2a241c'; g.fillRect(0, 0, W, H); g.fillStyle = '#d8c79a'; g.font = '16px Georgia'; g.textAlign = 'center'; g.fillText('Pas de carte ici : il faut être dehors.', W / 2, H / 2); return []; }
  const px = here.gx + G.pos.x, pz = here.gz + G.pos.z, sc = W / 2 / R, X = (x) => W / 2 + (x - px) * sc, Y = (z) => H / 2 + (z - pz) * sc, pts = [];
  const paper=g.createRadialGradient(W/2,H/2,10,W/2,H/2,Math.hypot(W,H)*.65);paper.addColorStop(0,'#c7b693');paper.addColorStop(1,'#968365');g.fillStyle=paper;g.fillRect(0,0,W,H); // papier vierge = terres inconnues
  const cs = CASE * sc, c0 = Math.floor((px - R) / CASE) - 1, c1 = Math.floor((px + R) / CASE) + 1, r0 = Math.floor((pz - R * H / W) / CASE) - 1, r1 = Math.floor((pz + R * H / W) / CASE) + 1;
  for (let r=r0;r<=r1;r++)for(let q=c0;q<=c1;q++)if(c.vu[q+','+r]){const b=biomeAt(q*CASE+125,r*CASE+125);g.fillStyle=b.mount>.5?'#999283':b.marsh>.55?'#899682':b.forest>.55?'#80936a':'#b9b27c';g.fillRect(X(q*CASE)-.5,Y(r*CASE)-.5,cs+1,cs+1);if(cs>12&&(b.forest>.55||b.mount>.45)){const x=X(q*CASE)+cs*.45,y=Y(r*CASE)+cs*.5,t=Math.min(8,cs*.2);g.strokeStyle=b.mount>.45?'#62594b':'#536b47';g.lineWidth=.9;g.beginPath();g.moveTo(x-t,y+t*.5);g.lineTo(x,y-t);g.lineTo(x+t,y+t*.5);if(b.mount<=.45){g.closePath();g.moveTo(x,y+t*.5);g.lineTo(x,y+t);}g.stroke();}}
  const vu = (x, z) => !!c.vu[Math.floor(x / CASE) + ',' + Math.floor(z / CASE)], dans = (x, z, m = 0) => Math.abs(x - px) < R + m && Math.abs(z - pz) < R * H / W + m;
  // rivières et routes : seulement là où le terrain est connu
  const trace = (p, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; let on = false; g.beginPath(); for (const q of p) { if (dans(q[0], q[1], 300) && vu(q[0], q[1])) { on ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])); on = true; } else on = false; } g.stroke(); };
  for (const r of RIVERS) trace(r.pts, '#4a7aa8', Math.max(1.2, (r.tier <= 0 ? 60 : r.tier === 1 ? 30 : 10) * sc));
  for (const e of DB.province.edges) { if (!dans((e.a.gx + e.b.gx) / 2, (e.a.gz + e.b.gz) / 2, Math.hypot(e.a.gx - e.b.gx, e.a.gz - e.b.gz) / 2)) continue; trace([[e.a.gx, e.a.gz], ...Prov.roadPoints(e), [e.b.gx, e.b.gz]], e.cls === 'grande' ? '#6a4a24' : '#8a6a40', e.cls === 'grande' ? 2.6 : e.cls === 'route' ? 1.6 : 1); }
  // lieux connus ; un lieu dont on a seulement entendu parler est en italique, d'un trait pointillé
  g.textAlign = 'center';
  for (const s of DB.province.list) { const pos=positionConnue(G.flags,s);if(!pos||!dans(pos.gx,pos.gz,pos.radius+100))continue; const k=lieuConnu(G.flags,s),x=X(pos.gx),y=Y(pos.gz),pop=Prov.gamePop(s),rad=pos.exact?Math.max(3,Math.min(30,(k===1?(Prov.layoutOf(s).built||40):40)*sc)):Math.max(4,Math.min(100,pos.radius*sc));
    g.setLineDash(k === 2 ? [4, 4] : []); g.strokeStyle = '#2a1c0c'; g.lineWidth = 1.5; g.fillStyle = k === 2 ? 'rgba(244,236,208,.25)' : 'rgba(160,110,70,.45)'; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.stroke(); g.setLineDash([]);
    g.font = `${k === 2 ? 'italic ' : pop >= 1000 ? 'bold ' : ''}${zoom <= 1 ? 14 : 12}px Georgia`; g.fillStyle = k === 2 ? '#614a32' : '#1a1008'; if (k === 2) { g.strokeStyle = '#e0cfac'; g.lineWidth = 3; g.strokeText(s.name, x, y - rad - 5); } g.fillText(s.name, x, y - rad - 5); pts.push({ x, y, s }); }
  // commerces connus du lieu, quand l'échelle le permet
  if (zoom <= 1) for (const s of DB.province.list) { if (!dans(s.gx, s.gz, 600) || !c.commerces[s.id]) continue; for (const b of commercesConnus(G.flags, s)) { const x = X(b.gx), y = Y(b.gz); g.fillStyle = COULEUR[b.use] || '#888'; g.strokeStyle = '#1a1008'; g.lineWidth = 1; g.fillRect(x - 4, y - 4, 8, 8); g.strokeRect(x - 4, y - 4, 8, 8);
      if (zoom === 0) { g.font = '11px Georgia'; g.fillStyle = '#1a1008'; g.textAlign = 'left'; g.fillText(b.nom, x + 7, y + 4); g.textAlign = 'center'; } pts.push({ x, y, b, s }); } }
  for (const l of extra.lieux || []) { if (!dans(l.gx, l.gz)) continue; const x = X(l.gx), y = Y(l.gz); g.fillStyle = l.rural?'#78944f':'#9b69b0'; g.strokeStyle = l.rural?'#364528':'#382344'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.closePath(); g.fill(); g.stroke(); if (zoom <= 2) { g.font = '11px Georgia'; g.fillStyle = '#1a1008'; g.fillText(l.name.split(' · ')[0], x, y - 9); } }
  // repères de la compagnie (découvertes) : une croix, et un cercle d'incertitude ; pointillé si l'on n'en est pas sûr
  for (const r of extra.reperes || []) { if (!dans(r.gx, r.gz, r.rayon)) continue; const x = X(r.gx), y = Y(r.gz), rr = Math.max(4, r.rayon * sc); g.strokeStyle = r.type === 'camp' || r.type === 'piste' ? '#8a2418' : r.type === 'faune' ? '#4f6a2a' : '#4a3a6a'; g.lineWidth = 1.5;
    g.setLineDash(r.sur ? [] : [3, 3]); g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); }
  // la compagnie
  g.save(); g.translate(W / 2, H / 2); g.rotate(-G.yaw); g.fillStyle = '#a02c20'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
  // échelle
  const bar = [100, 250, 500, 1000, 2500, 5000].find((m) => m * sc > 70) || 5000; g.fillStyle = '#5c432d'; g.fillRect(16, H - 22, bar * sc, 3); g.font = '12px Georgia'; g.textAlign = 'left'; g.fillText(bar >= 1000 ? bar / 1000 + ' km' : bar + ' m', 16, H - 28);
  g.strokeStyle='#725b3b';g.lineWidth=1;g.strokeRect(8,8,W-16,H-16);g.strokeRect(12,12,W-24,H-24);g.font='bold 14px Georgia';g.textAlign='center';g.fillStyle='#5c432d';g.fillText('N',W-31,28);g.beginPath();g.moveTo(W-31,33);g.lineTo(W-37,48);g.lineTo(W-31,44);g.lineTo(W-25,48);g.closePath();g.fill();
  return pts; }

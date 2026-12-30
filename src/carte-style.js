// Kit graphique original : papier, rose des vents, signes cartographiques.
// Aucune image, police ou service tiers n'est nécessaire.
import { carte, lieuConnu, positionConnue, CASE } from './carte.js';
import { biomeAt } from './terrain.js';
import { stableNumber } from './dialogue-horizon.js';
export function compass(g,x,y,r,light=false){
 g.save();g.translate(x,y);g.strokeStyle=light?'#d2bd86':'#665034';g.fillStyle=light?'#d2bd86':'#665034';g.lineWidth=1;
 g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
 for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);g.beginPath();g.moveTo(0,-r+(i%2?7:2));g.lineTo(3,0);g.lineTo(0,3);g.lineTo(-3,0);g.closePath();if(i===0)g.fill();else g.stroke();g.restore();}
 g.font='bold 11px Georgia';g.textAlign='center';g.fillText('N',0,-r-4);g.restore();
}
export function parchment(g,w,h){
 const v=g.createRadialGradient(w*.48,h*.46,0,w*.5,h*.5,Math.hypot(w,h)*.6);v.addColorStop(0,'#e8d8ae');v.addColorStop(.7,'#cabb92');v.addColorStop(1,'#a58a62');g.fillStyle=v;g.fillRect(0,0,w,h);
 // Grain fixe, discret, non aléatoire entre deux images.
 for(let i=0;i<1500;i++){const x=stableNumber('papier-x'+i)*w,y=stableNumber('papier-y'+i)*h;g.fillStyle=i%2?'rgba(75,48,20,.055)':'rgba(255,251,217,.07)';g.fillRect(x,y,1+i%3,1);}
}
function glyph(g,x,y,kind,size=6){
 g.save();g.translate(x,y);g.lineWidth=1;g.strokeStyle='#4b3929';g.fillStyle='#775137';
 if(kind==='city'){g.beginPath();g.rect(-size,-size*.5,size*2,size*1.25);g.fill();g.stroke();for(const tx of [-size,0,size]){g.fillRect(tx-2,-size-2,4,5);g.strokeRect(tx-2,-size-2,4,5);}}
 else if(kind==='temple'){g.beginPath();g.moveTo(-size,size*.6);g.lineTo(0,-size);g.lineTo(size,size*.6);g.closePath();g.fill();g.stroke();g.beginPath();g.moveTo(0,-size-5);g.lineTo(0,-size+2);g.moveTo(-3,-size-3);g.lineTo(3,-size-3);g.stroke();}
 else{g.beginPath();g.moveTo(-size,0);g.lineTo(0,-size);g.lineTo(size,0);g.lineTo(size*.65,size*.7);g.lineTo(-size*.65,size*.7);g.closePath();g.fill();g.stroke();}
 g.restore();
}
export function provinceProjection(places,W,H,view={}){
 const x0=Math.min(...places.map(s=>s.gx)),x1=Math.max(...places.map(s=>s.gx)),z0=Math.min(...places.map(s=>s.gz)),z1=Math.max(...places.map(s=>s.gz));
 const sc=Math.min((W-70)/Math.max(1,x1-x0),(H-70)/Math.max(1,z1-z0))*(view.zoom||1),cx=(x0+x1)/2+(view.dx||0),cz=(z0+z1)/2+(view.dz||0);
 return {sc,cx,cz,X:x=>W/2+(x-cx)*sc,Y:z=>H/2+(z-cz)*sc};
}
export function drawProvince(cv,{places,edges,rivers,flags,here,selected,sites=[],view={},layers={},routePoints,gamePop}){
 const g=cv.getContext('2d'),W=cv.width,H=cv.height,p=provinceProjection(places,W,H,view),{X,Y,sc}=p,c=carte(flags);
 parchment(g,W,H);
 const visible=(x,z)=>!!c.vu[Math.floor(x/CASE)+','+Math.floor(z/CASE)];
 // Terrain réellement exploré ; la couleur ne dévoile pas le relief hors brouillard.
 const step=Math.max(1,Math.floor(1/(CASE*sc))),seenCells=new Set();
 for(const key of Object.keys(c.vu)){const [i,j]=key.split(',').map(Number),x=X(i*CASE),y=Y(j*CASE);if(x<-10||x>W+10||y<-10||y>H+10)continue;
  const cellKey=Math.floor(i/step)+','+Math.floor(j/step);if(seenCells.has(cellKey))continue;seenCells.add(cellKey);
  const b=layers.relief!==false?biomeAt(i*CASE+125,j*CASE+125):null;
  g.fillStyle=b?(b.mount>.45?'#9b9281':b.marsh>.55?'#829280':b.forest>.55?'#83966d':'#b2b386'):'#b9b58a';const side=Math.max(2,CASE*sc*step);g.fillRect(x,y,side,side);
 }
 const line=(pts,col,width)=>{g.strokeStyle=col;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.beginPath();let on=false;for(const [x,z] of pts){if(visible(x,z)){if(on)g.lineTo(X(x),Y(z));else g.moveTo(X(x),Y(z));on=true;}else on=false;}g.stroke();};
 if(layers.water!==false)for(const r of rivers)line(r.pts,'#4e7884',r.tier<=0?2.8:r.tier===1?1.8:1);
 if(layers.roads!==false)for(const e of edges){if(!visible(e.a.gx,e.a.gz)&&!visible(e.b.gx,e.b.gz))continue;const pts=routePoints(e);line(pts,e.cls==='grande'?'#785232':'#9a7850',e.cls==='grande'?2.1:1.1);}
 const hits=[],labels=[];
 for(const s of places){const pos=positionConnue(flags,s);if(!pos)continue;const x=X(pos.gx),y=Y(pos.gz);if(x<-20||x>W+20||y<-20||y>H+20)continue;const k=lieuConnu(flags,s),pop=gamePop(s),active=s.id===selected||s===here;
  if(layers.towns===false&&!active)continue;
  if(!pos.exact){g.save();g.setLineDash([3,3]);g.strokeStyle='#876742';g.fillStyle='rgba(235,210,153,.22)';g.lineWidth=1.2;g.beginPath();g.arc(x,y,Math.max(6,pos.radius*sc),0,Math.PI*2);g.fill();g.stroke();g.restore();g.font='bold 12px Georgia';g.textAlign='center';g.fillStyle='#735535';g.fillText('?',x,y+4);}
  else if(layers.towns!==false){glyph(g,x,y,s.type==='monastery'?'temple':pop>=1000?'city':'house',pop>=2500?6:pop>=1000?5:3);}
  else if(!active)continue;
  if(layers.transport!==false&&flags.visited?.[s.id]&&(s.port||s.relay)){g.fillStyle='#426675';g.strokeStyle='#e3d2a7';g.lineWidth=1;g.fillRect(x+7,y+3,8,8);g.strokeRect(x+7,y+3,8,8);g.fillStyle='#fff5d5';g.font='bold 8px Georgia';g.textAlign='center';g.fillText(s.port?'P':'D',x+11,y+10);}
  if(active){g.strokeStyle=s===here?'#9f332b':'#a46b2e';g.lineWidth=2;g.beginPath();g.arc(x,y,12,0,Math.PI*2);g.stroke();}
  hits.push({s,x,y,exact:pos.exact});labels.push({s,x,y,priority:active?100:pop>=2500?10:pop>=1000?5:1,italic:!pos.exact,active,k});
 }
 if(layers.sites!==false)for(const s of sites){const x=X(s.gx),y=Y(s.gz);if(x<0||x>W||y<0||y>H)continue;g.fillStyle=s.rural?'#6a8050':'#825878';g.strokeStyle=s.rural?'#364528':'#4d3349';g.beginPath();g.moveTo(x,y-5);g.lineTo(x+5,y);g.lineTo(x,y+5);g.lineTo(x-5,y);g.closePath();g.fill();g.stroke();hits.push({s,x,y,exact:true});if(s.id===selected)labels.push({s,x,y,priority:100,active:true});}
 const occupied=[];g.textAlign='center';
 for(const l of labels.sort((a,b)=>b.priority-a.priority)){if(!l.active&&l.priority===1&&view.zoom<2)continue;g.font=(l.italic?'italic ':l.priority>=5?'bold ':'')+'12px Georgia';const width=g.measureText(l.s.name).width+8,rect={x:l.x-width/2,y:l.y-22,w:width,h:15};if(!l.active&&occupied.some(o=>rect.x<o.x+o.w&&rect.x+rect.w>o.x&&rect.y<o.y+o.h&&rect.y+rect.h>o.y))continue;occupied.push(rect);g.strokeStyle='#e3d2a7';g.lineWidth=3;g.strokeText(l.s.name,l.x,l.y-10);g.fillStyle='#493622';g.fillText(l.s.name,l.x,l.y-10);}
 g.strokeStyle='#745b3a';g.lineWidth=1.5;g.strokeRect(8,8,W-16,H-16);g.strokeRect(12,12,W-24,H-24);compass(g,W-43,53,22);
 g.fillStyle='#634a31';g.font='bold 23px Georgia';g.textAlign='left';g.fillText('Stirland',24,38);g.font='italic 11px Georgia';g.fillText('Papier vierge : terres non cartographiées',24,54);
 const bar=[1000,2500,5000,10000,25000,50000,100000].find(m=>m*sc>=55)||100000;const length=bar*sc;
 g.fillRect(25,H-27,length,3);g.font='12px Georgia';g.fillText(bar/1000+' km',25,H-33);
 return {hits,projection:p};
}

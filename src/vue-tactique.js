// CC0 — seconde caméra : le terrain et les objets restent ceux de la scène du jeu.
import * as THREE from '../vendor/three.module.min.js';
import { creerGrille, chemin } from './terrain-tactique.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export class VueTactique {
 constructor(){this.active=false;this.paused=false;this.angle=Math.PI/4;this.zoom=38;this.gridOn=true;this.camera=new THREE.OrthographicCamera(-20,20,20,-20,.1,350);this.path=[];this.target=null;this.grid=null;this.zone=null;this.overlay=null;this.marker=null;this.status=null}
 bind(canvas){this.canvas=canvas}
 toggle(zone,pos){if(this.active){this.close();return false}if(!zone)return false;this.active=true;this.paused=true;this.zone=zone;this.rebuild(pos);return true}
 close(){this.active=false;this.paused=false;this.path=[];this.target=null;this.grid=null;this.clearGraphics();this.zone=null;this.status?.remove();this.status=null}
 clearGraphics(){for(const o of [this.overlay,this.marker,this.routeLine]){if(!o)continue;o.removeFromParent();o.traverse(x=>{x.geometry?.dispose();x.material?.dispose()})}this.overlay=this.marker=this.routeLine=null}
 rebuild(pos){this.clearGraphics();this.grid=creerGrille(this.zone,pos);this.path=[];this.target=null;
  const ring=new THREE.Mesh(new THREE.RingGeometry(.65,.94,24),new THREE.MeshBasicMaterial({color:0xe9d699,side:THREE.DoubleSide,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=10;
  this.marker=new THREE.Group();this.marker.add(ring);const token=new THREE.Mesh(new THREE.CylinderGeometry(.33,.48,1.3,8),new THREE.MeshLambertMaterial({color:0x527b9d}));token.position.y=.65;this.marker.add(token);this.zone.group.add(this.marker);
 }
 makeOverlay(){if(!this.grid?.ready)return;const g=this.grid,pts=[],colors=[];const good=new THREE.Color(0xa6c6a1),bad=new THREE.Color(0xbd735b);let stride=2;
  for(let z=0;z<g.n;z+=stride)for(let x=0;x<g.n;x+=stride){let i=z*g.n+x,p=g.point(i),col=g.flags[i]&3?bad:good;for(const [dx,dz] of [[stride,0],[0,stride]]){if(x+dx>=g.n||z+dz>=g.n)continue;let q=g.point((z+dz)*g.n+x+dx);pts.push(p.x,p.y+.13,p.z,q.x,q.y+.13,q.z);colors.push(col.r,col.g,col.b,col.r,col.g,col.b)}}
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));this.overlay=new THREE.LineSegments(geom,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.26,depthWrite:false}));this.overlay.visible=this.gridOn;this.zone.group.add(this.overlay)
 }
 drawPath(){if(this.routeLine){this.routeLine.removeFromParent();this.routeLine.geometry.dispose();this.routeLine.material.dispose();this.routeLine=null}if(!this.path.length)return;const pts=this.path.map(p=>new THREE.Vector3(p.x,p.y+.25,p.z));this.routeLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffe6a1,depthTest:false}));this.routeLine.renderOrder=11;this.zone.group.add(this.routeLine)}
 setPath(pos,to){if(!this.grid?.ready)return false;this.grid.refresh(to.x,to.z,3);const p=chemin(this.grid,pos,to,{radius:.48});if(!p)return false;this.path=p;this.target=null;this.drawPath();return true}
 rayGround(nx,ny){if(!this.grid?.ready)return null;const rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2(nx,ny),this.camera);const r=rc.ray,g=this.grid;let prev=null;
  for(let t=0;t<220;t+=.6){const v=r.at(t,new THREE.Vector3()),i=g.index(v.x,v.z);if(i<0){prev=null;continue}let h=v.y-g.level[i];if(h<=0&&prev&&prev.h>0){let a=prev.t,b=t;for(let j=0;j<12;j++){let m=(a+b)/2,q=r.at(m,new THREE.Vector3()),k=g.index(q.x,q.z);if(k>=0&&q.y>g.level[k])a=m;else b=m}let q=r.at((a+b)/2,new THREE.Vector3());return {x:q.x,z:q.z}}prev={t,h}}
  return null
 }
 pick(nx,ny,units){let best=null,dd=Infinity;const p=new THREE.Vector3();for(const m of units){if(m.dying||m.gone)continue;p.set(m.x,(m.sprite?.position.y??0)+(m.def?.h??1.8)*.55,m.z).project(this.camera);let d=Math.hypot((p.x-nx)*(this.canvas?.clientWidth||800)/2,(p.y-ny)*(this.canvas?.clientHeight||600)/2);if(d<24&&d<dd&&p.z>=-1&&p.z<=1){dd=d;best=m}}return best}
 update(zone,pos,y){if(!this.active)return;if(zone!==this.zone){this.close();return}const g=this.grid;if(!g)return;
  // Recentrage uniquement aux limites du terrain extrait.
  if(pos.x<g.x0+10||pos.z<g.z0+10||pos.x>g.x0+g.n*g.step-10||pos.z>g.z0+g.n*g.step-10)this.rebuild(pos);
  if(!this.grid.ready){const debut=performance.now();for(let i=0;i<8;i++){if(this.grid.advance(1)){this.makeOverlay();break}if(performance.now()-debut>5)break}}
  if(this.overlay)this.overlay.visible=this.gridOn;
  const aspect=(this.canvas?.clientWidth||1)/(this.canvas?.clientHeight||1),h=this.zoom/2;this.camera.left=-h*aspect;this.camera.right=h*aspect;this.camera.top=h;this.camera.bottom=-h;this.camera.updateProjectionMatrix();this.camera.position.set(pos.x+Math.sin(this.angle)*58,y+82,pos.z+Math.cos(this.angle)*58);this.camera.lookAt(pos.x,y,pos.z);this.camera.updateMatrixWorld(true);
  if(this.marker)this.marker.position.set(pos.x,y+.12,pos.z);
  if(typeof document!=='undefined'){if(!this.status){this.status=document.createElement('div');Object.assign(this.status.style,{position:'fixed',top:'12px',left:'50%',transform:'translateX(-50%)',zIndex:'12',background:'#20251fe8',color:'#f1e4c4',border:'1px solid #857657',padding:'8px 14px',borderRadius:'4px',font:'13px system-ui',pointerEvents:'none',textAlign:'center',maxWidth:'80vw'});document.body.append(this.status)}this.status.textContent=(this.paused?'PAUSE TACTIQUE · ': 'VUE TACTIQUE · ')+(this.grid.ready?'Clic : ordre / cible  ·  Espace : pause  ·  T : retour  ·  G : grille  ·  [ / ] : rotation':'Extraction de la grille… '+Math.round((this.grid.phase+this.grid.row/this.grid.n)*50)+' %')}
 }
 zoomBy(delta){this.zoom=clamp(this.zoom*Math.exp(delta*.001),15,70)}
}

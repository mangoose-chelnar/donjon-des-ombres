import {carteRurale,siteRural,TYPES_RURAUX} from './sites-ruraux.js';
// Interface : HUD, panneaux (fiche, sac, sorts, dialogue, boutique, journal, carte, menu), écran titre.
import { DB } from './registry.js';
import { topicOf, stateOf as dialogueState, begin as dialogueBegin, answer as dialogueAnswer, relance as dialogueRelance, taskAction, tasks as dialogueTasks, getMemory as memoireDe, profession as professionDe, skillFor as competence } from './dialogues.js';
import { contactsOf } from './dialogue-social.js';
import { relationLue, lecture as lectureRelation } from './memoire.js';
import { rappelSocial, etatSocial } from './social.js';
import { makeDialogueContext } from './dialogue-province.js';
import { TOPICS } from './dialogue-registre.js';
import { chargerIA, chargerComprehension, sujetDeQuestion, intentionDeQuestion, iaDisponible, parler } from './dialogue-ia.js';
import { choixDialogue, pageDialogue, relancesProposees, ecranDialogue } from './dialogue-choix.js';
import { solliciter, choixMission, acteMission, mondeMissions, offreOuverteDe, etatMissions, choixTiers, acteDeTiers, acteSpontane, appliquer as appliquerMission } from './dialogue-missions.js';
import { choisirInitiative, effetsInitiative } from './pnj-initiative.js';
import { populationsState, demanderPatrouille } from './populations.js';
import { choixSociaux, jouer as jouerSocial, suites as suitesSociales, detailMods, retenue } from './dialogue-influence.js';
import { enqueteur } from './competences-terrain.js';
import { specialisteDe } from './competences-sociales.js';
import { decouvertes, reperesCarte, noterDecouverte } from './decouvertes.js';
// B06 : une confidence d'habitant sur un camp se note au journal et sur la carte, telle qu'il la connaît
function noterPiste(res,npc){const p=res?.piste;if(!p)return;const d=noterDecouverte(G.flags,{...p,jour:Math.floor(G.time/1440),par:npc.name});if(d)log(npc.name+' : '+p.court+' — noté dans le journal et sur la carte.','good');}
import { economieState } from './economie-province.js';
import { RACES } from './carrieres/jeu.js';
import { VOCATIONS, BRANCHES, CARRIERES } from './carrieres/catalogue.js';
import { carrierePanel, action as carriereAction, ACTIONS as CAR_ACTIONS } from './carrieres/interface.js';
import { carte, lieuConnu, positionConnue, noterIndication, indications, commercesConnus, dessinerAlentours, ECHELLES, COULEUR } from './carte.js';
import { compass, drawProvince } from './carte-style.js';
import { portrait } from './art.js';
import { STAT_NAMES } from './data.js';
import * as Game from './game.js';
import { CARTES, TACHES } from './bivouac.js';
import * as Prov from './province.js';
import * as Rivers from './rivers.js';
import { LIEUX, lieuxConnus, lieuRemarquable, infoLieu } from './lieux-remarquables.js';

const { G, api } = Game;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let panel = null; // nom du panneau ouvert
let provinceView={zoom:1,dx:0,dz:0};const mapLayers={relief:true,roads:true,water:true,towns:true,sites:true,transport:true};let miniZoom=1;
let shopVendeur = null; /* la personne qui tient la boutique ouverte (une remise de faveur ne vaut que chez elle) */
let carTx = 0, mapMode = 'alentours', mapZoom = 1, mapSel = null, tab = 0, dlg = null, shopId = null, shopTitle = '', onDeath = null, confirmNew = false;

export function initUI() {
  Object.assign(G.ui, { title: () => { buildParty(); showTitle(); }, party: buildParty, log, refresh, hurt, banner, dialogue, death, shop, key, isOpen: () => !!panel, closePanel: () => close(), bivouac: () => open('bivouac'), initiative: (L) => initiativeProche(L), acteSpontane: (a) => noterActe(a) });
  $('panel').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.v); });
  $('panel').addEventListener('submit',e=>{if(e.target.id!=='dialogue-keyword')return;e.preventDefault();const input=e.target.elements.mot; if(input?.value.trim())askDialogue(input.value.slice(0,120),true);});
  $('panel').addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target.id==='dialogue-mot'){e.preventDefault();e.stopPropagation();act('dialogueMenu','main');}});
  $('buttons').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.v); });
  $('title').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.v); });
  $('party').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) { const i = +c.dataset.i; if (Game.alive(G.party[i])) G.sel = i; } });
  const tactique=document.createElement('button');tactique.dataset.a='tactical';tactique.textContent='Tactique (T)';$('buttons').append(tactique);
  const mini=$('minimap');mini.addEventListener('wheel',e=>{e.preventDefault();miniZoom=Math.max(.6,Math.min(3,miniZoom*(e.deltaY<0?1.25:.8)));minimap();},{passive:false});
  chargerComprehension(); // le réseau de compréhension (4 Mo) ; sans lui, la recherche par mots-clés
  showTitle();
}
initUI.title = () => showTitle();

// --------------------------------------------------------------------------- Actions
const ACTIONS = {
  new: () => showCreation(),
  pickRace: (v) => { creation.race = v; showCreation(); },
  pickVoc: (v) => { creation.voc = v; creation.career = CARRIERES.find((c) => c.tier === 'I' && c.vocationId === v).id; showCreation(); },
  pickCareer: (v) => { creation.career = v; showCreation(); },
  begin: () => { const inp = document.getElementById('heroname'); $('title').hidden = true; Game.newGame({ race: creation.race, career: creation.career }, inp?.value || creation.name); buildParty(); },
  backTitle: () => showTitle(),
  continue: () => { const s = Game.readSave(); if (s) { $('title').hidden = true; Game.loadGame(s); buildParty(); } },
  tactical: () => Game.toggleTactical(),
  attack: () => Game.attack(), cast: () => Game.quickCast(), use: () => Game.interact(), rest: () => Game.rest(),
  open: (v) => open(v), close: () => close(),
  soigner: () => { Game.premiersSoins(tab); render(); },
  bivTache: (v) => { Game.bivouacTache(+v); render(); }, bivGarder: (v) => { Game.bivouacGarder(v); render(); },
  bivCarte: (v) => { close(); Game.bivouacNuit(v); }, bivDormir: () => { close(); Game.bivouacNuit(null); },
  bivVeille: (v) => { Game.bivouacVeille(+v); render(); },
  bivGardeMode: () => { Game.bivouacGardeMode(); render(); },
  bivGardeH: (v) => { const [i, d] = String(v).split(':'); Game.bivouacGardeHeures(+i, +d); render(); },
  bivGardeTot: (v) => { Game.bivouacGardeAvancer(+v); render(); },
  bivHalte: () => { close(); Game.halte(); }, bivRepas: () => { close(); Game.pauseRepas(); },
  tab: (v) => { tab = +v; render(); },
  open: (v) => open(v),
  ...Object.fromEntries(CAR_ACTIONS.map((a) => [a, (v) => { const m = carriereAction(G, tab, a, v, 'tx' + Date.now() + ':' + (carTx++), 1 + Math.floor(Math.random() * 100)); if (m) { log(m[0], m[1]); if (m[1] === 'good') { Game.sfx('level'); Game.save(true); } } const c = G.party[tab]; c.hp = Math.min(c.hp, Game.maxHp(c)); render(); }])),
  item: (v) => { Game.useItem(+v, tab); render(); },
  unequip: (v) => { Game.unequip(tab, v); render(); },
  quick: (v) => { G.party[tab].quick = v; render(); },
  magicstudy: (v) => { if(Game.chooseMagicStudy(tab,v))render(); },
  castnow: (v) => { Game.cast(tab, v); render(); },
  dialogueTopic: (v) => askDialogue(v),
  dialogueRelance: (v) => askRelance(v),
  dialogueMission: (v) => askMission(v),
  dialogueTiers: (v) => askTiers(v),
  dialogueSocial: (v) => { const c=socialIci().find(x=>x.id===v);if(c?.parole?.length>1){dlg.menu='qui:'+v;render();}else askSocial(v); },
  dialogueDetail: () => { try{localStorage.setItem('ddo-social-detail',detailSocial()?'0':'1');}catch(e){} render(); },
  dialogueParole: (v) => { const [id,i]=String(v).split('|');dlg.orateur=+i;askSocial(id); }, // « Qui prend la parole ? » : le joueur choisit l'orateur
  dialogueMenu: (v) => {if(!dlg||panel!=='dialogue')return;dlg.menu=v;dlg.page=0;render();if(v==='keyword')$('dialogue-mot')?.focus();else $('dialogue-choix')?.querySelector('button')?.focus();},
  dialoguePage: (v) => {if(!dlg||panel!=='dialogue')return;dlg.page=Math.max(0,Number(v)||0);render();$('dialogue-choix')?.querySelector('button')?.focus();},
  mapMode: (v) => { mapMode = v; render(); },
  provinceZoom: (v) => { provinceView.zoom=Math.max(1,Math.min(12,provinceView.zoom*(+v>0?1.5:1/1.5)));render(); },
  provinceReset: () => { provinceView={zoom:1,dx:0,dz:0};render(); },
  mapLayer: (v) => {if(Object.hasOwn(mapLayers,v)){mapLayers[v]=!mapLayers[v];render();}},
  mapZoom: (v) => { mapZoom = Math.max(0, Math.min(ECHELLES.length - 1, mapZoom + +v)); render(); },
  dialogueReturn: () => { if(!dlg||panel!=='dialogue')return;interrompre();dlg.response=null;dlg.menu='main';dlg.page=0;render();$('dialogue-choix')?.querySelector('button')?.focus(); },
  dialogueTask: (v) => {if(!dlg||panel!=='dialogue')return;interrompre();dlg.response=taskAction(dialogueState(G.flags),dlg.npc,makeDialogueContext(G,api,dlg.npc,'aide'),v,G);dlg.menu='main';dlg.lastTopic='aide';dlg.page=0;if(dlg.response.done)log('Service rendu à '+dlg.npc.name+'.','good');render();},
  opt: (v) => {
    const o = dlg?.node?.options?.[+v]; if(!o)return; const r = o.go ? o.go() : null;
    if (r === 'keep') return;
    if (r === 'close' || !panel) return close();
    if(panel!=='dialogue'||!dlg)return;
    interrompre();
    dlg.node = r && typeof r === 'object' ? r : talkNode(dlg.npc); dlg.response=null;dlg.menu='main';dlg.page=0;dlg.optPage=0;render();
  },
  dialogueOptPage: (v) => { if(!dlg||panel!=='dialogue')return;dlg.optPage=Math.max(0,+v||0);render();$('dialogue-choix')?.querySelector('button')?.focus(); }, // B07 : une longue liste de services (soins) se pagine
  buy: (v) => { const it = DB.items[v]; if (api.pay(api.prixAchat(it.price, shopVendeur))) { G.bag.push(v); log(`Acheté : ${it.name}.`); } render(); },
  sell: (v) => { const id = G.bag[+v], it = DB.items[id]; G.bag.splice(+v, 1); G.gold += Math.floor(it.price / 2); Game.sfx('coin'); render(); },
  save: () => { Game.save(); close(); },
  importer: () => { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = async () => { const fichier = f.files?.[0]; if (!fichier) return; let r; try { r = Game.importerPartie(await fichier.text()); } catch (e) { r = { ok: false, raison: e.message }; }
    if (r.ok) { close(); $('title').hidden = true; buildParty(); log('Partie importée' + (r.province ? ', province comprise.' : ' ; la province est reconstruite.') + (r.note ? ' ' + r.note + '.' : ''), 'good'); } else { const m = 'Ce fichier ne peut pas être importé : ' + r.raison + '.'; const p = document.getElementById('importmsg'); if (p) p.textContent = m; else log(m, 'bad'); } }; f.click(); },
  exporter: () => { const t = Game.exporterPartie(); if (t) { const lien = document.createElement('a'); lien.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); lien.download = 'donjon-des-ombres-partie.json'; document.body.appendChild(lien); lien.click(); lien.remove(); setTimeout(() => URL.revokeObjectURL(lien.href), 5000); } close(); },
  travel: (v) => { close(); if (Game.travelTo(v)) mapSel = null; },
  asknew: () => { confirmNew = true; render(); },
  restart: () => { close(); showCreation(); },
  revive: () => { const f = onDeath; onDeath = null; panel = null; $('panel').hidden = true; f?.(); },
};
function act(a, v) { ACTIONS[a]?.(v); }

function open(name) {
  if (!G.started || panel === 'death') return;
  if (panel === name) return close();
  panel = name; confirmNew = false; G.paused = true; Game.releasePointer();
  if (name === 'char') tab = G.sel;
  $('panel').hidden = false; render();
}
function close() { if (panel === 'death') return; panel = null; dlg = null; $('panel').hidden = true; G.paused = false; }
function key(k, e) {
  if (!G.started) return false;
  if (k === 'escape') { panel ? close() : open('menu'); return true; }
  if (panel === 'death') return true;
  if (panel === 'dialogue' && ['tab','enter',' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) return false;
  const map = { i: 'char', tab: 'char', j: 'journal', m: 'map', ',': 'map', k: 'carriere' };
  if (map[k] && (!panel || ['char', 'journal', 'map', 'carriere'].includes(panel))) { open(map[k]); return true; }
  return !!panel;
}

// --------------------------------------------------------------------------- HUD
const logEl = () => $('log');
function log(msg, cls = '') {
  if (logEl().lastChild?.textContent === msg) return; // pas de répétition immédiate
  const d = document.createElement('div'); d.className = 'line ' + cls; d.textContent = msg;
  logEl().appendChild(d);
  while (logEl().children.length > 7) logEl().firstChild.remove();
  setTimeout(() => d.remove(), 11000);
}
let bannerT = null;
function banner(name, sub) {
  $('banner').innerHTML = `<b>${esc(name)}</b><span>${esc(sub || '')}</span>`;
  $('banner').classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => $('banner').classList.remove('on'), 3500);
}
function hurt(i) {
  const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  const c = $('party').children[i]; if (c) { c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); }
}
// L'état de fatigue se dit en un mot à côté du nom, seulement quand il compte (ni jauge ni chiffre)
// L'allure et le terrain, quand ils changent quelque chose à la marche
function allureDite() { const m = Game.etatMarche?.(); if (!m?.terrain || G.zone?.indoor) return ''; const t = m.terrain, dit = [m.monte ? 'en selle' : '', m.allure !== 'normale' ? m.allureNom : '', t.vitesse !== 1 ? t.nom : ''].filter(Boolean).join(', '); return dit ? ' · ' + dit : ''; }
function fatigueDite(i) { const e = Game.etatMarche?.().groupe[i]; if (!e || G.party[i].mort) return ''; const las = !['Reposé', 'En forme'].includes(e.etat), court = e.souffle < 25; /* à bout de souffle : le même seuil qu'en combat (fatigue.js) */ return las || court ? ` <span style="font-size:.72em;opacity:.85;color:${court || e.etat !== 'Fatigué' ? '#e08a6a' : '#d8c48a'}">· ${[las ? e.etat.toLowerCase() : null, court ? 'essoufflé' : null].filter(Boolean).join(', ')}</span>` : ''; }
function buildParty() {
  const p = $('party'); p.innerHTML = '';
  G.party.forEach((ch, i) => {
    const d = document.createElement('div'); d.className = 'card'; d.dataset.i = i;
    d.innerHTML = `<div class="face"></div><div class="info"><div class="nm">${i + 1}. ${esc(ch.name)}${fatigueDite(i)}</div><div class="bar hp"><i></i></div><div class="bar mp"><i></i></div><div class="bar rec"><i></i></div></div>`;
    d.querySelector('.face').appendChild(portrait({ ...ch.face, cls: ch.cls }));
    p.appendChild(d);
  });
}
function refresh() {
  if (!G.started) return;
  const cards = $('party').children;
  G.party.forEach((ch, i) => {
    const c = cards[i]; if (!c) return;
    const b = c.querySelectorAll('.bar i'), mh = Game.maxHp(ch), mm = Game.maxMp(ch);
    b[0].style.width = (100 * ch.hp / mh) + '%'; b[1].style.width = mm ? (100 * ch.mp / mm) + '%' : '0';
    b[2].style.width = (100 * Math.min(1, ch.rec / 1.5)) + '%';
    c.classList.toggle('sel', i === G.sel); c.classList.toggle('ko', ch.hp <= 0); c.classList.toggle('low', ch.hp > 0 && ch.hp < mh * 0.3);
    c.title = `${ch.name} : ${ch.hp}/${mh} PV${mm ? `, ${ch.mp}/${mm} PM` : ''}`;
  });
  $('info').textContent = `${G.gold} co · ${G.food} rations · ${Game.clock()}${allureDite()}${G.buffs.bless > 0 ? ' · Béni' : ''}${G.buffs.shield > 0 ? ' · Bouclier' : ''}${G.zone?.roomAt?.(G.pos.x, G.pos.z) ? ' · ' + G.zone.roomAt(G.pos.x, G.pos.z) : ''}`;
  const pr = $('prompt'); pr.hidden = !G.prompt || G.paused; if (G.prompt) pr.textContent = `[E] ${G.prompt.label}`;
  const tg = $('target'), m = G.target; tg.hidden = !m;
  if (m) { tg.firstElementChild.textContent = m.def.name; tg.querySelector('i').style.width = Math.max(0, 100 * m.hp / m.def.hp) + '%'; }
  minimap();
}
function minimap() {
  const cv = $('minimap'), g = cv.getContext('2d'), S = cv.width, z = G.zone; if (!z) return;
  const bg=g.createRadialGradient(S/2,S/2,8,S/2,S/2,S*.68);bg.addColorStop(0,z.indoor?'#29251d':'#506747');bg.addColorStop(1,'#181b17');g.fillStyle=bg;g.fillRect(0,0,S,S);
  const CS = z.cs || 4;
  const sc = (z.indoor ? (CS < 4 ? 4 : 1.5) : 1.1)*miniZoom, X = (x) => S / 2 + (x - G.pos.x) * sc, Y = (y) => S / 2 + (y - G.pos.z) * sc;
  if (z.indoor) {
    const ex = G.flags.explored[z.id] || {},seen=(x,y)=>!!ex[Math.floor(x/CS)+','+Math.floor(y/CS)];
    for (const k in ex) { const [c, r] = k.split(',').map(Number), ch = z.grid[r]?.[c]; if (!ch) continue; g.fillStyle = ch === '#' ? '#5a5248' : ch === 'D' ? '#a06a30' : '#b8a888'; g.fillRect(X(c * CS), Y(r * CS), CS * sc + 0.5, CS * sc + 0.5); }
    g.strokeStyle = '#5a5248'; g.lineWidth = 2;
    for (const s of z.segs || []) { if(!seen((s[0]+s[2])/2,(s[1]+s[3])/2))continue;g.beginPath(); g.moveTo(X(s[0]), Y(s[1])); g.lineTo(X(s[2]), Y(s[3])); g.stroke(); }
    g.strokeStyle = '#a06a30';
    for (const k in z.thin || {}) { const s = z.thin[k].s; if(!seen((s[0]+s[2])/2,(s[1]+s[3])/2))continue;g.beginPath(); g.moveTo(X(s[0]), Y(s[1])); g.lineTo(X(s[2]), Y(s[3])); g.stroke(); }
    g.fillStyle = '#ffe060'; for (const n of z.npcs) if(seen(n.x,n.z))g.fillRect(X(n.x) - 2, Y(n.z) - 2, 4, 4);
  } else {
    // Rivers from the spatial index and the same traced roads as the 3D terrain.
    if(z.place){const radius=S/(2*sc),gx=z.place.gx+G.pos.x,gz=z.place.gz+G.pos.z;
      g.strokeStyle='#7399a0';g.lineCap='round';
      for(const r of Rivers.riverSegsIn(gx-radius-80,gz-radius-80,2*radius+160)){g.lineWidth=Math.max(1.5,2*r.w*sc);g.beginPath();g.moveTo(X(r.ax-z.place.gx),Y(r.az-z.place.gz));g.lineTo(X(r.bx-z.place.gx),Y(r.bz-z.place.gz));g.stroke();}
      for(const r of z.roadSegs||[]){if(Math.abs((r.ax+r.bx)/2-G.pos.x)>radius+100||Math.abs((r.az+r.bz)/2-G.pos.z)>radius+100)continue;g.strokeStyle='#c8b080';g.lineWidth=Math.max(1,r.w*sc*.8);g.beginPath();g.moveTo(X(r.ax),Y(r.az));g.lineTo(X(r.bx),Y(r.bz));g.stroke();}
    }
    g.strokeStyle = '#c8b080'; for (const r of z.roadSegs?.length?[]:(z.roadsOut||[])) { g.lineWidth = r.w * 0.8; g.beginPath(); g.moveTo(X(r.x), Y(r.z)); g.lineTo(X(r.fx), Y(r.fz)); g.stroke(); }
    g.strokeStyle = '#b89a68'; for (const st of z.cfg.streets || []) { g.lineWidth = Math.max(1, st.w * sc * 0.8); g.beginPath(); g.moveTo(X(st.a[0]), Y(st.a[1])); g.lineTo(X(st.b[0]), Y(st.b[1])); g.stroke(); }
    g.strokeStyle = '#b89a68'; g.lineWidth = 3;
    for (const p of z.cfg.paths||[]) { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])))); g.stroke(); }
    g.fillStyle = '#7a4a30';
    for (const o of z.obbs || []) { if (Math.abs(X(o.x) - S / 2) > S || Math.abs(Y(o.z) - S / 2) > S) continue; g.save(); g.translate(X(o.x), Y(o.z)); g.rotate(-(o.rot || 0)); g.fillStyle=o.wall?'#424038':'#996f4c';g.strokeStyle='#302b22';g.lineWidth=.9;g.fillRect(-o.hw*sc,-o.hd*sc,o.hw*2*sc,o.hd*2*sc);g.strokeRect(-o.hw*sc,-o.hd*sc,o.hw*2*sc,o.hd*2*sc); g.restore(); }
    g.fillStyle = '#ffe060'; for (const n of z.npcs) g.fillRect(X(n.x) - 1.5, Y(n.z) - 1.5, 3, 3);
    if (z.place) for (const b of commercesConnus(G.flags, z.place)) { const x = X(b.x), y = Y(b.z); if (Math.abs(x - S / 2) > S / 2 || Math.abs(y - S / 2) > S / 2) continue; g.fillStyle = COULEUR[b.use] || '#888'; g.strokeStyle = '#000'; g.lineWidth = 1; g.fillRect(x - 3.5, y - 3.5, 7, 7); g.strokeRect(x - 3.5, y - 3.5, 7, 7); } // enseignes connues
  }
  g.fillStyle = '#fff'; for (const it of z.interactables) if (['enter', 'exit', 'sign', 'link'].includes(it.kind)&&(!z.indoor||G.flags.explored[z.id]?.[Math.floor(it.x/CS)+','+Math.floor(it.z/CS)])) g.fillRect(X(it.x) - 2, Y(it.z) - 2, 4, 4);
  g.fillStyle = '#ff4030';
  for (const m of G.monsters) { if (m.dying) continue; const d = Math.hypot(m.x - G.pos.x, m.z - G.pos.z); if(d< (z.indoor?14:35)&&m.state==='chase') g.fillRect(X(m.x) - 1.5, Y(m.z) - 1.5, 3, 3); }
  g.save(); g.translate(S / 2, S / 2); g.rotate(-G.yaw);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(0, 3); g.lineTo(-5, 6); g.fill(); g.restore();
  g.strokeStyle='#c1a473';g.lineWidth=2;g.beginPath();g.arc(S/2,S/2,S/2-4,0,Math.PI*2);g.stroke();g.strokeStyle='#514229';g.lineWidth=1;g.beginPath();g.arc(S/2,S/2,S/2-8,0,Math.PI*2);g.stroke();compass(g,S/2,23,9,true);g.fillStyle='#efe0b3';g.font='10px Georgia';g.textAlign='center';g.fillText(Math.round(S/sc/2)+' m',S/2,S-15);
}

// --------------------------------------------------------------------------- Panneaux
function render() {
  const R = { carriere: () => carrierePanel(G, tab, esc, head), char: charPanel, journal: journalPanel, map: mapPanel, menu: menuPanel, bivouac: bivouacPanel, dialogue: dialoguePanel, shop: shopPanel, death: deathPanel }[panel];
  if (!R) return;
  $('panel').innerHTML = `<div class="sheet ${panel}">${R()}</div>`;
  if (panel === 'map') { if (mapMode === 'pays') drawMap($('worldmap')); else { const cv = $('worldmap'); dessinerAlentours(cv, G, mapZoom, { lieux: [...lieuxConnus(G.flags),...carteRurale(G.flags)], reperes: reperesCarte(G.flags) }); cv.onclick = null; cv.onwheel = (e) => { e.preventDefault(); mapZoom = Math.max(0, Math.min(ECHELLES.length - 1, mapZoom + (e.deltaY > 0 ? 1 : -1))); render(); }; } }
  if (panel === 'char') $('bigface').appendChild(portrait({ ...G.party[tab].face, cls: G.party[tab].cls }));
  if (panel === 'dialogue' && (dlg.npc.face || dlg.npc.art)) $('npcface').appendChild(portrait(dlg.npc.face || dlg.npc.art));
}
const head = (t) => `<header><h2>${esc(t)}</h2><button data-a="close" aria-label="Fermer">Fermer</button></header>`;
const itemDesc = (it) => it.type === 'weapon' ? `dégâts Force ${it.mod > 0 ? '+' + it.mod : it.mod < 0 ? '−' + -it.mod : '+0'} + 1D6` : it.type === 'ranged' ? `dégâts ${it.fe} + 1D6` : it.type === 'armor' ? `${it.def} point${it.def > 1 ? 's' : ''} d'armure` : it.type === 'grimoire' ? `sort du ${['', 'premier', 'deuxième', 'troisième', 'quatrième'][it.cercle]} cercle` : it.dmg ? `dégâts ${it.dmg[0]}–${it.dmg[1]}` : it.def && !it.bonus ? `armure ${it.def}` : it.heal ? `rend ${it.heal} Blessures` : it.mana ? `rend ${it.mana} PM` : it.bonus ? Object.entries(it.bonus).map(([k, v]) => `+${v} ${k}`).join(', ') + (it.def ? `, armure ${it.def}` : '') : it.type === 'quest' ? 'objet de quête' : '';
const SLOTS = { weapon: 'Arme', ranged: 'Tir', armor: 'Armure', trinket: 'Talisman' };

function charPanel() {
  const ch = G.party[tab], cls = DB.classes[ch.cls];
  const tabs = G.party.map((c, i) => `<button class="tab ${i === tab ? 'on' : ''}" data-a="tab" data-v="${i}">${esc(c.name)}</button>`).join('');
  const stats = Object.keys(STAT_NAMES).map((k) => `<tr><td title="${STAT_NAMES[k]}">${k}</td><td>${Game.stat(ch, k)}</td></tr>`).join('');
  const eq = Object.keys(SLOTS).map((s) => { const it = DB.items[ch.equip[s]]; return `<li><span>${SLOTS[s]}</span>${it ? `<button data-a="unequip" data-v="${s}" title="Retirer">${esc(it.name)} <small>${itemDesc(it)}</small></button>` : '<em>aucun</em>'}</li>`; }).join('');
  const all = Game.knownSpells(ch), known = Game.spellsOf(ch), cercle = Game.magicCircle(ch), CERCLE = ['magie mineure', 'premier cercle', 'deuxième cercle', 'troisième cercle', 'quatrième cercle'];
  const studies=Game.magicStudies(ch), study=Game.magicTradition(ch);
  const studyPanel=study?'<p>Études complémentaires : '+esc(study)+'</p>':studies.length?'<details><summary>Choisir une tradition complémentaire (choix définitif)</summary><div class="opts">'+studies.map(t=>'<button data-a="magicstudy" data-v="'+esc(t.id)+'">'+esc(t.name)+'</button>').join('')+'</div></details>':'';
  const spells = cercle >= 0 ? `<h3>Sorts <small>· ${CERCLE[cercle]}</small></h3>${studyPanel}<ul class="spells">${all.map((id) => { const s = DB.spells[id], ok = known.includes(id); return `<li class="${ok ? '' : 'locked'}"><b>${esc(s.name)}</b> <small>${Game.spellTradition(id)?esc(Game.spellTradition(id))+' · ':''}${CERCLE[s.cercle]} · ${s.cost} PM${s.channel ? ` · incantation ${String(s.channel).replace('.', ',')} s` : ''}${ok ? '' : ' · cercle pas encore ouvert'}</small><p>${esc(s.desc)}</p>${ok ? `<button data-a="castnow" data-v="${id}">Lancer</button> <button data-a="quick" data-v="${id}" class="${ch.quick === id ? 'on' : ''}">${ch.quick === id ? 'Sort rapide ✓' : 'Sort rapide'}</button>` : ''}</li>`; }).join('')}</ul><p class="hint">Les autres sorts s'apprennent dans des grimoires, rares.</p>` : '';
  const bag = G.bag.length ? G.bag.map((id, i) => { const it = DB.items[id]; const can = it.type === 'potion' || it.type === 'soin' || (it.type === 'grimoire' ? Game.allowedSpells(ch).includes(it.spell) && !Game.knownSpells(ch).includes(it.spell) : it.type !== 'quest' && Game.canUse(ch, it)); return `<li><button data-a="item" data-v="${i}" ${can ? '' : 'disabled'}>${esc(it.name)} <small>${itemDesc(it)}</small></button></li>`; }).join('') : '<li><em>Le sac est vide.</em></li>';
  return `${head('Compagnie')}<nav>${tabs}</nav><div class="cols"><section>
    <div class="who"><div id="bigface"></div><div><b>${esc(ch.name)}</b><br>${esc(ch.race)}, ${esc(ch.prog ? CARRIERES.find((q) => q.id === ch.prog.currentCareerId)?.name || cls.name : cls.name)}<br>Expérience ${ch.xp} · puissance ${Game.puissance(ch)} <button data-a="open" data-v="carriere">Carrière</button><br>${ch.mort ? '<b>Mort</b>' : `Blessures ${Math.max(0, ch.hp)}/${Game.maxHp(ch)}`} · Destin ${ch.destin ?? 0}${Game.maxMp(ch) ? ` · PM ${ch.mp}/${Game.maxMp(ch)}` : ''} · Armure ${Game.armorOf(ch)}</div></div>
    ${Game.etatBlesse(ch) !== 'indemne' && !ch.mort ? `<p class="hint"><b>${Game.etatBlesse(ch) === 'grave' ? 'Gravement blessé' : 'Légèrement blessé'}</b> : ${Game.etatBlesse(ch) === 'grave' ? 'la nuit ne lui rend rien sans soins' : 'il se remet seul, une ou deux Blessures par nuit'}.${ch.blessures?.length ? ' ' + ch.blessures.map((b) => `${esc(b.nom)} (−${b.malus} en CC, CT et Ag ; ${b.traitee || ['mineure', 'moderee'].includes(b.g) ? `${b.repos} nuit${b.repos > 1 ? 's' : ''} de repos` : 'ne guérira pas sans chirurgien ni prêtre'})`).join(' ; ') + '.' : ''}${ch.hemo > 0 ? ' <b>Il saigne : soignez-le.</b>' : ''} <button data-a="soigner"${ch.soigne && !(ch.hemo > 0) ? ' disabled title="Déjà pansé : il lui faut du repos, ou quelqu’un du métier"' : ''}>Premiers soins</button></p>` : ''}<table class="stats"><tbody>${stats}</tbody></table><h3>Équipement</h3><ul class="eq">${eq}</ul>${spells}</section>
    <section><h3>Sac commun <small>${G.gold} co · ${G.food} rations</small></h3><p class="hint">Cliquez un objet pour que ${esc(ch.name)} l'utilise ou s'en équipe.</p><ul class="bag">${bag}</ul></section></div>`;
}
const toneOf = action => ({franc:'Témoignage affirmé',prudent:'Propos prudents',rumeur:'Rumeur',deforme:'Propos incertains'}[action]||'Information rapportée');
function provenance(f,action,day) {
  if(!f)return '';
  const src=action!=='deforme'&&f.source?' · Provenance : '+f.source:'';
  return toneOf(action)+src+(Number.isInteger(day)?' · nouvelle d’il y a '+Math.max(0,Math.floor(G.time/1440)-day)+' jour(s)':'');
}
function rumoursPanel() {
  const list=(G.flags.dialogues?.heard||[]).slice(-8).reverse();
  return list.length?'<h3>Nouvelles entendues</h3><ul class="quests">'+list.map(r=>'<li><b>'+esc(r.from)+'</b><p>'+esc(r.text)+'</p><small>'+esc(provenance(r,r.action,r.eventDay??r.day))+'</small></li>').join('')+'</ul>':'';
}
function missionsPanel(){
  const st=G.flags.missions,j=jourJeu(),L=st?Object.values(st.offres).filter(o=>o.statut==='acceptee'):[];
  return L.length?'<h3>Missions</h3><ul class="quests">'+L.map(o=>'<li><b>'+esc(o.nom)+' · '+esc(o.commanditaire.nom)+', '+esc(o.commanditaire.lieuNom||'')+'</b><p>'+esc(o.raison)+' Récompense : '+(o.nature?esc(o.nature):o.prix+' couronnes'+(o.avance?' (dont '+o.avance+' reçues)':''))+' — reste '+Math.max(0,o.echeance-j)+' jour(s).</p></li>').join('')+'</ul>':'';
}
function personalTasksPanel(){
  const list=G.flags.dialogues?dialogueTasks(dialogueState(G.flags),Math.floor(G.time/1440)):[];
  return list.length?'<h3>Services personnels</h3><ul class="quests">'+list.map(t=>'<li><b>'+esc(t.name)+' · '+esc(t.place)+'</b><p>'+esc(t.text)+' — reste '+Math.max(0,t.until-Math.floor(G.time/1440))+' jour(s).</p></li>').join('')+'</ul>':'';
}
function journalPanel() {
  const qs = Object.keys(G.quests).filter((id) => DB.quests[id]).map((id) => { const q = G.quests[id], d = DB.quests[id]; return `<li class="${q.s === 'done' ? 'done' : ''}"><b>${esc(d.name)}</b>${q.s === 'done' ? ' <small>terminée</small>' : ''}<p>${esc(d.text(q, api))}</p></li>`; }).join('');
  const e = api.economie?.(), t = e?.local, labels = {grain:'Céréales',farine:'Farine',pain:'Pain',viande:'Viande',bois:'Bois',minerai:'Minerai',outils:'Outils'};
  const marche = t ? `<section><h3>Marché de ${esc(t.nom)}</h3><p>${Math.round(t.couverture * 100)} % des besoins alimentaires couverts · ${e.convois} convois en province · ${Math.round(t.degats*100)} % dégâts économiques</p><dl class="keys">${Object.entries(t.prix).map(([k,v]) => `<dt>${esc(labels[k] || k)}</dt><dd>${v.toFixed(1)} co/lot · ${Math.floor(t.stocks[k])} lots</dd>`).join('')}</dl></section>` : '';
  const dec=decouvertes(G.flags).slice(-12).reverse(),decs=dec.length?`<section><h3>Découvertes de la compagnie</h3><ul class="quests">${dec.map(d=>`<li><b>${esc(d.court.charAt(0).toUpperCase()+d.court.slice(1))}</b> <small>${d.certitude==='sûr'?'vu':'incertain'} · ${esc(d.par||'')}${d.corrige!=null?' · corrigé':''}${Object.keys(d.signale||{}).length?' · signalé':''}</small><p>${esc(d.texte.charAt(0).toUpperCase()+d.texte.slice(1))}</p></li>`).join('')}</ul></section>`:'';
  return `${head('Journal de quêtes')}<ul class="quests">${qs || '<li><em>Aucune quête pour le moment. Parlez aux habitants de Leicheberg.</em></li>'}</ul>${marche}${missionsPanel()}${decs}${personalTasksPanel()}${rumoursPanel()}`;
}
function mapPanel() {
  const here = Game.currentSettlement(), sel = Prov.settlement(mapSel);
  let info = 'Cliquez un lieu pour voir la distance par la route. On peut y aller à pied en suivant les routes, ou y revenir par la carte une fois le lieu connu.';
  if(sel&&lieuConnu(G.flags,sel)&&!G.flags.visited?.[sel.id]&&sel!==here){const r=carte(G.flags).renseignements[sel.id],pos=positionConnue(G.flags,sel);info='<b>'+esc(sel.name)+'</b> · '+(pos.exact?'emplacement connu, non visité':'emplacement approximatif, à vérifier')+(r?' · Source : '+esc(r.source):' · lieu de renom')+'. Aucun voyage rapide avant visite.';}
  else if (sel&&lieuConnu(G.flags,sel)===1) {
    const pop = Prov.gamePop(sel), j = here && here !== sel ? Prov.journey(here, sel) : null, known = G.flags.visited?.[sel.id];
    const lay = Prov.layoutOf(sel), fo = Prov.FORMES[lay.forme], wl = lay.ramparts ? (lay.ramparts[0].kind === 'palissade' ? 'palissade' : lay.enclosure?.towers && lay.ramparts.length > 1 ? 'triple enceinte' : lay.ramparts.length > 1 ? 'double enceinte' : 'rempart de pierre') : null;
    const km2 = (v) => (v < 0.1 ? Math.round(v * 100) + ' ha' : v.toFixed(2).replace('.', ',') + ' km²');
    info = `<b>${esc(sel.name)}</b> · ${Prov.kindOf(sel)}, ${pop} habitants${fo ? `, forme ${fo}` : ''}${lay.role && Prov.ROLES_ECO[lay.role] && !sel.type ? `, ${Prov.ROLES_ECO[lay.role]}` : ''}${wl ? `, ${wl}` : ''}${lay.area ? `, ${km2(lay.area.noyau)} bâtis (${km2(lay.area.total)} avec dépendances)` : ''}`;
    if (sel === here) info += ' · vous y êtes';
    else if (j) info += ` · ${j.km < 10 ? j.km.toFixed(1).replace('.', ',') : Math.round(j.km)} km par la route, ${j.days} jour${j.days > 1 ? 's' : ''} de marche ` + (!known ? '<em>(lieu inconnu : allez-y à pied)</em>' : j.km <= Prov.REACH_KM ? `<button data-a="travel" data-v="${sel.id}">Y retourner par la carte (${j.rations} ration${j.rations > 1 ? 's' : ''})</button>` : '<em>(trop loin pour une étape)</em>');
  }
  const remarquables=lieuxConnus(G.flags), lr=lieuRemarquable(mapSel);
  if(lr&&G.flags.lieuxRemarquables?.[lr.id]){const d=here?Math.hypot(lr.gx-here.gx,lr.gz-here.gz)/1000:0;info=`<b>${esc(lr.name)}</b> · ${esc(infoLieu(lr).nom)} · ${d.toFixed(1).replace('.',',')} km à vol d'oiseau depuis ${esc(here?.name||'la localité')} · ${G.flags.lieuxRemarquables[lr.id].etudie?'étudié':'découvert'}<br>${esc(infoLieu(lr).texte)}`;}
  const rural=siteRural(mapSel);if(rural&&G.flags.sitesRuraux?.[rural.id]!==undefined){const parent=Prov.settlement(rural.parent);info=`<b>${esc(rural.name)}</b> · ${esc(TYPES_RURAUX[rural.type].nom)} · Marché de rattachement : ${esc(parent?.name||'—')}${G.flags.rurauxObserves?.[rural.id]?' · Dernier état constaté : '+esc(G.flags.rurauxObserves[rural.id].etat):''}`;}
  const onglets = `<p class="tabs"><button data-a="mapMode" data-v="alentours" class="${mapMode === 'alentours' ? 'on' : ''}">Alentours</button> <button data-a="mapMode" data-v="pays" class="${mapMode === 'pays' ? 'on' : ''}">Province</button>${mapMode === 'alentours' ? ` <button data-a="mapZoom" data-v="-1">Zoom +</button> <button data-a="mapZoom" data-v="1">Zoom −</button> <small>largeur ${ECHELLES[mapZoom] * 2 >= 1000 ? (ECHELLES[mapZoom] * 2 / 1000).toString().replace('.', ',') + ' km' : ECHELLES[mapZoom] * 2 + ' m'}</small>` : ''}</p>`;
  if (mapMode === 'alentours') { const ici = Game.currentSettlement(), cs = ici ? commercesConnus(G.flags, ici) : [];
    const liste = cs.length ? `<p class="hint"><b>${esc(ici.name)}</b> — ce que vous y connaissez : ${cs.map((b) => `<span style="color:${COULEUR[b.use]}">■</span> ${esc(b.nom)}`).join(' · ')}</p>` : ici ? `<p class="hint">Vous ne connaissez encore aucune enseigne de ${esc(ici.name)}. Passez devant, ou demandez aux habitants (sujet « Commerce et vivres »).</p>` : '';
    return `${head('Les alentours')}${onglets}<canvas id="worldmap" width="900" height="560"></canvas>${liste}<p class="hint">La brume couvre ce que vous n'avez pas parcouru. Un nom en italique, cerclé de pointillés : un lieu dont on vous a parlé. Molette ou boutons : changer d'échelle.</p>`; }
  const layers=Object.entries({relief:'Relief',roads:'Routes',water:'Rivières',towns:'Localités',sites:'Sites',transport:'Transports'}).map(([id,label])=>`<button data-a="mapLayer" data-v="${id}" class="${mapLayers[id]?'on':''}" aria-pressed="${mapLayers[id]}">${label}</button>`).join(' ');
  return `${head('Le Stirland')}${onglets}<div class="maptools"><button data-a="provinceZoom" data-v="1">Zoom +</button> <button data-a="provinceZoom" data-v="-1">Zoom −</button> <button data-a="provinceReset">Recentrer</button> ${layers}</div><canvas id="worldmap" width="900" height="560"></canvas><p class="hint" id="mapinfo">${info}</p><p class="hint">Glissez pour déplacer la carte. Molette : zoom. Les cercles pointillés indiquent des positions approximatives ; les lieux visités sont précis. Échelle 1/2.</p><p class="hint">Losange violet : lieu remarquable découvert (${remarquables.length}/${LIEUX.length}). Losange vert : site rural découvert (${carteRurale(G.flags).length}). Les sites ne permettent pas le voyage rapide.</p>`;
}

// Le soir au bivouac : le rang de la compagnie, le site, la tâche de chacun, puis les cartes tirées — on en garde une
function bivouacPanel() { const E = Game.bivouacEtat(), B = E.B, nx = E.suivant, cout = (c) => [c?.ration ? `${c.ration} ration${c.ration > 1 ? 's' : ''} de plus` : '', c?.feu ? 'un feu qui se voit' : '', c?.sommeil ? 'une nuit plus courte' : ''].filter(Boolean).join(', ');
  const carte = (k) => { const C = CARTES[k], non = E.refus(k); return `<div class="biv-carte${B.gardee === k ? ' gardee' : ''}"><h4>${esc(C.nom)}</h4><p>${esc(C.texte)}</p>${cout(C.cout) ? `<p class="hint">Demande : ${esc(cout(C.cout))}.</p>` : ''}<div><button data-a="bivCarte" data-v="${k}"${non ? ' disabled title="' + esc(non) + '"' : ''}>Jouer</button>${E.peutGarder ? `<button data-a="bivGarder" data-v="${k}">${B.gardee === k ? 'Mise de côté' : 'Mettre de côté'}</button>` : ''}</div></div>`; };
  return `${head('Bivouac')}<p><b>${esc(E.rangNom)}</b> · expérience ${B.xp}${nx ? ` sur ${nx.xp} pour devenir « ${esc(nx.nom)} »` : ''} · ${B.nuits} nuit${B.nuits > 1 ? 's' : ''} dehors${B.fatigue ? ` · fatigue ${B.fatigue} sur 3` : ''}</p>
  <p><b>${esc(E.site.dit)}</b>${E.site.notes.length ? ' : ' + esc(E.site.notes.join(', ')) : ''}. ${E.menace > 0.6 ? 'Des ennemis rôdent tout près.' : E.menace > 0 ? 'Quelque chose rôde dans les parages.' : 'Rien ne rôde alentour.'} Rations : ${E.rations}.</p>
  <h3>Tâches du soir</h3><div class="biv-taches">${E.cie.map((c, i) => (c.mort ? '' : `<button data-a="bivTache" data-v="${i}" title="${esc(TACHES[E.taches[i]].dit)}">${esc(c.name)} : ${esc(TACHES[E.taches[i]].nom)}</button>`)).join('')}</div><p class="hint">Chacun garde sa tâche d’un soir à l’autre ; touchez un nom pour en changer.</p>
  <h3>Cartes du soir</h3><div class="biv-cartes">${E.main.map(carte).join('')}</div>
  <div class="menu"><button data-a="bivDormir">Dormir sans jouer de carte</button></div>
  <h3>Tours de garde</h3>${E.permis.ok ? `<p class="hint">${E.gardes.tours.length ? E.gardes.tours.map((t) => `${esc(t.qui)} ${Math.floor(t.de)} h–${Math.floor(t.a)} h`).join(' · ') + ` — vigilance ${E.gardes.vigilance >= 0.6 ? 'bonne' : E.gardes.vigilance >= 0.4 ? 'moyenne' : 'faible'}${E.gardes.couverte < 1 ? ` ; ${Math.round((1 - E.gardes.couverte) * 8)} h sans veilleur` : ''}` : 'Personne ne veille.'}${E.conditions.notes.length ? ' Le camp : ' + esc(E.conditions.notes.join(', ')) + '.' : ''}</p>
  <div class="menu"><button data-a="bivGardeMode">${E.gardes.manuel ? 'Horaires réglés à la main — revenir à la répartition automatique' : 'Répartition automatique — régler les horaires à la main'}</button></div>
  ${E.gardes.manuel ? `<div class="menu">${E.cie.map((c, i) => { if (c.mort) return ''; const h = E.gardes.plan.find((q) => q.qui === c.name)?.heures || 0; return `<span class="hint">${esc(c.name)} : ${h ? h + ' h de veille' : 'dort toute la nuit'}</span><button data-a="bivGardeH" data-v="${i}:-1">−1 h</button><button data-a="bivGardeH" data-v="${i}:1">+1 h</button><button data-a="bivGardeTot" data-v="${i}">Plus tôt</button>`; }).join('')}</div>` : `<div class="menu">${E.cie.map((c, i) => (c.mort ? '' : `<button data-a="bivVeille" data-v="${i}">${esc(c.name)} : ${E.gardes.exempts[c.name] ? 'dort toute la nuit' : 'prend un tour'}</button>`)).join('')}</div>`}` : `<p class="hint">${esc(E.permis.dit)} Pour la nuit : ${esc(E.permis.conseils.join(', '))}.</p>`}
  <h3>Sans dormir</h3><p class="hint">${esc(chargeDite())}</p><div class="menu"><button data-a="bivHalte">Courte halte (10 minutes : on reprend son souffle)</button><button data-a="bivRepas">Pause repas (une demi-heure, une ration : un peu d’endurance)</button></div>`; }
// La charge, dite en une phrase : qui porte trop
function chargeDite() { const M = Game.etatMarche(), L = M.charge || [], lourds = L.filter((q) => q.etat !== 'leger'), betes = (M.montures || []).filter((b) => !b.garde), dit = betes.length ? ' Bêtes : ' + betes.map((b) => `${b.nom} (${b.espece}, ${b.montee ? 'montée' : b.porte ? 'porte les sacs' : 'suit'}${b.etat === 'Reposé' || b.etat === 'En forme' ? '' : ', ' + b.etat.toLowerCase()})`).join(', ') + '.' : ''; return ( lourds.length ? 'Charge : ' + lourds.map((q) => `${q.nom} est ${q.etat === 'surcharge' ? 'surchargé' : 'chargé'} (${Math.round(q.total)} sur ${Math.round(q.portage)})`).join(', ') + '.' : 'Personne ne porte trop.') + dit; }
function menuPanel() {
  const ext = DB.extensions.map((e) => `${esc(e.name)} ${esc(e.version)}`).join(' · ');
  return `${head('Menu')}<div class="menu"><button data-a="close">Reprendre</button><button data-a="save">Sauvegarder</button><button data-a="exporter">Exporter la partie</button><button data-a="importer">Importer une partie</button>${confirmNew ? '<button data-a="restart" class="danger">Confirmer : tout recommencer</button>' : '<button data-a="asknew">Nouvelle partie</button>'}</div>
  <h3>Commandes</h3>${controls()}<p class="hint">Contenu chargé : ${ext}${DB.errors.length ? `<br>Extensions en erreur : ${esc(DB.errors.join(' ; '))}` : ''}</p>`;
}
const controls = () => `<dl class="keys"><dt>ZQSD / WASD, flèches</dt><dd>se déplacer, tourner</dd><dt>Souris</dt><dd>regarder ; clic : attaquer la cible</dd><dt>Espace</dt><dd>attaquer (ou agir si une action est proposée)</dd><dt>E</dt><dd>parler, ouvrir, entrer</dd><dt>F</dt><dd>sort rapide</dd><dt>1 à 4</dt><dd>choisir un compagnon</dd><dt>I · J · M</dt><dd>fiche et sac · journal · carte</dd><dt>R</dt><dd>se reposer</dd><dt>Échap</dt><dd>menu, fermer</dd></dl>`;

function talkNode(npc) { const d = DB.npcs[npc.id] || DB.roles[npc.role]; return (d?.talk ? d.talk(api, npc) : null) || { text: '« Bien le bonjour. »' }; }
function dialogue(npc) {
  if(!npc)return;
  const ctx=makeDialogueContext(G,api,npc,'quotidien'),session=dialogueBegin(dialogueState(G.flags),npc,ctx);
  const original=talkNode(npc);
  if(npc.role==='villager'){const su=suitesSociales(G.flags,mondeMissions({jour:ctx.day,sim:populationsState(),econ:economieState(),flags:G.flags}),ctx,npc,jeuMissions());for(const e of su)if(e.type==='reputation')log('On parle de vous : '+e.raison+'.',e.delta<0?'bad':'good');} // mensonges démentis, paroles tenues ou trahies
  // Les dialogues scénarisés et leurs services restent intacts.
  const soins=npc.role==='villager'&&!DB.npcs[npc.id]?api.soinsDe?.(npc):null; /* celui qui soigne propose ses services, en plus de la conversation */
  const rappel=npc.role==='villager'?rappelSocial(etatSocial(G.flags),npc.id,ctx.day):null; /* une parole à échéance, une réparation attendue, un doute (B03) */
  const node=npc.role==='villager'&&!DB.npcs[npc.id]?{text:session.text+(rappel?' '+rappel:''),options:soins?.options.length?[{label:'Demander des soins…',go:()=>api.soinsDe(npc)}]:[]}:original;
  const engagee=offreOuverteDe(etatMissions(G.flags),npc.id),abord=abords.get(npc.id);abords.delete(npc.id);
  let ouverture=null,mission=engagee?.statut==='acceptee'?engagee.id:null;
  if(abord){ // il est venu vers vous : il dit ce qui l'amène ; une mission passe par le gestionnaire, une prime aussi
    appliquerMission(G.flags,effetsInitiative(G.flags,abord),jeuMissions(),ctx,npc);
    ouverture={topic:'aide',action:'franc',text:'« '+abord.text+' »'};
    if(abord.suite==='mission'){const m=solliciter(G.flags,npc,ctx,mondeMissions({jour:ctx.day,sim:populationsState(),econ:economieState(),flags:G.flags}),{jeu:jeuMissions()});if(m?.mission){ouverture.text+=' '+m.text;mission=m.mission;}}
  }
  dlg={npc,node,response:ouverture,memory:session.m,context:ctx,menu:'main',page:0,lastTopic:null,attente:null,mission};panel=null;open('dialogue');
  chargerIA().then(()=>{if(panel==='dialogue')render();}); // le modèle de parole (19 Mo, ~90 Mo en mémoire) ne se charge qu'à la première conversation ; d'ici là, et sans lui, le dialogue classique répond seul
}
const interrompre=()=>{dlg?.attente?.abort();if(dlg)dlg.attente=null;}; // une action du joueur l'emporte sur une réponse en cours
// Question tapée au clavier : le moteur décide de la réponse, puis le modèle de parole du jeu la met en mots.
async function direLibrement(question) {
  const d=dlg,res=d.response,arret=new AbortController();d.attente=arret;render();
  const texte=await parler({npc:d.npc,memoire:d.memory,ctx:d.context,question,reponse:res},{signal:arret.signal});
  if(d.attente!==arret)return; // une autre question a été posée entre-temps
  d.attente=null;if(texte)d.response={...res,text:texte};
  if(dlg===d&&panel==='dialogue'){render();$('dialogue-mot')?.focus({preventScroll:true});}
}
// Relance sur le fait dont on vient de parler : mêmes règles que les sujets (mémoire, confiance, secrets)
function askRelance(kind) {
  if(!dlg||panel!=='dialogue')return;
  interrompre();
  dlg.response=dialogueRelance(dialogueState(G.flags),dlg.npc,dlg.context,kind,contactsOf(dlg.npc,dlg.context.roster||[]),{enqueteur:enqueteur(G.party),specialiste:specialisteIci()});
  if(dlg.response.specialiste)log(dlg.response.specialiste.nom+' ('+dlg.response.specialiste.specialite+') pose les bonnes questions.','info'); // savoir-faire de la compagnie
  if(dlg.response.enqueteur)log(dlg.response.enqueteur+' (commérage) insiste avec métier : un nom de plus.','info'); // savoir-faire d'enquête
  const noted=noterIndication(G.flags,dlg.response.mapHint,dlg.npc.name,Math.floor(G.time/1440));
  if(noted)log(dlg.npc.name+' vous indique '+noted.name+' — noté sur la carte.','good');
  noterPiste(dlg.response,dlg.npc);
  dlg.menu='main';dlg.page=0;render();$('dialogue-reponse')?.focus({preventScroll:true});
}
// Missions : le gestionnaire décide, le dialogue relaie. Le monde y est lu, jamais modifié, sauf par les effets convenus.
const jourJeu=()=>Math.floor(G.time/1440);
function mondeIci(){const E=economieState(),t=E?.settlements?.find(q=>q.id===dlg?.context?.placeId);return mondeMissions({jour:jourJeu(),sim:populationsState(),econ:E,flags:G.flags,x:t?t.x/1000:null,z:t?t.z/1000:null});} // km
const jeuMissions=()=>({securite:e=>{if(e.action==='patrouille'&&demanderPatrouille(e.spot,e.force,e.secteur))log('La garde a accroché la bande.','info');},or:n=>api.gold(n),objet:id=>{if(DB.items[id]){G.bag.push(id);log('Reçu : '+DB.items[id].name+'.','good');}},econ:economieState(),lieuXZ:id=>{const t=economieState()?.settlements?.find(q=>q.id===id);return t?{x:t.x/1000,z:t.z/1000}:null;}});
// Initiative : parmi les habitants tout proches (déjà là), un seul peut venir vers la compagnie, une fois par jour et par lieu.
// Calcul à la demande, rarement : jamais pour toute la population, jamais pendant un panneau ouvert.
const abords=new Map();let abordT=0;
function initiativeProche(L){
  if(panel||!L?.length||Date.now()-abordT<20000)return;abordT=Date.now();
  const r=choisirInitiative(G.flags,L.slice(0,3),n=>{const c=makeDialogueContext(G,api,n,null);return {npc:n,role:professionDe(n),m:memoireDe(dialogueState(G.flags),n,c).m,ctx:c,monde:mondeMissions({jour:c.day,sim:populationsState(),econ:economieState(),flags:G.flags}),skill:t=>competence(n,t),bourse:G.gold};});
  if(!r)return;abords.set(r.pnj.id,r);
  log(r.nom+' vous interpelle : '+'« '+r.text+' »','info');
}
function noterActe(a){
  const S=populationsState(),lieu=Object.entries(S?.defenseLocalites||{}).find(([,d])=>d.auteur===a.spot)?.[0]||Game.currentSettlement()?.id;
  if(lieu&&acteSpontane(G.flags,{...a,jour:jourJeu(),lieu},jeuMissions()))log('La nouvelle se répandra : vous avez détruit cette bande.','info');
}
function askTiers(cle){
  if(!dlg||panel!=='dialogue')return;interrompre();
  dlg.response={topic:'aide',action:'franc',text:acteDeTiers(G.flags,dlg.npc,dlg.context,mondeIci(),cle,jeuMissions(),G.gold).text};
  dlg.menu='main';render();$('dialogue-reponse')?.focus({preventScroll:true});
}
// Lot 4 : convaincre, marchander, intimider… L'acte est choisi par le joueur, l'orateur aussi quand cela change quelque chose.
const equipSocial={arme:ch=>DB.items[ch.equip?.weapon]||null,armure:ch=>DB.items[ch.equip?.armor]||null};
const detailSocial=()=>{try{return localStorage.getItem('ddo-social-detail')==='1';}catch(e){return false;}}; // préférence d'affichage, hors sauvegarde
const specialisteIci=()=>dlg?.memory?.dernier?.topic?specialisteDe(G.party,dlg.memory.dernier.topic):null; // le connaisseur de la compagnie pour le sujet en cours
function socialIci(){return dlg&&!dlg.attente?choixSociaux(G.flags,dlg.npc,dlg.context,mondeIci(),G.party,{mission:dlg.mission,orateur:dlg.orateur,equipement:equipSocial,detail:detailSocial()}):[];}
function askSocial(id){
  const e=socialIci().find(c=>c.id===id);if(!e){dlg.menu='main';render();return;}
  const r=jouerSocial(G.flags,dlg.npc,dlg.context,mondeIci(),e,{party:G.party,jeu:jeuMissions(),bourse:G.gold,equipement:equipSocial});
  dlg.response={topic:'social',action:r.action||(r.issue==='echec'?'refus':'franc'),text:r.text,fact:r.fact||null,mapHint:r.mapHint||null,acte:e.acte,degre:r.degre||null}; // un fait obtenu garde sa provenance
  noterPiste(r,dlg.npc);
  if(!r.bloque&&r.chance<100)log(r.orateur+(r.competence?' ('+r.competence.toLowerCase()+')':'')+' : '+(r.degreLib||({nette:'franc succès',reussite:'réussite',partielle:'demi-succès',echec:'échec'})[r.issue])+(detailSocial()?' ('+r.chance+' %)':'')+'.',r.issue==='echec'?'bad':'info');
  dlg.menu='main';dlg.orateur=null;render();
}
function askMission(acte){
  if(!dlg||panel!=='dialogue'||!dlg.mission)return;
  interrompre();
  if(acte==='negocier'){dlg.menu='nego';render();return;}
  const r=acteMission(G.flags,dlg.npc,dlg.context,mondeIci(),dlg.mission,acte,jeuMissions());
  dlg.response={topic:'aide',action:'franc',text:r.text};
  if(r.accepte)log('Nouvelle mission : '+etatMissions(G.flags).offres[dlg.mission].nom+' pour '+dlg.npc.name+'.','good');
  dlg.menu=r.menu==='nego'&&choixMission(G.flags,dlg.mission,'nego').length?'nego':'main';
  if(!choixMission(G.flags,dlg.mission).length)dlg.mission=null;
  render();$('dialogue-reponse')?.focus({preventScroll:true});
}
// Phrase tapée qui est nettement un acte social (convaincre, marchander, menacer…) : le moteur le joue avec la
// compétence de la compagnie, s'il y a un enjeu et un seul possible (ou celui de la mission en cours). Sinon, aucun jet :
// la phrase suit le dialogue classique (rend false). Le modèle de parole ne fait que redire la réponse du moteur.
function direSocial(acte,question){
  const L=socialIci().filter(c=>c.acte===acte),e=L.find(c=>dlg.mission&&c.mission===dlg.mission)||(L.length===1?L[0]:null);
  if(!e)return false;
  askSocial(e.id);if(iaDisponible()){dlg.menu='keyword';direLibrement(question);}
  return true;
}
function askDialogue(topic,libre=false) {
  if(!dlg||panel!=='dialogue')return;
  interrompre();
  const intention=libre?intentionDeQuestion(topic):null;if(intention&&direSocial(intention.acte,topic))return;
  const cible=libre?(sujetDeQuestion(topic)??topic):topic; // une question tapée : le sujet compris par le réseau, sinon les mots-clés
  if(topicOf(cible)==='aide'){ // une mission réelle passe avant le petit service ; sinon, la réponse ordinaire
    const ctxM=makeDialogueContext(G,api,dlg.npc,null);dlg.context={...dlg.context,facts:ctxM.facts};
    const m=solliciter(G.flags,dlg.npc,ctxM,mondeIci(),{contacts:contactsOf(dlg.npc,dlg.context.roster||[]),jeu:jeuMissions()});
    if(m){dlg.response={topic:'aide',action:m.action,text:m.text};dlg.mission=m.mission;dlg.lastTopic='aide';dlg.menu='main';dlg.page=0;render();$('dialogue-reponse')?.focus({preventScroll:true});return;}
  }
  dlg.response=dialogueAnswer(dialogueState(G.flags),dlg.npc,makeDialogueContext(G,api,dlg.npc,topicOf(cible)||'quotidien'),cible);
  const ici=Game.currentSettlement(),topicId=topicOf(cible);
  dlg.lastTopic=topicId;dlg.menu='main';dlg.page=0;
  const noted=noterIndication(G.flags,dlg.response.mapHint,dlg.npc.name,Math.floor(G.time/1440));
  if(noted)log(dlg.npc.name+' vous indique '+noted.name+' — noté sur la carte.','good');
  noterPiste(dlg.response,dlg.npc);
  const ind=ici&&topicId==='commerce'&&['franc','prudent'].includes(dlg.response.action)&&['marchand','aubergiste','artisan','habitant'].includes(dlg.memory.role)?indications(G.flags,ici,'commerce'):null;
  if(ind)log(dlg.npc.name+' vous indique : '+ind.noms.join(', ')+' — noté sur la carte.','good');
  if(libre&&iaDisponible()){dlg.menu='keyword';direLibrement(topic);return;} // le champ reste ouvert : on converse
  // Question type déjà posée : le modèle de parole varie la formulation de la même réponse du moteur
  if(!libre&&iaDisponible()&&(dlg.memory?.asked?.[topicId]||0)>1){direLibrement(TOPICS[topicId]?.label||topic);return;}
  render();$('dialogue-reponse')?.focus({preventScroll:true});
}
function dialoguePanel() {
  const n=dlg.node,res=dlg.response,mode=dlg.menu||'main';
  const actions=n.options||[];
  const task=res?.task?`<button data-a="dialogueTask" data-v="${esc(res.task)}">${res.task==='accept'?'Accepter le service':'Donner une ration'}</button>`:'';
  const back=res&&actions.length?'<button data-a="dialogueReturn">Relire</button>':'';
  const button=t=>`<button data-a="dialogueTopic" data-v="${esc(t.id)}">${esc(t.label)}</button>`;
  const mis=dlg.mission&&!dlg.attente?choixMission(G.flags,dlg.mission,mode==='nego'?'nego':'main'):[];
  const tiers=!mis.length&&!dlg.attente&&mode==='main'?choixTiers(G.flags,dlg.npc,dlg.context,mondeIci(),G.gold):[];
  const misB=[...mis.map(c=>({...c,a:'dialogueMission'})),...tiers.map(c=>({...c,a:'dialogueTiers'}))].map(c=>`<button data-a="${c.a}" data-v="${esc(c.id)}">${esc(c.label)}</button>`).join('');
  // B07 : l'écran principal assemblé par dialogue-choix.js (services paginés, place de la conversation, relances comprises)
  const E=ecranDialogue({options:actions,missions:[...mis.map(c=>({...c,a:'dialogueMission'})),...tiers.map(c=>({...c,a:'dialogueTiers'}))],tache:res?.task?{id:res.task,label:res.task==='accept'?'Accepter le service':'Donner une ration'}:null,page:dlg.optPage||0,
    relances:k=>res&&!dlg.attente?relancesProposees(dlg.memory,dlg.context.day??0,k,specialisteIci()):[],
    sujets:k=>choixDialogue(dlg.npc,dlg.memory,dlg.context,{limit:k,lastTopic:dlg.lastTopic,lastAction:res?.action,exclude:res?.task?['aide']:[]}).suggested});
  const model=choixDialogue(dlg.npc,dlg.memory,dlg.context,{limit:0,lastTopic:dlg.lastTopic,lastAction:res?.action,exclude:res?.task?['aide']:[]});
  const btn=b=>`<button data-a="${b.a}" data-v="${esc(b.v)}">${esc(b.label)}</button>`,deType=t=>E.boutons.filter(b=>t.includes(b.type));
  const servicesPager=E.pages>1?`<div class="dialogue-pager"><button data-a="dialogueOptPage" data-v="${E.page-1}" ${E.page===0?'disabled':''}>Précédent</button><small>${E.page+1} / ${E.pages}</small><button data-a="dialogueOptPage" data-v="${E.page+1}" ${E.page+1>=E.pages?'disabled':''}>Suivant</button></div>`:'';
  const group=model.groups.find(g=>mode==='g:'+g.id);
  const motCle=iaDisponible()?'Parler librement…':'Mot-clé…';
  let choices='',footer='';
  const soc=mode==='social'||mode==='main'?socialIci():[];
  if(mode==='social'){
    const det=detailSocial();choices='<h3>Convaincre</h3><div class="dialogue-actions opts">'+soc.map(c=>`<button data-a="dialogueSocial" data-v="${esc(c.id)}">${esc(c.label)}${det&&c.mods?.length?'<br><small>'+esc(detailMods(c.mods))+'</small>':''}</button>`).join('')+'</div>';
    footer=`<button data-a="dialogueDetail" aria-pressed="${det}">${det?'Estimation simple':'Détail des chances'}</button>`+'<button data-a="dialogueMenu" data-v="main">Retour</button>';
  }else if(mode.startsWith('qui:')){ // chaque compagnon, avec l'estimation du moteur (le pourcentage en mode détaillé)
    const c=socialIci().find(x=>x.id===mode.slice(4)),det=detailSocial();
    if(!c){dlg.menu='social';return dialoguePanel();}
    choices='<h3>Qui prend la parole ?</h3><p>'+esc(c.label.split(' — ')[0])+'</p><div class="dialogue-actions opts">'+c.parole.map(p=>`<button data-a="dialogueParole" data-v="${esc(c.id+'|'+p.i)}">${esc(p.nom)} — ${esc(p.estimation.charAt(0).toUpperCase()+p.estimation.slice(1))}${det?' ('+p.chance+' %)':''}</button>`).join('')+'</div>';
    footer=`<button data-a="dialogueDetail" aria-pressed="${det}">${det?'Estimation simple':'Chance indicative'}</button>`+'<button data-a="dialogueMenu" data-v="social">Retour</button>';
  }else if(mode==='nego'){
    choices='<h3>Négocier</h3><div class="dialogue-actions opts">'+misB+'</div>';
    footer='<button data-a="dialogueMenu" data-v="main">Retour</button>';
  }else if(mode==='categories'){
    choices='<h3>Autres sujets</h3><div class="dialogue-grid">'+model.groups.map(g=>`<button data-a="dialogueMenu" data-v="g:${esc(g.id)}">${esc(g.label)}</button>`).join('')+'</div>';
    footer=`<button data-a="dialogueMenu" data-v="main">Retour</button><button data-a="dialogueMenu" data-v="keyword">${motCle}</button>`;
  }else if(mode==='keyword'){
    choices=(task&&!dlg.attente?'<div class="dialogue-actions opts">'+task+'</div>':'')+'<form id="dialogue-keyword" class="dialogue-search"><label for="dialogue-mot">Votre question ou mot-clé</label><div><input id="dialogue-mot" name="mot" type="text" maxlength="120" placeholder="'+(iaDisponible()?'Posez votre question…':'pain, route, forêt…')+'" autocomplete="off"><button type="submit">Demander</button></div></form>';
    footer='<button data-a="dialogueMenu" data-v="main">Retour</button>';
  }else if(group){
    const p=pageDialogue(group,dlg.page);
    choices=`<h3>${esc(group.label)}</h3><div class="dialogue-grid">${p.topics.map(button).join('')}</div>`+(p.pages>1?`<div class="dialogue-pager"><button data-a="dialoguePage" data-v="${p.page-1}" ${p.page===0?'disabled':''}>Précédent</button><small>${p.page+1} / ${p.pages}</small><button data-a="dialoguePage" data-v="${p.page+1}" ${p.page+1>=p.pages?'disabled':''}>Suivant</button></div>`:'');
    footer='<button data-a="dialogueMenu" data-v="categories">Autres sujets</button><button data-a="dialogueMenu" data-v="main">Retour</button>';
  }else{
    // Les options écrites à la main et les services restent prioritaires.
    const fx=deType(['service','mission','tache']),su=deType(['relance']),sj=deType(['sujet']);
    choices=(fx.length?'<div class="dialogue-actions opts">'+fx.map(btn).join('')+'</div>'+servicesPager:'')+(su.length?'<div class="dialogue-grid dialogue-suites">'+su.map(btn).join('')+'</div>':'')+(sj.length?'<div class="dialogue-grid">'+sj.map(btn).join('')+'</div>':'');
    footer=(soc.length?'<button data-a="dialogueMenu" data-v="social">Convaincre…</button>':'')+(model.groups.length?'<button data-a="dialogueMenu" data-v="categories">Autres sujets…</button>':'')+`<button data-a="dialogueMenu" data-v="keyword">${motCle}</button>`+back;
  }
  return `<header><h2>${esc(dlg.npc.name)}</h2><button data-a="close" aria-label="Terminer la conversation">Au revoir</button></header>
    <div class="who"><div id="npcface"></div><div><em>${esc(dlg.npc.title||'')}${dlg.npc.doing?' · '+esc(dlg.npc.doing):''}</em>${(()=>{const L=lectureRelation(relationLue(G.flags.dialogues,dlg.npc.id),dlg.context.day,dlg.npc.id);return L.length?`<small class="relation">${esc(dlg.npc.name)} ${esc(L.join(', '))}.</small>`:'';})()}<p id="dialogue-reponse" tabindex="-1" class="say"${dlg.attente?' aria-busy="true"':''}>${dlg.attente?'<em>'+esc(dlg.npc.name)+' réfléchit…</em>':esc(res?.text?(res.reaction?res.text.replace(/ »$/,' '+res.reaction+' »'):res.text):n.text)}</p>${res?.fact&&!dlg.attente?'<p class="hint">'+esc(provenance(res.fact,res.action,res.fact.day))+'</p>':''}${(()=>{const r=res&&!dlg.attente&&['refus','prudent','ignorance'].includes(res.action)?retenue(G.flags,dlg.npc,dlg.context,G.party):null;return r?'<p class="hint">'+esc(r.texte)+'</p>':'';})()}</div></div>
    <section id="dialogue-choix" aria-label="Choix de conversation">${choices}</section>
    <div class="dialogue-footer">${footer}</div>`;
}

function shop(id, title) { shopId = id; shopTitle = title; shopVendeur = dlg?.npc?.id || null; panel = null; open('shop'); }
function shopPanel() {
  const buy = Game.magicShopStock(DB.shops[shopId] || [],shopId).filter((id) => DB.items[id]).map((id) => { const it = DB.items[id]; return `<li><button data-a="buy" data-v="${id}" ${G.gold < api.prixAchat(it.price, shopVendeur) ? 'disabled' : ''}>${esc(it.name)} <small>${itemDesc(it)}</small><span>${api.prixAchat(it.price, shopVendeur)} co</span></button></li>`; }).join('');
  const sell = G.bag.map((id, i) => { const it = DB.items[id]; return it.type === 'quest' ? '' : `<li><button data-a="sell" data-v="${i}">${esc(it.name)}<span>${Math.floor(it.price / 2)} co</span></button></li>`; }).join('');
  return `${head(shopTitle || 'Boutique')}<p class="hint">Votre bourse : ${G.gold} couronnes.</p><div class="cols"><section><h3>Acheter</h3><ul class="bag">${buy}</ul></section><section><h3>Vendre</h3><ul class="bag">${sell || '<li><em>Rien à vendre.</em></li>'}</ul></section></div>`;
}
function death(cb) { onDeath = cb; panel = 'death'; Game.releasePointer(); $('panel').hidden = false; render(); }
function deathPanel() { return `<h2>La compagnie a succombé</h2><p class="say">Les ombres des Collines Hantées se referment sur vous…</p><div class="opts"><button data-a="revive">Se réveiller à la chapelle de Leicheberg</button></div>`; }

// Carte : projection des coordonnées de l'Atlas (toutes les localités de la province).
function drawMap(cv){
 const draw=()=>drawProvince(cv,{places:DB.province.list,edges:DB.province.edges,rivers:Rivers.RIVERS,flags:G.flags,here:Game.currentSettlement(),selected:mapSel,sites:[...lieuxConnus(G.flags),...carteRurale(G.flags)],view:provinceView,layers:mapLayers,routePoints:Prov.roadPoints,gamePop:Prov.gamePop});
 let state=draw(),drag=null,moved=false;
 const point=e=>{const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height};};
 cv.onwheel=e=>{e.preventDefault();const p=point(e);provinceView.zoom=Math.max(1,Math.min(12,provinceView.zoom*(e.deltaY<0?1.3:1/1.3)));// recalcul précis après zoom
 const before=state.projection;state=draw();provinceView.dx+=(p.x-cv.width/2)*(1/before.sc-1/state.projection.sc);provinceView.dz+=(p.y-cv.height/2)*(1/before.sc-1/state.projection.sc);state=draw();};
 cv.onpointerdown=e=>{if(e.button!==0)return;drag=point(e);moved=false;cv.setPointerCapture?.(e.pointerId);};
 cv.onpointermove=e=>{if(!drag)return;const p=point(e),dx=p.x-drag.x,dy=p.y-drag.y;if(Math.abs(dx)+Math.abs(dy)>1){moved=true;provinceView.dx-=dx/state.projection.sc;provinceView.dz-=dy/state.projection.sc;drag=p;state=draw();}};
 cv.onpointercancel=()=>{drag=null;};
 cv.onpointerup=e=>{if(!drag)return;drag=null;if(moved)return;const p=point(e),hit=state.hits.map(h=>({h,d:Math.hypot(h.x-p.x,h.y-p.y)})).sort((a,b)=>a.d-b.d)[0];if(hit&&hit.d<17){mapSel=hit.h.s.id;render();}};
}

// Création du personnage : on commence seul. On choisit sa race, puis une profession initiale parmi celles des quatre
// vocations, et son nom. Rien ne s'achète à ce stade ; la fiche du métier montre son plan, ses branches et ses débouchés.
const creation = { race: 'humain', voc: 'G', career: 'G-MER', name: '' };
const VOC_COULEUR = { G: '#8a2a22', F: '#3a6e3a', R: '#a07a1c', L: '#3f5a78' }, AFFN = { P: 'principale', F: 'favorable', N: 'normale', S: 'secondaire', D: 'défavorable' };
function showCreation() {
  const SEL = 'background:#3f7a30;color:#fff;'; // le choix en cours, visible sans dépendre de la feuille de style
  const r = RACES[creation.race], inp = document.getElementById('heroname'); if (inp) creation.name = inp.value;
  const races = Object.entries(RACES).map(([id, q]) => `<button data-a="pickRace" data-v="${id}" class="${id === creation.race ? 'on' : ''}" style="${id === creation.race ? SEL : ''}">${esc(q.nom)}</button>`).join(' ');
  const prof = Object.entries(r.profil).map(([k, v]) => `${k} ${v}`).join(' · ');
  const vocs = VOCATIONS.map((v) => `<button data-a="pickVoc" data-v="${v.id}" class="${v.id === creation.voc ? 'on' : ''}" style="border-bottom:3px solid ${VOC_COULEUR[v.id]};${v.id === creation.voc ? SEL : ''}">${esc(v.name)}</button>`).join(' ');
  const metiers = CARRIERES.filter((c) => c.tier === 'I' && c.vocationId === creation.voc).map((c) => `<button data-a="pickCareer" data-v="${c.id}" class="${c.id === creation.career ? 'on' : ''}" style="${c.id === creation.career ? SEL : ''}">${esc(c.name)}</button>`).join(' ');
  const c = CARRIERES.find((q) => q.id === creation.career), voc = VOCATIONS.find((v) => v.id === c.vocationId);
  const branches = voc.branchIds.map((b) => `${esc(BRANCHES.find((q) => q.id === b).name)} <small>(${AFFN[c.affinities[b]]}, jusqu'au rang ${c.caps[b]})</small>`).join(' · ');
  const fiche = `<p style="margin:6px 0"><b style="color:${VOC_COULEUR[c.vocationId]}">${esc(c.name)}</b> <small>· ${esc(voc.name)}</small><br><small>Gains permis : ${Object.entries(c.plan).map(([k, v]) => k + ' +' + v).join(', ')}<br>Branches : ${branches}<br>Savoir-faire : ${c.knowHow.map((k) => esc(k.toLowerCase().replace(/_/g, ' '))).join(', ')}<br>Débouchés : ${c.exits.map((e) => esc(CARRIERES.find((q) => q.id === e).name)).join(', ')}</small></p>`;
  $('title').innerHTML = `<div class="tbox" style="max-width:820px"><p class="over">Nouvelle partie</p><h1>Qui êtes-vous ?</h1><p class="lead">Vous arrivez seul à Leicheberg, avec votre bourse et vos armes. Des compagnons, il faudra en trouver : à la milice, à la forge, à la chapelle, à l'auberge.</p>
  <p style="margin:6px 0"><b>Race</b> ${races}<br><small>${esc(r.dit)}<br>${prof}</small></p>
  <p style="margin:6px 0"><b>Vocation</b> ${vocs}</p><p style="margin:6px 0"><b>Profession</b> ${metiers}</p>${fiche}
  <p style="margin:10px 0"><label>Votre nom : <input id="heroname" maxlength="18" value="${esc(creation.name)}" placeholder="Voyageur" style="font:inherit;padding:4px 6px"></label></p>
  <div class="menu"><button data-a="begin">Commencer</button><button data-a="backTitle">Retour</button></div></div>`;
  $('title').hidden = false;
}
function showTitle() {
  const has = !!Game.readSave();
  $('title').innerHTML = `<div class="tbox"><p class="over">Une aventure dans le Vieux Monde</p><h1>Donjon des Ombres</h1><p class="lead">Stirland oriental. Aux portes de la Sylvanie, les morts des Collines Hantées ne dorment plus, et quelque chose gratte sous le vieux tumulus de Leicheberg.</p>
  <div class="menu">${has ? '<button data-a="continue">Continuer</button>' : ''}<button data-a="new">Nouvelle partie</button><button data-a="importer">Importer une partie</button></div><p class="hint" id="importmsg" role="status"></p>${controls()}
  <p class="hint">Sur écran tactile : moitié gauche pour marcher, moitié droite pour regarder, appui bref pour frapper.</p>
  <p class="legal">Projet de fan non officiel et non commercial. Warhammer et son univers appartiennent à Games Workshop. Textures : ambientCG (CC0). Modèles : KayKit, Kay Lousberg (CC0).</p></div>`;
  $('title').hidden = false;
}



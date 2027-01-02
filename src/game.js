import {HORIZON_FAR} from './rendu-horizon.js';
import {creerFlou,reglagesFlou,estimerObjetsVisibles,creerDensiteFlou,actualiserDensiteFlou} from './rendu-flou.js';
import {horizonDeProvince} from './rendu-horizon-province.js';
import {cycleSoleil,profilLumiere,creerOmbres} from './rendu-lumiere.js';
import {creerReglageRendu,reglerRendu,observerRendu} from './rendu-vegetation.js';
import {assurerGuerre,creerGuerreSouterraine,decorerGuerre,tuerSousSol,seuilCondamne,rapportGuerre} from './guerre-souterraine.js';
import {defenseLocale} from './defense-localites.js';
import {citeSouterraine,zoneDeCite,raccorderCite} from './cites-souterraines.js';
import {apparenceDe as apparenceRurale} from './apparence.js';
import {ruralRecord,horaireRural,etatRural} from './sites-ruraux-vie.js';
import {ruralInteriorBase,ruralInteriorId,zonesRurales} from './sites-ruraux-interieurs.js';
import {SITES_RURAUX,pnjRural,siteRural,decouvrirRural} from './sites-ruraux.js';
import { horloge, anDe } from './foyers.js';
import { detresse } from './foyers-economie.js';
import { reparer, creerDynasties, creerRegistre, doter, relier, jourDuLieu, jourDeRoute, accueillirAttente, moisAgrege, mesures, verifier as verifierDynasties } from './dynasties.js';
import { stateOf, minusculeInitiale } from './dialogues.js';
import { regard } from './personnages.js';
import { etatEtal } from './marches.js';
import { nouvelId, enveloppe, ouvrir, choisirPartie, choisirProvince, provinceDe } from './sauvegarde.js';
import { bilanEffectifs, verifierEffectifs, rapprocherHabitants } from './effectifs.js';
import { SCALE } from './scale.js';
import { moulinEn } from './moulins.js';
import { fichePNJ, defautsFiche, bilanPNJ } from './pnj.js';
import { bilanTerritoire, lieu as lieuDuRegistre, etatLieu, lieuConnuDuJoueur, reliefDe, installations } from './territoire.js';
import { REGLES_MEDECINE, etatDe, recuperation, premiersSoins as testSoins, operer, nuitBlessures, PRATICIENS, saitOperer, prixOperation, prieres, soigneurDe } from './medecine.js';
import { creerBivouac, nuit as nuitBivouac, tirer, rangDe, RANGS, CARTES, tacheParDefaut, TACHES, qualiteSite, bonusToucher, bonusDegats, SERVICES, prixService, service as serviceAuberge, routierDe, nuitAuberge, jouable, bonusVoyage } from './bivouac.js';
import { fonctionsPubliques } from './metiers.js';
import { appliquerDemographie } from './demographie-province.js';
import { ecrirePartie, lirePartie, lireProvince, decouper } from './stockage.js';
import { advanceProvinceNews, makeDialogueContext } from './dialogue-province.js';
import { remiseDe } from './memoire.js';
// Cœur du jeu : état, compagnie, combat, monstres, zones, boucle principale, commandes.
import * as THREE from '../vendor/three.module.min.js';
import { DB } from './registry.js';
import { ARCANA, STUDIES, TRADITIONS, extraSpells } from './magie-catalogue.js';
import { validTarget, targetsAround, runEffects, statusPower, speedFactor, tickStatuses } from './magie-effets.js';
import { buildZone, canvasTex } from './world.js';
import { glow } from './art.js';
import { createActor } from './models.js';
import { rand, clamp } from './data.js';
import { weatherAt, createWeather, seasonOf, moons, createSky, effetsMeteo, meteoA, meteoSouterraine, risquesDuLieu } from './weather.js';
import { clientsDeLaSalle, creerGenDeNuit } from './people.js';
import { updatePeople, updateTravellers, updateGensDeNuit, dayName, festival, nextFestival } from './people.js';
import { prop } from './models.js';
import { COMMERCES } from './province.js';
import { reposLong as reposLongCarriere } from './carrieres/moteur.js';
import { creerPersonnage } from './carrieres/jeu.js';
import { progressionDe, bonusStat, blessuresMax, cercleDe, RESERVE, gagner, jalon, effet, effetCompagnie, vocationDe } from './carrieres/jeu.js';
import { deDegats, debordement, degats, profilMonstre, toucherMonstre, gravite, enB, ECHELLE, indice } from './combat-regles.js';
import { explorer, voirEnseignes } from './carte.js';
import { faceDe, placesNear } from './province.js';
import { resolveZone, settlement, zoneOf, journey, nearest, gamePop, distKm, REACH_KM, nearestPlace, coachLines, routes, coachPath, COACH, boatLines, boatPath, BOAT, produceOf } from './province.js';
import { WATER_Y, height as landHeight, biomeAt, mountainFeatures, landUse, planArchitectureNaine } from './terrain.js';
import { vegSeason, dateOf } from './calendar.js';
import { soldat, HAUTEUR } from './soldats.js';
import { updateConvois, retirerConvois, convoiVisible, bilanConvoisVisibles, feuDeCamp, eteindreFeu } from './convois.js';
import { porteeMortVivant } from './morts-vivants.js';
import { porteeHommeRat } from './hommes-rats.js';
import { porteeHommeBete, HARDE_TYPE, MENEUR_HARDE, meneurDeHarde } from './hommes-betes.js';
import { porteeDemon } from './demons.js';
import { suivreConvois, noeudConvoi, marchandDuConvoi } from './convois-joueur.js';
import { economieEtapes, economieReport, economieState, offreRation, acheterRation, GOODS } from './economie-province.js';
import { initPopulations, resetPopulations, populationsState, provinceLisible, tousLesCamps, sectorAt, populationsReady, savePopulations, daySteps, populationsLate, playerKill, playerKillSpot, destroyCamp, sitesIn, sitesNear, groupsNear, threatAt, herdFactor, provinceReport } from './populations.js';
import { ecology } from './terrain.js';
import { VueTactique } from './vue-tactique.js';
import { etatLocalite, constat } from './consequences.js';
import { applyRaid } from './economie.js';
import { reseau, zoneDuReseau, raccorderDonjon, entrerReseau, quitterReseau } from './reseaux-souterrains.js';
import { descriptionSouterrain, traiterDanger, zonesDuDonjon, idDonjon, petitInterieur, graine, DONJONS } from './donjons.js';
import { rayonDecouverte, reperer, lectureLieu, allegementMarche, facteurDetection, profilBivouac, lectureTraces } from './competences-terrain.js';
import { noterDecouverte } from './decouvertes.js';
import { profilPatine } from './lieux-remarquables-vieillissement.js';
import { architectureNaine } from './architecture-naine-recettes.js';
import { LIEUX, lieuRemarquable, infoLieu, decouvrirLieu, examinerLieu, lieuxConnus } from './lieux-remarquables.js';
import { mouvementSepare, chemin, rayonUnite } from './terrain-tactique.js';
import { riverNear } from './rivers.js';
import { ANIMAUX, HARNACHEMENTS, REGLES_MONTURES, creerEcurie, acquerir, ceder, prixRevente, harnacher, organiser, mouvementCompagnie, profilBete, rationsBetes, laisser, reprendre, coutPension, offreEcurie, prixAnimal, famillesDe } from './montures.js';
import { creerSuite, VUE, monterActeur } from './montures-rendu.js';
import { montureDe } from './empire.js';
import { ficheConvoi } from './transport.js';
import { eclairerFenetres } from './buildings.js';
import { HEBERGEMENTS, bivouacPermis, conditionsDuSite, repartirGardes, vigilanceDeLaNuit, evenementsNuit, estNuit, materielDeNuit, activiteEspece, REPOS_BETES, REGLES_GARDE, fenetresEclairees } from './nuit.js';
import { artDeRole, decisionCamp, entendAlerte, REGLES_CAMP, ROLES_BRIGANDS } from './camp-brigands.js';
import { terrainSous, ALLURES, ORDRE_ALLURES, vitesseGroupe, mouvementDe, avecCarte } from './deplacement.js';
import { COMBAT_FATIGUE, coupPorte, malusSouffle, souffleSousPression, infatigable, fatigueMonstre, reposMonstre, essouffle } from './fatigue.js';
import { fatigueDe, etatDe as etatFatigue, facteurPersonnel, marcher, veiller, effort as effortFatigue, peutForcer, reposer, reposDeBivouac, malusGroupe, remarque, peutManger, noterRepas, REGLES_FATIGUE } from './fatigue.js';
import { portage, poidsPorte, poidsSacs, repartir, fatigueDeCharge, vitesseDeCharge } from './charge.js';
import { renfortsLocaux } from './combat-commandement.js';
import { planCombat, allies, ligneLibre } from './combat-ia.js';

// Écoulement du temps : minutes de jeu par seconde réelle. À 0,2, une journée dure deux heures réelles
// (une heure de jeu = 5 minutes). Une extension ou la console peut le changer : __game.G.flags.clock = 1 (journée de 24 min).
export const CLOCK = 0.2;
const SAVE_KEY = 'donjon-des-ombres-save-v1';
const EYE = 1.7;
const tactical = new VueTactique();
let tacSlots=new Map(),tacSlotTimer=0,tacAttackTimer=0;
// ---------------------------------------------------------------------------
// Quatre héros en vue tactique. Chaque compagnon vivant a son pion (son modèle animé), sa position, son chemin, sa
// cible et son propre rythme d'attaque. On les choisit avec 1 à 4 (Tab : tous) ou d'un clic ; un clic au sol envoie les
// héros choisis, en formation ; un clic sur un ennemi le leur désigne. Un héros sans ordre se défend contre qui
// l'approche. Les monstres choisissent leur cible et leurs positions via le planificateur local. G.pos suit le meneur
// (le premier héros choisi) : la caméra, le terrain chargé et le retour à la vue subjective en dépendent.
// ---------------------------------------------------------------------------
const HERO_ART = { forestier: [{ kind: 'model', model: 'rogue_hooded', tint: '#8fb878' }, 1.8], filou: [{ kind: 'model', model: 'rogue_hooded', tint: '#c8a868' }, 1.8], lettre: [{ kind: 'model', model: 'mage', hide: ['Mage_Hat'], tint: '#9ab0d0' }, 1.8], soldat: [{ kind: 'model', model: 'knight', hold: ['1H_Sword', 'Rectangle_Shield'] }, 1.85], brisefer: [{ kind: 'model', model: 'barbarian', tint: '#c8a070' }, 1.45], pretresse: [{ kind: 'model', model: 'mage', hide: ['Mage_Hat'], tint: '#f0e8d0' }, 1.75], sorcier: [{ kind: 'model', model: 'mage', tint: '#e07050' }, 1.8] };
const FORMATION = [[0, 0], [1.5, -1.1], [-1.5, -1.1], [0, -2.2]];
let TH = null;
function heroesStart() { const z = G.zone, fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw), units = [];
  G.party.forEach((c, i) => { if (!alive(c)) return; const [art, h0] = HERO_ART[c.cls] || HERO_ART.soldat, h = h0 * (c.raceId === 'nain' && c.cls !== 'brisefer' ? 0.78 : c.raceId === 'halfelin' ? 0.66 : c.raceId === 'elfe' ? 1.05 : 1), actor = createActor(art, h, 'heros:' + i), o = FORMATION[units.length % 4];
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.68, 20), new THREE.MeshBasicMaterial({ color: 0xe9d699, side: THREE.DoubleSide, depthTest: false, transparent: true })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 9;
    const u = { i, x: G.pos.x + o[0] * fz + o[1] * fx, z: G.pos.z - o[0] * fx + o[1] * fz, path: [], target: null, order: false, actor, ring, yaw: G.yaw + Math.PI, replan: 0, moving: false }; for (let k = 0; k < 10 && blocked(u.x, u.z, 0.5); k++) { u.x += (G.pos.x - u.x) * 0.3; u.z += (G.pos.z - u.z) * 0.3; } /* jamais dans un mur : on le ramène vers la compagnie */ const y0 = z.heightAt(u.x, u.z); actor.obj.position.set(u.x, y0, u.z); actor.face(u.yaw); ring.position.set(u.x, y0 + 0.14, u.z); z.group.add(actor.obj); z.group.add(ring); units.push(u); }); // (placés tout de suite : la vue s'ouvre en pause)
  TH = { units, sel: new Set(units.map((u) => u.i)), zone: z }; if (tactical.marker) tactical.marker.visible = false; }
function heroesStop() { if (!TH) return; const lead = heroLead(); if (lead) { G.pos.x = lead.x; G.pos.z = lead.z; } for (const u of TH.units) { TH.zone.group.remove(u.actor.obj); TH.zone.group.remove(u.ring); u.ring.geometry.dispose(); u.ring.material.dispose(); } TH = null; }
const heroLive = (u) => alive(G.party[u.i]);
function heroLead() { return TH.units.find((u) => TH.sel.has(u.i) && heroLive(u)) || TH.units.find(heroLive) || TH.units[0]; }
// Le héros que vise un monstre : le plus proche encore debout
function heroFor(m) { let best = null, bd = 1e9; for (const u of TH.units) { if (!heroLive(u)) continue; const d = Math.hypot(u.x - m.x, u.z - m.z); if (d < bd) { bd = d; best = u; } } return best || heroLead(); }
// --- Résolution commune des coups (vue subjective et vue tactique) -------------------------------------------------
// o : d'où part le coup { x, z } (un héros en vue tactique, sinon la compagnie). Modificateurs au toucher :
//   hauteur : +10 si l'attaquant domine la cible de plus de 1,2 m, −10 s'il est en contrebas ;
//   encerclement : +8 par autre héros au contact de la cible (au plus +16), en vue tactique ;
//   couvert (tir) : −20 si un obstacle borde la cible du côté du tireur.
function hitMods(o, t, ranged) { const z = G.zone, dy = z.heightAt(o.x, o.z) - z.heightAt(t.x, t.z); let b = dy > 1.2 ? 10 : dy < -1.2 ? -10 : 0;
  if (!ranged && TH) { let n = 0; for (const u of TH.units) if (u !== o && heroLive(u) && Math.hypot(u.x - t.x, u.z - t.z) < 3.0 + t.def.h * 0.4) n++; b += Math.min(16, n * 8); }
  if (ranged) { const d = Math.hypot(o.x - t.x, o.z - t.z) || 1, ux = (o.x - t.x) / d, uz = (o.z - t.z) / d; for (const s of [0.9, 1.5]) if (z.solidAt(t.x + ux * s - uz * 0.7, t.z + uz * s + ux * 0.7) || z.solidAt(t.x + ux * s + uz * 0.7, t.z + uz * s - ux * 0.7)) { b -= 20; break; } }
  return b; }
function strikeMelee(ch, t, o) { const w = item(ch.equip.weapon) || { name: 'poings', dmg: [1, 3], speed: 1 }; sfx('swing');
  const chance = clamp(stat(ch, 'CC') + 35 + (G.buffs.bless > 0 ? 15 : 0) - t.def.def + hitMods(o, t, false) + effet(ch, 'toucherMelee') + bonusToucher(G.flags.bivouac, G.time) + etatFatigue(fatigueDe(ch).e).toucher + malusSouffle(fatigueDe(ch)).toucher, 15, 96); const cadence = malusSouffle(fatigueDe(ch)).cadence; coupCompagnie(ch, 'melee'); /* la fatigue ne touche que la précision ; chaque coup prend au souffle ; essoufflé, on frappe moins juste et moins vite */
  if (rand(1, 100) <= chance) { let dmg = Math.round(degats(forceDe(ch), w.mod ?? -2, t.def.E, t.def.PA, deDegats()) * (1 + effet(ch, 'degatsMelee') / 100)); if (w.holy && (t.def.undead || t.def.demon)) dmg *= 2; /* arme bénie : contre les morts et contre les démons, comme les sorts sacrés */ if (dmg > 0) dmg += bonusDegats(G.flags.bivouac, ch.name, G.time); /* armes affûtées au bivouac : le premier coup de la journée */ if (dmg > 0) hurtMonster(t, dmg, ch); else log(`Le coup de ${ch.name} n'entame pas ${t.def.name}.`, 'dim'); } else log(`${ch.name} manque ${t.def.name}.`, 'dim');
  ch.rec = w.speed * (1.2 - stat(ch, 'Ag') / 200) * cadence; }
// Un coup de la compagnie : le souffle, selon la charge portée ; on prévient quand quelqu'un est à bout de souffle ou que le combat l'use
function coupCompagnie(ch, type) { const fat = fatigueDe(ch), avant = essouffle(fat), etatAvant = etatFatigue(fat.e), r = coupPorte(fat, type, chargeCompagnie().parNom.get(ch.name)?.etat || 'leger'); if (r.essouffle && !avant) log(`${ch.name} est à bout de souffle.`, 'bad'); if (r.use) direEtat(ch, etatAvant, fat); }
function strikeRanged(ch, t, o, from) { const rw = item(ch.equip.ranged), mod = hitMods(o, t, true), souffleTir = malusSouffle(fatigueDe(ch)).toucher, cadence = malusSouffle(fatigueDe(ch)).cadence; coupCompagnie(ch, 'tir'); sfx('shot');
  fire({ from: 'party', ...from, color: '#e8e8f0', size: 0.35, speed: 46, target: t, hit: (m) => { if (rand(1, 100) <= clamp(stat(ch, 'CT') + 40 - m.def.def + mod + etatFatigue(fatigueDe(ch).e).toucher + souffleTir + effet(ch, 'toucherTir') + bonusToucher(G.flags.bivouac, G.time), 15, 96)) { let dg = degats(rw.fe ?? 3, 0, m.def.E, m.def.PA, deDegats()); if (dg > 0) dg += bonusDegats(G.flags.bivouac, ch.name, G.time); if (dg > 0) hurtMonster(m, dg, ch); else log(`Le trait de ${ch.name} ne perce pas ${m.def.name}.`, 'dim'); } else log(`Le tir de ${ch.name} manque ${m.def.name}.`, 'dim'); } });
  ch.rec = rw.speed * (1.2 - stat(ch, 'Ag') / 200) * cadence; }
// Le sort mineur qu'un lanceur sans arme de tir emploie de loin (magie mineure : un point de magie)
const minorBolt = (ch) => spellsOf(ch).find((id) => DB.spells[id].kind === 'bolt' && DB.spells[id].cercle === 0 && ch.mp >= DB.spells[id].cost);
function heroStrike(u, t) { const ch = G.party[u.i], d = Math.hypot(t.x - u.x, t.z - u.z), melee = d <= 3.0 + t.def.h * 0.4;
  u.yaw = Math.atan2(t.x - u.x, t.z - u.z); u.actor.pose('attack');
  if (melee) strikeMelee(ch, t, u);
  else if (ch.equip.ranged) strikeRanged(ch, t, u, { x: u.x, z: u.z, y: G.zone.heightAt(u.x, u.z) + 1.3 });
  else { const sid = minorBolt(ch); if (sid) cast(u.i, sid, t); } }
// Moral : les pertes alliées alimentent le planificateur ; m.rout reste réservé aux effets forcés des sorts.
// Morts-vivants et chefs ne fuient jamais ; gobelins et snotlings lâchent vite, orques et trolls tiennent, brigands et
// bêtes décrochent quand ils sont blessés. Vaut dans les deux vues.
function shaken(dead) {
  for (const m of G.monsters) {
    if(m===dead||m.dying||m.gone||m.def.boss||m.def.undead||m.def.prey||m.state!=='chase'||!allies(m,dead)||Math.hypot(m.x-dead.x,m.z-dead.z)>14)continue;
    m.fear=(m.fear||0)+(dead.def.hp>m.def.hp*1.6?1.7:1);
  }
  tacSlotTimer=0;
}
function updateHeroes(dt, light) { const z = G.zone, grid = tactical.grid;
  for (const u of TH.units) { const ch = G.party[u.i];
    if (!alive(ch)) { if (!u.down) { u.down = true; u.actor.die(); u.ring.visible = false; TH.sel.delete(u.i); } u.actor.update(dt, light, false, 0); continue; }
    let t = u.target && !u.target.dying && !u.target.gone ? u.target : (u.target = null);
    if (!t && !u.path.length) { let bd = 4.2; for (const m of G.monsters) { if (m.dying || m.gone || m.def.prey || m.state !== 'chase') continue; const d = Math.hypot(m.x - u.x, m.z - u.z); if (d < bd) { bd = d; t = m; } } if (t) u.target = t; } // sans ordre : il se défend
    if (!t && !u.path.length && u.queue?.length) { const q = u.queue.shift(); if (q.target) { if (!q.target.dying && !q.target.gone) { u.target = t = q.target; u.replan = 0; } } else if (grid?.ready) { u.path = chemin(grid, u, q.to, { radius: 0.4 }) || []; } } // ordre suivant de la file
    u.moving = false; let goal = null;
    if (t) { const d = Math.hypot(t.x - u.x, t.z - u.z), reach = 3.0 + t.def.h * 0.4, far = (ch.equip.ranged || minorBolt(ch)) && d <= 32 && los(u.x, u.z, t.x, t.z);
      if (d <= reach || far) { u.path = []; u.yaw = Math.atan2(t.x - u.x, t.z - u.z); if (ch.rec <= 0) heroStrike(u, t); }
      else { u.replan -= dt; if (u.replan <= 0 && grid?.ready) { u.replan = 0.6; u.path = chemin(grid, u, t, { radius: 0.4, maxNodes: 4000 }) || []; } } }
    if (u.path.length) { const p = u.path[0], dx = p.x - u.x, dz = p.z - u.z, d = Math.hypot(dx, dz); if (d < 0.2) u.path.shift(); else { const st = Math.min(d, 5 * dt), nx = u.x + dx / d * st, nz = u.z + dz / d * st;
        const hit = G.monsters.some((m) => !m.dying && !m.gone && !m.def.prey && Math.hypot(nx - m.x, nz - m.z) < rayonUnite(m) + 0.42);
        if (!hit && !blocked(nx, nz, 0.4)) { u.x = nx; u.z = nz; u.yaw = Math.atan2(dx, dz); u.moving = true; } else if (!t) { u.wait = (u.wait || 0) + dt; if (u.wait > 1.2) { const end = u.path[u.path.length - 1]; u.wait = 0; u.tries = (u.tries || 0) + 1; u.path = u.tries < 4 && grid?.ready ? chemin(grid, u, end, { radius: 0.4 }) || [] : []; if (!u.path.length) u.tries = 0; } } } } // gêné : il cherche un autre passage, trois fois
    if (!u.moving) for (const o of TH.units) { if (o === u || !heroLive(o)) continue; const dx = u.x - o.x, dz = u.z - o.z, d = Math.hypot(dx, dz); if (d < 0.75) { const k = (0.75 - d) * 2 * dt / (d || 1), nx = u.x + (d ? dx : 0.01) * k, nz = u.z + dz * k; if (!blocked(nx, nz, 0.4)) { u.x = nx; u.z = nz; } } } // deux héros à l'arrêt ne restent pas l'un dans l'autre
    const y = z.heightAt(u.x, u.z); u.actor.pose(u.moving ? 'run' : 'idle'); u.actor.face(u.yaw); u.actor.obj.position.set(u.x, y, u.z); u.actor.update(dt, light, false);
    u.ring.position.set(u.x, y + 0.14, u.z); u.ring.material.color.setHex(TH.sel.has(u.i) ? 0xf3d267 : 0x6f8fa8); u.ring.material.opacity = TH.sel.has(u.i) ? 1 : 0.6; }
  const lead = heroLead(); if (lead) { G.pos.x = lead.x; G.pos.z = lead.z; G.sel = lead.i; tactical.path = lead.path; } }
// Ordres : clic au sol (déplacement en formation des héros choisis), clic sur un ennemi (cible), clic sur un héros (choix)
function heroesOrder(nx, ny, button, queue) { const cv = renderer.domElement, pick = (x, y, zz) => { const v = new THREE.Vector3(x, y, zz).project(tactical.camera); return Math.hypot((v.x - nx) * cv.clientWidth / 2, (v.y - ny) * cv.clientHeight / 2); };
  if (button === 0) { const h = TH.units.filter(heroLive).map((u) => [pick(u.x, G.zone.heightAt(u.x, u.z) + 0.9, u.z), u]).sort((a, b) => a[0] - b[0])[0]; const m = tactical.pick(nx, ny, G.monsters);
    if (m) { for (const u of TH.units) if (TH.sel.has(u.i) && heroLive(u)) { if (queue && (u.target || u.path.length || u.queue?.length)) (u.queue = u.queue || []).push({ target: m }); else { u.target = m; u.path = []; u.replan = 0; u.queue = []; } } tactical.target = m.id; setTarget(m); return; }
    if (h && h[0] < 22) { TH.sel = new Set([h[1].i]); return; } }
  const p = tactical.rayGround(nx, ny); TH.last = { sol: p ? [+p.x.toFixed(1), +p.z.toFixed(1)] : null, chemins: 0 }; if (!p) return; const sel = TH.units.filter((u) => TH.sel.has(u.i) && heroLive(u)); if (!sel.length) return; tactical.grid.refresh?.(p.x, p.z, 3);
  const lead = sel[0], dx = p.x - lead.x, dz = p.z - lead.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; let ok = false;
  sel.forEach((u, k) => { const o = FORMATION[k % 4], to = { x: p.x + o[0] * fz + o[1] * fx, z: p.z - o[0] * fx + o[1] * fz }; if (blocked(to.x, to.z, 0.45)) { to.x = p.x; to.z = p.z; } /* place de formation dans un mur : au point visé */ const busy = queue && (u.target || u.path.length || u.queue?.length); if (busy) { (u.queue = u.queue || []).push({ to }); ok = true; return; } const path = chemin(tactical.grid, u, to, { radius: 0.4 }) || (k ? chemin(tactical.grid, u, p, { radius: 0.4 }) : null); if (path) { u.path = path; u.target = null; u.queue = []; u.wait = 0; ok = true; TH.last.chemins++; } });
  if (!ok) log('Passage inaccessible ou grille en construction.', 'dim'); else tactical.drawPath(); }
export function toggleTactical(){if(!G.started||!G.zone||G.ride||G.paused)return false;releasePointer();look.dx=look.dy=0;const on=tactical.toggle(G.zone,G.pos);tacSlots=new Map();tacSlotTimer=0;tacAttackTimer=0;for(const m of G.monsters){m.tacPath=[];m.tacGoal=null;m.tacReplan=0}if(G.zone.ceiling)G.zone.ceiling.visible=!on;/* sous terre et dans les maisons : le plafond s'efface */if(on)heroesStart();else heroesStop();return on}

export const G = {
  started: false, paused: true, zone: null,
  pos: { x: 0, z: 0 }, yaw: 0, pitch: 0, bob: 0,
  party: [], bag: [], gold: 0, food: 0, time: 8 * 60, sel: 0,
  quests: {}, flags: { dead: {}, doors: {}, chests: {}, relic: false, explored: {}, visited: {} },
  buffs: { bless: 0, shield: 0 },
  monsters: [], projectiles: [], fx: [], target: null, targetT: 0, prompt: null,
  ui: {}, // rempli par ui.js : log, refresh, hurt, banner, dialogue, death, closePanel
};
const log = (m, c) => G.ui.log?.(m, c);

// --------------------------------------------------------------------------- Compagnie
export const item = (id) => DB.items[id];
export function stat(ch, k) { const t = item(ch.equip.trinket), mal = ['CC', 'CT', 'Ag'].includes(k) && ch.blessures?.length ? Math.max(...ch.blessures.map((b) => b.malus)) : 0; return ch.stats[k] + (t?.bonus?.[k] || 0) + bonusStat(ch, k) - mal; } // + les gains de carrière, − la gêne d'une blessure
// Force et Endurance à l'échelle des dégâts (1 à 10)
const forceDe = (ch) => Math.max(1, Math.round(stat(ch, 'F') / 10)), enduranceDe = (ch) => Math.max(1, Math.round(stat(ch, 'E') / 10));
// Pas de niveaux : la réserve de vie est la caractéristique Blessures ; la réserve de magie vient du cercle atteint.
export function maxHp(ch) { return blessuresMax(ch); }
export function maxMp(ch) { const c = cercleDe(ch); return c >= 0 ? RESERVE[c] : 0; }
// Indice de puissance : pour régler les rencontres et situer un personnage, jamais pour lui donner un bonus
export function puissance(ch) { const p = progressionDe(ch), gains = Object.entries(p.advancementByStat).reduce((s, [, v]) => s + (v >= 10 ? v / 10 : v), 0), rangs = Object.values(p.learnedRankByBranch).reduce((s, v) => s + v, 0);
  return Math.round(indice({ gains, rangs, cercle: cercleDe(ch), arme: item(ch.equip.weapon)?.mod ?? -2, armure: armorOf(ch) })); }
export function armorOf(ch) { return (item(ch.equip.armor)?.def || 0) + (item(ch.equip.trinket)?.def || 0) + (G.buffs.shield > 0 ? 1 : 0); } // points d'armure
// Magie. Cercle du lanceur (0 à 4) selon son niveau ; sorts appris (au départ deux, les autres dans des grimoires) ;
// sorts utilisables : ceux qu'il a appris et dont le cercle lui est ouvert.
export function magicCircle(ch) { return cercleDe(ch); } // le cercle vient de la carrière, plus du niveau
export function allowedSpells(ch) { return [...new Set([...(DB.classSpells[ch.cls] || []), ...extraSpells(ch)])]; }
export function magicTradition(ch){return TRADITIONS[ch.magicStudy]?.name||null;}
export function spellTradition(id){return TRADITIONS[ARCANA[id]?.tradition]?.name||null;}
export function magicShopStock(stock,shopId){if(!['general','greta'].includes(shopId))return stock;const extra=G.party.flatMap(ch=>allowedSpells(ch).filter(id=>ARCANA[id]&&ARCANA[id].cercle>=1&&ARCANA[id].cercle<=2).map(id=>'grimoire_'+id));return [...new Set([...stock,...extra])].filter(id=>DB.items[id]?.type!=='grimoire'||availableGrimoire(id));}
export function magicStudies(ch) { return ch.cls==='sorcier' && cercleDe(ch)>=2 && !ch.magicStudy ? STUDIES.map(id=>({id,name:TRADITIONS[id].name})) : []; }
export function chooseMagicStudy(ci,id) {
  const ch=G.party[ci]; if(!ch || !magicStudies(ch).some(s=>s.id===id)) return false;
  ch.magicStudy=id; log(ch.name+' étudie : '+TRADITIONS[id].name+'.','good'); return true;
}
function availableGrimoire(id){const it=DB.items[id];return it&&G.party.some(ch=>allowedSpells(ch).includes(it.spell)&&!knownSpells(ch).includes(it.spell));}
export function knownSpells(ch) { if (!ch.spells) ch.spells = [...(DB.spellStart[ch.cls] || [])]; if(ch.cls==='sorcier'&&!ch.spells.includes('arc_mineure_1'))ch.spells.push('arc_mineure_1'); return ch.spells.filter((id) => DB.spells[id]); }
export function spellsOf(ch) { const c = magicCircle(ch); return knownSpells(ch).filter((id) => allowedSpells(ch).includes(id) && DB.spells[id].cercle <= c); }
export const alive = (ch) => ch.hp > 0 && !ch.mort;
export const canUse = (ch, it) => !it.who || it.who.includes(ch.cls);
const hourOf = () => (G.time / 60) % 24;
export const clock = () => { const h = Math.floor(hourOf()), m = Math.floor(G.time % 60); const w = weatherNow(), mo = h >= 20 || h < 6 ? moons(G.time, fearMoons()) : null, fe = festNow(); return `${fe && !['hexenstag', 'mitterfruhl', 'sonnstill', 'geheimnistag', 'mittherbst', 'mondstille'].includes(fe.id) ? fe.name + ' · ' : ''}${dayName(G.time)}, ${h}h${String(m).padStart(2, '0')} · ${w ? w.season : seasonOf(G.time)}${w ? ', ' + w.label + ', ' + Math.round(w.temperature) + ' °C' : ''}${mo && w ? ' · ' + mo.mann.label + (mo.morr.label ? ', ' + mo.morr.label : '') : ''}`; };

// Un compagnon tout neuf, tiré d'un des héros du jeu
function recruitOf(h, name) { const ch = { ...JSON.parse(JSON.stringify(h)), level: 1, xp: 0, rec: 0 }; if (name) ch.name = name; ch.blessures = []; progressionDe(ch); if (['sorcier', 'pretresse'].includes(ch.cls)) ch.degreAcquis = 1; /* les héros du jeu sont déjà initiés au premier cercle */ ch.hp = maxHp(ch); ch.mp = maxMp(ch); ch.quick = spellsOf(ch)[0] || null; return ch; }
// Nouvelle partie. On commence seul : `hero` est l'indice du personnage choisi parmi DB.heroes, `name` son nom. Les autres
// héros attendent dans la province, et se recrutent (voir recruit). Sans argument : l'ancienne compagnie de quatre (essais).
// `hero` peut aussi être { race, career } : un personnage créé par race et profession initiale (voir src/carrieres/jeu.js).
export function newGame(hero, name) {
  const cree = hero && typeof hero === 'object' ? creerPersonnage(hero.race, hero.career, name) : null; if (cree) { cree.hp = maxHp(cree); cree.mp = maxMp(cree); cree.quick = spellsOf(cree)[0] || null; }
  const solo = cree || (Number.isInteger(hero) && DB.heroes[hero]);
  G.party = cree ? [cree] : solo ? [recruitOf(DB.heroes[hero], String(name || '').trim().slice(0, 18))] : DB.heroes.map((h) => recruitOf(h));
  Object.assign(G, { bag: solo ? ['potion_soin', 'potion_soin', 'potion_soin', 'potion_magie'] : ['potion_soin', 'potion_soin', 'potion_magie'], gold: 60, food: 4, time: 8 * 60, sel: 0, quests: {}, buffs: { bless: 0, shield: 0 } });
  G.flags = { dead: {}, doors: {}, chests: {}, relic: false, explored: {}, visited: {}, popFresh: true, sauvegarde: { id: nouvelId(), seq: 0 } }; /* l'identifiant de la partie : la compagnie, la province, l'économie et les souterrains le portent tous */ G.flags.compagnie = cree ? {} : Object.fromEntries(G.party.map((c) => [c.cls, 1])); /* un personnage créé laisse les quatre héros à recruter */ if (solo) G.flags.seul = true; resetPopulations(); popWait = null; popDisk = null; dayPlan = null; updatePopulations.eco0 = false; // nouvelle partie : la province repart de son état initial
  start(DB.startZone);
  log(solo ? `${G.party[0].name} arrive seul à Leicheberg, aux confins orientaux du Stirland. Des compagnons attendent qu'on les engage : à la milice, à la forge, à la chapelle, à l'auberge.` : 'Votre compagnie arrive à Leicheberg, aux confins orientaux du Stirland.', 'good');
  log('Entrez dans les bâtiments et parlez aux habitants : approchez-vous et appuyez sur E.');
}
export function serialize() {
  return { v: SAVE_VERSION, jour: populationsReady() ? provinceReport().jour : null, party: G.party, bag: G.bag, gold: G.gold, food: G.food, time: G.time, sel: G.sel, quests: G.quests, flags: G.flags, buffs: G.buffs, zone: G.zone?.id, pos: G.pos, yaw: G.yaw };
}
let memSave = null;
// Populations de la province : gardées à part (l'état pèse plus d'un mégaoctet), sans les tampons d'apprentissage
const POP_KEY = SAVE_KEY + '-populations'; let popMem = null, popServer = null, popWait = null, popDisk = null;
// Le jeu tourne-t-il derrière « node serveur.js » ? (lui seul répond à /__maj ; ailleurs on ne tente aucune écriture)
const hasServer = () => (popServer = popServer || fetch('/__maj').then((r) => r.ok, () => false)); // popServer : le serveur local accepte-t-il les sauvegardes ? (null : pas encore essayé)
function savePop() { if (!populationsReady()) return; const raw = savePopulations(); try { const s = JSON.parse(raw); for (const b of Object.values(s.brains || {})) if (Array.isArray(b.replay)) { b.replay = []; b.cursor = 0; } popMem = JSON.stringify(s); } catch (e) { return; }
  try { localStorage.setItem(POP_KEY, popMem); } catch (e) { /* stockage plein ou indisponible */ } } /* la copie sur disque part avec la partie, d'un seul bloc (voir save) */
function loadPop() { try { return localStorage.getItem(POP_KEY) || popMem; } catch (e) { return popMem; } }
// Hordes et détachements en marche : quand un groupe mobile passe à portée de vue, ses membres paraissent et le suivent.
// Hostiles : des monstres, tirés de l'effectif du groupe (chacun tué en est retiré). Empire : des soldats qui
// marchent en colonne. Hors de portée, ils sont retirés sans être tués : le groupe continue sa route dans le simulateur.
const BAND = { orques: ['orque', 'orque_pillard', 'orque_archer', 'orque_eclaireur', 'orque_brute', 'orque', 'orque_archer', 'troll', 'orque_chaman', 'ogre', 'orque', 'troll_marais'], /* ogres et second troll : seulement dans les très grosses bandes */ /* une bande d'au moins dix têtes marche derrière un chef de guerre (MENEUR) */ gobelins: ['gobelin', 'gobelin_archer', 'snotling', 'gobelin_pillard', 'gobelin_eclaireur', 'hobgobelin', 'snotling_eclaireur', 'gobelin_chaman', 'hobgobelin_archer'], brigands: ['brigand', 'brigand_tireur', 'pillard'], hommes_betes: HARDE_TYPE, hommes_rats: ['skaven', 'skaven_esclave', 'skaven_esclave', 'skaven', 'skaven_frondeur', 'rat', 'skaven_vermine', 'skaven_esclave', 'skaven_tireur', 'rat', 'skaven_maitre_meute', 'skaven_moine'], morts_vivants: ['squelette', 'zombie', 'squelette_archer', 'zombie_soldat', 'squelette', 'goule', 'zombie_noye', 'garde_cryptes', 'loup_funeste', 'zombie'] }; /* une grosse bande marche derrière un nécromancien (MENEUR) */
const MENEUR = { orques: 'orque_chef', morts_vivants: 'necromancien', hommes_rats: 'skaven_seigneur', hommes_betes: MENEUR_HARDE }; /* pris sur l'effectif de la bande, comme les autres */
const ETAT = { formation: 'se rassemble', marche: 'est en marche', migration: 'cherche un nouveau territoire', repli: 'se replie', raid: 'est en maraude', bivouac: 'bivouaque', regroupement: 'se regroupe' };
const NOM = { orques: 'orques', gobelins: 'gobelins', brigands: 'brigands', hommes_betes: 'hommes-bêtes', morts_vivants: 'morts-vivants', empire: "l'Empire" };
let grpTick = 0; const GROUPS = new Map();
function dropGroup(id) { const g = GROUPS.get(id); if (!g) return; for (const m of g.mons) if (!m.dying) { scene.remove(m.sprite); m.gone = true; } for (const n of g.men) G.zone.group.remove(n.actor.obj); if (g.feu) { g.feu.parent?.remove(g.feu); eteindreFeu(g.feu); g.feu = null; } const i = G.zone.interactables.indexOf(g.it); if (i >= 0) G.zone.interactables.splice(i, 1); GROUPS.delete(id); }
function updateGroups(dt, light) {
  const z = G.zone; if (!z?.place || z.indoor || !populationsReady()) { if (GROUPS.size) for (const id of [...GROUPS.keys()]) dropGroup(id); return; }
  for (const g of GROUPS.values()) { // la colonne impériale avance à chaque image
    const gl = Math.hypot(g.info?.dx || 0, g.info?.dz || 1) || 1, fx = (g.info?.dx || 0) / gl, fz = (g.info?.dz || 1) / gl; // la file s'aligne sur le sens de marche
    g.men.forEach((n, k) => { n.k = k; }); /* au bivouac : un cercle autour du feu, et une sentinelle à l'écart, tournée vers le dehors */
    for (const n of g.men) { const a = n.k * 6.2832 / Math.max(1, g.men.length - 1), rc = n.k === 0 ? 7 : 2.6, tx = g.camp ? g.x + Math.cos(a) * rc : g.x + n.ox * fz + n.oz * fx, tz = g.camp ? g.z + Math.sin(a) * rc : g.z - n.ox * fx + n.oz * fz, d = Math.hypot(tx - n.x, tz - n.z); if (d <= 0.4 && g.camp) n.actor.face(n.k === 0 ? Math.atan2(n.x - g.x, n.z - g.z) : Math.atan2(g.x - n.x, g.z - n.z)); if (d > 0.4) { const st = Math.min(d, 1.9 * dt); n.x += (tx - n.x) / d * st; n.z += (tz - n.z) / d * st; n.actor.face(Math.atan2(tx - n.x, tz - n.z)); }
      if ((d > 0.4) !== n.walking) { n.walking = d > 0.4; n.actor.pose(n.walking ? 'walk' : 'idle'); } n.actor.obj.position.set(n.x, z.heightAt(n.x, n.z), n.z); n.actor.update(dt, light, false); } }
  grpTick -= dt; if (grpTick > 0) return; grpTick = 1;
  const gx = z.place.gx + G.pos.x, gz = z.place.gz + G.pos.z, day = Math.floor(G.time / 1440), near = groupsNear(gx, gz, 520, G.time), seen = new Set(near.map((q) => q.id));
  for (const id of [...GROUPS.keys()]) if (!seen.has(id) || GROUPS.get(id).zone !== z) dropGroup(id);
  for (const q of near) { const x = q.gx - z.place.gx, zz = q.gz - z.place.gz, d = Math.hypot(x - G.pos.x, zz - G.pos.z); let g = GROUPS.get(q.id);
    if (!g) { if (d > 380) continue; g = { zone: z, mons: [], men: [], x, z: zz, it: { kind: 'camp', group: q.kind, mobile: q.id, faction: q.faction, x, z: zz, r: 5, label: '' } }; GROUPS.set(q.id, g); z.interactables.push(g.it);
      if (q.faction === 'empire') { for (let k = 0; k < Math.min(q.monte ? 8 : 10, q.pop); k++) { const ranks = q.composition?.length ? q.composition /* la sortie telle que sa garnison l'a formée : commandant en tête (garnisons.js) */ : q.kind === 'patrouille' ? ['sergent', 'patrouilleur', 'patrouilleur', 'hallebardier', 'patrouilleur', 'arbaletrier'] : ['officier', 'banniere', 'hallebardier', 'hallebardier', 'arbaletrier', 'hallebardier', 'arbaletrier', 'sergent'], rang = ranks[k % ranks.length], pied = createActor(soldat(rang), HAUTEUR[rang], 'npc:armee' + q.id + k), actor = q.monte ? monterActeur(pied, montureDe(rang) || 'cheval_voyage', ['selle', 'bride'], 1.76, 'armee' + q.id + k) /* patrouille montée : chacun sur une monture de l'écurie de sa garnison */ : pied, n = { actor, ox: (k % 2) * 1.6 - 0.8, oz: -Math.floor(k / 2) * 1.8, x: x + (k % 2) * 1.6, z: zz - Math.floor(k / 2) * 1.8, walking: false }; z.group.add(actor.obj); g.men.push(n); } }
      else { const list = BAND[q.faction] || ['brigand']; for (let k = 0; k < Math.min(12, q.pop); k++) { const id = `g${q.id}_${k}_${Math.floor(day / 5)}`; if (G.flags.dead[id] || G.monsters.length >= 40) continue; spawn({ id, type: k === 0 && q.pop >= 10 && MENEUR[q.faction] ? (q.faction === 'hommes_betes' ? meneurDeHarde(q.pop) : MENEUR[q.faction]) /* les grandes hardes ont un seigneur des bêtes à leur tête */ : list[k % list.length], x: x + (k % 4) * 2.2 - 3.3, z: zz + Math.floor(k / 4) * 2.4 - 2.4 }); const m = G.monsters[G.monsters.length - 1]; m.wild = true; m.spot = q.id; m.mission = q.etat === 'bivouac' ? 'defendre' : (q.faction==='brigands'?'piller':'attaquer'); m.ox = m.x - x; m.oz = m.z - zz; g.mons.push(m); } } }
    g.x = x; g.z = zz; g.it.x = x; g.it.z = zz; g.it.label = q.kind === 'patrouille' ? `${q.type ? q.type[0].toUpperCase() + q.type.slice(1) : 'Patrouille'} de ${q.de} (${q.pop} ${q.monte ? 'cavaliers' : 'hommes'})` : q.faction === 'empire' ? `Détachement impérial (${q.pop} hommes)` : `Horde de ${NOM[q.faction]}`; g.info = q;
    { const camp = q.etat === 'bivouac' && !q.moving; if (camp && !g.feu && q.faction !== 'morts_vivants') { g.feu = feuDeCamp(); /* les morts n'allument pas de feu */ z.group.add(g.feu); } else if (!camp && g.feu) { z.group.remove(g.feu); eteindreFeu(g.feu); g.feu = null; } if (g.feu) g.feu.position.set(x, z.heightAt(x, zz), zz); if (camp !== g.camp) { g.camp = camp; for (const m of g.mons) if (!m.dying) m.mission = camp ? 'defendre' : (q.faction === 'brigands' ? 'piller' : 'attaquer'); } } /* au repos : un feu, la troupe autour ; une bande au bivouac défend son camp au lieu de chercher querelle */
    for (const m of g.mons) if (!m.dying && m.state === 'idle') { const k = g.mons.indexOf(m), a = k * 6.2832 / Math.max(1, g.mons.length); m.hx = g.camp ? x + Math.cos(a) * 3.2 : x + m.ox; m.hz = g.camp ? zz + Math.sin(a) * 3.2 : zz + m.oz; if (q.moving && Math.hypot(m.hx - m.x, m.hz - m.z) > 5) { m.wx = m.hx; m.wz = m.hz; m.wt = 3; } } } // les membres suivent le groupe tant qu'ils n'ont pas vu le joueur
}
// La province vit : un jour de simulation par jour de jeu (rattrapé un jour à la fois après un voyage ou un repos)
let popTick = 0, dayPlan = null, initT = 5;
function updatePopulations(dt) {
  popTick -= dt; const anchor=G.zone?.place||currentSettlement()||settlement(G.zone?.cfg?.anchor);if (popTick > 0 || !G.started || !anchor) return; popTick = 2.5;
  if (!populationsReady()) {
    // partie reprise sans copie dans le navigateur : on demande celle du disque avant de construire la province
    // le disque fait référence : sa copie est prise avant celle du navigateur, qui peut être périmée
    if (!G.flags.popFresh && popWait === null) { const disque = (nom) => hasServer().then((ok) => (ok ? fetch('/__sauvegarde/' + nom).then((r) => (r.ok ? r.text() : null), () => null) : null), () => null); /* toutes les copies de la province : la plus récente de CETTE partie sera retenue */
      popWait = Promise.all([disque('complete').then((t) => (t ? provinceDe(t) : null)), lireProvince(), disque('populations')]).then(([complet, idb, ancien]) => { popCands = [{ source: 'copie retenue au démarrage ou fichier importé', texte: popImporte }, { source: 'navigateur (IndexedDB)', texte: idb }, { source: 'navigateur', texte: loadPop() }, { source: 'disque', texte: complet }, { source: 'disque (ancien format)', texte: ancien }]; popWait = false; }, () => { popWait = false; }); popTick = 0.2; return; }
    if (popWait) { popTick = 0.2; return; } // réponse du serveur attendue : on repasse vite
    const pick = G.flags.popFresh ? null : choisirProvince(G.flags.sauvegarde || null, popCands || [{ source: 'navigateur', texte: loadPop() }], provinceLisible); /* une copie dont les comptes sont faux est sautée, comme une copie tronquée */ if (pick && !pick.choix) log('La province n’a pas pu être relue (aucune copie valable de cette partie) : elle repart de son état initial.', 'bad'); updatePopulations.source = pick?.choix ? { source: pick.choix.source, seq: pick.choix.seq, accord: pick.choix.accord, ecartes: pick.ecartes } : { source: null, ecartes: pick?.ecartes || [] };
    initPopulations(pick?.choix?.texte || null); const w=assurerGuerre(populationsState(),G.flags);for(const a of G.flags.guerreActions||[])tuerSousSol(w,a.node,a.slot,a.token); G.flags.popFresh = false; ecology.threat = threatAt; ecology.magie = (gx, gz) => meteoA(G.time, gx, gz, {}).magie; /* poches de magie surnaturelle : les démons s'y manifestent (demons.js) */ ecology.herd = herdFactor; ecology.epoch = () => provinceReport()?.jour ?? 0; /* (nulle un instant quand on recommence une partie) */ ecology.sites = sitesIn; if(G.zone?.cfg?.guerre&&!tactical.active&&!G.monsters.some(m=>m.state==='chase'&&!m.dying)){enterZone(G.zone.id,{...G.pos,yaw:G.yaw},true);} }
  const rural=siteRural(G.zone.cfg?.ruralSite),day=Math.floor(G.time/1440),gx=G.zone.indoor?(rural?.gx??anchor.gx):anchor.gx+G.pos.x,gz=G.zone.indoor?(rural?.gz??anchor.gz):anchor.gz+G.pos.z;
  // La journée de la province se calcule par étapes, étalées entre 2 % et 90 % de la journée de jeu : aucune image ne
  // porte plus d'une étape, et le changement de jour ne fait pas d'à-coup. En retard de plus d'un jour (voyage, repos),
  // les étapes s'enchaînent, toujours une par image.
  if (!dayPlan) { const a = daySteps(day, gx, gz, G.time,()=>G.zone?.cfg?.guerre?.node); if (a.length) { const b = economieEtapes(); dayPlan = { steps: [a[0], b[0], ...a.slice(1), ...b.slice(1), () => { advanceProvinceNews(G.flags); }, () => { jourFoyers(day); }], i: 0, nNews: a.length, news: [], eco: null }; } /* le pas des convois suit aussitôt le changement de jour : leur position à l'écran en dépend */ else if (!updatePopulations.eco0) { updatePopulations.eco0 = true; for (const s of economieEtapes()) s(); advanceProvinceNews(G.flags); } } // (première fois : l'économie s'installe)
  if (!dayPlan) return;
  const frac = (G.time % 1440) / 1440, due = dayPlan.i < 2 ? 0 : 0.02 + 0.88 * dayPlan.i / dayPlan.steps.length, rush = populationsLate(day) && dayPlan.i > 0 || populationsLate(day - 1);
  if (!rush && !saveWanted && frac < due) { popTick = 1; return; }
  planStep(day, rush || saveWanted);
}
// Une étape du calcul de la journée ; à la dernière, les nouvelles tombent et la province est sauvegardée.
function planStep(day, rush) {
  try { const r = dayPlan.steps[dayPlan.i](); if (dayPlan.i === dayPlan.nNews && Array.isArray(r)) dayPlan.news = r; else if (r && r.settlements) dayPlan.eco = r; } catch (err) { if (!updatePopulations.ecoError) { updatePopulations.ecoError = true; console.warn('Province :', err); } }
  dayPlan.i++; popTick = rush ? 0.03 : 0.25;
  if (dayPlan.i < dayPlan.steps.length) return;
  const news = dayPlan.news, e = dayPlan.eco; dayPlan = null; for (const n of news) log('Nouvelles : ' + n, 'info');
  const market = e?.settlements.find((t) => t.id === G.zone.place?.id); if (market && market.shortageDays && (market.shortageDays === 1 || market.shortageDays % 14 === 0)) log('Nouvelles : les vivres manquent à ' + market.nom + '.', 'info');
  if (saveWanted) { saveWanted = false; save(true); } else if (!populationsLate(day) && updatePopulations.saved !== day) { updatePopulations.saved = day; savePop(); }
}
// Sauvegarder au milieu d'une journée en cours de calcul écrirait une province à moitié calculée (le jour compté, le reste
// non fait). Une sauvegarde demandée par le joueur termine donc d'abord la journée ; la sauvegarde automatique, elle,
// presse le calcul (une étape par image) et s'écrit à son terme.
let saveWanted = false;
function flushDay() { const day = Math.floor(G.time / 1440); let n = 0; while (dayPlan && n++ < 400) planStep(day, true); }
// quick (fermeture de la page) : pas le temps de finir une journée en cours de calcul ; on écrit la compagnie seule, et la
// province reste à sa dernière sauvegarde complète (elle rattrapera la journée au chargement).
// Écritures IndexedDB l'une après l'autre : pendant qu'une écriture est en cours, seule la plus récente demande est gardée.
// Sans cela, des sauvegardes rapprochées (un lieu visité après l'autre) empilaient des copies de la province en mémoire.
let idbEnCours = false, idbEnAttente = null;
function ecrireIdb(donnees, province) { if (idbEnCours) { idbEnAttente = [donnees, province ?? idbEnAttente?.[1] ?? null]; return; } idbEnCours = true; ecrirePartie(donnees, province).catch(() => {}).then(() => { idbEnCours = false; const a = idbEnAttente; idbEnAttente = null; if (a) ecrireIdb(a[0], a[1]); }); }
export function save(silent, quick) {
  if (!G.started) return;
  const partial = quick && !!dayPlan; if (!partial) { flushDay(); saveWanted = false; } // jamais de province à moitié calculée dans une sauvegarde
  if(!partial&&populationsReady())G.flags.guerreCache=JSON.parse(JSON.stringify(assurerGuerre(populationsState(),G.flags)));
  const M = (G.flags.sauvegarde ??= { id: nouvelId(), seq: 0 }); M.seq++; /* numéro de cette sauvegarde */ if (!partial && populationsReady()) populationsState().sauvegarde = { id: M.id, seq: M.seq }; /* la province porte la même marque que la partie */
  if (!partial) savePop(); choisie = null;
  const donnees = serialize(); memSave = JSON.stringify(donnees);
  try { const old = localStorage.getItem(SAVE_KEY); if (old && old !== memSave && old[0] === '{' && old.endsWith('}')) localStorage.setItem(SAVE_KEY + '-prec', old); /* une copie tronquée ne remplace jamais la copie de secours */ localStorage.setItem(SAVE_KEY, memSave); }
  catch (e) { /* stockage local plein ou indisponible : on y garde la partie sans les registres des lieux (ils sont dans IndexedDB) */ try { localStorage.removeItem(SAVE_KEY + '-prec'); localStorage.setItem(SAVE_KEY, JSON.stringify(decouper(donnees).partie)); } catch (e2) { /* rien à faire de plus */ } }
  ecrireIdb(donnees, partial || !populationsReady() ? null : popMem); /* partie, registres et province en une seule transaction IndexedDB */
  const complet = !partial && populationsReady() && !!popMem, bloc = complet ? enveloppe(donnees, popMem) : memSave; /* tant que la province n'est pas chargée, on n'écrit que la partie : le fichier complet garde sa province */ hasServer().then((ok) => { if (ok) fetch(complet ? '/__sauvegarde/complete' : '/__sauvegarde/partie', { method: 'PUT', body: bloc }).catch(() => {}); }); /* sur le disque : compagnie et province dans un seul fichier, écrit puis renommé par le serveur */
  if (!silent) log('Partie sauvegardée.', 'good');
}
// Version du format de sauvegarde et passages d'une version à la suivante (une sauvegarde plus ancienne est mise à jour au chargement)
const SAVE_VERSION = 5; let choisie = null, popCands = null;
const MIGRATIONS = {
  1: (d) => { const OLD = { trait: 1, boule: 2, bouclier: 3, soin: 1, marteau_sigmar: 1, benediction: 3 }; // v1 : les sorts venaient avec le niveau ; on garde ceux que le lanceur avait
    for (const c of d.party || []) if (DB.classSpells[c.cls] && !c.spells) c.spells = [...new Set([...(DB.spellStart[c.cls] || []), ...DB.classSpells[c.cls].filter((id) => OLD[id] && OLD[id] <= c.level)])]; },
  2: (d) => { // v2 : il y avait des niveaux. Leurs acquis sont gardés, convertis, sans rien y ajouter : les caractéristiques
    // gagnées restent ; un peu de Blessures en plus (au plus trois) ; le cercle de magie déjà ouvert reste ouvert.
    for (const c of d.party || []) { const lv = c.level || 1, seuils = DB.magie[c.cls]; if (seuils) c.degreAcquis = Math.max(c.degreAcquis ?? 0, seuils.filter((l) => lv >= l).length);
      const p = progressionDe(c); p.bonusB = Math.max(p.bonusB || 0, Math.min(3, Math.floor((lv - 1) / 2))); c.niveauAncien = lv; c.blessures = c.blessures || []; c.hp = Math.min(Math.max(1, c.hp > 0 ? Math.ceil(blessuresMax(c) * Math.min(1, c.hp / (10 + (DB.classes[c.cls]?.hpL || 6) * lv))) : 0), blessuresMax(c)); c.mp = Math.min(c.mp || 0, RESERVE[Math.max(0, cercleDe(c))] || 0); } },
  3: (d) => { // v3 : les habitants étaient régénérés à chaque visite. Le registre des dynasties (flags.dyn) naît vide ; chaque lieu
    // déjà connu y entre à la prochaine visite, avec les mêmes habitants, leur état économique (flags.foyersEco) et leur
    // mémoire de dialogue, rattachés à leur identité permanente.
    d.flags ??= {}; d.flags.dyn ??= creerDynasties(); },
  4: (d) => { // v4 : la partie et la province n'avaient pas d'identifiant commun. La partie en reçoit un ; sa province, sans marque, reste acceptée.
    d.flags ??= {}; d.flags.sauvegarde ??= { id: nouvelId(), seq: 0 }; },
};
export function migrate(d) { if (!d || !d.party) return null; if ((d.v || 1) < SAVE_VERSION) { try { const k = SAVE_KEY + '-avant-v' + SAVE_VERSION; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(d)); } catch (e) { /* stockage indisponible */ } } /* l'ancienne partie est gardée telle quelle, une fois */ for (let v = d.v || 1; v < SAVE_VERSION; v++) MIGRATIONS[v]?.(d); d.v = SAVE_VERSION; return d; }
export function readSave() {
  const parse = (s) => { try { return s ? migrate(JSON.parse(s)) : null; } catch (e) { return null; } };
  let a = null, b = null; try { a = localStorage.getItem(SAVE_KEY); b = localStorage.getItem(SAVE_KEY + '-prec'); } catch (e) { /* stockage indisponible */ }
  if (choisie) return parse(choisie); /* la plus récente sauvegarde valide, tous stockages confondus (preparerSauvegardes) */
  return parse(a) || parse(memSave) || parse(b); // la sauvegarde, sinon la copie de secours
}
export function setMemSave(d) { if (d && d.party) memSave = JSON.stringify(d); }
/* Au démarrage : rassemble les copies de la partie (IndexedDB, navigateur, copie de secours, disque) et retient la plus
   récente qui soit valide. Une copie tronquée ou altérée est sautée ; une copie d'une autre partie n'est jamais mélangée. */
export async function preparerSauvegardes() { const lire = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, disque = (nom) => hasServer().then((ok) => (ok ? fetch('/__sauvegarde/' + nom).then((r) => (r.ok ? r.text() : null), () => null) : null), () => null);
  const [idb, complet, partieDisque] = await Promise.all([lirePartie().then((d) => (d && d.party ? JSON.stringify(d) : null), () => null), disque('complete'), disque('partie')]);
  const r = choisirPartie([{ source: 'navigateur (IndexedDB)', texte: idb }, { source: 'navigateur', texte: lire(SAVE_KEY) }, { source: 'page republiée', texte: memSave }, { source: 'copie de secours', texte: lire(SAVE_KEY + '-prec') }, { source: 'disque', texte: complet }, { source: 'disque (partie seule)', texte: partieDisque }]);
  preparerSauvegardes.rapport = { source: r.choix?.source ?? null, seq: r.choix?.marque?.seq ?? null, ecartes: r.ecartes }; if (!r.choix) return false; const manque = r.choix.partie.flags?.dyn?.lieuxAilleurs; if (manque?.length && idb) { const I = JSON.parse(idb); if ((I.flags?.sauvegarde?.id ?? null) === (r.choix.marque?.id ?? null)) { for (const zid of manque) if (I.flags?.dyn?.lieux?.[zid]) r.choix.partie.flags.dyn.lieux[zid] = I.flags.dyn.lieux[zid]; delete r.choix.partie.flags.dyn.lieuxAilleurs; } } /* le navigateur, faute de place, garde parfois la partie sans ses registres : ils sont repris d'IndexedDB */
  choisie = JSON.stringify(r.choix.partie); memSave = choisie; if (r.choix.province) popImporte = r.choix.province; return true; }
let popImporte = null;
/* Le texte complet de la partie — compagnie, registres, province, économie, souterrains — pour l'écrire dans un fichier */
export function exporterPartie() { if (G.started) save(true); const d = G.started ? JSON.parse(memSave) : readSave(); return d ? enveloppe(d, G.started ? popMem : loadPop()) : null; }
/* Relit un fichier exporté (ou une ancienne partie seule) et la charge. Rien n'est écrit si le fichier est invalide. */
export function importerPartie(texte) { const o = ouvrir(texte); if (!o.ok) return { ok: false, raison: o.raison }; const d = migrate(o.partie); if (!d) return { ok: false, raison: 'partie illisible' };
  d.flags.popFresh = !o.province; /* sans province dans le fichier, elle est reconstruite : jamais celle d'une autre partie */ memSave = JSON.stringify(d); choisie = null; popMem = o.province; popImporte = o.province; popCands = null;
  try { const old = localStorage.getItem(SAVE_KEY); if (old) localStorage.setItem(SAVE_KEY + '-prec', old); localStorage.setItem(SAVE_KEY, memSave); } catch (e) { /* stockage plein : la partie reste en mémoire et dans IndexedDB */ }
  try { if (o.province) localStorage.setItem(POP_KEY, o.province); else localStorage.removeItem(POP_KEY); } catch (e) { /* idem */ }
  ecrirePartie(d, o.province).catch(() => {}); loadGame(d); return { ok: true, note: o.note, ancien: o.ancien, province: !!o.province }; }
export function loadGame(d) {
  resetPopulations(); popWait = null; popDisk = null; popCands = null; dayPlan = null; updatePopulations.eco0 = false;
  const ok = (id) => !id || DB.items[id];
  G.party = d.party.filter((c) => DB.classes[c.cls]);
  for (const c of G.party) { for (const k in c.equip) if (!ok(c.equip[k])) c.equip[k] = null; c.rec = 0; progressionDe(c); } // (ancienne partie : la carrière est créée à partir de la classe, sans rien retirer)
  Object.assign(G, { bag: d.bag.filter(ok), gold: d.gold, food: d.food, time: d.time, sel: d.sel || 0, quests: d.quests || {}, buffs: d.buffs || { bless: 0, shield: 0 } });
  G.flags = Object.assign({ dead: {}, doors: {}, chests: {}, relic: false, explored: {}, visited: {} }, d.flags);
  if(d.zone?.startsWith('cite:'))ouvrirCite(d.zone);
  if(d.zone?.startsWith('reseau:'))ouvrirReseau(d.zone);
  if(d.zone?.startsWith('rural-interior:'))ouvrirInterieurRural(d.zone);
  if (d.zone?.startsWith('abri:')) { G.flags.abris = d.flags?.abris || {}; ouvrirAbri(d.zone); }
  if (d.zone?.startsWith('donjon:')) { G.flags.donjons = d.flags?.donjons || {}; ouvrirDonjon(d.zone.split(':')[1]); }
  const z = resolveZone(d.zone) ? d.zone : DB.startZone;
  start(z, z === d.zone ? { x: d.pos.x, z: d.pos.z, yaw: d.yaw } : null);
  log('Partie chargée.', 'good');
}
function start(zoneId, at) { G.started = true; G.paused = false; enterZone(zoneId, at, true); }

// --------------------------------------------------------------------------- API donnée aux extensions (dialogues, crochets)
export const api = {
  G, DB,
  log: (m, c) => log(m, c),
  quest: (id) => G.quests[id],
  setQuest: (id, v) => { G.quests[id] = v; if (v?.s === 'done') for (const c of G.party) if (alive(c)) jalon(c, 'quete:' + id); }, // une quête accomplie est un jalon de carrière, une seule fois
  prixAchat: (prix, vendeur = null) => Math.max(1, Math.round(prix * (1 + effetCompagnie(G.party, 'prixAchat') / 100) * (1 - remiseDe(G.flags.dialogues, vendeur, Math.floor(G.time / 1440))))), // le marchandage du meilleur négociateur de la compagnie ; la remise d'une faveur, chez ce vendeur seulement (memoire.js)
  has: (id) => G.bag.includes(id),
  give: (id) => { G.bag.push(id); log(`Vous recevez : ${item(id).name}.`, 'good'); },
  take: (id) => { const i = G.bag.indexOf(id); if (i >= 0) G.bag.splice(i, 1); return i >= 0; },
  gold: (n) => { G.gold += n; log(n >= 0 ? `Vous recevez ${n} couronnes.` : `Vous payez ${-n} couronnes.`, n >= 0 ? 'good' : ''); sfx('coin'); },
  xp: (n) => giveXp(n),
  pay(cost) { if (G.gold < cost) { log("Vous n'avez pas assez de couronnes.", 'bad'); return false; } G.gold -= cost; sfx('coin'); return true; },
  // Recrutement : un héros rejoint la compagnie contre sa solde d'engagement (quatre compagnons au plus)
  recrue(cls) { const h = DB.heroes.find((q) => q.cls === cls); return h ? { nom: h.name, deja: !!G.flags.compagnie?.[cls], pleine: G.party.length >= 4, classe: DB.classes[cls]?.name } : null; },
  recruit(cls, cost = 0) { const h = DB.heroes.find((q) => q.cls === cls); if (!h || G.flags.compagnie?.[cls]) return { text: '« Nous faisons déjà route ensemble. »' };
    if (G.party.length >= 4) return { text: '« Vous êtes déjà quatre. Une compagnie plus nombreuse ne passe pas inaperçue. »' };
    if (G.gold < cost) return { text: `« Il me faut ${cost} couronnes pour m'équiper et régler mes dettes. Revenez quand vous les aurez. »` };
    G.gold -= cost; G.party.push(recruitOf(h)); (G.flags.compagnie = G.flags.compagnie || {})[cls] = 1;
    const z = G.zone, n = z?.npcs.find((q) => q.recrue === cls); if (n) { n.actor.obj.visible = false; const k = z.interactables.findIndex((it) => it.npc === n.id); if (k >= 0) z.interactables.splice(k, 1); z.npcs.splice(z.npcs.indexOf(n), 1); }
    if (TH) { heroesStop(); heroesStart(); } G.ui.party?.(); sfx('level'); log(`${h.name} rejoint la compagnie.`, 'good'); save(true); G.ui.closePanel?.(); return null; },
  commerce: (id) => COMMERCES.find((c) => c.id === id) || null, // ce que vend une boutique, selon son métier
  foodOffer(cost) { const offer = offreRation(currentSettlement()?.id, cost); return offer ? (offer.good ? `Acheter une ration (${offer.price} co)` : 'Rations indisponibles') : `Acheter une ration (${cost} co)`; },
  buyFood(cost) { const id = currentSettlement()?.id, offer = offreRation(id, cost); if (offer && !offer.good) { log('Il ne reste plus de vivres à vendre.', 'bad'); return; }
    const prix = offer?.price ?? cost; if (api.pay(prix)) { if (offer && !acheterRation(id, prix)) { G.gold += prix; log('Rations indisponibles.', 'bad'); return; } G.food++; log(`Ration achetée (${G.food} en réserve).`); } },
  shop: (id, title) => { G.ui.shop(id, title); return 'keep'; },
  /* Services payants de l'auberge : repas, bain, tournée, armes, et parfois un vieux routier qui enseigne un tour de bivouac */
  /* --- Écuries : acheter, vendre, harnacher, mettre en pension. Le maréchal ferre. Une seule liste de bêtes (G.flags.ecurie). */
  ecurie() { const E = ecurieDe(), lieu = currentSettlement(), L = { id: lieu?.id, pop: lieu?.pop || 0, relais: !!lieu?.relay }, jour = Math.floor(G.time / 1440), retour = () => api.ecurie(), dit = (t) => ({ text: t, options: retour().options }), ici = E.betes.filter((b) => b.garde?.pension && b.garde.lieu === L.id), la = betesLa(), du = coutPension(E, L.id, jour);
    const marchand = dansLaCompagnie('marchandage'), achat = (p) => Math.max(1, Math.round(p * (marchand ? 0.95 : 1))), vente = (p) => Math.round(p * (marchand ? 1.05 : 1)); /* Marchandage : -5 % à l'achat, +5 % à la vente (référentiel des carrières) */
    const besoins = (b) => { const A = ANIMAUX[b.type], veut = [...(A.cavalier ? ['selle', 'bride'] : []), ...(A.emplois.includes('bat') || !A.cavalier ? ['bat'] : []), 'sacoches', 'couverture', ...(A.emplois.includes('trait') ? ['harnais'] : []), ...(A.emplois.includes('guerre') ? ['barde'] : [])]; return veut.filter((k) => !b.equip.includes(k) && !(k === 'bat' && b.equip.includes('selle')) && !((k === 'selle' || k === 'bride') && b.equip.includes('bat'))); }; /* une bête est sellée ou bâtée, pas les deux */
    return { text: la.length || ici.length ? `« ${la.length ? 'Belles bêtes. ' : ''}${ici.length ? `J'en garde ${ici.length} pour vous. ` : ''}Que vous faut-il ? »` : '« Des bêtes saines, du cuir solide, et une stalle pour celles qu’on me confie. »', options: [
      ...offreEcurie(L).map((t) => ({ label: `Acheter : ${ANIMAUX[t].nom} — ${famillesDe(t).join(', ')} (${achat(prixAnimal(t, L))} co)`, go: () => { if (E.betes.length >= REGLES_MONTURES.max) return dit('« Vous avez déjà plus de bêtes qu’une compagnie n’en mène. »'); if (!api.pay(achat(prixAnimal(t, L)))) return dit('« Revenez quand votre bourse sera plus lourde. »'); const b = acquerir(E, t, L.id + jour); CHARGE.t = -1; save(true); return dit(`« ${b.nom} est à vous. Sans ${ANIMAUX[t].cavalier ? 'selle ni bride' : 'harnais'}, vous n’en tirerez pas grand-chose. »`); } })),
      ...la.flatMap((b) => besoins(b).slice(0, 3).map((k) => ({ label: `Harnacher ${b.nom} : ${HARNACHEMENTS[k].nom} (${achat(HARNACHEMENTS[k].prix)} co)`, go: () => { if (!api.pay(achat(HARNACHEMENTS[k].prix))) return dit('« Le cuir se paie. »'); harnacher(b, k); CHARGE.t = -1; save(true); return dit(`« ${HARNACHEMENTS[k].dit} »`); } }))),
      ...(la.length ? [{ label: `Laisser ${la.length > 1 ? 'les bêtes' : 'la bête'} en pension ici (${REGLES_MONTURES.pension} co par bête et par jour)`, go: () => { laisser(E, { zone: G.zone.id, lieu: L.id }, jour, true); CHARGE.t = -1; save(true); return dit('« Elles seront nourries et pansées. Vous réglerez en les reprenant. »'); } }] : []),
      ...(ici.length ? [{ label: `Reprendre ${ici.length > 1 ? 'les bêtes' : 'la bête'} en pension (${du} co)`, go: () => { if (!api.pay(du)) return dit('« La pension se règle d’abord. »'); for (const b of ici) { b.garde = null; b.e = 100; } CHARGE.t = -1; save(true); return dit('« Reposées, étrillées. Bonne route. »'); } }] : []),
      ...la.map((b) => ({ label: `Vendre ${b.nom}, ${ANIMAUX[b.type].nom} (${vente(prixRevente(b))} co)`, go: () => { G.gold += vente(prixRevente(b)); ceder(E, b.id); CHARGE.t = -1; sfx('coin'); save(true); return dit('« Marché conclu. »'); } })),
      { label: 'Rien d’autre.', go: () => ({ text: '« Bonne route. »' }) }] }; },
  ferrer() { const la = betesLa().filter((b) => ANIMAUX[b.type].cavalier || ANIMAUX[b.type].emplois.includes('trait')), jour = Math.floor(G.time / 1440), aFaire = la.filter((b) => !(b.ferree >= jour + 5)), prix = aFaire.length * REGLES_MONTURES.ferrage.prix; if (!la.length) return { text: '« Je ne vois pas de bête à ferrer. »' }; if (!aFaire.length) return { text: '« Leurs fers sont bons. Revenez dans un mois. »' }; if (!api.pay(prix)) return { text: '« Le fer se paie. »' };
    for (const b of aFaire) b.ferree = jour + REGLES_MONTURES.ferrage.jours; save(true); return { text: `« Voilà ${aFaire.length > 1 ? 'vos bêtes ferrées' : 'votre bête ferrée'} à neuf : la route leur pèsera moins pendant un mois. »` }; },
  services() { const B = bivouacDe(), n = G.party.filter((c) => !c.mort).length, sid = currentSettlement()?.id, tour = routierDe(sid), retour = () => api.services();
    const opt = (k, plus = '') => ({ label: `${SERVICES[k].nom} (${prixService(k, n)} co)${plus}`, go: () => { const r = api.service(k); return { text: r, options: retour().options }; } });
    return { text: '« Tout se paie, mais tout est honnête : la table, le baquet, et de quoi repartir d’un bon pied. »', options: [{ label: api.foodOffer(4), go: () => { api.buyFood(4); return retour(); } }, opt('repas'), opt('bain', B.fatigue ? '' : ' — vous n’êtes pas fatigués'), opt('tournee'), opt('armes'), ...(tour && !B.cartes.includes(tour) ? [opt('routier')] : []), { label: 'Rien d’autre.', go: () => null }] }; },
  service(k) { const B = bivouacDe(), S = SERVICES[k], n = G.party.filter((c) => !c.mort).length, sid = currentSettlement()?.id; if (!S) return '« Nous ne faisons pas cela ici. »'; if (!api.pay(prixService(k, n))) return '« Revenez quand votre bourse sera plus lourde. »';
    const r = serviceAuberge(B, k, { carte: routierDe(sid), fin: (Math.floor(G.time / 1440) + 2) * 1440 }); save(true);
    if (k === 'repas') { for (const c of G.party) if (!c.mort) c.hp = Math.min(maxHp(c), c.hp + r.soin); G.ui.party?.(); return '« Voilà qui tient au corps. » La compagnie mange chaud ; chacun se sent mieux.'; }
    if (k === 'bain') return '« L’eau est chaude, le linge est sec. » La fatigue de la route s’efface.';
    if (k === 'armes') return '« Le valet s’y connaît. » Vos armes sont fourbies : le premier coup de chacun portera mieux, demain.';
    if (k === 'tournee') return rumeurAuberge(sid);
    return r.appris ? `Un vieux routier vide sa chope et vous montre son tour : la compagnie apprend « ${CARTES[routierDe(sid)].nom} ». ${CARTES[routierDe(sid)].texte}` : '« Vous en savez déjà autant que moi », dit le vieux routier.'; },
  inn(cost, type = 'chambre') { /* type : un hébergement de nuit.js (chambre, salle commune, relais, temple, grange, caserne) */
    if (!api.pay(cost)) return; const H = HEBERGEMENTS[type] || HEBERGEMENTS.chambre;
    for (const c of G.party) if (!c.mort) { c.mp = maxMp(c); c.soignePro = false; } nuitMedicale({ nourri: true, lit: H.confort >= 3, veille: true }); nuitAuberge(bivouacDe()); reposFatigue(H.repos, { nourri: true }); /* un vrai lit seulement en chambre ou au relais */ /* un lit : on s'y remet mieux qu'au bivouac, mais pas en une nuit ; la fatigue s'efface */
    G.time = (Math.floor(G.time / 1440) + 1) * 1440 + 8 * 60;
    for (const k in G.flags.dead) if (!k.startsWith('cite:') && !k.startsWith('reseau:') && !k.startsWith('donjon:') && !k.startsWith('rural-interior:') && (!DB.zones[k.split(':')[0]] || DB.zones[k.split(':')[0]].kind === 'outdoor')) delete G.flags.dead[k];
    enterZone(G.zone.id, { x: G.pos.x, z: G.pos.z, yaw: G.yaw }, true);
    log(H.confort >= 3 ? (G.party.some((c) => !c.mort && c.hp < maxHp(c)) ? 'Une nuit dans un lit. Les blessés vont mieux, sans être remis.' : 'Une nuit de repos. La compagnie est fraîche et dispose.') : `Une nuit ${type === 'grange' ? 'dans la paille' : type === 'salle_commune' ? 'sur un banc de la salle commune' : 'à l’abri'} : on a dormi, sans plus.`, 'good');
    return 'close';
  },
  heal(cost) { if (api.pay(cost)) { restore(1); let reste = 0; for (const c of G.party) if (!c.mort) { c.hemo = 0; reste += prieres(c.blessures = c.blessures || []); } log(reste ? 'Les prières du prêtre referment vos plaies. Les blessures les plus graves guériront, avec du repos.' : 'Les prières du prêtre referment vos plaies.', 'good'); G.ui.party?.(); } },
  soinsDe: (npc) => soinsDe(npc),
  travel: (zone, at) => enterZone(zone, at),
  // Impose un temps ou une saison (essais, scènes d'extension) : api.weather('neige'), api.weather(null, 'hiver'), api.weather() pour revenir au temps du pays
  // Donne ou lève l'alerte sur un lieu : api.alert('wurtbad', 180) ferme ses portes trois heures ; api.alert('wurtbad', 0) la lève
  festival: () => festNow(), nextFestival: () => { const z = G.zone, base = z && DB.zones[z.id.split('~')[0]]; return nextFestival(G.time, z?.place ? { id: z.place.id, name: z.place.name } : null, base?.role); }, day: () => G.time / 1440,
  alert: (placeId, minutes = 240) => { (G.flags.alerts = G.flags.alerts || {})[placeId] = minutes ? G.time + minutes : 0; },
  weather: (type, season) => { G.flags.weather = type || season ? { type, season } : null; },
  flou: (v) => { if (v != null) FLOU.voulu = !!v; return { voulu: FLOU.voulu, actif: FLOU.actif, disponible: FLOU.passe ? FLOU.passe.disponible : null, reglages: FLOU.reglages||reglagesFlou(FLUIDE.q,0) }; },
  detail: (q) => { const s = G.zone?.stream; if (!s?.setDetail) return null; if (q != null) s.setDetail(reglerRendu(FLUIDE,q)); return { ...s.detail(), ombres:G.zone.ombres?.stats(), horizon:G.zone.horizon?.stats(), automatique: FLUIDE.auto, ips: Math.round(1000 / FLUIDE.ms), rendu: renderer ? { appels:renderer.info.render.calls, triangles:renderer.info.render.triangles, geometries:renderer.info.memory.geometries, textures:renderer.info.memory.textures } : null }; }, // nombre = qualité fixe ; 'auto' = adaptation conservatrice
  suiteMontures: () => suiteMontures ? { nombre: suiteMontures.nombre(), places: suiteMontures.places() } : { nombre: 0, places: [] },
  rumeurDeNuit: () => rumeurAuberge(currentSettlement()?.id), /* ce qu'on entend la nuit : l'état réel des localités voisines, comme à l'auberge — ou rien */
  marche: () => etatMarche(), allure: (k) => changerAllure(k), halte: () => halte(), pauseRepas: () => pauseRepas(),
  land: () => { const z = G.zone; if (!z?.place || z.indoor) return null; const l = landUse(z.place.gx + G.pos.x, z.place.gz + G.pos.z); return l ? { nom: l.name, culture: l.crop, nature: l.kind, terroir: l.place.name } : null; }, // la parcelle où se tient le joueur
  spawn: (type, x, z) => { if (!DB.monsters[type]) return null; spawn({ id: 'essai' + G.monsters.length + '_' + Math.round(x) + '_' + Math.round(z), type, x, z }); return G.monsters[G.monsters.length - 1]; }, // pour les essais : fait paraître un monstre
  groups: () => [...GROUPS].map(([id, q]) => ({ id, faction: q.info?.faction, etat: q.info?.etat, hostiles: q.mons.filter((m) => !m.gone).length, soldats: q.men.length })), // hordes et détachements matérialisés autour du joueur
  blesser: (i, dmg) => { const r = blesser(G.party[i], dmg, 'un essai'); if (!G.party.some(alive)) wipe(); return r?.id || null; }, // (essais) inflige des dégâts à un compagnon
  etat: (id) => etatLocalite(id || G.zone?.place?.id), // conséquences visibles : état d'une localité
  raid: (id, gravite = 0.4) => { const e = economieState(); if (!e) return null; applyRaid(e, id, gravite); return etatLocalite(id); }, // (essais) frappe une localité
  journee: () => (dayPlan ? [dayPlan.i, dayPlan.steps.length] : null), // calcul de la journée en cours : étape, nombre d'étapes
  lieuxRemarquables: () => ({total:LIEUX.length,connus:lieuxConnus(G.flags).length,etudies:lieuxConnus(G.flags).filter(s=>G.flags.lieuxRemarquables[s.id].etudie).length}),
  tactique: () => ({ennemis:G.monsters.filter(m=>m.combatIntent&&!m.dying).map(m=>({id:m.id,nom:m.def.name,posture:m.combatIntent,role:tacSlots.get(m.id)?.role,commandement:tacSlots.get(m.id)?.command,but:tacSlots.get(m.id)?.but,moral:tacSlots.get(m.id)?.morale,rapport:tacSlots.get(m.id)?.ratio,x:m.x,z:m.z})),ordre:TH?.last??null,heros:TH?TH.units.map(u=>({nom:G.party[u.i].name,x:+u.x.toFixed(1),z:+u.z.toFixed(1),choisi:TH.sel.has(u.i),cible:u.target?.def?.name||null,pv:G.party[u.i].hp})):null,ecran:(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(tactical.camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},active:tactical.active,pause:tactical.paused,grille:tactical.grid?{taille:tactical.grid.n,pas:tactical.grid.step,prete:tactical.grid.ready}:null}),
  apparaitre: (type, x, z) => { spawn({ type, x, z, id: `essai:${type}:${Math.round(x)}:${Math.round(z)}:${G.monsters.length}` }); return G.monsters[G.monsters.length - 1]; }, /* pour les extensions et les essais : un monstre du bestiaire, ici */
  convoiNode: (npc) => noeudConvoi(api, npc, G, log, convoiVisible(G.zone, npc.convoi)),
  convoisProvince: () => { const e = economieState(); if (!e) return []; const sim = populationsState(), villes = new Map(e.settlements.map((t) => [t.id, t])); return e.convoys.filter((c) => c.status === 'route').map((c) => { const dest = villes.get(c.to), def = dest ? defenseLocale(sim, c.to, sectorAt(dest.x, dest.z)) : null; return ficheConvoi(c, { jour: e.day, nom: (id) => villes.get(id)?.nom || id, dest, militaire: !!def?.alerte || def?.etat === 'vigilance' }); }); }, /* chaque convoi : origine, destination, fonction, chargement, escorte, itinéraire, état */
  savoirsVoyage: () => Object.fromEntries(Object.keys(SAVOIRS_VOYAGE).map((k) => [k, G.party.filter((c) => alive(c) && SAVOIRS_VOYAGE[k](c)).map((c) => c.name)])),
  convois: () => bilanConvoisVisibles(G.zone), // convois économiques chargés à proximité
  foyers: (zid = G.zone?.id) => { const reg = dyn().lieux[zid]; return reg ? { jour: reg.jour, detresse: detresseDuLieu(zid), mesures: mesures(reg, anDe(G.time / 1440)), journal: reg.journal, domaine: reg.domaine, foyers: reg.foyers.map((F) => ({ id: F.id, nom: F.nom, rang: F.rang, metier: F.metier, membres: F.membres.map((m) => ({ pid: m.pid, prenom: m.prenom, nom: m.nom, sexe: m.sexe, age: Math.floor(anDe(G.time / 1440) - m.ne), lien: m.lien, conj: m.conj, pere: m.pere, mere: m.mere })), ...(F.eco || {}) })) } : null; }, // foyers du lieu : familles, économie, journal
  dynasties: () => { const D = dyn(); return { lieux: Object.keys(D.lieux), enRoute: D.route.map((v) => ({ foyer: v.F.nom, de: v.de, vers: v.vers, arrivee: v.arrivee, membres: v.F.membres.length })), attente: Object.fromEntries(Object.entries(D.attente).map(([k, v]) => [k, v.length])), agrege: D.agg, erreurs: verifierDynasties(D) }; },
  economie: () => economieReport(currentSettlement()?.id), // état des marchés et des convois
  guerreSouterraine: () => rapportGuerre(populationsState()?.guerreSouterraine), // contrôle hors dialogue
  /* Référentiel commun des PNJ : la fiche d'un personnage, et le bilan de tous ceux du lieu (habitants, postes, gardes, voyageurs, ouvriers ruraux, réfugiés) */
  pnjsDuLieu: () => { const z = G.zone; if (!z) return []; return [...(z.npcs || []), ...(z.travellers?.list || []).map((t) => ({ ...t, voyageur: true })), ...(z.conseqActors || []).map((a) => a.pnj).filter(Boolean), ...(z.stream?.rurauxActifs?.() || []).map((a) => a.npc).filter(Boolean)]; },
  pnj: (n) => { const F = fichePNJ(n, { zone: G.zone?.id, particulier: !!DB.npcs[n?.id], memoire: G.flags.dialogues?.npcs?.['p:' + (n?.pid || n?.id)] || null }); return F ? { ...F, defauts: defautsFiche(F) } : null; },
  bilanPNJ: () => bilanPNJ(api.pnjsDuLieu(), (n) => ({ zone: G.zone?.id, particulier: !!DB.npcs[n.id] })),
  moulinIci: () => { const z = G.zone, b = z?.cfg?.buildings?.find((q) => q.mill); return b && z.place ? moulinEn(z.place.gx + b.x, z.place.gz + b.z) : null; }, /* la nature réelle du moulin du lieu (règle commune, moulins.js) */
  installations: () => { const I = installations({ camps: tousLesCamps(), groupes: groupsNear(0, 0, 1e9, G.time) }), places = new Set(I.filter((x) => x.type === 'camp').map((x) => x.ref.id)); const L = G.flags.bivouac?.lieu; if (L && L.gx != null) I.push({ id: 'bivouac:compagnie', source: 'installation', type: 'bivouac', sousType: 'compagnie', famille: 'militaire', nom: 'Dernier bivouac de la compagnie', gx: L.gx, gz: L.gz, r: 8, permanent: false, faction: 'compagnie', effectif: G.party.filter((c) => !c.mort).length, etat: Math.floor(G.time / 1440) - L.jour <= 1 ? 'actif' : 'abandonné', jour: L.jour, ref: L }); I.sansEmplacement = (populationsState()?.spots || []).filter((p) => p.kind === 'camp' && p.pop > 0 && !places.has(p.id)).map((p) => ({ id: p.id, faction: p.faction, effectif: p.pop })); return I; }, /* campements (permanents) et bivouacs, colonnes, patrouilles (temporaires) */
  territoire: () => bilanTerritoire(), lieuDuTerritoire: (id) => { const r = lieuDuRegistre(id); if (r) reliefDe(r, (x, z) => landHeight(x, z, placesNear(x, z, 900))); return r ? { ...r, ref: undefined, etat: etatLieu(r, { province: populationsState(), alerte: (gx, gz) => sectorAt(gx, gz)?.alert ?? 0 }), connu: lieuConnuDuJoueur(r, G.flags) } : null; },
  effectifs: () => ({ bilan: bilanEffectifs({ province: populationsState(), dynasties: G.flags.dyn, localites: DB.province.list }), defauts: verifierEffectifs({ province: populationsState(), dynasties: G.flags.dyn }), habitants: rapprocherHabitants({ localites: DB.province.list, economie: economieState(), dynasties: G.flags.dyn, echelle: SCALE, visibles: G.zone?.npcs && G.flags.dyn?.lieux?.[G.zone.id] ? { lieu: G.zone.id, nommes: G.zone.npcs.filter((n) => n.membre && !n.inside).length, dehors: G.zone.npcs.filter((n) => !n.inside).length, echantillon: (G.flags.dyn.lieux[G.zone.id].foyers || []).reduce((a, f) => a + (f.membres || []).length, 0) } : null }) }), /* contrôle : qui compte quoi, et les doubles comptes */
  sauvegardes: () => ({ partie: G.flags.sauvegarde || null, province: populationsState()?.sauvegarde || null, lue: preparerSauvegardes.rapport || null, provinceLue: updatePopulations.source || null }), /* contrôle : marques et provenance */
  populations: () => (G.zone?.place ? provinceReport(G.zone.place.gx + G.pos.x, G.zone.place.gz + G.pos.z) : provinceReport()), // état des populations : factions, hardes, menace du secteur
  mountains: (r = 6000) => (G.zone?.place ? mountainFeatures(G.zone.place.gx + G.pos.x, G.zone.place.gz + G.pos.z, r) : []), // sommets et cols nommés autour du joueur
  here: () => currentSettlement(),
  seasonDialogue: () => seasonOf(G.time),
  weatherDialogue: () => weatherNow()?.label || null,
  /* météo, service commun : ici (surface ou sous terre), ou n'importe où et n'importe quand dans le monde */
  meteo: () => weatherNow() || airSouterrain(), meteoA, effetsMeteo, risquesMeteo: () => { const L = lieuMeteo(); return risquesDuLieu(G.time, L.gx, L.gz, { ...L.o, biome: G.zone.cfg.biome }); },
  boat: { lines: () => (currentSettlement() ? boatLines(currentSettlement()) : []), take: (id) => (boatTo(id) ? 'close' : undefined) }, produce: (s) => produceOf(s),
  coach: { lines: () => (currentSettlement() ? coachLines(currentSettlement()) : []), take: (id) => (coachTo(id) ? 'close' : undefined) },
  province: { nearest, gamePop, distKm, journey, settlement },
};
// En chemin : créatures des terres sauvages, et changement d'ancre à l'approche d'un autre lieu
let roamT = 0;
function roam(dt) {
  const z = G.zone;
  for (const sp of z.stream.takeSpawns()) if (!G.flags.dead[sp.id] && DB.monsters[sp.type] && G.monsters.length < 34) { spawn(sp); G.monsters[G.monsters.length - 1].wild = true; G.monsters[G.monsters.length - 1].spot = sp.spot; }
  // campements et bivouacs des parcelles qui viennent d'être construites : on peut les reconnaître, et incendier un campement vidé
  for (const s of z.stream.takeSites?.() || []) { const old = z.interactables.findIndex((it) => it.site === s.id); if (old >= 0) z.interactables.splice(old, 1);
    z.interactables.push({ kind: 'camp', site: s.id, faction: s.faction, group: s.kind, ruin: s.ruin, x: s.gx - z.place.gx + 1.2, z: s.gz - z.place.gz + 1.2, r: 4.5, label: s.ruin ? 'Fouiller les restes du campement' : s.kind === 'camp' ? (s.faction === 'empire' ? 'Camp impérial' : 'Incendier le campement') : s.faction === 'empire' ? "Bivouac d'un détachement impérial" : 'Bivouac de la horde' }); }
  roamT += dt; if (roamT < 1) return; roamT = 0;
  if (z.place) { explorer(G.flags, z.place.gx + G.pos.x, z.place.gz + G.pos.z); voirEnseignes(G.flags, z.place, G.pos.x, G.pos.z); } // le terrain parcouru se dévoile ; une enseigne vue de près est notée
  const actifs=z.stream.remarquablesActifs?.()||[];
  for(let i=z.interactables.length-1;i>=0;i--)if(z.interactables[i].kind==='rural'||z.interactables[i].kind==='rural-enter'||z.interactables[i].kind==='remarquable'||z.interactables[i].kind==='descente'||z.interactables[i].grange)z.interactables.splice(i,1);
  for (const b of z.stream.grangesActives?.() || []) z.interactables.push({ kind: 'abri', grange: true, type: b.open ? 'abri' : 'grange', key: b.gx + ':' + b.gz, w: b.open ? 3 : 4, d: b.open ? 2 : 3, x: b.x, z: b.z, r: 2.6, label: b.open ? "Entrer dans l'abri" : 'Entrer dans la grange' }); // granges et abris des champs : on y entre
  for(const a of z.stream.rurauxActifs?.()||[]){
    const s=siteRural(a.id);if(!s)continue;const sim=populationsState(),r=ruralRecord(sim,s.id),parent=settlement(s.parent),day=Math.floor(G.time/1440),h=horaireRural(s,G.time,r,parent,sim?.economie?.settlements?.find(t=>t.id===s.parent));
    const d=Math.hypot(a.x-G.pos.x,a.z-G.pos.z);if(d<55){if(decouvrirRural(G.flags,s.id,day))log("Site rural découvert : "+s.name,"good");const obs=G.flags.rurauxObserves??={};if(obs[s.id]?.etat!==etatRural(r)&&r?.damage>=.4)log(s.name+' : '+etatRural(r),'bad');obs[s.id]={etat:etatRural(r),jour:day};}
    a.applyDamage?.(r?.damage||0);a.actor.obj.visible=h.outside;
    if(h.outside){const progress=h.phase==='trajet'?Math.max(0,Math.min(1,h.progress)):1,px=(s.rx-z.place.gx)*(1-progress)+a.x*progress,pz=(s.rz-z.place.gz)*(1-progress)+a.z*progress;a.actor.obj.position.set(px,z.heightAt(px,pz),pz);a.actor.pose(h.phase==='trajet'?'walk':'idle');a.actor.activite(h.geste||'repos');a.actor.update(1);z.interactables.push({kind:'rural',x:px,z:pz,r:3.3,npc:a.npc,id:s.id,label:'Parler : '+a.npc.name+' ('+a.npc.title+')'});}
    for(const door of a.doors||[])z.interactables.push({kind:'rural-enter',id:s.id,door:door.door,x:door.x,z:door.z,r:3,label:door.label});
  }
  // Représentants au marché de leur lieu de rattachement, jamais ajoutés au registre des foyers.
  const marketActors=z.ruralMarketActors??=new Map(),sim=populationsState(),market=sim?.economie?.settlements?.find(t=>t.id===z.place.id),hour=(G.time%1440)/60;
  const visitMarket=Math.hypot(G.pos.x,G.pos.z)<180&&hour>=7&&hour<17;
  const visiteurs=visitMarket?SITES_RURAUX.filter(s=>s.parent===z.place.id).map(s=>({s,h:horaireRural(s,G.time,ruralRecord(sim,s.id),z.place,market)})).filter(a=>['marche','refuge'].includes(a.h.phase)).slice(0,6):[];
  const wanted=new Set(visiteurs.map(a=>a.s.id));
  for(const [id,a] of marketActors)if(!wanted.has(id)){z.group.remove(a.actor.obj);marketActors.delete(id)}
  for(const {s,h} of visiteurs){let a=marketActors.get(s.id);if(!a){let pos=null;for(let j=0;j<20;j++){const angle=(j+marketActors.size*3)*2.39996,rr=10+Math.floor(j/5)*5,x=Math.cos(angle)*rr,zz=Math.sin(angle)*rr;if(!blocked(x,zz,.6)&&![...marketActors.values()].some(a=>Math.hypot(a.x-x,a.z-zz)<2)){pos={x,z:zz};break}}if(!pos)continue;const npc=pnjRural(s),spec=apparenceRurale(npc.id,npc.sexe,32,{metier:npc.metier,aisance:1}),actor=createActor({kind:'perso',spec},1.76,npc.id);actor.obj.position.set(pos.x,z.heightAt(pos.x,pos.z),pos.z);actor.activite('repos');z.group.add(actor.obj);a={...pos,npc,actor};marketActors.set(s.id,a)}a.actor.update(1);z.interactables.push({kind:'rural',id:s.id,npc:a.npc,x:a.x,z:a.z,r:3.3,label:'Parler : '+a.npc.name+' ('+(h.phase==='refuge'?'réfugié':a.npc.title)+')',market:true});}
  const vus=new Set();
  for(const a of actifs){const s=lieuRemarquable(a.id);if(!s)continue;
    const d=Math.hypot(s.gx-z.place.gx-G.pos.x,s.gz-z.place.gz-G.pos.z);
    const jourD=Math.floor(G.time/1440),vu=!G.flags.lieuxRemarquables?.[s.id]&&(d<rayonDecouverte(G.party)?{}:reperer(G.party,s,d,jourD)); // un bon œil voit plus loin (talents de pistage)
    const known=!!vu&&decouvrirLieu(G.flags,s.id,jourD);
    if(known){log(vu.qui?vu.qui+' repère au loin : '+s.name+'.':'Lieu découvert : '+s.name,'good');}
    z.interactables.push({kind:'remarquable',id:s.id,x:a.x,z:a.z,r:4.2,label:G.flags.lieuxRemarquables?.[s.id]?.etudie?'Relire la borne':'Examiner '+infoLieu(s).nom});
    const dj=descriptionSouterrain(s,G.flags.donjons?.[s.id]);if(dj){const [ex,ez]=a.entree?[a.entree.x,a.entree.z]:descente(z,s.id,a.x,a.z);if(!a.entree)vus.add(s.id);z.interactables.push({kind:'descente',id:s.id,x:ex,z:ez,r:3,label:(a.entree?'Franchir le portail : ':'Descendre : ')+dj.nom})} // une entrée s'ouvre sous certains lieux
  }
  if(z.descentes)for(const [id,o] of z.descentes)if(!vus.has(id)){z.group.remove(o.mesh);z.descentes.delete(id)}
  for (const m of G.monsters) if (m.wild && m.state !== 'chase' && distTo(m) > 340) { scene.remove(m.sprite); m.gone = true; }
  G.monsters = G.monsters.filter((m) => !m.gone);
  const gx = z.place.gx + G.pos.x, gz = z.place.gz + G.pos.z, np = nearestPlace(gx, gz);
  if (np && np.s !== z.place && np.d + 150 < Math.hypot(G.pos.x, G.pos.z) && !G.monsters.some((m) => m.state === 'chase' && !m.dying)) {
    const pitch = G.pitch;
    enterZone(zoneOf(np.s), { x: gx - np.s.gx, z: gz - np.s.gz, yaw: G.yaw }, true);
    G.pitch = pitch;
  }
}
// La localité où se trouve la compagnie (y compris dans un intérieur ou un donjon qui en dépend)
// --------------------------------------------------------------------------- Foyers, dynasties, démographie
// Trois niveaux. Individuel : les habitants du lieu où l'on est (journées, dialogues). Foyers : les lieux connus, dont le
// registre (G.flags.dyn) vit chaque jour — économie, mariages, naissances, décès, héritages, départs — que le joueur y
// soit ou non. Agrégé : toute la province, une fois par mois — population, part de misère, natalité, mortalité,
// migrations — d'après les conditions réelles de chaque localité. Rien n'est écrit dans la simulation provinciale.
let dynVerifie = null; /* une fois par partie chargée : le registre relu est contrôlé et, au besoin, réparé */
const dyn = () => { const D = (G.flags.dyn ??= creerDynasties()); if (dynVerifie !== D) { dynVerifie = D; for (const zid in D.lieux) relier(D.lieux[zid]); if (verifierDynasties(D).length) { const n = reparer(D), reste = verifierDynasties(D); console.warn(`Registre des habitants : ${n} correction(s) à la lecture` + (reste.length ? ` ; ${reste.length} incohérence(s) restante(s)` : '')); } } return D; };
const zidDe = (sid) => { const s = settlement(sid); return s ? zoneOf(s) : 'bourg:' + sid; };
function conditionsDe(sid) { const e = economieState(), t = e?.settlements.find((q) => q.id === sid); if (!t) return null;
  const voisins = e.settlements.filter((q) => q !== t).map((q) => ({ q, d: Math.hypot(q.x - t.x, q.z - t.z) })).sort((a, b) => a.d - b.d).slice(0, 6).map(({ q, d }) => ({ id: q.id, zid: zidDe(q.id), nom: q.nom, couverture: q.foodCoverage, prixPain: q.prix.pain, km: d / 1000 }));
  return { t, L: { prix: t.prix, couverture: t.foodCoverage, degats: t.damage, saison: seasonOf(G.time) }, voisins }; }
const foyersDe = (zid) => dyn().lieux[zid]?.foyers || [];
// Le registre d'un lieu : créé une seule fois, à partir des foyers générés ; ensuite c'est lui qui fait foi.
function registreDe(zid, z) { const D = dyn(); let reg = D.lieux[zid]; if (reg) return reg; const base = z.npcsGeneres || z.npcs.filter((n) => n.membre && !n.dyn); if (!base.length) return null;
  z.npcsGeneres = base; const gen = [...new Set(base.map((n) => n.foyer))], an = anDe(G.time / 1440), jour = Math.floor(G.time / 1440), posDe = new Map(); for (const n of base) if (!posDe.has(n.foyer)) posDe.set(n.foyer, { x: n.x, z: n.z });
  for (const F of gen) delete F.eco; reg = creerRegistre(D, zid, gen, an, { etats: G.flags.foyersEco?.[zid]?.f || {}, pos: (F) => posDe.get(F), races: !G.flags.foyersEco?.[zid] }); /* un lieu déjà connu d'une ancienne partie garde ses habitants tels qu'on les y a vus */ reg.sid = z.settlement || z.place; doter(reg, an); if (G.flags.foyersEco) delete G.flags.foyersEco[zid];
  // ce qui existait déjà pour ces habitants les suit sous leur identité permanente : la mémoire des conversations
  const mem = stateOf(G.flags).npcs, parCle = new Map(reg.foyers.flatMap((F) => F.membres.map((m) => [m.cle, m]))); for (const n of base) { const m = parCle.get(n.membre.cle); if (m && mem['p:' + n.id]) { mem['p:' + m.pid] = mem['p:' + n.id]; delete mem['p:' + n.id]; } }
  // un lieu qui souffrait avant qu'on y vienne : ses foyers ont vécu cette disette (au plus 120 jours, aux conditions du jour)
  const C = conditionsDe(reg.sid), dur = Math.min(120, C?.t.shortageDays || 0); if (C) for (let k = dur; k > 0; k--) jourDuLieu(D, reg, jour - k, anDe(jour - k), C.L, []);
  reg.jour = jour; accueillirAttente(D, zid, jour); return reg; }
// Les habitants du lieu, tels que le registre les donne aujourd'hui (les autres personnages du lieu sont gardés)
function peuplerDepuisRegistre(z, reg) { relier(reg); const out = z.npcs.filter((n) => !n.membre && !/:o:/.test(String(n.id))); /* ni les habitants ni les titulaires déjà posés : ils sont remis ci-dessous, une seule fois */
  for (const F of reg.foyers) F.membres.forEach((m, i) => { const d = (i - (F.membres.length - 1) / 2) * 1.1, p = F.pos || { x: 0, z: 6 }; out.push({ id: m.pid, role: 'villager', home: true, dyn: true, x: p.x + d, z: p.z + (p.chez ? 2.2 : 0), face: faceDe(m.pid), membre: m, foyer: F }); });
  /* les fonctions publiques du lieu (bailli, greffier, percepteur, novice, fossoyeur…) : à leur poste aux heures ouvrables */
  const s = settlement(reg.sid); for (const o of fonctionsPubliques({ zid: reg.zid, pop: s ? gamePop(s) : 0, temple: (z.buildings || []).some((b) => b.kind === 'temple' || b.use === 'temple'), plaza: z.plaza })) out.push({ ...o, face: faceDe(o.id) });
  z.npcs = out; }
function avancerLieu(zid, jour, max) { const D = dyn(), reg = D.lieux[zid], C = reg && conditionsDe(reg.sid); if (!C) return; relier(reg); const d0 = reg.jour == null ? jour - 1 : reg.jour, n = Math.min(max, jour - d0);
  for (let k = 1; k <= n; k++) { const j = jour - n + k; jourDuLieu(D, reg, j, anDe(j), C.L, C.voisins); } reg.jour = jour; }
function jourFoyers(jour) { const D = dyn(), e = economieState(); for (const zid of Object.keys(D.lieux)) avancerLieu(zid, jour, 3);
  const cov = (zid) => e?.settlements.find((q) => zidDe(q.id) === zid), peril = e?.edges?.length ? Math.min(1, e.edges.reduce((s, x) => s + x.risk + x.manualRisk, 0) / e.edges.length * 2) : 0;
  for (const f of jourDeRoute(D, jour, anDe(jour), { risque: () => peril, mieux: (v) => { const t = cov(v.vers); if (!t || t.foodCoverage >= 0.9) return null; const C = conditionsDe(t.id), o = C?.voisins.filter((q) => q.couverture >= 0.97).sort((a, b) => a.km - b.km)[0]; return o ? { zid: o.zid, nom: o.nom, km: o.km } : null; } })) (D.nouvelles ??= []).push(f);
  if (D.nouvelles?.length > 40) D.nouvelles.splice(0, D.nouvelles.length - 40);
  if (e && jour % 30 === 0) { moisAgrege(D, e.settlements.map((t) => ({ id: t.id, pop: t.pop, couverture: t.foodCoverage, degats: t.damage, x: t.x, z: t.z, connu: D.lieux[zidDe(t.id)] })), jour); appliquerDemographie(e, D.agg); } } /* les effectifs agrégés reviennent à l'économie : bouches et bras réels */
// À l'entrée dans un lieu : son registre (créé au besoin), les jours manqués (120 au plus, aux conditions du jour), ses habitants
function preparerFoyers(zid) { const z = resolveZone(zid); if (!z?.npcs) return; const reg = registreDe(zid, z); if (!reg) return; avancerLieu(zid, Math.floor(G.time / 1440), 120); accueillirAttente(dyn(), zid, Math.floor(G.time / 1440)); peuplerDepuisRegistre(z, reg); }
export function detresseDuLieu(zid = G.zone?.id) { const L = foyersDe(zid).filter((F) => F.eco); return L.length ? detresse(L, Object.fromEntries(L.map((F) => [F.id, F.eco]))) : 0; }

export function currentSettlement() {
  const cfg = G.zone && (DB.zones[G.zone.id.split('~')[0]] || G.zone.cfg);
  return cfg ? settlement(cfg.settlement || cfg.place) : null;
}
// Voyage par la carte vers une localité à portée d'étape
export function travelTo(id) {
  const from = currentSettlement(), to = settlement(id);
  if (!from || !to || from === to) return false;
  if (G.zone.indoor) { log('Sortez d\'abord à l\'air libre pour prendre la route.', 'bad'); return false; }
  if (G.monsters.some((m) => !m.dying && m.state === 'chase')) { log('Impossible de partir : des ennemis vous poursuivent.', 'bad'); return false; }
  const j = journey(from, to);
  if (!G.flags.visited?.[to.id]) { log(`Vous ne connaissez pas encore ${to.name} : il faut s'y rendre à pied une première fois.`, 'bad'); return false; }
  if (j.km > REACH_KM) { log(`${to.name} est trop loin pour une seule étape.`, 'bad'); return false; }
  const eaten = Math.min(G.food, j.rations); G.food -= eaten; G.time += j.minutes;
  if (eaten < j.rations) for (const c of G.party) if (alive(c)) c.hp = Math.max(1, Math.round(c.hp * 0.7));
  G.paused = false;
  enterZone(zoneOf(to));
  log(`Vous arrivez à ${to.name} après ${Math.round(j.km)} km de route (${j.days} jour${j.days > 1 ? 's' : ''}${eaten ? `, ${eaten} ration${eaten > 1 ? 's' : ''}` : ''}).`, 'good');
  if (eaten < j.rations) log('Les vivres ont manqué en chemin : la compagnie arrive affaiblie.', 'bad');
  return true;
}
// Diligence : d'une ville à une autre par la grande route, contre des couronnes
// Voyage en diligence. On attend l'heure de passage, puis on fait réellement la route, à trois fois le pas (COACH.speed) :
// le pays défile, on s'arrête aux relais pour changer les chevaux (on peut y descendre), et l'horloge avance de la
// durée du trajet. G.ride : { line, pts (mètres absolus), cum, d (distance parcourue), stops, pause, rate }.
export function coachTo(id) {
  const from = currentSettlement(), line = from && coachLines(from).find((l) => l.to.id === id);
  if (!line || !line.departs.length) return false;
  if (!api.pay(line.price)) return false;
  const hour = hourOf(), dep = line.departs.find((d) => d > hour + 0.02), wait = Math.round(((dep ?? line.departs[0] + 24) - hour) * 60);
  G.time += wait; G.paused = false; G.ui.closePanel?.();
  const pts = coachPath(line), cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const len = cum[cum.length - 1], near = (p) => { let b = 0, bd = 1e12; pts.forEach((q, k) => { const d = (q[0] - p.gx) ** 2 + (q[1] - p.gz) ** 2; if (d < bd) { bd = d; b = k; } }); return cum[b]; };
  if (G.zone.id !== zoneOf(from)) enterZone(zoneOf(from), null, true);
  G.ride = { line, pts, cum, len, d: 0, k: 0, pause: 0, stops: line.relayPlaces.map((p) => ({ place: p, d: near(p) })).sort((a, b) => a.d - b.d), rate: line.minutes / Math.max(1, len / COACH.speed) };
  const hm = (h) => `${Math.floor(h % 24)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
  log(`${wait > 5 ? `Après ${wait >= 60 ? Math.floor(wait / 60) + ' h ' : ''}${wait % 60} min d'attente, la` : 'La'} diligence de ${hm(dep ?? line.departs[0])} s'ébranle vers ${line.to.name} : ${Math.round(line.km)} km${line.relays ? `, ${line.relays} relais` : ''}.`, 'good');
  return true;
}
// Voyage en bateau : même principe que la diligence, au fil de la rivière ; on descend le courant plus vite qu'on ne le remonte
export function boatTo(id) {
  const from = currentSettlement(), line = from && boatLines(from).find((l) => l.to.id === id);
  if (!line) return false;
  if (hourOf() < 5.5 || hourOf() > 19) { log('« On ne navigue pas de nuit. Revenez au lever du jour. »', 'bad'); return false; }
  if (!api.pay(line.price)) return false;
  G.paused = false; G.ui.closePanel?.();
  const pts = boatPath(line), cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const len = cum[cum.length - 1], sp = line.down ? BOAT.speedDown : BOAT.speedUp;
  if (G.zone.id !== zoneOf(from)) enterZone(zoneOf(from), null, true);
  G.ride = { line, boat: true, speed: sp, pts, cum, len, d: 0, k: 0, pause: 0, stops: [], rate: line.minutes / Math.max(1, len / sp) };
  log(`La barque quitte le quai et ${line.down ? 'descend' : 'remonte'} ${line.river} vers ${line.to.name} : ${Math.round(line.km)} km.`, 'good');
  return true;
}
function boatModel() { const grp = new THREE.Group(), m = (c) => new THREE.MeshLambertMaterial({ color: c }), bx = (w, h, d, x, y, z, mt) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); o.position.set(x, y, z); grp.add(o); return o; };
  const wood = m(0x5a4630), dark = m(0x3a2c20);
  bx(1.9, 0.2, 6.5, 0, 0.1, -1.2, wood); for (const sx of [-0.95, 0.95]) bx(0.14, 0.6, 6.5, sx, 0.4, -1.2, dark); bx(1.9, 0.6, 0.14, 0, 0.4, -4.45, dark); bx(1.8, 0.1, 0.45, 0, 0.45, -2.6, wood); bx(0.1, 0.1, 3.2, 1.3, 0.7, -1.4, dark); // coque, bordés, proue, banc, rame
  return grp; }
let coachObj = null, boatObj = null;
function coachModel() { // la voiture vue depuis le siège : croupes des chevaux, timon, rebord de la caisse
  const grp = new THREE.Group(), m = (c) => new THREE.MeshLambertMaterial({ color: c }), bx = (w, h, d, x, y, z, mt) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); o.position.set(x, y, z); grp.add(o); return o; };
  const wood = m(0x4a3524), dark = m(0x2a2018);
  bx(1.9, 0.5, 0.9, 0, 0.75, 0.2, wood); bx(2.0, 0.12, 1.2, 0, 1.02, 0.1, dark); bx(0.12, 0.12, 3.6, 0, 0.7, -2.2, wood); // siège, garde-boue, timon
  for (const sx of [-0.55, 0.55]) { const hc = sx < 0 ? 0x5a3c26 : 0x2e2622; bx(0.6, 0.75, 1.9, sx, 1.05, -3.0, m(hc)); bx(0.34, 0.8, 0.5, sx, 1.6, -3.95, m(hc)); bx(0.3, 0.34, 0.6, sx, 1.95, -4.25, m(hc)); for (const lz of [-2.3, -3.7]) for (const lx of [-0.18, 0.18]) bx(0.14, 0.75, 0.14, sx + lx, 0.35, lz, m(hc)); }
  return grp;
}
function updateRide(dt) {
  const R = G.ride, z = G.zone;
  if (!coachObj) { coachObj = coachModel(); scene.add(coachObj); boatObj = boatModel(); scene.add(boatObj); }
  const veh = R.boat ? boatObj : coachObj; coachObj.visible = !R.boat; boatObj.visible = !!R.boat;
  if (R.pause > 0) { R.pause -= dt; if (R.pause <= 0) log('Les chevaux frais sont attelés : la diligence repart.', 'dim'); }
  else {
    R.d = Math.min(R.len, R.d + (R.speed || COACH.speed) * dt); G.time += dt * R.rate; for (const c of G.party) if (!c.mort) reposer(fatigueDe(c), R.boat ? 'bateau' : 'diligence', { heures: dt * R.rate / 60 }); MARCHE.temps = G.time; /* en voiture ou en bateau, on se repose à demi */
    const st = R.stops[0]; if (st && R.d >= st.d) { R.stops.shift(); R.pause = 6; R.at = st.place; log(`Relais de ${st.place.name} : on change les chevaux. Appuyez sur E pour descendre ici.`, 'good'); }
  }
  while (R.k < R.cum.length - 2 && R.cum[R.k + 1] < R.d) R.k++;
  const a = R.pts[R.k], b = R.pts[R.k + 1], t = (R.d - R.cum[R.k]) / Math.max(0.01, R.cum[R.k + 1] - R.cum[R.k]), gx = a[0] + (b[0] - a[0]) * t, gz = a[1] + (b[1] - a[1]) * t;
  if (z.place) { G.pos.x = gx - z.place.gx; G.pos.z = gz - z.place.gz; }
  const dir = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); let dy = dir - (R.yaw ?? dir); dy = Math.atan2(Math.sin(dy), Math.cos(dy)); R.yaw = (R.yaw ?? dir) + dy * Math.min(1, dt * 2.5);
  const turn = R.yaw - (R.prevYaw ?? R.yaw); R.prevYaw = R.yaw; G.yaw += turn; // le regard suit les virages, mais on tourne la tête librement
  const y = R.boat ? WATER_Y - 0.1 : z.heightAt(G.pos.x, G.pos.z); G.y = y + (R.boat ? -0.55 : 1.15);
  veh.position.set(G.pos.x, y + (R.boat ? 0 : 0.35), G.pos.z); veh.rotation.y = R.yaw;
  if (R.d >= R.len) { const to = R.line.to, boat = R.boat; endRide(); const q = boat ? resolveZone(zoneOf(to))?.quay : null; enterZone(zoneOf(to), q ? { x: q.x + q.nx * 2.5, z: q.z + q.nz * 2.5, yaw: Math.atan2(q.nx, q.nz) } : undefined); log(boat ? `La barque accoste au quai de ${to.name} après ${Math.round(R.line.km)} km de rivière.` : `La diligence vous dépose à ${to.name} après ${Math.round(R.line.km)} km de route.`, 'good'); }
}
function endRide() { G.ride = null; if (coachObj) { coachObj.visible = false; boatObj.visible = false; } }
const hook = (ev, ...a) => { for (const h of DB.hooks) try { h[ev]?.(api, ...a); } catch (e) { console.error(e); } };
function restore(k) { for (const c of G.party) { if (c.mort) continue; c.hp = Math.max(c.hp, Math.ceil(maxHp(c) * k)); c.mp = Math.max(c.mp, Math.ceil(maxMp(c) * k)); } }

// L'expérience est un capital à investir (caractéristiques, professions, talents) : elle ne donne plus rien d'elle-même
export function giveXp(n) { for (const c of G.party) { if (!alive(c)) continue; c.xp += n; gagner(c, n); } }
// Soigner : rend des Blessures, arrête une hémorragie, et relève un compagnon tombé (mais pas un mort)
function soigner(c, n) { if (c.mort) return 0; const was = c.hp; c.hp = Math.min(maxHp(c), Math.max(0, c.hp) + n); if (c.hemo) { c.hemo = 0; log(`L'hémorragie de ${c.name} est arrêtée.`, 'good'); } return c.hp - was; }
// Un héros encaisse des dégâts. Tomber à zéro Blessure ne tue pas d'office : on tire une blessure critique, dont la
// gravité dépend des dégâts en trop et des blessures déjà portées. La mort se rachète par un point de Destin.
function blesser(ch, dmg, par) { ch.hp -= dmg; if (dmg > 0) ch.soigne = false; /* une nouvelle plaie : on pourra de nouveau le panser */ if (ch.hp > 0) return null; const exces = -ch.hp, gr = gravite(rand(1, 100), exces, (ch.blessures = ch.blessures || []).length);
  let mortelle = !!gr.mortelle, sauve = false; if (mortelle && ch.destin > 0) { ch.destin--; mortelle = false; sauve = true; }
  ch.blessures.push({ g: gr.id, nom: gr.nom, malus: gr.malus, repos: gr.repos }); ch.hp = gr.debout ? 1 : 0;
  if (mortelle) { ch.mort = true; ch.hp = 0; log(`${ch.name} est tué par ${par}.`, 'bad'); }
  else if (sauve) log(`${ch.name} aurait dû mourir : le Destin en décide autrement (il lui reste ${ch.destin} point${ch.destin > 1 ? 's' : ''} de Destin). Il gît, inconscient.`, 'bad');
  else { if (gr.hemorragie) ch.hemo = gr.hemorragie; log(`${gr.nom} pour ${ch.name} : ${gr.texte}${gr.debout ? '' : ' ; il est hors de combat'}${gr.hemorragie ? '. Il faut le soigner vite' : ''}.`, 'bad'); }
  return gr; }
// Une hémorragie non soignée finit mal
function updateWounds(dt) { for (const c of G.party) { if (!(c.hemo > 0) || c.mort) continue; c.hemo -= dt; if (c.hemo > 0) continue; c.hemo = 0;
    if (c.destin > 0) { c.destin--; log(`${c.name} cesse de saigner, par miracle (Destin : ${c.destin}).`, 'bad'); } else { c.mort = true; c.hp = 0; log(`${c.name} meurt de ses blessures.`, 'bad'); if (!G.party.some(alive)) wipe(); } } }
// --------------------------------------------------------------------------- Médecine
// Le soigneur d'un compagnon : son Intelligence et ses talents de médecine ; la prêtresse est formée aux soins.
const soigneur = (c) => soigneurDe(stat(c, 'Int'), progressionDe(c).learnedTalentIds || [], c.cls === 'pretresse');
const cibleSoins = (c, soiMeme) => { const s = soigneur(c); return s.competence + (s.forme ? 0 : REGLES_MEDECINE.nonForme) + s.bonus + (soiMeme ? REGLES_MEDECINE.soiMeme : 0) + s.plus * 20; };
const meilleurSoigneur = (patient) => G.party.filter((c) => alive(c)).map((c) => [cibleSoins(c, c === patient), c]).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
export const etatBlesse = (c) => etatDe(c.hp, maxHp(c), c.blessures || []);
// Panser un compagnon : un test du meilleur soigneur de la compagnie. Une fois par plaie : ensuite, il faut du repos.
function panserUn(p, qui, gratuit) { const s = soigneur(qui), i = G.bag.indexOf('pansement'), r = testSoins({ ...s, pansement: i >= 0, soiMeme: qui === p }, rand(1, 100)); if (i >= 0) G.bag.splice(i, 1); p.soigne = true; if (!gratuit) G.time += REGLES_MEDECINE.minutes;
  if (r.reussi) { const was = p.hp; p.hp = Math.min(maxHp(p), Math.max(0, p.hp) + r.rend); if (p.hemo) { p.hemo = 0; log(`${qui.name} arrête l'hémorragie de ${p.name}.`, 'good'); } log(`${qui.name} panse ${qui === p ? 'ses propres plaies' : p.name} (${r.cible} % de chances) : ${p.hp - was} Blessure${p.hp - was > 1 ? 's' : ''} rendue${p.hp - was > 1 ? 's' : ''}.`, 'good'); }
  else { if (r.maladresse) p.hp = Math.max(p.hp > 0 ? 1 : 0, p.hp - 1); log(`${qui.name} ${r.maladresse ? 's’y prend mal et aggrave les plaies de' : 'ne parvient pas à soigner'} ${qui === p ? 'lui-même' : p.name} (${r.cible} % de chances)${i < 0 ? ', faute de pansements' : ''}.`, 'bad'); } return r; }
export function premiersSoins(ci) { const p = G.party[ci]; if (!p || p.mort) return; if (G.monsters.some((m) => !m.dying && !m.def.prey && (m.state === 'chase' || distTo(m) < 24))) return log('Impossible de soigner : des ennemis rôdent.', 'bad');
  if (p.hp >= maxHp(p) && !p.hemo) return log(`${p.name} n'a pas besoin de soins.`, 'dim'); if (p.soigne && !p.hemo) return log(`${p.name} est déjà pansé : il lui faut du repos, ou quelqu'un du métier.`, 'dim'); const qui = meilleurSoigneur(p); if (!qui) return log("Personne n'est en état de soigner.", 'bad'); panserUn(p, qui); G.ui.party?.(); save(true); }
// Une nuit pour toute la compagnie : Blessures rendues selon l'état de chacun, blessures critiques selon qu'elles sont soignées
function nuitMedicale({ nourri, lit = false, veille = false, plus = 0 }) { for (const c of G.party) { if (c.mort) continue; c.blessures = c.blessures || []; c.hemo = 0; const etat = etatBlesse(c), n = recuperation(etat, { nourri, lit, veille }) + (etat === 'indemne' ? 0 : plus); c.hp = Math.min(maxHp(c), Math.max(0, c.hp) + Math.max(0, n));
    const n0 = c.blessures.length, r = nuitBlessures(c.blessures, { lit, soigne: veille }); if (r.gueries) log(`${c.name} se remet d'une blessure${r.restent ? ' ; il en garde ' + r.restent : ''}.`, 'good'); if (r.bloquees) log(`${c.name} porte ${r.bloquees > 1 ? 'des blessures qui ne guériront' : 'une blessure qui ne guérira'} pas seule${r.bloquees > 1 ? 's' : ''} : il faut un chirurgien, ou un prêtre.`, 'bad'); if (etat === 'grave' && !n && n0 === c.blessures.length) log(`${c.name} est gravement blessé : sans soins${nourri ? '' : ' ni vivres'}, la nuit ne lui rend rien.`, 'bad'); } }
// Ce que propose celui qui soigne en ville (rebouteux, sage-femme, herboriste, apothicaire, chirurgien) : panser, opérer, vendre
function soinsDe(npc, dit) { const P = PRATICIENS[npc?.fonction]; if (!P) return null; const retour = (t) => soinsDe(npc, t), blesses = G.party.filter((c) => !c.mort && (c.hp < maxHp(c) || c.hemo) && !c.soignePro), O = [];
  if (blesses.length) O.push({ label: `Faire panser ${blesses.length > 1 ? 'les blessés' : blesses[0].name} (${P.soins * blesses.length} co)`, go: () => { if (!api.pay(P.soins * blesses.length)) return retour('« Je ne travaille pas pour rien. »'); const L = []; for (const c of blesses) { const r = testSoins({ competence: P.competence, forme: true, pansement: true, plus: P.plus }, rand(1, 100)), was = c.hp; c.soignePro = true; c.soigne = true; c.hemo = 0; if (r.reussi) c.hp = Math.min(maxHp(c), Math.max(0, c.hp) + r.rend); L.push(`${c.name} : ${r.reussi ? '+' + (c.hp - was) : 'rien de mieux'}`); } G.ui.party?.(); save(true); return retour(`Le ${P.nom} nettoie, recoud et bande. ${L.join(' ; ')}.`); } });
  for (const c of G.party) for (const b of c.mort ? [] : c.blessures || []) { if (b.traitee) continue; const prix = prixOperation(P, b.g); if (!saitOperer(P, b.g)) { O.push({ label: `${c.name} : ${b.nom.toLowerCase()} — au-delà de son art`, go: () => retour('« Ça, ce n’est pas pour moi. Il vous faut un chirurgien, à la ville, ou un prêtre. »') }); continue; }
    if (b.essai === Math.floor(G.time / 1440)) { O.push({ label: `${c.name} : ${b.nom.toLowerCase()} — à retenter demain`, go: () => retour('« Laissez la plaie reposer. Revenez demain. »') }); continue; }
    O.push({ label: `Faire opérer ${c.name} : ${b.nom.toLowerCase()} (${prix} co)`, go: () => { if (!api.pay(prix)) return retour('« Je ne travaille pas pour rien. »'); const r = operer(b, { competence: P.competence, forme: true, chirurgie: true, equipe: true }, rand(1, 100)); if (!r.reussi) b.essai = Math.floor(G.time / 1440); save(true); return retour(r.reussi ? `L'opération réussit. ${c.name} guérira en ${b.repos} nuit${b.repos > 1 ? 's' : ''} de repos, et souffre déjà moins.` : r.rate ? `L'opération tourne mal : la plaie de ${c.name} mettra plus longtemps à guérir. « Je vous l’avais dit, c’était vilain. »` : `« Je n’ai rien pu faire de mieux aujourd’hui. Revenez demain. » ${c.name} reste comme il était.`); } }); }
  if (P.pansements) O.push({ label: `Acheter des pansements (${P.pansements} co)`, go: () => { if (api.pay(P.pansements)) G.bag.push('pansement'); return retour('« Gardez-les au sec. »'); } });
  return { text: dit || P.dit, options: O }; } // B07 : tous les actes ; l'écran les pagine (dialogue-choix.js)

export function useItem(idx, ci) {
  const id = G.bag[idx], it = item(id), ch = G.party[ci];
  if (!it || !ch) return;
  if (it.type === 'soin') return premiersSoins(ci);
  if (it.type === 'potion') {
    if (ch.mort) return log(`${ch.name} est mort.`, 'bad'); if (!alive(ch) && !G.party.some(alive)) return log(`${ch.name} est inconscient, et personne n'est là pour le soigner.`, 'bad'); // un compagnon debout peut faire boire un blessé
    if (it.heal) soigner(ch, it.heal);
    if (it.mana) ch.mp = Math.min(maxMp(ch), ch.mp + it.mana);
    G.bag.splice(idx, 1); log(`${ch.name} boit : ${it.name}.`); sfx('spell');
  } else if (it.type === 'grimoire') { const sp = DB.spells[it.spell];
    if (!sp || !allowedSpells(ch).includes(it.spell)) return log(`${ch.name} ne sait pas lire ce grimoire.`, 'bad');
    if (knownSpells(ch).includes(it.spell)) return log(`${ch.name} connaît déjà ${sp.name}.`, 'dim');
    ch.spells.push(it.spell); G.bag.splice(idx, 1); sfx('level');
    log(magicCircle(ch) >= sp.cercle ? `${ch.name} apprend ${sp.name}.` : `${ch.name} recopie ${sp.name} (cercle ${sp.cercle}) : il ne pourra le lancer qu'une fois ce cercle atteint.`, 'good');
  } else if (['weapon', 'ranged', 'armor', 'trinket'].includes(it.type)) {
    if (!canUse(ch, it)) return log(`${ch.name} ne peut pas utiliser : ${it.name}.`, 'bad');
    G.bag.splice(idx, 1);
    if (ch.equip[it.type]) G.bag.push(ch.equip[it.type]);
    ch.equip[it.type] = id; ch.hp = Math.min(ch.hp, maxHp(ch)); ch.mp = Math.min(ch.mp, maxMp(ch));
    log(`${ch.name} s'équipe : ${it.name}.`);
  }
}
export function unequip(ci, slot) { const ch = G.party[ci]; if (ch.equip[slot]) { G.bag.push(ch.equip[slot]); ch.equip[slot] = null; } }

// --------------------------------------------------------------------------- Son (synthé minimal)
let actx = null;
export function sfx(kind) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const P = { swing: [180, 90, .08, 'triangle', .12], hit: [120, 50, .12, 'square', .16], hurt: [90, 40, .2, 'sawtooth', .2], spell: [420, 880, .25, 'sine', .14], coin: [900, 1400, .08, 'square', .06], door: [80, 50, .35, 'sawtooth', .15], level: [440, 990, .5, 'triangle', .16], shot: [300, 60, .1, 'square', .14] }[kind];
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = P[3]; o.frequency.setValueAtTime(P[0], t); o.frequency.exponentialRampToValueAtTime(P[1], t + P[2]);
    g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(0.001, t + P[2]);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + P[2]);
  } catch (e) { /* pas de son */ }
}

// --------------------------------------------------------------------------- Rendu et zones
let renderer, scene, camera, hemi, sun, torch, weather, sky;
/* Le temps là où se tient la compagnie : sa position dans le monde, son altitude, la ville, l'eau proche (relu deux fois par seconde) */
const ICI = { t: -1, o: {} };
function lieuMeteo() { const z = G.zone, n = performance.now(); if (n - ICI.t > 500 || ICI.z !== z.id) { const gx = (z.place?.gx ?? 0) + G.pos.x, gz = (z.place?.gz ?? 0) + G.pos.z, r = z.place ? riverNear(gx, gz) : null; ICI.t = n; ICI.z = z.id; ICI.gx = gx; ICI.gz = gz; ICI.o = { alt: Math.max(0, z.heightAt?.(G.pos.x, G.pos.z) || 0), ville: !!z.place?.pop && Math.hypot(G.pos.x - (z.cfg.plaza?.x ?? 0), G.pos.z - (z.cfg.plaza?.z ?? 0)) < 160, riviere: !!r && r.d < r.w + 80 }; } return ICI; }
export const weatherNow = () => { if (!G.zone || G.zone.indoor) return null; const L = lieuMeteo(); return weatherAt(G.time, G.zone.cfg.biome, L.gx, L.gz, G.flags.weather, L.o); };
/* le temps et ses effets, relus une fois par image pour les créatures qui en tiennent compte */
const METEO_ICI = { t: -1, w: null, e: null };
function meteoDesCreatures() { const n = performance.now(); if (n - METEO_ICI.t > 1000) { METEO_ICI.t = n; METEO_ICI.w = weatherNow(); METEO_ICI.e = effetsMeteo(METEO_ICI.w); } }
/* Sous terre : pas de ciel, mais un air (température, humidité, courants, eaux qui montent après de longues pluies) */
export const airSouterrain = () => { const z = G.zone; if (!z?.indoor) return null; const b = DB.zones[z.id.split('~')[0]]?.place || z.place; return meteoSouterraine(G.time, b?.gx ?? 0, b?.gz ?? 0, { profondeur: +(String(z.id).split(':').pop()) || 1 }); };
const glowTex = {};
const gtex = (c) => (glowTex[c] = glowTex[c] || canvasTex(glow(c, 32), false));

export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); // plafonné : mémoire et fluidité sur téléphone
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 10, 100);
  camera = new THREE.PerspectiveCamera(68, 1, 0.1, 400);
  camera.rotation.order = 'YXZ';
  hemi = new THREE.HemisphereLight(0xdfe8ff, 0x4a4a30, 1); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff0d0, 1.5); sun.position.set(60, 90, 30); scene.add(sun);
  torch = new THREE.PointLight(0xffb070, 0, 40, 0.9); scene.add(torch);
  weather = createWeather(scene); sky = createSky(scene);
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  window.addEventListener('resize', resize); resize();
  G.camera = camera; tactical.bind(canvas);
}

// Donjons générés sous les lieux remarquables. Leurs zones sont rebâties à la demande à partir de la graine du lieu ; la
// sauvegarde ne garde que l'endroit d'où l'on est descendu (G.flags.donjons).
function ouvrirInterieurRural(id){const base=id.slice(0,id.lastIndexOf(':')),meta=G.flags.ruralInteriors?.[base];if(!meta)return false;Object.assign(DB.zones,zonesRurales(meta,populationsState(),G.time,settlement));return !!DB.zones[id]}
function ouvrirAbri(id) { const e = G.flags.abris?.[id]; if (!e) return false; DB.zones[id] = { ...petitInterieur(e.type, graine(id), e.w, e.d), exitTo: e.exitTo, exitPos: e.exitPos }; return true; }
function ouvrirDonjon(id) { const s = lieuRemarquable(id), e = G.flags.donjons?.[id], d = s && descriptionSouterrain(s,e); if (!d || !e) return false; if (!DB.zones[idDonjon(id, 1)] || DB.zones[idDonjon(id, 1)].exitTo !== e.exitTo || !DB.zones[idDonjon(id, 1)].reseauxVersion || DB.zones[idDonjon(id, 1)].donjon!==d.type || DB.zones[idDonjon(id, 1)].souterrainVersion!==d.version) Object.assign(DB.zones, raccorderDonjon(zonesDuDonjon(id, d, e.exitTo, e.exitPos, s.proche),id,d)); else for (let n = 1; n <= d.niveaux; n++) DB.zones[idDonjon(id, n)].exitPos = e.exitPos; return true; }
function preparerIssueReseau(id){
 const site=lieuRemarquable(id);if(!site)return false;
 const visites=G.flags.donjons??={};if(visites[id])return ouvrirDonjon(id);
 const d=descriptionSouterrain(site),p=settlement(site.proche)||nearestPlace(site.gx,site.gz)?.s;
 if(!d||!p)return false;
 const plan=planArchitectureNaine(site),[gx,gz]=plan?.retour||[site.gx,site.gz];visites[id]={version:3,description:d,exitTo:zoneOf(p),exitPos:{x:gx-p.gx,z:gz-p.gz,yaw:plan?.angle??0,reseauSurface:true}};
 return ouvrirDonjon(id);
}
function guerreActuelle(){if(populationsReady())return assurerGuerre(populationsState(),G.flags);if(G.flags.guerreCache?.version===1)return G.flags.guerreCache;const tmp={day:0,guerreSouterraine:creerGuerreSouterraine(0)};return G.flags.guerreCache=assurerGuerre(tmp,G.flags);}
function ouvrirReseau(id){
 const e=reseau(id.split(':')[1]);if(!e)return false;
 const cfg=raccorderCite(zoneDuReseau(e),e);DB.zones[id]=decorerGuerre(cfg,id,guerreActuelle());return true;
}
// L'entrée, à la surface : une trappe de pierre près du lieu, à un endroit libre
function descente(z, id, x0, z0) { z.descentes = z.descentes || new Map(); let o = z.descentes.get(id); if (o) return [o.x, o.z];
  let x = x0 + 3.4, zz = z0; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + 0.5, px = x0 + Math.cos(a) * 3.4, pz = z0 + Math.sin(a) * 3.4; if (!blocked(px, pz, 1.1)) { x = px; zz = pz; break; } }
  const m = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: 0x6e6a64, roughness: 1 }), dark = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const b = (mat, w, h, d, px, py, pz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); q.position.set(px, py, pz); m.add(q); };
  b(stone, 2.6, 0.3, 0.4, 0, 0.15, -1.1); b(stone, 2.6, 0.3, 0.4, 0, 0.15, 1.1); b(stone, 0.4, 0.3, 2.6, -1.1, 0.15, 0); b(stone, 0.4, 0.3, 2.6, 1.1, 0.15, 0); b(dark, 1.8, 0.04, 1.8, 0, 0.06, 0); for (let i = 0; i < 3; i++) b(stone, 1.7, 0.12, 0.45, 0, 0.02 - i * 0.02, 0.6 - i * 0.5);
  m.position.set(x, z.heightAt(x, zz), zz); z.group.add(m); z.descentes.set(id, { mesh: m, x, z: zz }); return [x, zz]; }
function ouvrirCite(id){const [,key,n]=id.split(':'),cfg=zoneDeCite(citeSouterraine(key),+n);if(!cfg)return false;DB.zones[id]=decorerGuerre(cfg,id,guerreActuelle());return true;}
// La salle de l'auberge : quand on y entre, on y trouve ceux que leur emploi du temps y a mis — les habitants du lieu
// (les mêmes qu'au dehors, retenus à la sortie de la rue) et les gens de la nuit dont c'est la place. Rien de plus.
let habitantsDehors = null;
function peuplerSalle() { const z = G.zone, def = DB.zones[z.id], src = habitantsDehors; if (!z.indoor || !def?.exitTo || !src || src.zone !== def.exitTo || !z.id.endsWith('~0')) return; const bid = z.id.split('~')[1], b = (DB.zones[def.exitTo].buildings || []).find((q, i) => (q.id || 'b' + i) === bid); if (!b || b.use !== 'tavern') return;
  const wn = weatherNow(), ctx = { time: G.time, season: wn?.season, weather: wn?.type, alert: alertAt(src.lieu?.id), fest: festival(G.time, src.lieu?.id || null) }, C = clientsDeLaSalle(src.npcs, { id: src.lieu?.id, pop: src.lieu?.pop || 0 }, ctx), CS = def.cell || 2, g = def.map || [], salle = (def.rooms || []).find((q) => /salle|commune/i.test(q.name))?.box || null, pris = new Set((z.npcs || []).map((n) => Math.floor(n.x / CS) + ',' + Math.floor(n.z / CS))), libres = [];
  for (let r = 1; r < g.length - 1; r++) for (let c = 1; c < (g[r]?.length || 0) - 1; c++) if (g[r][c] === '.' && (!salle || (c >= salle[0] && c < salle[2] && r >= salle[1] && r < salle[3])) && !pris.has(c + ',' + r) && !(def.furniture || []).some((f) => Math.floor(f.x) === c && Math.floor(f.z) === r) && !z.solidAt?.((c + 0.5) * CS, (r + 0.5) * CS)) libres.push([c, r]); /* dans la salle commune, sur une case libre */
  const place = (k) => libres.length ? libres.splice(Math.floor(((k * 2654435761) >>> 0) / 4294967296 * libres.length), 1)[0] : null, poser = (n, doing) => { z.group.add(n.actor.obj); n.actor.obj.position.set(n.x, 0, n.z); n.actor.face(((n.x * 7 + n.z * 13) % 6.28)); n.actor.pose('idle'); n.doing = doing; n.it = { kind: 'npc', npc: n.id, x: n.x, z: n.z, r: 2.6, label: `Parler à ${n.name} (${String(n.title || '').toLowerCase()}, ${doing})` }; z.npcs.push(n); z.interactables.push(n.it); };
  let k = 1; /* d'abord ceux dont c'est le métier d'être là, puis les habitués, tant qu'il reste de la place */
  for (const q of C.nuit) { const c = place(k++); if (!c) break; const n = creerGenDeNuit(q, (c[0] + 0.5) * CS, (c[1] + 0.5) * CS); if (n) { n.salle = true; poser(n, { musicien: 'joue pour la salle', joueur: 'tient les dés', videur: 'surveille la salle' }[q.fonction] || 'est à l’auberge'); } }
  for (const { n, doing } of C.habitants) { const c = place(k++); if (!c) break; const actor = createActor(n.artSecours && n.art?.kind === 'model' ? n.artSecours : n.art || n.face, n.h || 1.85, 'npc:' + n.id); if (!actor) continue; actor.activite?.('parler'); poser({ ...n, home: null, inside: false, path: null, x: (c[0] + 0.5) * CS, z: (c[1] + 0.5) * CS, actor, sprite: actor.obj, salle: true }, doing); } }
export function enterZone(id, at, quiet) {
  for (const [k, d] of Object.entries(G.flags.donjons || {})) if (d?.parDerobee && !id?.startsWith('donjon:' + k + ':')) d.parDerobee = false; // l'entrée discrète ne vaut que pour cette descente : ressorti, ou revenu par un autre chemin, on n'en profite plus
  if (G.zone && !G.zone.indoor && G.zone.place?.pop && G.zone.npcs?.length) habitantsDehors = { zone: G.zone.id, lieu: { id: G.zone.place.id, pop: G.zone.place.pop }, npcs: G.zone.npcs.filter((n) => n.role !== 'traveller' && n.role !== 'nightfolk') }; /* on retient qui habite la rue qu'on quitte : la salle de l'auberge se peuple d'eux */
  if(id?.startsWith('cite:'))ouvrirCite(id);
  if(id?.startsWith('reseau:'))ouvrirReseau(id);
  if(id?.startsWith('rural-interior:'))ouvrirInterieurRural(id);
  if (id?.startsWith('donjon:')) ouvrirDonjon(id.split(':')[1]);
  if (id?.startsWith('abri:')) ouvrirAbri(id);
  if (!resolveZone(id)) return log("Cette route n'est pas encore ouverte.", 'bad');
  G.casting=[];
  if(tactical.active){heroesStop();tactical.close()}
  if (G.zone) { retirerConvois(G.zone); G.zone.ombres?.dispose(); G.zone.horizon?.dispose(); G.zone.stream?.dispose?.(); G.zone.architectureLOD?.dispose(); scene.remove(G.zone.group); }
  for (const m of G.monsters) scene.remove(m.sprite);
  for (const p of G.projectiles) scene.remove(p.sprite);
  for (const f of G.fx) scene.remove(f.sprite);
  G.monsters = []; G.projectiles = []; G.fx = []; G.target = null; tacSlots=new Map(); tacSlotTimer=0;
  G.flags.vegSeason = vegSeason(G.time); // les arbres sont bâtis avec le feuillage du moment
  horloge.saison = seasonOf(G.time); horloge.an = anDe(G.time / 1440); // l'année en cours : les habitants ont l'âge du jour
  preparerFoyers(id.split('~')[0]); // leur situation du jour : épargne, dettes, patrimoine
  const avantZone = G.zone, z = (G.zone = buildZone(id, G.flags)); attenteMontures(avantZone, z); peuplerSalle();
  scene.add(z.group);
  if(z.place&&!z.indoor&&z.stream)z.horizon=horizonDeProvince(z.group,z.place,z.cfg,z.roadSegs);
  camera.far=z.horizon?HORIZON_FAR:400;camera.updateProjectionMatrix();
  const s = (at && at.link ? z.linkPos?.[at.link] || DB.zones[id]?.linkAt?.[at.link] : at) || z.start; // `at.link` : arriver sur l'escalier correspondant
  G.pos = { x: s.x, z: s.z }; G.yaw = s.yaw ?? G.yaw ?? 0; G.pitch = 0; G.y = null;
  for (const sp of z.spawns) if (!G.flags.dead[sp.id] && DB.monsters[sp.type]) spawn(sp);
  for (const it of z.interactables) if (it.kind === 'chest' && G.flags.chests[it.key]) it.label = 'Coffre vide';
  if (z.indoor) {
    weather.clear(null); weather.update(0, null, camera, null, 1, G.time); sky.update(G.time, camera, 0, 0, true); hemi.color.set(0xdfe8ff);
    scene.background = new THREE.Color(0x000000); scene.fog.color.set(0x000000); scene.fog.near = 10; scene.fog.far = 60;
    hemi.intensity = 0.3 + z.ambient * 1.6; sun.intensity = 0; torch.intensity = 20;
  } else {
    torch.intensity = 0; scene.fog.near = z.cfg.biome === 'marsh' ? 12 : 45; scene.fog.far = z.cfg.biome === 'marsh' ? 130 : 210; scene.background = new THREE.Color();
    if (z.stream) { z.ombres=creerOmbres(z.group,{hauteur:z.stream.solOmbre,arbres:z.stream.arbresOmbres,revision:z.stream.revisionOmbres}); z.stream.setDetail(FLUIDE.q); FLUIDE.pause=12; FLUIDE.lent=0; z.stream.update(G.pos.x, G.pos.z, true); } // même qualité dès la première parcelle
    if(at?.reseauSurface){
      const x0=G.pos.x,z0=G.pos.z;let ok=false;
      for(let r=3.5;r<=40&&!ok;r+=3.5)for(let k=0;k<16&&!ok;k++){
        const a=k*Math.PI/8,x=x0+Math.cos(a)*r,zz=z0+Math.sin(a)*r;
        if(!blocked(x,zz,1.1)){G.pos={x,z:zz};ok=true;}
      }
      if(!ok){G.pos={x:z.start.x,z:z.start.z};z.stream?.update(G.pos.x,G.pos.z,true);log('Le débouché est encombré : vous gagnez la localité voisine.','info');}
    }
    if (z.place) { (G.flags.visited = G.flags.visited || {})[z.place.id] = 1; (G.flags.arrivees ??= {})[z.place.id] = Math.floor(G.time / 1440); } // le jour de la dernière arrivée : une mission « allez à… » se vérifie ainsi
  }
  G.ui.banner?.(z.cfg.name, z.cfg.sub);
  if (z.conseq) { const c = constat(z.conseq.etat, z.conseq); if (c) log(c, 'info'); } // ce que la simulation a laissé de visible ici
  hook('zoneEnter', id);
  if (!quiet) sfx('door');
  save(true);
}

// Les fiches des monstres passent à l'échelle des Blessures, une fois : B remplace les anciens points de vie
function echelleMonstres() { for (const def of Object.values(DB.monsters)) { if (def._b) continue; const p = profilMonstre(def); def.hpAncien = def.hp; def.hp = p.B; def.F = p.F; def.E = p.E; def.PA = p.PA; def._b = true; } }
function spawn(sp) {
  echelleMonstres(); const def = DB.monsters[sp.type];
  const actor = createActor((sp.role && artDeRole(sp.role)) || def.art, def.h, sp.type + (sp.role ? ':' + sp.role : '')); /* un brigand de camp porte le modèle de son rôle ; ses statistiques restent celles de son type */
  scene.add(actor.obj);
  // `sprite` désigne l'objet 3D affiché, qu'il s'agisse d'un sprite ou d'un modèle animé.
  G.monsters.push({ id: sp.id, type: sp.type, role: sp.role || null, spot:sp.spot, mission:sp.mission, def, actor, sprite: actor.obj, x: sp.x, z: sp.z, hx: sp.x, hz: sp.z, hp: def.hp, state: 'idle', cd: 0.6 + Math.random(), hurt: 0, wt: Math.random() * 3, wx: sp.x, wz: sp.z, dying: 0, ph: Math.random() * 6, yaw: Math.random() * 6 });
}

function blocked(x, z, r) {
  const s = G.zone.solidAt;
  if (s(x, z)) return true;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (s(x + Math.cos(a) * r, z + Math.sin(a) * r)) return true; }
  return false;
}
function los(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4);
  for (let i = 1; i < n; i++) { const t = i / n; if (G.zone.solidAt(ax + (bx - ax) * t, az + (bz - az) * t, true)) return false; }
  return true;
}
const distTo = (m) => Math.hypot(m.x - G.pos.x, m.z - G.pos.z);

// --------------------------------------------------------------------------- Combat
function readyChar(pred = () => true) {
  const n = G.party.length;
  for (let i = 0; i < n; i++) { const k = (G.sel + i) % n, c = G.party[k]; if (alive(c) && c.rec <= 0 && pred(c)) return k; }
  return -1;
}
function advanceSel() { const k = readyChar(); if (k >= 0) G.sel = k; }

function pickTarget(nx = 0, ny = 0) {
  if(tactical.active){const m=G.monsters.find(m=>m.id===tactical.target&&!m.dying&&!m.gone);if(m&&distTo(m)<=70&&los(G.pos.x,G.pos.z,m.x,m.z))return m;return null}
  const v = new THREE.Vector3(), tf = Math.tan(camera.fov * Math.PI / 360);
  let best = null, bd = 1e9;
  for (const m of G.monsters) {
    if (m.dying) continue;
    const d = distTo(m); if (d > 70) continue;
    v.set(m.x, m.sprite.position.y + m.def.h / 2, m.z).applyMatrix4(camera.matrixWorldInverse);
    if (v.z > -0.3) continue;
    const hh = (m.def.h / 2) / (-v.z * tf), hw = hh * m.actor.aspect / camera.aspect;
    const px = v.x / (-v.z * tf * camera.aspect), py = v.y / (-v.z * tf);
    if (Math.abs(px - nx) < hw * 1.3 + 0.03 && Math.abs(py - ny) < hh * 1.15 + 0.03 && d < bd && los(G.pos.x, G.pos.z, m.x, m.z)) { best = m; bd = d; }
  }
  if (best || nx || ny) return best;
  const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw); // sinon : l'ennemi le plus proche devant soi
  for (const m of G.monsters) {
    if (m.dying) continue;
    const d = distTo(m); if (d > 45 || d >= bd) continue;
    if (((m.x - G.pos.x) * fx + (m.z - G.pos.z) * fz) / (d || 1) > 0.82 && los(G.pos.x, G.pos.z, m.x, m.z)) { best = m; bd = d; }
  }
  return best;
}

export function attack(nx = 0, ny = 0) {
  if (G.paused||tactical.paused) return;
  const t = pickTarget(nx, ny);
  if (!t) return;
  const d = distTo(t), melee = d <= 3.4 + t.def.h * 0.4;
  if (readyChar() < 0) return;
  // Le premier compagnon prêt qui peut atteindre la cible agit.
  const k = readyChar((c) => melee || c.equip.ranged);
  setTarget(t);
  if (k < 0) { if (G.targetT < 5.5 || G.target !== t) log('La cible est hors de portée.', 'dim'); return; }
  const ch = G.party[k];
  if (melee) strikeMelee(ch, t, G.pos); else { strikeRanged(ch, t, G.pos, {});
  }
  G.sel = k; advanceSel();
}

export function cast(ci, sid, forced) {
  if (tactical.paused||(G.paused && !G.ui.isOpen?.())) return false;
  const ch = G.party[ci], sp = DB.spells[sid];
  if (!ch || !sp || !alive(ch)) return false;
  if (ch.rec > 0) { log(`${ch.name} n'est pas encore prêt.`, 'dim'); return false; }
  if (ch.mp < sp.cost) { log(`${ch.name} n'a plus assez de magie pour ${sp.name}.`, 'bad'); return false; }
  if (!spellsOf(ch).includes(sid)) { log(`${ch.name} ne peut pas lancer ${sp.name}.`, 'dim'); return false; }
  const hu=TH?.units.find(q=>q.i===ci), ht=forced || (hu?.target&&!hu.target.dying&&!hu.target.gone?hu.target:null);
  const needsTarget=sp.kind==='bolt'||sp.kind==='storm'||sp.target==='enemy';
  const t=needsTarget?(ht||pickTarget()):null;
  if(needsTarget&&(!G.monsters.includes(t)||!validTarget(spellOrigin(ch),t,sp.range??45,los))){log('Aucune cible accessible à portée.','dim');return false;}
  if (t) setTarget(t);
  ch.mp -= sp.cost; coupCompagnie(ch, 'sort'); sfx('spell'); if (!TH) G.sel = ci; else hu?.actor.pose('attack');
  if (sp.channel) { // incantation : le sort part à son terme, sauf si un coup la rompt
    G.casting = (G.casting || []).filter((c) => c.ci !== ci); G.casting.push({ ci, sid, t: sp.channel, target: t });
    ch.rec = sp.channel + 2.2 * (1.2 - stat(ch, 'Ag') / 200); log(`${ch.name} entame l'incantation : ${sp.name}…`, 'info');
  } else { applySpell(ch, sp, t); ch.rec = (1.5 + sp.cercle * 0.4) * (1.2 - stat(ch, 'Ag') / 200); }
  if (!TH) advanceSel();
  return true;
}
// L'effet d'un sort. origin : d'où il part (le héros en vue tactique, sinon la compagnie)
function spellOrigin(ch) { const u=TH?.units.find(q=>G.party[q.i]===ch);return u?{x:u.x,z:u.z,y:G.zone.heightAt(u.x,u.z)+1.4}:{x:G.pos.x,z:G.pos.z,y:(camera?.position?.y??(G.zone?.heightAt(G.pos.x,G.pos.z)??0)+1.7)-.3}; }
function spellAllies(ch,range){const o=spellOrigin(ch);return G.party.filter(c=>alive(c)&&validTarget(o,spellOrigin(c),range,los));}
function applyArcana(ch,sp,t) {
  const o=spellOrigin(ch), bonus=Math.floor(stat(ch,sp.stat)/10);
  const ctx={roll:rand,bonus,hit:(m,n,c)=>hurtMonster(m,enB(n,ECHELLE.sort),c,sp.name),heal:(c,n)=>{if(!c||c.mort)return;const was=c.hp;soigner(c,enB(n,ECHELLE.soin));if(c.hp>was)log(c.name+' récupère '+(c.hp-was)+' PV.','good');},buff:(k,d)=>{G.buffs[k]=Math.max(G.buffs[k]||0,d);}};
  const effect=m=>{if(m?.def&&!m.def.prey&&!m.dying&&!m.gone)m.state='chase';return runEffects(sp.effects,ch,m,ctx);};
  if(sp.mode==='bolt'){fire({from:'party',...o,color:sp.color,size:.85,speed:28,target:t,hit:effect});}
  else if(sp.mode==='enemy'){effect(t);boom(t.x,G.zone.heightAt(t.x,t.z)+1,t.z,sp.color,2);}
  else if(sp.mode==='area'||sp.mode==='aura'){
    const p=sp.mode==='area'?t:o;
    const mobs=targetsAround(G.monsters,p,sp.radius,los);
    for(const m of mobs)effect(m);
    for(let k=0;k<8;k++){const a=k*Math.PI/4;const x=p.x+Math.cos(a)*sp.radius*.65,z=p.z+Math.sin(a)*sp.radius*.65;boom(x,G.zone.heightAt(x,z)+1,z,sp.color,2.4);}
    log(sp.name+' : '+mobs.length+' cible(s).','info');
  }else if(sp.effects.some(e=>e.type==='buff'))effect(ch);
  else {const allies=spellAllies(ch,sp.range);if(sp.mode==='heal'){allies.sort((a,b)=>a.hp/maxHp(a)-b.hp/maxHp(b));if(allies[0])effect(allies[0]);}else for(const c of allies)effect(c);}
}
function applySpell(ch, sp, t) {
  if((sp.target==='enemy'||sp.kind==='bolt'||sp.kind==='storm')&&!validTarget(spellOrigin(ch),t,sp.range??45,los)){log('Incantation perdue : cible hors de portée.','dim');return;}

  const bonus = Math.floor(stat(ch, sp.stat) / 10), u = TH?.units.find((q) => G.party[q.i] === ch), ox = u ? u.x : G.pos.x, oz = u ? u.z : G.pos.z, from = u ? { x: u.x, z: u.z, y: G.zone.heightAt(u.x, u.z) + 1.4 } : {};
  if (sp.risk && rand(1, 100) <= sp.risk) { const dmg = Math.max(1, Math.round(sp.cost / 8)); ch.hp = Math.max(1, ch.hp - dmg); G.ui.hurt?.(G.party.indexOf(ch)); return log(`Le sort échappe à ${ch.name} : ${sp.name} se retourne contre lui (${dmg}).`, 'bad'); }
  if(sp.kind==='arcana'){applyArcana(ch,sp,t);return;}
  const strike = (m, k = 1) => { let dmg = enB((rand(sp.dmg[0], sp.dmg[1]) + bonus) * k, ECHELLE.sort); if (sp.holy && (m.def.undead || m.def.demon)) dmg *= sp.kind === 'wrath' ? 3 : 2; hurtMonster(m, dmg, ch, sp.name); if (sp.rout && !m.dying && !m.def.boss && !(sp.holy && m.def.undead)) m.rout = sp.rout; };
  if (sp.kind === 'bolt') {
    if (!t || t.dying || t.gone) return;
    fire({ from: 'party', ...from, color: sp.color, size: sp.radius ? 1.3 : 0.8, speed: 28, target: t, radius: sp.radius, hit: (m) => strike(m) });
  } else if (sp.kind === 'storm' || sp.kind === 'wrath') {
    const cx = sp.kind === 'storm' && t && !t.gone ? t.x : ox, cz = sp.kind === 'storm' && t && !t.gone ? t.z : oz, y = G.zone.heightAt(cx, cz); let n = 0;
    for (const m of [...G.monsters]) { if (m.dying || m.gone || m.def.prey) continue; const d = Math.hypot(m.x - cx, m.z - cz); if (d < sp.radius) { strike(m, 1 - 0.35 * d / sp.radius); n++; } } // moins fort au bord
    for (let k = 0; k < 6 + sp.radius; k++) { const a = k * 2.4, r = sp.radius * Math.sqrt((k + 0.5) / (6 + sp.radius)); boom(cx + Math.cos(a) * r, y + 1, cz + Math.sin(a) * r, sp.color, 2.5 + sp.radius * 0.2); }
    sfx('hurt'); log(`${sp.name} : ${n ? n + ' ennemi' + (n > 1 ? 's' : '') + ' frappé' + (n > 1 ? 's' : '') : 'personne à portée'}.`, 'good');
    if (sp.heal) for (const c of G.party) if (!c.mort) soigner(c, enB(rand(sp.heal[0], sp.heal[1]), ECHELLE.soin));
  } else if (sp.kind === 'heal') {
    const w = G.party.filter((c) => !c.mort).sort((a, b) => a.hp / maxHp(a) - b.hp / maxHp(b))[0]; // le plus mal en point, tombé ou non
    const n = enB(rand(sp.heal[0], sp.heal[1]) + bonus, ECHELLE.soin); soigner(w, n);
    log(`${ch.name} soigne ${w.name} (+${n}).`, 'good');
  } else if (sp.kind === 'healall') { for (const c of G.party) if (!c.mort) soigner(c, enB(rand(sp.heal[0], sp.heal[1]) + bonus, ECHELLE.soin)); log(`${ch.name} lance ${sp.name}.`, 'good'); }
  else if (sp.kind === 'buff') { G.buffs[sp.buff] = sp.dur; log(`${ch.name} lance ${sp.name}.`, 'good'); }
}
// Incantations en cours : elles aboutissent à leur terme
function updateCasting(dt) { if (!G.casting?.length) return; for (const c of [...G.casting]) { c.t -= dt; const ch = G.party[c.ci]; if (!alive(ch)) { G.casting.splice(G.casting.indexOf(c), 1); continue; } if (c.t <= 0) { G.casting.splice(G.casting.indexOf(c), 1); applySpell(ch, DB.spells[c.sid], c.target); } } }
export function quickCast() {
  if (G.paused||tactical.paused) return;
  if (TH) { for (const u of TH.units) { const c = G.party[u.i], sp = DB.spells[c.quick]; if (!TH.sel.has(u.i) || !heroLive(u) || !sp || c.rec > 0 || !spellsOf(c).includes(c.quick) || c.mp < sp.cost) continue; cast(u.i, c.quick); } return; } // vue tactique : chaque lanceur choisi lance son sort rapide sur sa cible
  const hurt = G.party.some((c) => !c.mort && c.hp < maxHp(c) * 0.75);
  // Le premier lanceur prêt dont le sort rapide est utile maintenant.
  const k = readyChar((c) => {
    const sp = DB.spells[c.quick];
    if (!sp || !spellsOf(c).includes(c.quick) || c.mp < sp.cost) return false;
    if (sp.kind === 'heal' || sp.kind === 'healall' || sp.effects?.some(e=>e.type==='heal')) return hurt;
    if(sp.effects?.some(e=>e.type==='buff'))return sp.effects.some(e=>e.type==='buff'&&!(G.buffs[e.key]>0));
    if (sp.kind === 'buff') return G.buffs[sp.buff] <= 0;
    return true;
  });
  if (k >= 0) cast(k, G.party[k].quick);
}

function setTarget(m) { G.target = m; G.targetT = 6; }
function hurtMonster(m, dmg, ch, how) {
  if (m.dying) return;
  m.hp -= dmg; m.hurt = 0.18; m.state = 'chase'; if (m.hp > 0) m.actor.pose('hit'); setTarget(m); sfx('hit');
  log(`${ch.name} ${how ? `(${how}) ` : ''}inflige ${dmg} à ${m.def.name}.`);
  if (m.hp <= 0) kill(m);
}
function kill(m) {
  m.dying = m.actor.deathTime; m.actor.die(); G.flags.dead[m.id] = 1; shaken(m);
  const perte=G.zone.cfg?.guerreSpawns?.[m.id];if(perte){const w=guerreActuelle();if(tuerSousSol(w,perte.node,perte.slot,perte.token)){const a=G.flags.guerreActions??=[];a.push(perte);if(a.length>256)a.shift();if(w.nodes[perte.node].owner==='libre')log('La garnison souterraine est anéantie. Le passage est libre pour le moment.','info');}}
  const gold = rand(m.def.gold[0], m.def.gold[1]);
  let msg = `${m.def.name} est terrassé`;
  if (gold) { G.gold += gold; msg += ` (${gold} co)`; }
  log(msg + '.', 'good');
  if (m.def.boss || Math.random() < 0.14) { const id = m.def.loot || DB.loot[rand(0, DB.loot.length - 1)]; if (DB.items[id]) { G.bag.push(id); log(`Butin : ${item(id).name}.`, 'good'); } }
  if (m.def.meat) { G.food += m.def.meat; log(`Gibier : ${m.def.meat} ration${m.def.meat > 1 ? 's' : ''} de viande.`, 'good'); }
  // la bête ou l'ennemi sort de sa population : pas de réapparition, la province s'en souvient
  if (m.spot) { const C = (G.flags.coupsContre ??= {}); C[m.spot] = (C[m.spot] || 0) + 1; } // la compagnie a combattu cette bande : une mission de traque le sait
  if (m.wild && G.zone.place && populationsReady()) { const r = m.spot ? playerKillSpot(m.spot) : playerKill(m.type, G.zone.place.gx + m.x, G.zone.place.gz + m.z);
    if (r && r.reste === 0 && m.spot) G.ui.acteSpontane?.({ type: 'bande_detruite', spot: m.spot, faction: m.faction || m.def?.faction || 'brigands' }); // un acte sans mission : le monde s'en souviendra
    if (r && r.reste === 0) log(r.espece ? `C'était le dernier ${m.def.name.toLowerCase()} de ce canton.` : `La bande est anéantie.`, 'info'); }
  giveXp(m.def.xp);
  if (m.def.boss) { const r = Math.random(), cer = r < 0.12 ? 4 : r < 0.47 ? 3 : 0; if (cer) { const pool = Object.keys(DB.items).filter((k) => DB.items[k].type === 'grimoire' && DB.items[k].cercle === cer && availableGrimoire(k)), gid = pool[rand(0, pool.length - 1)]; if (gid) { G.bag.push(gid); log(`Butin rare : ${item(gid).name}.`, 'good'); } } } // les grands cercles ne se trouvent que là
  hook('kill', m);
}

function monsterStrike(m, who) {
  const liv = G.party.filter(alive); if (!liv.length) return;
  const ch = who && alive(who) ? who : liv[rand(0, liv.length - 1)]; // en vue tactique : le héros visé
  const hu = TH?.units.find((q) => G.party[q.i] === ch), hx = hu ? hu.x : G.pos.x, hz = hu ? hu.z : G.pos.z, db = debordement(G.monsters.filter((o) => !o.dying && !o.gone && !o.def.prey && o.state === 'chase' && !(o.rout > 0) && Math.hypot(o.x - hx, o.z - hz) < 3.2 + o.def.h * 0.4).length); // à plusieurs contre un
  const las = !infatigable(m.type, m.def) && coupPorte(fatigueMonstre(m), 'monstre').essouffle; if (las && !m.lasDit) { m.lasDit = true; log(`${m.def.name} s'essouffle.`, 'dim'); } /* les vivants se fatiguent aussi ; les morts, jamais */
  if (rand(1, 100) > toucherMonstre(m.def.acc + (las ? COMBAT_FATIGUE.malus : 0), stat(ch, 'Ag'), effet(ch, 'defense') - db.toucher, statusPower(m,'blind'))) return log(`${m.def.name} manque ${ch.name}.`, 'dim');
  if (G.buffs.ward > 0) return log(`Le rempart de foi arrête le coup de ${m.def.name}.`, 'dim');
  const dmg = Math.round(degats(m.def.F, db.degats, enduranceDe(ch), armorOf(ch), deDegats()) * (1 - statusPower(m,'weaken')) * (1 - effet(ch, 'reduction') / 100));
  if (dmg <= 0) return log(`Le coup de ${m.def.name} glisse sur ${ch.name}.`, 'dim'); // l'Endurance et l'armure ont tout absorbé
  const inc = G.casting?.find((c) => G.party[c.ci] === ch); if (inc && rand(1, 100) <= 50) { G.casting.splice(G.casting.indexOf(inc), 1); log(`L'incantation de ${ch.name} est rompue !`, 'bad'); } // un coup peut rompre une incantation
  sfx('hurt'); G.ui.hurt?.(G.party.indexOf(ch)); log(`${m.def.name} blesse ${ch.name} (${dmg}).`, 'bad');
  blesser(ch, dmg, m.def.name); if (!alive(ch)) advanceSel();
  if (!G.party.some(alive)) wipe();
}
function wipe() {
  G.paused = true;
  G.ui.death?.(() => {
    G.gold = Math.floor(G.gold * 0.7); G.time += 1440;
    if (G.party.every((c) => c.mort)) { log('Toute la compagnie a péri. Reprenez une sauvegarde, ou commencez une nouvelle partie.', 'bad'); G.started = false; G.ui.title?.(); return; }
    for (const c of G.party) { if (c.mort) continue; c.hp = Math.max(1, Math.ceil(maxHp(c) / 2)); c.mp = Math.ceil(maxMp(c) / 2); c.rec = 0; c.hemo = 0; } // les survivants sont pansés ; leurs blessures restent
    const z = DB.zones[DB.startZone];
    G.paused = false; enterZone(DB.startZone, z.temple || z.start);
    log('Des villageois vous ont ramenés à la chapelle. Votre bourse s\'est allégée en chemin.', 'bad');
  });
}

function fire(o) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gtex(o.color), blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(o.size, o.size, 1);
  let x, y, z, tx, ty, tz;
  if (o.from === 'party') { x = o.x ?? G.pos.x; z = o.z ?? G.pos.z; y = o.y ?? camera.position.y - 0.3; tx = o.target.x; tz = o.target.z; ty = o.target.sprite.position.y + o.target.def.h * 0.55; }
  else { x = o.m.x; z = o.m.z; y = o.m.sprite.position.y + o.m.def.h * 0.7; const u = TH && o.m.tacHero && heroLive(o.m.tacHero) ? o.m.tacHero : null; /* en vue tactique : le héros visé, pas le centre de la compagnie */
    if (u) { tx = u.x; tz = u.z; ty = G.zone.heightAt(u.x, u.z) + 1.1; o.hero = u; } else { tx = G.pos.x; tz = G.pos.z; ty = camera.position.y - 0.3; } }
  const d = Math.hypot(tx - x, ty - y, tz - z) || 1;
  s.position.set(x, y, z); scene.add(s);
  G.projectiles.push({ ...o, sprite: s, vx: (tx - x) / d * o.speed, vy: (ty - y) / d * o.speed, vz: (tz - z) / d * o.speed, life: 4 });
}
function boom(x, y, z, color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gtex(color), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.position.set(x, y, z); scene.add(s); G.fx.push({ sprite: s, t: 0, size });
}
function updateProjectiles(dt) {
  for (const p of G.projectiles) {
    const s = p.sprite.position, steps = Math.ceil(p.speed * dt / 0.5);
    for (let i = 0; i < steps && p.life > 0; i++) {
      s.x += p.vx * dt / steps; s.y += p.vy * dt / steps; s.z += p.vz * dt / steps;
      let hit = null, end = G.zone.solidAt(s.x, s.z, true) || s.y < G.zone.heightAt(s.x, s.z);
      if (p.from === 'party') {
        for (const m of G.monsters) if (!m.dying && Math.hypot(m.x - s.x, m.z - s.z) < 0.5 + m.def.h * 0.22 && s.y > m.sprite.position.y - 0.2 && s.y < m.sprite.position.y + m.def.h + 0.2) { hit = m; break; }
        if (hit || end) {
          if (p.radius) { for (const m of [...G.monsters]) if (!m.dying && Math.hypot(m.x - s.x, m.z - s.z) < p.radius) p.hit(m); boom(s.x, s.y, s.z, p.color, p.radius * 2.2); sfx('hurt'); }
          else if (hit) { p.hit(hit); boom(s.x, s.y, s.z, p.color, 1.6); }
          p.life = 0;
        }
      } else if (TH) { const u = TH.units.find((q) => heroLive(q) && Math.hypot(q.x - s.x, q.z - s.z) < 0.6 && Math.abs(s.y - G.zone.heightAt(q.x, q.z) - 1) < 1.4); if (u) { monsterStrike(p.m, G.party[u.i]); p.life = 0; } else if (end) p.life = 0; } // le trait touche le héros qu'il rencontre
      else if (Math.hypot(G.pos.x - s.x, G.pos.z - s.z) < 0.7 && Math.abs(s.y - camera.position.y) < 1.6) { monsterStrike(p.m); p.life = 0; }
      else if (end) p.life = 0;
    }
    p.life -= dt;
    if (p.life <= 0) scene.remove(p.sprite);
  }
  G.projectiles = G.projectiles.filter((p) => p.life > 0);
  for (const f of G.fx) { f.t += dt; const k = f.t / 0.35; f.sprite.scale.setScalar(f.size * (0.4 + k)); f.sprite.material.opacity = 1 - k; if (k >= 1) scene.remove(f.sprite); }
  G.fx = G.fx.filter((f) => f.t < 0.35);
}

function updateMonsters(dt, t, light) {
  const z = G.zone;
  const tacBlocked=(x,z,r)=>blocked(x,z,r)||!!(tactical.active&&tactical.grid?.ready&&(tactical.grid.flags[tactical.grid.index(x,z)]&2));
  const heroes=TH?TH.units.filter(heroLive):[G.pos];
  const power=ch=>{const w=item(ch.equip.weapon),damage=w?.dmg||[1,3];return (3+maxHp(ch)*.22+armorOf(ch)*2+(damage[0]+damage[1])*.45+(ch.equip.ranged?3:0))*(.35+.65*clamp(ch.hp/maxHp(ch),0,1));};
  const planningHeroes=()=>TH?heroes.map(u=>({x:u.x,z:u.z,id:u.i,unit:u,health:G.party[u.i].hp/maxHp(G.party[u.i]),power:power(G.party[u.i])})): [{...G.pos,id:'party',health:1,power:G.party.filter(alive).reduce((sum,c)=>sum+power(c),0)}];
  tacSlotTimer-=dt;
  let tp=G.pos;
  if(tacSlotTimer<=0){tacSlotTimer=.55;
    for(const m of renfortsLocaux(G.monsters,heroes,{allies,los}))m.state='chase';
    tacSlots=planCombat(G.monsters,planningHeroes(),{blocked:tacBlocked,los,height:(x,y)=>z.heightAt(x,y),cover:(x,y)=>Number([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>z.solidAt(x+dx*1.1,y+dz*1.1,true))),previous:tacSlots});
  }
  let planBudget=1;
  const move=(m,dx,dz)=>{
    const speed=speedFactor(m);dx*=speed;dz*=speed;if(!speed)return false;
    return mouvementSepare(m,dx,dz,G.monsters,heroes,(x,y,r)=>tacBlocked(x,y,r)||Math.abs(z.heightAt(x,y)-z.heightAt(m.x,m.z))>Math.max(.5,Math.hypot(dx,dz)*1.3));
  };
  for (const m of G.monsters) {
    if(!m.dying&&!m.gone)tickStatuses(m,dt,(target,n,c)=>hurtMonster(target,enB(n,ECHELLE.sort),c,'effet persistant'));
    if (m.dying) {
      m.dying -= dt; m.actor.update(dt, light, false, Math.max(0, m.dying));
      if (m.dying <= 0) { scene.remove(m.sprite); m.gone = true; if (G.target === m) G.target = null; }
      continue;
    }
    {
      // Dissoudre aussi les superpositions héritées d'une apparition ou du mode subjectif.
      const o=G.monsters.find(o=>o!==m&&!o.dying&&!o.gone&&Math.hypot(m.x-o.x,m.z-o.z)<rayonUnite(m)+rayonUnite(o)+.07);
      if(o){let dx=m.x-o.x,dz=m.z-o.z,l=Math.hypot(dx,dz);if(l<.0001){const a=G.monsters.indexOf(m)*2.399963;dx=Math.cos(a);dz=Math.sin(a);l=1}move(m,dx/l*dt*2,dz/l*dt*2)}
    }
    const q=tacSlots.get(m.id);
    tp=TH?(q?.target?.unit&&heroLive(q.target.unit)?q.target.unit:heroFor(m)):G.pos; m.tacHero=TH?tp:null;
    if(q?.mode==='repli'&&m.combatIntent!=='repli'&&Math.hypot(m.x-tp.x,m.z-tp.z)<25&&!m.def.prey)log(m.def.name+' se replie !','good');
    if(q?.command?.commandant&&q.command.phase!==m.commandPhase&&Math.hypot(m.x-tp.x,m.z-tp.z)<24&&los(m.x,m.z,tp.x,tp.z)){
      if(q.command.phase==='repli')log('La bande ennemie se replie ensemble !','good');
      else if(q.command.phase==='ralliement')log('Les ennemis se regroupent autour d’un nouveau meneur.','info');
    }
    m.commandPhase=q?.command?.phase||null;
    m.combatIntent=q?.mode||null;
    const d = Math.hypot(m.x - tp.x, m.z - tp.z), reach = 2.6 + m.def.h * 0.4;
    let moving = false;
    if (m.def.prey) { // gibier : il broute et flâne, puis détale quand on l'approche
      const fl = m.def.flee || 12;
      if (m.state !== 'flee' && d < fl) m.state = 'flee'; else if (m.state === 'flee' && d > fl * 2.6) { m.state = 'idle'; m.hx = m.x; m.hz = m.z; m.wt = 0; }
      if (m.state === 'flee') { const ax = (m.x - tp.x) / (d || 1), az = (m.z - tp.z) / (d || 1); move(m, ax * m.def.speed * dt, az * m.def.speed * dt); m.yaw = Math.atan2(ax, az); m.actor.pose('run'); }
      else { m.wt -= dt; if (m.wt <= 0) { m.wt = 4 + Math.random() * 7; m.wx = m.hx + (Math.random() - 0.5) * 14; m.wz = m.hz + (Math.random() - 0.5) * 14; }
        const wd = Math.hypot(m.wx - m.x, m.wz - m.z); if (wd > 0.6) { move(m, (m.wx - m.x) / wd * m.def.speed * 0.16 * dt, (m.wz - m.z) / wd * m.def.speed * 0.16 * dt); m.yaw = Math.atan2(m.wx - m.x, m.wz - m.z); m.actor.pose('walk'); } else m.actor.pose('idle'); }
      m.hurt -= dt; m.actor.face(m.yaw); m.sprite.position.set(m.x, z.heightAt(m.x, m.z), m.z); m.actor.update(dt, light, m.hurt > 0); continue;
    }
    if(m.rout>0){m.rout=Math.max(0,m.rout-dt);m.state='chase';if(q?.mode!=='repli')tacSlotTimer=0;}
    if (m.state === 'idle') {
      m.fear=Math.max(0,(m.fear||0)-dt*.08);
      m.wt -= dt;
      /* brigand de camp : au calme chacun tient son poste (le chef et le guetteur n'en bougent guère) ; alerté sans rien voir, il se regroupe autour du chef */
      const camp = m.role ? decisionCamp({ role: m.role, alerteRecue: !!m.alerteCamp, sante: m.hp / m.def.hp, ennemiVisible: false }) : null;
      if (camp && m.alerteCamp) { m.alerteCamp -= dt; const chef = G.monsters.find((o) => o.role === 'chef' && o.spot === m.spot && !o.dying); if (chef && chef !== m && camp.etat !== 'rassembler') { m.wx = chef.x + Math.cos(m.ph) * 2.2; m.wz = chef.z + Math.sin(m.ph) * 2.2; m.wt = 1; } else { m.wx = m.hx; m.wz = m.hz; m.wt = 1; } if (m.alerteCamp <= 0) m.alerteCamp = 0; }
      if (m.wt <= 0) { const r = camp ? (m.role === 'chef' || m.role === 'guetteur' ? 1.2 : m.role === 'eclaireuse' ? 14 : 4) : 8; m.wt = 2 + Math.random() * 4; m.wx = m.hx + (Math.random() - 0.5) * r; m.wz = m.hz + (Math.random() - 0.5) * r; }
      const wd = Math.hypot(m.wx - m.x, m.wz - m.z);
      if (wd > 0.5) { const pas = m.alerteCamp ? 0.8 : 0.3; move(m, (m.wx - m.x) / wd * m.def.speed * pas * dt, (m.wz - m.z) / wd * m.def.speed * pas * dt); moving = true; }
      if (d < m.def.aggro * (m.alerteCamp ? REGLES_CAMP.vigilance : 1) * (m.wild ? activiteEspece(m.type, hourOf()).portee : 1) * porteeMortVivant(m.type, hourOf()) * porteeHommeRat(m.type, hourOf(), !!G.zone.indoor) * porteeHommeBete(m.type, hourOf(), (meteoDesCreatures(), METEO_ICI.w), METEO_ICI.e) * porteeDemon(m.type, hourOf(), METEO_ICI.w) * discretionCie() && /* les morts dorment le jour et chassent la nuit : cycle de chaque archétype */ /* une bête au gîte remarque moins ; en chasse, davantage */ (m.mission!=='defendre'||Math.hypot(tp.x-m.hx,tp.z-m.hz)<38) && los(m.x, m.z, tp.x, tp.z)) {
        m.state = 'chase';
        for (const o of G.monsters) if (o.state === 'idle' && !o.def.prey && allies(m,o) && Math.hypot(o.x - m.x, o.z - m.z) < 12) o.state = 'chase';
        if (m.role) { let n = 0; for (const o of G.monsters) if (o.state === 'idle' && !o.dying && entendAlerte(m, o)) { o.alerteCamp = 40; n++; } if (n && !m.aCrie) { m.aCrie = true; log(`Un ${ROLES_BRIGANDS[m.role].nom} donne l'alerte : le camp s'agite.`, 'bad'); } } /* celui qui a vu appelle ; ceux qui entendent se regroupent, sans savoir où vous êtes */
        tacSlotTimer=0;
      }
    } else {
      if(d>75){m.state='idle';m.combatIntent=null;m.wx=m.hx;m.wz=m.hz;m.wt=3;}
      else if(q&&!(m.rout>0&&q.mode!=='repli')){
        if(q.mode==='retour'&&Math.hypot(q.x-m.x,q.z-m.z)<.7){m.state='idle';m.wt=0;}
        const dist=Math.hypot(q.x-m.x,q.z-m.z),see=q.mode==='tir'&&m.def.ranged&&d<m.def.ranged&&d>3.5&&los(m.x,m.z,tp.x,tp.z)&&ligneLibre(m,tp,G.monsters);
        if(see&&dist<1.4){m.cd-=dt;if(m.cd<=0){m.cd=2.4+Math.random();m.actor.pose('attack');sfx('shot');fire({from:'monster',m,color:'#c8e080',size:.4,speed:22});}}
        else if(q.attack&&d<=reach&&dist<.85&&los(m.x,m.z,tp.x,tp.z)){m.cd-=dt;if(m.cd<=0){m.cd=(1.5+Math.random()*.6)*(m.fat&&essouffle(m.fat)?COMBAT_FATIGUE.cadence:1);m.actor.pose('attack');monsterStrike(m,TH?G.party[tp.i]:undefined);}}
        else if(dist>.25){
          const step=Math.min(dist,m.def.speed*dt),sign=(x,y)=>{const l=Math.hypot(x-m.x,y-m.z)||1;return move(m,(x-m.x)/l*Math.min(l,step),(y-m.z)/l*Math.min(l,step));};
          m.tacReplan=(m.tacReplan??0)-dt;if(!m.tacGoal||Math.hypot(q.x-m.tacGoal.x,q.z-m.tacGoal.z)>1.2){m.tacPath=[];m.tacGoal=q;m.tacReplan=0;}
          if(tactical.active&&m.tacPath?.length){const a=m.tacPath[0];if(Math.hypot(a.x-m.x,a.z-m.z)<.35)m.tacPath.shift();if(m.tacPath.length)moving=!!sign(m.tacPath[0].x,m.tacPath[0].z);}
          if(!moving)moving=!!sign(q.x,q.z);
          if(tactical.active&&!moving&&planBudget>0&&m.tacReplan<=0&&tactical.grid?.ready){planBudget--;m.tacReplan=.85;m.tacPath=chemin(tactical.grid,m,q,{radius:rayonUnite(m),maxNodes:2200})||[];}
          if(moving&&['repli','ralliement','retour'].includes(q.mode))m.yaw=Math.atan2(q.x-m.x,q.z-m.z);
        }
      }
    }
    m.hurt -= dt;
    m.actor.pose(moving ? (m.state === 'chase' ? 'run' : 'walk') : 'idle');
    if (m.state === 'chase' && !(moving&&['repli','ralliement','retour'].includes(q?.mode))) m.yaw = Math.atan2(tp.x - m.x, tp.z - m.z);
    else if (moving && m.state !== 'chase') m.yaw = Math.atan2(m.wx - m.x, m.wz - m.z);
    reposMonstre(m, dt * (m.state === 'chase' ? COMBAT_FATIGUE.recuperation : 1)); /* il reprend son souffle : mal tant qu'il se bat, vite au repos */
    m.actor.face(m.yaw);
    m.sprite.position.set(m.x, z.heightAt(m.x, m.z) + (moving && !m.actor.isModel ? Math.abs(Math.sin(t * 9 + m.ph)) * 0.09 : 0), m.z);
    m.actor.update(dt, z.indoor ? clamp(1.3 - d / 24, 0.15, 1) : light, m.hurt > 0);
  }
  G.monsters = G.monsters.filter((m) => !m.gone);
}

// --------------------------------------------------------------------------- Interactions
function nearestInteractable() {
  let best = null, bd = 1e9;
  const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
  for (const it of G.zone.interactables) {
    const dx = it.x - G.pos.x, dz = it.z - G.pos.z, d0 = Math.hypot(dx, dz), d = it.vise && d0 > 0.3 && (dx * fx + dz * fz) / d0 > 0.7 ? 0.01 : d0; /* ce qu'on regarde en face passe devant ses voisins : l'étal devant ses clients */
    if (it.hidden || d0 > it.r || d >= bd || (it.minY != null && (G.y ?? 0) < it.minY)) continue;
    if (d0 > 1.5 && (dx * fx + dz * fz) / d0 < 0.25) continue;
    best = it; bd = d;
  }
  return best;
}
export function interact() {
  if (G.paused||tactical.paused) return;
  if (G.ride) { if (G.ride.pause > 0 && G.ride.at) { const p = G.ride.at; endRide(); enterZone(zoneOf(p)); log(`Vous descendez au relais de ${p.name}.`); } return; } // au relais, on peut descendre
  const it = G.prompt; if (!it) return;
  const z = G.zone, rm = () => { z.interactables.splice(z.interactables.indexOf(it), 1); };
  switch (it.kind) {
    case 'descente': { const s = lieuRemarquable(it.id), ancien=G.flags.donjons?.[it.id], d = s && descriptionSouterrain(s,ancien); if (!d) break; // l'entrée d'un donjon généré : on en ressortira ici même
      (G.flags.donjons = G.flags.donjons || {})[s.id] = { ...ancien, ...(d.version===3?{version:3,description:d}:{}), exitTo: z.id, exitPos: { x: G.pos.x, z: G.pos.z, yaw: G.yaw + Math.PI } }; ouvrirDonjon(s.id);
      const derobe = !!G.flags.donjons[s.id].passage; G.flags.donjons[s.id].parDerobee = derobe; // le second accès repéré : on entre sans se faire voir (premier niveau)
      log(derobe ? `Vous descendez par le second accès : ${d.nom}. Personne ne vous attend de ce côté.` : `Vous descendez : ${d.nom}.`, 'info'); enterZone(idDonjon(s.id, 1)); save(true); break; }
    case 'danger-souterrain': {
      if(traiterDanger(G.flags,it.key,'desarme')){it.mesh.visible=false;rm();log('Vous neutralisez la dalle instable.','good');save(true,true);}break;
    }
    case 'parole': log(it.text, 'info'); break;
    case 'etal': { /* un étal du marché : prix du jour, état des stocks réels, nouvelles des convois ; on y achète des vivres */
      const et = G.zone.etals?.[it.etal], sid = currentSettlement()?.id, e = economieState(), t = e?.settlements.find((q) => q.id === sid); if (!et || !t) { log("L'étal est vide.", 'info'); break; }
      const st = etatEtal(et, t, { heure: (G.time / 60) % 24, jourSemaine: dateOf(G.time).wd, fete: festNow()?.kind, alerte: alertAt(G.zone.place?.id) }, e.convoys || [], Object.fromEntries(e.settlements.map((q) => [q.id, q.nom])));
      if (st.ouvert && st.vivres && G.etalVu === it.etal && G.time - (G.etalQuand || 0) < 30) { api.buyFood(4); G.etalQuand = G.time; break; } /* second appui : on achète */
      log(st.texte, st.ouvert && st.garni ? 'info' : 'bad'); if (st.ouvert && st.vivres) { const o = offreRation(sid, 4); if (o?.good) log(`Encore une fois pour acheter une ration (${o.price} co).`, 'info'); G.etalVu = it.etal; G.etalQuand = G.time; } break; }
    case 'abri': { const id = `abri:${it.type}:${z.id}:${it.key}`; // grange, abri à bêtes ou maison incendiée : un petit intérieur tiré de la graine du lieu
      (G.flags.abris = G.flags.abris || {})[id] = { type: it.type, w: it.w, d: it.d, exitTo: z.id, exitPos: { x: G.pos.x, z: G.pos.z, yaw: G.yaw + Math.PI } }; ouvrirAbri(id); enterZone(id); break; }
    case 'remarquable': {const s=lieuRemarquable(it.id);if(!s)break;const def=infoLieu(s),jourE=Math.floor(G.time/1440),first=examinerLieu(G.flags,s.id,jourE);log(s.name+' : '+def.texte,'info');if(first){giveXp(def.cat==='étrange'?35:15);log('Lieu étudié et inscrit sur la carte.','good');}
      // Ce que la compagnie en lit : chaque lecture a sa compétence et son lecteur ; un échec se retente le lendemain
      const e=G.flags.lieuxRemarquables[s.id],lu=lireLieu(s,def,jourE);for(const r of lu){if(r.texte)log(r.texte,r.issue==='partielle'?'dim':'info');else log(r.par+' n’en tire rien sur '+r.nom+'.','dim');}
      if(!lu.length)for(const r of Object.values(e.lectures||{}))if(r.texte)log(r.texte,'dim'); // relire ce qu'on en sait
      save(true);it.label='Relire la borne';break;}
    case 'arrivage': log(it.sens === 'arrivage' ? `On décharge ${Math.round(it.lots)} lots de ${GOODS[it.bien]?.nom.toLowerCase() || it.bien}, arrivés par la route.` : `On charge ${Math.round(it.lots)} lots de ${GOODS[it.bien]?.nom.toLowerCase() || it.bien}${it.vers ? ' pour ' + (economieState()?.settlements.find((t) => t.id === it.vers)?.nom || it.vers) : ''}.`, 'dim'); break;
    case 'epave': log(it.etat === 'boueuse' ? 'Un chariot enlisé jusqu’au moyeu. On a dételé les bêtes et emporté la charge ; il attend des jours plus secs.' : 'Un chariot versé, l’essieu rompu, les planches déjà grises. Personne n’entretient plus ce chemin : un véhicule n’y passe plus.', 'dim'); break;
    case 'convoi': { const q = convoiVisible(z, it.convoi); if (q) { G.ui.dialogue(marchandDuConvoi(it.convoi, it)); break; } if (q) log(`Le marchand transporte ${Math.round(q.qty)} lots de ${GOODS[q.good].nom.toLowerCase()} de ${q.origine} à ${q.destination}. ${q.escort ? q.escort + ' garde(s) de caravane.' : 'Sans escorte.'}${q.blocked ? ' La route est fermée.' : q.arrived ? ' Le convoi est arrivé, en attente de déchargement.' : q.moving ? ' Le convoi est en route.' : ' Le convoi se repose.'}`, 'info'); break; }
    case 'rural-enter': {const site=siteRural(it.id);if(!site)break;const base=ruralInteriorBase(site.id,it.door);(G.flags.ruralInteriors??={})[base]={site:site.id,door:it.door,snapshot:ruralRecord(populationsState(),site.id)?{...ruralRecord(populationsState(),site.id)}:null,exitTo:z.id,exitPos:{x:G.pos.x,z:G.pos.z,yaw:G.yaw+Math.PI}};decouvrirRural(G.flags,site.id,Math.floor(G.time/1440));enterZone(ruralInteriorId(base));save(true);break;}
    case 'rural': {if(!it.market)decouvrirRural(G.flags,it.id,Math.floor(G.time/1440));G.ui.dialogue(it.npc);break;}
    case 'npc': G.ui.dialogue(z.npcs.find((n) => n.id === it.npc)); break;
    case 'camp': { const NAME = { orques: 'orques', gobelins: 'gobelins', brigands: 'brigands', hommes_betes: 'hommes-bêtes', morts_vivants: 'morts-vivants', empire: "l'Empire" }[it.faction] || it.faction;
      if (it.mobile) { const q = GROUPS.get(it.mobile)?.info; if (q?.kind === 'patrouille') { log(`Une patrouille de ${q.pop} hommes de la garnison de ${q.de} ${q.etat === 'bivouac' ? 'fait halte à ' + q.vers : q.etat === 'retour' ? 'rentre de ' + q.vers : 'surveille la route de ' + q.vers}.${q.visite?' Ronde prévue : '+q.visite+'.':''}`, 'info'); break; } if (q) log(q.faction === 'empire' ? `Un détachement de ${q.pop} hommes de l'Empire ${ETAT[q.etat] || 'passe'}${q.vers ? ', du côté de ' + q.vers : ''}.` : `Une horde de ${q.pop} ${NAME} ${ETAT[q.etat] || 'rôde'}${q.vers ? ', du côté de ' + q.vers : ''}.`, q.faction === 'empire' ? 'info' : 'bad'); break; }
      const s = sitesNear(z.place.gx + it.x, z.place.gz + it.z, 30).find((q) => q.id === it.site);
      if (it.ruin || !s) { log('Des pieux calcinés, des cendres froides : il ne reste rien de ce campement.'); break; }
      if (it.faction === 'empire') { log(`Un détachement de ${s.pop} hommes de l'Empire bivouaque ici.`); break; }
      if (G.monsters.some((m) => !m.dying && m.spot === it.site && Math.hypot(m.x - it.x, m.z - it.z) < 60)) { log(`Il reste des défenseurs : le campement de ${NAME} tient encore (${s.pop} en tout).`, 'bad'); break; }
      if (it.group !== 'camp') { log(`Le bivouac est vide pour l'heure ; la horde compte encore ${s.pop} ${NAME}.`); break; }
      if (destroyCamp(it.site)) { if (Math.random() < 0.08) { const cer=Math.random()<.3?3:2, pool = Object.keys(DB.items).filter((k) => DB.items[k].type === 'grimoire' && DB.items[k].cercle === cer && availableGrimoire(k)), gid = pool[rand(0, pool.length - 1)]; if (gid) { G.bag.push(gid); log(`Dans les décombres : ${item(gid).name}.`, 'good'); } }
        const gold = 20 + Math.round(s.pop * 1.5); G.gold += gold; giveXp(60 + s.pop * 2); it.ruin = true; it.label = 'Fouiller les restes du campement'; savePop();
        log(`Vous mettez le feu aux tentes : le campement de ${NAME} est détruit, les ${s.pop} survivants se dispersent. Butin : ${gold} co.`, 'good'); }
      break; }
    case 'enter': { const zi = it.back && resolveZone(it.to); if (zi && zi.exitTo === z.id) zi.exitPos = { x: G.pos.x, z: G.pos.z, yaw: G.yaw + Math.PI }; else if (zi === false) { /* façade : sortie d'origine */ } /* porte de derrière : on ressortira par là */ enterZone(it.to, it.at); break; }
    case 'exit': {let pos=z.cfg.exitPos;const site=z.id.startsWith('donjon:')?lieuRemarquable(z.id.split(':')[1]):null,plan=site&&planArchitectureNaine(site);if(plan){const cfg=DB.zones[z.cfg.exitTo?.split('~')[0]],p=settlement(cfg?.settlement||cfg?.place)||DB.province.list.find(p=>zoneOf(p)===z.cfg.exitTo?.split('~')[0]);if(p)pos={x:plan.retour[0]-p.gx,z:plan.retour[1]-p.gz,yaw:plan.angle,reseauSurface:true};}enterZone(z.cfg.exitTo,pos);break;}
    case 'link': {
      if(!it.reseau){enterZone(it.to,{link:it.link});break;}
      const e=reseau(it.reseau);if(!e)break;
      if(it.depuis){if(seuilCondamne(guerreActuelle(),e.id,it.depuis)){log('Le guet a condamné ce seuil. Cherchez une autre entrée ou revenez après la levée de l’alerte.','info');break;}entrerReseau(G.flags,e,it.depuis);enterZone(it.to,{link:it.link});break;}
      if(!it.vers||!preparerIssueReseau(it.vers)){log('Le débouché est impraticable.','bad');break;}
      const minutes=quitterReseau(G.flags,e,it.vers);G.time+=minutes;
      if(minutes)log('Vous avez parcouru '+e.km.toFixed(1)+' km de souterrains ('+Math.round(minutes/60*10)/10+' h).','info');
      const site=lieuRemarquable(it.vers),d=descriptionSouterrain(site,G.flags.donjons[it.vers]);
      enterZone(idDonjon(it.vers,d.niveaux),{link:it.link});break;
    }
    case 'sign':
      if (!it.to) log(`Le panneau indique : « ${it.text} ».`);
      else if (resolveZone(it.to)) enterZone(it.to, it.at);
      else log('Cette route n\'est pas encore ouverte. Une extension pourra l\'ajouter.', 'dim');
      break;
    case 'gate': { // porte de ville close : la garde ouvre contre un péage, plus cher en cas d'alerte
      const al = alertAt(z.place?.id), fee = al ? 6 : 2;
      if (G.gold < fee) { log(`« ${al ? "Alerte ! Personne n'entre ni ne sort" : 'Les portes sont closes jusqu\'à l\'aube'} sans ${fee} couronnes pour le guet. »`, 'bad'); break; }
      G.gold -= fee; it.gate.openUntil = G.time + 20; sfx('door'); updateGates(true);
      log(`Le guet entrouvre la porte contre ${fee} couronnes${al ? ", non sans méfiance : l'alerte est donnée" : ''}. Elle se refermera derrière vous.`);
      break;
    }
    case 'door': G.flags.doors[it.key] = 1; z.openDoor(it.key); rm(); sfx('door'); break;
    case 'chest': {
      if (G.flags.chests[it.key]) { log('Le coffre est vide.', 'dim'); break; }
      G.flags.chests[it.key] = 1; it.label = 'Coffre vide'; sfx('coin');
      const c = (z.cfg.chests || [])[it.n] || { gold: 20, items: [] };
      G.gold += c.gold; G.bag.push(...c.items.filter((i) => DB.items[i]));
      log(`Dans le coffre : ${c.gold} couronnes${c.items.length ? ', ' + c.items.map((i) => item(i)?.name).join(', ') : ''}.`, 'good');
      break;
    }
    case 'relic': G.flags.relic = true; z.group.remove(it.mesh); z.group.remove(it.light); rm(); G.bag.push('relique'); sfx('level'); log('Vous prenez le marteau de saint Ottokar !', 'good'); hook('relic'); break;
  }
}
export function rest() {
  if (G.paused||tactical.paused) return;
  if (G.monsters.some((m) => !m.dying && !m.def.prey && (m.state === 'chase' || distTo(m) < 24))) return log('Impossible de se reposer : des ennemis rôdent.', 'bad');
  if (G.ui.bivouac) return G.ui.bivouac(); /* le soir : le site, les tâches, les cartes */
  bivouacNuit(null);
}
// --------------------------------------------------------------------------- Bivouac
// Le bivouac est un savoir-faire de la compagnie : expérience, rang et cartes sont gardés avec la partie (G.flags.bivouac).
const bivouacDe = () => (G.flags.bivouac ??= creerBivouac());
const metierBivouac = (c) => (['pretresse', 'sorcier', 'brisefer'].includes(c.cls) ? c.cls : { F: 'forestier', R: 'filou', L: 'lettre' }[vocationDe(c)] || 'soldat');
const compagnieBivouac = () => G.party.map((c) => ({ name: c.name, cls: metierBivouac(c), mort: !!c.mort, ...profilBivouac(c) })); // les savoir-faire acquis ouvrent aussi des cartes
// Le terrain et ce qui rôde : lus dans le monde tel qu'il est (météo, saison, lieu, ennemis vivants de la zone)
function terrainBivouac() { const z = G.zone, w = weatherNow(), sousTerre = !!z.indoor, habite = !sousTerre && !!z.place?.pop && Math.hypot(G.pos.x - (z.cfg.plaza?.x ?? 0), G.pos.z - (z.cfg.plaza?.z ?? 0)) < 160, vivants = G.monsters.filter((m) => !m.dying && !m.def.prey && (sousTerre || distTo(m) < 120)).length; /* ce qui rôde vraiment : sous terre tout le niveau, dehors les environs du camp ; le bétail paisible n'est pas une menace */
  const Mt = materielDeNuit((id) => G.bag.includes(id)), E = effetsMeteo(w), pluie = E.pluie, froid = E.froid || E.neige > 0; /* le temps qu'il fait vraiment ici : il peut geler une nuit de printemps et faire doux un jour d'hiver ; la tente arrête la pluie, les couvertures le froid, le bois sec donne du feu partout */
  return { terrain: { souterrain: sousTerre, habite, abri: !sousTerre && (z.cfg.biome === 'forest' || String(MARCHE.terrain?.id).startsWith('foret') || habite || Mt.abri), /* sous les arbres, où que l'on soit */ bois: !sousTerre && ((z.cfg.biome !== 'marsh' && z.cfg.biome !== 'plain' && MARCHE.terrain?.id !== 'marais') || String(MARCHE.terrain?.id).startsWith('foret') || Mt.feu), eau: z.cfg.biome === 'marsh', pluie: pluie && !(Mt.abri && !sousTerre), froid: froid && !Mt.chaleur, hostile: vivants > 0 }, brut: { pluie, froid }, materiel: Mt, menace: vivants ? Math.min(1, 0.3 + vivants / 8) : 0 }; }
export function bivouacEtat() { const B = bivouacDe(), LN = lieuDeNuit(), GN = gardesDeNuit(), cie = compagnieBivouac(), T = terrainBivouac(), r = rangDe(B.xp); return { B, rang: r, rangNom: RANGS[r].nom, suivant: RANGS[r + 1] || null, site: qualiteSite(T.terrain, r), main: tirer(B, cie, B.nuits + ':' + Math.floor(G.time / 1440), possedeObjet), taches: cie.map((c, i) => (c.mort ? null : B.taches[c.name] || tacheParDefaut(c, i))), cie, rations: G.food, menace: T.menace, permis: LN.permis, conditions: LN.site, materiel: T.materiel.objets, gardes: { manuel: !!G.flags.gardes?.manuel, couverte: GN.plan.couverte, plan: G.flags.gardes?.plan || [], tours: GN.plan.tours, sommeil: GN.plan.sommeil, vigilance: GN.moyenne, exempts: Object.fromEntries(G.party.filter(alive).map((c) => [c.name, !GN.plan.tours.some((t) => t.qui === c.name)])) }, peutGarder: r >= 4, refus: (k) => jouable(k, { rations: G.food }) }; }
export function bivouacTache(i) { const B = bivouacDe(), cie = compagnieBivouac(), c = cie[i]; if (!c || c.mort) return; const K = Object.keys(TACHES), t = B.taches[c.name] || tacheParDefaut(c, i); B.taches[c.name] = K[(K.indexOf(t) + 1) % K.length]; }
export function bivouacGarder(k) { const B = bivouacDe(); if (rangDe(B.xp) >= 4) B.gardee = B.gardee === k ? null : k; }
// Où l'on est pour la nuit : en ville ou non, ce que le lieu offre, ce que le terrain fait au camp
function lieuDeNuit() { const z = G.zone, T = terrainBivouac(), lieu = z.place?.pop ? currentSettlement() : null, bat = z.cfg?.buildings || [], a = (r) => (r === 'innkeeper' ? bat.some((b) => b.use === 'tavern') : r === 'groom' ? bat.some((b) => b.use === 'stable' && !b.dep) : r === 'priest' ? bat.some((b) => b.kind === 'temple' || b.use === 'temple') : false), w = weatherNow(), ter = MARCHE.terrain?.id, refugies = !!z.conseq?.etat?.refugies;
  return { T, permis: bivouacPermis({ habite: T.terrain.habite, souterrain: T.terrain.souterrain, refugies, auberge: a('innkeeper'), relais: a('groom') || !!lieu?.relay, temple: a('priest') || a('abbot') }),
    site: conditionsDuSite({ humide: ter === 'marais' || (effetsMeteo(w).pluie && ter === 'champ') || (w?.brouillard > 0.5), vent: ['collines', 'pierrier', 'montagne', 'plaine'].includes(ter) && (effetsMeteo(w).vent || w?.type === 'orage' || ter === 'montagne'), abri: T.terrain.abri, pente: ['pierrier', 'montagne'].includes(ter), route: !!MARCHE.terrain && ['chaussee', 'pavee', 'route', 'chemin'].includes(ter), predateurs: G.monsters.some((m) => !m.dying && m.wild && !m.def.prey && /loup|ours|lynx|sanglier|araign/.test(m.type) && distTo(m) < 200), materiel: { tente: T.materiel.abri, couvertures: T.materiel.chaleur }, survie: dansLaCompagnie('survie') || dansLaCompagnie('orientation') }) }; }
// Les tours de garde : tous les valides veillent à tour de rôle, sauf ceux qu'on exempte (G.flags.gardes.exempts)
function gardesDeNuit() { const Gd = (G.flags.gardes ??= { exempts: {} }), ex = Gd.exempts, cie = G.party.filter(alive), seul = cie.length === 1, B = bivouacDe(), w = weatherNow(), T = terrainBivouac();
  const plan = Gd.manuel ? repartirGardes(cie.map((c) => ({ nom: c.name })), { plan: Gd.plan || [] }) : repartirGardes(cie.map((c) => ({ nom: c.name, veille: seul ? ex[c.name] === false : !ex[c.name] }))); /* seul, on dort : veiller toute la nuit serait ne pas dormir — sauf si on le décide */
  const fiches = Object.fromEntries(cie.map((c) => [c.name, { perception: (stat(c, 'Int') + stat(c, 'Ag')) / 2, etat: etatFatigue(fatigueDe(c).e).id, blesse: 1 - c.hp / Math.max(1, maxHp(c)), race: c.race, guet: (B.taches[c.name] || tacheParDefaut(c, G.party.indexOf(c))) === 'guet' || aSavoir(c, 'PATROUILLE') }]));
  const V = vigilanceDeLaNuit(plan.tours, fiches, { lune: Math.max(T.materiel.lumiere ? 0.3 : 0, ((Math.floor(G.time / 1440) % 28) / 28 - 0.5) ** 2 * 4), pluie: T.brut.pluie, feu: T.terrain.bois, alarme: T.materiel.alarme }); return { plan, ...V, moyenne: Math.max(V.moyenne, T.materiel.alarme) /* sans veilleur, le fil à clochettes réveille parfois quelqu'un */ }; }
// Veille automatique : on exempte ou non chacun. Veille à la main : on règle les heures de chacun et l'ordre des tours.
export function bivouacVeille(i) { const c = G.party[i]; if (!c || c.mort) return; const ex = (G.flags.gardes ??= { exempts: {} }).exempts, seul = G.party.filter(alive).length === 1, veille = seul ? ex[c.name] === false : !ex[c.name]; if (seul) { if (veille) delete ex[c.name]; else ex[c.name] = false; } else if (veille) ex[c.name] = true; else delete ex[c.name]; }
export function bivouacGardeMode() { const Gd = (G.flags.gardes ??= { exempts: {} }); if (Gd.manuel) { Gd.manuel = false; return; } const auto = gardesDeNuit().plan.tours; Gd.plan = auto.map((t) => ({ qui: t.qui, heures: Math.max(1, Math.round(t.duree)) })); Gd.manuel = true; } /* on part de la répartition automatique */
export function bivouacGardeHeures(i, d) { const c = G.party[i], Gd = (G.flags.gardes ??= { exempts: {} }); if (!c || c.mort || !Gd.manuel) return; const P = (Gd.plan ||= []), q = P.find((x) => x.qui === c.name), autres = P.reduce((s, x) => s + (x.qui === c.name ? 0 : x.heures), 0), h = Math.max(0, Math.min(REGLES_GARDE.heures - autres, (q?.heures || 0) + d)); if (q) q.heures = h; else if (h > 0) P.push({ qui: c.name, heures: h }); Gd.plan = P.filter((x) => x.heures > 0); }
export function bivouacGardeAvancer(i) { const c = G.party[i], P = G.flags.gardes?.plan; if (!c || !P) return; const k = P.findIndex((x) => x.qui === c.name); if (k > 0) [P[k - 1], P[k]] = [P[k], P[k - 1]]; }
export function bivouacNuit(k) {
  { const L = lieuDeNuit(); if (!L.permis.ok) { log(L.permis.dit + ' Pour la nuit : ' + L.permis.conseils.join(', ') + '.', 'bad'); return false; } if (L.permis.dit) log(L.permis.dit, 'dim'); } /* on ne campe pas dans les rues */
  if (G.monsters.some((m) => !m.dying && !m.def.prey && (m.state === 'chase' || distTo(m) < 24))) { log('Impossible de se reposer : des ennemis rôdent.', 'bad'); return false; }
  const B = bivouacDe(), cie = compagnieBivouac(), T = terrainBivouac(), jour = Math.floor(G.time / 1440); if (k && (!tirer(B, cie, B.nuits + ':' + jour, possedeObjet).includes(k) || jouable(k, { rations: G.food }))) k = null;
  B.lieu = { zone: G.zone.id, x: +G.pos.x.toFixed(1), z: +G.pos.z.toFixed(1), gx: G.zone.place ? Math.round(G.zone.place.gx + G.pos.x) : null, gz: G.zone.place ? Math.round(G.zone.place.gz + G.pos.z) : null, jour: Math.floor(G.time / 1440), sousTerre: !!G.zone.indoor }; /* où la compagnie a campé : son dernier bivouac a une place dans le monde */
  const R = nuitBivouac(B, k, { compagnie: cie, terrain: T.terrain, menace: T.menace, rations: G.food, graine: B.nuits + ':' + jour + ':' + G.zone.id, maintenant: G.time }), nourri = R.rationsMangees > 0;
  G.food += R.rationsTrouvees - R.rationsMangees; G.time += R.heures * 60;
  if (R.panser) { const qui = G.party.filter(alive).sort((a, b) => cibleSoins(b) - cibleSoins(a))[0]; if (qui) for (const c of G.party) if (!c.mort && !c.soigne && (c.hp < maxHp(c) || c.hemo)) panserUn(c, qui, true); } /* celui qui tient les soins panse chacun avant la nuit */
  for (const c of G.party) { if (c.mort) continue; const mm = maxMp(c); c.mp = R.magie && c.cls === 'sorcier' ? mm : Math.max(c.mp, Math.ceil(mm * (nourri ? 0.6 : 0.3))); if (c.prog) reposLongCarriere(c.prog); /* un repos long permet de retenter une épreuve d'admission */ }
  log(`La compagnie bivouaque ${R.heures} heures (${R.site.dit.toLowerCase()}${nourri ? `, ${R.rationsMangees} ration${R.rationsMangees > 1 ? 's' : ''}` : ', sans vivres'}).`, nourri ? 'good' : 'bad'); if (k) log(`Carte jouée : ${CARTES[k].nom}.`, 'info');
  nuitMedicale({ nourri, veille: R.panser, plus: R.soin }); for (const c of G.party) c.soignePro = false;
  /* la nuit vue de près : qui veille, ce que vaut sa garde, ce qui arrive autour du camp */
  const GN = gardesDeNuit(), LN = lieuDeNuit(), wN = weatherNow(), evN = evenementsNuit({ graine: B.nuits + ':' + jour + ':' + G.zone.id, pluie: T.terrain.pluie, orage: wN?.type === 'orage', gel: !!wN?.gel && !G.zone.indoor, chaleur: T.materiel.chaleur, boisSec: T.materiel.feu, pluie: T.brut.pluie, feu: !(k && CARTES[k].effet.discret) && T.terrain.bois, abri: T.terrain.abri, predateurs: LN.site.notes.includes('des bêtes rôdent'), brigands: !G.zone.indoor && G.monsters.some((m) => !m.dying && /brigand|pillard/.test(m.type) && distTo(m) < 400), mortsVivants: G.monsters.some((m) => !m.dying && m.def.undead && (G.zone.indoor || distTo(m) < 300)), route: LN.site.visible, empire: !G.zone.indoor && !T.terrain.hostile, betes: betesLa().length, hostile: T.terrain.hostile, vigilance: GN.moyenne, fete: festNow()?.id });
  const mangent = G.zone.indoor ? 0 : rationsBetes(ecurieDe(), ['plaine', 'prairie', 'champ'].includes(MARCHE.terrain?.id)), betesNourries = G.food >= mangent; if (mangent) { G.food = Math.max(0, G.food - mangent); log(betesNourries ? `Les bêtes mangent ${mangent} ration${mangent > 1 ? 's' : ''} : il n'y a pas de pâture ici.` : 'Plus assez de vivres pour les bêtes : elles se reposent mal.', betesNourries ? 'dim' : 'bad'); }
  reposFatigue(reposDeBivouac(R.site.note, !G.zone.indoor ? false : /abri|grange/.test(G.zone.id || '')), { nourri, betesNourries, mauvaise: R.attaque || R.fatigue >= 2, plus: R.recuperation + LN.site.note * 4 + evN.reduce((s, e) => s + (e.recuperation || 0), 0) });
  for (const c of G.party) if (alive(c)) { const veille = 8 - (GN.plan.sommeil[c.name] ?? 8); if (veille > 0) fatigueDe(c).e = Math.max(0, fatigueDe(c).e - veille * 2); } /* qui a veillé a moins dormi */
  if (GN.plan.tours.length) log(`Tours de garde : ${GN.plan.tours.map((t) => `${t.qui} ${Math.floor(t.de)} h–${Math.floor(t.a)} h`).join(', ')}.`, 'dim'); else log('Personne ne veille : la compagnie dort d’un bloc.', 'dim');
  for (const e of evN) { log(e.dit, e.evite ? 'good' : e.vol || e.fuite ? 'bad' : 'dim'); if (e.vol) { const pris = Math.min(G.food, 1 + Math.floor(G.food / 4)), or = Math.floor(G.gold * 0.1); G.food -= pris; G.gold -= or; log(`Il manque ${pris} ration${pris > 1 ? 's' : ''}${or ? ` et ${or} couronnes` : ''}.`, 'bad'); } if (e.fuite) { const b = betesLa()[0]; if (b) { b.e = Math.max(0, b.e - 25); log(`${b.nom} s’est épuisée à tirer sur sa longe.`, 'bad'); } } } /* la nuit rend l'endurance selon le campement ; une mauvaise nuit en rend moins */
  if (R.rationsTrouvees) log(`On rapporte de quoi manger : ${R.rationsTrouvees} ration${R.rationsTrouvees > 1 ? 's' : ''}.`, 'good');
  for (const c of G.party) { if (c.mort) continue; const n = (R.etudiants.includes(c.name) ? 2 : 0) + (k && CARTES[k].effet.etude && c.cls === 'sorcier' ? CARTES[k].effet.etude : 0); if (n) { gagner(c, n); log(`${c.name} a étudié : +${n} d'expérience.`, 'info'); } }
  if (R.piste && G.zone.place && !G.zone.indoor && populationsState()) { const wx = G.zone.place.gx + G.pos.x, wz = G.zone.place.gz + G.pos.z; for (const r of lectureTraces(G.party, { id: B.nuits, gx: wx, gz: wz }, groupsNear(wx, wz, 1500, G.time).filter((g) => g.kind !== 'patrouille'), jour)) { if (r.texte) log(r.texte, r.issue === 'partielle' ? 'dim' : 'good'); if (r.decouverte) noterDecouverte(G.flags, { ...r.decouverte, texte: r.decouverte.texte.replace(/ de votre camp/, ' du bivouac'), jour, par: r.par }); } } // qui sait lire les traces en dit plus
  if (R.piste) { const z = G.zone, wx = (z.place?.gx ?? 0) + G.pos.x, wz = (z.place?.gz ?? 0) + G.pos.z, pres = z.place ? LIEUX.filter((s) => !G.flags.lieuxRemarquables?.[s.id]).map((s) => [Math.hypot(s.gx - wx, s.gz - wz), s]).filter((x) => x[0] < 9000).sort((a, b) => a[0] - b[0])[0] : null; if (pres && decouvrirLieu(G.flags, pres[1].id, jour)) log(`Pistes relevées : ${pres[1].name}, à ${(pres[0] / 1000).toFixed(1)} km. Le lieu est porté sur la carte.`, 'good'); else log('Les pistes alentour ne mènent nulle part de remarquable.', 'dim'); }
  if (R.xp) log(`Expérience de bivouac : +${R.xp} (${B.xp}).`, 'info'); if (R.monte) { log(`La compagnie a du métier : la voilà « ${RANGS[R.rang].nom} ». ${RANGS[R.rang].dit}`, 'good'); sfx('level'); }
  const J = R.bonus, dits = [J.toucher ? `${J.toucher > 0 ? '+' : ''}${J.toucher} pour toucher` : '', J.degats ? `+${J.degats} aux dégâts du premier coup de chacun` : ''].filter(Boolean); if (dits.length) log(`Pour la journée : ${dits.join(', ')}.`, J.toucher < 0 ? 'bad' : 'info'); if (R.fatigue >= 2) log('La compagnie est fatiguée : il lui faut une bonne nuit.', 'bad');
  if (R.attaque) { const pres = G.monsters.filter((m) => !m.dying && !m.def.prey && (G.zone.indoor || distTo(m) < 120)).sort((a, b) => distTo(a) - distTo(b)).slice(0, 4); for (const m of pres) m.state = 'chase'; if (R.surpris) for (const c of G.party) c.rec = Math.max(c.rec || 0, 2.5); log(pres.length ? (R.surpris ? 'On vous tombe dessus en plein sommeil ! Le temps de saisir les armes, ils sont là.' : 'Le guetteur donne l’alerte : on approche du camp. Aux armes !') : 'Des bruits dans la nuit ; au matin, des traces autour du camp.', 'bad'); }
  G.ui.party?.(); save(true); return R;
}
// Ce qu'on apprend en payant à boire : l'état réel des localités voisines (pénurie, dégâts, convoi attendu), ou rien
// Ce qu'on entend à l'auberge (tournée, nuit) : les faits que la salle connaît, par le même contrat que les conversations
// (horizon, relais, qualité, secrets), jamais l'état omniscient des localités voisines
const SUJETS_SALLE = ['securite', 'refugies', 'reconstruction', 'convois', 'commerce', 'rumeurs', 'garnison', 'nature'];
function rumeurAuberge(sid) { const ici = sid ? settlement(sid) : null; if (!ici && sid) return '« Rien de neuf par ici, que je sache. Mais merci pour la chope. »';
  const c = makeDialogueContext(G, api, { id: 'salle:' + (sid || G.zone?.id), name: 'la salle', title: 'Aubergiste', role: 'villager' }, null), rang = (f) => (f.news ? 2 : 0) + ((f.hops || 0) > 0 ? 1 : 0) + (f.urgency || 0.4) - SUJETS_SALLE.indexOf(f.topic) / 20;
  const f = c.facts.filter((x) => SUJETS_SALLE.includes(x.topic) && !((x.secret || 0) > 0.5) && x.day <= c.day && c.day - x.day <= (x.ttl ?? 7)).sort((a, b) => rang(b) - rang(a))[0];
  if (!f) return '« Rien de neuf par ici, que je sache. Mais merci pour la chope. »';
  const dit = minusculeInitiale(f.short || f.detail); return (f.hops || 0) > 0 || f.quality < 0.72 ? `« On raconte ${/^[aeiouéèêh]/i.test(dit) ? 'qu’' : 'que '}${dit} »` : `« ${f.short || f.detail} Voilà ce qu’on dit ici. »`; }

// --------------------------------------------------------------------------- Commandes
const keys = new Set();
const look = { dx: 0, dy: 0 }, stick = { x: 0, y: 0 };
export function initInput(canvas) {
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (tactical.active && TH && G.started && !G.paused && !G.ui.isOpen?.()) { // en vue tactique, 1 à 4 et Tab choisissent les héros (avant les raccourcis des fiches)
      if (k >= '1' && k <= '4') { const u = TH.units.find((u) => u.i === +k - 1 && heroLive(u)); if (u) TH.sel = new Set([u.i]); e.preventDefault(); return; }
      if (e.code === 'Tab') { TH.sel = new Set(TH.units.filter(heroLive).map((u) => u.i)); e.preventDefault(); return; } }
    if (G.ui.key?.(k, e)) { e.preventDefault(); return; }
    if (!G.started || G.paused) return;
    if(k==='t'&&!e.repeat){toggleTactical();e.preventDefault();return}
    if(tactical.active){
      if(e.code==='Space'){if(!e.repeat)tactical.paused=!tactical.paused;e.preventDefault();return}
      if(k==='g'){tactical.gridOn=!tactical.gridOn;return}
      if(TH&&k>='1'&&k<='4'){const u=TH.units.find(u=>u.i===+k-1&&heroLive(u));if(u)TH.sel=new Set([u.i]);e.preventDefault();return}
      if(TH&&e.code==='Tab'){TH.sel=new Set(TH.units.filter(heroLive).map(u=>u.i));e.preventDefault();return}
      if(k==='['||k===']'){tactical.angle+=(k==='['?-1:1)*Math.PI/4;return}
      if(tactical.paused)return;
    }
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); G.prompt ? interact() : attack(); }
    else if (k === 'e') interact();
    else if (k === 'f') quickCast();
    else if (k === 'r') rest();
    else if (k === 'v' && !e.repeat) changerAllure();
    else if (k >= '1' && k <= '4' && G.party[+k - 1] && alive(G.party[+k - 1])) G.sel = +k - 1;
    if (e.code.startsWith('Arrow') || e.code === 'Tab') e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  const locked = () => document.pointerLockElement === canvas;
  let down = null;
  canvas.addEventListener('mousedown', (e) => {
    if(tactical.active&&!G.paused&&(e.button===0||e.button===2)){
      e.preventDefault();const r=canvas.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width*2-1,ny=1-(e.clientY-r.top)/r.height*2;
      if(TH){heroesOrder(nx,ny,e.button,e.shiftKey);return}
      const m=e.button===0?tactical.pick(nx,ny,G.monsters):null;if(m){tactical.path=[];tactical.drawPath();tactical.target=m.id;setTarget(m)}
      else{const p=tactical.rayGround(nx,ny);if(p&&!tactical.setPath(G.pos,p))log('Passage inaccessible ou grille en construction.','dim')}
      return;
    }
    if (e.button !== 0 || G.paused) return;
    down = { x: e.clientX, y: e.clientY, moved: false, locked: locked() };
    if (!down.locked) { try { const p = canvas.requestPointerLock(); p?.catch?.(() => {}); } catch (err) { /* glisser pour regarder */ } }
  });
  canvas.addEventListener('contextmenu',e=>{if(tactical.active)e.preventDefault()});
  canvas.addEventListener('wheel',e=>{if(tactical.active){tactical.zoomBy(e.deltaY);e.preventDefault()}},{passive:false});
  addEventListener('mousemove', (e) => {
    if(tactical.active)return;
    if (locked()) { look.dx += e.movementX; look.dy += e.movementY; }
    else if (down) { look.dx += e.movementX * 1.6; look.dy += e.movementY * 1.6; if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true; }
  });
  addEventListener('mouseup', (e) => {
    if (!down || G.paused) { down = null; return; }
    if (down.locked) attack();
    else if (!down.moved && !locked()) { const r = canvas.getBoundingClientRect(); attack((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)); }
    down = null;
  });
  // Tactile : moitié gauche = déplacement, moitié droite = regard, appui bref = attaque
  const touches = {};
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if(tactical.active)return;
    for (const t of e.changedTouches) touches[t.identifier] = { sx: t.clientX, sy: t.clientY, x: t.clientX, y: t.clientY, t: performance.now(), left: t.clientX < innerWidth * 0.4, moved: false };
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const o = touches[t.identifier]; if (!o) continue;
      if (o.left) { stick.x = clamp((t.clientX - o.sx) / 50, -1, 1); stick.y = clamp((t.clientY - o.sy) / 50, -1, 1); }
      else { look.dx += (t.clientX - o.x) * 2.2; look.dy += (t.clientY - o.y) * 2.2; }
      o.x = t.clientX; o.y = t.clientY;
      if (Math.hypot(t.clientX - o.sx, t.clientY - o.sy) > 10) o.moved = true;
    }
  }, { passive: false });
  const end = (e) => {
    for (const t of e.changedTouches) {
      const o = touches[t.identifier]; if (!o) continue;
      if (o.left) { stick.x = stick.y = 0; }
      if (!o.moved && performance.now() - o.t < 350 && !G.paused) { const r = canvas.getBoundingClientRect(); attack((t.clientX - r.left) / r.width * 2 - 1, -((t.clientY - r.top) / r.height * 2 - 1)); }
      delete touches[t.identifier];
    }
  };
  canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
}
export function releasePointer() { try { document.exitPointerLock?.(); } catch (e) { /* rien */ } keys.clear(); }

// Hauteur du plancher sous un point, pour quelqu'un dont les pieds sont à la hauteur y : le sol, ou la plus haute
// surface (marche, galerie, estrade) qu'on peut atteindre d'un pas. On passe donc sous une galerie sans y être
// hissé, et on la gagne en montant son escalier, marche après marche.
const STEP = 0.5;
export function floorAt(x, z, y) {
  const zn = G.zone; let best = zn.heightAt(x, z);
  for (const q of zn.surfaces || []) {
    const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > q.hw + q.hd + 1 || Math.abs(dz) > q.hw + q.hd + 1) continue;
    const lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c; if (Math.abs(lx) > q.hw || Math.abs(lz) > q.hd) continue;
    const h = q.y0 + (q.y1 - q.y0) * (lz + q.hd) / (2 * q.hd);
    if (h <= y + STEP && h > best) best = h;
  }
  return best;
}
// --- Déplacement et fatigue ---------------------------------------------------------------------------------------------
const MARCHE = { terrain: null, age: 1, allure: 'normale', vitesse: 0, dernier: null, temps: null };
// Savoir-faire et talents du référentiel des carrières qui comptent en voyage (carrieres/catalogue.js)
const aSavoir = (c, id) => !!progressionDe(c).knowHowIds?.includes(id), aTalent = (c, branche, rang) => (progressionDe(c).learnedRankByBranch?.[branche] || 0) >= rang;
export const SAVOIRS_VOYAGE = { equitation: (c) => aSavoir(c, 'EQUITATION_BASE'), orientation: (c) => aTalent(c, 'F-SUR', 4) || aSavoir(c, 'ORIENTATION_BASE'), survie: (c) => aTalent(c, 'F-SUR', 8), dressage: (c) => aTalent(c, 'F-ANI', 3) || aSavoir(c, 'DRESSAGE_BASE'), marchandage: (c) => aTalent(c, 'R-RES', 2), commandement: (c) => aTalent(c, 'G-TAC', 5) || aSavoir(c, 'COMMANDEMENT_UNITE') };
const dansLaCompagnie = (k) => G.party.some((c) => alive(c) && SAVOIRS_VOYAGE[k](c));
const ecurieDe = () => (G.flags.ecurie ??= creerEcurie());
const betesLa = () => ecurieDe().betes.filter((b) => !b.garde);
const possedeObjet = (o) => (o === 'monture' ? betesLa().length > 0 : o === 'bete_de_bat' ? planMontures().parBete.some((q) => !q.montee && q.porte > 0) : G.bag.includes(o));
// Qui monte quoi, relu avec la charge (une fois par seconde)
const membresMarche = () => G.party.filter(alive).map((c) => ({ nom: c.name, race: c.race, M: mouvementDe(c) }));
function planMontures() { return chargeCompagnie().plan; }
// La charge de la compagnie : ce que chacun a sur lui, et les sacs communs répartis entre les valides (relue chaque seconde)
const CHARGE = { t: -1, liste: [], parNom: new Map(), plan: { cavaliers: {}, monte: false, mixte: false, bat: 0, parBete: [] } };
function chargeCompagnie() { const t = performance.now(); if (t - CHARGE.t < 1000 && CHARGE.liste.length) return CHARGE; const vivants = G.party.filter(alive), V = bonusVoyage(G.flags.bivouac, G.time);
  /* les bêtes présentes prennent d'abord les sacs ; sous terre, ce que portent les bêtes qui attendent dehors y reste */
  const E = ecurieDe(), plan = organiser(E, membresMarche()), dehors = G.zone?.indoor ? E.betes.filter((b) => b.garde && !b.garde.pension).reduce((s, b) => s + organiser({ betes: [{ ...b, garde: null }] }, []).bat, 0) : 0; CHARGE.plan = plan;
  CHARGE.liste = repartir(vivants.map((c) => ({ nom: c.name, portage: portage({ F: stat(c, 'F'), race: c.race }), porte: poidsPorte(c.equip, item) })), Math.max(0, poidsSacs({ objets: G.bag, rations: G.food, pieces: G.gold }, item) - plan.bat * (1 + Math.min(0.25, V?.charge || 0)) - dehors), V?.charge || 0); CHARGE.parNom = new Map(CHARGE.liste.map((q) => [q.nom, q])); CHARGE.t = t; return CHARGE; }
const profilFatigue = (c) => { const vivants = G.party.filter(alive), Mg = vivants.length ? vivants.reduce((a, q) => a + mouvementDe(q), 0) / vivants.length : mouvementDe(c); const enSelle = !G.zone?.indoor && !!planMontures().cavaliers[c.name]; return { enSelle, E: stat(c, 'E'), race: c.race, charge: enSelle ? 0 : fatigueDeCharge(chargeCompagnie().parNom.get(c.name)?.ratio || 0), M: mouvementDe(c), Mgroupe: enSelle ? 0 : Mg, blessures: 1 - c.hp / Math.max(1, maxHp(c)), voyage: ['forestier', 'eclaireur'].includes(c.cls) || SAVOIRS_VOYAGE.orientation(c), survie: SAVOIRS_VOYAGE.survie(c), cavalier: SAVOIRS_VOYAGE.equitation(c) }; }; /* Orientation ménage les forces ; Survie extrême atténue les intempéries ; l'équitation fait le bon cavalier */
// La compagnie se repère à son membre le plus bruyant (talents de furtivité)
let discretionT = -1, discretionV = 1; const discretionCie = () => { const t = Math.floor(G.time) + ':' + G.zone.id; if (t !== discretionT) { discretionT = t; discretionV = facteurDetection(G.party, { naturel: !G.zone.indoor && !currentSettlement() }) * (/^donjon:.+:1$/.test(G.zone.id || '') && G.flags.donjons?.[G.zone.id.slice(7, -2)]?.parDerobee ? 0.6 : 1); } return discretionV; }; // une fois par minute de jeu et par zone
// Lire un lieu remarquable avec la compagnie telle qu'elle est (competences-terrain.js) : lectures notées sur le lieu,
// découvertes portées au carnet (journal, carte, faits) ; XP pour une lecture réussie
function lireLieu(s, def, jour) {
  const e = G.flags.lieuxRemarquables[s.id], dj = descriptionSouterrain(s, G.flags.donjons?.[s.id]), D = dj && DONJONS[dj.type];
  const habitants = D ? [...new Set(D.monstres.map((m) => DB.monsters[m[0]]?.name).filter(Boolean))].map((n) => n.toLowerCase() + 's') : [];
  const groupes = populationsState() ? groupsNear(s.gx, s.gz, 3000, G.time).filter((g) => g.kind !== 'patrouille').map((g) => ({ ...g, d: Math.hypot(g.gx - s.gx, g.gz - s.gz) })) : [];
  const L = lectureLieu(G.party, { site: s, info: def, patine: profilPatine(s), souterrain: dj, nain: architectureNaine(s), habitants, groupes, jour }, e.lectures || {});
  for (const r of L) { (e.lectures ??= {})[r.id] = { issue: r.issue, jour, par: r.par, texte: r.texte || null };
    if (r.decouverte) noterDecouverte(G.flags, { ...r.decouverte, jour, par: r.par, lieuNom: s.name.split(' · ')[0] });
    if (r.passage) (G.flags.donjons ??= {})[s.id] = { ...G.flags.donjons?.[s.id], passage: true };
    if (r.texte && r.issue !== 'partielle' && r.premiere) giveXp(5); } // l'expérience une fois par lecture (traces et horizon se relisent)
  return L;
}
const contexteFatigue = () => { const w = weatherNow(), dehors = !G.zone.indoor; return { voyage: bonusVoyage(G.flags.bivouac, G.time), pluie: dehors && effetsMeteo(w).pluie, froid: dehors && effetsMeteo(w).froid, chaleur: dehors && effetsMeteo(w).chaleur, vent: dehors && effetsMeteo(w).vent, faim: G.food <= 0 }; };
// Le terrain sous les pieds du groupe (relu cinq fois par seconde : la voie la plus proche, le milieu, la culture, la pente)
function terrainIci(f = 0, s = 0) { const z = G.zone; if (z.indoor) return terrainSous({ interieur: true }); const x = G.pos.x, zz = G.pos.z, combat = G.monsters.some((m) => !m.dying && !m.gone && m.state === 'chase');
  let voie = null; for (const r of z.roadSegs || []) { const vx = r.bx - r.ax, vz = r.bz - r.az, L = vx * vx + vz * vz || 1, t = clamp(((x - r.ax) * vx + (zz - r.az) * vz) / L, 0, 1); if (Math.hypot(x - r.ax - vx * t, zz - r.az - vz * t) < r.w / 2 + 0.6 && (!voie || r.w > voie.w)) voie = r; }
  const bourg = z.place?.pop && (z.roadsOut?.length ? Math.hypot(x, zz) < Math.min(...z.roadsOut.map((r) => Math.hypot(r.x, r.z))) : Math.hypot(x, zz) < 60); /* dans le bourg : la rue, sans bonus */
  const gx = (z.place?.gx ?? 0) + x, gz = (z.place?.gz ?? 0) + zz, h = (a, b) => z.heightAt(x + a, zz + b), sn = Math.sin(G.yaw), cs = Math.cos(G.yaw), l = Math.hypot(f, s) || 1, ux = (-sn * f + cs * s) / l, uz = (-cs * f - sn * s) / l;
  const w = weatherNow(), Em = effetsMeteo(w), neige = !bourg && !voie && Em.neige > 0, pente = f || s ? (h(ux * 2, uz * 2) - h(-ux * 2, -uz * 2)) / 4 : 0, raideur = Math.hypot(h(3, 0) - h(-3, 0), h(0, 3) - h(0, -3)) / 6;
  if (bourg) return terrainSous({ rue: true, pente, combat });
  return terrainSous({ voie: voie ? { tier: voie.e?.tier || (voie.e?.cls === 'grande' ? 'grande' : voie.e?.cls === 'route' ? 'route' : 'chemin'), surf: voie.surf, state: voie.state || (Em.boue > 0.6 ? 'boueuse' : undefined) /* forte pluie : les voies de terre deviennent boueuses */ } : null, biome: z.place ? biomeAt(gx, gz) : null, culture: z.place && !voie ? landUse(gx, gz)?.kind : null, pente, raideur, neige, gue: !voie && z.place ? (() => { const r = riverNear(gx, gz); return !!r && r.d < r.w; })() : false, combat }); } /* dans l'eau hors d'une voie : un gué */
function deplacementIci(dt, f, s) { const vivants = G.party.filter(alive), fats = vivants.map(fatigueDe); MARCHE.age += dt; if (MARCHE.age > 0.2 || !MARCHE.terrain) { MARCHE.terrain = avecCarte(terrainIci(f, s), bonusVoyage(G.flags.bivouac, G.time)); MARCHE.age = 0; }
  let allure = G.flags.allure && ALLURES[G.flags.allure] ? G.flags.allure : 'normale'; if (keys.has('ShiftLeft') || keys.has('ShiftRight')) allure = 'sprint';
  if (ALLURES[allure].souffle > 0 && !fats.every(peutForcer)) { if (allure !== 'sprint' && G.flags.allure === allure) { G.flags.allure = 'rapide'; log('À bout de souffle : la compagnie reprend le pas.', 'dim'); } allure = fats.every((q) => etatFatigue(q.e).effort) ? 'rapide' : 'normale'; } /* le groupe court au souffle du plus court */
  const E = ecurieDe(), plan = G.zone.indoor ? null : planMontures(), mc = mouvementCompagnie(E, membresMarche(), plan, MARCHE.terrain.id), betes = mc.monte ? Object.values(plan.cavaliers).map((id) => E.betes.find((b) => b.id === id)) : [];
  MARCHE.monte = mc.monte; MARCHE.allure = allure; MARCHE.vitesse = Math.min(REGLES_MONTURES.vitesseMax, vitesseGroupe([mc.M], MARCHE.terrain, allure, (mc.monte ? malusGroupe(betes.map((b) => ({ e: b.e }))) : malusGroupe(fats)) * (mc.monte ? 1 : vitesseDeCharge(chargeCompagnie().liste.map((q) => q.ratio))))); return MARCHE; } /* montée, la compagnie va au pas de ses bêtes et à leur fatigue ; à pied ou mixte, à celui des marcheurs */
function fatiguerMarche(metres, dt, D) { const ctx = contexteFatigue(), jour = Math.floor(G.time / 1440), presse = G.monsters.some((m) => !m.dying && !m.gone && m.state === 'chase'); /* tant qu'un ennemi vous presse, le souffle revient mal */ for (const c of G.party) { if (!alive(c)) continue; const fat = fatigueDe(c), avant = etatFatigue(fat.e), P = profilFatigue(c), s0 = fat.s; marcher(fat, { metres, secondes: dt, terrain: D.terrain, allure: P.enSelle ? { ...ALLURES[D.allure], souffle: 0 } : ALLURES[D.allure], facteur: facteurPersonnel(P, P.survie ? { ...ctx, pluie: false, froid: false } : ctx) * (1 - allegementMarche(c, P.survie ? {} : ctx)) /* talents de marche ; la météo déjà neutralisée par Survie ne compte pas deux fois */ * (P.enSelle ? (P.cavalier ? REGLES_MONTURES.cavalier.fatigue : REGLES_MONTURES.cavalier.sansEquitation) : 1) }); if (presse) souffleSousPression(fat, s0); direEtat(c, avant, fat); }
  /* les bêtes présentes marchent aussi : la même règle, avec leur Endurance et ce qu'elles portent */
  if (!G.zone.indoor && metres > 0) { const plan = planMontures(), dresseur = dansLaCompagnie('dressage'); /* qui sait mener les bêtes les ménage */ for (const q of plan.parBete) { const b = ecurieDe().betes.find((x) => x.id === q.id); if (!b) continue; const pb = profilBete(b, { montee: q.montee, porte: q.montee ? 0 : Math.min(q.porte, poidsSacs({ objets: G.bag, rations: G.food, pieces: G.gold }, item)), jour }), fb = { s: 100, e: b.e }, av = etatFatigue(b.e); marcher(fb, { metres, secondes: dt, terrain: D.terrain, allure: { ...ALLURES[D.allure], souffle: 0 }, facteur: facteurPersonnel({ E: pb.E, charge: pb.charge }, { pluie: ctx.pluie && !pb.couverture, froid: ctx.froid && !pb.couverture }) * (dresseur ? REGLES_MONTURES.dressage : 1) }); b.e = fb.e; const ap = etatFatigue(b.e); if (ap.seuil < av.seuil && ap.id !== 'en_forme') log(`${b.nom} (${ANIMAUX[b.type].nom}) ${ap.id === 'fatigue' ? 'fatigue' : ap.id === 'tres_fatigue' ? 'peine à suivre' : 'n’en peut plus'}.`, ap.id === 'fatigue' ? 'dim' : 'bad'); } } }
function direEtat(c, avant, fat) { const e = etatFatigue(fat.e); if (e !== avant) { if (e.seuil < avant.seuil) { const r = remarque(c.name, e.id, G.time); if (r) log(r, e.id === 'fatigue' ? 'dim' : 'bad'); } G.ui.party?.(); } }
// Le temps qui passe sans dormir pèse aussi ; les sauts d'horloge (nuit, trajet) sont comptés par le repos lui-même
function veilleFatigue() { const t = G.time; if (MARCHE.temps != null) { const d = t - MARCHE.temps; if (d > 0 && d <= 30) { const ctx = contexteFatigue(); for (const c of G.party) { if (!alive(c)) continue; const fat = fatigueDe(c), avant = etatFatigue(fat.e); veiller(fat, d / 60, facteurPersonnel(profilFatigue(c), ctx)); direEtat(c, avant, fat); } } } MARCHE.temps = t; }
function reposFatigue(type, o) { for (const c of G.party) if (!c.mort) reposer(fatigueDe(c), type, o); for (const b of betesLa()) { const fb = { s: 100, e: b.e }; reposer(fb, type === 'auberge' || type === 'chambre' ? 'grange' : type, { ...o, nourri: o?.betesNourries ?? o?.nourri }); b.e = Math.min(100, b.e + Math.max(0, fb.e - b.e) * (REPOS_BETES[b.type] ?? 1)); } /* les bêtes se reposent avec la compagnie */ MARCHE.temps = G.time; G.ui.party?.(); }
let lampeDeRue = null; let suiteMontures = null, dehorsIci = null, capMarche = 0; /* les bêtes visibles ; la dernière place de la compagnie dehors */
function montrerMontures(dt, light) { VUE.x = G.pos.x; VUE.z = G.pos.z; const E = G.flags.ecurie; if (!E?.betes.length && !suiteMontures) return; suiteMontures ??= creerSuite(scene); if (!G.zone.indoor) { if (dehorsIci && dehorsIci.zone === G.zone.id) { const dx = G.pos.x - dehorsIci.x, dz = G.pos.z - dehorsIci.z; if (Math.hypot(dx, dz) > 0.03) capMarche = Math.atan2(-dx, -dz); } else capMarche = G.yaw; dehorsIci = { zone: G.zone.id, x: G.pos.x, z: G.pos.z }; } /* les bêtes suivent le sens de la marche, pas celui du regard : on peut se retourner pour les voir */
  const plan = planMontures(); suiteMontures.update(dt, { betes: (E?.betes || []).map((b) => ({ ...b, montee: !!plan.parBete.find((q) => q.id === b.id)?.montee })), pos: G.pos, yaw: capMarche, heightAt: (x, z) => G.zone.heightAt(x, z), indoor: !!G.zone.indoor, zone: G.zone.id, light, vitesse: MARCHE.vitesse, repos: false }); }
// Les bêtes n'entrent ni dans les maisons ni sous terre : elles attendent dehors, et on les retrouve en ressortant
function attenteMontures(avant, z) { const E = G.flags.ecurie; if (!E?.betes.length) return; const jour = Math.floor(G.time / 1440); CHARGE.t = -1;
  if (z.indoor && avant && !avant.indoor) { const ou = dehorsIci && dehorsIci.zone === avant.id ? dehorsIci : { x: null, z: null }, n = laisser(E, { zone: avant.id, lieu: 'attente', x: ou.x != null ? +(ou.x + 2.5).toFixed(1) : null, z: ou.z != null ? +(ou.z + 1.5).toFixed(1) : null }, jour); /* elles restent là où l'on est entré */ if (n) log(n > 1 ? `Les ${n} bêtes attendent dehors, entravées.` : 'La bête attend dehors, entravée.', 'dim'); }
  else if (!z.indoor) { const r = reprendre(E, (g) => !g.pension); if (r.n) log(r.n > 1 ? 'On retrouve les bêtes où on les avait laissées.' : 'On retrouve la bête où on l’avait laissée.', 'dim'); } }
// Halte et pause repas : on souffle, on mange ; l'endurance revient un peu, jamais comme après une nuit
function haltePossible() { if (G.monsters.some((m) => !m.dying && !m.def.prey && (m.state === 'chase' || distTo(m) < 24))) { log('Impossible de faire halte : des ennemis rôdent.', 'bad'); return false; } return true; }
export function halte() { if (!haltePossible()) return false; G.time += REGLES_FATIGUE.halte.minutes; reposFatigue('halte'); log(`Courte halte : ${REGLES_FATIGUE.halte.minutes} minutes pour reprendre son souffle.`, 'dim'); save(true); return true; }
export function pauseRepas() { if (!haltePossible()) return false; const p = peutManger(G.flags.repas, G.time); if (!p.ok) { log(p.dit, 'dim'); return false; } if (G.food < 1) { log('Plus de vivres : la pause ne nourrit personne.', 'bad'); return false; }
  G.food -= 1; G.time += 30; G.flags.repas = noterRepas(G.flags.repas, G.time); reposFatigue('repas'); log('Pause repas : une demi-heure, une ration. On repart un peu remis — il faudra tout de même dormir.', 'good'); save(true); return true; }
export function changerAllure(k) { const i = ORDRE_ALLURES.indexOf(G.flags.allure || 'normale'); G.flags.allure = k && ALLURES[k] ? k : ORDRE_ALLURES[(i + 1) % ORDRE_ALLURES.length]; log(`Allure : ${ALLURES[G.flags.allure].nom}.`, 'dim'); return G.flags.allure; }
export function etatMarche() { const vivants = G.party.filter(alive); return { allure: MARCHE.allure, allureNom: ALLURES[MARCHE.allure]?.nom, choisie: G.flags.allure || 'normale', terrain: MARCHE.terrain, vitesse: +MARCHE.vitesse.toFixed(2), monte: !!MARCHE.monte, montures: ecurieDe().betes.map((b) => ({ id: b.id, nom: b.nom, type: b.type, espece: ANIMAUX[b.type].nom, familles: famillesDe(b.type), equip: b.equip, etat: etatFatigue(b.e).nom, endurance: Math.round(b.e), garde: b.garde, montee: !!planMontures().parBete.find((q) => q.id === b.id)?.montee, porte: planMontures().parBete.find((q) => q.id === b.id)?.porte || 0 })), cavaliers: planMontures().cavaliers, charge: chargeCompagnie().liste, carte: bonusVoyage(G.flags.bivouac, G.time), groupe: G.party.map((c) => ({ nom: c.name, M: mouvementDe(c), charge: chargeCompagnie().parNom.get(c.name)?.etat || null, souffle: Math.round(fatigueDe(c).s), endurance: Math.round(fatigueDe(c).e), etat: etatFatigue(fatigueDe(c).e).nom, facteur: facteurPersonnel(profilFatigue(c), contexteFatigue()) })), pire: vivants.length ? etatFatigue(Math.min(...vivants.map((c) => fatigueDe(c).e))) : null }; }
function updatePlayer(dt) {
  if(tactical.active&&TH){look.dx=look.dy=0;stick.x=stick.y=0;updateHeroes(dt,1);G.y=floorAt(G.pos.x,G.pos.z,G.y??G.zone.heightAt(G.pos.x,G.pos.z));camera.position.set(G.pos.x,G.y+EYE,G.pos.z);camera.rotation.set(0,G.yaw,0);torch.position.copy(camera.position);return}
  if(tactical.active){
    look.dx=look.dy=0;stick.x=stick.y=0;
    const p=tactical.path[0];
    if(p){const dx=p.x-G.pos.x,dz=p.z-G.pos.z,d=Math.hypot(dx,dz),step=Math.min(d,6*dt);
      if(d<.13){tactical.path.shift();if(!tactical.path.length)tactical.drawPath()}
      else {const x=G.pos.x+dx/d*step,z=G.pos.z+dz/d*step;const mob=G.monsters.some(m=>!m.dying&&!m.gone&&Math.hypot(x-m.x,z-m.z)<rayonUnite(m)+.48);if(!mob&&!blocked(x,z,.48)){G.pos.x=x;G.pos.z=z;G.yaw=Math.atan2(-dx,-dz)}else {tactical.path=[];tactical.drawPath();log('Le passage est bloqué.','dim')}}
    }
    tacAttackTimer-=dt;if(tacAttackTimer<=0&&tactical.target){tacAttackTimer=.22;const m=G.monsters.find(m=>m.id===tactical.target&&!m.dying&&!m.gone);if(!m)tactical.target=null;else if(los(G.pos.x,G.pos.z,m.x,m.z)&&(distTo(m)<=3.4+m.def.h*.4||distTo(m)<=45&&G.party.some(c=>alive(c)&&c.equip.ranged)))attack()}
    // La caméra subjective reste le point de référence des projectiles et de la météo.
    G.y=floorAt(G.pos.x,G.pos.z,G.y??G.zone.heightAt(G.pos.x,G.pos.z));camera.position.set(G.pos.x,G.y+EYE,G.pos.z);camera.rotation.set(0,G.yaw,0);torch.position.copy(camera.position);return
  }
  G.yaw -= look.dx * 0.0024; G.pitch = clamp(G.pitch - look.dy * 0.0024, -1.2, 1.2); look.dx = look.dy = 0;
  if (keys.has('ArrowLeft')) G.yaw += 2.3 * dt;
  if (keys.has('ArrowRight')) G.yaw -= 2.3 * dt;
  let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - stick.y;
  let s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + stick.x;
  const l = Math.hypot(f, s);
  if (l > 1) { f /= l; s /= l; }
  if (G.ride) { f = 0; s = 0; } // en diligence, on regarde le paysage
  /* vitesse : le Mouvement du groupe × le terrain sous ses pieds × l'allure × ce que la fatigue retire (deplacement.js) */
  const D = deplacementIci(dt, f, s), sp = D.vitesse * dt, sn = Math.sin(G.yaw), cs = Math.cos(G.yaw), x0 = G.pos.x, z0 = G.pos.z;
  const dx = (-sn * f + cs * s) * sp, dz = (-cs * f - sn * s) * sp;
  if (!blocked(G.pos.x + dx, G.pos.z, 0.6)) G.pos.x += dx;
  if (!blocked(G.pos.x, G.pos.z + dz, 0.6)) G.pos.z += dz;
  fatiguerMarche(Math.hypot(G.pos.x - x0, G.pos.z - z0), dt, D);
  if (l > 0.1) G.bob += dt * 9;
  if (G.ride) updateRide(dt);
  const fl = G.ride ? G.y : floorAt(G.pos.x, G.pos.z, G.y ?? 1e9 * 0 + G.zone.heightAt(G.pos.x, G.pos.z)); // on monte d'un pas, on redescend en tombant
  if (!G.ride) G.y = G.y == null || fl >= G.y ? (G.y == null ? fl : Math.min(fl, G.y + 9 * dt)) : Math.max(fl, G.y - 11 * dt);
  camera.position.set(G.pos.x, G.y + EYE + (G.flags.lift || 0) + (MARCHE.monte && !G.zone.indoor ? 0.75 : 0) + Math.sin(G.bob) * (MARCHE.monte ? 0.09 : 0.05), G.pos.z); /* en selle, on voit de plus haut */
  camera.rotation.set(G.pitch, G.yaw, 0);
  torch.position.copy(camera.position);
  if (G.zone.indoor) { // cartographie automatique
    const ex = (G.flags.explored[G.zone.id] = G.flags.explored[G.zone.id] || {});
    const CS = G.zone.cs, c0 = Math.floor(G.pos.x / CS), r0 = Math.floor(G.pos.z / CS);
    for (let r = r0 - 3; r <= r0 + 3; r++) for (let c = c0 - 3; c <= c0 + 3; c++) {
      if (ex[c + ',' + r] === 2 || G.zone.solidAt((c + 0.5) * CS, (r + 0.5) * CS) || !los(G.pos.x, G.pos.z, (c + 0.5) * CS, (r + 0.5) * CS)) continue;
      ex[c + ',' + r] = 2; // case ouverte vue : on révèle aussi les murs qui la bordent
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (c + i) + ',' + (r + j); if (!ex[k]) ex[k] = 1; }
    }
  }
}

// Portes de ville : closes de 21 h à 6 h, et tant qu'une alerte est donnée sur le lieu (api.alert).
// Une alerte : G.flags.alerts[idDuLieu] = minute de jeu jusqu'à laquelle elle dure.
// La fête du jour là où se trouve la compagnie (voir people.js), ou null
export const festNow = () => { const z = G.zone, id = z?.place?.id; if (!id) return festival(G.time, null); const base = DB.zones[z.id.split('~')[0]]; return festival(G.time, { id, name: z.place.name }, base?.role); };
const fearMoons = () => (festNow()?.kind === 'crainte' ? 'pleines' : null);
// Décor de fête sur la place : tables dressées, bannières, feu de joie à la nuit. Posé et retiré selon le jour.
let festKey = '', festLog = '';
function updateFestival() {
  const z = G.zone; if (!z || z.indoor) return;
  const f = festNow(), hour = (G.time / 60) % 24, night = hour >= 19 || hour < 2, key = z.id + ':' + (f ? f.id + (f.fire && night ? ':feu' : '') : '');
  if (key === festKey && (z.festGroup || !f)) return;
  const lk = f ? z.id + f.id + Math.floor(G.time / 1440) : ''; if (f && lk !== festLog) { festLog = lk; log(`Aujourd'hui, c'est ${f.name} : ${f.text}.`, f.kind === 'crainte' ? 'bad' : 'good'); }
  festKey = key;
  if (z.festGroup) { z.group.remove(z.festGroup); z.festGroup = null; }
  const pz = z.cfg.plaza; if (!f || f.kind === 'crainte' || !pz) return;
  const grp = new THREE.Group(), put = (model, x, zz, ry = 0, s = 1, y = 0) => { const o = prop(model, s); if (!o) return; o.position.set(x, z.heightAt(x, zz) + y, zz); o.rotation.y = ry; grp.add(o); };
  const n = Math.max(3, Math.min(8, Math.round(pz.r / 3))), r = Math.max(3.2, pz.r * 0.55);
  for (let k = 0; k < n; k++) { // tables du banquet en rond, garnies
    const a = k / n * 6.283 + 0.3, x = pz.x + Math.cos(a) * r, zz = pz.z + Math.sin(a) * r;
    put('t_table_long', x, zz, -a + Math.PI / 2, 1.15);
    for (const [m, o] of [['t_food_ham', -0.5], ['t_food_bread', 0], ['t_pitcher', 0.45], ['t_food_pie', -0.2]].slice(0, 2 + (k % 3))) put(m, x + Math.sin(a) * o, zz - Math.cos(a) * o, a, 1.3, 0.92);
    put('t_keg', pz.x + Math.cos(a + 0.35) * (r + 1.6), pz.z + Math.sin(a + 0.35) * (r + 1.6), a, 1.2);
  }
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, rr = pz.r + 0.5; put(k % 2 ? 'q_banner_1' : 'q_banner_2', pz.x + Math.cos(a) * rr, pz.z + Math.sin(a) * rr, -a - Math.PI / 2, 1.2); } // bannières au bord de la place
  if (f.fire && night) { // feu de joie
    const fx = pz.x + 2.5, fz = pz.z - 2.5, y = z.heightAt(fx, fz);
    for (let k = 0; k < 5; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.4, 6), new THREE.MeshLambertMaterial({ color: 0x3a2a1c })); lg.position.set(fx, y + 0.9, fz); lg.rotation.set(0.55, k * 1.257, 0); grp.add(lg); }
    for (const [h, rad, col] of [[2.6, 1.0, 0xff7a1a], [1.8, 0.65, 0xffc040], [1.1, 0.35, 0xfff0a0]]) { const fl = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 })); fl.position.set(fx, y + 0.4 + h / 2, fz); fl.userData.flame = h; grp.add(fl); }
    const li = new THREE.PointLight(0xff9040, 60, 45, 1.2); li.position.set(fx, y + 2.5, fz); grp.add(li);
  }
  z.festGroup = grp; z.group.add(grp);
}
export const alertAt = (placeId) => {if(!placeId)return false;const p=settlement(placeId);return (G.flags.alerts?.[placeId]||0)>G.time||!!p&&defenseLocale(populationsState(),placeId,sectorAt(p.gx,p.gz)).alerte;};
export const gatesClosed = () => { const h = hourOf(), f = festNow(); return (f?.kind === 'crainte' ? h >= 17 || h < 7 : f?.kind === 'joie' ? h >= 23.5 || h < 6 : h >= 21 || h < 6) || alertAt(G.zone?.place?.id); }; // jour de crainte : on ferme tôt ; jour de fête : tard
// Politique stable : pas de remontée automatique des distances en pleine session.
const FLUIDE = creerReglageRendu(), FLOU = { voulu: false, actif: false, passe: null, densite:creerDensiteFlou(),zone:null,reglages:null }; /* flou des lointains : coupé par défaut (retour du joueur : il masquait le lointain) ; api.flou(true) le rétablit */
function updateDetail(dtReel) {
  const z = G.zone;
  if (!z?.stream?.setDetail || tactical.active) return;
  const n = observerRendu(FLUIDE,dtReel);
  if (z.stream.detail().qualite !== n) z.stream.setDetail(n);
}
let gateState = null;
// Contrôle aux portes. Quand la compagnie franchit une grande porte vers l'intérieur, de jour, le guet l'arrête parfois :
// une fois au plus par porte et par jour, plus souvent dans une ville qu'au château. Dans les villes, on paie l'octroi.
function controleAuxPortes() { const z = G.zone; if (!z?.gates?.length || tactical.active) return; const day = Math.floor(G.time / 1440);
  for (const q of z.gates) { if (!q.main || q.nx == null) continue; const dx = G.pos.x - q.x, dz = G.pos.z - q.z; if (Math.hypot(dx, dz) > 7) { q.cote = null; continue; }
    const cote = dx * q.nx + dz * q.nz > 0 ? 1 : -1, avant = q.cote; q.cote = cote; if (avant !== 1 || cote !== -1 || q.controle === day || gatesClosed()) continue; q.controle = day; // on vient de passer du dehors au dedans
    const pop = z.place ? gamePop(z.place) : 0, ville = pop >= 1000; if (Math.random() > (ville ? 0.45 : 0.3)) continue;
    const blesse = G.party.find((c) => !c.mort && c.blessures?.length), nom = z.place?.name || 'la ville'; sfx('door');
    log(`« Halte ! » Le guet de ${nom} arrête la compagnie${G.party.length > 1 ? ' et dévisage chacun' : ''} : d'où venez-vous, qu'apportez-vous ?`, 'info');
    if (blesse) log(`« ${blesse.name} est mal en point. Voyez ${ville ? 'le chirurgien-barbier, sur la place, ou le prêtre' : 'le prêtre'}. »`, 'dim');
    if (ville && G.gold >= 1) { G.gold -= 1; log("« C'est une couronne d'octroi. Passez. »", 'dim'); } else log(ville ? '« Pas un sou ? Passez, mais on vous aura à l\'œil. »' : '« Rien à signaler. Passez. »', 'dim'); } }
function updateGates(force) {
  const z = G.zone; if (!z?.gates?.length) return;
  const closed = gatesClosed(), key = z.id + closed;
  if (!force && key === gateState && !z.gates.some((q) => q.openUntil)) return;
  if (key !== gateState && gateState && gateState.startsWith(z.id)) log(closed ? (alertAt(z.place?.id) ? "Le tocsin sonne : on ferme les portes de la ville !" : 'La nuit tombe : on ferme les portes de la ville.') : 'On rouvre les portes de la ville.', 'dim');
  gateState = key;
  for (const q of z.gates) {
    if (q.openUntil && q.openUntil <= G.time && Math.hypot(G.pos.x - q.x, G.pos.z - q.z) > 4) q.openUntil = 0; // elle ne se referme pas sur la compagnie
    const shut = closed && !q.openUntil;
    q.leaf.visible = shut; if (q.ouverts) q.ouverts.visible = !shut; q.solid.off = !shut;
  }
  for (const it of z.interactables) if (it.kind === 'gate') it.hidden = !(closed && !it.gate.openUntil);
}
// Lointains : au-delà de la brume, le relief qui domine le joueur de plusieurs centaines de mètres se détache sur le
// ciel, comme une silhouette bleutée (montagnes vues de la plaine, sommets voisins vus d'un col). C'est un panorama
// ramené à moins de 400 m de la caméra, recalculé tous les 250 m de marche.
// Le panorama V7 utilise le relief réel, en grilles absolues. L'annonce des sommets
// demeure indépendante du détail graphique et de ses budgets.
const SKY={at:null,last:'',zone:null};
function updateSkyline(c,dt,jour){
  const z=G.zone;
  if(z?.horizon)z.horizon.actualiser(G.pos.x,G.pos.z,{ciel:c,brume:weather.cur.fog,jour,dt,tactique:tactical.active});
  if(!z||z.indoor||!z.place||weather.cur.fog<.75)return;
  const gx=z.place.gx+G.pos.x,gz=z.place.gz+G.pos.z;
  if(SKY.zone!==z.id||!SKY.at||Math.hypot(gx-SKY.at[0],gz-SKY.at[1])>250){
    SKY.zone=z.id;SKY.at=[gx,gz];
    const f=mountainFeatures(gx,gz,320).sort((p,q)=>Math.hypot(p.gx-gx,p.gz-gz)-Math.hypot(q.gx-gx,q.gz-gz))[0],key=f?f.name:'';
    if(key&&key!==SKY.last)log(`Vous atteignez ${f.label==='aiguille'?"l'aiguille":(['selle','brèche','dent','cime'].includes(f.label)?'la ':'le ')+f.label} ${f.name}, ${f.alt.toLocaleString('fr-FR')} m.`,'info');
    SKY.last=key;
  }
}
function updateSky(dt = 0.016) {
  const cycle=cycleSoleil(hourOf()), f=cycle.jour,dusk=cycle.crepuscule;
  // La nuit, la clarté vient des deux lunes : Mannslieb selon sa phase, Morrslieb selon son caprice (et elle verdit le pays)
  const mo = moons(G.time, fearMoons()), night = 1 - f, ml = mo.light * night, nightSky = new THREE.Color(0x05070f).lerp(new THREE.Color(0x1b2740), Math.min(1, mo.light * 1.5)).lerp(new THREE.Color(0x12301c), mo.green * 0.5);
  const c = weather.tint(nightSky.lerp(new THREE.Color(0xa4bccc), f).lerp(new THREE.Color(0xd88a50), dusk * 0.5));
  scene.background.copy(c); scene.fog.color.copy(c);
  // météo : lumière, brume et précipitations du pays traversé
  const wl = weather.update(dt, weatherNow(), camera, G.zone.group, f, G.time), marsh = G.zone.cfg.biome === 'marsh';
  scene.fog.far = (marsh ? 130 : 275) * weather.cur.fog; /* par temps clair, on voit le relief jusqu'au bord du terrain bâti */ scene.fog.near = Math.min(marsh ? 12 : 45, scene.fog.far * 0.2);
  updateSkyline(c,dt,f);
  updatePopulations(dt); updateGroups(dt, 0.35 + 0.65 * f);
  const profil=profilLumiere(cycle,mo,weather.cur.grey,wl);
  G.zone.profilLumiere=profil;
  hemi.intensity=profil.diffuse;sun.intensity=profil.soleil;
  sun.position.set(...cycle.direction).multiplyScalar(100);
  sun.color.set(0xfff0d0).lerp(new THREE.Color(0xffb875),dusk);
  G.zone.stream?.setLight(profil.feuillage);
  hemi.color.set(0xdfe8ff).lerp(new THREE.Color(0xcfd6e6), night * 0.6).lerp(new THREE.Color(0x9fe08a), night * mo.green * 0.6);
  sky.update(G.time, camera, Math.max(0, night * 1.4 - 0.4), weather.cur.grey, false, fearMoons(),G.zone.horizon?300:1);
  return profil.acteurs;
}

// --------------------------------------------------------------------------- Boucle
let last = 0, autosave = 0, hudT = 0;
export function frame(now) {
  requestAnimationFrame(frame);
  const dtReel = (now - last) / 1000 || 0, dt = Math.min(0.05, dtReel); last = now; regard.x = G.pos.x; regard.z = G.pos.z; regard.actif = !!G.zone && !tactical.active; /* d'où l'on regarde : niveau de détail des personnages */ if (G.started && !G.paused) updateDetail(dtReel);
  if (!G.started || !G.zone) return;
  const t = now / 1000;
  if (!G.paused&&!tactical.paused) {
    G.time += dt * (G.flags.clock || CLOCK);
    for (const c of G.party) c.rec = Math.max(0, c.rec - dt);
    updateWounds(dt); controleAuxPortes();
    updateCasting(dt);
    for (const b in G.buffs) G.buffs[b] = Math.max(0, G.buffs[b] - dt);
    if (!alive(G.party[G.sel]) || G.party[G.sel].rec > 0) advanceSel();
    updatePlayer(dt); veilleFatigue();
    if(G.zone.dangers?.length)for(const d of G.zone.dangers){
      if(G.flags.dangersSouterrains?.[d.key])continue;
      const units=tactical.active&&TH?TH.units:[{x:G.pos.x,z:G.pos.z,i:G.sel}];
      if(!d.flair&&units.some(q=>Math.hypot(q.x-d.x,q.z-d.z)<3)){const sent=G.party.find(c=>alive(c)&&effet(c,'danger')>0);if(sent){d.flair=true;log(sent.name+' sent le danger : une dalle instable, juste devant. On la contourne.','info');}} // Sens du danger (effet passif)
      if(d.flair)continue;
      const u=units.find(q=>Math.hypot(q.x-d.x,q.z-d.z)<.65&&G.party[q.i]&&alive(G.party[q.i]));
      if(u&&traiterDanger(G.flags,d.key,'declenche',G.party[u.i],Math.max(1,Math.round(d.degats/3)))/* à l'échelle des Blessures (un personnage en a six à neuf) : 4 à 8 points de l'ancienne échelle font 1 à 3 */){
        d.mesh.visible=false;const i=G.zone.interactables.indexOf(d);if(i>=0)G.zone.interactables.splice(i,1);
        G.ui.hurt?.(u.i);log('Une dalle s’effondre ! '+G.party[u.i].name+' perd des points de vie.','bad');save(true,true);
      }
    }
    if (G.zone.indoor) updatePopulations(dt); /* sous terre aussi la province vit : sans cela, une partie reprise dans une galerie ou une cité ne chargeait ni la province ni la guerre souterraine */
    const light = G.zone.indoor ? 1 : updateSky(dt); if (!G.zone.indoor) eclairerFenetres(hourOf(), light); /* les fenêtres s'allument le soir et s'éteignent quand on se couche */
    { const Ls = G.zone.lanternes, on = !G.zone.indoor && Ls && fenetresEclairees(hourOf(), 'caserne') > 0; let best = null, bd = 45; if (on) for (const l of Ls) { const d = Math.hypot(l.x - G.pos.x, l.z - G.pos.z); if (d < bd) { bd = d; best = l; } } if (best) { if (!lampeDeRue) { lampeDeRue = new THREE.PointLight(0xffb060, 0, 22, 1.3); scene.add(lampeDeRue); } lampeDeRue.position.set(best.x, G.zone.heightAt(best.x, best.z) + 2.3, best.z); lampeDeRue.intensity = 26; } else if (lampeDeRue) lampeDeRue.intensity = 0; } /* une seule vraie lumière : la lanterne la plus proche */
    updateGates();
    const wn = weatherNow();
    if (G.zone.stream?.setSeason) { const vs = vegSeason(G.time); if (vs !== G.flags.vegSeason) { G.flags.vegSeason = vs; G.zone.stream.setSeason(vs); G.zone.setVegSeason?.(vs); } } // le feuillage change avec la saison
    updateFestival();
    if (G.zone.festGroup) for (const o of G.zone.festGroup.children) if (o.userData.flame) { o.scale.y = 1 + Math.sin(t * 9 + o.userData.flame * 3) * 0.12; o.rotation.y = t * 2; } // les flammes dansent
    updateGensDeNuit(G.zone, { time: G.time, alert: alertAt(G.zone.place?.id), pos: G.pos, dt, light }); /* la ville de nuit : veilleurs, musiciens, gens de compagnie — selon sa taille */
    updateTravellers(G.zone, { time: G.time, weather: wn?.type, alert: alertAt(G.zone.place?.id), pos: G.pos, dt, light, produce: produceOf, simulatedTrade: !!economieState() });
    updateConvois(G.zone, { time: G.time, pos: G.pos, dt, light }); suivreConvois(G.zone, G, api, log, dt); /* attaques, secours et escortes des convois en vue */
    montrerMontures(dt, light);
    updatePeople(G.zone, { time: G.time, season: wn?.season, weather: wn?.type, alert: alertAt(G.zone.place?.id), fest: festNow(), pos: G.pos, yaw: G.yaw, all: tactical.active, dt, light }); // les habitants vaquent à leurs occupations
    for (const n of G.zone.npcs) {
      if (n.home || n.role === 'traveller' || n.role === 'nightfolk') continue; // (gérés ci-dessus, ou par leur propre boucle : un voyageur en charrette ne pivote pas vers le joueur)
      if (Math.hypot(n.x - G.pos.x, n.z - G.pos.z) < 9) n.actor.face(Math.atan2(G.pos.x - n.x, G.pos.z - n.z));
      n.actor.update(dt, light, false);
    }
    for (const a of G.zone.conseqActors || []) a.update(dt, light, false); // réfugiés et blessés
    initT -= dt; if (initT <= 0) { initT = 3; // un habitant proche peut venir vers la compagnie (jamais en plein combat)
      if (G.zone.place && !G.zone.indoor && !G.monsters.some((m) => !m.dying && m.state && m.state !== 'idle')) { const L = G.zone.npcs.filter((n) => n.role === 'villager' && n.membre && Math.hypot(n.x - G.pos.x, n.z - G.pos.z) < 12).sort((a, b) => Math.hypot(a.x - G.pos.x, a.z - G.pos.z) - Math.hypot(b.x - G.pos.x, b.z - G.pos.z)); if (L.length) G.ui.initiative?.(L); } }
    if (!G.ride) updateMonsters(dt, t, light);
    updateProjectiles(dt);
    G.zone.stream?.setView({yaw:G.yaw,pitch:G.pitch,fov:camera.fov,aspect:camera.aspect,far:scene.fog.far});
    G.zone.update(dt, t, G.pos);
    if(G.zone.ombres&&G.zone.profilLumiere){
      const acteurs=[];
      const ajoute=(o,r)=>{if(o?.visible&&o.parent)acteurs.push({x:o.position.x,y:o.position.y,z:o.position.z,r});};
      for(const n of G.zone.npcs)ajoute(n.actor?.obj,.60);
      for(const m of G.monsters)if(!m.gone&&!m.dying)ajoute(m.sprite,Math.max(.45,Math.min(1.3,(m.def.h||1.7)*.4)));
      for(const a of G.zone.conseqActors||[])ajoute(a.obj,.6);
      G.zone.ombres.update(G.pos.x,G.pos.z,acteurs,G.zone.profilLumiere,FLUIDE.q);
    }
    if (G.zone.stream) roam(dt);
    if (G.zone.indoor) torch.intensity = (G.zone.ambient > 0.5 ? 6 : 20) + Math.sin(t * 9) * 1.5 + Math.sin(t * 23) * 0.8;
    G.prompt = nearestInteractable();
    G.targetT -= dt; if (G.targetT <= 0) G.target = null;
    autosave += dt; if (autosave > 45) { autosave = 0; if (dayPlan) saveWanted = true; else save(true); }
  }
  if(tactical.active)tactical.update(G.zone,G.pos,G.y??G.zone.heightAt(G.pos.x,G.pos.z));
  // Vue tactique : la caméra est à une centaine de mètres au-dessus du sol ; la brume du monde, réglée pour une vue à
  // hauteur d'homme, blanchirait tout. On l'écarte le temps du rendu, puis on la remet.
  const fn = scene.fog.near, ff = scene.fog.far; if (tactical.active) { scene.fog.near = 400; scene.fog.far = 2000; }
  else if(G.zone.stream?.fogLimit){
    scene.fog.far=G.zone.stream.fogLimit(G.pos.x,G.pos.z,{yaw:G.yaw,pitch:G.pitch,fov:camera.fov,aspect:camera.aspect},ff,dt);
    scene.fog.near=Math.min(fn,scene.fog.far*.2);
  }
  if(G.zone.horizon)G.zone.horizon.root.visible=!tactical.active&&G.zone.horizon.stats().visible;
  G.zone.stream?.visibiliteVegetation?.(camera,tactical.active?Infinity:scene.fog.far);
  const hi = hemi.intensity; if (tactical.active && G.zone.indoor) hemi.intensity = Math.max(hi, 0.85); // sous terre, vue de haut : assez de jour pour lire les lieux
  /* flou des lointains : dehors, hors vue tactique, quand la cadence le permet ; sinon rendu direct */
  if(FLOU.zone!==G.zone){FLOU.zone=G.zone;FLOU.densite=creerDensiteFlou();FLOU.reglages=null;}
  const RF=FLOU.voulu&&!tactical.active&&!G.zone.indoor&&FLUIDE.q>=.74
    ?reglagesFlou(FLUIDE.q,actualiserDensiteFlou(FLOU.densite,dt,()=>estimerObjetsVisibles(scene,camera,scene.fog.far))):null;
  FLOU.reglages=RF;
  FLOU.actif=!!RF?.actif&&scene.fog.far>RF.debut&&(FLOU.passe??=creerFlou(renderer)).disponible;
  try { if (!(FLOU.actif && FLOU.passe.rendre(scene, camera, RF))) { FLOU.actif = false; renderer.render(scene, tactical.active?tactical.camera:camera); } } catch (e) { window.bootError?.(e.message); }
  scene.fog.near = fn; scene.fog.far = ff; hemi.intensity = hi;
  hudT += dt; if (hudT > 0.08) { hudT = 0; G.ui.refresh?.(); }
}



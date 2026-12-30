// Laboratoire hors jeu, déterministe, sans modifier la sauvegarde ni les poids neuronaux.
import {creerGuerreSouterraine,avancerGuerre,rapportGuerre} from '../src/guerre-souterraine.js';
const jours=Number(process.argv[2]||365);
if(!Number.isInteger(jours)||jours<1||jours>36500){console.error('Usage : node tools/simuler-guerre-souterraine.mjs [1 à 36500 jours]');process.exit(1);}
const w=creerGuerreSouterraine(),depart=rapportGuerre(w);for(let j=1;j<=jours;j++)avancerGuerre(w,j);
console.log(JSON.stringify({scenario:'guerre interne, sans joueur ni surface',depart,fin:rapportGuerre(w)},null,2));

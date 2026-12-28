// Roches du Pack Montagne modulaire (CC0) : par famille, [identifiant, demi-largeur au sol, hauteur] en mètres.
// Modèles : assets/models/r_<id>.glb (roche nue) et rn_<id>.glb (enneigée). Table produite à l'import du pack.
export const ROCKS = {"pierre":[["pierre_01",0.5,0.6],["pierre_02",0.6,0.9],["pierre_03",0.3,0.5],["pierre_04",0.6,1.1],["pierre_05",0.3,0.4],["pierre_06",0.4,0.5],["pierre_07",0.6,0.6],["pierre_08",0.2,0.4],["pierre_09",0.6,0.7],["pierre_10",0.5,0.7],["pierre_11",0.4,0.5],["pierre_12",0.4,0.5]],
  "bloc":[["bloc_01",0.8,1.1],["bloc_02",2.1,3.0],["bloc_03",1.4,1.9],["bloc_04",1.4,1.8],["bloc_05",2.1,2.4],["bloc_06",2.4,3.6],["bloc_07",0.8,1.1],["bloc_08",0.9,1.3],["bloc_09",1.0,0.9],["bloc_10",1.0,1.7],["bloc_11",1.4,1.8],["bloc_12",2.6,2.4]],
  "monolithe":[["monolithe_01",6.1,10.1],["monolithe_02",6.4,10.1],["monolithe_03",4.8,4.8],["monolithe_04",5.1,6.3],["monolithe_05",7.4,6.9],["monolithe_06",5.1,7.1],["monolithe_07",6.9,12.2],["monolithe_08",4.6,5.5]],
  "aiguille":[["aiguille_01",4.4,30.0],["aiguille_02",1.8,12.0],["aiguille_03",2.8,20.0],["aiguille_04",4.0,28.7],["aiguille_05",1.7,12.0],["aiguille_06",5.6,34.6]],
  "falaise":[["falaise_01",7.5,17.4],["falaise_02",7.7,17.7],["falaise_03",9.9,23.8],["falaise_04",11.2,25.2],["falaise_05",5.7,16.1],["falaise_06",12.3,25.2],["falaise_07",7.4,15.9],["falaise_08",8.4,19.0],["falaise_09",9.1,22.7],["falaise_10",7.1,14.0],["falaise_11",8.9,18.0],["falaise_12",6.8,15.6]],
  "eboulis":[["eboulis_01",6.9,3.6],["eboulis_02",3.5,1.3],["eboulis_03",5.1,3.4],["eboulis_04",5.3,2.6],["eboulis_05",6.1,2.1],["eboulis_06",5.8,3.5],["eboulis_07",6.6,4.9],["eboulis_08",7.1,4.6]],
  "corniche":[["corniche_01",4.2,2.4],["corniche_02",2.8,1.1],["corniche_03",5.4,3.0],["corniche_04",5.7,2.2],["corniche_05",5.8,3.3],["corniche_06",4.9,1.8]],
  "grotte":[["grotte_01",2.3,3.5],["grotte_02",2.2,3.7],["grotte_03",2.3,4.5],["grotte_04",4.6,9.2],["grotte_05",2.9,5.3],["grotte_06",4.8,7.3]],
  "surplomb":[["surplomb_01",5.7,15.1],["surplomb_02",5.0,13.4],["surplomb_03",4.6,12.3],["surplomb_04",6.8,18.0],["surplomb_05",4.6,12.3],["surplomb_06",5.5,14.7]],
  "strate":[["strate_01",7.7,8.8],["strate_02",10.7,9.8],["strate_03",4.6,5.1],["strate_04",8.6,12.1],["strate_05",2.8,2.5],["strate_06",3.3,3.8],["strate_07",4.0,3.7],["strate_08",5.6,4.8]],
  "cairn":[["cairn_01",0.7,2.1],["cairn_02",0.6,1.8],["cairn_03",0.4,1.2],["cairn_04",0.4,1.2],["cairn_05",0.4,1.1],["cairn_06",0.4,1.2]],
  "pierrier":[["pierrier_01",10.2,5.2],["pierrier_02",3.1,1.9],["pierrier_03",5.4,2.6],["pierrier_04",6.2,2.3],["pierrier_05",7.6,4.6],["pierrier_06",6.2,3.0]]};
export const ROCK_MODELS = Object.values(ROCKS).flat().flatMap(([id]) => ['r_' + id, 'rn_' + id]);

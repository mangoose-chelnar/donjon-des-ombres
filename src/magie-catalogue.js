// Catalogue original : une tradition, un cercle, une portée et des effets combinables.
// Les noms et valeurs sont conçus pour ce jeu, et non transcrits d'un livre de règles.
export const TRADITIONS = {};
export const ARCANA = {};
const base = {
  dart:   (n) => [{type:'damage', min:3+5*n,max:6+8*n}],
  blast:  (n) => [{type:'damage', min:3+4*n,max:8+6*n}],
  burn:   (n) => [{type:'damage', min:2+3*n,max:5+4*n},{type:'dot',power:1+n,duration:3+2*n}],
  slow:   (n) => [{type:'slow',power:.3+.08*n,duration:4+2*n}],
  root:   (n) => [{type:'root',power:1,duration:2+n}],
  fear:   (n) => [{type:'fear',power:1,duration:3+2*n}],
  weaken: (n) => [{type:'weaken',power:.2+.09*n,duration:6+2*n}],
  blind:  (n) => [{type:'blind',power:12+7*n,duration:4+2*n}],
  heal:   (n) => [{type:'heal',min:4+5*n,max:8+7*n}],
  ward:   (n) => [{type:'buff',key:'shield',duration:12+9*n}],
  bless:  (n) => [{type:'buff',key:'bless',duration:12+9*n}],
  drain:  (n) => [{type:'damage',min:3+4*n,max:6+5*n},{type:'leech',power:.35}],
  shock:  (n) => [{type:'damage',min:3+4*n,max:6+6*n},{type:'slow',power:.35,duration:3+n}],
  curse:  (n) => [{type:'weaken',power:.25+.08*n,duration:5+2*n},{type:'blind',power:10+5*n,duration:5+2*n}],
};
const labels = {damage:'dégâts',dot:'dégâts par seconde',slow:'ralentissement',root:'immobilisation',fear:'déroute',weaken:'affaiblissement des attaques',blind:'perte de précision',heal:'soins',buff:'protection ou courage',leech:'vol de vitalité'};
function family(id,name,color,access,rows){
  TRADITIONS[id]={name,color,access};
  for(let i=0;i<rows.length;i++){
    const [title,circle,mode,form,element='arcane']=rows[i], effects=base[form](circle);
    const key='arc_'+id+'_'+(i+1), target=mode==='bolt'||mode==='enemy'||mode==='area'?'enemy':mode==='group'?'allies':mode==='heal'?'ally':'self';
    const spell={name:title,tradition:id,cercle:circle,cost:[1,4,8,15,27][circle],kind:'arcana',mode,target,range:target==='enemy'? [18,25,32,38,44][circle]:mode==='group'||mode==='heal'?20:0,
      radius:mode==='area'||mode==='aura'? [3,4,6,9,13][circle]:0, effects,element,color,stat:access==='priest'?'FM':'Int',channel:circle>=3?[0,0,0,1.5,3][circle]:0,risk:circle>=3?[0,0,0,5,9][circle]:0,
      desc:effects.map(e=>e.type==='damage'||e.type==='heal'?labels[e.type]+' '+e.min+'–'+e.max:e.type==='buff'?(e.key==='shield'?'+3 armure':'+15 au toucher')+' ('+e.duration+' s)':labels[e.type]+(e.duration?' ('+e.duration+' s)':'')).join(' · ')};
    ARCANA[key]=spell;
  }
}
family('mineure','Arts mineurs','#cbe3ff','common',[
 ['Lueur de silex',0,'bolt','dart'],['Souffle assoupissant',1,'enemy','root'],['Voile de veille',1,'group','ward']]);
family('bataille','Arts de bataille','#f4e4ae','common',[
 ['Éclat de force',1,'bolt','dart'],['Fracture du courage',2,'enemy','weaken'],['Onde de siège',3,'area','blast']]);
family('flamme','Flammes','#ff6729','study',[
 ['Braise mordante',1,'bolt','burn','fire'],['Couronne de cendres',2,'aura','burn','fire'],['Fournaise des trois braises',4,'area','burn','fire']]);
family('astre','Astres','#9ebcff','study',[
 ['Aiguille sidérale',1,'bolt','dart'],['Présage de fer',2,'group','bless'],['Morsure du ciel',4,'area','shock']]);
family('brume','Brume et tempêtes','#b0ced9','study',[
 ['Brume aux yeux',1,'enemy','blind'],['Étreinte de nuage',2,'area','slow'],['Orage des crêtes',4,'area','shock','lightning']]);
family('or','Métaux et émotions','#f4cd69','study',[
 ['Doute doré',1,'enemy','weaken'],['Parure de bronze',2,'group','ward'],['Frisson du creuset',3,'area','fear']]);
family('seve','Sève et saisons','#78be67','study',[
 ['Sève réparatrice',1,'heal','heal'],['Ronces noueuses',2,'area','root'],['Souffle du printemps',3,'group','heal']]);
family('lumiere','Lumière concentrée','#fff9bd','study',[
 ['Prisme aigu',1,'bolt','dart','light'],['Éblouissement blanc',2,'area','blind'],['Onde du zénith',4,'aura','blast','light']]);
family('ambre','Instincts sauvages','#c69b52','study',[
 ['Élan de la meute',1,'group','bless'],['Cri du fauve',2,'aura','fear'],['Griffe spectrale',3,'bolt','drain']]);
family('temps','Temps et usure','#cbb1fa','study',[
 ['Pesanteur des heures',1,'enemy','slow'],['Sable figé',2,'area','root'],['Déclin des âges',4,'area','curse']]);
family('terre','Terre','#aa8868','study',[
 ['Écharde de schiste',1,'bolt','dart'],['Poids du granite',2,'group','ward'],['Faille des collines',4,'area','blast']]);
family('air','Air','#cfe8ed','study',[
 ['Pointe de rafale',1,'bolt','shock'],['Tourbillon aveugle',2,'area','blind'],['Hurlement des cols',3,'area','fear']]);
family('eau','Eau','#5cabe8','study',[
 ['Lance de la source',1,'bolt','dart'],['Ressac lourd',2,'area','slow'],['Onde des profondeurs',3,'aura','blast']]);
family('braise','Feu élémentaire','#ee9242','study',[
 ['Escarbille captive',1,'bolt','burn','fire'],['Cercle du foyer',2,'aura','burn','fire'],['Cœur de charbon',3,'area','burn','fire']]);
family('glace','Glace','#9ce6ff','study',[
 ['Épine de givre',1,'bolt','shock','cold'],['Entraves de gel',2,'area','root'],['Haleine polaire',4,'area','shock','cold']]);
family('illusion','Illusions','#bcb7e1','study',[
 ['Reflet trouble',1,'enemy','blind'],['Silhouette d’effroi',2,'enemy','fear'],['Foule de cauchemars',3,'area','curse']]);
family('alchimie','Alchimie occulte','#d3c772','study',[
 ['Sel corrosif',1,'bolt','burn','acid'],['Vapeur amère',2,'area','blind'],['Élixir de vigueur',3,'group','heal']]);
family('foi','Foi protectrice','#fff0ad','priest',[
 ['Prière du veilleur',1,'group','ward'],['Marque du juste',2,'bolt','dart','light'],['Cloche de salut',3,'group','heal']]);
family('guerison','Tradition hospitalière','#f9e3e1','priest',[
 ['Main apaisante',1,'heal','heal'],['Bénédiction du chevet',2,'group','heal'],['Refuge des blessés',3,'group','ward']]);
family('repos','Rites funéraires','#bbb8d1','priest',[
 ['Sceau du repos',1,'bolt','dart','light'],['Pierre du silence',2,'enemy','root'],['Veille des tombes',3,'aura','blast','light']]);
family('guerre','Liturgie guerrière','#c9a9a0','priest',[
 ['Vœu du rempart',1,'group','ward'],['Hymne des rangs',2,'group','bless'],['Cri des serments',3,'aura','fear']]);
family('nature','Rites des bois','#8cb58b','priest',[
 ['Remède de mousse',1,'heal','heal'],['Racines du chemin',2,'area','root'],['Cœur du bosquet',3,'group','heal']]);
family('mer','Rites des marées','#78a9c2','priest',[
 ['Écume défensive',1,'group','ward'],['Marée contraire',2,'area','slow'],['Clameur des récifs',3,'area','blast']]);
family('fortune','Rites de fortune','#d4c581','priest',[
 ['Petit présage',1,'group','bless'],['Pas du renard',2,'enemy','blind'],['Rire des dés',3,'area','curse']]);
family('savoir','Rites du discernement','#b8c2e0','priest',[
 ['Clarté du serment',1,'group','bless'],['Sentence du doute',2,'enemy','weaken'],['Jugement des vérités',3,'area','blind']]);
family('necro','Thanaturgie','#86a880','future',[
 ['Faim des os',1,'bolt','drain','death'],['Main du sépulcre',2,'area','root'],['Érosion du souffle',4,'area','burn','death']]);
family('demon','Pactes infernaux','#d275a2','future',[
 ['Morsure du pacte',1,'bolt','burn'],['Signe de l’abîme',2,'area','fear'],['Cicatrice du néant',4,'area','drain']]);
family('ombre','Sorcellerie noire','#9d83c9','future',[
 ['Aiguille nocturne',1,'bolt','dart'],['Voile du néant',2,'area','curse'],['Faim des ténèbres',4,'aura','drain']]);
family('mutation','Chaos mutant','#ab82ef','future',[
 ['Étincelle instable',1,'bolt','shock'],['Spirale dissonante',2,'area','curse'],['Déchirure prismatique',4,'area','burn']]);
family('peste','Chaos pestilentiel','#a5b84f','future',[
 ['Pustule éclatante',1,'bolt','burn','poison'],['Haleine putride',2,'area','weaken'],['Brume de décrépitude',4,'area','burn','poison']]);
family('exces','Chaos des excès','#f1a4d5','future',[
 ['Sensation aiguë',1,'enemy','blind'],['Vertige obsédant',2,'area','curse'],['Extase terrifiante',4,'area','fear']]);
family('rat','Sorcellerie des terriers','#81e66a','future',[
 ['Arc de vermine',1,'bolt','shock','lightning'],['Vapeur des galeries',2,'area','blind'],['Décharge du creuset',4,'area','burn']]);
family('orque','Arts shamaniques brutaux','#b4c15c','future',[
 ['Coup de tonnerre',1,'bolt','dart'],['Clameur écrasante',2,'area','fear'],['Onde du grand pied',4,'area','blast']]);
family('gobelin','Arts shamaniques sournois','#b2be7e','future',[
 ['Piqûre des ombres',1,'bolt','burn','poison'],['Toile invisible',2,'area','root'],['Ricanement des cavernes',3,'area','curse']]);
family('runes','Runes de forge','#dc9e65','future',[
 ['Sceau de trempe',1,'group','ward'],['Sceau de frappe',2,'group','bless'],['Sceau de rupture',3,'aura','blast']]);
family('sylvestre','Chants sylvestres','#82cf92','future',[
 ['Chant de la feuille',1,'heal','heal'],['Chant du lierre',2,'area','root'],['Chant du vieux chêne',3,'group','ward']]);
family('haute','Haute magie','#d8e6ff','future',[
 ['Fil d’argent',1,'bolt','dart'],['Harmonie des souffles',2,'group','ward'],['Éclat d’équilibre',4,'area','blast']]);
family('elfique_noire','Arts elfiques interdits','#b58bc5','future',[
 ['Épine nocturne',1,'bolt','drain'],['Douleur sans plaie',2,'area','weaken'],['Crépuscule des âmes',4,'area','curse']]);
export const STUDIES=Object.keys(TRADITIONS).filter(k=>TRADITIONS[k].access==='study'&&k!=='flamme');
export function extraSpells(ch) {
  return Object.keys(ARCANA).filter(id=>{
    const f=ARCANA[id].tradition, type=TRADITIONS[f].access;
    return ch.cls==='sorcier'&&(type==='common'||f==='flamme'||f===ch.magicStudy)
      ||ch.cls==='pretresse'&&type==='priest'&&['foi','guerison','repos','guerre'].includes(f);
  });
}

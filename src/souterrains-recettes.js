// Géométrie originale CC0, mètres, Y vertical. Palette commune aux ateliers.
const B=(mat,x,y,z,w,h,d,shape='box',angle=0)=>({shape,mat,x,y,z,w,h,d,angle});
const C=(mat,x,y,z,w,h,d=w)=>B(mat,x,y,z,w,h,d,'cyl');
const S=(mat,x,y,z,w,h,d=w)=>B(mat,x,y,z,w,h,d,'sphere');
const K=(mat,x,y,z,w,h,d=w)=>B(mat,x,y,z,w,h,d,'cone');
const A={};
function add(id,famille,nom,pieces){A[id]={id,famille,nom,pieces};}
add('mine_etai','mine','Étai de soutènement',[...[-.6,.6].map(x=>B('bois',x,0,0,.18,2.1,.18)),B('bois',0,2.05,0,1.42,.22,.24)]);
add('mine_rail','mine','Rails et traverses',[...[-.32,.32].map(x=>B('fer',x,.08,0,.08,.08,1.5)),...[-.6,0,.6].map(z=>B('bois',0,0,z,1.03,.1,.17))]);
add('mine_berline','mine','Berline de minerai',[B('bois',0,.23,0,.92,.16,.58),...[-1,1].flatMap(s=>[B('bois',s*.43,.39,0,.09,.38,.58),B('bois',0,.39,s*.26,.92,.38,.08),...[-.27,.27].map(x=>S('fer',x,0,s*.32,.24,.24,.15))]),...[-.25,0,.25].map(x=>S('pierre',x,.45,0,.28,.3))]);
add('mine_treuil','mine','Treuil de puits',[...[-.45,.45].map(x=>B('bois',x,0,0,.15,1.12,.18)),B('bois',0,1.0,0,1.15,.18,.22),C('cuir',0,.25,0,.45,.6),B('fer',.5,.65,0,.38,.09,.08)]);
add('nain_pilier','forteresse','Pilier à gradins',[B('pierre',0,0,0,.85,.25,.85),B('pierre',0,.25,0,.58,1.8,.58),B('or',0,.85,.31,.52,.1,.05),B('pierre',0,2.05,0,.8,.24,.8)]);
add('nain_porte','forteresse','Portail monumental',[...[-.63,.63].map(x=>B('pierre',x,0,0,.36,2.2,.43)),B('pierre',0,2.08,0,1.6,.38,.46),B('fer',0,0,0,.9,1.98,.14),B('or',0,.93,.1,.75,.10,.08)]);
add('nain_forge','forteresse','Forge à braises',[B('pierre',0,0,0,.94,.75,.7),B('noir',0,.75,0,.83,.08,.59),...[-.24,0,.24].map(x=>S('feu',x,.82,0,.21,.17)),B('pierre',0,.83,-.27,.94,.55,.18)]);
add('nain_relief','forteresse','Stèle géométrique',[B('pierre',0,0,0,.69,1.38,.29),B('or',0,.38,.16,.35,.64,.06),B('pierre',0,.52,.2,.17,.35,.08, 'box',.1)]);
add('rat_nid','galeries_rats','Nid de chiffons et os',[S('cuir',0,0,0,.9,.23,.7),...[-.26,0,.25].map(x=>B('papier',x,.15,0,.09,.08,.32,'box',x*4)),S('noir',.12,.19,.12,.33,.15)]);
add('rat_pieux','galeries_rats','Pieux branlants',[...[-.36,0,.34].map((x,i)=>[B('bois',x,0,0,.12,.66+i*.12,.12),K('bois',x,.66+i*.12,0,.17,.23)]).flat(),B('cuir',0,.37,0,.94,.11,.08)]);
add('rat_cache','galeries_rats','Cache de détritus',[B('bois',0,0,0,.62,.44,.53),S('cuir',-.2,.44,0,.32,.2),S('pierre',.2,.44,0,.33,.22),B('papier',.02,.52,-.1,.27,.07,.29)]);
add('rat_lanterne','galeries_rats','Lanterne de fortune',[B('bois',0,0,0,.1,1.35,.1),B('fer',0,1.22,0,.29,.26,.25),S('vert',0,1.25,0,.22,.2),K('fer',0,1.49,0,.38,.17)]);
add('crypte_sarcophage','crypte','Sarcophage de pierre',[B('pierre',0,0,0,.73,.49,1.3),B('pierre',0,.49,0,.8,.18,1.38),B('or',0,.67,0,.32,.025,.66)]);
add('crypte_ossuaire','crypte','Ossuaire',[...Array.from({length:6},(_,i)=>S('papier',(i%3-1)*.23,Math.floor(i/3)*.17,0,.24,.22)),B('pierre',0,0,0,.84,.09,.46)]);
add('crypte_urne','crypte','Urne funéraire',[C('pierre',0,0,0,.43,.12),S('cuir',0,.1,0,.55,.61),C('or',0,.65,0,.29,.07),K('cuir',0,.72,0,.28,.11)]);
add('crypte_cierge','crypte','Candélabre funéraire',[C('fer',0,0,0,.48,.12),B('fer',0,.12,0,.1,1.1,.1),B('fer',0,1.12,0,.69,.08,.08),...[-.25,0,.25].flatMap(x=>[C('papier',x,1.2,0,.08,.21),K('feu',x,1.41,0,.07,.11)])]);
add('cave_stalagmites','caverne','Stalagmites',[K('pierre',-.25,0,0,.5,1.1),K('pierre',.2,0,.1,.37,.76),K('pierre',.15,0,-.3,.27,.55)]);
add('cave_cristaux','caverne','Cristaux naturels',[K('eau',0,0,0,.49,1.03),K('vert',-.29,0,.1,.38,.65),K('eau',.25,0,-.12,.32,.64)]);
add('cave_eboulis','caverne','Éboulis',[...Array.from({length:6},(_,i)=>S('pierre',(i%3-1)*.3,Math.floor(i/3)*.2,(i%2-.5)*.37,.42,.33,.35))]);
add('cave_flore','caverne','Champignons pâles',[...[-.25,0,.25].flatMap((x,i)=>[C('papier',x,0,0,.08,.22+i*.08),S('vert',x,.22+i*.08,0,.32,.15)])]);
add('occulte_autel','sanctuaire','Autel fracturé',[B('noir',0,0,0,.85,.62,.69),B('pierre',0,.62,0,.99,.14,.83),K('rouge',0,.76,0,.34,.5),...[-.3,.3].map(x=>C('feu',x,.76,0,.08,.16))]);
add('occulte_obelisque','sanctuaire','Obélisque fendu',[B('noir',0,0,0,.54,.2,.55),B('pierre',0,.2,0,.38,1.28,.37),K('rouge',0,1.48,0,.5,.5),B('or',0,.69,.2,.13,.55,.04)]);
add('occulte_arche','sanctuaire','Arche brisée',[...[-.6,.6].map(x=>B('noir',x,0,0,.27,1.75,.4)),B('pierre',-.34,1.7,0,.55,.28,.43),B('pierre',.39,1.7,0,.36,.25,.43),K('rouge',0,.05,0,.32,.72)]);
add('occulte_bassin','sanctuaire','Bassin sombre',[C('pierre',0,0,0,.86,.27),C('rouge',0,.27,0,.72,.025),...[-.25,.25].map(x=>K('noir',x,.28,0,.16,.3))]);
add('egout_grille','egouts','Grille de collecteur',[...Array.from({length:6},(_,i)=>B('fer',(i-2.5)*.19,0,0,.085,1.35,.08)),B('fer',0,1.26,0,1.2,.1,.14),B('fer',0,0,0,1.2,.1,.14)]);
add('egout_canal','egouts','Caniveau peu profond',[B('eau',0,0,0,.8,.035,1.5),...[-.47,.47].map(x=>B('pierre',x,0,0,.15,.13,1.5))]);
add('egout_buse','egouts','Buse maçonnée',[B('pierre',0,0,0,.93,1.1,.32),B('noir',0,.12,.17,.63,.69,.035),...[-.39,.39].map(x=>B('pierre',x,0,.21,.19,1.17,.25))]);
add('egout_passerelle','egouts','Passerelle de service',[...Array.from({length:6},(_,i)=>B('bois',0,.12,(i-2.5)*.23,1.15,.08,.21)),...[-.43,.43].map(x=>B('bois',x,0,0,.12,.12,1.5))]);
add('danger_dalle','commun','Dalle fissurée signalée',[B('pierre',0,0,0,.85,.045,.85),B('rouge',0,.045,0,.06,.02,.72,'box',.65),B('noir',0,.045,0,.05,.02,.75,'box',-.7)]);
export const MODULES_SOUTERRAINS=Object.freeze(A);
export const modulesFamille=type=>Object.values(A).filter(a=>a.famille===type).map(a=>a.id);
export function recetteSouterrain(id){return A[id]?.pieces.map(p=>({...p}))||null;}

// Matrice des compétences existantes et de leurs usages dans les modules du jeu.
// Source unique : le catalogue des carrières (caractéristiques, branches, talents, savoir-faire) et les effets reliés
// (src/carrieres/jeu.js). Les usages sont relevés dans le code (src/ et content/), pas déclarés à la main : la matrice
// dit ce qui sert vraiment, et ce qui attend encore un usage. Aucune compétence n'est créée ici.
// node tools/matrice-competences.mjs [sortie.md]   (par défaut docs/matrice-competences.md ; --verifier : compare)
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const racine = new URL('..', import.meta.url).pathname;
const CS = await import('../src/competences-sociales.js'), U = await import('../src/competences-usages.js'), C = await import('../src/carrieres/catalogue.js'), J = await import('../src/carrieres/jeu.js'), S = await import('../src/social.js');

const fichiers = []; (function lister(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) lister(p); else if (/\.js$/.test(f)) fichiers.push(p); } })(join(racine, 'src'));
(function lister(d) { try { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) lister(p); else if (/\.js$/.test(f)) fichiers.push(p); } } catch { /* pas de contenu */ } })(join(racine, 'content'));
const EXCLUS = ['src/carrieres/catalogue.js', 'src/carrieres/interface.js']; // le catalogue lui-même et son écran d'achat ne sont pas des usages
const code = fichiers.map((p) => ({ f: relative(racine, p), t: readFileSync(p, 'utf8') })).filter((x) => !EXCLUS.includes(x.f));
const DOMAINE = { 'src/data.js': 'magie (sorts du jeu)', 'src/game.js': 'combat et jeu', 'src/medecine.js': 'soins', 'src/social.js': 'conversation (actes sociaux)', 'src/dialogue-influence.js': 'conversation (actes sociaux)', 'src/carrieres/jeu.js': 'carrières (effets, magie)', 'src/carrieres/moteur.js': 'carrières (règles)', 'src/magie-effets.js': 'magie', 'src/magie-catalogue.js': 'magie' };
const dom = (f) => DOMAINE[f] || f.replace(/^src\//, '');
const ou = (re, sauf = []) => [...new Set(code.filter((x) => !sauf.includes(x.f) && re.test(x.t)).map((x) => dom(x.f)))];
const natureDe = (...cles) => [...new Set(U.USAGES.filter((u) => cles.includes(u.cle)).map((u) => U.NATURES[u.nature]))].join(', ');
// Le registre des natures doit dire vrai : chaque entrée est lue par le module qu'elle nomme
const fautes = U.USAGES.filter((u) => { const t = code.find((x) => x.f === u.module)?.t || ''; return !t.includes("'" + u.cle + "'") && !new RegExp('\\b' + u.cle + '\\b').test(t); }).map((u) => u.cle + ' → ' + u.module);
const esc = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\n/g, ' ');

// 1. Caractéristiques : celles du jeu (fiche) et celles du moteur de carrières (sur 100) ; VERS_JEU les relie
const VERS = { CC: 'CC', CT: 'CT', F: 'F', E: 'E', I: 'Ag', INT: 'Int', FM: 'FM' };
const lignesStats = C.STATS.map((s) => {
  const jeuK = VERS[s.id], usagesJeu = jeuK ? ou(new RegExp(`stat\\(\\w+, *'${jeuK}'\\)|stats\\??\\.${jeuK}\\b`), ['src/data.js']) : [];
  const usagesCar = ou(new RegExp(`valeur\\([^)]*'${s.id}'\\)|stat: '${s.id}'|aussi: '${s.id}'`), ['src/carrieres/moteur.js']);
  return `| ${s.id} | ${s.name} | ${jeuK ? '`' + jeuK + '`' : '—'} | ${[...new Set([...usagesJeu, ...usagesCar])].join(', ') || '**aucun**'} | ${natureDe(s.id) || (usagesJeu.length ? 'passif (fiche)' : '—')} |`;
});

// 2. Talents : effet relié (ancrage), usage par identifiant, rang de branche (magie)
const ancrages = (id) => (J.EFFETS[id] || []).map((e) => e.ancrage + ' ' + (e.v > 0 ? '+' : '') + e.v);
const usageAncrage = (a) => ou(new RegExp(`effet(Compagnie)?\\([^)]*'${a}'\\)|ancrage: '${a}'`), ['src/carrieres/jeu.js']);
const BRANCHE_RANG = Object.fromEntries(C.BRANCHES.map((b) => [b.id, ou(new RegExp(`rang\\(p, *'${b.id}'\\)`))]));
const SORTS = new Set((C.SORTS_SECOURS || []).map((s) => s.talent));
let relies = 0; const parBranche = C.BRANCHES.map((b) => {
  const L = C.TALENTS.filter((t) => t.branchId === b.id).map((t) => {
    const us = [...new Set([...ou(new RegExp(`'${t.id}'`), ['src/carrieres/jeu.js']), ...(J.EFFETS[t.id] || []).flatMap((e) => usageAncrage(e.ancrage)), ...(SORTS.has(t.id) ? ['magie (sorts)'] : [])])];
    if (us.length) relies++;
    return `| ${t.id} | ${esc(t.name)} | ${t.type} | ${esc(t.description)} | ${ancrages(t.id).join(', ') || '—'} | ${us.join(', ') || '—'} | ${natureDe(t.id, ...(J.EFFETS[t.id] || []).map((e) => e.ancrage)) || (us.length ? 'passif' : '—')} |`;
  });
  return { b, L, rang: BRANCHE_RANG[b.id] };
});

// 3. Savoir-faire permanents (knowHowIds, gardés d'une carrière à l'autre)
const META = new Set(['S', 'P', 'C', 'ID', 'I']);
const SF = Object.entries(C.SAVOIR_FAIRE).filter(([k]) => !META.has(k));
const parCarriere = (k) => C.CARRIERES.filter((c) => c.knowHow.includes(k)).map((c) => c.id);
let sfRelies = 0; const lignesSF = SF.map(([k, d]) => {
  const us = ou(new RegExp(`(['"\\s{,])${k}(['":\\s])`), ['src/carrieres/catalogue.js', 'src/competences-usages.js']).filter((x) => x !== 'carrières (règles)' || ['FORMATION_ARCANIQUE', 'FORMATION_RELIGIEUSE'].includes(k));
  const soc = S.SAVOIRS_SOCIAUX[k] ? Object.entries(S.SAVOIRS_SOCIAUX[k]).map(([a, v]) => a + ' +' + v).join(', ') : '';
  if (us.length) sfRelies++;
  return `| ${k} | ${esc(d)} | ${parCarriere(k).join(', ')} | ${[...us, soc && '(' + soc + ')'].filter(Boolean).join(' ') || '—'} | ${natureDe(k) || (soc ? 'action volontaire' : us.length ? 'passif' : '—')} |`;
});

// 4. Ce qui attend un usage, par thème du lot suivant (lecture du catalogue, pas d'invention)
const THEMES = {
  exploration: { branches: ['F-MOB', 'F-SUR', 'F-PIS'], savoirs: ['ORIENTATION_BASE', 'CAMP_BASE', 'RECOLTE_BASE', 'PISTAGE_BASE'] },
  enquête: { branches: ['L-ERU', 'R-RES', 'F-PIS'], savoirs: ['ENQUETE_BASE', 'ARCHIVES_BASE', 'LECTURE_BASE', 'RECHERCHE_BASE', 'COMMÉRAGE_BASE', 'CONTACTS_BASE'] },
  infiltration: { branches: ['R-FUR', 'R-VOL', 'R-EVA'], savoirs: ['COUVERTURE_BASE', 'SERRURES_BASE', 'ESCAMOTAGE_BASE', 'CONTRATS_DISCRETS'] },
  voyage: { branches: ['F-MOB', 'F-ANI', 'F-SUR'], savoirs: ['EQUITATION_BASE', 'ORIENTATION_BASE', 'CAMP_BASE', 'DRESSAGE_BASE', 'SOINS_ANIMAUX_BASE'] },
  'lieux remarquables': { branches: ['L-ERU', 'L-MAG', 'L-THE', 'L-ART', 'F-PIS'], savoirs: ['ARCHIVES_BASE', 'LECTURE_BASE', 'MATERIAUX_BASE', 'RECHERCHE_BASE'] },
};
const libre = (id) => !code.some((x) => x.f !== 'src/carrieres/jeu.js' && x.t.includes(`'${id}'`)) && !J.EFFETS[id];
const lignesThemes = Object.entries(THEMES).map(([th, { branches, savoirs }]) => {
  const t = C.TALENTS.filter((x) => branches.includes(x.branchId) && libre(x.id));
  return `| ${th} | ${branches.map((b) => b + ' ' + C.BRANCHES.find((x) => x.id === b).name).join(' ; ')} | ${t.length} talents sans usage (${t.slice(0, 6).map((x) => x.id + ' ' + x.name).join(', ')}${t.length > 6 ? '…' : ''}) | ${savoirs.join(', ')} |`;
});

// 5. Systèmes voisins qui portent aussi un savoir-faire de la compagnie, hors catalogue (à relier, pas à dupliquer)
const BV = await import('../src/bivouac.js');
const lignesBivouac = Object.entries(BV.CARTES).map(([k, c]) => `| carte « ${esc(c.nom)} » | ${c.source === 'classe' ? 'classe du jeu : ' + c.classe : c.source === 'rang' ? 'rang de la compagnie ' + c.rang : c.source === 'decouverte' ? 'apprise en chemin' : 'de base'} | ${esc(c.texte)} |`);
const lignesTaches = Object.entries(BV.TACHES).map(([k, t]) => `| tâche « ${esc(t.nom)} » | par défaut : ${['soldat', 'brisefer', 'pretresse', 'sorcier', 'forestier', 'filou', 'lettre'].filter((c) => BV.tacheParDefaut({ cls: c }) === k).join(', ') || 'au choix'} | ${esc(t.dit)} |`);

const md = `# Matrice des compétences

Fichier produit par \`node tools/matrice-competences.mjs\` : ne pas l'éditer à la main. Les usages sont relevés dans le
code ; une case vide veut dire qu'aucun module n'exploite encore la compétence. Le test \`test-matrice-competences\`
vérifie que ce fichier suit le code. Aucune compétence nouvelle n'est créée par les lots : on relie d'abord celles-ci.

Bilan : ${C.STATS.length} caractéristiques, ${C.BRANCHES.length} branches, ${C.TALENTS.length} talents dont ${relies} reliés à un module,
${SF.length} savoir-faire dont ${sfRelies} reliés, ${C.CARRIERES.length} carrières.

## Usages par nature

Passif : un bonus permanent sur un test ou une règle. Action volontaire : le joueur choisit de faire (examiner, convaincre,
soigner). Effet continu : il s'applique de lui-même, en marchant ou en restant discret, sans test pendant la marche.
Bivouac : une carte ou une tâche de la nuit. Registre : \`src/competences-usages.js\`, vérifié contre le code.

| Nature | Compétence (ancrage, talent, savoir-faire ou caractéristique) | Module | Ce qu'elle change |
| --- | --- | --- | --- |
${U.USAGES.map((u) => `| ${U.NATURES[u.nature]} | ${u.cle} | ${u.module.replace(/^src\//, '')} | ${esc(u.usage)} |`).join('\n')}

## Caractéristiques

La fiche du jeu garde sept caractéristiques (\`CC CT F E Ag Int FM\`). Le moteur de carrières en suit quatorze, sur 100 ;
\`VERS_JEU\` (src/carrieres/jeu.js) ajoute les gains achetés à celles de la fiche. Les tests sociaux lisent la valeur
acquise (\`valeur\` : profil de départ et gains achetés), jamais le potentiel du plan d'avancement.

| Id | Caractéristique | Fiche du jeu | Modules qui l'utilisent | Nature |
| --- | --- | --- | --- | --- |
${lignesStats.join('\n')}

## Compétences sociales (noms de jeu)

Les noms sous lesquels le joueur lit ses chances (\`src/competences-sociales.js\`). Aucune n'est stockée ni achetée :
chacune regroupe la caractéristique acquise, les talents de l'ancrage et les savoir-faire ci-dessus. Le PNJ oppose la
sienne. Six degrés de réussite et d'échec : ${Object.values(CS.DEGRES).map((d) => d.lib).join(', ')}.

| Compétence | Actes du moteur | Usage | Le PNJ oppose |
| --- | --- | --- | --- |
${Object.values(CS.COMPETENCES_SOCIALES).map((c) => `| ${c.nom} | ${c.actes.join(', ') || '—'} | ${esc(c.usage)} | ${[...new Set(c.actes.map((a) => CS.OPPOSITIONS[a]?.nom).filter(Boolean))].join(', ') || '—'} |`).join('\n')}

Assistance : un autre compagnon conscient, présent et qualifié pour l'acte (talent relié ou savoir-faire) ajoute 10
points au plus, non cumulables. Un orateur sous la moitié de ses Blessures perd 10 points. Langue et peuple sont
distincts : la différence culturelle (−5) tient à l'orateur, même traduit ; parler la langue du PNJ (peuple d'origine
ou talent Linguistique L-ERU-03) vaut +5 ; un PNJ qui ignore le reikspiel exige un interprète.

## Spécialités en conversation

Un savoir-faire ou un talent acquis ouvre la relance « question de connaisseur » sur les sujets de la spécialité : le PNJ
dit le fait tel qu'il le sait, sans secret devant un inconnu (\`SPECIALITES\`, \`src/competences-sociales.js\`).

| Spécialité | Savoir-faire | Talents et ancrages | Sujets du dialogue |
| --- | --- | --- | --- |
${Object.values(CS.SPECIALITES).map((x) => `| ${x.nom} | ${(x.savoirs || []).join(', ') || '—'} | ${[...(x.talents || []), ...(x.ancrages || [])].join(', ') || '—'} | ${x.sujets.join(', ')} |`).join('\n')}

## Savoir-faire permanents

Acquis en entrant dans une carrière et gardés ensuite (\`knowHowIds\`). Entre parenthèses, l'appoint aux actes sociaux.

| Savoir-faire | Ce qu'il ouvre (catalogue) | Carrières qui le donnent | Usage | Nature |
| --- | --- | --- | --- | --- |
${lignesSF.join('\n')}

## À relier par thème (lot suivant)

| Thème | Branches concernées | Talents encore sans usage | Savoir-faire concernés |
| --- | --- | --- | --- |
${lignesThemes.join('\n')}

## Systèmes voisins (hors catalogue des carrières)

Le bivouac a ses tâches et ses cartes, liées à la classe du jeu (\`cls\`) ou au rang de la compagnie, sans test de
compétence ; les PNJ ont leurs propres compétences de savoir (\`skillFor\`, par métier), qui ne concernent pas la compagnie.
Ces systèmes ne sont pas recopiés : les lots suivants les relient au catalogue (par exemple une carte de forestier
ouverte par la vocation F plutôt que par la classe, une tâche qui profite d'un talent de survie).

| Élément | Accès | Effet |
| --- | --- | --- |
${lignesTaches.join('\n')}
${lignesBivouac.join('\n')}

## Talents par branche

${parBranche.map(({ b, L, rang }) => `### ${b.id} ${b.name}${rang.length ? ' (rang de branche lu par : ' + rang.join(', ') + ')' : ''}

| Id | Talent | Type | Effet prévu (catalogue) | Effet relié | Usage | Nature |
| --- | --- | --- | --- | --- | --- | --- |
${L.join('\n')}`).join('\n\n')}
`;
const sortie = process.argv.find((a) => a.endsWith('.md')) || join(racine, 'docs/matrice-competences.md');
if (fautes.length) { console.error('Registre des natures faux (compétence non lue par le module nommé) : ' + fautes.join(', ')); process.exit(1); }
if (process.argv.includes('--verifier')) { const avant = readFileSync(sortie, 'utf8'); if (avant !== md) { console.error('docs/matrice-competences.md n’est plus à jour : node tools/matrice-competences.mjs'); process.exit(1); } console.log('Matrice des compétences à jour : ' + relies + '/' + C.TALENTS.length + ' talents, ' + sfRelies + '/' + SF.length + ' savoir-faire reliés.'); }
else { writeFileSync(sortie, md); console.log('Matrice écrite : ' + relies + '/' + C.TALENTS.length + ' talents, ' + sfRelies + '/' + SF.length + ' savoir-faire reliés.'); }

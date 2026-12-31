// La matrice des compétences (docs/matrice-competences.md) suit le code : régénérée, elle doit être identique.
import { execFileSync } from 'node:child_process';
process.stdout.write(execFileSync(process.execPath, [new URL('./matrice-competences.mjs', import.meta.url).pathname, '--verifier'], { encoding: 'utf8' }));

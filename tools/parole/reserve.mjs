// Lieux réservés à l'évaluation : environ un sur cinq, tiré de l'identifiant du lieu (stable d'une version à l'autre).
// Les générateurs d'entraînement (entrees.mjs, entrees-actes.mjs) les sautent ; le banc d'essai (audit/banc.mjs) n'utilise
// qu'eux, avec des questions écrites à part. Ainsi aucune situation du banc ne ressemble à un exemple appris.
import { stableNumber } from '../../src/dialogue-horizon.js';
export const reserve = (id) => stableNumber('banc:' + id) < 0.2;
export const lieuxPour = (liste, banc) => liste.filter((p) => reserve(p.id) === !!banc);

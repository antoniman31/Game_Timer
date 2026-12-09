// Repli RAWG quand IGDB ne rend rien ou échoue. RAWG ne donne qu'une date globale par jeu : une sortie « monde » par console, au
// jour si `released` est une date valide, sinon TBD. Champs lus : id, name, released, tba, background_image, platforms[].platform.name.
// `released` est celui qu'utilise déjà game-library en production ; les autres champs n'ont pas pu être relus dans la doc RAWG
// (page rendue en JavaScript, illisible ici) et sont à confirmer sur une vraie réponse (RESTE-A-FAIRE).
import { jourValide } from './dates.js';
import { cleDepuisIgdb } from './plateformes.js';

export function normaliserJeuRawg(brut) {
  if (!brut || typeof brut !== 'object' || !Number.isSafeInteger(brut.id) || brut.id <= 0) return null;
  const titre = typeof brut.name === 'string' ? brut.name.trim().slice(0, 200) : '';
  if (!titre) return null;
  const exacte = !brut.tba && jourValide(brut.released);
  const cles = [...new Set((Array.isArray(brut.platforms) ? brut.platforms : []).map((p) => cleDepuisIgdb(p?.platform)).filter(Boolean))];
  const sorties = cles.map((plateforme) => (exacte
    ? { plateforme, date: brut.released, precision: 'jour', region: 'monde' }
    : { plateforme, date: null, precision: 'tbd', region: 'monde' }));
  const jaquette = typeof brut.background_image === 'string' && brut.background_image.startsWith('https://') ? brut.background_image : '';
  return { igdbId: brut.id, titre, jaquette, source: 'rawg', sorties, ecartees: 0 };
}

export const normaliserReponseRawg = (reponse) => (Array.isArray(reponse?.results) ? reponse.results.map(normaliserJeuRawg).filter(Boolean) : []);

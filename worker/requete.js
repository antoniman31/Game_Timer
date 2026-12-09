// Corps des requêtes IGDB (Apicalypse), construits ICI et jamais transmis tels quels depuis le navigateur : le client ne
// fournit qu'un texte `q` borné ou une liste d'identifiants entiers, ce qui ne laisse aucun moyen d'écrire une requête libre.

export const Q_MAX = 80;
export const IDS_MAX = 50;
const RESULTATS_RECHERCHE = 10;

// Champs documentés par IGDB (api-docs.igdb.com, relus le 09/12/2026) : release_dates avec y/m/d, date_format, release_region
// et la plateforme ; cover.image_id pour la jaquette.
const CHAMPS = [
  'name', 'cover.image_id',
  'release_dates.y', 'release_dates.m', 'release_dates.d', 'release_dates.date', 'release_dates.date_format',
  'release_dates.release_region', 'release_dates.platform.name', 'release_dates.platform.slug',
].join(',');

// Le texte est mis entre guillemets dans la requête : guillemet, antislash et caractères de contrôle sont retirés, pour qu'il
// ne puisse pas fermer la chaîne ni ajouter de clause. Renvoie '' si rien d'exploitable ne reste.
export function nettoyerQ(q) {
  if (typeof q !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return q.replace(/[\x00-\x1f\x7f";\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, Q_MAX).trim();
}

export function corpsRecherche(q) {
  const propre = nettoyerQ(q);
  return propre ? `search "${propre}"; fields ${CHAMPS}; where release_dates != null; limit ${RESULTATS_RECHERCHE};` : null;
}

// Liste d'identifiants : entiers strictement positifs, sans doublon, 1 à 50.
export function corpsJeux(ids) {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > IDS_MAX) return null;
  if (!ids.every((n) => Number.isSafeInteger(n) && n > 0)) return null;
  const uniques = [...new Set(ids)];
  return `fields ${CHAMPS}; where id = (${uniques.join(',')}); limit ${IDS_MAX};`;
}

// Nom de jeu cherché chez SteamGridDB : il entre dans le CHEMIN de l'URL (encodé par l'appelant), donc même nettoyage que pour IGDB et au
// moins une lettre ou un chiffre (« .. » ou « / » ne désignent aucun jeu et n'ont rien à faire dans un chemin). '' si rien d'exploitable.
export function termeSgdb(q) {
  const propre = nettoyerQ(q);
  return /[\p{L}\p{N}]/u.test(propre) ? propre : '';
}

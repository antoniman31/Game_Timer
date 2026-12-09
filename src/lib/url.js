// Adresse d'image saisie ou reçue du réseau : https seulement, sans espace, 500 caractères au plus. Module à part pour que `liste.js`
// et `fiche.js` s'en servent sans s'importer l'un l'autre.
export function urlHttps(texte) {
  if (typeof texte !== 'string' || texte.length > 500 || /\s/.test(texte)) return false;
  try { return new URL(texte).protocol === 'https:'; } catch { return false; }
}

// Lien « Voir le trailer » d'une fiche : une recherche YouTube du titre, ouverte dans un nouvel onglet. Pas de lien direct vers
// la vidéo : il faudrait la demander à IGDB (une route du Worker de plus) et beaucoup de jeux annoncés n'en ont pas encore.
// « official game trailer » écarte les titres ambigus (Doom, Fable) ; 200 caractères comme la limite d'un titre dans la liste.
const LONGUEUR_MAX = 200;

export function urlTrailer(titre) {
  const t = String(titre ?? '').replace(/\s+/g, ' ').trim().slice(0, LONGUEUR_MAX);
  if (!t) return '';
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${t} official game trailer`)}`;
}

// SteamGridDB : jaquettes verticales (600 × 900) pour un jeu. La clé vit dans le Worker (secret SGDB_API_KEY), jamais dans l'appli ;
// ces fonctions pures servent des deux côtés : le Worker n'y laisse passer que ce dont l'appli a besoin, et l'appli revalide ce qu'elle
// reçoit (entrée du réseau, donc non fiable). Les champs `id`, `name`, `thumb` et `url` sont ceux que lit game-library en production.
import { urlHttps } from './url.js';

export const SGDB_MAX_JEUX = 10;
export const SGDB_MAX_GRILLES = 12;

// Jeux trouvés par le nom : [{ id, name }], identifiants entiers positifs, nom borné.
export function jeuxSgdb(liste) {
  const vus = new Set();
  const jeux = [];
  for (const j of Array.isArray(liste) ? liste : []) {
    const name = typeof j?.name === 'string' ? j.name.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
    if (!Number.isSafeInteger(j?.id) || j.id <= 0 || !name || vus.has(j.id)) continue;
    vus.add(j.id);
    jeux.push({ id: j.id, name });
  }
  return jeux.slice(0, SGDB_MAX_JEUX);
}

// Jaquettes d'un jeu : [{ thumb, url }], adresses https seulement ; sans miniature, l'image elle-même sert d'aperçu.
export function grillesSgdb(liste) {
  const grilles = [];
  for (const g of Array.isArray(liste) ? liste : []) {
    if (!urlHttps(g?.url)) continue;
    grilles.push({ thumb: urlHttps(g.thumb) ? g.thumb : g.url, url: g.url });
  }
  return grilles.slice(0, SGDB_MAX_GRILLES);
}

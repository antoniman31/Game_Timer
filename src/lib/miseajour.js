// Mise à jour de la PWA : une appli installée reste en mémoire et ne se recharge jamais d'elle-même, donc une nouvelle version
// déployée n'arrive qu'après fermeture complète. On compare les fichiers hachés de la page qui tourne (`index-XXXX.js`, `.css`)
// à ceux de la page déployée : Vite change le nom dès que le contenu change, donc aucun fichier de version à émettre au build.
// Logique pure : le réseau et le document restent dans le composant.

// Noms de fichiers hachés cités par une page (balises `src` et `href` vers `assets/`), triés et sans doublon.
export function fichiersDe(html) {
  const noms = new Set();
  for (const m of String(html || '').matchAll(/(?:src|href)\s*=\s*["'][^"']*\/assets\/([^"'?#/]+)(?:[?#][^"']*)?["']/g)) noms.add(m[1]);
  return [...noms].sort();
}

// `actuels` : fichiers de la page qui tourne ; `html` : la page déployée telle que reçue.
// 'illisible' quand la réponse ne cite aucun fichier (page d'erreur, portail de connexion d'un Wi-Fi public) : on ne
// prétend alors ni « à jour » ni « nouvelle version ».
export function comparerVersions(actuels, html) {
  const deployes = fichiersDe(html);
  if (!deployes.length) return 'illisible';
  const a = [...actuels].sort();
  return a.length === deployes.length && a.every((n, i) => n === deployes[i]) ? 'a-jour' : 'nouvelle';
}

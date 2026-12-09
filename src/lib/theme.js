// Thème de l'appli : trois choix (système, clair, sombre), dont seuls « clair » et « sombre » sont des thèmes réels.
// « Système » suit le réglage de l'appareil et n'est jamais écrit sur <html> : data-theme porte toujours le thème résolu.

export const CLE = 'gt_theme';
export const CHOIX = ['systeme', 'clair', 'sombre'];
export const COULEUR_BARRE = { clair: '#f4f7fa', sombre: '#0a0d0f' };

// Entrée non fiable (localStorage) : toute valeur inconnue retombe sur « système ».
export const choixValide = (v) => (CHOIX.includes(v) ? v : 'systeme');

export function resoudreTheme(choix, systemeClair) {
  const c = choixValide(choix);
  if (c === 'clair' || c === 'sombre') return c;
  return systemeClair ? 'clair' : 'sombre';
}

export function lireChoix(stockage = globalThis.localStorage) {
  try { return choixValide(stockage.getItem(CLE)); } catch { return 'systeme'; }
}

// Une écriture qui peut échouer se voit à l'écran : on renvoie le résultat, l'appel affiche l'erreur.
export function ecrireChoix(choix, stockage = globalThis.localStorage) {
  try {
    if (!CHOIX.includes(choix)) return { ok: false, raison: 'Choix de thème inconnu : choisis Système, Clair ou Sombre.' };
    if (choix === 'systeme') stockage.removeItem(CLE); else stockage.setItem(CLE, choix);
    return { ok: true };
  } catch {
    return { ok: false, raison: "Le réglage n'a pas pu être enregistré : le stockage du navigateur est indisponible ou plein. Libère de la place ou autorise-le, puis réessaie." };
  }
}

export function appliquerTheme(choix, doc = document, systemeClair = matchMedia('(prefers-color-scheme: light)').matches) {
  const theme = resoudreTheme(choix, systemeClair);
  doc.documentElement.dataset.theme = theme;
  const meta = doc.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = COULEUR_BARRE[theme];
  return theme;
}

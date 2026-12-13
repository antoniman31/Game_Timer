// L'écran « À venir » : sorties du héros, vue par console et prochain message Discord. Logique pure, l'heure est passée en
// argument. Toutes les distances sont en jours civils de Paris (jamais en millisecondes : les nuits de changement d'heure).
import { lignesJeu } from './lignes.js';
import { aCompteARebours, aujourdhuiParis } from './dates.js';

// La ligne qui représente le jeu dans la vue par console : la prochaine date exacte (aujourd'hui compris) ; à défaut, une date
// vague ou TBD encore à venir. Une date exacte déjà passée ne représente plus rien : une autre machine attend.
export function ligneProche(jeu, machines, maintenantMs, options) {
  const lignes = lignesJeu(jeu, machines, options);
  const aujourdhui = aujourdhuiParis(maintenantMs);
  return lignes.find((l) => aCompteARebours(l) && l.date >= aujourdhui) ?? lignes.find((l) => !aCompteARebours(l)) ?? null;
}

const parDateEtTitre = (a, b) => String(a.ligne.date ?? '9999').localeCompare(String(b.ligne.date ?? '9999')) || a.jeu.titre.localeCompare(b.jeu.titre, 'fr');

// Sorties du héros : les trois prochaines à date exacte, même lointaines (Antoni les veut toujours là, sans limite de 30 jours) ; moins
// de trois jeux, on montre ceux qu'il y a. Le héros ignore le filtre par console : c'est « la prochaine sortie », pas celle de la
// console choisie. Sans date exacte à venir : liste vide.
export function sortiesHeros(jeux, machines, maintenantMs, options) {
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const exactes = jeux
    .map((jeu) => ({ jeu, ligne: lignesJeu(jeu, machines, { ...options, filtre: '' }).find((l) => aCompteARebours(l) && l.date >= aujourdhui) }))
    .filter((e) => e.ligne)
    .sort(parDateEtTitre);
  if (exactes.length === 0) return [];
  return exactes.slice(0, 3);
}

// Onglet « Par console » : les jeux qui sortent sur cette console, chacun avec sa ligne la plus proche pour elle et la liste des
// autres consoles cochées où il sort aussi. Triés par date puis titre ; un jeu sans sortie sur cette console est absent.
export function entreesParConsole(jeux, machines, cle, maintenantMs, options) {
  const entrees = [];
  for (const jeu of jeux) {
    const ligne = ligneProche(jeu, machines, maintenantMs, { ...options, filtre: cle });
    if (!ligne) continue;
    const toutes = new Set(lignesJeu(jeu, machines, { ...options, filtre: '' }).flatMap((l) => l.cles));
    entrees.push({ jeu, ligne, aussi: [...toutes].filter((c) => c !== cle) });
  }
  return entrees.sort(parDateEtTitre);
}

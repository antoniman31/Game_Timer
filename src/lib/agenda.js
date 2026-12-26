// L'écran « À venir » : sorties du héros et prochain message Discord. Logique pure, l'heure est passée en
// argument. Toutes les distances sont en jours civils de Paris (jamais en millisecondes : les nuits de changement d'heure).
import { lignesJeu } from './lignes.js';
import { aCompteARebours, aujourdhuiParis, ajouterJours, partiesParis } from './dates.js';
import { JALONS } from '../../worker/discord.js';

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

// Le message de 5 h 30 est envoyé à J-30, J-7, J-1 et le jour J (même liste que le Worker). Prochain message pour une sortie :
// { jalon, jour } ; le message d'aujourd'hui compte seulement s'il n'est pas encore parti (avant 5 h 30 Paris). null s'il n'y en a plus.
export const HEURE_MESSAGE_MIN = 5 * 60 + 30;
export function prochainMessage(iso, maintenantMs) {
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const p = partiesParis(maintenantMs);
  const minutes = p.h * 60 + p.min;
  for (const jalon of [...JALONS].sort((a, b) => b - a)) {
    const jour = ajouterJours(iso, -jalon);
    if (jour > aujourdhui || (jour === aujourdhui && minutes < HEURE_MESSAGE_MIN)) return { jalon, jour };
  }
  return null;
}

export function texteMessage(message, maintenantMs) {
  if (!message) return '';
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const [, m, j] = message.jour.split('-');
  const quand = message.jour === aujourdhui ? "aujourd'hui" : message.jour === ajouterJours(aujourdhui, 1) ? 'demain' : `le ${j}/${m}`;
  // Espaces insécables dans « 5 h 30 » : à 360 px le « h 30 » ne doit pas passer seul à la ligne.
  return `${message.jalon === 0 ? 'Jour J' : `J-${message.jalon}`}, ${quand} à 5\u00a0h\u00a030`;
}

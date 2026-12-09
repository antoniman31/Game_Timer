// Onglet « Sortis » (spec 8) : un jeu y passe le LENDEMAIN de sa sortie sur la dernière de ses machines à sortir. Tant qu'une
// machine attend (date à venir, vague ou TBD), il reste dans « À venir ». Pas d'export vers game-library.
import { lignesJeu } from './lignes.js';
import { aCompteARebours, aujourdhuiParis } from './dates.js';

export function estSorti(jeu, machines, maintenantMs, options) {
  const lignes = lignesJeu(jeu, machines, options);
  if (lignes.length === 0) return false;
  const aujourdhui = aujourdhuiParis(maintenantMs);
  return lignes.every((l) => aCompteARebours(l) && l.date < aujourdhui);
}

export function separer(jeux, machines, maintenantMs, options) {
  const avenir = [];
  const sortis = [];
  for (const j of jeux) (estSorti(j, machines, maintenantMs, options) ? sortis : avenir).push(j);
  return { avenir, sortis };
}

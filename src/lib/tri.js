// Tri et filtre de la liste. La sortie la plus proche d'un jeu est la première date exacte à venir sur ses consoles affichées ;
// une date vague passe après toutes les dates exactes (spec 9), un jeu déjà sorti en dernier.
import { lignesJeu } from './lignes.js';
import { aCompteARebours, aujourdhuiParis } from './dates.js';
import { cleJeu } from './liste.js';

export const TRIS = ['proche', 'titre', 'ajout'];
export const triValide = (v) => (TRIS.includes(v) ? v : 'proche');

// Rang de tri : [groupe, date]. 0 = exacte à venir, 1 = vague, 2 = sans date, 3 = déjà sortie.
export function rangProche(jeu, machines, maintenantMs, options) {
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const lignes = lignesJeu(jeu, machines, options);
  const futures = lignes.filter((l) => aCompteARebours(l) && l.date >= aujourdhui);
  if (futures.length) return [0, futures[0].date];
  const vagues = lignes.filter((l) => l.date && !aCompteARebours(l));
  if (vagues.length) return [1, vagues[0].date];
  if (lignes.some((l) => l.date)) return [3, ''];
  return [2, ''];
}

export function trier(jeux, tri, machines, maintenantMs, options = {}) {
  const copie = [...jeux];
  if (tri === 'titre') return copie.sort((a, b) => a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' }));
  if (tri === 'ajout') return copie.sort((a, b) => b.ajouteLe.localeCompare(a.ajouteLe));
  const rangs = new Map(copie.map((j) => [cleJeu(j), rangProche(j, machines, maintenantMs, options)]));
  return copie.sort((a, b) => {
    const [ga, da] = rangs.get(cleJeu(a)), [gb, db] = rangs.get(cleJeu(b));
    return ga - gb || da.localeCompare(db) || a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' });
  });
}

// Filtre par console : ne garde que les jeux qui y sortent.
export const filtrer = (jeux, filtre) => (filtre ? jeux.filter((j) => j.sorties.some((s) => s.plateforme === filtre)) : jeux);

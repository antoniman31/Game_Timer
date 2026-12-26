// Tri et filtre de la liste. La sortie la plus proche d'un jeu est la première date exacte à venir sur ses consoles affichées ;
// une date vague passe après toutes les dates exactes (spec 9), un jeu déjà sorti en dernier.
import { lignesJeu } from './lignes.js';
import { aCompteARebours, aujourdhuiParis, finDePeriode } from './dates.js';
import { cleJeu } from './liste.js';

export const TRIS = ['proche', 'titre', 'ajout'];
export const triValide = (v) => (TRIS.includes(v) ? v : 'proche');

// « Sortis » a son propre tri : une sortie « proche » n'y a pas de sens (tout est déjà sorti), l'ordre utile est celui des dates de sortie, la plus
// récente d'abord (constat d'Antoni le 26/12/2026 : les jeux sortis étaient rangés par titre). « titre » et « ajout » sont ceux d'À venir.
export const TRIS_SORTIS = ['recents', 'anciens', 'titre', 'ajout'];
export const TRI_SORTIS_DEFAUT = 'recents';
export const triSortisValide = (v) => (TRIS_SORTIS.includes(v) ? v : TRI_SORTIS_DEFAUT);

// Date de sortie d'un jeu déjà sorti : la plus récente de ses consoles affichées (celle que montre la carte, `resumerLignes`) ; la console filtrée,
// si un filtre est actif. '' quand aucune date exacte n'est lisible : le jeu passe alors en dernier dans les deux sens.
function dateDeSortie(jeu, machines, options) {
  const dates = lignesJeu(jeu, machines, options).filter(aCompteARebours).map((l) => l.date);
  return dates.length ? dates.reduce((a, b) => (a > b ? a : b)) : '';
}

// Rang de tri : [groupe, clé, précision, date]. Groupes : 0 = date à venir, exacte ou vague (rangées ensemble), 1 = date vague dont la période
// est finie, 2 = sans date, 3 = déjà sortie. Une date vague se range à la FIN de sa période (« mars 2027 » après un 28/03/2027, « T2 » après
// juin, une année après décembre) : « quelque part en mars » ne promet pas de sortir avant le 5 mars. La clé est `AAAA-MM-JJ|n` : n = 0 pour un
// jour exact, 1 mois, 2 trimestre, 3 année, ce qui départage deux périodes de même fin (le plus précis d'abord).
const RANG_PRECISION = { jour: 0, mois: 1, trimestre: 2, annee: 3 };
export function rangProche(jeu, machines, maintenantMs, options) {
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const lignes = lignesJeu(jeu, machines, options);
  const futures = lignes.filter((l) => aCompteARebours(l) && l.date >= aujourdhui);
  if (futures.length) return [0, `${futures[0].date}|0`, 'jour', futures[0].date];
  const vagues = lignes.filter((l) => !aCompteARebours(l) && finDePeriode(l)).map((l) => ({ l, fin: finDePeriode(l) }));
  const aVenir = vagues.filter((v) => v.fin >= aujourdhui).sort((x, y) => `${x.fin}|${RANG_PRECISION[x.l.precision]}`.localeCompare(`${y.fin}|${RANG_PRECISION[y.l.precision]}`));
  if (aVenir.length) { const { l, fin } = aVenir[0]; return [0, `${fin}|${RANG_PRECISION[l.precision]}`, l.precision, l.date]; }
  if (vagues.length) return [1, vagues[0].l.date, vagues[0].l.precision, vagues[0].l.date];
  if (lignes.some((l) => l.date)) return [3, '', '', ''];
  return [2, '', '', ''];
}

export function trier(jeux, tri, machines, maintenantMs, options = {}) {
  const copie = [...jeux];
  if (tri === 'titre') return copie.sort((a, b) => a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' }));
  if (tri === 'ajout') return copie.sort((a, b) => b.ajouteLe.localeCompare(a.ajouteLe));
  if (tri === 'recents' || tri === 'anciens') {
    const dates = new Map(copie.map((j) => [cleJeu(j), dateDeSortie(j, machines, options)]));
    const sens = tri === 'recents' ? -1 : 1;
    return copie.sort((a, b) => {
      const da = dates.get(cleJeu(a)), db = dates.get(cleJeu(b));
      if (!da !== !db) return da ? -1 : 1;
      return sens * da.localeCompare(db) || a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' });
    });
  }
  const rangs = new Map(copie.map((j) => [cleJeu(j), rangProche(j, machines, maintenantMs, options)]));
  return copie.sort((a, b) => {
    const [ga, da] = rangs.get(cleJeu(a)), [gb, db] = rangs.get(cleJeu(b));
    return ga - gb || da.localeCompare(db) || a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' });
  });
}

// Filtre par console : ne garde que les jeux qui y sortent.
export const filtrer = (jeux, filtre) => (filtre ? jeux.filter((j) => j.sorties.some((s) => s.plateforme === filtre)) : jeux);

// L'écran « À venir » : groupes de l'agenda, sorties du héros et prochain message Discord. Logique pure, l'heure est passée en
// argument. Toutes les distances sont en jours civils de Paris (jamais en millisecondes : les nuits de changement d'heure).
import { lignesJeu } from './lignes.js';
import { aCompteARebours, aujourdhuiParis, joursRestants, ajouterJours, partiesParis } from './dates.js';
import { JALONS } from '../../worker/discord.js';

export const GROUPES = [
  { cle: 'semaine', titre: 'Cette semaine' },
  { cle: 'mois', titre: 'Ce mois-ci' },
  { cle: 'plus', titre: 'Plus tard' },
  { cle: 'vague', titre: 'Date vague' },
  { cle: 'tbd', titre: 'À annoncer' },
];

// La ligne qui représente le jeu dans l'agenda et le héros : la prochaine date exacte (aujourd'hui compris) ; à défaut, une date
// vague ou TBD encore à venir. Une date exacte déjà passée ne représente plus rien : une autre machine attend.
export function ligneProche(jeu, machines, maintenantMs, options) {
  const lignes = lignesJeu(jeu, machines, options);
  const aujourdhui = aujourdhuiParis(maintenantMs);
  return lignes.find((l) => aCompteARebours(l) && l.date >= aujourdhui) ?? lignes.find((l) => !aCompteARebours(l)) ?? null;
}

export function groupeDe(ligne, maintenantMs) {
  if (aCompteARebours(ligne)) {
    const j = joursRestants(ligne.date, maintenantMs);
    return j <= 7 ? 'semaine' : j <= 30 ? 'mois' : 'plus';
  }
  return ligne.date && ligne.precision !== 'tbd' ? 'vague' : 'tbd';
}

const parDateEtTitre = (a, b) => String(a.ligne.date ?? '9999').localeCompare(String(b.ligne.date ?? '9999')) || a.jeu.titre.localeCompare(b.jeu.titre, 'fr');

// [{ cle, titre, elements: [{ jeu, ligne }] }] : les groupes vides sont omis, l'ordre est fixe.
export function grouperAgenda(jeux, machines, maintenantMs, options) {
  const parCle = new Map(GROUPES.map((g) => [g.cle, []]));
  for (const jeu of jeux) {
    const ligne = ligneProche(jeu, machines, maintenantMs, options);
    if (ligne) parCle.get(groupeDe(ligne, maintenantMs)).push({ jeu, ligne });
  }
  return GROUPES.map((g) => ({ ...g, elements: parCle.get(g.cle).sort(parDateEtTitre) })).filter((g) => g.elements.length > 0);
}

// Sorties du héros : la plus proche, puis, s'il y en a, celles qui tombent dans les 30 jours (trois au plus). Le héros ignore le
// filtre par console : c'est « la prochaine sortie », pas celle de la console choisie. Sans date exacte à venir : liste vide.
export function sortiesHeros(jeux, machines, maintenantMs, options) {
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const exactes = jeux
    .map((jeu) => ({ jeu, ligne: lignesJeu(jeu, machines, { ...options, filtre: '' }).find((l) => aCompteARebours(l) && l.date >= aujourdhui) }))
    .filter((e) => e.ligne)
    .sort(parDateEtTitre);
  if (exactes.length === 0) return [];
  const [premier, ...autres] = exactes;
  return [premier, ...autres.filter((e) => joursRestants(e.ligne.date, maintenantMs) <= 30)].slice(0, 3);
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

// Les lignes de sortie d'un jeu : une par date, les consoles qui sortent le même jour partagent la ligne (spec 4). Seules les
// machines cochées comptent (spec 2) ; un jeu suivi « quand même » montre toutes ses consoles.
import { dateRetenue, aCompteARebours } from './dates.js';
import { consoleRetenue } from './plateformes.js';

// `toutes` : met de côté la console d'achat prévue (la fiche montre les dates de toutes les consoles ; les cartes, une seule).
// `filtre` : prime sur la console prévue. Sinon un jeu à achat prévu sur Xbox, filtré sur Switch 2, perdait sa seule ligne (celle de la Xbox,
// coupée par le filtre) et s'affichait « Aucune sortie annoncée » à tort (vu le 26/12/2026).
export function lignesJeu(jeu, machines, { preferMonde = false, filtre = '', toutes = false } = {}) {
  let cles = [...new Set(jeu.sorties.map((s) => s.plateforme))];
  if (!jeu.horsMachines) cles = cles.filter((c) => machines.includes(c));
  const prevue = toutes || filtre ? '' : consoleRetenue(jeu, cles);
  if (prevue) cles = [prevue];
  if (filtre) cles = cles.filter((c) => c === filtre);
  const parDate = new Map();
  for (const cle of cles) {
    const r = dateRetenue(jeu.sorties.filter((s) => s.plateforme === cle), { preferMonde });
    const id = `${r.precision}|${r.date}|${r.regionEcrite}`;
    if (!parDate.has(id)) parDate.set(id, { cles: [], date: r.date, precision: r.precision, regionEcrite: r.regionEcrite, source: jeu.source });
    parDate.get(id).cles.push(cle);
  }
  // Dates exactes d'abord (par date), puis les dates vagues, puis TBD.
  const rang = (l) => (aCompteARebours(l) ? 0 : l.date ? 1 : 2);
  return [...parDate.values()].sort((x, y) => rang(x) - rang(y) || String(x.date).localeCompare(String(y.date)));
}

// Phrase sous les sorties d'un jeu quand IGDB en a renvoyé dont la date est illisible : sans elle, « aucune sortie » trompe.
export function texteEcartees(n) {
  const k = Number.isInteger(n) && n > 0 ? n : 0;
  return k ? `${k} sortie${k > 1 ? 's' : ''} écartée${k > 1 ? 's' : ''} : date illisible.` : '';
}

// La ligne que montre une carte à deux étages : la prochaine sortie exacte à venir ; à défaut la première date vague (ou TBD) ; à
// défaut, la plus récente déjà sortie. `plus` compte les autres lignes (dates), visibles dans la fiche. Les lignes arrivent triées
// par `lignesJeu` (exactes par date, puis vagues, puis TBD).
export function resumerLignes(lignes, aujourdhui) {
  if (!lignes.length) return { ligne: null, plus: 0 };
  const ligne = lignes.find((l) => aCompteARebours(l) && l.date >= aujourdhui) || lignes.find((l) => !aCompteARebours(l)) || lignes[lignes.length - 1];
  return { ligne, plus: lignes.length - 1 };
}

// La console d'achat prévue quand un filtre en désigne une autre : la carte montre alors la date du filtre, et ce repère dit où le jeu
// sera acheté. Vide sans filtre (la ligne montre déjà la console prévue), si le filtre est la console prévue, ou si celle-ci est ignorée.
export function achatAilleurs(jeu, machines, filtre) {
  if (!filtre) return '';
  let cles = [...new Set(jeu.sorties.map((s) => s.plateforme))];
  if (!jeu.horsMachines) cles = cles.filter((c) => machines.includes(c));
  const prevue = consoleRetenue(jeu, cles);
  return prevue && prevue !== filtre ? prevue : '';
}

// Console dont la vignette « précommandé » prend la couleur : la console d'achat prévue ; à défaut, la seule du jeu (pas d'ambiguïté) ;
// sinon aucune (vignette grise : on ne devine pas un choix qui n'a pas été fait).
export function consoleAchat(jeu, machines) {
  let cles = [...new Set(jeu.sorties.map((s) => s.plateforme))];
  if (!jeu.horsMachines) cles = cles.filter((c) => machines.includes(c));
  return consoleRetenue(jeu, cles) || (cles.length === 1 ? cles[0] : '');
}

// Saisie manuelle d'un jeu (ajout à la main, modification d'une fiche). Logique pure : le formulaire travaille sur un BROUILLON
// de chaînes (ce que tapent les champs), jamais sur la liste ; `validerEdition` le transforme en valeurs propres ou en messages
// d'erreur d'une phrase, et rien n'est écrit tant qu'il reste une erreur.
import { jourValide } from './dates.js';
import { urlHttps } from './url.js';
import { validerFiche, listeDepuisTexte, texteDepuisListe, FICHE_LIMITES } from './fiche.js';

export const PRECISIONS_SAISIE = [
  ['jour', 'Jour précis'],
  ['mois', 'Mois'],
  ['trimestre', 'Trimestre'],
  ['annee', 'Année'],
  ['tbd', 'À annoncer'],
];
export const ANNEE_MIN = 1990;
export const ANNEE_MAX = 2100;

export const ligneVide = (plateforme = 'PC') => ({ plateforme, precision: 'jour', jour: '', mois: '', trimestre: '1', annee: '', region: 'europe' });
// Les listes de la fiche (développeurs…) se saisissent en une ligne « A, B » ; `ficheSource` garde l'origine du texte (Wikipédia, RAWG)
// pour l'attribution, sans champ à l'écran.
const FICHE_VIDE = { description: '', developpeurs: '', editeurs: '', modes: '', serie: '', ficheSource: null };
export const brouillonVide = (machines = [], titre = '') => ({ titre, jaquette: '', ...FICHE_VIDE, sorties: [ligneVide(machines[0] ?? 'PC')] });

// Du jeu enregistré au brouillon : chaque sortie remplit le champ qui correspond à sa précision, les autres restent vides.
export function brouillonDepuisJeu(jeu) {
  return {
    titre: jeu.titre,
    // Un jeu manuel garde son image dans `jaquette`, les autres dans `jaquetteUrl` (vide = celle d'IGDB ou de RAWG).
    jaquette: (jeu.source === 'manuel' ? jeu.jaquette : jeu.jaquetteUrl) ?? '',
    description: jeu.fiche?.description ?? '',
    developpeurs: texteDepuisListe(jeu.fiche?.developpeurs),
    editeurs: texteDepuisListe(jeu.fiche?.editeurs),
    modes: texteDepuisListe(jeu.fiche?.modes),
    serie: jeu.fiche?.serie ?? '',
    ficheSource: jeu.fiche?.source ?? null,
    sorties: jeu.sorties.map((s) => {
      const base = { ...ligneVide(s.plateforme), precision: s.precision, region: s.region };
      if (!s.date) return base;
      const [a, m] = s.date.split('-');
      return { ...base, jour: s.date, mois: `${a}-${m}`, trimestre: String(Math.ceil(Number(m) / 3)), annee: a };
    }),
  };
}

// Une sortie du brouillon → { date } ou { erreur }. Les dates vagues sont rangées au premier jour de leur période, comme le fait
// IGDB, pour que `texteDate` les relise sans changement.
function dateDeLigne(l) {
  switch (l.precision) {
    case 'jour': return jourValide(l.jour) ? { date: l.jour } : { erreur: 'Choisis un jour du calendrier (jour, mois et année).' };
    case 'mois': return /^\d{4}-(0[1-9]|1[0-2])$/.test(l.mois) && anneeOk(l.mois.slice(0, 4)) ? { date: `${l.mois}-01` } : { erreur: `Choisis un mois et une année entre ${ANNEE_MIN} et ${ANNEE_MAX}.` };
    case 'trimestre': {
      const t = Number(l.trimestre);
      if (![1, 2, 3, 4].includes(t) || !anneeOk(l.annee)) return { erreur: `Trimestre et année (${ANNEE_MIN} à ${ANNEE_MAX}) requis.` };
      return { date: `${l.annee}-${String((t - 1) * 3 + 1).padStart(2, '0')}-01` };
    }
    case 'annee': return anneeOk(l.annee) ? { date: `${l.annee}-01-01` } : { erreur: `Écris une année entre ${ANNEE_MIN} et ${ANNEE_MAX}.` };
    case 'tbd': return { date: null };
    default: return { erreur: 'Choisis une précision pour cette date.' };
  }
}
const anneeOk = (a) => /^\d{4}$/.test(String(a)) && Number(a) >= ANNEE_MIN && Number(a) <= ANNEE_MAX;

// Erreurs par champ : « titre », « jaquette », « description », « developpeurs », « editeurs », « modes », « serie », « sorties » (liste entière) et « sortie-N » (la N-ième ligne). `valeurs` n'existe
// que sans erreur.
export function validerEdition(brouillon) {
  const erreurs = {};
  const titre = typeof brouillon.titre === 'string' ? brouillon.titre.trim() : '';
  if (!titre) erreurs.titre = 'Écris le titre du jeu.';
  else if (titre.length > 200) erreurs.titre = 'Le titre est trop long : 200 caractères au plus.';
  const jaquette = typeof brouillon.jaquette === 'string' ? brouillon.jaquette.trim() : '';
  if (jaquette && !urlHttps(jaquette)) erreurs.jaquette = "L'adresse de l'image doit commencer par https:// et ne pas contenir d'espace.";
  const { description, serie } = brouillon;
  if (typeof description === 'string' && description.length > FICHE_LIMITES.description) erreurs.description = `La description est trop longue : ${FICHE_LIMITES.description} caractères au plus.`;
  if (typeof serie === 'string' && serie.trim().length > FICHE_LIMITES.serie) erreurs.serie = `Le nom de la série est trop long : ${FICHE_LIMITES.serie} caractères au plus.`;
  const listes = {};
  for (const cle of ['developpeurs', 'editeurs', 'modes']) {
    listes[cle] = listeDepuisTexte(brouillon[cle]);
    if (listes[cle].length > FICHE_LIMITES.liste || listes[cle].some((x) => x.length > FICHE_LIMITES.element)) erreurs[cle] = `${FICHE_LIMITES.liste} éléments au plus, ${FICHE_LIMITES.element} caractères chacun, séparés par des virgules.`;
  }
  if (!brouillon.sorties.length) erreurs.sorties = 'Ajoute au moins une console avec sa date de sortie.';
  const sorties = [];
  const vus = new Set();
  brouillon.sorties.forEach((l, i) => {
    const r = dateDeLigne(l);
    if (r.erreur) { erreurs[`sortie-${i}`] = r.erreur; return; }
    const id = `${l.plateforme}|${l.region}`;
    if (vus.has(id)) { erreurs[`sortie-${i}`] = 'Cette console a déjà une date : retire la ligne ou change de console.'; return; }
    vus.add(id);
    sorties.push({ plateforme: l.plateforme, date: r.date, precision: l.precision, region: l.region });
  });
  if (Object.keys(erreurs).length) return { erreurs };
  const fiche = validerFiche({ description, serie, ...listes, source: brouillon.ficheSource });
  return { erreurs, valeurs: { titre, jaquette, fiche, sorties } };
}

// Le jeu à ajouter à la liste. L'identifiant est l'heure d'ajout en millisecondes : unique en pratique, et on avance d'un cran
// si deux jeux tombaient sur la même milliseconde. Il ne peut pas heurter un identifiant IGDB : la clé contient la source.
export function nouveauJeuManuel(valeurs, jeux, maintenant = Date.now()) {
  let igdbId = maintenant;
  while (jeux.some((j) => j.source === 'manuel' && j.igdbId === igdbId)) igdbId += 1;
  return { igdbId, source: 'manuel', titre: valeurs.titre, jaquette: valeurs.jaquette, ajouteLe: new Date(maintenant).toISOString(), horsMachines: false, sorties: valeurs.sorties, ...(valeurs.fiche ? { fiche: valeurs.fiche } : {}) };
}

export const brouillonModifie = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

// Onglets du formulaire : un seul panneau visible à la fois pour que la barre d'actions tienne
// à l'écran sans défilement. Une erreur peut donc tomber dans un onglet caché : ces fonctions disent
// lequel, pour y renvoyer l'utilisateur au lieu de le laisser devant un « Enregistrer » qui ne fait rien.
export const ONGLETS_EDITION = [['infos', 'Infos'], ['fiche', 'Fiche'], ['sorties', 'Sorties']];

export function ongletDeErreur(cle) {
  if (cle === 'titre' || cle === 'jaquette') return 'infos';
  if (cle === 'sorties' || cle.startsWith('sortie-')) return 'sorties';
  return 'fiche';
}

export const ongletsEnErreur = (erreurs) => new Set(Object.keys(erreurs).map(ongletDeErreur));

// L'ordre des onglets décide, pas celui des erreurs : l'utilisateur lit de gauche à droite.
export function premierOngletEnErreur(erreurs) {
  const en = ongletsEnErreur(erreurs);
  const trouve = ONGLETS_EDITION.find(([cle]) => en.has(cle));
  return trouve ? trouve[0] : null;
}

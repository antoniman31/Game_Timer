// Saisie manuelle d'un jeu (ajout à la main, modification d'une fiche). Logique pure : le formulaire travaille sur un BROUILLON
// de chaînes (ce que tapent les champs), jamais sur la liste ; `validerEdition` le transforme en valeurs propres ou en messages
// d'erreur d'une phrase, et rien n'est écrit tant qu'il reste une erreur.
import { jourValide } from './dates.js';
import { urlHttps } from './liste.js';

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
export const brouillonVide = (machines = [], titre = '') => ({ titre, jaquette: '', sorties: [ligneVide(machines[0] ?? 'PC')] });

// Du jeu enregistré au brouillon : chaque sortie remplit le champ qui correspond à sa précision, les autres restent vides.
export function brouillonDepuisJeu(jeu) {
  return {
    titre: jeu.titre,
    jaquette: jeu.source === 'manuel' ? jeu.jaquette : '',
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
      if (![1, 2, 3, 4].includes(t) || !anneeOk(l.annee)) return { erreur: `Choisis un trimestre et une année entre ${ANNEE_MIN} et ${ANNEE_MAX}.` };
      return { date: `${l.annee}-${String((t - 1) * 3 + 1).padStart(2, '0')}-01` };
    }
    case 'annee': return anneeOk(l.annee) ? { date: `${l.annee}-01-01` } : { erreur: `Écris une année entre ${ANNEE_MIN} et ${ANNEE_MAX}.` };
    case 'tbd': return { date: null };
    default: return { erreur: 'Choisis une précision pour cette date.' };
  }
}
const anneeOk = (a) => /^\d{4}$/.test(String(a)) && Number(a) >= ANNEE_MIN && Number(a) <= ANNEE_MAX;

// Erreurs par champ : « titre », « jaquette », « sorties » (liste entière) et « sortie-N » (la N-ième ligne). `valeurs` n'existe
// que sans erreur.
export function validerEdition(brouillon, { avecJaquette = false } = {}) {
  const erreurs = {};
  const titre = typeof brouillon.titre === 'string' ? brouillon.titre.trim() : '';
  if (!titre) erreurs.titre = 'Écris le titre du jeu.';
  else if (titre.length > 200) erreurs.titre = 'Le titre est trop long : 200 caractères au plus.';
  const jaquette = typeof brouillon.jaquette === 'string' ? brouillon.jaquette.trim() : '';
  if (avecJaquette && jaquette && !urlHttps(jaquette)) erreurs.jaquette = "L'adresse de l'image doit commencer par https:// et ne pas contenir d'espace.";
  if (!brouillon.sorties.length) erreurs.sorties = 'Ajoute au moins une console avec sa date de sortie.';
  const sorties = [];
  const vus = new Set();
  brouillon.sorties.forEach((l, i) => {
    const r = dateDeLigne(l);
    if (r.erreur) { erreurs[`sortie-${i}`] = r.erreur; return; }
    const id = `${l.plateforme}|${l.region}`;
    if (vus.has(id)) { erreurs[`sortie-${i}`] = 'Cette console a déjà une date : retire cette ligne ou change de console.'; return; }
    vus.add(id);
    sorties.push({ plateforme: l.plateforme, date: r.date, precision: l.precision, region: l.region });
  });
  if (Object.keys(erreurs).length) return { erreurs };
  return { erreurs, valeurs: { titre, jaquette: avecJaquette ? jaquette : '', sorties } };
}

// Le jeu à ajouter à la liste. L'identifiant est l'heure d'ajout en millisecondes : unique en pratique, et on avance d'un cran
// si deux jeux tombaient sur la même milliseconde. Il ne peut pas heurter un identifiant IGDB : la clé contient la source.
export function nouveauJeuManuel(valeurs, jeux, maintenant = Date.now()) {
  let igdbId = maintenant;
  while (jeux.some((j) => j.source === 'manuel' && j.igdbId === igdbId)) igdbId += 1;
  return { igdbId, source: 'manuel', titre: valeurs.titre, jaquette: valeurs.jaquette, ajouteLe: new Date(maintenant).toISOString(), horsMachines: false, sorties: valeurs.sorties };
}

export const brouillonModifie = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

// La liste des jeux suivis (gt_v1). Tout ce qui est relu du stockage passe par `validerEntree` : une entrée invalide est
// écartée et comptée, le nombre de corrections est annoncé à l'écran (spec).
import { jourValide, PRECISIONS } from './dates.js';
import { urlHttps } from './url.js';
import { validerFiche } from './fiche.js';

export const CLE = 'gt_v1';
// Un jeu IGDB et un jeu RAWG peuvent avoir le même numéro : l'unicité se juge sur la source ET l'identifiant.
export const cleJeu = (j) => `${j.source}:${j.igdbId}`;
const ERREUR_ECRITURE = "Liste non enregistrée : stockage du navigateur plein ou bloqué. Libère de la place, puis réessaie.";
const IMAGE_ID = /^[a-z0-9]{6,40}$/i;
export { urlHttps };

function validerSortie(s) {
  if (!s || typeof s !== 'object' || typeof s.plateforme !== 'string' || !s.plateforme || !PRECISIONS.includes(s.precision)) return null;
  if (s.precision !== 'tbd' && !jourValide(s.date)) return null;
  return { plateforme: s.plateforme.slice(0, 40), date: s.precision === 'tbd' ? null : s.date, precision: s.precision, region: typeof s.region === 'string' ? s.region.slice(0, 30) : 'monde' };
}

function validerEtat(x) {
  if (!x || typeof x !== 'object' || !PRECISIONS.includes(x.precision)) return null;
  if (x.precision !== 'tbd' && !jourValide(x.date)) return null;
  return { date: x.precision === 'tbd' ? null : x.date, precision: x.precision };
}

// Dernier changement de date constaté par l'actualisation (report, avance, date redevenue vague) : la sortie concernée, la date d'avant,
// celle d'après et le jour (Paris) où l'appli l'a vu. Facultatif ; la fiche ne l'affiche que tant qu'il décrit la date actuelle.
export function validerReport(r) {
  if (!r || typeof r !== 'object' || typeof r.plateforme !== 'string' || !r.plateforme || typeof r.region !== 'string' || !jourValide(r.le)) return null;
  const de = validerEtat(r.de);
  const vers = validerEtat(r.vers);
  return de && vers ? { plateforme: r.plateforme.slice(0, 40), region: r.region.slice(0, 30), de, vers, le: r.le } : null;
}

export function validerEntree(e) {
  if (!e || typeof e !== 'object' || !Number.isSafeInteger(e.igdbId) || e.igdbId <= 0) return null;
  const titre = typeof e.titre === 'string' ? e.titre.trim().slice(0, 200) : '';
  if (!titre) return null;
  const source = e.source === 'rawg' ? 'rawg' : e.source === 'manuel' ? 'manuel' : 'igdb';
  const jaquette = typeof e.jaquette === 'string' && (source === 'igdb' ? IMAGE_ID.test(e.jaquette) : source === 'manuel' ? urlHttps(e.jaquette) : e.jaquette.startsWith('https://')) ? e.jaquette : '';
  const ajouteLe = typeof e.ajouteLe === 'string' && !Number.isNaN(Date.parse(e.ajouteLe)) ? e.ajouteLe : new Date(0).toISOString();
  const sorties = Array.isArray(e.sorties) ? e.sorties.map(validerSortie).filter(Boolean) : [];
  // `modifie` : les dates d'un jeu IGDB ont été corrigées à la main, le cron ne le relit plus (le drapeau n'existe que s'il est vrai).
  // `fiche` (description, développeur…) et `jaquetteUrl` (image choisie à la main pour un jeu IGDB ou RAWG ; un jeu manuel a déjà `jaquette`)
  // sont facultatifs : ils n'existent que s'ils sont valides.
  const fiche = validerFiche(e.fiche);
  const report = validerReport(e.report);
  const jaquetteUrl = source !== 'manuel' && urlHttps(e.jaquetteUrl) ? e.jaquetteUrl : '';
  // `consolePrevue` : la console d'achat choisie sur la fiche ; elle n'existe que si le jeu sort encore sur cette console.
  const consolePrevue = typeof e.consolePrevue === 'string' && sorties.some((s) => s.plateforme === e.consolePrevue) ? e.consolePrevue : '';
  // `precommande` : Antoni a précommandé ce jeu (réglé sur la fiche) ; comme `modifie`, il n'existe que s'il est vrai.
  return { igdbId: e.igdbId, titre, jaquette, source, ajouteLe, horsMachines: e.horsMachines === true, sorties, ...(e.modifie === true ? { modifie: true } : {}), ...(e.precommande === true ? { precommande: true } : {}), ...(report ? { report } : {}), ...(fiche ? { fiche } : {}), ...(jaquetteUrl ? { jaquetteUrl } : {}), ...(consolePrevue ? { consolePrevue } : {}) };
}

// Ce que le relais reçoit d'un jeu : ni fiche, ni image choisie, ni historique de report. Le cron n'a besoin que du titre et des dates, et 500 fiches
// dépasseraient la limite de taille de la copie (400 000 caractères) ; la fiche reste sur l'appareil.
export function pourRelais(jeu) {
  const copie = { ...jeu };
  delete copie.fiche;
  delete copie.jaquetteUrl;
  delete copie.report; // l'historique d'un report n'est utile qu'à l'écran
  return copie;
}

export const ALERTE_ABIMEE = 'Liste abîmée, non chargée : une copie est gardée dans Réglages › Sauvegarde.';

// Lit la liste ; renvoie aussi le nombre d'entrées écartées et une alerte si le stockage est illisible.
export function lireListe(stockage = globalThis.localStorage) {
  let brut;
  try { brut = stockage.getItem(CLE); } catch { return { jeux: [], ecartees: 0, alerte: "Stockage illisible, liste non chargée : autorise le stockage du site, puis recharge." }; }
  if (brut === null) return { jeux: [], ecartees: 0, alerte: '' };
  let donnees;
  // Texte abîmé : on le rend tel quel (`brut`) pour que l'appli en garde une copie avant la première écriture ; le message suppose
  // que cette copie réussit, `alerteAbimee` (sauvegarde.js) le corrige si ce n'est pas le cas.
  try { donnees = JSON.parse(brut); } catch { return { jeux: [], ecartees: 0, alerte: ALERTE_ABIMEE, brut }; }
  if (!Array.isArray(donnees)) return { jeux: [], ecartees: 0, alerte: ALERTE_ABIMEE, brut };
  const vus = new Set();
  const jeux = [];
  for (const e of donnees) {
    const v = validerEntree(e);
    if (v && !vus.has(cleJeu(v))) { vus.add(cleJeu(v)); jeux.push(v); }
  }
  return { jeux, ecartees: donnees.length - jeux.length, alerte: '' };
}

export function ecrireListe(jeux, stockage = globalThis.localStorage) {
  try { stockage.setItem(CLE, JSON.stringify(jeux)); return { ok: true }; } catch { return { ok: false, raison: ERREUR_ECRITURE }; }
}

// Vrai si aucune sortie du jeu n'est sur une des machines cochées (spec 3 : avertissement avant d'ajouter).
export const horsMachines = (jeu, machines) => !jeu.sorties.some((s) => machines.includes(s.plateforme));

// Ajoute un jeu ; un doublon (même id IGDB) est refusé avec une raison. N'écrit pas : l'appelant écrit puis affiche l'échec.
export function ajouter(jeux, jeu, { machines, quandMeme = false, maintenant = new Date() } = {}) {
  if (jeux.some((j) => cleJeu(j) === cleJeu(jeu))) return { ok: false, raison: `« ${jeu.titre} » est déjà dans ta liste.` };
  const hors = horsMachines(jeu, machines);
  if (hors && !quandMeme) return { ok: false, horsMachines: true, raison: `« ${jeu.titre} » ne sort sur aucune de tes machines : choisis de le suivre quand même ou de l'ignorer.` };
  const { ecartees: _ecartees, ...propre } = jeu;
  return { ok: true, jeux: [...jeux, { ...propre, ajouteLe: maintenant.toISOString(), horsMachines: hors }] };
}

export const retirer = (jeux, cle) => jeux.filter((j) => cleJeu(j) !== cle);

// Remet un jeu retiré (annulation) à sa place d'origine, sans doublon.
export function reinserer(jeux, jeu, position) {
  if (jeux.some((j) => cleJeu(j) === cleJeu(jeu))) return jeux;
  const i = Math.min(Math.max(position, 0), jeux.length);
  return [...jeux.slice(0, i), jeu, ...jeux.slice(i)];
}

// Enregistre une modification d'Antoni (titre, sorties, et jaquette pour un jeu manuel) en gardant la place, l'identité et la date
// d'ajout du jeu. Corriger les DATES d'un jeu IGDB le fige (`modifie`) : sans ça, le cron relirait IGDB le lendemain matin et
// écraserait la correction. Un simple changement de titre ne fige rien. N'écrit pas : l'appelant écrit puis affiche l'échec.
export function modifierJeu(jeux, cle, valeurs, { machines }) {
  const i = jeux.findIndex((j) => cleJeu(j) === cle);
  if (i < 0) return { ok: false, raison: "Ce jeu n'est plus dans ta liste : ferme la fiche." };
  const ancien = jeux[i];
  const datesChangees = JSON.stringify(ancien.sorties) !== JSON.stringify(valeurs.sorties);
  const brouillon = {
    ...ancien,
    titre: valeurs.titre,
    sorties: valeurs.sorties,
    // Fiche et image choisie sont toujours remplacées par la saisie (vide = effacée) ; l'image d'un jeu manuel est sa `jaquette`.
    ...(ancien.source === 'manuel' ? { jaquette: valeurs.jaquette } : { jaquetteUrl: valeurs.jaquette }),
    fiche: valeurs.fiche,
    ...(datesChangees && ancien.source === 'igdb' ? { modifie: true } : {}),
  };
  const jeu = validerEntree({ ...brouillon, horsMachines: horsMachines(brouillon, machines) });
  if (!jeu) return { ok: false, raison: "Enregistrement impossible : vérifie le titre et les dates." };
  return { ok: true, jeu, jeux: [...jeux.slice(0, i), jeu, ...jeux.slice(i + 1)] };
}

// Choisit (ou efface, avec une chaîne vide) la console d'achat prévue d'un jeu. N'écrit pas : l'appelant écrit puis affiche l'échec.
export function choisirConsolePrevue(jeux, cle, console) {
  const i = jeux.findIndex((j) => cleJeu(j) === cle);
  if (i < 0) return { ok: false, raison: "Ce jeu n'est plus dans ta liste : ferme la fiche." };
  const ancien = jeux[i];
  if (console && !ancien.sorties.some((s) => s.plateforme === console)) return { ok: false, raison: "Ce jeu ne sort pas sur cette console : choisis-en une de la liste." };
  const { consolePrevue: _, ...sans } = ancien;
  const jeu = validerEntree(console ? { ...sans, consolePrevue: console } : sans);
  if (!jeu) return { ok: false, raison: 'Enregistrement impossible : vérifie le jeu.' };
  return { ok: true, jeu, jeux: [...jeux.slice(0, i), jeu, ...jeux.slice(i + 1)] };
}

// Marque (ou démarque) un jeu comme précommandé. N'écrit pas : l'appelant écrit puis affiche l'échec.
export function basculerPrecommande(jeux, cle, precommande) {
  const i = jeux.findIndex((j) => cleJeu(j) === cle);
  if (i < 0) return { ok: false, raison: "Ce jeu n'est plus dans ta liste : ferme la fiche." };
  const { precommande: _, ...sans } = jeux[i];
  const jeu = validerEntree(precommande ? { ...sans, precommande: true } : sans);
  if (!jeu) return { ok: false, raison: 'Enregistrement impossible : vérifie le jeu.' };
  return { ok: true, jeu, jeux: [...jeux.slice(0, i), jeu, ...jeux.slice(i + 1)] };
}

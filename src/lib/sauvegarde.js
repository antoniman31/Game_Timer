// Sauvegarde de la liste et des réglages dans un fichier JSON, et restauration par fusion. Logique pure : le fichier est une
// entrée non fiable (il peut venir d'ailleurs ou être abîmé), chaque jeu repasse donc par `validerEntree`.
// Ne sortent jamais du fichier : les clés RAWG et SteamGridDB, le code de liste et l'adresse du relais (ils se ressaisissent dans l'appli).
import { aujourdhuiParis, dateNumerique, joursRestants, jourValide } from './dates.js';
import { validerEntree, cleJeu, horsMachines, ALERTE_ABIMEE } from './liste.js';
import { machinesValides } from './plateformes.js';
import { triValide, triSortisValide, TRIS_SORTIS } from './tri.js';
import { AFFICHAGES, affichageValide } from './reglages.js';
import { choixValide } from './theme.js';

export const FORMAT = 'game-timer-sauvegarde';
export const VERSION = 1;
// Garde la lecture en mémoire bornée : un fichier plus gros n'est pas une sauvegarde de cette appli (mesure dans le test).
export const LIMITE_OCTETS = 10 * 1024 * 1024;
// Au-delà, « Réglages » le signale. Choix d'Antoni par défaut (30 jours), pas une mesure.
export const RAPPEL_JOURS = 30;

// Seuls ces réglages entrent dans le fichier : une liste blanche, pour qu'une clé ajoutée plus tard n'y fuite pas par accident.
export function reglagesPourFichier({ machines, region, tri, triSortis, affichage, affichageSortis, theme } = {}) {
  return {
    machines: machinesValides(machines),
    region: region === 'monde' ? 'monde' : 'europe',
    tri: triValide(tri),
    triSortis: triSortisValide(triSortis),
    affichage: affichageValide('avenir', affichage),
    affichageSortis: affichageValide('sortis', affichageSortis),
    theme: choixValide(theme),
  };
}

// `exporteLe` est un jour civil de Paris (pas un instant UTC) : c'est ce que l'écran affiche et ce qui sert au rappel.
export function construireSauvegarde({ jeux, reglages, maintenantMs }) {
  return { format: FORMAT, version: VERSION, exporteLe: aujourdhuiParis(maintenantMs), jeux, reglages: reglagesPourFichier(reglages) };
}

export const nomFichier = (maintenantMs) => `game-timer-${aujourdhuiParis(maintenantMs)}.json`;

// Réglages du fichier : chacun est facultatif et validé ; un champ absent ou invalide n'est pas touché à la restauration.
function reglagesDuFichier(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const sortie = {};
  if (Array.isArray(r.machines)) sortie.machines = machinesValides(r.machines);
  if (r.region === 'monde' || r.region === 'europe') sortie.region = r.region;
  if (typeof r.tri === 'string' && triValide(r.tri) === r.tri) sortie.tri = r.tri;
  if (TRIS_SORTIS.includes(r.triSortis)) sortie.triSortis = r.triSortis;
  // Un fichier d'avant la séparation des écrans porte « agenda », un fichier d'avant le 26/12/2026 peut porter « console » : ils se restaurent en liste
  // au lieu d'être refusés. « Sortis » n'a ni console ni agenda, une valeur refusée n'y est pas reprise.
  if (r.affichage === 'agenda' || r.affichage === 'console') sortie.affichage = 'liste';
  else if (AFFICHAGES.avenir.includes(r.affichage)) sortie.affichage = r.affichage;
  if (AFFICHAGES.sortis.includes(r.affichageSortis)) sortie.affichageSortis = r.affichageSortis;
  if (typeof r.theme === 'string' && choixValide(r.theme) === r.theme) sortie.theme = r.theme;
  return Object.keys(sortie).length ? sortie : null;
}

// Lit le texte d'un fichier. Renvoie { ok: true, jeux, ignores, reglages } ou { ok: false, raison } (une phrase, avec le geste).
export function lireSauvegarde(texte) {
  if (typeof texte !== 'string') return { ok: false, raison: 'Fichier illisible : choisis un fichier .json exporté par Game_Timer.' };
  let d;
  try { d = JSON.parse(texte); } catch { return { ok: false, raison: 'Fichier illisible : choisis un fichier .json exporté par Game_Timer.' }; }
  if (!d || typeof d !== 'object' || d.format !== FORMAT || !Array.isArray(d.jeux)) {
    return { ok: false, raison: "Ce fichier n'est pas une sauvegarde Game_Timer : choisis celui exporté depuis Réglages." };
  }
  if (d.version !== VERSION) {
    return { ok: false, raison: `Sauvegarde d'une autre version de l'appli (v${String(d.version).slice(0, 6)}) : mets l'appli à jour, puis réessaie.` };
  }
  const vus = new Set();
  const jeux = [];
  for (const e of d.jeux) {
    const v = validerEntree(e);
    if (v && !vus.has(cleJeu(v))) { vus.add(cleJeu(v)); jeux.push(v); }
  }
  if (!jeux.length) return { ok: false, raison: 'Aucun jeu lisible dans ce fichier : choisis une autre sauvegarde.' };
  return { ok: true, jeux, ignores: d.jeux.length - jeux.length, reglages: reglagesDuFichier(d.reglages) };
}

// Fusion : ta liste actuelle l'emporte sur un doublon (restaurer un vieux fichier ne peut rien écraser) ; les jeux du fichier qui
// manquent s'ajoutent à la fin, dans l'ordre du fichier. `horsMachines` est recalculé avec les machines qui seront en vigueur.
export function fusionner(actuels, duFichier, machines) {
  const presents = new Set(actuels.map(cleJeu));
  const nouveaux = duFichier.filter((j) => !presents.has(cleJeu(j))).map((j) => ({ ...j, horsMachines: horsMachines(j, machines) }));
  return { jeux: [...actuels, ...nouveaux], ajoutes: nouveaux.length, presents: duFichier.length - nouveaux.length };
}

// Ligne « Dernière sauvegarde » de Réglages. `derniere` est un jour civil de Paris ('' si jamais exporté).
export function etatSauvegarde({ derniere, nbJeux, maintenantMs }) {
  if (nbJeux === 0) return { texte: 'Rien à sauvegarder : ta liste est vide.', avertir: false };
  if (!jourValide(derniere)) return { texte: "Jamais sauvegardé : exporte ta liste pour ne pas la perdre.", avertir: true };
  const ecoules = -joursRestants(derniere, maintenantMs);
  const date = dateNumerique(derniere, maintenantMs);
  if (ecoules > RAPPEL_JOURS) return { texte: `Dernière sauvegarde le ${date}, il y a ${ecoules} jours : exporte à nouveau.`, avertir: true };
  return { texte: `Dernière sauvegarde le ${date}.`, avertir: false };
}

// --- Copie du texte abîmé ---
// Quand `gt_v1` est illisible, la liste chargée est vide et la première écriture (un ajout) l'écraserait. Avant ça, le texte brut
// est copié tel quel dans une clé à part : Antoni peut l'exporter pour le réparer à la main. Une seule copie, la première : une
// seconde corruption ne la remplace pas (la première est la plus instructive, et rien n'est écrasé en silence).
export const CLE_ABIMEE = 'gt_v1_abimee';
const ERREUR_COPIE = "Copie non gardée : stockage du navigateur plein ou bloqué. Libère de la place, puis recharge l'appli.";

// Valeur relue du stockage = entrée non fiable : une forme inattendue compte pour « pas de copie ».
export function lireAbimee(stockage = globalThis.localStorage) {
  let d;
  try { d = JSON.parse(stockage.getItem(CLE_ABIMEE)); } catch { return null; }
  if (!d || typeof d !== 'object' || typeof d.texte !== 'string' || !jourValide(d.jour)) return null;
  return { jour: d.jour, texte: d.texte, octets: new TextEncoder().encode(d.texte).length };
}

// Garde le texte abîmé sans toucher à `gt_v1`. statut : 'creee' (copie faite, ou déjà faite pour ce même texte : relancer l'appli
// ne change rien) ou 'ancienne' (une copie d'un autre texte existe déjà et reste).
export function conserverAbimee(brut, jour, stockage = globalThis.localStorage) {
  const existante = lireAbimee(stockage);
  if (existante) return { ok: true, statut: existante.texte === brut ? 'creee' : 'ancienne' };
  try { stockage.setItem(CLE_ABIMEE, JSON.stringify({ jour, texte: brut })); return { ok: true, statut: 'creee' }; } catch { return { ok: false, raison: ERREUR_COPIE }; }
}

export function oublierAbimee(stockage = globalThis.localStorage) {
  try { stockage.removeItem(CLE_ABIMEE); return { ok: true }; } catch { return { ok: false, raison: "Copie non supprimée : stockage du navigateur bloqué. Autorise le stockage du site, puis réessaie." }; }
}

// Message d'alerte selon ce que la mise de côté a donné.
export function alerteAbimee(resultat) {
  if (!resultat.ok) return "Liste abîmée, non chargée, et sa copie n'a pas pu être gardée : libère de la place, puis recharge l'appli.";
  if (resultat.statut === 'ancienne') return 'Liste abîmée, non chargée : une copie plus ancienne est déjà gardée dans Réglages › Sauvegarde, pas celle-ci.';
  return ALERTE_ABIMEE;
}

export const tailleLisible = (octets) => (octets < 1024 ? `${octets} octet${octets > 1 ? 's' : ''}` : `${Math.ceil(octets / 1024)} Ko`);

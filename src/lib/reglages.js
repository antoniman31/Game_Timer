// Réglages stockés sur l'appareil : machines cochées (gt_machines) et adresse du relais (gt_relais). Tout ce qui est relu du
// stockage est une entrée non fiable ; toute écriture renvoie un résultat que l'écran affiche en cas d'échec.
import { machinesValides, CLES } from './plateformes.js';
import { triValide } from './tri.js';
import { jourValide } from './dates.js';

export const CLE_MACHINES = 'gt_machines';
export const CLE_RELAIS = 'gt_relais';
const ERREUR_ECRITURE = "Réglage non enregistré : stockage du navigateur plein ou bloqué. Libère de la place, puis réessaie.";

export function lireMachines(stockage = globalThis.localStorage) {
  try { return machinesValides(JSON.parse(stockage.getItem(CLE_MACHINES))); } catch { return machinesValides(null); }
}

export function ecrireMachines(liste, stockage = globalThis.localStorage) {
  const propres = machinesValides(liste);
  try { stockage.setItem(CLE_MACHINES, JSON.stringify(propres)); return { ok: true, machines: propres }; } catch { return { ok: false, raison: ERREUR_ECRITURE }; }
}

// Adresse du relais : une origine https (ou http sur localhost pour le développement), sans chemin. Renvoie '' si invalide.
export function adresseRelaisValide(texte) {
  if (typeof texte !== 'string') return '';
  let u;
  try { u = new URL(texte.trim()); } catch { return ''; }
  const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) return '';
  if (u.username || u.password || (u.pathname !== '/' && u.pathname !== '') || u.search || u.hash) return '';
  return u.origin;
}

export function lireRelais(stockage = globalThis.localStorage) {
  try { return adresseRelaisValide(stockage.getItem(CLE_RELAIS)); } catch { return ''; }
}

export function ecrireRelais(texte, stockage = globalThis.localStorage) {
  const vide = typeof texte === 'string' && texte.trim() === '';
  const adresse = vide ? '' : adresseRelaisValide(texte);
  if (!vide && !adresse) return { ok: false, raison: "Adresse invalide : https complète, sans chemin (ex. https://game-timer-proxy.moi.workers.dev)." };
  try { if (adresse) stockage.setItem(CLE_RELAIS, adresse); else stockage.removeItem(CLE_RELAIS); return { ok: true, adresse }; } catch { return { ok: false, raison: ERREUR_ECRITURE }; }
}

// --- Affichage de la liste : tri, filtre par console, région prioritaire (gardés sur l'appareil) ---
export const CLE_TRI = 'gt_tri';
export const CLE_FILTRE = 'gt_filtre';
export const CLE_REGION = 'gt_region';
export const CLE_CLES = 'gt_keys';
export const CLE_AFFICHAGE = 'gt_affichage';
export const CLE_AFFICHAGE_OUVERT = 'gt_affichage_ouvert';
export const CLE_SAUVEGARDE = 'gt_derniere_sauvegarde';

const lire = (cle, stockage) => { try { return stockage.getItem(cle); } catch { return null; } };
const ecrire = (cle, valeur, stockage) => { try { if (valeur) stockage.setItem(cle, valeur); else stockage.removeItem(cle); return { ok: true }; } catch { return { ok: false, raison: ERREUR_ECRITURE }; } };

export const lireTri = (stockage = globalThis.localStorage) => triValide(lire(CLE_TRI, stockage));
export const ecrireTri = (tri, stockage = globalThis.localStorage) => ecrire(CLE_TRI, triValide(tri), stockage);
export const lireFiltre = (stockage = globalThis.localStorage) => { const v = lire(CLE_FILTRE, stockage); return CLES.includes(v) ? v : ''; };
export const ecrireFiltre = (cle, stockage = globalThis.localStorage) => ecrire(CLE_FILTRE, CLES.includes(cle) ? cle : '', stockage);
export const lireRegion = (stockage = globalThis.localStorage) => (lire(CLE_REGION, stockage) === 'monde' ? 'monde' : 'europe');
export const ecrireRegion = (region, stockage = globalThis.localStorage) => ecrire(CLE_REGION, region === 'monde' ? 'monde' : '', stockage);

// Modes d'affichage de « À venir » ; une valeur inconnue (stockage abîmé, ancienne version) retombe sur la liste.
export const AFFICHAGES = ['liste', 'grille', 'agenda', 'console'];
export const affichageValide = (v) => (AFFICHAGES.includes(v) ? v : 'liste');
export const lireAffichage = (stockage = globalThis.localStorage) => affichageValide(lire(CLE_AFFICHAGE, stockage));
export const ecrireAffichage = (mode, stockage = globalThis.localStorage) => ecrire(CLE_AFFICHAGE, mode === 'liste' ? '' : affichageValide(mode), stockage);

// Bloc « Affichage » de « À venir » : replié par défaut (il prenait deux lignes avant la liste), l'état est mémorisé. Seule la valeur
// '1' l'ouvre : une valeur inconnue (stockage abîmé) laisse le bloc replié.
export const lireAffichageOuvert = (stockage = globalThis.localStorage) => lire(CLE_AFFICHAGE_OUVERT, stockage) === '1';
export const ecrireAffichageOuvert = (ouvert, stockage = globalThis.localStorage) => ecrire(CLE_AFFICHAGE_OUVERT, ouvert ? '1' : '', stockage);

// Jour (civil, Paris) du dernier export de sauvegarde ; une valeur qui n'est pas un jour valide compte pour « jamais exporté ».
export const lireDerniereSauvegarde = (stockage = globalThis.localStorage) => { const v = lire(CLE_SAUVEGARDE, stockage); return jourValide(v) ? v : ''; };
export const ecrireDerniereSauvegarde = (jour, stockage = globalThis.localStorage) => ecrire(CLE_SAUVEGARDE, jourValide(jour) ? jour : '', stockage);

// Clé RAWG, saisie par Antoni dans l'appli (règle « Secrets ») : jamais dans le dépôt, jamais renvoyée par un journal.
// Les clés (RAWG, SteamGridDB) vivent dans un seul enregistrement { rawg, sgdb } : écrire l'une garde l'autre, et un ancien enregistrement
// avec RAWG seul reste lisible. Une donnée du stockage n'est jamais de confiance : tout ce qui n'est pas un objet est ignoré.
function lireCles(stockage) {
  try { const v = JSON.parse(lire(CLE_CLES, stockage)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
const propreCle = (v) => (typeof v === 'string' ? v.trim().slice(0, 100) : '');
function ecrireCle(nom, cle, stockage) {
  const propre = propreCle(cle);
  if (/[^\w-]/.test(propre)) return { ok: false, raison: "Clé invalide : recopie-la telle quelle, sans espace ni guillemet." };
  const cles = { ...lireCles(stockage) };
  if (propre) cles[nom] = propre; else delete cles[nom];
  return ecrire(CLE_CLES, Object.keys(cles).length ? JSON.stringify(cles) : '', stockage);
}
export const lireCleRawg = (stockage = globalThis.localStorage) => propreCle(lireCles(stockage).rawg);
export const ecrireCleRawg = (cle, stockage = globalThis.localStorage) => ecrireCle('rawg', cle, stockage);
// Clé SteamGridDB (jaquettes) : envoyée au relais dans un en-tête, qui la préfère à son secret SGDB_API_KEY.
export const lireCleSgdb = (stockage = globalThis.localStorage) => propreCle(lireCles(stockage).sgdb);
export const ecrireCleSgdb = (cle, stockage = globalThis.localStorage) => ecrireCle('sgdb', cle, stockage);

// Réglages stockés sur l'appareil : machines cochées (gt_machines) et adresse du relais (gt_relais). Tout ce qui est relu du
// stockage est une entrée non fiable ; toute écriture renvoie un résultat que l'écran affiche en cas d'échec.
import { machinesValides } from './plateformes.js';

export const CLE_MACHINES = 'gt_machines';
export const CLE_RELAIS = 'gt_relais';
const ERREUR_ECRITURE = "Le réglage n'a pas pu être enregistré : le stockage du navigateur est indisponible ou plein. Libère de la place ou autorise-le, puis réessaie.";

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
  if (!vide && !adresse) return { ok: false, raison: "Cette adresse n'est pas valide : écris l'adresse https complète du relais, sans chemin (par exemple https://game-timer-proxy.mon-compte.workers.dev)." };
  try { if (adresse) stockage.setItem(CLE_RELAIS, adresse); else stockage.removeItem(CLE_RELAIS); return { ok: true, adresse }; } catch { return { ok: false, raison: ERREUR_ECRITURE }; }
}

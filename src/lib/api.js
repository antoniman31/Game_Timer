// Seul point de passage réseau de l'appli (convention du dépôt) : le relais `game-timer-proxy`. Aucune clé ici.
import { normaliserReponse } from './igdb.js';
import { normaliserReponseRawg } from './rawg.js';

const MESSAGE_INJOIGNABLE = "Le relais est injoignable : vérifie ta connexion et l'adresse du relais dans Réglages, puis réessaie.";
const MESSAGE_ABSENT = "Le relais n'est pas configuré : renseigne son adresse dans Réglages.";

export class ErreurApi extends Error {}

async function appeler(relais, chemin, corps, { signal, fetchFn = globalThis.fetch } = {}) {
  if (!relais) throw new ErreurApi(MESSAGE_ABSENT);
  let rep;
  try {
    rep = await fetchFn(`${relais}${chemin}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw e; // une recherche remplacée par la suivante n'est pas une erreur
    throw new ErreurApi(MESSAGE_INJOIGNABLE);
  }
  const donnees = await rep.json().catch(() => null);
  if (!rep.ok) throw new ErreurApi(typeof donnees?.erreur === 'string' ? donnees.erreur : MESSAGE_INJOIGNABLE);
  return donnees;
}

export async function rechercherJeux(relais, q, options) {
  return normaliserReponse(await appeler(relais, '/igdb/recherche', { q }, options));
}

export async function chargerJeux(relais, ids, options) {
  return normaliserReponse(await appeler(relais, '/igdb/jeux', { ids }, options));
}

// --- RAWG (repli) : appelé directement depuis le navigateur avec la clé d'Antoni, saisie dans Réglages (jamais dans le dépôt). ---
const MESSAGE_RAWG = "RAWG est injoignable : vérifie ta connexion et ta clé dans Réglages, puis réessaie.";

async function appelerRawg(cle, requete, { signal, fetchFn = globalThis.fetch } = {}) {
  if (!cle) throw new ErreurApi("Aucune clé RAWG : colle ta clé dans Réglages pour utiliser le repli RAWG.");
  let rep;
  try { rep = await fetchFn(`https://api.rawg.io/api/games?key=${encodeURIComponent(cle)}&${requete}`, { signal }); } catch (e) { if (e?.name === 'AbortError') throw e; throw new ErreurApi(MESSAGE_RAWG); }
  if (rep.status === 401 || rep.status === 403) throw new ErreurApi("RAWG refuse cette clé : recopie-la depuis ton compte RAWG dans Réglages.");
  if (!rep.ok) throw new ErreurApi(MESSAGE_RAWG);
  const donnees = await rep.json().catch(() => null);
  if (!donnees) throw new ErreurApi(MESSAGE_RAWG);
  return donnees;
}

export async function rechercherRawg(cle, q, options) {
  return normaliserReponseRawg(await appelerRawg(cle, `search=${encodeURIComponent(q)}&page_size=10`, options));
}

// « Tester » de Réglages : une requête minimale, qui dit si la clé est acceptée.
export async function testerCleRawg(cle, options) {
  await appelerRawg(cle, 'page_size=1', options);
  return true;
}

// --- Copie de la liste côté relais (T7) et message TEST (T9). Le code part dans un en-tête, jamais dans l'URL. ---
async function appelerListe(relais, methode, chemin, code, corps, { signal, fetchFn = globalThis.fetch } = {}) {
  if (!relais) throw new ErreurApi(MESSAGE_ABSENT);
  let rep;
  try {
    rep = await fetchFn(`${relais}${chemin}`, { method: methode, headers: { 'Content-Type': 'application/json', 'X-Code-Liste': code }, body: corps === undefined ? undefined : JSON.stringify(corps), signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    throw new ErreurApi(MESSAGE_INJOIGNABLE);
  }
  const donnees = await rep.json().catch(() => null);
  if (!rep.ok) throw new ErreurApi(typeof donnees?.erreur === 'string' ? donnees.erreur : MESSAGE_INJOIGNABLE);
  return donnees;
}

export const deposerListe = (relais, code, liste, options) => appelerListe(relais, 'PUT', '/liste', code, liste, options);
export const lireListeDistante = (relais, code, options) => appelerListe(relais, 'GET', '/liste', code, undefined, options);
export const envoyerEssai = (relais, code, options) => appelerListe(relais, 'POST', '/essai', code, undefined, options);

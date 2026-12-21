// Seul point de passage réseau de l'appli (convention du dépôt) : le relais `game-timer-proxy`. Aucune clé ici.
import { normaliserReponse } from './igdb.js';
import { normaliserReponseRawg } from './rawg.js';
import { lireCleRelais } from './reglages.js';
import { jeuxSgdb, grillesSgdb } from './sgdb.js';
import { titresWikipedia, meilleurTitre, articleWikipedia, qidWikidata, idsWikidata, infosWikidata, ficheDepuisWikipedia, ficheDepuisRawg } from './fiche.js';

const MESSAGE_INJOIGNABLE = "Relais injoignable : vérifie ta connexion et son adresse dans Réglages.";
const MESSAGE_ABSENT = "Pas de relais : ajoute son adresse dans Réglages.";

export class ErreurApi extends Error {}

// Délai maximum d'une requête sans signal d'appelant. Une requête avalée par le réseau (portail Wi-Fi, connexion qui tombe) ne répond
// jamais : sans délai, l'actualisation reste « en cours » et plus aucune ne part avant un rechargement, or une PWA reste ouverte des
// jours. 20 s est un choix, pas une mesure. `AbortSignal.timeout` rejette avec une `TimeoutError` (doc MDN, disponible dans tous les
// navigateurs depuis avril 2024) et compte le temps actif : le délai ne court pas quand la page est en pause.
export const DELAI_RESEAU_MS = 20000;
// Un signal donné par l'appelant garde la main (une recherche remplacée par la suivante s'annule elle-même).
export const signalAvecDelai = (signal, ms = DELAI_RESEAU_MS) => signal ?? AbortSignal.timeout(ms);

// Lue au moment de l'appel : une clé tout juste enregistrée sert dès la requête suivante.
const enteteRelais = () => { const cle = lireCleRelais(); return cle ? { 'X-Cle-Relais': cle } : {}; };

async function appeler(relais, chemin, corps, { signal, fetchFn = globalThis.fetch, cleSgdb = '' } = {}) {
  if (!relais) throw new ErreurApi(MESSAGE_ABSENT);
  let rep;
  try {
    rep = await fetchFn(`${relais}${chemin}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...enteteRelais(), ...(cleSgdb ? { 'X-Cle-Sgdb': cleSgdb } : {}) }, body: JSON.stringify(corps), signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw e; // une recherche remplacée par la suivante n'est pas une erreur
    throw new ErreurApi(MESSAGE_INJOIGNABLE);
  }
  const donnees = await rep.json().catch(() => null);
  // Délai dépassé pendant la lecture du corps : sans ce contrôle, `null` deviendrait une liste vide prise pour un succès.
  if (signal?.aborted && signal.reason?.name === 'TimeoutError') throw new ErreurApi(MESSAGE_INJOIGNABLE);
  if (!rep.ok) throw new ErreurApi(typeof donnees?.erreur === 'string' ? donnees.erreur : MESSAGE_INJOIGNABLE);
  return donnees;
}

export async function rechercherJeux(relais, q, options) {
  return normaliserReponse(await appeler(relais, '/igdb/recherche', { q }, options));
}

export async function chargerJeux(relais, ids, options) {
  return normaliserReponse(await appeler(relais, '/igdb/jeux', { ids }, options));
}

// Relit des jeux par lots de 50 (limite de la route), avec 300 ms entre deux lots (IGDB accepte 4 requêtes par seconde). Un lot qui échoue
// fait échouer l'ensemble : l'actualisation des dates est tout ou rien, jamais une liste à moitié mise à jour.
export async function chargerJeuxParLots(relais, ids, options, { pause = (ms) => new Promise((r) => setTimeout(r, ms)), delaiMs = DELAI_RESEAU_MS } = {}) {
  const frais = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    if (i > 0) await pause(300);
    // Un signal par lot : chaque requête a son propre délai, pas un délai partagé qui s'épuiserait sur un long chargement.
    for (const jeu of await chargerJeux(relais, ids.slice(i, i + 50), { ...options, signal: signalAvecDelai(options?.signal, delaiMs) })) frais.set(jeu.igdbId, jeu);
  }
  return frais;
}

// --- Jaquettes SteamGridDB : via le relais. La clé saisie dans Réglages part dans un en-tête (`cleSgdb`, jamais dans l'URL ni le corps) ;
// sans elle, le relais se sert de son secret SGDB_API_KEY. ---
export async function chercherJaquettes(relais, q, options) {
  return jeuxSgdb((await appeler(relais, '/sgdb/recherche', { q }, options))?.data).map((j) => ({ titre: j.name, id: j.id }));
}

export async function lireJaquettes(relais, id, options) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new ErreurApi("Jeu invalide : relance la recherche.");
  return grillesSgdb((await appeler(relais, '/sgdb/grilles', { id }, options))?.data);
}

// « Tester » de Réglages : une vraie recherche, qui dit si la clé est acceptée (la phrase vient du relais).
export async function testerCleSgdb(relais, cleSgdb, options) {
  await chercherJaquettes(relais, 'Zelda', { ...options, cleSgdb });
  return true;
}

// --- RAWG (repli) : appelé directement depuis le navigateur avec la clé d'Antoni, saisie dans Réglages (jamais dans le dépôt). ---
const MESSAGE_RAWG = "RAWG injoignable : vérifie ta connexion et ta clé.";

async function appelerRawg(cle, requete, { signal, fetchFn = globalThis.fetch } = {}, chemin = 'games') {
  if (!cle) throw new ErreurApi("Pas de clé RAWG : colle-la dans Réglages.");
  let rep;
  try { rep = await fetchFn(`https://api.rawg.io/api/${chemin}?key=${encodeURIComponent(cle)}${requete ? `&${requete}` : ''}`, { signal }); } catch (e) { if (e?.name === 'AbortError') throw e; throw new ErreurApi(MESSAGE_RAWG); }
  if (rep.status === 401 || rep.status === 403) throw new ErreurApi("RAWG refuse cette clé : recopie-la depuis ton compte.");
  if (!rep.ok) throw new ErreurApi(MESSAGE_RAWG);
  const donnees = await rep.json().catch(() => null);
  if (!donnees) throw new ErreurApi(MESSAGE_RAWG);
  return donnees;
}

export async function rechercherRawg(cle, q, options) {
  return normaliserReponseRawg(await appelerRawg(cle, `search=${encodeURIComponent(q)}&page_size=10`, options));
}

// Détail d'un jeu RAWG (id numérique, celui que rend la recherche) → { fiche, image }. L'id est validé : il entre dans le chemin de l'URL.
export async function lireRawg(cle, id, options) {
  if (!Number.isInteger(id) || id <= 0) throw new ErreurApi(MESSAGE_RAWG);
  return ficheDepuisRawg(await appelerRawg(cle, '', options, `games/${id}`));
}

// « Tester » de Réglages : une requête minimale, qui dit si la clé est acceptée.
export async function testerCleRawg(cle, options) {
  await appelerRawg(cle, 'page_size=1', options);
  return true;
}

// --- Wikipédia FR et Wikidata : sans clé, appelables depuis le navigateur grâce à `origin=*` (CORS). Texte sous licence CC BY-SA : la
// fiche garde le titre de l'article pour l'attribution. ---
const MESSAGE_WIKI = "Wikipédia injoignable : vérifie ta connexion.";
const MESSAGE_WIKI_LIMITE = "Wikipédia limite les requêtes : réessaie dans quelques secondes.";

async function appelerWiki(hote, params, { signal, fetchFn = globalThis.fetch } = {}) {
  const url = `https://${hote}/w/api.php?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`;
  let rep;
  try { rep = await fetchFn(url, { signal }); } catch (e) { if (e?.name === 'AbortError') throw e; throw new ErreurApi(MESSAGE_WIKI); }
  if (rep.status === 429) throw new ErreurApi(MESSAGE_WIKI_LIMITE);
  if (!rep.ok) throw new ErreurApi(MESSAGE_WIKI);
  const donnees = await rep.json().catch(() => null);
  // L'API répond parfois 200 avec { error } (limite de débit, paramètre refusé) : ce n'est pas un résultat.
  if (!donnees || typeof donnees !== 'object' || donnees.error) throw new ErreurApi(donnees?.error?.code === 'ratelimited' ? MESSAGE_WIKI_LIMITE : MESSAGE_WIKI);
  return donnees;
}
const FR = 'fr.wikipedia.org';
const WIKIDATA = 'www.wikidata.org';

// Articles candidats pour un titre de jeu, le meilleur en premier.
export async function chercherWikipedia(q, options) {
  const rep = await appelerWiki(FR, { action: 'query', list: 'search', srsearch: q, srlimit: '5', srnamespace: '0' }, options);
  const resultats = titresWikipedia(rep);
  const meilleur = meilleurTitre(q, resultats);
  return meilleur ? [meilleur, ...resultats.filter((r) => r !== meilleur)] : [];
}

// Article choisi → { fiche, image } (fiche null si l'article ne donne rien). Les infos Wikidata (développeur, éditeur, modes, série) sont
// un bonus : si Wikidata ne répond pas, la description de l'article est gardée.
export async function lireWikipedia(titre, options) {
  const [article, pageprops] = await Promise.all([
    appelerWiki(FR, { action: 'query', prop: 'extracts|pageimages', exintro: 'true', explaintext: 'true', piprop: 'thumbnail|original', pithumbsize: '500', redirects: '1', titles: titre }, options),
    appelerWiki(FR, { action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: '1', titles: titre }, options),
  ]);
  const page = articleWikipedia(article);
  if (!page) return { fiche: null, image: '' };
  let infos = {};
  try {
    const qid = qidWikidata(pageprops);
    if (qid) {
      const ids = idsWikidata(await appelerWiki(WIKIDATA, { action: 'wbgetentities', ids: qid, props: 'claims' }, options), qid);
      const tous = [...new Set(Object.values(ids).flat())];
      if (tous.length) infos = infosWikidata(ids, await appelerWiki(WIKIDATA, { action: 'wbgetentities', ids: tous.join('|'), props: 'labels', languages: 'fr|en|mul' }, options));
    }
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
  }
  return { fiche: ficheDepuisWikipedia(page, infos), image: page.image };
}

// --- Copie de la liste côté relais (T7) et message TEST (T9). Le code part dans un en-tête, jamais dans l'URL. ---
async function appelerListe(relais, methode, chemin, code, corps, { signal, fetchFn = globalThis.fetch } = {}) {
  if (!relais) throw new ErreurApi(MESSAGE_ABSENT);
  let rep;
  try {
    rep = await fetchFn(`${relais}${chemin}`, { method: methode, headers: { 'Content-Type': 'application/json', ...enteteRelais(), 'X-Code-Liste': code }, body: corps === undefined ? undefined : JSON.stringify(corps), signal });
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

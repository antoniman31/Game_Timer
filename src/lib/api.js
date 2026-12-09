// Seul point de passage réseau de l'appli (convention du dépôt) : le relais `game-timer-proxy`. Aucune clé ici.
import { normaliserReponse } from './igdb.js';
import { normaliserReponseRawg } from './rawg.js';
import { jeuxSgdb, grillesSgdb } from './sgdb.js';
import { titresWikipedia, meilleurTitre, articleWikipedia, qidWikidata, idsWikidata, infosWikidata, ficheDepuisWikipedia, ficheDepuisRawg } from './fiche.js';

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

// --- Jaquettes SteamGridDB : via le relais, qui garde la clé (secret SGDB_API_KEY). ---
export async function chercherJaquettes(relais, q, options) {
  return jeuxSgdb((await appeler(relais, '/sgdb/recherche', { q }, options))?.data).map((j) => ({ titre: j.name, id: j.id }));
}

export async function lireJaquettes(relais, id, options) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new ErreurApi("Ce jeu n'a pas d'identifiant valide : relance la recherche et choisis un résultat.");
  return grillesSgdb((await appeler(relais, '/sgdb/grilles', { id }, options))?.data);
}

// --- RAWG (repli) : appelé directement depuis le navigateur avec la clé d'Antoni, saisie dans Réglages (jamais dans le dépôt). ---
const MESSAGE_RAWG = "RAWG est injoignable : vérifie ta connexion et ta clé dans Réglages, puis réessaie.";

async function appelerRawg(cle, requete, { signal, fetchFn = globalThis.fetch } = {}, chemin = 'games') {
  if (!cle) throw new ErreurApi("Aucune clé RAWG : colle ta clé dans Réglages pour utiliser le repli RAWG.");
  let rep;
  try { rep = await fetchFn(`https://api.rawg.io/api/${chemin}?key=${encodeURIComponent(cle)}${requete ? `&${requete}` : ''}`, { signal }); } catch (e) { if (e?.name === 'AbortError') throw e; throw new ErreurApi(MESSAGE_RAWG); }
  if (rep.status === 401 || rep.status === 403) throw new ErreurApi("RAWG refuse cette clé : recopie-la depuis ton compte RAWG dans Réglages.");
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
const MESSAGE_WIKI = "Wikipédia est injoignable : vérifie ta connexion, puis réessaie dans un instant.";
const MESSAGE_WIKI_LIMITE = "Wikipédia limite les requêtes : attends quelques secondes, puis réessaie.";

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

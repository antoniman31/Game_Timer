// Worker `game-timer-proxy` : relais IGDB pour l'appli. IGDB n'accepte aucun appel depuis un navigateur (CORS) et demande un
// jeton Twitch ; le secret reste donc ici, dans les secrets Cloudflare, et ne sort jamais : aucune route ne le renvoie et
// aucun journal ne l'écrit.
import { corpsRecherche, corpsJeux, termeSgdb } from './requete.js';
import { aAnnoncer, message, messageEssai, masquerUrl, fige } from './discord.js';
import { validerEntree, pourRelais } from '../src/lib/liste.js';
import { normaliserReponse } from '../src/lib/igdb.js';
import { jeuxSgdb, grillesSgdb } from '../src/lib/sgdb.js';
import { machinesValides } from '../src/lib/plateformes.js';
import { aujourdhuiParis, partiesParis } from '../src/lib/dates.js';

// Seules les origines de l'appli (GitHub Pages) et du développement local peuvent appeler le relais.
export const ORIGINES = ['https://antoniman31.github.io', 'http://localhost:5173', 'http://localhost:4173'];
const TAILLE_MAX = 2000;
const TAILLE_LISTE_MAX = 400000; // octets : bien au-dessous des 25 MiB d'une valeur KV (doc Cloudflare), une liste de 500 jeux fait ~150 Ko
const JEUX_MAX = 500;
// Antoni est seul utilisateur : une liste par navigateur ou code régénéré suffit. Sans plafond, n'importe qui pourrait créer des listes
// (l'en-tête Origin se falsifie), épuiser le quota KV et faire poster le cron dans son salon.
export const LISTES_MAX = 20;
// Code de liste : 26 caractères de l'alphabet Crockford (130 bits). Il est la seule clé de la copie en KV : jamais journalisé.
export const CODE = /^[0-9A-HJKMNP-TV-Z]{26}$/;
const ESSAI_PAUSE_MS = 60000;
const CLE_JETON = 'twitch:jeton';
const MARGE_JETON_MS = 60000;

const json = (donnees, statut, entetes) => new Response(JSON.stringify(donnees), { status: statut, headers: { 'Content-Type': 'application/json; charset=utf-8', ...entetes } });

// Un message d'erreur dit ce qui s'est passé et comment corriger, en une phrase.
const erreur = (statut, message, entetes) => json({ erreur: message }, statut, entetes);

function entetesCors(origine) {
  return { 'Access-Control-Allow-Origin': origine, 'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Code-Liste, X-Cle-Sgdb, X-Cle-Relais', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}

// Jeton Twitch (« client credentials »), gardé en KV jusqu'à son expiration. `renouveler` force un nouveau jeton après un 401.
export async function jetonTwitch(env, { renouveler = false } = {}) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET) throw new ErreurRelais(500, "Identifiants Twitch absents : ajoute TWITCH_CLIENT_ID et TWITCH_CLIENT_SECRET au Worker.");
  if (!renouveler && env.GT_KV) {
    try {
      const gardé = await env.GT_KV.get(CLE_JETON, 'json');
      if (gardé && typeof gardé.jeton === 'string' && gardé.expireLe - MARGE_JETON_MS > Date.now()) return gardé.jeton;
    } catch { /* KV indisponible : on demande un jeton neuf, sans cache */ }
  }
  const url = `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(env.TWITCH_CLIENT_ID)}&client_secret=${encodeURIComponent(env.TWITCH_CLIENT_SECRET)}&grant_type=client_credentials`;
  let rep;
  try { rep = await fetch(url, { method: 'POST' }); } catch { throw new ErreurRelais(502, "Twitch est injoignable : réessaie dans un instant."); }
  if (!rep.ok) throw new ErreurRelais(502, "Twitch refuse les identifiants : vérifie TWITCH_CLIENT_ID et TWITCH_CLIENT_SECRET.");
  const corps = await rep.json().catch(() => null);
  if (!corps || typeof corps.access_token !== 'string' || !Number.isFinite(corps.expires_in)) throw new ErreurRelais(502, "Réponse Twitch illisible : réessaie plus tard.");
  if (env.GT_KV) {
    try { await env.GT_KV.put(CLE_JETON, JSON.stringify({ jeton: corps.access_token, expireLe: Date.now() + corps.expires_in * 1000 }), { expirationTtl: Math.max(60, Math.floor(corps.expires_in)) }); } catch { /* le cache est facultatif */ }
  }
  return corps.access_token;
}

class ErreurRelais extends Error {
  constructor(statut, message) { super(message); this.statut = statut; }
}

// Appel IGDB ; sur un 401 le jeton est renouvelé UNE seule fois, puis on rend l'erreur.
export async function appelIgdb(env, corps) {
  const appeler = async (jeton) => {
    try {
      return await fetch('https://api.igdb.com/v4/games', { method: 'POST', headers: { 'Client-ID': env.TWITCH_CLIENT_ID, Authorization: `Bearer ${jeton}`, Accept: 'application/json' }, body: corps });
    } catch { throw new ErreurRelais(502, 'IGDB injoignable : réessaie dans un instant.'); }
  };
  let rep = await appeler(await jetonTwitch(env));
  if (rep.status === 401) rep = await appeler(await jetonTwitch(env, { renouveler: true }));
  if (rep.status === 429) throw new ErreurRelais(429, 'IGDB limite les requêtes à 4 par seconde : réessaie dans un instant.');
  if (!rep.ok) throw new ErreurRelais(502, "Erreur IGDB : réessaie, puis vérifie les secrets Twitch.");
  const donnees = await rep.json().catch(() => null);
  if (!Array.isArray(donnees)) throw new ErreurRelais(502, 'Réponse IGDB illisible : réessaie plus tard.');
  return donnees;
}

// --- SteamGridDB (jaquettes) : le chemin est fixe, seul un terme borné ou un identifiant entier y entre, jamais une adresse du client. ---
const SGDB = 'https://www.steamgriddb.com/api/v2';

// Clé envoyée par l'appli (Réglages › Sources de données) dans X-Cle-Sgdb : elle passe avant le secret SGDB_API_KEY du Worker, qui reste le
// repli. Une valeur qui n'a pas la forme d'une clé (lettres, chiffres, tiret, soulignement, 8 à 100 caractères) est ignorée, jamais transmise.
const CLE_SGDB_FORME = /^[\w-]{8,100}$/;
export const cleSgdbDe = (request) => { const c = request.headers.get('X-Cle-Sgdb') ?? ''; return CLE_SGDB_FORME.test(c) ? c : ''; };

// La clé part dans l'en-tête Authorization de CET appel seulement : aucune réponse, aucun message d'erreur ni journal ne la contient.
export async function appelSgdb(env, chemin, cleAppli = '') {
  const cle = cleAppli || env.SGDB_API_KEY;
  if (!cle) throw new ErreurRelais(500, "Clé SteamGridDB absente : ajoute-la dans Réglages › Sources de données, ou SGDB_API_KEY au Worker.");
  let rep;
  try { rep = await fetch(`${SGDB}${chemin}`, { headers: { Authorization: `Bearer ${cle}`, Accept: 'application/json' } }); } catch { throw new ErreurRelais(502, 'SteamGridDB est injoignable : réessaie dans un instant.'); }
  if (rep.status === 401 || rep.status === 403) throw new ErreurRelais(502, 'SteamGridDB refuse la clé : vérifie-la dans Réglages (ou SGDB_API_KEY au Worker).');
  if (rep.status === 429) throw new ErreurRelais(429, 'SteamGridDB limite les requêtes : réessaie dans un instant.');
  if (!rep.ok) throw new ErreurRelais(502, 'Erreur SteamGridDB : réessaie plus tard.');
  const donnees = await rep.json().catch(() => null);
  if (!donnees || !Array.isArray(donnees.data)) throw new ErreurRelais(502, 'Réponse SteamGridDB illisible : réessaie plus tard.');
  return donnees.data;
}

// --- La liste en KV (T7) ---
export async function empreinte(code) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return [...new Uint8Array(hash)].map((o) => o.toString(16).padStart(2, '0')).join('');
}

// Clé du relais (secret CLE_RELAIS), saisie dans Réglages et envoyée dans X-Cle-Relais : l'en-tête Origin se falsifie, pas elle. Les
// empreintes se comparent plutôt que les clés : le temps de réponse ne dit rien de la clé. Sans le secret, le relais reste ouvert comme
// avant, sinon le déploiement couperait l'appli tant qu'Antoni ne l'a pas saisi.
export async function autorise(request, env) {
  if (!env.CLE_RELAIS) return true;
  const recue = request.headers.get('X-Cle-Relais');
  return Boolean(recue) && (await empreinte(recue)) === (await empreinte(env.CLE_RELAIS));
}

const codeDe = (request) => { const c = request.headers.get('X-Code-Liste') ?? ''; return CODE.test(c) ? c : ''; };
const MESSAGE_CODE = 'Code absent ou invalide : génère-le dans Réglages.';

// Toutes les clés d'un préfixe : une page de KV s'arrête à 1 000 clés et la suite se demande avec `cursor` (doc Cloudflare).
export async function clesKv(kv, prefix) {
  const cles = [];
  let cursor;
  do {
    const page = await kv.list({ prefix, ...(cursor ? { cursor } : {}) });
    cles.push(...page.keys);
    cursor = page.list_complete === false ? page.cursor : undefined;
  } while (cursor);
  return cles;
}

// Entrée non fiable : la liste reçue est revalidée entrée par entrée avant d'être gardée.
export function validerListe(brut) {
  if (!brut || typeof brut !== 'object' || !Array.isArray(brut.jeux) || brut.jeux.length > JEUX_MAX) return null;
  // Même si un client envoie une fiche, la copie n'en garde rien (taille de la copie, et le cron n'en a pas besoin).
  const jeux = brut.jeux.map(validerEntree).filter(Boolean).map(pourRelais);
  return { jeux, machines: machinesValides(brut.machines), region: brut.region === 'monde' ? 'monde' : 'europe', majLe: new Date().toISOString() };
}

// --- Discord (T8/T9) ---
// `retour.statut` reçoit le code HTTP de Discord : 401, 403 et 404 disent que le webhook est révoqué ou supprimé.
const WEBHOOK_REVOQUE = [401, 403, 404];
export async function envoyerDiscord(env, contenu, retour = {}) {
  if (!env.DISCORD_WEBHOOK_URL) { console.log('Discord : le secret DISCORD_WEBHOOK_URL est absent, rien envoyé.'); return false; }
  try {
    const rep = await fetch(env.DISCORD_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(contenu) });
    retour.statut = rep.status;
    if (!rep.ok) { console.log(masquerUrl(`Discord a refusé le message (HTTP ${rep.status}).`)); return false; }
    return true;
  } catch (e) { console.log(masquerUrl(`Discord injoignable : ${e?.message ?? e}`)); return false; }
}

// État du webhook gardé à part de l'état des annonces : l'app le lit au prochain dépôt de liste (PUT /liste) et le dit à Antoni.
async function noterWebhook(env, hash, ok, statut) {
  if (ok) { await env.GT_KV.put(`webhook:${hash}`, 'ok'); return; }
  if (WEBHOOK_REVOQUE.includes(statut)) await env.GT_KV.put(`webhook:${hash}`, 'revoque');
}

// Relit les jeux chez IGDB par lots de 50 (4 requêtes par seconde au plus, doc IGDB). Un échec rend ce qu'on a : le cron
// retombe alors sur les dates gardées, sans annoncer de faux report.
export async function relireChezIgdb(env, jeux, { pause = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const ids = [...new Set(jeux.filter((j) => j.source === 'igdb' && !j.horsMachines && !fige(j)).map((j) => j.igdbId))];
  const frais = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    if (i > 0) await pause(300);
    try { for (const j of normaliserReponse(await appelIgdb(env, corpsJeux(ids.slice(i, i + 50))))) frais.set(j.igdbId, j); } catch (e) { console.log(`IGDB : relecture impossible (${e?.message ?? e})`); }
  }
  return frais;
}

// Le cron s'exécute à 03:30 et 04:30 UTC et n'agit que s'il est 5 h ou 6 h à Paris (5 h 30 l'été comme l'hiver, le second tour
// rattrapant un retard du premier), une fois par jour : l'état en KV garde le jour du dernier envoi réussi.
export async function executerCron(env, maintenantMs, options) {
  const heure = partiesParis(maintenantMs).h;
  if (heure !== 5 && heure !== 6) return { saute: 'heure' };
  if (!env.GT_KV) return { saute: 'kv' };
  const aujourdhui = aujourdhuiParis(maintenantMs);
  const resultat = { envoyes: 0, sautes: 0 };
  for (const { name } of await clesKv(env.GT_KV, 'liste:')) {
    const hash = name.slice('liste:'.length);
    const liste = await env.GT_KV.get(name, 'json');
    const etat = (await env.GT_KV.get(`etat:${hash}`, 'json')) ?? {};
    if (!liste || etat.envoyeLe === aujourdhui) { resultat.sautes += 1; continue; }
    const frais = await relireChezIgdb(env, liste.jeux, options);
    const annonce = aAnnoncer(liste, frais, etat, maintenantMs);
    const contenu = message(annonce, { maintenantMs });
    const retour = {};
    if (contenu) {
      const envoye = await envoyerDiscord(env, contenu, retour);
      await noterWebhook(env, hash, envoye, retour.statut);
      if (!envoye) { resultat.sautes += 1; continue; } // pas d'état écrit : le tour suivant réessaie
    }
    await env.GT_KV.put(`etat:${hash}`, JSON.stringify({ ...annonce.etatSuivant, envoyeLe: aujourdhui }));
    if (contenu) resultat.envoyes += 1;
  }
  return resultat;
}

async function lireCorps(request) {
  const texte = await request.text();
  if (texte.length > TAILLE_MAX) throw new ErreurRelais(413, 'La requête est trop longue : raccourcis la recherche.');
  try { return JSON.parse(texte); } catch { throw new ErreurRelais(400, 'La requête est illisible : envoie un JSON valide.'); }
}

export async function traiter(request, env) {
  const origine = request.headers.get('Origin');
  if (!ORIGINES.includes(origine)) return erreur(403, "Site non autorisé sur ce relais.", {});
  const cors = entetesCors(origine);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (!(await autorise(request, env))) return erreur(403, 'Clé du relais absente ou fausse : saisis-la dans Réglages.', cors);
  const { pathname } = new URL(request.url);
  try {
    if (pathname === '/liste') return await routeListe(request, env, cors);
    if (pathname === '/essai') return await routeEssai(request, env, cors);
    if (request.method !== 'POST') return erreur(405, 'Cette adresse n\'accepte que POST.', cors);
    if (pathname === '/igdb/recherche') {
      const { q } = (await lireCorps(request)) ?? {};
      const corps = corpsRecherche(q);
      if (!corps) return erreur(400, 'La recherche est vide : tape au moins une lettre.', cors);
      return json(await appelIgdb(env, corps), 200, cors);
    }
    if (pathname === '/igdb/jeux') {
      const { ids } = (await lireCorps(request)) ?? {};
      const corps = corpsJeux(ids);
      if (!corps) return erreur(400, 'La liste est invalide : envoie de 1 à 50 identifiants entiers positifs.', cors);
      return json(await appelIgdb(env, corps), 200, cors);
    }
    if (pathname === '/sgdb/recherche') {
      const { q } = (await lireCorps(request)) ?? {};
      const terme = termeSgdb(q);
      if (!terme) return erreur(400, 'La recherche est vide : tape au moins une lettre.', cors);
      return json({ data: jeuxSgdb(await appelSgdb(env, `/search/autocomplete/${encodeURIComponent(terme)}`, cleSgdbDe(request))) }, 200, cors);
    }
    if (pathname === '/sgdb/grilles') {
      const { id } = (await lireCorps(request)) ?? {};
      if (!Number.isSafeInteger(id) || id <= 0) return erreur(400, "Jeu invalide : choisis un résultat.", cors);
      return json({ data: grillesSgdb(await appelSgdb(env, `/grids/game/${id}?dimensions=600x900`, cleSgdbDe(request))) }, 200, cors);
    }
    return erreur(404, 'Adresse inconnue.', cors);
  } catch (e) {
    if (e instanceof ErreurRelais) return erreur(e.statut, e.message, cors);
    return erreur(500, 'Erreur du relais : réessaie plus tard.', cors);
  }
}

async function routeListe(request, env, cors) {
  const code = codeDe(request);
  if (!code) return erreur(400, MESSAGE_CODE, cors);
  if (!env.GT_KV) return erreur(500, "Stockage KV absent : déploie le Worker avec le namespace GT_KV.", cors);
  const cle = `liste:${await empreinte(code)}`;
  if (request.method === 'GET') {
    const liste = await env.GT_KV.get(cle, 'json');
    return liste ? json(liste, 200, cors) : erreur(404, "Aucune liste n'est enregistrée pour ce code.", cors);
  }
  if (request.method !== 'PUT') return erreur(405, 'Cette adresse n\'accepte que GET et PUT.', cors);
  const texte = await request.text();
  if (texte.length > TAILLE_LISTE_MAX) return erreur(413, 'La liste est trop volumineuse : retire des jeux et réessaie.', cors);
  let brut;
  try { brut = JSON.parse(texte); } catch { return erreur(400, 'La liste est illisible : réessaie depuis Réglages.', cors); }
  const liste = validerListe(brut);
  if (!liste) return erreur(400, `La liste est invalide : elle doit contenir au plus ${JEUX_MAX} jeux.`, cors);
  // Compté seulement pour une liste nouvelle : une liste connue se met toujours à jour, même plafond atteint.
  if ((await env.GT_KV.get(cle)) === null && (await clesKv(env.GT_KV, 'liste:')).length >= LISTES_MAX) return erreur(429, 'Le relais a atteint son nombre maximal de listes : reprends un code existant dans Réglages.', cors);
  await env.GT_KV.put(cle, JSON.stringify(liste));
  const webhook = (await env.GT_KV.get(`webhook:${await empreinte(code)}`)) === 'revoque' ? 'revoque' : 'ok';
  return json({ ok: true, jeux: liste.jeux.length, webhook }, 200, cors);
}

// Message TEST : déclenché par Antoni depuis Réglages, jamais par moi. Une fois par minute au plus.
async function routeEssai(request, env, cors) {
  if (request.method !== 'POST') return erreur(405, 'Cette adresse n\'accepte que POST.', cors);
  const code = codeDe(request);
  if (!code) return erreur(400, MESSAGE_CODE, cors);
  if (!env.GT_KV) return erreur(500, "Stockage KV absent : déploie le Worker avec le namespace GT_KV.", cors);
  if (!env.DISCORD_WEBHOOK_URL) return erreur(500, "Webhook Discord absent : ajoute DISCORD_WEBHOOK_URL au Worker.", cors);
  const hash = await empreinte(code);
  const liste = await env.GT_KV.get(`liste:${hash}`, 'json');
  if (!liste) return erreur(404, "Aucune liste pour ce code : attends son envoi, puis réessaie.", cors);
  const dernier = Number(await env.GT_KV.get(`essai:${hash}`)) || 0;
  if (Date.now() - dernier < ESSAI_PAUSE_MS) return erreur(429, "Essai déjà envoyé : attends une minute.", cors);
  await env.GT_KV.put(`essai:${hash}`, String(Date.now()), { expirationTtl: 120 });
  const retour = {};
  const envoye = await envoyerDiscord(env, messageEssai(liste, Date.now()), retour);
  await noterWebhook(env, hash, envoye, retour.statut);
  if (!envoye) return erreur(502, "Discord refuse le message : vérifie le webhook dans les secrets du Worker.", cors);
  return json({ ok: true }, 200, cors);
}

export default {
  fetch: (request, env) => traiter(request, env),
  scheduled: (controller, env, ctx) => { ctx.waitUntil(executerCron(env, controller.scheduledTime ?? Date.now())); },
};

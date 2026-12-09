// Worker `game-timer-proxy` : relais IGDB pour l'appli. IGDB n'accepte aucun appel depuis un navigateur (CORS) et demande un
// jeton Twitch ; le secret reste donc ici, dans les secrets Cloudflare, et ne sort jamais : aucune route ne le renvoie et
// aucun journal ne l'écrit.
import { corpsRecherche, corpsJeux } from './requete.js';

// Seules les origines de l'appli (GitHub Pages) et du développement local peuvent appeler le relais.
export const ORIGINES = ['https://antoniman31.github.io', 'http://localhost:5173', 'http://localhost:4173'];
const TAILLE_MAX = 2000;
const CLE_JETON = 'twitch:jeton';
const MARGE_JETON_MS = 60000;

const json = (donnees, statut, entetes) => new Response(JSON.stringify(donnees), { status: statut, headers: { 'Content-Type': 'application/json; charset=utf-8', ...entetes } });

// Un message d'erreur dit ce qui s'est passé et comment corriger, en une phrase.
const erreur = (statut, message, entetes) => json({ erreur: message }, statut, entetes);

function entetesCors(origine) {
  return { 'Access-Control-Allow-Origin': origine, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}

// Jeton Twitch (« client credentials »), gardé en KV jusqu'à son expiration. `renouveler` force un nouveau jeton après un 401.
export async function jetonTwitch(env, { renouveler = false } = {}) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET) throw new ErreurRelais(500, "Le relais n'a pas ses identifiants Twitch : ajoute les secrets TWITCH_CLIENT_ID et TWITCH_CLIENT_SECRET au Worker.");
  if (!renouveler && env.GT_KV) {
    try {
      const gardé = await env.GT_KV.get(CLE_JETON, 'json');
      if (gardé && typeof gardé.jeton === 'string' && gardé.expireLe - MARGE_JETON_MS > Date.now()) return gardé.jeton;
    } catch { /* KV indisponible : on demande un jeton neuf, sans cache */ }
  }
  const url = `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(env.TWITCH_CLIENT_ID)}&client_secret=${encodeURIComponent(env.TWITCH_CLIENT_SECRET)}&grant_type=client_credentials`;
  let rep;
  try { rep = await fetch(url, { method: 'POST' }); } catch { throw new ErreurRelais(502, "Twitch est injoignable : réessaie dans un instant."); }
  if (!rep.ok) throw new ErreurRelais(502, "Twitch a refusé l'identification du relais : vérifie les secrets TWITCH_CLIENT_ID et TWITCH_CLIENT_SECRET.");
  const corps = await rep.json().catch(() => null);
  if (!corps || typeof corps.access_token !== 'string' || !Number.isFinite(corps.expires_in)) throw new ErreurRelais(502, "Twitch a répondu dans un format inattendu : réessaie plus tard.");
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
    } catch { throw new ErreurRelais(502, 'IGDB est injoignable : réessaie dans un instant.'); }
  };
  let rep = await appeler(await jetonTwitch(env));
  if (rep.status === 401) rep = await appeler(await jetonTwitch(env, { renouveler: true }));
  if (rep.status === 429) throw new ErreurRelais(429, 'IGDB limite les requêtes à 4 par seconde : réessaie dans un instant.');
  if (!rep.ok) throw new ErreurRelais(502, "IGDB a répondu par une erreur : réessaie, et vérifie les secrets Twitch si elle persiste.");
  const donnees = await rep.json().catch(() => null);
  if (!Array.isArray(donnees)) throw new ErreurRelais(502, 'IGDB a répondu dans un format inattendu : réessaie plus tard.');
  return donnees;
}

async function lireCorps(request) {
  const texte = await request.text();
  if (texte.length > TAILLE_MAX) throw new ErreurRelais(413, 'La requête est trop longue : raccourcis la recherche.');
  try { return JSON.parse(texte); } catch { throw new ErreurRelais(400, 'La requête est illisible : envoie un JSON valide.'); }
}

export async function traiter(request, env) {
  const origine = request.headers.get('Origin');
  if (!ORIGINES.includes(origine)) return erreur(403, "Ce site n'est pas autorisé à utiliser le relais.", {});
  const cors = entetesCors(origine);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const { pathname } = new URL(request.url);
  if (request.method !== 'POST') return erreur(405, 'Cette adresse n\'accepte que POST.', cors);
  try {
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
    return erreur(404, 'Adresse inconnue.', cors);
  } catch (e) {
    if (e instanceof ErreurRelais) return erreur(e.statut, e.message, cors);
    return erreur(500, 'Le relais a rencontré une erreur inattendue : réessaie plus tard.', cors);
  }
}

export default { fetch: (request, env) => traiter(request, env) };

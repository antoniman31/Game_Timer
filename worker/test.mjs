import { test } from 'node:test';
import assert from 'node:assert/strict';
import { traiter, ORIGINES } from './index.js';
import { corpsRecherche, corpsJeux, nettoyerQ, Q_MAX } from './requete.js';

const ORIGINE = ORIGINES[0];
const SECRET = 'secret-tres-confidentiel';
const KV = () => { const m = new Map(); return { m, async get(k, t) { const v = m.get(k); return v ? (t === 'json' ? JSON.parse(v) : v) : null; }, async put(k, v) { m.set(k, v); } }; };
const env = (extra = {}) => ({ TWITCH_CLIENT_ID: 'client-id', TWITCH_CLIENT_SECRET: SECRET, GT_KV: KV(), ...extra });
const requete = (chemin, corps, { origine = ORIGINE, methode = 'POST' } = {}) =>
  new Request(`https://relais.test${chemin}`, { method: methode, headers: { ...(origine ? { Origin: origine } : {}), 'Content-Type': 'application/json' }, body: methode === 'POST' ? (typeof corps === 'string' ? corps : JSON.stringify(corps)) : undefined });

// fetch simulé : Twitch rend un jeton, IGDB rend la file de réponses donnée.
function simuler(reponsesIgdb, { jetons = ['jeton-1', 'jeton-2'] } = {}) {
  const appels = { twitch: 0, igdb: [] };
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://id.twitch.tv/')) { appels.twitch += 1; return new Response(JSON.stringify({ access_token: jetons.shift(), expires_in: 5000000, token_type: 'bearer' }), { status: 200 }); }
    appels.igdb.push({ url: String(url), init });
    const r = reponsesIgdb.shift();
    return new Response(JSON.stringify(r.corps), { status: r.statut });
  };
  return appels;
}
const original = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = original; });

test('origine refusée ou absente : 403, sans appeler Twitch ni IGDB', async () => {
  const a = simuler([]);
  for (const origine of ['https://evil.example', null, 'http://localhost:9999']) {
    const r = await traiter(requete('/igdb/recherche', { q: 'zelda' }, { origine }), env());
    assert.equal(r.status, 403);
  }
  assert.equal(a.twitch, 0);
  assert.equal(a.igdb.length, 0);
});

test('préambule CORS : 204 pour une origine autorisée', async () => {
  const r = await traiter(requete('/igdb/recherche', '', { methode: 'OPTIONS' }), env());
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGINE);
});

test('cible inconnue : 404 ; autre méthode que POST : 405', async () => {
  simuler([]);
  assert.equal((await traiter(requete('/igdb/autre', {}), env())).status, 404);
  assert.equal((await traiter(requete('/igdb/recherche', '', { methode: 'GET' }), env())).status, 405);
});

test('la recherche construit elle-même le corps IGDB et ne transmet jamais celui du client', async () => {
  const a = simuler([{ statut: 200, corps: [{ id: 1, name: 'Zelda' }] }]);
  const r = await traiter(requete('/igdb/recherche', { q: 'zelda', fields: '*', where: 'id > 0', corps: 'fields *;' }), env());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), [{ id: 1, name: 'Zelda' }]);
  assert.equal(a.igdb.length, 1);
  const corps = a.igdb[0].init.body;
  assert.match(corps, /^search "zelda"; fields name,cover\.image_id,/);
  assert.doesNotMatch(corps, /fields \*|id > 0/);
  assert.equal(a.igdb[0].init.headers.Authorization, 'Bearer jeton-1');
});

test('q est borné et nettoyé : pas de guillemet, d\'antislash ni de point-virgule pour fermer la chaîne', () => {
  assert.equal(nettoyerQ('a"; fields *; where id > 0; "b'), 'a fields * where id > 0 b');
  assert.equal(nettoyerQ('x'.repeat(500)).length, Q_MAX);
  assert.equal(nettoyerQ('  \n\t '), '');
  assert.equal(nettoyerQ(42), '');
  assert.equal(corpsRecherche(''), null);
  const c = corpsRecherche('a"; fields *; "');
  assert.equal(c.split('"').length, 3, 'une seule paire de guillemets dans le corps');
  assert.equal(c.split(';').length - 1, 4, 'quatre clauses seulement : search, fields, where, limit');
  assert.equal(nettoyerQ('a\\"b\\c'), 'a b c', 'l\'antislash est retiré aussi');
});

test('recherche vide : 400 lisible ; JSON illisible : 400 ; corps trop long : 413', async () => {
  simuler([]);
  assert.equal((await traiter(requete('/igdb/recherche', { q: '   ' }), env())).status, 400);
  assert.equal((await traiter(requete('/igdb/recherche', 'pas du json'), env())).status, 400);
  assert.equal((await traiter(requete('/igdb/recherche', { q: 'a'.repeat(3000) }), env())).status, 413);
  const r = await traiter(requete('/igdb/recherche', { q: '' }), env());
  assert.match((await r.json()).erreur, /tape au moins une lettre/);
});

test('jeux par identifiants : 1 à 50 entiers positifs, sans doublon', async () => {
  assert.equal(corpsJeux([]), null);
  assert.equal(corpsJeux(Array.from({ length: 51 }, (_, i) => i + 1)), null);
  assert.equal(corpsJeux([1, -2]), null);
  assert.equal(corpsJeux([1.5]), null);
  assert.equal(corpsJeux(['1']), null);
  assert.equal(corpsJeux('1,2'), null);
  assert.match(corpsJeux([3, 3, 4]), /where id = \(3,4\); limit 50;$/);
  const a = simuler([{ statut: 200, corps: [] }]);
  assert.equal((await traiter(requete('/igdb/jeux', { ids: [1, 2] }), env())).status, 200);
  assert.equal(a.igdb.length, 1);
  assert.equal((await traiter(requete('/igdb/jeux', { ids: ['1; fields *'] }), env())).status, 400);
});

test('le jeton Twitch est gardé en KV : un seul appel Twitch pour deux recherches', async () => {
  const a = simuler([{ statut: 200, corps: [] }, { statut: 200, corps: [] }]);
  const e = env();
  await traiter(requete('/igdb/recherche', { q: 'a' }), e);
  await traiter(requete('/igdb/recherche', { q: 'b' }), e);
  assert.equal(a.twitch, 1);
  assert.equal(a.igdb.length, 2);
});

test('jeton expiré renouvelé UNE seule fois sur un 401, puis la requête est rejouée', async () => {
  const a = simuler([{ statut: 401, corps: {} }, { statut: 200, corps: [{ id: 9, name: 'Ok' }] }]);
  const r = await traiter(requete('/igdb/recherche', { q: 'a' }), env());
  assert.equal(r.status, 200);
  assert.equal(a.twitch, 2);
  assert.equal(a.igdb[1].init.headers.Authorization, 'Bearer jeton-2');
});

test('un 401 persistant n\'est pas rejoué en boucle : une relance, puis l\'erreur lisible', async () => {
  const a = simuler([{ statut: 401, corps: {} }, { statut: 401, corps: {} }]);
  const r = await traiter(requete('/igdb/recherche', { q: 'a' }), env());
  assert.equal(r.status, 502);
  assert.equal(a.igdb.length, 2);
  assert.equal(a.twitch, 2);
});

test('erreur IGDB et limite de débit deviennent un JSON lisible', async () => {
  simuler([{ statut: 429, corps: {} }]);
  const r429 = await traiter(requete('/igdb/recherche', { q: 'a' }), env());
  assert.equal(r429.status, 429);
  assert.match((await r429.json()).erreur, /4 par seconde/);
  simuler([{ statut: 500, corps: {} }]);
  assert.equal((await traiter(requete('/igdb/recherche', { q: 'a' }), env())).status, 502);
  simuler([{ statut: 200, corps: { pas: 'une liste' } }]);
  assert.equal((await traiter(requete('/igdb/recherche', { q: 'a' }), env())).status, 502);
});

test('secrets absents : message qui dit quoi ajouter ; et le secret ne sort dans aucune réponse', async () => {
  simuler([]);
  const sans = await traiter(requete('/igdb/recherche', { q: 'a' }), { GT_KV: KV() });
  assert.equal(sans.status, 500);
  assert.match((await sans.json()).erreur, /TWITCH_CLIENT_SECRET/);
  globalThis.fetch = async (url) => (String(url).startsWith('https://id.twitch.tv/') ? new Response('refus', { status: 400 }) : new Response('[]'));
  const refus = await traiter(requete('/igdb/recherche', { q: 'a' }), env());
  const texte = await refus.text();
  assert.equal(refus.status, 502);
  assert.equal(texte.includes(SECRET), false);
});

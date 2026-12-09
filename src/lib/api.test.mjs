import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rechercherJeux, chargerJeux, rechercherRawg, testerCleRawg, ErreurApi } from './api.js';

const reponse = (corps, statut = 200) => async () => new Response(JSON.stringify(corps), { status: statut });

test('une recherche normalise la réponse du relais', async () => {
  const r = await rechercherJeux('https://relais.test', 'zelda', { fetchFn: reponse([{ id: 7, name: 'Zelda', release_dates: [] }]) });
  assert.equal(r.length, 1);
  assert.equal(r[0].igdbId, 7);
});

test('le client n\'envoie que q (ou les ids) au bon chemin', async () => {
  let vu;
  await rechercherJeux('https://relais.test', 'zelda', { fetchFn: async (url, init) => { vu = { url, corps: JSON.parse(init.body) }; return new Response('[]'); } });
  assert.deepEqual(vu, { url: 'https://relais.test/igdb/recherche', corps: { q: 'zelda' } });
  await chargerJeux('https://relais.test', [1, 2], { fetchFn: async (url, init) => { vu = { url, corps: JSON.parse(init.body) }; return new Response('[]'); } });
  assert.deepEqual(vu, { url: 'https://relais.test/igdb/jeux', corps: { ids: [1, 2] } });
});

test('relais absent, injoignable ou en erreur : une phrase qui dit quoi faire', async () => {
  await assert.rejects(rechercherJeux('', 'x'), (e) => e instanceof ErreurApi && /renseigne son adresse/.test(e.message));
  await assert.rejects(rechercherJeux('https://relais.test', 'x', { fetchFn: async () => { throw new TypeError('réseau'); } }), /injoignable/);
  await assert.rejects(rechercherJeux('https://relais.test', 'x', { fetchFn: reponse({ erreur: 'IGDB limite les requêtes à 4 par seconde : réessaie dans un instant.' }, 429) }), /4 par seconde/);
  await assert.rejects(rechercherJeux('https://relais.test', 'x', { fetchFn: async () => new Response('<html>', { status: 502 }) }), /injoignable/);
});

test('une recherche annulée rend l\'AbortError tel quel, pas une erreur d\'API', async () => {
  const annule = async () => { throw new DOMException('annulée', 'AbortError'); };
  await assert.rejects(rechercherJeux('https://relais.test', 'x', { fetchFn: annule }), (e) => e.name === 'AbortError' && !(e instanceof ErreurApi));
});

test('RAWG : la clé part en paramètre encodé, la réponse est normalisée', async () => {
  let vu;
  const r = await rechercherRawg('ma clé&x', 'zelda', { fetchFn: async (url) => { vu = String(url); return new Response(JSON.stringify({ results: [{ id: 5, name: 'Z', released: '2027-01-02', platforms: [{ platform: { name: 'PC' } }] }] })); } });
  assert.equal(vu, 'https://api.rawg.io/api/games?key=ma%20cl%C3%A9%26x&search=zelda&page_size=10');
  assert.equal(r[0].source, 'rawg');
});

test('RAWG : sans clé, clé refusée, réseau coupé — chaque erreur dit quoi faire', async () => {
  await assert.rejects(rechercherRawg('', 'x'), /Aucune clé RAWG/);
  await assert.rejects(testerCleRawg('mauvaise', { fetchFn: async () => new Response('{}', { status: 401 }) }), /refuse cette clé/);
  await assert.rejects(testerCleRawg('k', { fetchFn: async () => { throw new TypeError('x'); } }), /injoignable/);
  await assert.rejects(testerCleRawg('k', { fetchFn: async () => new Response('{}', { status: 500 }) }), /injoignable/);
  assert.equal(await testerCleRawg('bonne', { fetchFn: async () => new Response('{"results":[]}') }), true);
});

test('copie de la liste : le code part dans l\'en-tête X-Code-Liste, jamais dans l\'URL ni le corps', async () => {
  const code = 'ABCDEFGHJKMNPQRSTVWXYZ0123';
  const vus = [];
  const fetchFn = async (url, init) => { vus.push({ url, init }); return new Response('{"ok":true}'); };
  const { deposerListe, lireListeDistante, envoyerEssai } = await import('./api.js');
  await deposerListe('https://relais.test', code, { jeux: [], machines: ['PC'], region: 'europe' }, { fetchFn });
  await lireListeDistante('https://relais.test', code, { fetchFn });
  await envoyerEssai('https://relais.test', code, { fetchFn });
  assert.deepEqual(vus.map((v) => [v.init.method, v.url]), [['PUT', 'https://relais.test/liste'], ['GET', 'https://relais.test/liste'], ['POST', 'https://relais.test/essai']]);
  for (const v of vus) {
    assert.equal(v.init.headers['X-Code-Liste'], code);
    assert.equal(v.url.includes(code), false);
    assert.equal(String(v.init.body ?? '').includes(code), false);
  }
  assert.equal(vus[1].init.body, undefined);
});

test('copie de la liste : relais absent ou refus du relais, une phrase qui dit quoi faire', async () => {
  const { deposerListe, envoyerEssai } = await import('./api.js');
  await assert.rejects(deposerListe('', 'X', {}), /renseigne son adresse/);
  await assert.rejects(envoyerEssai('https://relais.test', 'X', { fetchFn: async () => new Response('{"erreur":"Génère ton code."}', { status: 400 }) }), /Génère ton code/);
});

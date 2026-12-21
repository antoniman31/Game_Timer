import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rechercherJeux, chargerJeux, chargerJeuxParLots, rechercherRawg, testerCleRawg, lireRawg, chercherWikipedia, lireWikipedia, chercherJaquettes, lireJaquettes, testerCleSgdb, ErreurApi } from './api.js';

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
  await assert.rejects(rechercherJeux('', 'x'), (e) => e instanceof ErreurApi && /ajoute son adresse/.test(e.message));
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
  await assert.rejects(rechercherRawg('', 'x'), /Pas de clé RAWG/);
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
  await assert.rejects(deposerListe('', 'X', {}), /ajoute son adresse/);
  await assert.rejects(envoyerEssai('https://relais.test', 'X', { fetchFn: async () => new Response('{"erreur":"Génère ton code."}', { status: 400 }) }), /Génère ton code/);
});

// --- Fiche : Wikipédia, Wikidata, RAWG (réponses simulées d'après la doc et le code de game-library : rien n'a été vu en vrai) ---
const json = (corps, statut = 200) => new Response(JSON.stringify(corps), { status: statut });
const snak = (id) => ({ mainsnak: { datavalue: { value: { id } } } });

test('Wikipédia : la recherche met le meilleur titre en premier et passe origin=* en GET', async () => {
  let url;
  const r = await chercherWikipedia('Hollow Knight', { fetchFn: async (u) => { url = new URL(u); return json({ query: { search: [{ title: 'Hollow Knight: Silksong' }, { title: 'Hollow Knight' }] } }); } });
  assert.deepEqual(r.map((x) => x.titre), ['Hollow Knight', 'Hollow Knight: Silksong']);
  assert.equal(url.hostname, 'fr.wikipedia.org');
  assert.equal(url.searchParams.get('origin'), '*');
  assert.equal(url.searchParams.get('srsearch'), 'Hollow Knight');
  assert.deepEqual(await chercherWikipedia('x', { fetchFn: async () => json({ query: { search: [] } }) }), []);
});

test('Wikipédia : article + Wikidata donnent description, infos, image et source', async () => {
  const appels = [];
  const fetchFn = async (u) => {
    const url = new URL(u); appels.push(url);
    const p = url.searchParams;
    if (url.hostname === 'fr.wikipedia.org' && p.get('prop') === 'extracts|pageimages') return json({ query: { pages: { 1: { title: 'Hollow Knight', extract: 'Un jeu.', thumbnail: { source: 'https://upload.wikimedia.org/t.png' } } } } });
    if (url.hostname === 'fr.wikipedia.org') return json({ query: { pages: { 1: { pageprops: { wikibase_item: 'Q1' } } } } });
    if (p.get('props') === 'claims') return json({ entities: { Q1: { claims: { P178: [snak('Q10')], P404: [snak('Q11')] } } } });
    return json({ entities: { Q10: { labels: { fr: { value: 'Team Cherry' } } }, Q11: { labels: { fr: { value: 'jeu solo' } } } } });
  };
  const r = await lireWikipedia('Hollow Knight', { fetchFn });
  assert.deepEqual(r.fiche, { description: 'Un jeu.', developpeurs: ['Team Cherry'], editeurs: [], modes: ['jeu solo'], serie: '', source: { nom: 'wikipedia', titre: 'Hollow Knight' } });
  assert.equal(r.image, 'https://upload.wikimedia.org/t.png');
  assert.equal(appels.find((u) => u.searchParams.get('props') === 'labels').searchParams.get('ids'), 'Q10|Q11', 'une seule requête de libellés, sans doublon');
});

test('Wikipédia : si Wikidata tombe, la description de l\'article est gardée', async () => {
  const fetchFn = async (u) => {
    const url = new URL(u);
    if (url.hostname === 'www.wikidata.org') return json({}, 500);
    if (url.searchParams.get('prop') === 'extracts|pageimages') return json({ query: { pages: { 1: { title: 'X', extract: 'Texte.' } } } });
    return json({ query: { pages: { 1: { pageprops: { wikibase_item: 'Q1' } } } } });
  };
  const r = await lireWikipedia('X', { fetchFn });
  assert.equal(r.fiche.description, 'Texte.');
  assert.deepEqual(r.fiche.developpeurs, []);
});

test('Wikipédia : page absente = pas de fiche ; limite de débit, réseau coupé, réponse { error } : une phrase qui dit quoi faire', async () => {
  const absente = async (u) => json(new URL(u).searchParams.get('prop') === 'extracts|pageimages' ? { query: { pages: { '-1': { title: 'Nope', missing: '' } } } } : { query: { pages: { '-1': { title: 'Nope', missing: '' } } } });
  assert.deepEqual(await lireWikipedia('Nope', { fetchFn: absente }), { fiche: null, image: '' });
  await assert.rejects(chercherWikipedia('x', { fetchFn: async () => json({}, 429) }), /limite les requêtes/);
  await assert.rejects(chercherWikipedia('x', { fetchFn: async () => json({ error: { code: 'ratelimited' } }) }), /limite les requêtes/);
  await assert.rejects(chercherWikipedia('x', { fetchFn: async () => json({ error: { code: 'autre' } }) }), /injoignable/);
  await assert.rejects(chercherWikipedia('x', { fetchFn: async () => { throw new TypeError('réseau'); } }), (e) => e instanceof ErreurApi && /injoignable/.test(e.message));
  await assert.rejects(chercherWikipedia('x', { fetchFn: async () => new Response('<html>', { status: 200 }) }), /injoignable/);
  await assert.rejects(chercherWikipedia('x', { fetchFn: async () => { throw new DOMException('annulée', 'AbortError'); } }), (e) => e.name === 'AbortError' && !(e instanceof ErreurApi));
});

test('RAWG : le détail part sur /games/{id} avec la clé encodée, l\'id est validé, la clé absente ou refusée est signalée', async () => {
  let url;
  const r = await lireRawg('a b', 42, { fetchFn: async (u) => { url = u; return json({ name: 'Hollow Knight', description_raw: 'A game.', developers: [{ name: 'Team Cherry' }], tags: [{ name: 'Singleplayer' }], background_image: 'https://media.rawg.io/x.jpg' }); } });
  assert.equal(url, 'https://api.rawg.io/api/games/42?key=a%20b');
  assert.equal(r.fiche.description, 'A game.');
  assert.deepEqual(r.fiche.modes, ['solo']);
  assert.equal(r.image, 'https://media.rawg.io/x.jpg');
  for (const mauvais of ['42', 0, -1, 1.5, '../x', NaN]) await assert.rejects(lireRawg('k', mauvais, { fetchFn: async () => json({}) }), ErreurApi);
  await assert.rejects(lireRawg('', 42), /Pas de clé RAWG/);
  await assert.rejects(lireRawg('k', 42, { fetchFn: async () => json({}, 401) }), /refuse cette clé/);
});

test('jaquettes SteamGridDB : le client n\'envoie que q ou l\'id au relais, et revalide la réponse', async () => {
  let vu;
  const fetchFn = (corps) => async (url, init) => { vu = { url, corps: JSON.parse(init.body) }; return json(corps); };
  const jeux = await chercherJaquettes('https://relais.test', 'Hollow Knight', { fetchFn: fetchFn({ data: [{ id: 5, name: 'Hollow Knight' }, { id: 'x', name: 'invalide' }, { id: 6, name: 'x', extra: 1 }] }) });
  assert.deepEqual(vu, { url: 'https://relais.test/sgdb/recherche', corps: { q: 'Hollow Knight' } });
  assert.deepEqual(jeux, [{ titre: 'Hollow Knight', id: 5 }, { titre: 'x', id: 6 }]);
  const grilles = await lireJaquettes('https://relais.test', 5, { fetchFn: fetchFn({ data: [{ url: 'https://cdn.test/a.png', thumb: 'https://cdn.test/t.jpg' }, { url: 'http://cdn.test/b.png' }] }) });
  assert.deepEqual(vu, { url: 'https://relais.test/sgdb/grilles', corps: { id: 5 } });
  assert.deepEqual(grilles, [{ thumb: 'https://cdn.test/t.jpg', url: 'https://cdn.test/a.png' }]);
  assert.deepEqual(await chercherJaquettes('https://relais.test', 'x', { fetchFn: fetchFn({}) }), [], 'réponse sans data : liste vide');
});

test('jaquettes SteamGridDB : sans relais, id invalide ou erreur du relais, une phrase qui dit quoi faire', async () => {
  await assert.rejects(chercherJaquettes('', 'x'), /ajoute son adresse/);
  for (const id of ['5', 0, -1, 1.5, NaN, undefined]) await assert.rejects(lireJaquettes('https://relais.test', id, { fetchFn: reponse({}) }), (e) => e instanceof ErreurApi && /Jeu invalide/.test(e.message), String(id));
  await assert.rejects(chercherJaquettes('https://relais.test', 'x', { fetchFn: reponse({ erreur: "Clé SteamGridDB absente : ajoute SGDB_API_KEY au Worker." }, 500) }), /SGDB_API_KEY/);
});

test("SteamGridDB : la clé de l'appli part dans l'en-tête X-Cle-Sgdb, jamais dans l'URL ni le corps ; sans clé, pas d'en-tête", async () => {
  const CLE = 'cle-appli-abcdef123456';
  const vus = [];
  const fetchFn = async (url, init) => { vus.push({ url, init }); return new Response('{"data":[]}'); };
  await chercherJaquettes('https://relais.test', 'zelda', { fetchFn, cleSgdb: CLE });
  await lireJaquettes('https://relais.test', 5, { fetchFn, cleSgdb: CLE });
  await chercherJaquettes('https://relais.test', 'zelda', { fetchFn });
  for (const v of vus.slice(0, 2)) {
    assert.equal(v.init.headers['X-Cle-Sgdb'], CLE);
    assert.equal(v.url.includes(CLE), false);
    assert.equal(String(v.init.body).includes(CLE), false);
  }
  assert.equal('X-Cle-Sgdb' in vus[2].init.headers, false);
});

test('SteamGridDB : « Tester » dit si la clé est acceptée, ou la phrase du relais', async () => {
  const ok = async () => new Response('{"data":[{"id":5,"name":"Zelda"}]}');
  assert.equal(await testerCleSgdb('https://relais.test', 'cle-appli-abcdef123456', { fetchFn: ok }), true);
  const refus = async () => new Response('{"erreur":"SteamGridDB refuse la clé : vérifie-la dans Réglages."}', { status: 502 });
  await assert.rejects(testerCleSgdb('https://relais.test', 'mauvaise-cle-123456', { fetchFn: refus }), /refuse la clé/);
  await assert.rejects(testerCleSgdb('', 'cle-appli-abcdef123456', { fetchFn: ok }), /ajoute son adresse/);
});

test('la relecture se fait par lots de 50, avec une pause entre deux lots', async () => {
  const vus = [];
  const pauses = [];
  const ids = Array.from({ length: 120 }, (_, i) => i + 1);
  const fetchFn = async (url, init) => { const { ids: lot } = JSON.parse(init.body); vus.push(lot.length); return new Response(JSON.stringify(lot.map((id) => ({ id, name: `J${id}`, release_dates: [] })))); };
  const frais = await chargerJeuxParLots('https://relais.test', ids, { fetchFn }, { pause: async (ms) => { pauses.push(ms); } });
  assert.deepEqual(vus, [50, 50, 20]);
  assert.deepEqual(pauses, [300, 300]);
  assert.equal(frais.size, 120);
  assert.equal(frais.get(77).igdbId, 77);
});

test('un lot qui échoue fait échouer toute la relecture, sans résultat partiel', async () => {
  let appels = 0;
  const fetchFn = async () => { appels += 1; return appels === 2 ? new Response('{"erreur":"IGDB limite les requêtes à 4 par seconde : réessaie dans un instant."}', { status: 429 }) : new Response('[]'); };
  await assert.rejects(chargerJeuxParLots('https://relais.test', Array.from({ length: 70 }, (_, i) => i + 1), { fetchFn }, { pause: async () => {} }), /4 par seconde/);
  assert.equal((await chargerJeuxParLots('https://relais.test', [], { fetchFn }, { pause: async () => {} })).size, 0); // aucune requête pour une liste vide
});

// Une requête avalée par le réseau (portail Wi-Fi, connexion qui tombe) ne répond jamais : sans délai maximum, l'actualisation reste
// « en cours » jusqu'au rechargement de l'appli. Ces faux `fetch` ne répondent que si leur signal s'abandonne ; sur un code sans délai,
// ils restent en attente et le test échoue au bout de 2 s.
// Le minuteur de `AbortSignal.timeout` ne garde pas Node en vie : sans minuteur de garde, la boucle d'événements se vide et le test est annulé.
const attendreAbandon = (signal) => new Promise((_, rejeter) => {
  const garde = setTimeout(() => {}, 1500);
  signal?.addEventListener('abort', () => { clearTimeout(garde); rejeter(signal.reason); });
});
const avale = (_url, { signal } = {}) => attendreAbandon(signal);

test('l\'actualisation s\'arrête au délai maximum quand le réseau avale la requête', { timeout: 2000 }, async () => {
  await assert.rejects(
    chargerJeuxParLots('https://relais.test', [1, 2], { fetchFn: avale }, { pause: async () => {}, delaiMs: 20 }),
    (e) => e instanceof ErreurApi && /Relais injoignable/.test(e.message),
  );
});

test('un corps de réponse qui ne vient jamais s\'arrête aussi au délai : pas de liste vide prise pour un succès', { timeout: 2000 }, async () => {
  const corpsAvale = async (_url, { signal } = {}) => ({ ok: true, json: () => attendreAbandon(signal) });
  await assert.rejects(
    chargerJeuxParLots('https://relais.test', [1], { fetchFn: corpsAvale }, { pause: async () => {}, delaiMs: 20 }),
    (e) => e instanceof ErreurApi && /Relais injoignable/.test(e.message),
  );
});

test('un signal donné par l\'appelant garde la main : la recherche remplacée reste une annulation, pas une erreur', { timeout: 2000 }, async () => {
  const c = new AbortController();
  const p = chargerJeuxParLots('https://relais.test', [1], { fetchFn: avale, signal: c.signal }, { pause: async () => {}, delaiMs: 20 });
  c.abort();
  await assert.rejects(p, (e) => e?.name === 'AbortError');
});


test('la clé du relais part dans son en-tête, jamais dans l\'URL ni le corps, et pas du tout si elle est absente', async () => {
  const vus = [];
  const fetchFn = async (url, init) => { vus.push({ url, init }); return new Response('[]', { status: 200 }); };
  const avant = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
    await rechercherJeux('https://r.test', 'zelda', { fetchFn });
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => (k === 'gt_keys' ? '{"relais":"cle-relais-1"}' : null) } });
    await rechercherJeux('https://r.test', 'zelda', { fetchFn });
  } finally { if (avant) Object.defineProperty(globalThis, 'localStorage', avant); else delete globalThis.localStorage; }
  assert.equal('X-Cle-Relais' in vus[0].init.headers, false);
  assert.equal(vus[1].init.headers['X-Cle-Relais'], 'cle-relais-1');
  assert.ok(!`${vus[1].url}${vus[1].init.body}`.includes('cle-relais-1'));
});

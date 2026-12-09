import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jeuxSgdb, grillesSgdb, SGDB_MAX_JEUX, SGDB_MAX_GRILLES } from './sgdb.js';

test('jeux SteamGridDB : id entier positif et nom obligatoires, doublons écartés, champs en trop retirés, dix au plus', () => {
  const r = jeuxSgdb([{ id: 5, name: '  Hollow   Knight ', verified: true, types: ['steam'] }, { id: 5, name: 'Doublon' }, { id: 0, name: 'Zéro' }, { id: -3, name: 'Négatif' }, { id: 1.5, name: 'Décimal' }, { id: '7', name: 'Texte' }, { id: 8, name: '  ' }, { id: 9 }, null, 'x']);
  assert.deepEqual(r, [{ id: 5, name: 'Hollow Knight' }]);
  assert.equal(jeuxSgdb(Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: `J${i}` }))).length, SGDB_MAX_JEUX);
  assert.equal(jeuxSgdb([{ id: 1, name: 'x'.repeat(500) }])[0].name.length, 200);
  assert.deepEqual(jeuxSgdb(undefined), []);
  assert.deepEqual(jeuxSgdb({ id: 1, name: 'pas une liste' }), []);
});

test('jaquettes SteamGridDB : https seulement, miniature de repli, douze au plus, champs en trop retirés', () => {
  const r = grillesSgdb([
    { url: 'https://cdn2.steamgriddb.com/grid/a.png', thumb: 'https://cdn2.steamgriddb.com/thumb/a.jpg', author: { name: 'x' }, score: 3 },
    { url: 'https://cdn2.steamgriddb.com/grid/b.png' },
    { url: 'http://cdn2.steamgriddb.com/grid/c.png', thumb: 'https://cdn2.steamgriddb.com/thumb/c.jpg' },
    { url: 'javascript:alert(1)' },
    { url: 'https://cdn2.steamgriddb.com/grid/d b.png' },
    { thumb: 'https://cdn2.steamgriddb.com/thumb/e.jpg' },
    { url: 'https://cdn2.steamgriddb.com/grid/f.png', thumb: 'http://evil.test/t.jpg' },
    null,
  ]);
  assert.deepEqual(r, [
    { thumb: 'https://cdn2.steamgriddb.com/thumb/a.jpg', url: 'https://cdn2.steamgriddb.com/grid/a.png' },
    { thumb: 'https://cdn2.steamgriddb.com/grid/b.png', url: 'https://cdn2.steamgriddb.com/grid/b.png' },
    { thumb: 'https://cdn2.steamgriddb.com/grid/f.png', url: 'https://cdn2.steamgriddb.com/grid/f.png' },
  ]);
  assert.equal(grillesSgdb(Array.from({ length: 40 }, (_, i) => ({ url: `https://x.test/${i}.png` }))).length, SGDB_MAX_GRILLES);
  assert.deepEqual(grillesSgdb(null), []);
});

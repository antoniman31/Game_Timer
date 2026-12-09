// Réponses FABRIQUÉES (aucune clé RAWG n'existait) : à remplacer par de vraies réponses (RESTE-A-FAIRE).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliserJeuRawg, normaliserReponseRawg } from './rawg.js';

const brut = { id: 3498, name: 'Jeu RAWG', released: '2027-05-04', tba: false, background_image: 'https://media.rawg.io/media/games/x.jpg', platforms: [{ platform: { id: 4, name: 'PC' } }, { platform: { id: 187, name: 'PlayStation 5' } }, { platform: { id: 4, name: 'PC' } }] };

test('un jeu RAWG a une sortie « monde » au jour par console, sans doublon', () => {
  const r = normaliserJeuRawg(brut);
  assert.equal(r.source, 'rawg');
  assert.equal(r.igdbId, 3498);
  assert.deepEqual(r.sorties, [{ plateforme: 'PC', date: '2027-05-04', precision: 'jour', region: 'monde' }, { plateforme: 'PS5', date: '2027-05-04', precision: 'jour', region: 'monde' }]);
  assert.equal(r.jaquette, brut.background_image);
});

test('date à confirmer, absente ou impossible : TBD, jamais un faux jour', () => {
  for (const extra of [{ tba: true }, { released: null }, { released: '2027-02-30' }, { released: 'bientôt' }]) {
    assert.equal(normaliserJeuRawg({ ...brut, ...extra }).sorties[0].precision, 'tbd');
  }
});

test('entrées invalides écartées ; jaquette non https refusée ; réponse sans results = liste vide', () => {
  assert.equal(normaliserJeuRawg({ id: 0, name: 'x' }), null);
  assert.equal(normaliserJeuRawg({ id: 1, name: ' ' }), null);
  assert.equal(normaliserJeuRawg({ ...brut, background_image: 'http://x/y.jpg' }).jaquette, '');
  assert.deepEqual(normaliserReponseRawg({ detail: 'Invalid API key' }), []);
  assert.equal(normaliserReponseRawg({ results: [brut, null, { id: 'a' }] }).length, 1);
});

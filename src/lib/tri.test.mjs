import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trier, filtrer, triValide } from './tri.js';
import { minuitParis } from './dates.js';

const M = ['Switch 2', 'Xbox Series', 'PC'];
const s = (plateforme, date, precision = 'jour') => ({ plateforme, date, precision, region: 'europe' });
const j = (id, titre, ajouteLe, sorties) => ({ igdbId: id, source: 'igdb', titre, ajouteLe, horsMachines: false, sorties });
const maintenant = minuitParis('2027-06-01') + 3600000;

const jeux = [
  j(1, 'Charlie', '2027-01-01T00:00:00Z', [s('PC', '2027-09-01')]),
  j(2, 'Alpha', '2027-01-03T00:00:00Z', [s('PC', '2027-07-01', 'mois')]),
  j(3, 'Bravo', '2027-01-02T00:00:00Z', [s('PC', '2027-06-20')]),
  j(4, 'Delta', '2027-01-04T00:00:00Z', [s('PC', '2027-05-01')]),
  j(5, 'Echo', '2027-01-05T00:00:00Z', [s('PC', null, 'tbd')]),
];

test('sortie la plus proche : exacte, puis vague, puis TBD, puis déjà sorti', () => {
  assert.deepEqual(trier(jeux, 'proche', M, maintenant).map((x) => x.titre), ['Bravo', 'Charlie', 'Alpha', 'Echo', 'Delta']);
});

test('une date vague plus proche qu\'une date exacte passe quand même après elle', () => {
  const r = trier([j(1, 'Vague', '2027-01-01T00:00:00Z', [s('PC', '2027-06-01', 'mois')]), j(2, 'Exacte', '2027-01-01T00:00:00Z', [s('PC', '2028-01-01')])], 'proche', M, maintenant);
  assert.deepEqual(r.map((x) => x.titre), ['Exacte', 'Vague']);
});

test('tri par titre (accents ignorés) et par ajout (le plus récent d\'abord)', () => {
  assert.deepEqual(trier(jeux, 'titre', M, maintenant).map((x) => x.titre), ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo']);
  assert.deepEqual(trier(jeux, 'ajout', M, maintenant).map((x) => x.titre), ['Echo', 'Delta', 'Alpha', 'Bravo', 'Charlie']);
  assert.deepEqual(trier([j(1, 'élan', 'a', []), j(2, 'Zèbre', 'a', []), j(3, 'Eclair', 'a', [])], 'titre', M, maintenant).map((x) => x.titre), ['Eclair', 'élan', 'Zèbre']);
});

test('le tri ne modifie pas la liste d\'origine ; un tri inconnu retombe sur « proche »', () => {
  const avant = jeux.map((x) => x.titre).join();
  trier(jeux, 'titre', M, maintenant);
  assert.equal(jeux.map((x) => x.titre).join(), avant);
  assert.equal(triValide('nimporte'), 'proche');
});

test('le filtre par console ne garde que les jeux qui y sortent', () => {
  const l = [j(1, 'A', 'a', [s('PC', '2027-09-01')]), j(2, 'B', 'a', [s('Switch 2', '2027-09-01')])];
  assert.deepEqual(filtrer(l, 'PC').map((x) => x.titre), ['A']);
  assert.equal(filtrer(l, '').length, 2);
});

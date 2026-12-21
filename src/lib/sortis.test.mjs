import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estSorti, separer } from './sortis.js';
import { minuitParis } from './dates.js';

const M = ['Switch 2', 'Xbox Series', 'PC'];
const s = (plateforme, date, precision = 'jour') => ({ plateforme, date, precision, region: 'europe' });
const jeu = (id, sorties, extra = {}) => ({ igdbId: id, source: 'igdb', titre: `J${id}`, horsMachines: false, sorties, ...extra });
const jour = (iso, h = 12) => minuitParis(iso) + h * 3600000;

test('le jeu passe en « Sortis » le lendemain de sa sortie, pas le jour même', () => {
  const j = jeu(1, [s('PC', '2027-06-10')]);
  assert.equal(estSorti(j, M, jour('2027-06-10', 23), {}), false, 'le jour J, même tard, reste à venir');
  assert.equal(estSorti(j, M, jour('2027-06-11', 0), {}), true, 'dès minuit Paris le lendemain');
});

test('il reste à venir tant qu\'une de ses machines attend : date future, vague ou TBD', () => {
  const t = jour('2027-06-20');
  assert.equal(estSorti(jeu(1, [s('PC', '2027-06-01'), s('Switch 2', '2027-07-01')]), M, t, {}), false);
  assert.equal(estSorti(jeu(2, [s('PC', '2027-06-01'), s('Switch 2', '2027-07-01', 'mois')]), M, t, {}), false);
  assert.equal(estSorti(jeu(3, [s('PC', '2027-06-01'), s('Switch 2', null, 'tbd')]), M, t, {}), false);
  assert.equal(estSorti(jeu(4, [s('PC', '2027-06-01'), s('Switch 2', '2027-06-02')]), M, t, {}), true);
});

test('une date vague dont le mois est passé ne fait pas passer le jeu en « Sortis » : le jour exact est inconnu', () => {
  const t = jour('2027-06-20');
  assert.equal(estSorti(jeu(1, [s('PC', '2027-05-01', 'mois')]), M, t, {}), false);
  assert.equal(estSorti(jeu(2, [s('PC', '2027-01-01', 'annee')]), M, t, {}), false);
  assert.equal(estSorti(jeu(3, [s('PC', '2027-04-01', 'trimestre')]), M, t, {}), false);
});

test('une console non cochée n\'empêche pas le jeu d\'être sorti ; un jeu sans ligne n\'est jamais sorti', () => {
  const t = jour('2027-06-20');
  assert.equal(estSorti(jeu(1, [s('PC', '2027-06-01'), s('PS5', '2027-12-01')]), M, t, {}), true);
  assert.equal(estSorti(jeu(2, [s('PS5', '2027-01-01')]), M, t, {}), false);
  assert.equal(estSorti(jeu(3, [s('PC', '2027-06-01'), s('PS5', '2027-12-01')], { horsMachines: true }), M, t, {}), false, 'suivi hors machines : toutes ses consoles comptent');
});

test('séparer range chaque jeu d\'un côté ou de l\'autre', () => {
  const r = separer([jeu(1, [s('PC', '2027-01-01')]), jeu(2, [s('PC', '2028-01-01')])], M, jour('2027-06-20'), {});
  assert.deepEqual([r.avenir.map((j) => j.igdbId), r.sortis.map((j) => j.igdbId)], [[2], [1]]);
});

test('console prévue : le jeu passe en « Sortis » selon la console choisie, pas selon les autres', () => {
  const t = jour('2027-06-20');
  const j = jeu(1, [s('PC', '2027-06-01'), s('Switch 2', '2027-07-01')]);
  assert.equal(estSorti(j, M, t, {}), false, 'sans choix : la Switch 2 attend encore');
  assert.equal(estSorti({ ...j, consolePrevue: 'PC' }, M, t, {}), true, 'la PC est sortie, c\'est celle de l\'achat');
  assert.equal(estSorti({ ...j, consolePrevue: 'Switch 2' }, M, t, {}), false, 'la Switch 2 attend, même si la PC est sortie');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grouperParPeriode, periodeDe } from './periodes.js';
import { trier } from './tri.js';
import { minuitParis, moisAnnee } from './dates.js';

const M = ['Switch 2', 'Xbox Series', 'PC'];
const s = (plateforme, date, precision = 'jour') => ({ plateforme, date, precision, region: 'europe' });
const j = (id, titre, sorties) => ({ igdbId: id, source: 'igdb', titre, ajouteLe: '2027-01-01T00:00:00Z', horsMachines: false, sorties });
const resume = (groupes) => groupes.map((g) => [g.libelle, g.jeux.map((x) => x.titre)]);

// Horloge du 1/6/2027 à 11 h, heure de Paris : les repères se calculent en jours civils, pas en 24 h glissantes.
const maintenant = minuitParis('2027-06-01') + 11 * 3600000;

test('mois et année en lettres', () => {
  assert.equal(moisAnnee('2027-06-09'), 'juin 2027');
  assert.equal(moisAnnee('2028-01-01'), 'janvier 2028');
  assert.equal(moisAnnee('2027-08-31'), 'août 2027');
});

test('repères : aujourd\'hui, cette semaine (1 à 7 jours), puis un mois civil par groupe, une date vague à la fin de son mois, les sans-date à la fin', () => {
  const jeux = [
    j(1, 'Jour J', [s('PC', '2027-06-01')]), j(2, 'Demain', [s('PC', '2027-06-02')]), j(3, 'Dans sept jours', [s('PC', '2027-06-08')]),
    j(4, 'Dans huit jours', [s('PC', '2027-06-09')]), j(5, 'Fin de mois', [s('PC', '2027-06-30')]), j(6, 'Juillet', [s('PC', '2027-07-15')]),
    j(7, 'Jan 2028', [s('PC', '2028-01-01')]), j(8, 'Vague', [s('PC', '2027-09-01', 'mois')]), j(9, 'Sans date', [s('PC', null, 'tbd')]),
  ];
  const g = grouperParPeriode(trier(jeux, 'proche', M, maintenant), M, maintenant);
  assert.deepEqual(resume(g), [
    ["Aujourd'hui", ['Jour J']], ['Cette semaine', ['Demain', 'Dans sept jours']], ['Juin 2027', ['Dans huit jours', 'Fin de mois']],
    ['Juillet 2027', ['Juillet']], ['Septembre 2027', ['Vague']], ['Janvier 2028', ['Jan 2028']], ['Date à préciser', ['Sans date']],
  ]);
});

test('l\'ordre des jeux n\'est jamais modifié et chaque jeu est dans un seul groupe', () => {
  const jeux = [j(1, 'B', [s('PC', '2027-06-20')]), j(2, 'A', [s('PC', '2027-06-03')]), j(3, 'C', [s('PC', '2027-06-25')])];
  const tries = trier(jeux, 'proche', M, maintenant);
  assert.deepEqual(grouperParPeriode(tries, M, maintenant).flatMap((x) => x.jeux.map((y) => y.titre)), tries.map((x) => x.titre));
  assert.deepEqual(grouperParPeriode([], M, maintenant), []);
});

test('changement d\'heure de printemps (28/3/2027) : le jour d\'après reste « cette semaine », le 8e jour passe au mois', () => {
  const veille = minuitParis('2027-03-27') + 23 * 3600000 + 30 * 60000; // 23 h 30, la veille du passage à l'heure d'été
  const jeux = [j(1, 'Lendemain', [s('PC', '2027-03-28')]), j(2, 'Jour 7', [s('PC', '2027-04-03')]), j(3, 'Jour 8', [s('PC', '2027-04-04')])];
  assert.deepEqual(resume(grouperParPeriode(trier(jeux, 'proche', M, veille), M, veille)),
    [['Cette semaine', ['Lendemain', 'Jour 7']], ['Avril 2027', ['Jour 8']]]);
});

test('changement d\'heure d\'automne (31/10/2027) : même calcul en jours civils', () => {
  const veille = minuitParis('2027-10-30') + 23 * 3600000 + 30 * 60000;
  const jeux = [j(1, 'Jour J', [s('PC', '2027-10-30')]), j(2, 'Lendemain', [s('PC', '2027-10-31')]), j(3, 'Jour 8', [s('PC', '2027-11-07')])];
  assert.deepEqual(resume(grouperParPeriode(trier(jeux, 'proche', M, veille), M, veille)),
    [["Aujourd'hui", ['Jour J']], ['Cette semaine', ['Lendemain']], ['Novembre 2027', ['Jour 8']]]);
});

test('la période d\'un rang : exacte (jour d\'écart), vague ou sans date', () => {
  assert.equal(periodeDe([0, '2027-06-01|0', 'jour', '2027-06-01'], '2027-06-01').cle, 'aujourdhui');
  assert.equal(periodeDe([0, '2027-06-08|0', 'jour', '2027-06-08'], '2027-06-01').cle, 'semaine');
  assert.equal(periodeDe([0, '2027-06-09|0', 'jour', '2027-06-09'], '2027-06-01').cle, '2027-06');
  assert.equal(periodeDe([1, '2027-05-01', 'mois', '2027-05-01'], '2027-06-01').cle, 'a-preciser', 'période finie');
  assert.equal(periodeDe([2, ''], '2027-06-01').cle, 'a-preciser');
  assert.equal(periodeDe([3, ''], '2027-06-01').cle, 'a-preciser');
});

test('dates vagues : un mois va dans son mois, un trimestre et une année ont leur propre repère, après la fin de leur période', () => {
  const jeux = [
    j(1, 'Exacte avril', [s('PC', '2027-04-12')]), j(2, 'Mars vague', [s('PC', '2027-03-01', 'mois')]), j(3, 'Exacte juin', [s('PC', '2027-06-30')]),
    j(4, 'T2 vague', [s('PC', '2027-04-01', 'trimestre')]), j(5, 'T4 vague', [s('PC', '2027-10-01', 'trimestre')]), j(6, 'Exacte déc 2028', [s('PC', '2028-12-30')]),
    j(7, 'Année 2028', [s('PC', '2028-01-01', 'annee')]), j(8, 'Sans date', [s('PC', null, 'tbd')]),
  ];
  const t = minuitParis('2027-03-10') + 11 * 3600000;
  assert.deepEqual(resume(grouperParPeriode(trier(jeux, 'proche', M, t), M, t)), [
    ['Mars 2027', ['Mars vague']], ['Avril 2027', ['Exacte avril']], ['Juin 2027', ['Exacte juin']], ['T2 2027', ['T2 vague']], ['T4 2027', ['T4 vague']],
    ['Décembre 2028', ['Exacte déc 2028']], ['2028', ['Année 2028']], ['Date à préciser', ['Sans date']],
  ]);
});

test('la période d\'une date vague : mois, trimestre, année', () => {
  assert.deepEqual(periodeDe([0, '2027-09-30|1', 'mois', '2027-09-01'], '2027-06-01'), { cle: '2027-09', libelle: 'Septembre 2027' });
  assert.deepEqual(periodeDe([0, '2027-12-31|2', 'trimestre', '2027-10-01'], '2027-06-01'), { cle: 'T4-2027', libelle: 'T4 2027' });
  assert.deepEqual(periodeDe([0, '2028-12-31|3', 'annee', '2028-01-01'], '2027-06-01'), { cle: 'annee-2028', libelle: '2028' });
});

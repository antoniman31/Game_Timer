import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trier, filtrer, triValide, triSortisValide, TRIS_SORTIS } from './tri.js';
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

test('sortie la plus proche : une date vague se range à la fin de sa période, parmi les dates exactes ; puis TBD, puis déjà sorti', () => {
  // Alpha : « juillet 2027 » (fin 31/07) passe après Bravo (20/06) et avant Charlie (01/09).
  assert.deepEqual(trier(jeux, 'proche', M, maintenant).map((x) => x.titre), ['Bravo', 'Alpha', 'Charlie', 'Echo', 'Delta']);
});

test('une date vague se range à la fin de sa période : après une date exacte de la même période, avant une date exacte plus tardive', () => {
  const r = trier([
    j(1, 'Vague juin', 'a', [s('PC', '2027-06-01', 'mois')]), j(2, 'Exacte 30/06', 'a', [s('PC', '2027-06-30')]),
    j(3, 'Exacte 02/06', 'a', [s('PC', '2027-06-02')]), j(4, 'Exacte 2028', 'a', [s('PC', '2028-01-01')]),
  ], 'proche', M, maintenant);
  assert.deepEqual(r.map((x) => x.titre), ['Exacte 02/06', 'Exacte 30/06', 'Vague juin', 'Exacte 2028']);
});

test('mois, trimestre et année vagues : à égalité de fin de période, le plus précis passe d\'abord ; une année passe après décembre', () => {
  const r = trier([
    j(1, 'Année 2027', 'a', [s('PC', '2027-01-01', 'annee')]), j(2, 'T4 2027', 'a', [s('PC', '2027-10-01', 'trimestre')]),
    j(3, 'Décembre 2027', 'a', [s('PC', '2027-12-01', 'mois')]), j(4, 'Exacte 31/12', 'a', [s('PC', '2027-12-31')]),
    j(5, 'T2 2027', 'a', [s('PC', '2027-04-01', 'trimestre')]), j(6, 'Exacte 2028', 'a', [s('PC', '2028-01-01')]),
  ], 'proche', M, maintenant);
  assert.deepEqual(r.map((x) => x.titre), ['T2 2027', 'Exacte 31/12', 'Décembre 2027', 'T4 2027', 'Année 2027', 'Exacte 2028']);
});

test('une date vague dont la période est finie (« mai 2027 » le 1/6/2027) ne passe plus devant les dates exactes : elle va avec les dates à préciser', () => {
  const r = trier([j(1, 'Périmée', 'a', [s('PC', '2027-05-01', 'mois')]), j(2, 'Exacte', 'a', [s('PC', '2027-09-01')]), j(3, 'Sans date', 'a', [s('PC', null, 'tbd')])], 'proche', M, maintenant);
  assert.deepEqual(r.map((x) => x.titre), ['Exacte', 'Périmée', 'Sans date']);
});

test('un jeu à date exacte à venir et à date vague garde sa date exacte ; plusieurs dates vagues : la plus proche', () => {
  const r = trier([
    j(1, 'Les deux', 'a', [s('PC', '2027-09-10'), s('Switch 2', '2027-07-01', 'mois')]),
    j(2, 'Deux vagues', 'a', [s('PC', '2027-12-01', 'mois'), s('Switch 2', '2027-08-01', 'mois')]), j(3, 'Exacte août', 'a', [s('PC', '2027-08-15')]),
  ], 'proche', M, maintenant);
  // « Les deux » : exacte 10/09 ; « Deux vagues » : fin août, après l'exacte du 15/08.
  assert.deepEqual(r.map((x) => x.titre), ['Exacte août', 'Deux vagues', 'Les deux']);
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

// --- Onglet « Sortis » : son propre tri (récents d'abord par défaut) ---
const sortis = [
  j(1, 'GTA VI', '2027-01-01T00:00:00Z', [s('Xbox Series', '2026-11-19')]),
  j(2, 'Halo', '2027-01-02T00:00:00Z', [s('Xbox Series', '2026-07-23')]),
  j(3, 'Rayman', '2027-01-03T00:00:00Z', [s('Switch 2', '2026-12-03')]),
  j(4, 'Zelda', '2027-01-04T00:00:00Z', [s('Switch 2', '2026-12-03')]),
];
const apres = minuitParis('2026-12-26') + 3600000;

test('Sortis, « récents » : la sortie la plus récente en premier, à date égale par titre (et non plus par titre seul)', () => {
  assert.deepEqual(trier(sortis, 'recents', M, apres).map((x) => x.titre), ['Rayman', 'Zelda', 'GTA VI', 'Halo']);
});

test('Sortis, « anciens » : la plus ancienne en premier, à date égale par titre', () => {
  assert.deepEqual(trier(sortis, 'anciens', M, apres).map((x) => x.titre), ['Halo', 'GTA VI', 'Rayman', 'Zelda']);
});

test('Sortis : une date par jeu, la plus récente de ses consoles affichées ; le filtre de console fait suivre la date de cette console', () => {
  const deux = [
    j(1, 'Deux consoles', 'a', [s('PC', '2026-08-01'), s('Xbox Series', '2026-12-10')]),
    j(2, 'Une console', 'a', [s('PC', '2026-10-05')]),
  ];
  assert.deepEqual(trier(deux, 'recents', M, apres).map((x) => x.titre), ['Deux consoles', 'Une console']);
  assert.deepEqual(trier(deux, 'recents', M, apres, { filtre: 'PC' }).map((x) => x.titre), ['Une console', 'Deux consoles'], 'filtré sur PC : 05/10 avant 01/08');
});

test('Sortis : « titre » et « ajout » sont ceux d\'À venir ; un jeu sans date lisible passe en dernier dans les deux sens', () => {
  assert.deepEqual(trier(sortis, 'titre', M, apres).map((x) => x.titre), ['GTA VI', 'Halo', 'Rayman', 'Zelda']);
  assert.deepEqual(trier(sortis, 'ajout', M, apres).map((x) => x.titre), ['Zelda', 'Rayman', 'Halo', 'GTA VI']);
  const sans = [j(99, 'Aucune date', 'a', []), ...sortis];
  assert.equal(trier(sans, 'recents', M, apres).at(-1).titre, 'Aucune date');
  assert.equal(trier(sans, 'anciens', M, apres).at(-1).titre, 'Aucune date');
});

test('triSortisValide : quatre choix, « recents » par défaut ; les valeurs d\'À venir n\'y valent pas', () => {
  assert.deepEqual(TRIS_SORTIS, ['recents', 'anciens', 'titre', 'ajout']);
  for (const v of TRIS_SORTIS) assert.equal(triSortisValide(v), v);
  for (const v of ['proche', 'hasard', '', null, undefined, 3]) assert.equal(triSortisValide(v), 'recents', String(v));
  assert.equal(triValide('recents'), 'proche', 'le tri d\'À venir ignore les valeurs de Sortis');
});

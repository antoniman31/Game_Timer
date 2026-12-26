import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lignesJeu, texteEcartees, resumerLignes, achatAilleurs, consoleAchat } from './lignes.js';

const s = (plateforme, date, precision = 'jour', region = 'europe') => ({ plateforme, date, precision, region });
const jeu = { source: 'igdb', horsMachines: false, sorties: [s('Switch 2', '2027-03-12'), s('PC', '2027-03-12'), s('Xbox Series', '2027-04-01', 'mois', 'monde'), s('PS5', '2027-02-01')] };
const MACHINES = ['Switch 2', 'Xbox Series', 'PC'];

test('deux consoles qui sortent le même jour partagent la ligne ; une console non cochée disparaît', () => {
  const l = lignesJeu(jeu, MACHINES);
  assert.deepEqual(l.map((x) => x.cles), [['Switch 2', 'PC'], ['Xbox Series']]);
  assert.equal(l.flatMap((x) => x.cles).includes('PS5'), false);
});

test('les dates exactes passent avant les dates vagues, puis TBD', () => {
  const j = { ...jeu, sorties: [s('Switch 2', null, 'tbd'), s('PC', '2027-06-01', 'mois'), s('Xbox Series', '2027-09-09')] };
  assert.deepEqual(lignesJeu(j, MACHINES).map((x) => x.cles[0]), ['Xbox Series', 'PC', 'Switch 2']);
});

test('un jeu suivi hors machines montre toutes ses consoles ; le filtre n\'en garde qu\'une', () => {
  assert.equal(lignesJeu({ ...jeu, horsMachines: true }, MACHINES).flatMap((x) => x.cles).includes('PS5'), true);
  assert.deepEqual(lignesJeu(jeu, MACHINES, { filtre: 'PC' }).map((x) => x.cles), [['PC']]);
});

test('la région préférée change la date retenue ; la région est écrite hors Europe', () => {
  const j = { ...jeu, horsMachines: false, sorties: [s('PC', '2027-03-12'), s('PC', '2027-03-10', 'jour', 'monde')] };
  assert.equal(lignesJeu(j, MACHINES)[0].date, '2027-03-12');
  const m = lignesJeu(j, MACHINES, { preferMonde: true })[0];
  assert.equal(m.date, '2027-03-10');
  assert.equal(m.regionEcrite, 'Monde');
});

test('la phrase des sorties écartées s\'accorde et reste vide sans écart', () => {
  assert.equal(texteEcartees(1), '1 sortie écartée : date illisible.');
  assert.equal(texteEcartees(4), '4 sorties écartées : date illisible.');
  for (const v of [0, -1, undefined, null, 'x', 1.5]) assert.equal(texteEcartees(v), '');
});

test('la carte montre la prochaine sortie exacte, puis une date vague, puis la plus récente déjà sortie ; `plus` compte les autres dates', () => {
  const l = (date, precision = 'jour', cles = ['PC']) => ({ cles, date, precision });
  const passee = l('2027-05-10'), proche = l('2027-06-20'), loin = l('2027-08-01'), vague = l('2027-09-01', 'mois');
  assert.deepEqual(resumerLignes([passee, proche, loin, vague], '2027-06-01'), { ligne: proche, plus: 3 });
  assert.deepEqual(resumerLignes([passee, vague], '2027-06-01'), { ligne: vague, plus: 1 });
  assert.deepEqual(resumerLignes([passee, l('2027-05-20')], '2027-06-01'), { ligne: l('2027-05-20'), plus: 1 });
  assert.deepEqual(resumerLignes([], '2027-06-01'), { ligne: null, plus: 0 });
});

// --- Console d'achat prévue (consolePrevue) ---
const jeuPlusieurs = { source: 'igdb', horsMachines: false, sorties: [s('Switch 2', '2027-03-12'), s('PC', '2027-05-20'), s('Xbox Series', null, 'tbd')] };

test('console prévue : le jeu n\'a plus que la ligne de cette console, avec sa propre date', () => {
  const l = lignesJeu({ ...jeuPlusieurs, consolePrevue: 'PC' }, MACHINES);
  assert.deepEqual(l.map((x) => [x.cles, x.date]), [[['PC'], '2027-05-20']]);
});

test('console prévue sans date exacte : la carte dit sa vraie situation (TBD), pas la date d\'une autre console', () => {
  const l = lignesJeu({ ...jeuPlusieurs, consolePrevue: 'Xbox Series' }, MACHINES);
  assert.equal(l.length, 1);
  assert.equal(l[0].precision, 'tbd');
  assert.deepEqual(l[0].cles, ['Xbox Series']);
});

test('console prévue : `toutes` la met de côté (la fiche montre toutes les dates)', () => {
  const l = lignesJeu({ ...jeuPlusieurs, consolePrevue: 'PC' }, MACHINES, { toutes: true });
  assert.equal(l.flatMap((x) => x.cles).length, 3);
});

test('console prévue ignorée si elle n\'est plus cochée ou n\'a plus de sortie : on ne cache jamais un jeu', () => {
  assert.equal(lignesJeu({ ...jeuPlusieurs, consolePrevue: 'PC' }, ['Switch 2', 'Xbox Series']).flatMap((x) => x.cles).length, 2);
  assert.equal(lignesJeu({ ...jeuPlusieurs, consolePrevue: 'PS5' }, MACHINES).flatMap((x) => x.cles).length, 3);
});

test('filtre actif : il prime sur la console prévue, le jeu montre la date de la console filtrée (vu le 26/12/2026 : « Aucune sortie annoncée » à tort)', () => {
  const j = { ...jeuPlusieurs, consolePrevue: 'PC' };
  const l = lignesJeu(j, MACHINES, { filtre: 'Switch 2' });
  assert.deepEqual(l.map((x) => [x.cles, x.date]), [[['Switch 2'], '2027-03-12']]);
  // Sans filtre, la console prévue reste la référence ; filtre = console prévue : même résultat qu'avant.
  assert.deepEqual(lignesJeu(j, MACHINES).map((x) => x.cles), [['PC']]);
  assert.deepEqual(lignesJeu(j, MACHINES, { filtre: 'PC' }).map((x) => [x.cles, x.date]), [[['PC'], '2027-05-20']]);
});

test('achat ailleurs : la console prévue, seulement sous un filtre qui en désigne une autre', () => {
  const j = { ...jeuPlusieurs, consolePrevue: 'PC' };
  assert.equal(achatAilleurs(j, MACHINES, 'Switch 2'), 'PC');
  assert.equal(achatAilleurs(j, MACHINES, ''), '', 'sans filtre, la ligne montre déjà la console prévue');
  assert.equal(achatAilleurs(j, MACHINES, 'PC'), '', 'le filtre est la console prévue');
  assert.equal(achatAilleurs(jeuPlusieurs, MACHINES, 'Switch 2'), '', 'pas de console prévue');
  assert.equal(achatAilleurs({ ...jeuPlusieurs, consolePrevue: 'PS5' }, MACHINES, 'Switch 2'), '', 'console prévue non cochée : ignorée comme partout');
});

test('console d\'achat (couleur de la vignette précommandé) : la console prévue, sinon la seule du jeu, sinon aucune', () => {
  assert.equal(consoleAchat({ ...jeuPlusieurs, consolePrevue: 'PC' }, MACHINES), 'PC');
  assert.equal(consoleAchat({ ...jeuPlusieurs, sorties: [s('PC', '2027-05-20')] }, MACHINES), 'PC');
  assert.equal(consoleAchat(jeuPlusieurs, MACHINES), '', 'plusieurs consoles, aucune choisie : gris neutre');
  assert.equal(consoleAchat({ ...jeuPlusieurs, consolePrevue: 'PS5' }, MACHINES), '', 'console prévue non cochée : ignorée');
  assert.equal(consoleAchat({ ...jeuPlusieurs, sorties: [s('PS5', '2027-05-20')] }, MACHINES), '', 'aucune console cochée');
});

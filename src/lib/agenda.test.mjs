import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ligneProche, sortiesHeros, prochainMessage, texteMessage, entreesParConsole } from './agenda.js';
import { minuitParis, ajouterJours } from './dates.js';

const M = ['Switch 2', 'Xbox Series', 'PC'];
const s = (plateforme, date, precision = 'jour') => ({ plateforme, date, precision, region: 'europe' });
const jeu = (id, sorties, extra = {}) => ({ igdbId: id, source: 'igdb', titre: `J${id}`, horsMachines: false, sorties, ...extra });
const AUJ = '2026-12-09';
const t = (h = 12, iso = AUJ) => minuitParis(iso) + h * 3600000;

test('un jeu déjà sorti sur une machine et vague sur l\'autre est représenté par sa date vague, pas par la date passée', () => {
  const j = jeu(1, [s('PC', '2026-12-01'), s('Switch 2', '2027-06-30', 'trimestre')]);
  assert.equal(ligneProche(j, M, t(), {}).precision, 'trimestre');
  assert.equal(ligneProche(jeu(2, [s('PC', '2026-12-01')]), M, t(), {}), null, 'tout est passé : plus de ligne');
});

test('un jeu sans sortie sur mes machines n\'a pas de ligne représentative', () => {
  assert.equal(ligneProche(jeu(1, [s('PS5', '2026-12-21')]), M, t(), {}), null);
});

test('héros : les trois prochaines sorties à date exacte, même lointaines ; le filtre console est ignoré', () => {
  const jeux = [jeu(1, [s('PC', '2026-12-21')]), jeu(2, [s('PC', '2027-01-05')]), jeu(3, [s('PC', '2027-01-08')]), jeu(4, [s('PC', '2027-01-09')]), jeu(5, [s('PC', '2027-03-12')])];
  assert.deepEqual(sortiesHeros(jeux, M, t(), { filtre: 'Switch 2' }).map((e) => e.jeu.igdbId), [1, 2, 3], 'la quatrième n\'entre pas');
  const loin = [jeu(5, [s('PC', '2027-03-12')]), jeu(6, [s('PC', '2027-06-01')]), jeu(7, [s('PC', '2027-11-10')]), jeu(8, [s('PC', '2028-02-01')])];
  assert.deepEqual(sortiesHeros(loin, M, t(), {}).map((e) => e.jeu.igdbId), [5, 6, 7], 'trois sorties à plus de 30 jours : le héros les garde toutes les trois');
  assert.deepEqual(sortiesHeros(loin.slice(0, 2), M, t(), {}).map((e) => e.jeu.igdbId), [5, 6], 'moins de trois jeux : ceux qu\'il y a, sans case vide');
});

test('héros : aucune sortie à date exacte à venir = liste vide ; une date passée ou vague ne compte pas', () => {
  assert.deepEqual(sortiesHeros([jeu(1, [s('PC', '2026-12-01')]), jeu(2, [s('PC', '2027-06-30', 'trimestre')]), jeu(3, [s('PC', null, 'tbd')])], M, t(), {}), []);
  assert.equal(sortiesHeros([jeu(1, [s('PC', AUJ)])], M, t(), {}).length, 1, 'la sortie d\'aujourd\'hui est encore le héros (« Sort aujourd\'hui »)');
});

test('héros : un jeu sorti sur une machine passe au suivant et garde sa machine qui attend', () => {
  const j = jeu(1, [s('PC', '2026-12-01'), s('Switch 2', '2027-01-20')]);
  assert.equal(sortiesHeros([j], M, t(), {})[0].ligne.date, '2027-01-20');
});

test('prochain message : le palier suivant, avec la date du message', () => {
  assert.deepEqual(prochainMessage('2026-12-21', t(12)), { jalon: 7, jour: '2026-12-14' }, 'à 12 jours : J-7 le 14/12');
  assert.deepEqual(prochainMessage('2027-01-15', t(12)), { jalon: 30, jour: '2026-12-16' });
  assert.deepEqual(prochainMessage('2027-03-12', t(12)), { jalon: 30, jour: '2027-02-10' });
  assert.deepEqual(prochainMessage('2026-12-10', t(12)), { jalon: 0, jour: '2026-12-10' }, 'sortie demain : il reste le jour J (J-1 est parti aujourd\'hui à 5 h 30)');
});

test('prochain message : celui d\'aujourd\'hui compte avant 5 h 30 Paris, plus après', () => {
  assert.deepEqual(prochainMessage('2026-12-16', t(5)), { jalon: 7, jour: '2026-12-09' }, '05:00 : J-7 est pour 5 h 30 aujourd\'hui');
  assert.deepEqual(prochainMessage('2026-12-16', t(5, AUJ) + 29 * 60000), { jalon: 7, jour: '2026-12-09' }, '05:29 : pas encore parti');
  assert.deepEqual(prochainMessage('2026-12-16', t(5, AUJ) + 30 * 60000), { jalon: 1, jour: '2026-12-15' }, '05:30 : parti');
});

test('prochain message : null quand la sortie est passée ou que le jour J est déjà parti', () => {
  assert.equal(prochainMessage('2026-12-09', t(12)), null);
  assert.equal(prochainMessage('2026-12-01', t(12)), null);
  assert.deepEqual(prochainMessage('2026-12-09', t(4)), { jalon: 0, jour: '2026-12-09' });
});

test('texte du message : J-N, Jour J, aujourd\'hui, demain, ou la date', () => {
  assert.equal(texteMessage({ jalon: 7, jour: '2026-12-14' }, t()), 'J-7, le 14/12 à 5\u00a0h\u00a030');
  assert.equal(texteMessage({ jalon: 0, jour: '2026-12-21' }, t()), 'Jour J, le 21/12 à 5\u00a0h\u00a030');
  assert.equal(texteMessage({ jalon: 1, jour: '2026-12-10' }, t()), 'J-1, demain à 5\u00a0h\u00a030');
  assert.equal(texteMessage({ jalon: 0, jour: AUJ }, t(4)), "Jour J, aujourd'hui à 5\u00a0h\u00a030");
  assert.equal(texteMessage(null, t()), '');
});

test('par console : seulement les jeux de cette console, triés par date, avec les autres consoles où ils sortent', () => {
  const a = jeu(1, [s('Switch 2', ajouterJours(AUJ, 20)), s('PC', ajouterJours(AUJ, 40))]);
  const b = jeu(2, [s('Switch 2', ajouterJours(AUJ, 5))]);
  const c = jeu(3, [s('PC', ajouterJours(AUJ, 3))]);
  const e = entreesParConsole([a, b, c], M, 'Switch 2', t(), {});
  assert.deepEqual(e.map((x) => x.jeu.igdbId), [2, 1], 'le jeu PC seul est absent ; tri par date de la console choisie');
  assert.deepEqual(e.map((x) => x.aussi), [[], ['PC']]);
  assert.equal(e[1].ligne.date, ajouterJours(AUJ, 20), 'la ligne est celle de la console choisie, pas la plus proche toutes consoles');
  assert.deepEqual(entreesParConsole([a, b, c], M, 'Xbox Series', t(), {}), []);
});

test('héros : jamais plus de trois sorties, même si quatre tombent dans les 30 jours', () => {
  const jeux = [1, 2, 3, 4].map((i) => jeu(i, [s('PC', ajouterJours(AUJ, i * 5))]));
  assert.deepEqual(sortiesHeros(jeux, M, t(), {}).map((e) => e.jeu.igdbId), [1, 2, 3]);
});

test('console prévue : le héros prend la date de la console choisie, pas la plus proche des autres', () => {
  const j = jeu(1, [s('PC', '2027-06-10'), s('Xbox Series', '2027-08-20')], { consolePrevue: 'Xbox Series' });
  const [e] = sortiesHeros([j], M, minuitParis('2027-06-01') + 12 * 3600000, {});
  assert.equal(e.ligne.date, '2027-08-20');
  assert.deepEqual(e.ligne.cles, ['Xbox Series']);
});

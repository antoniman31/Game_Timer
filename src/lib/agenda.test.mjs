import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grouperAgenda, groupeDe, ligneProche, sortiesHeros, prochainMessage, texteMessage, entreesParConsole } from './agenda.js';
import { minuitParis, ajouterJours } from './dates.js';

const M = ['Switch 2', 'Xbox Series', 'PC'];
const s = (plateforme, date, precision = 'jour') => ({ plateforme, date, precision, region: 'europe' });
const jeu = (id, sorties, extra = {}) => ({ igdbId: id, source: 'igdb', titre: `J${id}`, horsMachines: false, sorties, ...extra });
const AUJ = '2026-12-09';
const t = (h = 12, iso = AUJ) => minuitParis(iso) + h * 3600000;
const cle = (iso) => groupeDe({ date: iso, precision: 'jour' }, t());

test('les bornes des groupes : jour 0 à 7 « semaine », 8 à 30 « mois », 31 et plus « plus tard »', () => {
  assert.equal(cle(AUJ), 'semaine');
  assert.equal(cle(ajouterJours(AUJ, 7)), 'semaine');
  assert.equal(cle(ajouterJours(AUJ, 8)), 'mois');
  assert.equal(cle(ajouterJours(AUJ, 30)), 'mois');
  assert.equal(cle(ajouterJours(AUJ, 31)), 'plus');
});

test('les bornes tiennent les nuits de changement d\'heure (jours civils, pas millisecondes)', () => {
  // Nuit du 27 au 28 mars 2027 (heure d'été) : 8 jours civils avant le 28/03 = le 20/03, la veille de la nuit n'est pas décalée.
  const veille = '2027-03-20';
  assert.equal(groupeDe({ date: '2027-03-28', precision: 'jour' }, t(23, veille)), 'mois', '8 jours civils, bien que la semaine ait 167 h');
  assert.equal(groupeDe({ date: '2027-03-27', precision: 'jour' }, t(23, veille)), 'semaine', '7 jours civils');
  // Nuit du 30 au 31 octobre 2027 (heure d'hiver) : une semaine de 169 h reste « semaine » à 7 jours civils.
  assert.equal(groupeDe({ date: '2027-10-31', precision: 'jour' }, t(0, '2027-10-24')), 'semaine');
  assert.equal(groupeDe({ date: '2027-11-01', precision: 'jour' }, t(0, '2027-10-24')), 'mois');
});

test('une date vague ou TBD n\'est jamais dans les groupes de dates exactes', () => {
  assert.equal(groupeDe({ date: '2027-06-30', precision: 'trimestre' }, t()), 'vague');
  assert.equal(groupeDe({ date: '2027-06-01', precision: 'mois' }, t()), 'vague');
  assert.equal(groupeDe({ date: null, precision: 'tbd' }, t()), 'tbd');
  assert.equal(groupeDe({ date: '2027-01-01', precision: 'tbd' }, t()), 'tbd');
});

test('l\'agenda range chaque jeu dans son groupe, trie par date puis titre et omet les groupes vides', () => {
  const jeux = [
    jeu(1, [s('PC', '2027-03-12')]), jeu(2, [s('PC', '2026-12-21')]), jeu(3, [s('PC', null, 'tbd')]),
    jeu(4, [s('PC', '2027-06-30', 'trimestre')]), jeu(5, [s('PC', '2026-12-21')]), jeu(6, [s('PC', '2027-01-15')]),
  ];
  const g = grouperAgenda(jeux, M, t(), {});
  assert.deepEqual(g.map((x) => x.cle), ['mois', 'plus', 'vague', 'tbd']);
  assert.deepEqual(g[0].elements.map((e) => e.jeu.igdbId), [2, 5], 'le 21/12 est à 12 jours : « mois », triés par titre');
  assert.deepEqual(g[1].elements.map((e) => e.jeu.igdbId), [6, 1], '15/01 puis 12/03');
});

test('un jeu déjà sorti sur une machine et vague sur l\'autre est rangé « date vague », pas « semaine »', () => {
  const j = jeu(1, [s('PC', '2026-12-01'), s('Switch 2', '2027-06-30', 'trimestre')]);
  assert.equal(ligneProche(j, M, t(), {}).precision, 'trimestre');
  assert.equal(grouperAgenda([j], M, t(), {})[0].cle, 'vague');
  assert.equal(ligneProche(jeu(2, [s('PC', '2026-12-01')]), M, t(), {}), null, 'tout est passé : plus de ligne');
});

test('un jeu hors de mes machines ou sans sortie sur elles n\'apparaît pas dans l\'agenda', () => {
  assert.deepEqual(grouperAgenda([jeu(1, [s('PS5', '2026-12-21')])], M, t(), {}), []);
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

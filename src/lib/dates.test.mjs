import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finDePeriode, ajouterJours, decomposer, minuitParis, joursRestants, aujourdhuiParis, ajouterMois, moisEtJours, texteDate, aCompteARebours, dateRetenue, compteur, periodeHorloge, jourValide, jalon, dateNumerique, libelleDate, ilYa, repereVague, feuille, unites, joursEntre } from './dates.js';

const iso = (s) => Date.parse(s);

test('minuit Paris : hiver UTC+1, été UTC+2, et les deux nuits de changement d\'heure', () => {
  assert.equal(minuitParis('2027-01-15'), iso('2027-01-14T23:00:00Z'));
  assert.equal(minuitParis('2027-07-15'), iso('2027-07-14T22:00:00Z'));
  assert.equal(minuitParis('2027-03-28'), iso('2027-03-27T23:00:00Z'), 'le 28/03/2027 commence encore en heure d\'hiver');
  assert.equal(minuitParis('2027-03-29'), iso('2027-03-28T22:00:00Z'), 'le lendemain commence en heure d\'été');
  assert.equal(minuitParis('2027-10-31'), iso('2027-10-30T22:00:00Z'), 'le 31/10/2027 commence encore en heure d\'été');
  assert.equal(minuitParis('2027-11-01'), iso('2027-10-31T23:00:00Z'));
});

test('J-N se compte en jours civils de Paris, même à travers un changement d\'heure', () => {
  // 23 h 30 UTC le 27/03 est déjà minuit trente le 28 à Paris : J-1 pour le 29/03, pas J-2.
  assert.equal(aujourdhuiParis(iso('2027-03-27T23:30:00Z')), '2027-03-28');
  assert.equal(joursRestants('2027-03-29', iso('2027-03-27T23:30:00Z')), 1);
  assert.equal(joursRestants('2027-11-01', iso('2027-10-30T12:00:00Z')), 2);
  assert.equal(joursRestants('2027-03-28', iso('2027-03-28T12:00:00Z')), 0);
  assert.equal(joursRestants('2027-03-27', iso('2027-03-28T12:00:00Z')), -1);
});

test('mois civils : jour borné en fin de mois, pas de division par 30', () => {
  assert.equal(ajouterMois('2027-01-31', 1), '2027-02-28');
  assert.equal(ajouterMois('2028-01-31', 1), '2028-02-29');
  assert.equal(ajouterMois('2027-12-15', 2), '2028-02-15');
  assert.deepEqual(moisEtJours('2027-01-10', '2027-04-22'), { mois: 3, jours: 12 });
  assert.deepEqual(moisEtJours('2027-01-31', '2027-03-01'), { mois: 1, jours: 1 });
});

test('jourValide refuse les jours impossibles et les formats libres', () => {
  assert.equal(jourValide('2027-02-30'), false);
  assert.equal(jourValide('2027-2-3'), false);
  assert.equal(jourValide('2027-02-28'), true);
  assert.equal(jourValide(null), false);
});

test('chaque précision a un texte lisible, une date vague n\'a jamais de jour', () => {
  assert.equal(texteDate({ date: '2027-03-12', precision: 'jour' }), '12 mars 2027');
  assert.equal(texteDate({ date: '2027-04-01', precision: 'jour' }), '1er avril 2027');
  assert.equal(texteDate({ date: '2027-03-01', precision: 'mois' }), 'Mars 2027');
  assert.equal(texteDate({ date: '2027-04-01', precision: 'trimestre' }), 'T2 2027');
  assert.equal(texteDate({ date: '2027-01-01', precision: 'annee' }), '2027');
  assert.equal(texteDate({ date: null, precision: 'tbd' }), 'TBD');
  assert.equal(texteDate(null), 'TBD');
  assert.equal(aCompteARebours({ date: '2027-03-12', precision: 'jour' }), true);
  for (const precision of ['mois', 'trimestre', 'annee', 'tbd']) assert.equal(aCompteARebours({ date: '2027-03-01', precision }), false);
});

test('date retenue : Europe, sinon Monde, sinon la plus précoce ; Monde d\'abord si réglé', () => {
  const s = [
    { date: '2027-03-10', precision: 'jour', region: 'japon' },
    { date: '2027-03-12', precision: 'jour', region: 'europe' },
    { date: '2027-03-11', precision: 'jour', region: 'monde' },
  ];
  assert.equal(dateRetenue(s).date, '2027-03-12');
  assert.equal(dateRetenue(s).regionEcrite, '');
  assert.equal(dateRetenue(s, { preferMonde: true }).date, '2027-03-11');
  assert.equal(dateRetenue(s, { preferMonde: true }).regionEcrite, 'Monde');
  assert.equal(dateRetenue(s.filter((x) => x.region === 'monde')).regionEcrite, 'Monde');
  const autres = dateRetenue([{ date: '2027-05-01', precision: 'jour', region: 'japon' }, { date: '2027-04-01', precision: 'jour', region: 'amerique' }]);
  assert.equal(autres.date, '2027-04-01');
  assert.equal(autres.regionEcrite, 'amerique');
  assert.equal(dateRetenue([]), null);
});

const cible = '2027-06-20';
const avant = (ms) => minuitParis(cible) - ms;
const H = 3600000, J = 24 * H;

test('compteur : chaque palier à sa frontière', () => {
  assert.equal(compteur(cible, avant(7 * J)).palier, 'semaine', '7 jours pile : palier semaine');
  assert.equal(compteur(cible, avant(7 * J - 1000)).palier, 'jours');
  assert.equal(compteur(cible, avant(J)).palier, 'jours', '24 h pile : encore sans secondes');
  assert.equal(compteur(cible, avant(J - 1000)).palier, 'heures');
  assert.equal(compteur(cible, avant(H)).palier, 'heures');
  assert.equal(compteur(cible, avant(H - 1000)).palier, 'minutes');
  assert.equal(compteur(cible, avant(1000)).palier, 'minutes');
  assert.equal(compteur(cible, avant(0)).palier, 'sorti');
  assert.equal(compteur(cible, avant(-5 * J)).palier, 'sorti');
});

test('compteur : textes et secondes seulement le dernier jour', () => {
  assert.equal(compteur(cible, avant(12 * J + 4 * H)).texte, '12 j 4 h');
  assert.equal(compteur(cible, avant(6 * J + 14 * H + 13 * 60000)).texte, '6 j 14 h 13 min');
  assert.equal(compteur(cible, avant(5 * H + 12 * 60000 + 8000)).texte, '5 h 12 min 08 s');
  assert.equal(compteur(cible, avant(12 * 60000 + 8000)).texte, '12 min 08 s');
  assert.equal(compteur('2026-11-14', iso('2026-11-20T10:00:00Z')).texte, 'Sorti le 14/11');
  assert.equal(compteur('2025-11-14', iso('2026-11-20T10:00:00Z')).texte, 'Sorti le 14/11/25', 'une sortie d\'une autre année garde son année');
  for (const p of ['semaine', 'jours']) assert.equal(compteur(cible, avant(p === 'semaine' ? 10 * J : 3 * J)).secondes, false);
  assert.equal(compteur(cible, avant(5 * H)).secondes, true);
});

test('compteur : au-delà d\'un mois civil, mois et jours', () => {
  const t = compteur('2027-04-22', iso('2027-01-10T10:00:00Z'));
  assert.equal(t.palier, 'mois');
  assert.equal(t.texte, '3 mois 12 j');
  // Juste sous un mois civil : 10/01 → 10/02 est 1 mois, la veille ne l'est pas.
  assert.equal(compteur('2027-02-10', iso('2027-01-10T10:00:00Z')).palier, 'mois');
  assert.equal(compteur('2027-02-09', iso('2027-01-10T10:00:00Z')).palier, 'semaine');
});

test('compteur à travers un changement d\'heure : le jour civil reste juste', () => {
  // Le 28/03/2027 à 12 h Paris, la sortie du 29/03 à 00 h Paris est dans 11 h réelles, pas 12.
  const t = compteur('2027-03-29', minuitParis('2027-03-28') + 12 * H);
  assert.equal(t.palier, 'heures');
  assert.equal(t.texte.startsWith('11 h'), true, t.texte);
});

test('horloge : une seconde seulement si une carte est à moins de 24 h', () => {
  const maintenant = minuitParis(cible) - 10 * H;
  assert.equal(periodeHorloge([cible], maintenant), 1000);
  assert.equal(periodeHorloge([cible], minuitParis(cible) - 2 * J), 60000);
  assert.equal(periodeHorloge([], maintenant), 60000);
});

test('tuiles : décomposition du temps restant, null une fois la sortie passée', () => {
  assert.deepEqual(decomposer(cible, avant(2 * J + 3 * H + 4 * 60000 + 5000)), { j: 2, h: 3, min: 4, s: 5 });
  assert.equal(decomposer(cible, avant(0)), null);
  assert.equal(decomposer(cible, avant(-J)), null);
});

test('ajouter des jours civils : fins de mois, d\'année et nuits de changement d\'heure', () => {
  assert.equal(ajouterJours('2027-01-31', 1), '2027-02-01');
  assert.equal(ajouterJours('2027-12-31', 1), '2028-01-01');
  assert.equal(ajouterJours('2027-03-27', 2), '2027-03-29');
  assert.equal(ajouterJours('2027-10-30', 2), '2027-11-01');
  assert.equal(ajouterJours('2028-03-01', -1), '2028-02-29');
});

// --- Repères visuels du compte à rebours (billet du héros, languette des lignes, bandeau de la grille) ---
const a = (iso, h = 12, min = 0) => minuitParis(iso) + (h * 60 + min) * 60000; // heure de Paris, sans passer par l'UTC

test('jalon : J-N en jours civils de Paris, JOUR J le jour même, rien une fois la date passée', () => {
  const auj = '2026-12-12';
  assert.equal(jalon('2026-12-12', a(auj)), 'JOUR J');
  assert.equal(jalon('2026-12-13', a(auj)), 'J-1');
  assert.equal(jalon('2027-01-11', a(auj)), 'J-30');
  assert.equal(jalon('2027-01-28', a(auj)), 'J-47');
  assert.equal(jalon('2026-12-11', a(auj)), null, 'la veille : la date est passée');
  // Un instant à 23 h 59 reste « aujourd'hui », à 00 h 00 le lendemain il devient la veille.
  assert.equal(jalon('2026-12-13', a(auj, 23, 59)), 'J-1');
  assert.equal(jalon('2026-12-13', a('2026-12-13', 0, 0)), 'JOUR J');
});

test('jalon : tient les nuits de changement d\'heure (jours civils, pas millisecondes) et refuse une date invalide', () => {
  // Nuit du 27 au 28 mars 2027 (23 h dans la nuit) : la veille à 23 h 30, le 28 est à J-1 ; à 00 h 30 le 28 c'est le jour J.
  assert.equal(jalon('2027-03-28', a('2027-03-27', 23, 30)), 'J-1');
  assert.equal(jalon('2027-03-28', a('2027-03-28', 0, 30)), 'JOUR J');
  assert.equal(jalon('2027-03-29', a('2027-03-27', 12)), 'J-2');
  // Nuit du 30 au 31 octobre 2027 (25 h) : même comportement.
  assert.equal(jalon('2027-10-31', a('2027-10-30', 23, 30)), 'J-1');
  assert.equal(jalon('2027-10-31', a('2027-10-31', 0, 30)), 'JOUR J');
  assert.equal(jalon('2027-11-01', a('2027-10-30', 12)), 'J-2');
  // Le 31/10/2027 dure 25 h : à 00 h 30, le lendemain est à 24 h 30 de là, mais c'est bien J-1 (un jour civil) et non J-2.
  assert.equal(jalon('2027-11-01', a('2027-10-31', 0, 30)), 'J-1');
  for (const mauvais of [null, undefined, '', '2027-02-30', 'demain', 20270128]) assert.equal(jalon(mauvais, a('2026-12-12')), null, String(mauvais));
});

test('dateNumerique : jour et mois sur deux chiffres (zéro de tête), l\'année sur deux chiffres seulement si ce n\'est pas l\'année en cours à Paris', () => {
  assert.equal(dateNumerique('2026-12-16', a('2026-12-12')), '16/12');
  assert.equal(dateNumerique('2026-12-04', a('2026-12-12')), '04/12');
  assert.equal(dateNumerique('2026-01-05', a('2026-12-12')), '05/01');
  assert.equal(dateNumerique('2027-01-28', a('2026-12-12')), '28/01/27');
  assert.equal(dateNumerique('2027-06-01', a('2026-12-12')), '01/06/27', 'le premier du mois : « 01/06 », pas « 1er »');
  assert.equal(dateNumerique('2105-03-09', a('2026-12-12')), '09/03/05', 'l\'année garde ses deux chiffres, même avec un zéro');
  // Minuit du nouvel an : à Paris on est déjà en 2027 alors qu'en UTC il est encore le 31/12/2026, c'est Paris qui compte.
  assert.equal(dateNumerique('2027-01-05', a('2027-01-01', 0, 30)), '05/01');
  assert.equal(dateNumerique('2027-01-05', a('2026-12-31', 23, 30)), '05/01/27');
  for (const mauvais of [null, undefined, '', '2027-02-30', 'demain', 20270128]) assert.equal(dateNumerique(mauvais, a('2026-12-12')), null, String(mauvais));
});

test('libelleDate : numérique pour un jour exact, texte pour une date vague ou TBD', () => {
  const m = a('2026-12-12');
  assert.equal(libelleDate({ date: '2026-12-16', precision: 'jour' }, m), '16/12');
  assert.equal(libelleDate({ date: '2027-03-05', precision: 'jour' }, m), '05/03/27');
  assert.equal(libelleDate({ date: '2027-03-01', precision: 'mois' }, m), 'Mars 2027');
  assert.equal(libelleDate({ date: '2027-04-01', precision: 'trimestre' }, m), 'T2 2027');
  assert.equal(libelleDate({ date: '2028-01-01', precision: 'annee' }, m), '2028');
  assert.equal(libelleDate({ date: null, precision: 'tbd' }, m), 'TBD');
  assert.equal(libelleDate(null, m), 'TBD');
  // Une date « jour » impossible (entrée abîmée) n'est pas écrite en chiffres.
  assert.equal(libelleDate({ date: '2027-02-30', precision: 'jour' }, m), texteDate({ date: '2027-02-30', precision: 'jour' }));
});

test('ilYa : jours civils de Paris jusqu\'à un mois civil, puis mois, puis années', () => {
  assert.equal(ilYa('2026-12-11', a('2026-12-12', 12)), 'il y a 1 j');
  assert.equal(ilYa('2026-12-04', a('2026-12-12', 12)), 'il y a 8 j');
  // Un mois civil plein : le 12/11 → le 12/12 fait un mois, le 13/11 → le 12/12 fait encore 29 jours.
  assert.equal(ilYa('2026-11-13', a('2026-12-12')), 'il y a 29 j');
  assert.equal(ilYa('2026-11-12', a('2026-12-12')), 'il y a 1 mois');
  assert.equal(ilYa('2026-09-25', a('2026-12-12')), 'il y a 2 mois');
  // Fin de mois : 31/01 + 1 mois vaut le 28/02, comme un calendrier.
  assert.equal(ilYa('2026-01-31', a('2026-02-28')), 'il y a 1 mois');
  assert.equal(ilYa('2026-01-31', a('2026-02-27')), 'il y a 27 j');
  assert.equal(ilYa('2025-12-12', a('2026-12-12')), 'il y a 1 an');
  assert.equal(ilYa('2024-12-12', a('2026-12-12')), 'il y a 2 ans');
  assert.equal(ilYa('2025-12-13', a('2026-12-12')), 'il y a 11 mois');
  // Nuits de changement d\'heure : la veille reste « il y a 1 j », même quand le jour dure 23 h ou 25 h.
  assert.equal(ilYa('2027-03-27', a('2027-03-28', 0, 30)), 'il y a 1 j');
  assert.equal(ilYa('2027-03-28', a('2027-03-29', 0, 30)), 'il y a 1 j');
  assert.equal(ilYa('2027-10-30', a('2027-10-31', 0, 30)), 'il y a 1 j');
  assert.equal(ilYa('2027-10-31', a('2027-11-01', 0, 30)), 'il y a 1 j');
  // Minuit du nouvel an : à Paris on est déjà le 01/01 alors qu\'en UTC c\'est encore le 31/12.
  assert.equal(ilYa('2026-12-31', a('2027-01-01', 0, 30)), 'il y a 1 j');
});

test('ilYa : rien le jour même, pour une date à venir ou une entrée invalide', () => {
  assert.equal(ilYa('2026-12-12', a('2026-12-12', 8)), null);
  assert.equal(ilYa('2026-12-13', a('2026-12-12', 8)), null);
  for (const mauvais of [null, undefined, '', '2027-02-30', 'hier', 20261211]) assert.equal(ilYa(mauvais, a('2026-12-12')), null, String(mauvais));
});

test('repereVague : mois, trimestre, année ou TBD, jamais de jour inventé', () => {
  assert.deepEqual(repereVague({ date: '2027-03-01', precision: 'mois' }), { gros: 'MARS', an: '2027', tbd: false });
  assert.deepEqual(repereVague({ date: '2027-09-01', precision: 'mois' }), { gros: 'SEPT.', an: '2027', tbd: false });
  assert.deepEqual(repereVague({ date: '2027-02-01', precision: 'mois' }), { gros: 'FÉVR.', an: '2027', tbd: false });
  assert.deepEqual(repereVague({ date: '2027-04-01', precision: 'trimestre' }), { gros: 'T2', an: '2027', tbd: false });
  assert.deepEqual(repereVague({ date: '2027-10-01', precision: 'trimestre' }), { gros: 'T4', an: '2027', tbd: false });
  assert.deepEqual(repereVague({ date: '2028-01-01', precision: 'annee' }), { gros: '2028', an: '', tbd: false });
  assert.deepEqual(repereVague({ date: null, precision: 'tbd' }), { gros: 'TBD', an: '', tbd: true });
  assert.deepEqual(repereVague({ date: '2027-06-01', precision: 'tbd' }), { gros: 'TBD', an: '', tbd: true });
});

test('repereVague : une entrée abîmée retombe sur TBD au lieu d\'écrire « NaN »', () => {
  for (const mauvais of [null, undefined, {}, { date: '2027-02-30', precision: 'mois' }, { date: 'bientôt', precision: 'annee' }, { date: '2027-03-01', precision: 'siècle' }]) {
    assert.deepEqual(repereVague(mauvais), { gros: 'TBD', an: '', tbd: true }, JSON.stringify(mauvais));
  }
});

// --- Feuille d'éphéméride du héros : mois, jour de la semaine, jour, année seulement si elle diffère de l'année en cours ---
test('feuille : mois, jour de la semaine et jour du mois', () => {
  const maintenant = iso('2026-12-12T10:00:00Z');
  assert.deepEqual(feuille('2027-03-28', maintenant), { mois: 'MARS', semaine: 'DIM.', jour: 28, an: '2027' });
  assert.deepEqual(feuille('2026-12-31', maintenant), { mois: 'DÉC.', semaine: 'JEU.', jour: 31, an: '' });
  assert.deepEqual(feuille('2027-09-01', maintenant), { mois: 'SEPT.', semaine: 'MER.', jour: 1, an: '2027' });
});
test('feuille : le jour de la semaine ne dépend pas du fuseau ni du changement d\'heure', () => {
  // Nuits de changement d'heure à Paris : 28/03/2027 (dimanche, heure d'été) et 31/10/2027 (dimanche, heure d'hiver).
  assert.equal(feuille('2027-03-28', iso('2027-03-27T23:30:00Z')).semaine, 'DIM.');
  assert.equal(feuille('2027-10-31', iso('2027-10-30T22:30:00Z')).semaine, 'DIM.');
  assert.equal(feuille('2028-02-29', iso('2027-12-12T10:00:00Z')).semaine, 'MAR.');
});
test('feuille : l\'année en cours se lit à Paris, pas en UTC', () => {
  // 31/12/2026 23:30 UTC = 01/01/2027 00:30 à Paris : on est déjà en 2027.
  assert.equal(feuille('2027-05-10', iso('2026-12-31T23:30:00Z')).an, '');
  assert.equal(feuille('2027-05-10', iso('2026-12-31T22:30:00Z')).an, '2027');
});
test('feuille : date impossible ou absente -> null (entrée non fiable)', () => {
  for (const x of ['2027-02-30', '', null, undefined, 'abc', '2027-13-01']) assert.equal(feuille(x, iso('2027-01-01T00:00:00Z')), null);
});

// --- Tuiles du compte à rebours : mêmes unités que le texte, jamais plus de trois ---
// Horloge fixée : 01/06/2027 12:00 à Paris (10:00 UTC, heure d'été).
const tuilesDe = (cible, maintenant) => unites(cible, iso(maintenant)).tuiles.map((t) => `${t.n} ${t.u}`).join(' | ');
test('unites : plus d\'un mois -> mois et jours', () => {
  assert.equal(tuilesDe('2027-06-12', '2027-03-07T10:00:00Z'), '03 mois | 05 jours');
  assert.equal(unites('2027-06-12', iso('2027-03-07T10:00:00Z')).palier, 'mois');
});
test('unites : une semaine à un mois -> jours et heures ; un à sept jours -> jours, heures, minutes', () => {
  assert.equal(tuilesDe('2027-06-21', '2027-06-01T10:00:00Z'), '19 jours | 12 heures');
  assert.equal(tuilesDe('2027-06-05', '2027-06-01T10:00:00Z'), '03 jours | 12 heures | 00 min');
});
test('unites : moins de 24 h -> heures, minutes, secondes ; moins d\'une heure -> minutes, secondes', () => {
  assert.equal(tuilesDe('2027-06-02', '2027-06-01T17:47:27Z'), '04 heures | 12 min | 33 sec');
  assert.equal(tuilesDe('2027-06-02', '2027-06-01T21:19:50Z'), '40 min | 10 sec');
});
test('unites : pluriel (1 jour, 1 heure) et jamais de secondes au-delà de 24 h', () => {
  assert.equal(tuilesDe('2027-06-03', '2027-06-01T21:00:00Z'), '01 jour | 01 heure | 00 min');
  assert.ok(!unites('2027-06-12', iso('2027-06-01T10:00:00Z')).tuiles.some((t) => t.u === 'sec'));
  assert.ok(unites('2027-06-02', iso('2027-06-01T10:00:00Z')).tuiles.some((t) => t.u === 'sec'));
});
test('unites : au plus trois tuiles, et null une fois la sortie passée ou pour une date illisible', () => {
  for (const cible of ['2027-12-25', '2027-06-20', '2027-06-04', '2027-06-02']) assert.ok(unites(cible, iso('2027-06-01T10:00:00Z')).tuiles.length <= 3);
  assert.equal(unites('2027-06-01', iso('2027-06-01T10:00:00Z')), null);
  assert.equal(unites('n\'importe quoi', iso('2027-06-01T10:00:00Z')), null);
});

test('joursEntre compte des jours civils, sans glisser les nuits de changement d\'heure', () => {
  assert.equal(joursEntre('2027-02-12', '2027-03-05'), 21);
  assert.equal(joursEntre('2027-03-05', '2027-02-12'), -21);
  assert.equal(joursEntre('2027-06-02', '2027-06-02'), 0);
  assert.equal(joursEntre('2027-03-27', '2027-03-29'), 2); // nuit du passage à l'heure d'été (28/3/2027, 23 h dans la journée)
  assert.equal(joursEntre('2027-10-30', '2027-11-01'), 2); // nuit du passage à l'heure d'hiver (31/10/2027, 25 h dans la journée)
});

test('compteur sans secondes (grille à 3 colonnes) : mêmes paliers, jamais de « s »', () => {
  const sans = (ms) => compteur(cible, avant(ms), { sansSecondes: true });
  assert.equal(sans(12 * J + 4 * H).texte, '12 j 4 h', 'sans effet hors du dernier jour');
  assert.equal(sans(3 * H + 20 * 60000 + 7000).texte, '3 h 20 min');
  assert.equal(sans(3 * H + 20 * 60000 + 7000).palier, 'heures', 'le palier ne change pas');
  assert.equal(sans(3 * H + 20 * 60000 + 7000).secondes, false);
  assert.equal(sans(42 * 60000 + 9000).texte, '42 min');
  assert.equal(sans(30000).texte, '< 1 min', 'moins d\'une minute : pas « 0 min »');
  assert.equal(compteur(cible, avant(30000)).texte, '00 min 30 s'.replace('00 min', '0 min'), 'avec secondes : inchangé');
});

test('finDePeriode : dernier jour du mois, du trimestre ou de l\'année d\'une date vague (février bissextile compris) ; null sans période', () => {
  assert.equal(finDePeriode({ date: '2027-03-01', precision: 'mois' }), '2027-03-31');
  assert.equal(finDePeriode({ date: '2027-02-01', precision: 'mois' }), '2027-02-28');
  assert.equal(finDePeriode({ date: '2028-02-01', precision: 'mois' }), '2028-02-29');
  assert.equal(finDePeriode({ date: '2027-04-01', precision: 'trimestre' }), '2027-06-30');
  assert.equal(finDePeriode({ date: '2027-10-01', precision: 'trimestre' }), '2027-12-31');
  assert.equal(finDePeriode({ date: '2027-05-15', precision: 'trimestre' }), '2027-06-30', 'un milieu de trimestre se rattache à son trimestre');
  assert.equal(finDePeriode({ date: '2028-01-01', precision: 'annee' }), '2028-12-31');
  for (const e of [{ date: '2027-03-05', precision: 'jour' }, { date: null, precision: 'tbd' }, { date: '2027-02-30', precision: 'mois' }, { date: 'abc', precision: 'annee' }, null, undefined, {}]) assert.equal(finDePeriode(e), null, JSON.stringify(e));
});

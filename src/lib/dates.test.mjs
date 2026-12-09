import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJours, progression, decomposer, minuitParis, joursRestants, aujourdhuiParis, ajouterMois, moisEtJours, texteDate, aCompteARebours, dateRetenue, compteur, periodeHorloge, frise14, jourValide } from './dates.js';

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
  assert.equal(compteur('2026-11-14', iso('2026-11-20T10:00:00Z')).texte, 'Sorti le 14 nov.');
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

test('frise : 14 cases, jour de sortie marqué, rien au-delà', () => {
  const maintenant = minuitParis('2027-06-10') + H;
  const f = frise14('2027-06-15', maintenant);
  assert.equal(f.length, 14);
  assert.deepEqual(f.filter((c) => c.sortie).map((c) => c.decalage), [5]);
  assert.equal(frise14('2027-06-23', maintenant)[13].sortie, true, '13 jours : dernière case');
  assert.equal(frise14('2027-06-24', maintenant), null);
  assert.equal(frise14('2027-06-09', maintenant), null);
});

test('tuiles : décomposition du temps restant, null une fois la sortie passée', () => {
  assert.deepEqual(decomposer(cible, avant(2 * J + 3 * H + 4 * 60000 + 5000)), { j: 2, h: 3, min: 4, s: 5 });
  assert.equal(decomposer(cible, avant(0)), null);
  assert.equal(decomposer(cible, avant(-J)), null);
});

test('barre de progression : 30 jours civils avant la sortie par défaut, bornée à 0 et 1', () => {
  assert.equal(progression(cible, avant(40 * J)), 0);
  assert.equal(progression(cible, avant(0)), 1);
  assert.equal(progression(cible, avant(-3 * J)), 1);
  assert.ok(Math.abs(progression(cible, avant(15 * J)) - 0.5) < 0.05, 'à mi-chemin des 30 jours');
});

test('barre de progression : la date d\'annonce, si elle est valide et avant la sortie, remplace le repli', () => {
  assert.ok(Math.abs(progression('2027-06-20', minuitParis('2027-05-21'), '2027-04-21') - 0.5) < 0.02);
  // Annonce impossible ou postérieure à la sortie : on retombe sur le repli, sans NaN.
  const repli = progression('2027-06-20', minuitParis('2027-06-10'));
  for (const mauvaise of ['2027-02-30', '2028-01-01', '2027-06-20', 'x', null, undefined]) assert.equal(progression('2027-06-20', minuitParis('2027-06-10'), mauvaise), repli, String(mauvaise));
});

test('ajouter des jours civils : fins de mois, d\'année et nuits de changement d\'heure', () => {
  assert.equal(ajouterJours('2027-01-31', 1), '2027-02-01');
  assert.equal(ajouterJours('2027-12-31', 1), '2028-01-01');
  assert.equal(ajouterJours('2027-03-27', 2), '2027-03-29');
  assert.equal(ajouterJours('2027-10-30', 2), '2027-11-01');
  assert.equal(ajouterJours('2028-03-01', -1), '2028-02-29');
});

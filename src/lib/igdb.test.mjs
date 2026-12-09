// Les réponses ci-dessous sont FABRIQUÉES d'après la doc IGDB (champs et énumérations relus le 09/12/2026), pas enregistrées :
// aucun secret Twitch n'existait encore. Remplacer par de vraies réponses dès la première requête réelle (RESTE-A-FAIRE).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliserJeu, normaliserSortie, normaliserReponse, urlJaquette, jaquetteDe } from './igdb.js';

const jeu = {
  id: 119133, name: 'Jeu de test', cover: { id: 1, image_id: 'co4jni' },
  release_dates: [
    { id: 1, platform: { id: 130, name: 'Nintendo Switch 2' }, release_region: 1, date_format: 0, y: 2027, m: 3, d: 12, date: 1710201600 },
    { id: 2, platform: { id: 6, name: 'PC (Microsoft Windows)' }, release_region: 8, date_format: 1, y: 2027, m: 4 },
    { id: 3, platform: { id: 167, name: 'PlayStation 5' }, release_region: 2, date_format: 7 },
  ],
};

test('un jeu devient une entrée du modèle, avec une sortie par date', () => {
  const r = normaliserJeu(jeu);
  assert.equal(r.igdbId, 119133);
  assert.equal(r.titre, 'Jeu de test');
  assert.equal(r.jaquette, 'co4jni');
  assert.equal(r.source, 'igdb');
  assert.deepEqual(r.sorties[0], { plateforme: 'Switch 2', region: 'europe', date: '2027-03-12', precision: 'jour' });
  assert.deepEqual(r.sorties[1], { plateforme: 'PC', region: 'monde', date: '2027-04-01', precision: 'mois' });
  assert.deepEqual(r.sorties[2], { plateforme: 'PS5', region: 'amerique-du-nord', date: null, precision: 'tbd' });
  assert.equal(r.ecartees, 0);
});

test('chaque format de date IGDB donne la bonne précision', () => {
  const f = (date_format, extra) => normaliserSortie({ platform: { name: 'PC (Microsoft Windows)' }, release_region: 1, date_format, ...extra });
  assert.equal(f(2, { y: 2028 }).precision, 'annee');
  assert.equal(f(2, { y: 2028 }).date, '2028-01-01');
  assert.deepEqual([3, 4, 5, 6].map((q) => f(q, { y: 2027 }).date), ['2027-01-01', '2027-04-01', '2027-07-01', '2027-10-01']);
  assert.equal(f(4, { y: 2027 }).precision, 'trimestre');
  assert.equal(f(7, {}).date, null);
});

test('le jour vient de y, m, d et non de l\'horodatage à minuit UTC', () => {
  // 1710201600 = 12/03/2024 00:00 UTC ; d dit 13 : on suit d, pas le fuseau.
  assert.equal(normaliserSortie({ platform: { name: 'PC (Microsoft Windows)' }, date_format: 0, y: 2027, m: 3, d: 13, date: 1710201600 }).date, '2027-03-13');
  // Sans y/m/d, on retombe sur le jour UTC de l'horodatage.
  assert.equal(normaliserSortie({ platform: { name: 'PC (Microsoft Windows)' }, date_format: 0, date: 1710201600 }).date, '2024-03-12');
});

test('entrées invalides : date impossible, format inconnu, champ absent sont écartés et comptés', () => {
  assert.equal(normaliserSortie({ platform: { name: 'PC (Microsoft Windows)' }, date_format: 0, y: 2027, m: 2, d: 30 }), null);
  assert.equal(normaliserSortie({ platform: { name: 'PC (Microsoft Windows)' }, date_format: 99, y: 2027 }), null);
  assert.equal(normaliserSortie({ platform: { name: 'PC (Microsoft Windows)' }, date_format: 0 }), null);
  assert.equal(normaliserSortie({ date_format: 0, y: 2027, m: 1, d: 1 }), null, 'plateforme absente');
  assert.equal(normaliserSortie(null), null);
  const r = normaliserJeu({ ...jeu, release_dates: [...jeu.release_dates, { date_format: 0, y: 2027, m: 2, d: 30, platform: { name: 'PC (Microsoft Windows)' } }] });
  assert.equal(r.sorties.length, 3);
  assert.equal(r.ecartees, 1);
});

test('un jeu sans id valide ou sans titre est ignoré ; une réponse qui n\'est pas une liste donne []', () => {
  assert.equal(normaliserJeu({ id: -1, name: 'x' }), null);
  assert.equal(normaliserJeu({ id: 5, name: '  ' }), null);
  assert.equal(normaliserJeu('x'), null);
  assert.deepEqual(normaliserReponse({ erreur: 'x' }), []);
  assert.equal(normaliserReponse([jeu, { id: 'a' }]).length, 1);
});

test('l\'image de jaquette n\'est acceptée que sous sa forme d\'identifiant IGDB', () => {
  assert.equal(urlJaquette('co4jni'), 'https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg');
  assert.equal(urlJaquette('../x'), '');
  assert.equal(urlJaquette(null), '');
  assert.equal(normaliserJeu({ id: 1, name: 'a', cover: { image_id: '"><script>' } }).jaquette, '');
});

test('la jaquette dépend de la source du jeu', () => {
  assert.equal(jaquetteDe({ source: 'igdb', jaquette: 'co4jni' }, 'cover_small'), 'https://images.igdb.com/igdb/image/upload/t_cover_small/co4jni.jpg');
  assert.equal(jaquetteDe({ source: 'rawg', jaquette: 'https://media.rawg.io/x.jpg' }), 'https://media.rawg.io/x.jpg');
  assert.equal(jaquetteDe({ source: 'manuel', jaquette: 'https://exemple.test/x.jpg' }), 'https://exemple.test/x.jpg', 'jeu manuel : l\'adresse collée');
  assert.equal(jaquetteDe({ source: 'manuel', jaquette: '' }), '', 'jeu manuel sans jaquette : cadre gris');
  assert.equal(jaquetteDe({ source: 'rawg', jaquette: 'javascript:alert(1)' }), '');
  assert.equal(jaquetteDe({ source: 'igdb', jaquette: '' }), '');
});

test('l\'image choisie à la main (https) passe avant celle d\'IGDB ou de RAWG ; une adresse non https est ignorée', () => {
  assert.equal(jaquetteDe({ source: 'igdb', jaquette: 'co4jni', jaquetteUrl: 'https://x.test/c.jpg' }), 'https://x.test/c.jpg');
  assert.equal(jaquetteDe({ source: 'rawg', jaquette: 'https://media.rawg.io/x.jpg', jaquetteUrl: 'https://x.test/c.jpg' }), 'https://x.test/c.jpg');
  assert.equal(jaquetteDe({ source: 'igdb', jaquette: 'co4jni', jaquetteUrl: 'http://x.test/c.jpg' }, 'cover_small'), 'https://images.igdb.com/igdb/image/upload/t_cover_small/co4jni.jpg');
  assert.equal(jaquetteDe({ source: 'igdb', jaquette: '', jaquetteUrl: 'javascript:alert(1)' }), '');
});

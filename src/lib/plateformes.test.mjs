import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleDepuisIgdb, machinesValides, MACHINES_DEFAUT, couleurDe, COULEUR_INCONNUE, PLATEFORMES } from './plateformes.js';

test('les plateformes IGDB sont reconnues par leur nom ; Switch 2 ne se confond pas avec Switch', () => {
  assert.equal(cleDepuisIgdb({ name: 'Nintendo Switch 2' }), 'Switch 2');
  assert.equal(cleDepuisIgdb({ name: 'Nintendo Switch' }), 'Switch');
  assert.equal(cleDepuisIgdb({ name: 'Xbox Series X|S' }), 'Xbox Series');
  assert.equal(cleDepuisIgdb({ name: 'PC (Microsoft Windows)' }), 'PC');
  assert.equal(cleDepuisIgdb({ name: 'PlayStation 5' }), 'PS5');
  assert.equal(cleDepuisIgdb({ name: 'Xbox One' }), 'Xbox One');
});

test('une plateforme inconnue garde son nom et la couleur neutre ; une absente donne une clé vide', () => {
  assert.equal(cleDepuisIgdb({ name: 'Atari 2600' }), 'Atari 2600');
  assert.equal(couleurDe('Atari 2600'), COULEUR_INCONNUE);
  assert.equal(cleDepuisIgdb(null), '');
  assert.equal(cleDepuisIgdb({ name: 42 }), '');
});

test('les machines lues du stockage sont filtrées, dédoublonnées, et reviennent au défaut si vides', () => {
  assert.deepEqual(machinesValides(['PC', 'PC', 'Switch 2', 'Atari']), ['PC', 'Switch 2']);
  assert.deepEqual(machinesValides([]), MACHINES_DEFAUT);
  assert.deepEqual(machinesValides('PC'), MACHINES_DEFAUT);
  assert.deepEqual(machinesValides(null), MACHINES_DEFAUT);
});

test('chaque couleur de console est un aplat valide et distincte de la voisine de sa famille', () => {
  for (const p of PLATEFORMES) assert.match(p.couleur, /^#[0-9a-f]{6}$/i);
  assert.notEqual(couleurDe('PS5'), couleurDe('PS4'));
});

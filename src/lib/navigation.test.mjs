import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VUES, vueDepuisEtat, actionHistorique, titreVue } from './navigation.js';

test('une vue connue dans l\'état de l\'historique est reprise', () => {
  for (const v of VUES) assert.equal(vueDepuisEtat({ gtVue: v }), v);
});

test('un état absent, d\'un autre type ou inconnu retombe sur « À venir »', () => {
  for (const e of [null, undefined, 'reglages', 7, [], {}, { gtVue: 'admin' }, { gtVue: null }, { gtVue: ['reglages'] }, { vue: 'sortis' }]) {
    assert.equal(vueDepuisEtat(e), 'avenir', JSON.stringify(e));
  }
});

test('sortir de « À venir » ajoute une entrée, y revenir remonte l\'historique', () => {
  assert.equal(actionHistorique('avenir', 'reglages'), 'ajouter');
  assert.equal(actionHistorique('avenir', 'sortis'), 'ajouter');
  assert.equal(actionHistorique('reglages', 'avenir'), 'retour');
  assert.equal(actionHistorique('sortis', 'avenir'), 'retour');
});

test('passer d\'une vue secondaire à l\'autre remplace l\'entrée au lieu d\'en empiler une', () => {
  assert.equal(actionHistorique('sortis', 'reglages'), 'remplacer');
  assert.equal(actionHistorique('reglages', 'sortis'), 'remplacer');
});

test('rester sur la même vue ne touche pas à l\'historique', () => {
  for (const v of VUES) assert.equal(actionHistorique(v, v), 'rien');
});

test('l\'historique ne dépasse jamais deux entrées, quelle que soit la suite de changements', () => {
  // Simulation : pile d'entrées + vue courante, avec Retour géré comme par le navigateur.
  const suite = ['reglages', 'sortis', 'reglages', 'avenir', 'sortis', 'avenir', 'reglages', 'avenir'];
  let pile = ['avenir'], vue = 'avenir', maxi = 1;
  for (const vers of suite) {
    const a = actionHistorique(vue, vers);
    if (a === 'ajouter') pile.push(vers);
    else if (a === 'remplacer') pile[pile.length - 1] = vers;
    else if (a === 'retour') pile.pop();
    vue = vers;
    maxi = Math.max(maxi, pile.length);
    assert.equal(pile[pile.length - 1], vue, `la dernière entrée est la vue courante après ${vers}`);
  }
  assert.equal(maxi, 2);
  assert.deepEqual(pile, ['avenir']);
});

test('chaque vue a son titre, avec le nom de l\'appli, et une valeur inconnue prend celui de « À venir »', () => {
  assert.equal(titreVue('avenir'), 'À venir · Game Timer');
  assert.equal(titreVue('sortis'), 'Sortis · Game Timer');
  assert.equal(titreVue('reglages'), 'Réglages · Game Timer');
  assert.equal(titreVue('nimporte'), 'À venir · Game Timer');
  assert.equal(titreVue(undefined), 'À venir · Game Timer');
});

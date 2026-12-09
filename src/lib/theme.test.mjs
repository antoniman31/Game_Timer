import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resoudreTheme, choixValide, lireChoix, ecrireChoix, CLE } from './theme.js';

test('un choix explicite l\'emporte, « système » suit l\'appareil', () => {
  assert.equal(resoudreTheme('clair', false), 'clair');
  assert.equal(resoudreTheme('sombre', true), 'sombre');
  assert.equal(resoudreTheme('systeme', true), 'clair');
  assert.equal(resoudreTheme('systeme', false), 'sombre');
});

test('une valeur inconnue du stockage retombe sur « système »', () => {
  for (const v of [null, undefined, '', 'rouge', 42, {}]) assert.equal(choixValide(v), 'systeme');
  assert.equal(resoudreTheme('rouge', true), 'clair');
});

const faux = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('lecture et écriture passent par gt_theme ; « système » efface la clé', () => {
  const s = faux();
  assert.equal(lireChoix(s), 'systeme');
  assert.deepEqual(ecrireChoix('sombre', s), { ok: true });
  assert.equal(s.getItem(CLE), 'sombre');
  assert.equal(lireChoix(s), 'sombre');
  ecrireChoix('systeme', s);
  assert.equal(s.getItem(CLE), null);
});

test('un stockage qui échoue renvoie une erreur lisible au lieu de planter', () => {
  const casse = { getItem() { throw new Error('x'); }, setItem() { throw new Error('plein'); }, removeItem() { throw new Error('x'); } };
  assert.equal(lireChoix(casse), 'systeme');
  const r = ecrireChoix('clair', casse);
  assert.equal(r.ok, false);
  assert.match(r.raison, /réessaie/);
  assert.equal(ecrireChoix('rouge', faux()).ok, false);
});

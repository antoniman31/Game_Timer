import test from 'node:test';
import assert from 'node:assert/strict';
import { statutDepot, genererCode, normaliserCode, lireCode, ecrireCode, FORME_CODE, CLE_CODE } from './synchro.js';

const stockage = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('un code généré fait 26 caractères de l\'alphabet de Crockford, et deux codes diffèrent', () => {
  const a = genererCode(); const b = genererCode();
  assert.match(a, FORME_CODE);
  assert.notEqual(a, b);
});

test('les 32 valeurs d\'octet possibles couvrent l\'alphabet sans caractère interdit (I, L, O, U)', () => {
  const tous = genererCode((n) => Uint8Array.from({ length: n }, (_, i) => i)); // 0..25
  const tous2 = genererCode((n) => Uint8Array.from({ length: n }, (_, i) => i + 26)); // 26..51 (wrap 5 bits)
  for (const c of tous + tous2) assert.equal('ILOU'.includes(c), false);
  assert.equal(genererCode(() => new Uint8Array(26).fill(255)), 'Z'.repeat(26));
  assert.equal(genererCode(() => new Uint8Array(26)), '0'.repeat(26));
});

test('la saisie tolère minuscules, espaces et tirets ; refuse le reste', () => {
  assert.equal(normaliserCode(' abcdefghjk-mnpqrstv wxyz0123 '), 'ABCDEFGHJKMNPQRSTVWXYZ0123');
  assert.equal(normaliserCode('ABC'), null);
  assert.equal(normaliserCode('ILOU'.repeat(7)), null);
  assert.equal(normaliserCode(undefined), null);
});

test('lecture/écriture du code : valeur abîmée = pas de code ; échec d\'écriture dit quoi faire', () => {
  const s = stockage();
  assert.equal(lireCode(s), '');
  const code = genererCode();
  assert.deepEqual(ecrireCode(code, s), { ok: true });
  assert.equal(lireCode(s), code);
  s.m.set(CLE_CODE, 'n\'importe quoi');
  assert.equal(lireCode(s), '');
  ecrireCode('', s);
  assert.equal(s.m.has(CLE_CODE), false);
  const plein = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
  const r = ecrireCode(code, plein);
  assert.equal(r.ok, false);
  assert.match(r.raison, /libère de la place/);
});

test('statutDepot : seul un webhook révoqué change l\'état ; une réponse absente ou inconnue reste « ok »', () => {
  assert.equal(statutDepot({ ok: true, webhook: 'revoque' }), 'webhook');
  assert.equal(statutDepot({ ok: true, webhook: 'ok' }), 'ok');
  assert.equal(statutDepot({ ok: true }), 'ok');
  assert.equal(statutDepot(null), 'ok');
});

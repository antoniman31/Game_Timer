import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifeste = JSON.parse(readFileSync(new URL('../../public/manifest.webmanifest', import.meta.url), 'utf8'));

test('le manifeste ne verrouille pas l\'orientation : le rail latéral dès 600 px sert aussi en paysage', () => {
  assert.equal('orientation' in manifeste, false);
});

test('le manifeste reste celui d\'une PWA installable, dans le périmètre du dépôt', () => {
  assert.equal(manifeste.display, 'standalone');
  assert.equal(manifeste.scope, '/Game_Timer/');
  assert.equal(manifeste.start_url, '/Game_Timer/');
  const fins = new Set(manifeste.icons.map((i) => `${i.sizes}:${i.purpose}`));
  for (const k of ['192x192:any', '512x512:any', '192x192:maskable', '512x512:maskable']) assert.ok(fins.has(k), k);
});

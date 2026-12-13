import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (chemin, encodage) => readFileSync(new URL(`../../${chemin}`, import.meta.url), encodage);

// Le titre de l'en-tête est en Pixelify Sans, embarquée comme JetBrains Mono : aucune requête vers un serveur tiers (règle commune).
test('la police du titre est embarquée (fichier woff2 valide) et sa licence est jointe', () => {
  const police = lire('public/fonts/pixelify-sans-latin-700-normal.woff2');
  assert.equal(police.subarray(0, 4).toString('latin1'), 'wOF2');
  assert.match(lire('public/fonts/OFL.txt', 'utf8'), /Pixelify Sans Project Authors/);
});

test('la feuille de style charge la police du titre depuis le dépôt, jamais depuis un serveur tiers', () => {
  const css = lire('src/index.css', 'utf8');
  assert.match(css, /font-family:\s*'Pixelify Sans'/);
  assert.match(css, /url\('\/fonts\/pixelify-sans-latin-700-normal\.woff2'\)/);
  assert.equal(/url\(\s*['"]?https?:/.test(css), false);
});

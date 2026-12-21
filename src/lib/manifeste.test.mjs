import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifeste = JSON.parse(readFileSync(new URL('../../public/manifest.webmanifest', import.meta.url), 'utf8'));

test('le manifeste ne verrouille pas l\'orientation : le rail latéral dès 600 px sert aussi en paysage', () => {
  assert.equal('orientation' in manifeste, false);
});

test('le manifeste reste celui d\'une PWA installable, dans le périmètre du dépôt', () => {
  assert.equal(manifeste.display, 'standalone');
  // Nom écrit comme dans l'en-tête, choix d'Antoni (14/12/2026) : « Game_Timer », pas « Game Timer ».
  assert.equal(manifeste.name, 'Game_Timer');
  assert.equal(manifeste.short_name, 'Game_Timer');
  assert.equal(manifeste.scope, '/Game_Timer/');
  assert.equal(manifeste.start_url, '/Game_Timer/');
  const fins = new Set(manifeste.icons.map((i) => `${i.sizes}:${i.purpose}`));
  for (const k of ['192x192:any', '512x512:any', '192x192:maskable', '512x512:maskable']) assert.ok(fins.has(k), k);
});

// En-tête PNG d'un fichier de `public/` : largeur, hauteur et type de couleur (2 = RVB sans transparence, 6 = RVB avec transparence).
const entetePng = (nom) => {
  const b = readFileSync(new URL(`../../public/${nom}`, import.meta.url));
  return { largeur: b.readUInt32BE(16), hauteur: b.readUInt32BE(20), couleur: b[25] };
};

test('les icônes d\'installation ont la bonne taille et sont opaques (pas de coin transparent, noir ou blanc selon l\'appareil)', () => {
  for (const [nom, taille] of [['icon-192.png', 192], ['icon-512.png', 512], ['icon-192-maskable.png', 192], ['icon-512-maskable.png', 512]]) {
    const p = entetePng(nom);
    assert.deepEqual([p.largeur, p.hauteur], [taille, taille], nom);
    assert.equal(p.couleur, 2, `${nom} doit être en RVB sans transparence`);
  }
});

test('l\'en-tête a une image par thème, détourée sur transparent, et la page n\'appelle plus l\'ancien favicon', () => {
  for (const nom of ['entete-sombre.png', 'entete-clair.png']) {
    const p = entetePng(nom);
    assert.equal(p.largeur, p.hauteur, nom);
    assert.equal(p.couleur, 6, `${nom} doit avoir un canal de transparence`);
  }
  const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.equal(page.includes('favicon.svg'), false);
});

// Les fichiers (dont les icônes) sont servis par le cache d'abord : changer une icône sans changer le nom du cache laisserait
// l'ancienne à l'écran. Le nom du cache change donc à chaque fois (v1 était celui d'avant les nouvelles icônes).
test('le cache de la coquille n\'est plus celui d\'avant les nouvelles icônes', () => {
  const sw = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
  const nom = sw.match(/const CACHE = '([^']+)'/)[1];
  assert.notEqual(nom, 'game-timer-coquille-v1');
});

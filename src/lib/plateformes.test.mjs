import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleDepuisIgdb, machinesValides, MACHINES_DEFAUT, couleurDe, lisereSombreDe, lisereClairDe, texteDe, styleConsole, COULEUR_INCONNUE, PLATEFORMES } from './plateformes.js';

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

// Le liseré d'une console est un graphique : 3:1 au moins contre le fond des cartes (--elevated), et contre celui d'une carte cochée
// (--accent-conteneur), dans chaque thème. Les fonds sont lus dans index.css (première occurrence = thème sombre, seconde = thème clair).
const lum = (h) => { const n = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const lire = (jeton) => [...css.matchAll(new RegExp(`${jeton}: (#[0-9a-f]{6})`, 'gi'))].map((m) => m[1]);
const [elevatedSombre, elevatedClair] = lire('--elevated');
const [conteneurSombre, conteneurClair] = lire('--accent-conteneur');

test('le liseré de chaque console se voit sur le fond des cartes en thème clair (3:1 au moins)', () => {
  for (const p of PLATEFORMES) for (const fond of [elevatedClair, conteneurClair]) assert.ok(ratio(lisereClairDe(p.cle), fond) >= 3, `${p.cle} sur ${fond} : ${ratio(lisereClairDe(p.cle), fond).toFixed(1)}:1`);
});

test('le liseré de chaque console se voit sur le fond des cartes en thème sombre (3:1 au moins)', () => {
  for (const cle of [...PLATEFORMES.map((p) => p.cle), 'Console inconnue']) for (const fond of [elevatedSombre, conteneurSombre]) assert.ok(ratio(lisereSombreDe(cle), fond) >= 3, `${cle} sur ${fond} : ${ratio(lisereSombreDe(cle), fond).toFixed(1)}:1`);
});

test('le texte de chaque pastille se lit sur son aplat (4,5:1 au moins) : blanc par défaut, noir sur le jaune du PC', () => {
  for (const cle of [...PLATEFORMES.map((p) => p.cle), 'Console inconnue']) assert.ok(ratio(texteDe(cle), couleurDe(cle)) >= 4.5, `${cle} : ${ratio(texteDe(cle), couleurDe(cle)).toFixed(1)}:1`);
});

test('le PC est jaune d\'or (Antoni, 26/12/2026), texte noir, liseré clair plus foncé ; les autres consoles ne changent pas', () => {
  assert.equal(couleurDe('PC'), '#f5c400');
  assert.equal(texteDe('PC'), '#000000');
  assert.equal(lisereClairDe('PC'), '#a17c00');
  assert.equal(lisereClairDe('Switch 2'), couleurDe('Switch 2'));
  assert.deepEqual(styleConsole('PC'), { '--console': '#f5c400', '--console-lisere-sombre': '#f5c400', '--console-lisere-clair': '#a17c00', '--sur-console': '#000000' });
});

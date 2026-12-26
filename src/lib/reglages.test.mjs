import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AFFICHAGES, lireAffichage, ecrireAffichage, lireDerniereSauvegarde, ecrireDerniereSauvegarde, lireTri, ecrireTri, lireTriSortis, ecrireTriSortis, lireFiltre, ecrireFiltre, lireFiltreSortis, ecrireFiltreSortis, lireRegion, ecrireRegion, lireCleRawg, ecrireCleRawg, lireCleSgdb, ecrireCleSgdb, lireMachines, ecrireMachines, adresseRelaisValide, ecrireRelais, lireRelais, CLE_MACHINES } from './reglages.js';
import { MACHINES_DEFAUT } from './plateformes.js';

const faux = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('machines : défaut si rien, si illisible ou si vide ; valeurs inconnues écartées', () => {
  assert.deepEqual(lireMachines(faux()), MACHINES_DEFAUT);
  assert.deepEqual(lireMachines(faux({ [CLE_MACHINES]: '{abc' })), MACHINES_DEFAUT);
  assert.deepEqual(lireMachines(faux({ [CLE_MACHINES]: '[]' })), MACHINES_DEFAUT);
  assert.deepEqual(lireMachines(faux({ [CLE_MACHINES]: '["PS5","Atari","PS5"]' })), ['PS5']);
  assert.deepEqual(lireMachines({ getItem() { throw new Error('x'); } }), MACHINES_DEFAUT);
});

test('écrire les machines : succès rendu, échec rendu avec une raison', () => {
  assert.deepEqual(ecrireMachines(['PC', 'PS5'], faux()), { ok: true, machines: ['PC', 'PS5'] });
  const r = ecrireMachines(['PC'], { setItem() { throw new Error('plein'); } });
  assert.equal(r.ok, false);
  assert.match(r.raison, /réessaie/);
});

test('adresse du relais : https seulement (http sur localhost), sans chemin, identifiants ni paramètres', () => {
  assert.equal(adresseRelaisValide('https://game-timer-proxy.mon-compte.workers.dev/'), 'https://game-timer-proxy.mon-compte.workers.dev');
  assert.equal(adresseRelaisValide(' https://relais.test '), 'https://relais.test');
  assert.equal(adresseRelaisValide('http://localhost:8787'), 'http://localhost:8787');
  for (const mauvais of ['http://relais.test', 'ftp://x.test', 'https://u:p@relais.test', 'https://relais.test/igdb', 'https://relais.test/?a=1', 'relais.test', '', null, 5, 'javascript:alert(1)']) assert.equal(adresseRelaisValide(mauvais), '', String(mauvais));
});

test('écrire le relais : adresse invalide refusée avec une phrase, vide efface, échec du stockage rendu', () => {
  const s = faux();
  assert.deepEqual(ecrireRelais('https://relais.test', s), { ok: true, adresse: 'https://relais.test' });
  assert.equal(lireRelais(s), 'https://relais.test');
  assert.match(ecrireRelais('pas une adresse', s).raison, /https complète, sans chemin/);
  assert.equal(lireRelais(s), 'https://relais.test', 'une adresse refusée n\'écrase rien');
  assert.deepEqual(ecrireRelais('  ', s), { ok: true, adresse: '' });
  assert.equal(lireRelais(s), '');
  assert.equal(ecrireRelais('https://relais.test', { setItem() { throw new Error('x'); } }).ok, false);
});

test('tri, filtre et région : valeurs inconnues ou stockage cassé retombent sur le défaut', () => {
  assert.equal(lireTri(faux()), 'proche');
  assert.equal(lireTri(faux({ gt_tri: 'hasard' })), 'proche');
  assert.equal(lireFiltre(faux({ gt_filtre: 'Atari' })), '');
  assert.equal(lireFiltre(faux({ gt_filtre: 'PC' })), 'PC');
  assert.equal(lireRegion(faux({ gt_region: 'asie' })), 'europe');
  assert.equal(lireRegion(faux({ gt_region: 'monde' })), 'monde');
  const casse = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  assert.equal(lireTri(casse), 'proche');
  assert.equal(ecrireTri('titre', casse).ok, false);
});

test('écrire tri, filtre, région : round-trip, et « défaut » efface la clé', () => {
  const s = faux();
  ecrireTri('titre', s); assert.equal(lireTri(s), 'titre');
  ecrireFiltre('PC', s); assert.equal(lireFiltre(s), 'PC');
  ecrireFiltre('', s); assert.equal(s.getItem('gt_filtre'), null);
  ecrireRegion('monde', s); assert.equal(lireRegion(s), 'monde');
  ecrireRegion('europe', s); assert.equal(s.getItem('gt_region'), null);
});

test('clé RAWG : round-trip, caractères étrangers refusés, vide efface, stockage cassé rendu', () => {
  const s = faux();
  assert.equal(ecrireCleRawg('  abc123-DEF_9  ', s).ok, true);
  assert.equal(lireCleRawg(s), 'abc123-DEF_9');
  assert.match(ecrireCleRawg('abc 12"', s).raison, /Clé invalide/);
  assert.equal(lireCleRawg(s), 'abc123-DEF_9', 'une clé refusée n\'écrase rien');
  assert.equal(ecrireCleRawg('', s).ok, true);
  assert.equal(lireCleRawg(s), '');
  assert.equal(lireCleRawg(faux({ gt_keys: '{abc' })), '');
  assert.equal(ecrireCleRawg('abc', { setItem() { throw new Error('x'); } }).ok, false);
});

test('affichage : un choix par écran, liste dans « À venir » et grille dans « Sortis » par défaut', () => {
  const s = faux();
  assert.equal(lireAffichage('avenir', s), 'liste');
  assert.equal(lireAffichage('sortis', s), 'grille');
  ecrireAffichage('avenir', 'grille', s);
  assert.equal(lireAffichage('avenir', s), 'grille');
  assert.equal(lireAffichage('sortis', s), 'grille', 'le choix de « À venir » ne touche pas « Sortis »');
  ecrireAffichage('sortis', 'liste', s);
  assert.equal(lireAffichage('sortis', s), 'liste');
  assert.equal(lireAffichage('avenir', s), 'grille', 'le choix de « Sortis » ne touche pas « À venir »');
  ecrireAffichage('avenir', 'liste', s); assert.equal(s.getItem('gt_affichage'), null, 'le défaut de « À venir » n\'est pas écrit');
  ecrireAffichage('sortis', 'grille', s); assert.equal(s.getItem('gt_affichage_sortis'), null, 'le défaut de « Sortis » n\'est pas écrit');
  assert.equal(ecrireAffichage('avenir', 'grille', { setItem() { throw new Error('x'); } }).ok, false);
});

test('affichage : la grille à 3 colonnes existe dans les deux écrans, la grille à 2 colonnes (grille) reste valide', () => {
  assert.deepEqual(AFFICHAGES.avenir, ['liste', 'grille', 'grille3']);
  assert.deepEqual(AFFICHAGES.sortis, ['liste', 'grille', 'grille3']);
  const s = faux();
  ecrireAffichage('avenir', 'grille3', s); assert.equal(lireAffichage('avenir', s), 'grille3');
  ecrireAffichage('sortis', 'grille3', s); assert.equal(lireAffichage('sortis', s), 'grille3');
  assert.equal(lireAffichage('avenir', faux({ gt_affichage: 'grille' })), 'grille', 'un réglage d\'avant la grille à 3 colonnes se relit tel quel');
  assert.equal(lireAffichage('sortis', faux({ gt_affichage_sortis: 'grille3' })), 'grille3');
});

test('affichage : ni la console ni l\'agenda n\'existent plus, une valeur inconnue = défaut de l\'écran', () => {
  const s = faux();
  ecrireAffichage('avenir', 'console', s); assert.equal(lireAffichage('avenir', s), 'liste', 'la console a disparu (26/12/2026) : elle se relit en liste');
  assert.equal(s.getItem('gt_affichage'), null, 'et n\'est jamais écrite telle quelle');
  assert.equal(lireAffichage('avenir', faux({ gt_affichage: 'console' })), 'liste', 'un réglage d\'avant la suppression se relit en liste');
  ecrireAffichage('sortis', 'console', s); assert.equal(lireAffichage('sortis', s), 'grille', 'pas de console dans « Sortis »');
  assert.equal(s.getItem('gt_affichage_sortis'), null, 'une valeur refusée n\'est jamais écrite telle quelle');
  // Ancien réglage d'Antoni : « Agenda » a disparu, la liste prend le relais.
  assert.equal(lireAffichage('avenir', faux({ gt_affichage: 'agenda' })), 'liste');
  assert.equal(lireAffichage('sortis', faux({ gt_affichage_sortis: 'agenda' })), 'grille');
  assert.equal(lireAffichage('avenir', faux({ gt_affichage: 'mosaique' })), 'liste');
  assert.equal(lireAffichage('sortis', faux({ gt_affichage_sortis: 'console' })), 'grille');
  ecrireAffichage('avenir', 'inconnu', s); assert.equal(lireAffichage('avenir', s), 'liste');
});

test('dernière sauvegarde : un jour valide est mémorisé, tout le reste compte pour « jamais »', () => {
  const s = faux();
  assert.equal(lireDerniereSauvegarde(s), '');
  assert.equal(ecrireDerniereSauvegarde('2026-12-10', s).ok, true);
  assert.equal(lireDerniereSauvegarde(s), '2026-12-10');
  for (const v of ['hier', '2026-02-30', '2026-12-10T08:00:00Z', 12]) assert.equal(lireDerniereSauvegarde(faux({ gt_derniere_sauvegarde: v })), '', String(v));
  ecrireDerniereSauvegarde('n\'importe quoi', s); assert.equal(s.getItem('gt_derniere_sauvegarde'), null, 'une valeur invalide n\'est jamais écrite');
  assert.equal(ecrireDerniereSauvegarde('2026-12-10', { setItem() { throw new Error('x'); } }).ok, false);
});

test("clés RAWG et SteamGridDB : chacune s'écrit sans toucher à l'autre ; un enregistrement ancien (RAWG seul) reste lisible", () => {
  const s = faux({ gt_keys: JSON.stringify({ rawg: 'abc123' }) });
  assert.equal(lireCleSgdb(s), '');
  assert.equal(ecrireCleSgdb('  sgdb-KEY_42  ', s).ok, true);
  assert.equal(lireCleSgdb(s), 'sgdb-KEY_42');
  assert.equal(lireCleRawg(s), 'abc123', 'écrire SteamGridDB ne touche pas RAWG');
  assert.equal(ecrireCleRawg('nouvelle', s).ok, true);
  assert.equal(lireCleSgdb(s), 'sgdb-KEY_42', 'écrire RAWG ne touche pas SteamGridDB');
  assert.match(ecrireCleSgdb('abc 12"', s).raison, /Clé invalide/);
  assert.equal(lireCleSgdb(s), 'sgdb-KEY_42', 'une clé refusée n\'écrase rien');
  assert.equal(ecrireCleSgdb('', s).ok, true);
  assert.equal(lireCleSgdb(s), '');
  assert.equal(lireCleRawg(s), 'nouvelle', 'effacer SteamGridDB garde RAWG');
  assert.equal(ecrireCleRawg('', s).ok, true);
  assert.equal(s.getItem('gt_keys'), null, 'plus aucune clé : l\'enregistrement disparaît');
  assert.equal(lireCleSgdb(faux({ gt_keys: '{abc' })), '');
  assert.equal(lireCleSgdb(faux({ gt_keys: '[1]' })), '');
});

test('Sortis a son propre tri et son propre filtre, indépendants de ceux d\'À venir', () => {
  const s = faux();
  assert.equal(lireTriSortis(s), 'recents');
  assert.equal(lireFiltreSortis(s), '');
  ecrireTri('titre', s); ecrireFiltre('PC', s);
  assert.equal(lireTriSortis(s), 'recents', 'le tri d\'À venir ne change pas celui de Sortis');
  assert.equal(lireFiltreSortis(s), '');
  ecrireTriSortis('anciens', s); ecrireFiltreSortis('Switch 2', s);
  assert.equal(lireTriSortis(s), 'anciens'); assert.equal(lireFiltreSortis(s), 'Switch 2');
  assert.equal(lireTri(s), 'titre'); assert.equal(lireFiltre(s), 'PC');
  assert.equal(s.getItem('gt_tri_sortis'), 'anciens'); assert.equal(s.getItem('gt_filtre_sortis'), 'Switch 2');
  ecrireTriSortis('recents', s); ecrireFiltreSortis('', s);
  assert.equal(s.getItem('gt_tri_sortis'), null, 'le défaut efface la clé'); assert.equal(s.getItem('gt_filtre_sortis'), null);
});

test('tri et filtre de Sortis : valeurs inconnues (dont celles d\'À venir) ou stockage cassé retombent sur le défaut', () => {
  assert.equal(lireTriSortis(faux({ gt_tri_sortis: 'proche' })), 'recents');
  assert.equal(lireTriSortis(faux({ gt_tri_sortis: 'hasard' })), 'recents');
  assert.equal(lireFiltreSortis(faux({ gt_filtre_sortis: 'Atari' })), '');
  const casse = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  assert.equal(lireTriSortis(casse), 'recents');
  assert.equal(ecrireTriSortis('titre', casse).ok, false);
  assert.equal(ecrireFiltreSortis('PC', casse).ok, false);
});

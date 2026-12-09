import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireListe, ecrireListe, ajouter, retirer, horsMachines, validerEntree, CLE } from './liste.js';

const faux = (init) => { const m = new Map(init ? [[CLE, init]] : []); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const jeu = (id, plateformes = ['PC']) => ({ igdbId: id, titre: `Jeu ${id}`, jaquette: 'co4jni', source: 'igdb', ecartees: 0, sorties: plateformes.map((p) => ({ plateforme: p, date: '2027-03-12', precision: 'jour', region: 'europe' })) });
const MACHINES = ['Switch 2', 'Xbox Series', 'PC'];

test('liste absente : vide, sans alerte', () => {
  assert.deepEqual(lireListe(faux()), { jeux: [], ecartees: 0, alerte: '' });
});

test('stockage corrompu : liste vide et alerte qui dit quoi faire, sans rien écraser', () => {
  for (const brut of ['{pas du json', '{"a":1}', '"texte"']) {
    const r = lireListe(faux(brut));
    assert.deepEqual(r.jeux, []);
    assert.match(r.alerte, /abîmée/);
  }
  const casse = { getItem() { throw new Error('x'); } };
  assert.match(lireListe(casse).alerte, /illisible/);
});

test('entrées invalides, champs manquants, dates impossibles et doublons sont écartés et comptés', () => {
  const bonne = { igdbId: 1, titre: 'Un', jaquette: 'co4jni', source: 'igdb', ajouteLe: '2026-12-09T10:00:00.000Z', horsMachines: false, sorties: [{ plateforme: 'PC', date: '2027-03-12', precision: 'jour', region: 'europe' }] };
  const brut = JSON.stringify([bonne, { ...bonne }, { ...bonne, igdbId: -3 }, { ...bonne, igdbId: 2, titre: '' }, { ...bonne, igdbId: 3, sorties: [{ plateforme: 'PC', date: '2027-02-30', precision: 'jour' }, { plateforme: 'PC', date: null, precision: 'tbd' }] }, null, 'x']);
  const r = lireListe(faux(brut));
  assert.deepEqual(r.jeux.map((j) => j.igdbId), [1, 3]);
  assert.equal(r.ecartees, 5);
  assert.equal(r.jeux[1].sorties.length, 1, 'la sortie au 30 février est retirée, le TBD gardé');
});

test('un doublon (même id IGDB) est refusé avec une raison', () => {
  const r = ajouter([{ ...validerEntree({ ...jeu(1), ajouteLe: '2026-12-09T10:00:00Z' }) }], jeu(1), { machines: MACHINES });
  assert.equal(r.ok, false);
  assert.match(r.raison, /déjà dans ta liste/);
});

test('un jeu hors machines demande un choix ; « quand même » l\'ajoute en le marquant', () => {
  assert.equal(horsMachines(jeu(2, ['PS5']), MACHINES), true);
  assert.equal(horsMachines(jeu(2, ['PS5', 'PC']), MACHINES), false);
  const refus = ajouter([], jeu(2, ['PS5']), { machines: MACHINES });
  assert.equal(refus.ok, false);
  assert.equal(refus.horsMachines, true);
  const ok = ajouter([], jeu(2, ['PS5']), { machines: MACHINES, quandMeme: true, maintenant: new Date('2026-12-09T10:00:00Z') });
  assert.equal(ok.ok, true);
  assert.equal(ok.jeux[0].horsMachines, true);
  assert.equal(ok.jeux[0].ajouteLe, '2026-12-09T10:00:00.000Z');
  assert.equal('ecartees' in ok.jeux[0], false);
});

test('écriture : un échec du stockage est renvoyé pour être affiché ; retirer enlève le bon jeu', () => {
  const plein = { setItem() { throw new Error('quota'); } };
  const r = ecrireListe([], plein);
  assert.equal(r.ok, false);
  assert.match(r.raison, /Libère de la place/);
  const s = faux();
  assert.equal(ecrireListe([validerEntree({ ...jeu(1), ajouteLe: '2026-12-09T10:00:00Z' })], s).ok, true);
  assert.equal(lireListe(s).jeux.length, 1);
  assert.deepEqual(retirer([{ igdbId: 1 }, { igdbId: 2 }], 1), [{ igdbId: 2 }]);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUPES, resumerGroupes, ouverturesInitiales } from './groupes-reglages.js';

const base = { libelleTheme: 'Système', region: 'europe', machines: ['Switch 2', 'PC'], relais: 'https://r.test', code: 'ABC', synchro: 'ok', cleRawg: 'k', nbJeux: 3, derniere: '2026-12-10', avertirSauvegarde: false, abimee: null, version: 'v1' };

test('résumés : thème et région, machines, version', () => {
  const r = resumerGroupes(base);
  assert.equal(r.apparence.texte, 'Système · Europe');
  assert.equal(resumerGroupes({ ...base, region: 'monde' }).apparence.texte, 'Système · Monde');
  assert.equal(r.machines.texte, 'Switch 2, PC');
  assert.equal(r.apropos.texte, 'v1');
});

test('Discord : relais absent, webhook refusé, dépôt en échec, code absent, tout bon', () => {
  assert.deepEqual(resumerGroupes({ ...base, relais: '' }).discord, { etat: 'neutre', texte: 'Relais non configuré' });
  assert.deepEqual(resumerGroupes({ ...base, synchro: 'webhook' }).discord, { etat: 'alerte', texte: 'Webhook Discord refusé' });
  assert.equal(resumerGroupes({ ...base, synchro: 'echec' }).discord.etat, 'alerte');
  assert.deepEqual(resumerGroupes({ ...base, code: '' }).discord, { etat: 'neutre', texte: 'Pas de code de liste' });
  assert.equal(resumerGroupes(base).discord.etat, 'ok');
});

test('sauvegarde : abîmée, vide, jamais, ancienne, récente (jour affiché en jj/mm/aaaa)', () => {
  assert.deepEqual(resumerGroupes({ ...base, abimee: { jour: '2026-12-01' } }).sauvegarde, { etat: 'alerte', texte: 'Liste abîmée mise de côté' });
  assert.equal(resumerGroupes({ ...base, nbJeux: 0, derniere: '' }).sauvegarde.etat, 'neutre');
  assert.deepEqual(resumerGroupes({ ...base, derniere: '' }).sauvegarde, { etat: 'alerte', texte: 'Jamais sauvegardé' });
  assert.deepEqual(resumerGroupes({ ...base, avertirSauvegarde: true, derniere: '2026-10-01' }).sauvegarde, { etat: 'alerte', texte: 'Dernière : 01/10/2026' });
  assert.deepEqual(resumerGroupes(base).sauvegarde, { etat: 'ok', texte: 'Dernière : 10/12/2026' });
  // une valeur de stockage douteuse n'est jamais présentée comme une date
  assert.equal(resumerGroupes({ ...base, derniere: 'hier' }).sauvegarde.texte, 'Jamais sauvegardé');
});

test('clés RAWG et SteamGridDB : facultatives, jamais une alerte, le résumé dit lesquelles sont là', () => {
  assert.deepEqual(resumerGroupes({ ...base, cleRawg: '' }).donnees, { etat: 'neutre', texte: 'Aucune clé (facultatif)' });
  assert.deepEqual(resumerGroupes({ ...base, cleRawg: 'a', cleSgdb: '' }).donnees, { etat: 'ok', texte: 'Clé RAWG enregistrée' });
  assert.deepEqual(resumerGroupes({ ...base, cleRawg: '', cleSgdb: 'b' }).donnees, { etat: 'ok', texte: 'Clé SteamGridDB enregistrée' });
  assert.deepEqual(resumerGroupes({ ...base, cleRawg: 'a', cleSgdb: 'b' }).donnees, { etat: 'ok', texte: 'Clés RAWG et SteamGridDB enregistrées' });
});

test('ouverture d\'office : alertes, et Discord tant qu\'il n\'est pas configuré ; le reste replié', () => {
  assert.deepEqual(Object.keys(ouverturesInitiales(resumerGroupes(base))), GROUPES);
  assert.ok(Object.values(ouverturesInitiales(resumerGroupes(base))).every((v) => v === false), 'tout va bien : tout est replié');
  const neuf = ouverturesInitiales(resumerGroupes({ ...base, relais: '', code: '', cleRawg: '', nbJeux: 0, derniere: '' }));
  assert.equal(neuf.discord, true);
  assert.equal(neuf.donnees, false, 'la clé RAWG est facultative');
  assert.equal(neuf.sauvegarde, false, 'liste vide : rien à sauvegarder');
  const alertes = ouverturesInitiales(resumerGroupes({ ...base, synchro: 'webhook', abimee: { jour: '2026-12-01' } }));
  assert.equal(alertes.discord, true);
  assert.equal(alertes.sauvegarde, true);
  assert.equal(alertes.apparence, false);
});

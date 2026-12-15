import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumerGroupes, groupeInitial, basculerGroupe, alertesReglages, GROUPES } from './groupes-reglages.js';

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

test('à l\'entrée dans Réglages, seul « Apparence » est ouvert, alerte ou pas', () => {
  assert.equal(groupeInitial(''), 'apparence');
  assert.equal(groupeInitial(undefined), 'apparence');
  assert.equal(groupeInitial('sauvegarde'), 'sauvegarde', 'un autre écran peut envoyer vers un groupe précis (Restaurer)');
  assert.equal(groupeInitial('nimporte-quoi'), 'apparence', 'un nom inconnu ne laisse pas tout fermé');
});

test('un seul groupe ouvert à la fois : en ouvrir un ferme le précédent, retoucher le même le ferme', () => {
  assert.equal(basculerGroupe('apparence', 'discord'), 'discord');
  assert.equal(basculerGroupe('discord', 'sauvegarde'), 'sauvegarde');
  assert.equal(basculerGroupe('discord', 'discord'), '');
  assert.equal(basculerGroupe('', 'machines'), 'machines');
});

test('bandeau de statut : seulement les alertes, dans l\'ordre des groupes, jamais un « neutre »', () => {
  assert.deepEqual(alertesReglages(resumerGroupes(base)), [], 'tout est en ordre : rien à lister');
  const sansRelais = resumerGroupes({ ...base, relais: '', cleRawg: '' }); // Discord et clés « neutre » : réglages facultatifs, pas des alertes
  assert.deepEqual(alertesReglages(sansRelais), []);
  const deux = resumerGroupes({ ...base, synchro: 'webhook', derniere: '', avertirSauvegarde: true });
  assert.deepEqual(alertesReglages(deux), [
    { id: 'discord', nom: 'Discord et relais', texte: 'Webhook Discord refusé' },
    { id: 'sauvegarde', nom: 'Sauvegarde', texte: 'Jamais sauvegardé' },
  ]);
  assert.ok(alertesReglages(deux).every((a) => GROUPES.includes(a.id)), 'chaque ligne mène à un groupe qui existe');
});


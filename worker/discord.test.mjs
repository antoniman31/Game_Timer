import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aAnnoncer, message, messageEssai, masquerUrl, couleurPalier, COULEURS, LIMITES, echapper } from './discord.js';
import { minuitParis } from '../src/lib/dates.js';

const M = ['Switch 2', 'Xbox Series', 'PC'];
const s = (plateforme, date, precision = 'jour', region = 'europe') => ({ plateforme, date, precision, region });
const jeu = (id, titre, sorties, extra = {}) => ({ igdbId: id, source: 'igdb', titre, horsMachines: false, ajouteLe: '2027-01-01T00:00:00.000Z', sorties, ...extra });
const liste = (jeux, extra = {}) => ({ jeux, machines: M, region: 'europe', ...extra });
// 5 h 30 Paris le jour donné.
const cron = (iso) => minuitParis(iso) + (5 * 60 + 30) * 60000;
const SANS = new Map();

test('chaque jalon (J-30, J-7, J-1, jour J) est annoncé le bon jour, et pas les autres', () => {
  const l = liste([jeu(1, 'Alpha', [s('PC', '2027-06-30')])]);
  const jalons = { '2027-05-31': 30, '2027-06-23': 7, '2027-06-29': 1, '2027-06-30': 0 };
  for (const [jour, attendu] of Object.entries(jalons)) {
    const r = aAnnoncer(l, SANS, {}, cron(jour));
    assert.equal(r.evenements.length, 1, jour);
    assert.equal(r.evenements[0].jalon, attendu);
  }
  for (const jour of ['2027-05-30', '2027-06-01', '2027-06-22', '2027-06-24', '2027-06-28']) assert.equal(aAnnoncer(l, SANS, {}, cron(jour)).evenements.length, 0, jour);
});

test('une annonce n\'est faite qu\'une fois : le second passage, avec l\'état gardé, ne dit rien', () => {
  const l = liste([jeu(1, 'Alpha', [s('PC', '2027-06-30')])]);
  const un = aAnnoncer(l, SANS, {}, cron('2027-06-23'));
  assert.equal(un.evenements.length, 1);
  const deux = aAnnoncer(l, SANS, un.etatSuivant, cron('2027-06-23'));
  assert.equal(deux.evenements.length, 0);
  assert.equal(message(deux, { maintenantMs: cron('2027-06-23') }), null, 'rien à dire : pas de message');
});

test('une date vague n\'a aucun jalon ; J-30 ne vaut que pour une date exacte', () => {
  const l = liste([jeu(1, 'Vague', [s('PC', '2027-06-01', 'mois')])]);
  for (const jour of ['2027-05-02', '2027-05-25', '2027-06-01']) assert.equal(aAnnoncer(l, SANS, {}, cron(jour)).evenements.length, 0);
});

test('deux consoles qui sortent le même jour donnent une seule carte (anti-bruit)', () => {
  const l = liste([jeu(1, 'Alpha', [s('PC', '2027-06-30'), s('Switch 2', '2027-06-30'), s('Xbox Series', '2027-07-15')])]);
  const r = aAnnoncer(l, SANS, {}, cron('2027-06-23'));
  assert.equal(r.evenements.length, 1);
  assert.deepEqual(r.evenements[0].cles.sort(), ['PC', 'Switch 2']);
});

test('seules les machines cochées comptent ; un jeu hors machines ou RAWG est ignoré', () => {
  const l = liste([jeu(1, 'PS5 seul', [s('PS5', '2027-06-30')]), jeu(2, 'Hors', [s('PC', '2027-06-30')], { horsMachines: true }), jeu(3, 'Rawg', [s('PC', '2027-06-30')], { source: 'rawg' })]);
  assert.equal(aAnnoncer(l, SANS, {}, cron('2027-06-23')).evenements.length, 0);
});

test('un report, une avancée et le retour à une date vague sont annoncés, une seule fois', () => {
  const avant = aAnnoncer(liste([jeu(1, 'Alpha', [s('PC', '2027-08-01')])]), SANS, {}, cron('2027-06-01')).etatSuivant;
  assert.equal(aAnnoncer(liste([jeu(1, 'Alpha', [s('PC', '2027-08-01')])]), SANS, avant, cron('2027-06-02')).evenements.length, 0, 'rien n\'a bougé');
  const frais = (sorties) => new Map([[1, jeu(1, 'Alpha', sorties)]]);
  const report = aAnnoncer(liste([jeu(1, 'Alpha', [s('PC', '2027-08-01')])]), frais([s('PC', '2027-09-15')]), avant, cron('2027-06-02'));
  assert.equal(report.evenements[0].type, 'report');
  assert.equal(report.evenements[0].ancienne, '2027-08-01');
  assert.equal(aAnnoncer(liste([jeu(1, 'Alpha', [s('PC', '2027-08-01')])]), frais([s('PC', '2027-09-15')]), report.etatSuivant, cron('2027-06-03')).evenements.length, 0);
  assert.equal(aAnnoncer(liste([jeu(1, 'Alpha', [])]), frais([s('PC', '2027-07-01')]), avant, cron('2027-06-02')).evenements[0].type, 'avance');
  const vague = aAnnoncer(liste([jeu(1, 'Alpha', [])]), frais([s('PC', '2027-08-01', 'mois')]), avant, cron('2027-06-02'));
  assert.equal(vague.evenements[0].type, 'vague');
});

test('une date qui passe de vague à exacte n\'est pas un report, et la première lecture ne crie rien', () => {
  const avant = aAnnoncer(liste([jeu(1, 'A', [s('PC', '2027-08-01', 'mois')])]), SANS, {}, cron('2027-06-01')).etatSuivant;
  assert.equal(aAnnoncer(liste([jeu(1, 'A', [])]), new Map([[1, jeu(1, 'A', [s('PC', '2027-08-20')])]]), avant, cron('2027-06-02')).evenements.length, 0);
});

test('le dimanche, « Cette semaine » s\'ajoute au même message ; les autres jours, non', () => {
  const l = liste([jeu(1, 'Alpha', [s('PC', '2027-06-09')]), jeu(2, 'Bravo', [s('Switch 2', '2027-06-14')]), jeu(3, 'Loin', [s('PC', '2027-09-01')])]);
  const dimanche = aAnnoncer(l, SANS, {}, cron('2027-06-06')); // 06/06/2027 est un dimanche
  assert.deepEqual(dimanche.semaine.map((x) => x.jeu.titre), ['Alpha']);
  const m = message(dimanche, { maintenantMs: cron('2027-06-06') });
  assert.equal(m.embeds.some((e) => e.title === 'Cette semaine'), true);
  assert.equal(aAnnoncer(l, SANS, {}, cron('2027-06-07')).semaine.length, 0, 'le lundi : pas de section');
});

test('le message : une carte par événement, barre au palier, carré de console, balise de temps, rien en cas d\'oubli de mentions', () => {
  const l = liste([jeu(1, 'Alpha', [s('PC', '2027-06-30'), s('Switch 2', '2027-06-30')])]);
  const m = message(aAnnoncer(l, SANS, {}, cron('2027-06-29')), { maintenantMs: cron('2027-06-29') });
  assert.equal(m.embeds.length, 1);
  assert.match(m.embeds[0].title, /^Demain · Alpha$/);
  assert.match(m.embeds[0].description, /⬛ PC/);
  assert.match(m.embeds[0].description, /🟥 Switch 2/);
  assert.match(m.embeds[0].description, new RegExp(`<t:${minuitParis('2027-06-30') / 1000}:R>`));
  assert.equal(m.embeds[0].color, COULEURS.rose);
  assert.deepEqual(m.allowed_mentions, { parse: [] });
  assert.match(m.content, /^Game_Timer · /);
});

test('palier de couleur : rose sous 24 h, orange sous 7 jours, jaune sous 30 jours, sinon bleu', () => {
  assert.equal(couleurPalier(0), COULEURS.rose);
  assert.equal(couleurPalier(1), COULEURS.rose);
  assert.equal(couleurPalier(7), COULEURS.orange);
  assert.equal(couleurPalier(8), COULEURS.jaune);
  assert.equal(couleurPalier(30), COULEURS.jaune);
  assert.equal(couleurPalier(31), COULEURS.bleu);
});

test('les limites de Discord sont respectées même avec des dizaines de jeux et des titres démesurés', () => {
  const jeux = Array.from({ length: 40 }, (_, i) => jeu(i + 1, `Titre ${'très long '.repeat(60)} ${i}`, [s('PC', '2027-06-30')]));
  const m = message(aAnnoncer(liste(jeux), SANS, {}, cron('2027-06-23')), { maintenantMs: cron('2027-06-23') });
  assert.ok(m.embeds.length <= LIMITES.embeds, `${m.embeds.length} cartes`);
  assert.ok(m.content.length <= LIMITES.contenu);
  for (const e of m.embeds) { assert.ok(e.title.length <= LIMITES.titre); assert.ok(e.description.length <= LIMITES.description); }
  assert.ok(m.embeds.reduce((n, e) => n + e.title.length + e.description.length, 0) <= LIMITES.total);
  assert.match(m.embeds.at(-1).title, /^… et /);
});

test('l\'état oublie les annonces vieilles de plus de 90 jours', () => {
  const l = liste([jeu(1, 'A', [s('PC', '2027-06-30')])]);
  const r = aAnnoncer(l, SANS, { dates: {}, annonces: { vieille: '2027-01-01', recente: '2027-06-01' } }, cron('2027-06-23'));
  assert.equal('vieille' in r.etatSuivant.annonces, false);
  assert.equal('recente' in r.etatSuivant.annonces, true);
});

test('le message d\'essai est marqué TEST, ne touche à aucun état et dit quand il n\'y a rien à montrer', () => {
  const l = liste([jeu(1, 'Alpha', [s('PC', '2027-06-30')]), jeu(2, 'Bravo', [s('Switch 2', '2027-08-12')])]);
  const m = messageEssai(l, cron('2027-06-01'));
  assert.match(m.content, /^\*\*TEST\*\*/);
  assert.equal(m.embeds.length, 2);
  assert.match(m.embeds[0].title, /^Dans 29 jours · Alpha$/);
  const vide = messageEssai(liste([]), cron('2027-06-01'));
  assert.equal(vide.embeds.length, 0);
  assert.match(vide.content, /Aucune sortie exacte/);
});

test('l\'URL du webhook est masquée dans tout texte', () => {
  const url = 'https://discord.com/api/webhooks/123456789/AbCdEf-secret_token';
  assert.equal(masquerUrl(`échec sur ${url} (400)`).includes('secret_token'), false);
  assert.match(masquerUrl(`POST ${url}`), /\[masquée\]/);
  assert.equal(masquerUrl('rien à masquer'), 'rien à masquer');
});

// Valeurs écrites en dur : un test qui relit COULEURS ne verrait pas une couleur changée.
test('couleurs de palier : valeurs exactes de la spec', () => {
  assert.deepEqual(COULEURS, { rose: 0xf87db7, orange: 0xf59e0b, jaune: 0xeab308, bleu: 0x3380ff });
});

// Jeux ajoutés à la main (source « manuel ») ou dont les dates ont été corrigées à la main (« modifie ») : figés, le cron ne les relit
// pas chez IGDB mais annonce quand même leurs jalons d'après les dates gardées.
const manuel = (id, titre, sorties, extra = {}) => jeu(id, titre, sorties, { source: 'manuel', ...extra });

test('un jeu manuel reçoit ses jalons, mais jamais de « report » (rien à relire chez IGDB)', () => {
  const l = liste([manuel(5, 'Maison', [s('PC', '2027-06-30')])]);
  const r = aAnnoncer(l, SANS, {}, cron('2027-06-23'));
  assert.equal(r.evenements.length, 1);
  assert.deepEqual([r.evenements[0].type, r.evenements[0].jalon, r.evenements[0].jeu.titre], ['jalon', 7, 'Maison']);
  const apres = aAnnoncer(l, SANS, r.etatSuivant, cron('2027-06-23'));
  assert.equal(apres.evenements.length, 0, 'une seule fois');
  // Antoni change la date à la main : l'état gardé porte l'ancienne date, ce n'est pas un report à annoncer.
  const corrige = liste([manuel(5, 'Maison', [s('PC', '2027-07-30')])]);
  assert.equal(aAnnoncer(corrige, SANS, r.etatSuivant, cron('2027-06-24')).evenements.length, 0);
});

test('un jeu IGDB aux dates corrigées à la main garde ses dates : la relecture IGDB est ignorée, aucun report', () => {
  const corrige = jeu(7, 'Corrigé', [s('PC', '2027-06-30')], { modifie: true });
  const frais = new Map([[7, jeu(7, 'Corrigé', [s('PC', '2027-09-01')])]]);
  const r = aAnnoncer(liste([corrige]), frais, { dates: { 'igdb:7|PC': '2027-06-15|jour' } }, cron('2027-06-23'));
  assert.deepEqual(r.evenements.map((e) => [e.type, e.jalon, e.date]), [['jalon', 7, '2027-06-30']], 'jalon d\'après la date gardée, pas de report vers septembre');
  const normal = jeu(7, 'Normal', [s('PC', '2027-06-30')]);
  const vu = aAnnoncer(liste([normal]), frais, { dates: { 'igdb:7|PC': '2027-06-30|jour' } }, cron('2027-06-23'));
  assert.equal(vu.evenements[0].type, 'report', 'sans le drapeau, la relecture compte toujours');
});

test('le message d\'essai montre aussi les jeux manuels ; un jeu RAWG reste ignoré', () => {
  const l = liste([manuel(5, 'Maison', [s('PC', '2027-06-30')]), jeu(8, 'Rawg', [s('PC', '2027-06-29')], { source: 'rawg' })]);
  const m = messageEssai(l, cron('2027-06-20'));
  assert.match(JSON.stringify(m), /Maison/);
  assert.doesNotMatch(JSON.stringify(m), /Rawg/);
});

test('console prévue : le message ne suit que la date de la console choisie', () => {
  const j = jeu(1, 'Alpha', [s('PC', '2027-06-30'), s('Xbox Series', '2027-08-15')], { consolePrevue: 'Xbox Series' });
  const l = liste([j]);
  assert.equal(aAnnoncer(l, SANS, {}, cron('2027-06-23')).evenements.length, 0, 'J-7 de la PC : pas la console choisie');
  const r = aAnnoncer(l, SANS, {}, cron('2027-08-08'));
  assert.equal(r.evenements.length, 1, 'J-7 de la Xbox');
  assert.deepEqual(r.evenements[0].cles, ['Xbox Series']);
});

test('un titre piégé ne prend aucune mise en forme Discord, ni en carte ni dans « Cette semaine »', () => {
  const piege = '**Gras** [clic](https://evil.example)';
  const attendu = '\\*\\*Gras\\*\\* \\[clic\\](https://evil.example)';
  assert.equal(echapper(piege), attendu);
  const l = liste([jeu(1, piege, [s('PC', '2027-06-28')])]);
  const m = message(aAnnoncer(l, SANS, {}, cron('2027-06-27')), { maintenantMs: cron('2027-06-27') }); // un dimanche, J-1
  assert.equal(m.embeds.length, 2);
  assert.ok(m.embeds[0].title.includes(attendu));
  assert.ok(m.embeds[1].description.includes(attendu));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doitActualiser, DELAI_AUTO_MS, lireActualisation, ecrireActualisation, CLE_ACTUALISE, fusionnerDates, reprendreIgdb, resumeMaj, detailReport, signeReport, jourCourtParis } from './actualiser.js';

// Horloge fixée : décembre 2026, donc les dates de 2027 portent leur année sur deux chiffres.
const MAINTENANT = Date.parse('2026-12-20T10:00:00Z');

const s = (plateforme, date, precision = 'jour', region = 'europe') => ({ plateforme, date, precision, region });
const jeu = (igdbId, titre, sorties, extra = {}) => ({ igdbId, titre, jaquette: '', source: 'igdb', ajouteLe: '2026-12-01T00:00:00.000Z', horsMachines: false, sorties, ...extra });
const frais = (...jeux) => new Map(jeux.map((j) => [j.igdbId, j]));
const MACHINES = ['Switch 2', 'PC'];
const OPT = { machines: MACHINES, jour: '2026-12-14' };

test('l\'actualisation automatique : jamais faite, vieille de 6 h, ou datée du futur', () => {
  const ms = Date.UTC(2026, 11, 14, 12);
  assert.equal(doitActualiser(0, ms), true);
  assert.equal(doitActualiser(ms - DELAI_AUTO_MS + 1, ms), false);
  assert.equal(doitActualiser(ms - DELAI_AUTO_MS, ms), true);
  assert.equal(doitActualiser(ms + 60_000, ms), true); // horloge déréglée : une valeur du futur n'empêche pas de relire
});

test('la date de dernière actualisation est une entrée non fiable', () => {
  const memoire = new Map();
  const stockage = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, v) };
  assert.equal(lireActualisation(stockage), 0);
  assert.deepEqual(ecrireActualisation(1_800_000_000_000, stockage), { ok: true });
  assert.equal(lireActualisation(stockage), 1_800_000_000_000);
  for (const abime of ['abc', '-5', '1.5', '', 'NaN', '1e400']) { memoire.set(CLE_ACTUALISE, abime); assert.equal(lireActualisation(stockage), 0, abime); }
  assert.equal(ecrireActualisation(5, { setItem() { throw new Error('plein'); } }).ok, false);
  assert.equal(lireActualisation({ getItem() { throw new Error('bloqué'); } }), 0);
});

test('un report est repéré, daté, et la liste est mise à jour', () => {
  const avant = jeu(1, 'Tomb Raider', [s('PC', '2027-02-12')]);
  const r = fusionnerDates([avant], frais(jeu(1, 'Tomb Raider', [s('PC', '2027-03-05')])), OPT);
  assert.equal(r.change, true);
  assert.deepEqual(r.jeux[0].sorties, [s('PC', '2027-03-05')]);
  assert.deepEqual(r.jeux[0].report, { plateforme: 'PC', region: 'europe', de: { date: '2027-02-12', precision: 'jour' }, vers: { date: '2027-03-05', precision: 'jour' }, le: '2026-12-14' });
  assert.equal(r.compte.report, 1);
  assert.equal(r.details[0].type, 'report');
});

test('une avance, et une date qui redevient vague', () => {
  const r = fusionnerDates([jeu(1, 'A', [s('PC', '2027-05-10')]), jeu(2, 'B', [s('PC', '2027-06-10')])], frais(jeu(1, 'A', [s('PC', '2027-04-02')]), jeu(2, 'B', [s('PC', '2027-06-01', 'mois')])), OPT);
  assert.equal(r.compte.avance, 1);
  assert.equal(r.compte.vague, 1);
  assert.equal(r.jeux[1].report.vers.precision, 'mois');
});

test('l\'année qui devient un jour exact est une date précisée, pas un report', () => {
  const r = fusionnerDates([jeu(1, 'A', [s('PC', '2027-01-01', 'annee')])], frais(jeu(1, 'A', [s('PC', '2027-09-14')])), OPT);
  assert.equal(r.compte.precisee, 1);
  assert.equal(r.compte.report, 0);
  assert.equal(r.jeux[0].report, undefined);
  assert.deepEqual(r.jeux[0].sorties, [s('PC', '2027-09-14')]);
});

test('rien ne change : la liste rendue est la même, sans écriture à faire', () => {
  const avant = [jeu(1, 'A', [s('PC', '2027-02-12'), s('Switch 2', '2027-02-12')])];
  const r = fusionnerDates(avant, frais(jeu(1, 'A', [s('Switch 2', '2027-02-12'), s('PC', '2027-02-12')])), OPT);
  assert.equal(r.change, false);
  assert.equal(r.jeux, avant);
  assert.equal(r.relus, 1);
});

test('un jeu figé n\'est jamais écrasé, mais l\'écart est compté', () => {
  const fige = jeu(1, 'A', [s('PC', '2027-02-12')], { modifie: true });
  const r = fusionnerDates([fige], frais(jeu(1, 'A', [s('PC', '2027-03-05')])), OPT);
  assert.equal(r.change, false);
  assert.equal(r.jeux[0], fige);
  assert.equal(r.verrouilles, 1);
});

test('un jeu manuel ou RAWG n\'est pas relu', () => {
  const manuel = jeu(10, 'M', [s('PC', '2027-02-12')], { source: 'manuel' });
  const r = fusionnerDates([manuel], frais(jeu(10, 'M', [s('PC', '2030-01-01')])), OPT);
  assert.equal(r.change, false);
  assert.equal(r.relus, 0);
});

test('une réponse d\'IGDB sans aucune sortie n\'efface pas les dates', () => {
  const avant = [jeu(1, 'A', [s('PC', '2027-02-12')])];
  const r = fusionnerDates(avant, frais(jeu(1, 'A', [])), OPT);
  assert.equal(r.change, false);
  assert.equal(r.jeux, avant);
});

test('une entrée qui échoue à la validation laisse le jeu intact', () => {
  const avant = [jeu(1, 'A', [s('PC', '2027-02-12')])];
  const r = fusionnerDates(avant, frais(jeu(1, 'A', [s('PC', '2027-02-30')])), OPT); // le 30 février n'existe pas
  assert.equal(r.change, false);
  assert.equal(r.jeux[0], avant[0]);
});

test('le titre, la fiche et la jaquette choisies ne bougent pas', () => {
  const avant = jeu(1, 'Mon titre', [s('PC', '2027-02-12')], { jaquetteUrl: 'https://exemple.test/a.jpg', fiche: { description: 'Texte', developpeurs: [], editeurs: [], modes: [], serie: '', source: { nom: 'wikipedia', titre: 'X' } } });
  const r = fusionnerDates([avant], frais(jeu(1, 'Titre IGDB', [s('PC', '2027-03-05')])), OPT);
  assert.equal(r.jeux[0].titre, 'Mon titre');
  assert.equal(r.jeux[0].jaquetteUrl, 'https://exemple.test/a.jpg');
  assert.equal(r.jeux[0].fiche.description, 'Texte');
});

test('« hors de tes machines » est recalculé avec les nouvelles dates', () => {
  const r = fusionnerDates([jeu(1, 'A', [s('PS5', '2027-02-12')], { horsMachines: true })], frais(jeu(1, 'A', [s('PS5', '2027-02-12'), s('PC', '2027-02-12')])), OPT);
  assert.equal(r.jeux[0].horsMachines, false);
  assert.equal(r.compte.autre, 1);
});

test('« Reprendre les dates d\'IGDB » défige le jeu et reprend ses dates', () => {
  const fige = jeu(1, 'A', [s('PC', '2027-02-12')], { modifie: true });
  const r = reprendreIgdb(fige, jeu(1, 'A', [s('PC', '2027-03-05')]), OPT);
  assert.equal(r.ok, true);
  assert.equal(r.jeu.modifie, undefined);
  assert.deepEqual(r.jeu.sorties, [s('PC', '2027-03-05')]);
  assert.equal(r.jeu.report.vers.date, '2027-03-05');
  assert.equal(reprendreIgdb(fige, jeu(1, 'A', [s('PC', '2027-02-30')]), OPT).ok, false);
  assert.equal(reprendreIgdb(fige, jeu(1, 'A', []), OPT).ok, false);
});

test('le résumé dit ce qui a changé, avec le détail des trois premiers', () => {
  const avant = [jeu(1, 'Tomb Raider', [s('PC', '2027-02-12')]), jeu(2, 'B', [s('PC', '2027-05-10')]), jeu(3, 'C', [s('PC', '2027-06-01')], { modifie: true })];
  const r = fusionnerDates(avant, frais(jeu(1, 'Tomb Raider', [s('PC', '2027-03-05')]), jeu(2, 'B', [s('PC', '2027-04-02')]), jeu(3, 'C', [s('PC', '2027-07-01')])), OPT);
  const lignes = resumeMaj(r, MAINTENANT);
  assert.equal(lignes[0], 'Dates mises à jour : 1 report, 1 avance.');
  assert.ok(lignes.includes('Tomb Raider : 12/02/27 → 05/03/27'));
  assert.ok(lignes.some((l) => /1 jeu figé : autre date chez IGDB, voir la fiche/.test(l)));
  assert.deepEqual(resumeMaj({ compte: { report: 0, avance: 0, vague: 0, precisee: 0, autre: 0 }, details: [], verrouilles: 0, relus: 3 }), ['Dates à jour : 3 jeux relus.']);
  assert.deepEqual(resumeMaj({ compte: { report: 0, avance: 0, vague: 0, precisee: 0, autre: 0 }, details: [], verrouilles: 0, relus: 1 }), ['Dates à jour : 1 jeu relu.']);
});

test('la fiche dit le dernier changement de date, tant qu\'il décrit la date actuelle', () => {
  const r = fusionnerDates([jeu(1, 'A', [s('PC', '2027-02-12')])], frais(jeu(1, 'A', [s('PC', '2027-03-05')])), OPT);
  const j = r.jeux[0];
  assert.deepEqual(detailReport(j, MAINTENANT), { sorte: 'report', titre: 'Reporté de 21 jours', detail: '12/02/27 → 05/03/27 (PC), constaté le 14/12' });
  assert.equal(detailReport({ ...j, sorties: [s('PC', '2027-04-01')] }, MAINTENANT), null); // dates corrigées à la main depuis : le report est périmé
  assert.equal(detailReport(jeu(1, 'A', [s('PC', '2027-02-12')]), MAINTENANT), null);
  const avance = fusionnerDates([jeu(1, 'A', [s('PC', '2027-03-05')])], frais(jeu(1, 'A', [s('PC', '2027-02-12')])), OPT).jeux[0];
  assert.deepEqual(detailReport(avance, MAINTENANT), { sorte: 'avance', titre: 'Avancé de 21 jours', detail: '05/03/27 → 12/02/27 (PC), constaté le 14/12' });
  const vague = fusionnerDates([jeu(1, 'A', [s('PC', '2027-03-05')])], frais(jeu(1, 'A', [s('PC', '2027-03-01', 'mois')])), OPT).jeux[0];
  assert.deepEqual(detailReport(vague, MAINTENANT), { sorte: 'vague', titre: 'Date redevenue vague', detail: 'Mars 2027 · elle était le 05/03/27 (PC), constaté le 14/12' });
  const unJour = fusionnerDates([jeu(1, 'A', [s('PC', '2027-03-05')])], frais(jeu(1, 'A', [s('PC', '2027-03-06')])), OPT).jeux[0];
  assert.equal(detailReport(unJour, MAINTENANT).titre, 'Reporté de 1 jour');
});

// Ligne telle que `lignesJeu` la donne à une carte : les consoles qui partagent la date retenue.
const ligne = (cles, date, precision = 'jour') => ({ cles, date, precision, regionEcrite: '', source: 'igdb' });

test('le signe des cartes : report, avance, date vague, seulement sur la console qui a changé', () => {
  const deux = fusionnerDates([jeu(1, 'A', [s('PC', '2027-02-12'), s('Switch 2', '2027-02-12')])], frais(jeu(1, 'A', [s('PC', '2027-03-05'), s('Switch 2', '2027-02-12')])), OPT).jeux[0];
  const pc = ligne(['PC'], '2027-03-05');
  assert.deepEqual(signeReport(deux, pc, MAINTENANT), { sorte: 'report', jours: 21, libelle: 'REPORTÉ +21 j', court: '+21 j', de: { date: '2027-02-12', precision: 'jour' } });
  assert.equal(signeReport(deux, ligne(['Switch 2'], '2027-02-12'), MAINTENANT), null); // la Switch 2 n'a pas bougé : pas de signe sur sa carte
  assert.equal(signeReport(deux, ligne(['PC'], '2027-04-01'), MAINTENANT), null); // la ligne ne montre plus la date reportée (autre région, correction)
  assert.equal(signeReport(deux, null, MAINTENANT), null);
  assert.equal(signeReport(jeu(1, 'A', [s('PC', '2027-02-12')]), ligne(['PC'], '2027-02-12'), MAINTENANT), null);
  assert.equal(signeReport({ ...deux, sorties: [s('PC', '2027-04-01')] }, ligne(['PC'], '2027-04-01'), MAINTENANT), null); // report périmé
  const avance = fusionnerDates([jeu(1, 'A', [s('PC', '2027-03-05')])], frais(jeu(1, 'A', [s('PC', '2027-02-12')])), OPT).jeux[0];
  assert.deepEqual(signeReport(avance, ligne(['PC'], '2027-02-12'), MAINTENANT), { sorte: 'avance', jours: 21, libelle: 'AVANCÉ −21 j', court: '−21 j', de: { date: '2027-03-05', precision: 'jour' } });
  const vague = fusionnerDates([jeu(1, 'A', [s('PC', '2027-03-05')])], frais(jeu(1, 'A', [s('PC', '2027-03-01', 'mois')])), OPT).jeux[0];
  assert.deepEqual(signeReport(vague, ligne(['PC'], '2027-03-01', 'mois'), MAINTENANT), { sorte: 'vague', jours: null, libelle: 'DATE VAGUE', court: 'vague', de: { date: '2027-03-05', precision: 'jour' } });
});

test('le signe quitte les cartes 30 jours après le constat, jamais la fiche', () => {
  const j = fusionnerDates([jeu(1, 'A', [s('PC', '2027-02-12')])], frais(jeu(1, 'A', [s('PC', '2027-03-05')])), OPT).jeux[0]; // constaté le 14/12/2026
  const l = ligne(['PC'], '2027-03-05');
  assert.ok(signeReport(j, l, Date.parse('2027-01-13T10:00:00Z'))); // 30 jours plus tard : encore là
  assert.equal(signeReport(j, l, Date.parse('2027-01-14T10:00:00Z')), null); // le 31e jour : parti
  assert.ok(signeReport(j, l, Date.parse('2027-02-01T10:00:00Z'), { duree: Infinity })); // la fiche n'a pas de limite
  assert.ok(detailReport(j, Date.parse('2027-02-01T10:00:00Z')));
});

test('jourCourtParis : jour/mois de Paris sur deux chiffres, l\'année seulement si ce n\'est pas l\'année en cours', () => {
  assert.equal(jourCourtParis(Date.parse('2026-12-04T10:00:00Z'), MAINTENANT), '04/12');
  assert.equal(jourCourtParis(Date.parse('2025-12-30T10:00:00Z'), MAINTENANT), '30/12/25');
  // 23 h 30 à Paris le 28/03/2027 : c'est encore le 28, même si l'UTC est déjà passé minuit ailleurs ; et à 0 h 30 le 29, le 29.
  assert.equal(jourCourtParis(Date.parse('2027-03-28T21:30:00Z'), Date.parse('2027-04-01T10:00:00Z')), '28/03');
  assert.equal(jourCourtParis(Date.parse('2027-03-28T22:30:00Z'), Date.parse('2027-04-01T10:00:00Z')), '29/03');
  // Minuit du nouvel an : à 0 h 30 à Paris le 1er janvier c'est déjà « 01/01 » alors que l'UTC est encore le 31/12.
  assert.equal(jourCourtParis(Date.parse('2026-12-31T23:30:00Z'), Date.parse('2027-01-10T10:00:00Z')), '01/01');
});

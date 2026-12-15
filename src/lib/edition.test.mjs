import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brouillonVide, brouillonDepuisJeu, validerEdition, nouveauJeuManuel, ligneVide, brouillonModifie, ONGLETS_EDITION, ongletDeErreur, ongletsEnErreur, premierOngletEnErreur } from './edition.js';
import { texteDate } from './dates.js';
import { validerEntree } from './liste.js';

const ligne = (extra) => ({ ...ligneVide('PC'), ...extra });
const brouillon = (sorties, extra = {}) => ({ titre: 'Maison', jaquette: '', sorties, ...extra });

test('le brouillon vide commence par la première console cochée et un jour à remplir', () => {
  assert.deepEqual(brouillonVide(['Switch 2', 'PC']).sorties.map((l) => [l.plateforme, l.precision]), [['Switch 2', 'jour']]);
  assert.equal(brouillonVide([], 'Zelda').titre, 'Zelda');
  assert.equal(brouillonVide([]).sorties[0].plateforme, 'PC');
});

test('chaque précision donne la bonne date : jour, mois, trimestre et année au premier jour de la période, à annoncer sans date', () => {
  const r = validerEdition(brouillon([
    ligne({ plateforme: 'PC', precision: 'jour', jour: '2027-03-12' }),
    ligne({ plateforme: 'Switch 2', precision: 'mois', mois: '2027-07' }),
    ligne({ plateforme: 'Xbox Series', precision: 'trimestre', trimestre: '3', annee: '2027' }),
    ligne({ plateforme: 'PS5', precision: 'annee', annee: '2028' }),
    ligne({ plateforme: 'PS4', precision: 'tbd' }),
  ]));
  assert.deepEqual(r.valeurs.sorties.map((s) => [s.plateforme, s.date, s.precision]), [['PC', '2027-03-12', 'jour'], ['Switch 2', '2027-07-01', 'mois'], ['Xbox Series', '2027-07-01', 'trimestre'], ['PS5', '2028-01-01', 'annee'], ['PS4', null, 'tbd']]);
  assert.deepEqual(r.valeurs.sorties.map(texteDate), ['12 mars 2027', 'Juillet 2027', 'T3 2027', '2028', 'TBD'], 'texteDate relit chaque date comme on l\'a saisie');
  assert.equal(brouillonDepuisJeu({ titre: 'x', source: 'manuel', jaquette: '', sorties: r.valeurs.sorties }).sorties[2].trimestre, '3');
});

test('chaque règle a son message d\'une phrase : titre, jour impossible, mois, année hors bornes, doublon, aucune sortie', () => {
  const e = (b, o) => validerEdition(b, o).erreurs;
  assert.match(e(brouillon([ligne({ jour: '2027-03-12' })], { titre: '   ' })).titre, /titre/);
  assert.match(e(brouillon([ligne({ jour: '2027-03-12' })], { titre: 'x'.repeat(201) })).titre, /trop long/);
  assert.match(e(brouillon([ligne({ jour: '2027-02-30' })]))['sortie-0'], /jour du calendrier/);
  assert.match(e(brouillon([ligne({ jour: '' })]))['sortie-0'], /jour du calendrier/);
  assert.match(e(brouillon([ligne({ precision: 'mois', mois: '2027-13' })]))['sortie-0'], /mois/);
  assert.match(e(brouillon([ligne({ precision: 'annee', annee: '1899' })]))['sortie-0'], /entre 1990 et 2100/);
  assert.match(e(brouillon([ligne({ precision: 'annee', annee: '2101' })]))['sortie-0'], /entre 1990 et 2100/);
  assert.match(e(brouillon([ligne({ precision: 'trimestre', trimestre: '5', annee: '2027' })]))['sortie-0'], /Trimestre et année/);
  assert.match(e(brouillon([ligne({ precision: 'inconnue' })]))['sortie-0'], /précision/);
  assert.match(e(brouillon([]) ).sorties, /au moins une console/);
  const doublon = e(brouillon([ligne({ jour: '2027-03-12' }), ligne({ jour: '2027-04-01' })]));
  assert.equal(doublon['sortie-0'], undefined);
  assert.match(doublon['sortie-1'], /déjà une date/);
  assert.equal(validerEdition(brouillon([ligne({ jour: '2027-03-12' }), ligne({ jour: '2027-04-01', region: 'monde' })])).valeurs.sorties.length, 2, 'même console dans deux régions : permis (c\'est le cas d\'IGDB)');
  assert.equal(validerEdition(brouillon([ligne({ jour: '2027-03-12' })])).valeurs.titre, 'Maison');
});

test('la jaquette : adresse https propre, vide permise pour tous les jeux ; rien n\'est rendu tant qu\'il reste une erreur', () => {
  const b = (jaquette) => brouillon([ligne({ jour: '2027-03-12' })], { jaquette });
  assert.match(validerEdition(b('http://x.test/a.png')).erreurs.jaquette, /https/);
  assert.match(validerEdition(b('https://x.test/a b.png')).erreurs.jaquette, /espace/);
  assert.equal(validerEdition(b('  https://x.test/a.png ')).valeurs.jaquette, 'https://x.test/a.png');
  assert.equal(validerEdition(b('')).valeurs.jaquette, '');
  assert.equal(validerEdition(brouillon([ligne({ jour: 'x' })])).valeurs, undefined);
});

test('la fiche : listes saisies en une ligne, bornes avec un message d\'une phrase, vide = pas de fiche, source gardée', () => {
  const b = (extra) => brouillon([ligne({ jour: '2027-03-12' })], extra);
  assert.equal(validerEdition(b({})).valeurs.fiche, null, 'rien de saisi : pas de fiche');
  const v = validerEdition(b({ description: 'Un jeu.', developpeurs: 'Capcom, Nintendo ; Capcom', editeurs: '', modes: 'solo', serie: ' Zelda ', ficheSource: { nom: 'wikipedia', titre: 'Zelda' } })).valeurs.fiche;
  assert.deepEqual(v, { description: 'Un jeu.', developpeurs: ['Capcom', 'Nintendo'], editeurs: [], modes: ['solo'], serie: 'Zelda', source: { nom: 'wikipedia', titre: 'Zelda' } });
  assert.equal(validerEdition(b({ ficheSource: { nom: 'wikipedia', titre: 'Zelda' } })).valeurs.fiche, null, 'une source seule ne fait pas une fiche');
  assert.match(validerEdition(b({ description: 'x'.repeat(2001) })).erreurs.description, /2000 caractères/);
  assert.match(validerEdition(b({ serie: 'x'.repeat(81) })).erreurs.serie, /80 caractères/);
  assert.match(validerEdition(b({ developpeurs: Array.from({ length: 11 }, (_, i) => `d${i}`).join(', ') })).erreurs.developpeurs, /10 éléments au plus/);
  assert.match(validerEdition(b({ modes: 'x'.repeat(81) })).erreurs.modes, /80 caractères chacun/);
  assert.equal(validerEdition(b({ editeurs: Array.from({ length: 10 }, (_, i) => `e${i}`).join(', ') })).erreurs.editeurs, undefined, 'dix éléments : permis');
});

test('le brouillon relit la fiche et l\'image choisie : jaquetteUrl pour un jeu IGDB, jaquette pour un jeu manuel', () => {
  const sorties = [{ plateforme: 'PC', date: '2027-03-12', precision: 'jour', region: 'europe' }];
  const fiche = { description: 'Un jeu.', developpeurs: ['A', 'B'], editeurs: [], modes: ['solo'], serie: 'S', source: { nom: 'rawg', titre: 'Un jeu' } };
  const b = brouillonDepuisJeu({ titre: 'Alpha', source: 'igdb', jaquette: 'co4jni', jaquetteUrl: 'https://x.test/c.jpg', fiche, sorties });
  assert.equal(b.jaquette, 'https://x.test/c.jpg');
  assert.equal(b.developpeurs, 'A, B');
  assert.deepEqual(b.ficheSource, { nom: 'rawg', titre: 'Un jeu' });
  assert.deepEqual(validerEdition(b).valeurs.fiche, fiche, 'aller-retour sans perte');
  assert.equal(brouillonDepuisJeu({ titre: 'M', source: 'manuel', jaquette: 'https://x.test/m.jpg', sorties }).jaquette, 'https://x.test/m.jpg');
  assert.equal(brouillonDepuisJeu({ titre: 'A', source: 'igdb', jaquette: 'co4jni', sorties }).jaquette, '', 'sans image choisie, le champ reste vide');
});

test('le brouillon d\'un jeu enregistré se relit à l\'identique, et le garde-fou ne s\'allume que si quelque chose a changé', () => {
  const jeu = { titre: 'Alpha', source: 'igdb', jaquette: 'co4jni', sorties: [{ plateforme: 'PC', date: '2027-03-12', precision: 'jour', region: 'europe' }, { plateforme: 'PC', date: '2027-04-01', precision: 'mois', region: 'monde' }, { plateforme: 'Switch 2', date: null, precision: 'tbd', region: 'monde' }] };
  const b = brouillonDepuisJeu(jeu);
  assert.equal(b.jaquette, '', 'la jaquette IGDB n\'est pas une adresse : le champ reste vide');
  assert.deepEqual(validerEdition(b).valeurs.sorties, jeu.sorties, 'aller-retour sans perte, régions comprises');
  assert.equal(brouillonModifie(b, brouillonDepuisJeu(jeu)), false);
  assert.equal(brouillonModifie({ ...b, titre: 'Beta' }, brouillonDepuisJeu(jeu)), true);
});

test('un nouveau jeu manuel : source, identifiant unique même à la même milliseconde, accepté par la validation de la liste', () => {
  const valeurs = { titre: 'Maison', jaquette: '', sorties: [{ plateforme: 'PC', date: '2027-03-12', precision: 'jour', region: 'europe' }] };
  const t = Date.parse('2026-12-09T10:00:00Z');
  const a = nouveauJeuManuel(valeurs, [], t);
  const b = nouveauJeuManuel(valeurs, [a], t);
  assert.equal(a.igdbId, t);
  assert.equal(b.igdbId, t + 1);
  assert.deepEqual([a.source, a.ajouteLe], ['manuel', '2026-12-09T10:00:00.000Z']);
  assert.deepEqual(validerEntree(a), a, 'la liste le relit sans rien changer');
  const f = { description: 'Un jeu.', developpeurs: [], editeurs: [], modes: [], serie: '' };
  assert.deepEqual(nouveauJeuManuel({ ...valeurs, fiche: f }, [], t).fiche, f, 'la fiche saisie est gardée');
  assert.equal('fiche' in nouveauJeuManuel({ ...valeurs, fiche: null }, [], t), false, 'sans fiche, la clé n\'existe pas');
  assert.equal(nouveauJeuManuel(valeurs, [{ source: 'igdb', igdbId: t }], t).igdbId, t, 'un identifiant IGDB identique ne gêne pas : la source fait partie de la clé');
});

test('onglets du formulaire : chaque champ en erreur renvoie à son onglet, le premier onglet fautif est ouvert', () => {
  assert.deepEqual(ONGLETS_EDITION.map(([cle]) => cle), ['infos', 'fiche', 'sorties']);
  assert.equal(ongletDeErreur('titre'), 'infos');
  assert.equal(ongletDeErreur('jaquette'), 'infos');
  for (const c of ['description', 'developpeurs', 'editeurs', 'modes', 'serie']) assert.equal(ongletDeErreur(c), 'fiche', c);
  assert.equal(ongletDeErreur('sorties'), 'sorties');
  assert.equal(ongletDeErreur('sortie-0'), 'sorties');
  assert.equal(ongletDeErreur('sortie-12'), 'sorties');
  assert.deepEqual([...ongletsEnErreur({ serie: 'x', 'sortie-1': 'y' })].sort(), ['fiche', 'sorties']);
  assert.equal(premierOngletEnErreur({ 'sortie-1': 'y', serie: 'x' }), 'fiche', 'l\'ordre des onglets décide, pas celui des erreurs');
  assert.equal(premierOngletEnErreur({ titre: 'x', 'sortie-0': 'y' }), 'infos');
  assert.equal(premierOngletEnErreur({}), null);
});


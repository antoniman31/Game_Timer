import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validerFiche, listeDepuisTexte, texteDepuisListe, normTitre, titresWikipedia, meilleurTitre, articleWikipedia, qidWikidata, idsWikidata, infosWikidata, ficheDepuisWikipedia, modesDepuisTags, ficheDepuisRawg, FICHE_LIMITES } from './fiche.js';

test('validerFiche : bornes, doublons, espaces, forme stable, null si vide', () => {
  assert.equal(validerFiche(null), null);
  assert.equal(validerFiche({ description: '   ', developpeurs: [' ', 3, null] }), null, 'rien d\'exploitable : pas de fiche');
  const f = validerFiche({ description: ` Un  jeu\r\n\r\n\r\n\r\nformidable ${'x'.repeat(3000)}`, developpeurs: ['  Capcom ', 'Capcom', 'Nintendo', 7], editeurs: 'pas une liste', modes: Array.from({ length: 30 }, (_, i) => `m${i}`), serie: `S${'y'.repeat(200)}` });
  assert.equal(f.description.length, FICHE_LIMITES.description);
  assert.match(f.description, /^Un jeu\n\nformidable/, 'espaces réduits, lignes vides en série ramenées à une');
  assert.deepEqual(f.developpeurs, ['Capcom', 'Nintendo']);
  assert.deepEqual(f.editeurs, []);
  assert.equal(f.modes.length, FICHE_LIMITES.liste);
  assert.equal(f.serie.length, FICHE_LIMITES.serie);
  assert.deepEqual(Object.keys(f), ['description', 'developpeurs', 'editeurs', 'modes', 'serie']);
  assert.equal(validerFiche({ serie: 'Zelda', source: { nom: 'inconnue', titre: 'x' } }).source, undefined, 'source inconnue ignorée');
  assert.deepEqual(validerFiche({ serie: 'Zelda', source: { nom: 'wikipedia', titre: ' Zelda ' } }).source, { nom: 'wikipedia', titre: 'Zelda' });
  assert.deepEqual(validerFiche({ serie: 'Zelda', source: { nom: 'rawg' } }).source, { nom: 'rawg' });
});

test('listes saisies : virgule, point-virgule, saut de ligne ; aller-retour avec le texte', () => {
  assert.deepEqual(listeDepuisTexte('Capcom, Nintendo ;Sega\n Atlus ,, '), ['Capcom', 'Nintendo', 'Sega', 'Atlus']);
  assert.deepEqual(listeDepuisTexte(undefined), []);
  assert.equal(texteDepuisListe(['a', 'b']), 'a, b');
  assert.equal(texteDepuisListe(undefined), '');
});

test('Wikipédia : le meilleur titre est l\'exact, puis le préfixe, puis le premier ; la page de série ne passe pas devant le jeu', () => {
  const r = titresWikipedia({ query: { search: [{ title: 'Assassin\'s Creed (série)' }, { title: 'Assassin\'s Creed Unity' }, { title: 'Assassin\'s Creed Unity : Dead Kings' }, { title: '' }] } });
  assert.equal(r.length, 3, 'un titre vide est écarté');
  assert.equal(meilleurTitre('Assassin\'s Creed Unity', r).titre, 'Assassin\'s Creed Unity');
  assert.equal(meilleurTitre('ASSASSIN\'S CREED  UNITY', r).titre, 'Assassin\'s Creed Unity', 'casse et espaces ignorés');
  assert.equal(meilleurTitre('Pokémon Épée', [{ titre: 'Zelda' }, { titre: 'Pokemon epee' }]).titre, 'Pokemon epee', 'accents ignorés');
  assert.equal(meilleurTitre('Hollow', [{ titre: 'Chevalier' }, { titre: 'Hollow Knight' }]).titre, 'Hollow Knight', 'le préfixe');
  assert.equal(meilleurTitre('Zzz', r).titre, 'Assassin\'s Creed (série)', 'sinon le premier');
  assert.equal(meilleurTitre('x', []), null);
  assert.deepEqual(titresWikipedia(null), []);
  assert.equal(normTitre('Pokémon : Épée'), 'pokemon epee');
});

test('Wikipédia : l\'article donne titre, extrait et miniature https ; une page absente donne null', () => {
  const rep = { query: { pages: { 123: { pageid: 123, title: 'Hollow Knight', extract: 'Hollow Knight est un jeu.', thumbnail: { source: 'https://upload.wikimedia.org/t.png' }, original: { source: 'https://upload.wikimedia.org/o.png' } } } } };
  assert.deepEqual(articleWikipedia(rep), { titre: 'Hollow Knight', extrait: 'Hollow Knight est un jeu.', image: 'https://upload.wikimedia.org/t.png' });
  assert.equal(articleWikipedia({ query: { pages: { 123: { title: 'X', original: { source: 'https://upload.wikimedia.org/o.png' } } } } }).image, 'https://upload.wikimedia.org/o.png', 'sans miniature, l\'originale');
  assert.equal(articleWikipedia({ query: { pages: { 123: { title: 'X', thumbnail: { source: 'http://upload.wikimedia.org/t.png' } } } } }).image, '', 'http refusé');
  assert.equal(articleWikipedia({ query: { pages: { '-1': { title: 'Introuvable', missing: '' } } } }), null);
  assert.equal(articleWikipedia({}), null);
});

test('Wikidata : l\'identifiant de l\'entité, les propriétés déclarées, puis les libellés (français, anglais, mul) sans jamais écrire un « Q123 »', () => {
  assert.equal(qidWikidata({ query: { pages: { 1: { pageprops: { wikibase_item: 'Q42' } } } } }), 'Q42');
  assert.equal(qidWikidata({ query: { pages: { 1: { pageprops: { wikibase_item: 'pas un qid' } } } } }), '');
  assert.equal(qidWikidata({}), '');
  const snak = (id) => ({ mainsnak: { datavalue: { value: { id } } } });
  const ids = idsWikidata({ entities: { Q1: { claims: { P178: [snak('Q10'), snak('Q11')], P123: [snak('Q12')], P404: [snak('Q13'), { mainsnak: {} }, snak('mauvais')], P179: [snak('Q14')] } } } }, 'Q1');
  assert.deepEqual(ids, { developpeurs: ['Q10', 'Q11'], editeurs: ['Q12'], modes: ['Q13'], serie: ['Q14'] });
  assert.deepEqual(idsWikidata({}, 'Q1'), { developpeurs: [], editeurs: [], modes: [], serie: [] });
  const lib = { entities: { Q10: { labels: { fr: { value: 'Team Cherry' } } }, Q11: { labels: { en: { value: 'Studio B' } } }, Q12: { labels: { mul: { value: 'Nintendo' } } }, Q13: { labels: {} }, Q14: { labels: { fr: { value: 'Hollow' } } } } };
  assert.deepEqual(infosWikidata(ids, lib), { developpeurs: ['Team Cherry', 'Studio B'], editeurs: ['Nintendo'], modes: [], serie: 'Hollow' });
});

test('fiche depuis Wikipédia : extrait + infos, source et titre de l\'article gardés', () => {
  const f = ficheDepuisWikipedia({ titre: 'Hollow Knight', extrait: 'Un jeu.' }, { developpeurs: ['Team Cherry'], editeurs: [], modes: ['solo'], serie: '' });
  assert.deepEqual(f, { description: 'Un jeu.', developpeurs: ['Team Cherry'], editeurs: [], modes: ['solo'], serie: '', source: { nom: 'wikipedia', titre: 'Hollow Knight' } });
  assert.equal(ficheDepuisWikipedia({ titre: 'Vide', extrait: '' }), null, 'rien à garder : pas de fiche');
});

test('RAWG : modes depuis les tags anglais, fiche et image (https seulement) depuis le détail', () => {
  assert.deepEqual(modesDepuisTags(['Singleplayer', 'Single-player']), ['solo']);
  assert.deepEqual(modesDepuisTags(['Single-player', 'Multiplayer', 'Co-op', 'Online Co-Op', 'Atmospheric']), ['solo', 'multijoueur', 'coopératif']);
  assert.deepEqual(modesDepuisTags(null), []);
  const r = ficheDepuisRawg({ name: 'Hollow Knight', description_raw: 'A bug game.', developers: [{ name: 'Team Cherry' }], publishers: [{ name: 'Team Cherry' }, { name: '' }], tags: [{ name: 'Singleplayer' }, { name: 'Single-player' }], background_image: 'https://media.rawg.io/x.jpg' });
  assert.deepEqual(r.fiche, { description: 'A bug game.', developpeurs: ['Team Cherry'], editeurs: ['Team Cherry'], modes: ['solo'], serie: '', source: { nom: 'rawg', titre: 'Hollow Knight' } });
  assert.equal(r.image, 'https://media.rawg.io/x.jpg');
  assert.equal(ficheDepuisRawg({ name: 'X', background_image: 'http://x/y.jpg' }).image, '');
  assert.deepEqual(ficheDepuisRawg(null), { fiche: null, image: '' });
});

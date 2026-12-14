import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urlTrailer } from './trailer.js';

// Le lien du trailer est une simple recherche YouTube : aucune clé, aucune requête de l'appli (l'onglet s'ouvre sur YouTube).
const recherche = (titre) => new URL(urlTrailer(titre)).searchParams.get('search_query');

test('le lien est une recherche YouTube du titre suivi de « official game trailer »', () => {
  const url = new URL(urlTrailer('Alpha Quest'));
  assert.equal(url.origin, 'https://www.youtube.com');
  assert.equal(url.pathname, '/results');
  assert.equal(url.searchParams.get('search_query'), 'Alpha Quest official game trailer');
});

test('le titre est encodé : accents, esperluette, dièse et point d\'interrogation ne cassent pas l\'adresse', () => {
  assert.equal(recherche('Pokémon Légendes : Z-A & #1 ?'), 'Pokémon Légendes : Z-A & #1 ? official game trailer');
  // Un titre qui ressemble à une adresse reste du texte dans la recherche, il ne change pas l'hôte.
  assert.equal(new URL(urlTrailer('https://evil.test/x')).origin, 'https://www.youtube.com');
});

test('espaces superflus réduits, titre trop long coupé, titre vide sans lien', () => {
  assert.equal(recherche('  Alpha   Quest  '), 'Alpha Quest official game trailer');
  assert.equal(recherche('x'.repeat(500)), `${'x'.repeat(200)} official game trailer`);
  assert.equal(urlTrailer(''), '');
  assert.equal(urlTrailer('   '), '');
  assert.equal(urlTrailer(undefined), '');
});

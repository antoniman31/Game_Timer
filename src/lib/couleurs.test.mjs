import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lire = (chemin) => readFileSync(new URL(chemin, import.meta.url), 'utf8')

test('aucune couleur écrite en dur dans la feuille de style hors de la déclaration d\'un jeton', () => {
  const regles = lire('../index.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[;{\s])--[\w-]+:[^;}]*/g, '$1')
  assert.deepEqual(regles.match(/#[0-9a-f]{3,8}\b(?=[^{}]*[;}])|\b(?:rgb|hsl)a?\([^)]*\)/gi) ?? [], [])
})

test('les images des sites tiers partent sans l\'adresse de la page', () => {
  assert.match(lire('../../index.html'), /<meta name="referrer" content="no-referrer" \/>/)
})

test('le carrousel ne glisse pas quand le système demande de réduire les animations', () => {
  const hero = lire('../components/Hero.jsx')
  assert.match(hero, /prefers-reduced-motion: reduce/)
  assert.doesNotMatch(hero, /behavior: 'smooth'/)
})

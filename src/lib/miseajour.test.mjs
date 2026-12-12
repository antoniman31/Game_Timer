import test from 'node:test'
import assert from 'node:assert/strict'
import { fichiersDe, comparerVersions } from './miseajour.js'

const PAGE = (js, css) => `<!doctype html><head>
<script type="module" crossorigin src="/Game_Timer/assets/${js}"></script>
<link rel="stylesheet" crossorigin href="/Game_Timer/assets/${css}"></head><body><div id="racine"></div></body>`

test('fichiersDe : lit les fichiers hachés, triés, sans doublon', () => {
  assert.deepEqual(fichiersDe(PAGE('index-D90BuRUS.js', 'index-CcFBNsob.css')), ['index-CcFBNsob.css', 'index-D90BuRUS.js'])
  assert.deepEqual(fichiersDe(PAGE('a.js', 'a.js')), ['a.js'])
  assert.deepEqual(fichiersDe(''), [])
  assert.deepEqual(fichiersDe(undefined), [])
})

test("fichiersDe : ignore ce qui n'est pas dans assets/ et retire la requête", () => {
  assert.deepEqual(fichiersDe('<link href="/Game_Timer/favicon.svg"><script src="https://tiers.test/x.js"></script>'), [])
  assert.deepEqual(fichiersDe('<script src="/Game_Timer/assets/index-X.js?v=2"></script>'), ['index-X.js'])
})

test('comparerVersions : même page, c\'est à jour', () => {
  const actuels = ['index-D90BuRUS.js', 'index-CcFBNsob.css']
  assert.equal(comparerVersions(actuels, PAGE('index-D90BuRUS.js', 'index-CcFBNsob.css')), 'a-jour')
})

test('comparerVersions : un fichier haché qui change, c\'est une nouvelle version', () => {
  const actuels = ['index-D90BuRUS.js', 'index-CcFBNsob.css']
  assert.equal(comparerVersions(actuels, PAGE('index-NOUVEAU.js', 'index-CcFBNsob.css')), 'nouvelle')
  assert.equal(comparerVersions(actuels, PAGE('index-D90BuRUS.js', 'index-NOUVEAU.css')), 'nouvelle')
})

test('comparerVersions : une réponse sans fichier cité est illisible, jamais « à jour »', () => {
  assert.equal(comparerVersions(['index-D90BuRUS.js'], '<html><body>Connectez-vous au Wi-Fi</body></html>'), 'illisible')
  assert.equal(comparerVersions([], ''), 'illisible')
})

test('comparerVersions : un fichier de plus ou de moins côté déployé, c\'est une nouvelle version', () => {
  const page = '<script src="/Game_Timer/assets/a.js"></script><link href="/Game_Timer/assets/b.css"><script src="/Game_Timer/assets/c.js"></script>'
  assert.equal(comparerVersions(['a.js', 'b.css'], page), 'nouvelle')
  assert.equal(comparerVersions(['a.js', 'b.css', 'c.js', 'd.js'], page), 'nouvelle')
})

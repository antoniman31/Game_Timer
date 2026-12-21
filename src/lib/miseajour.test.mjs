import test from 'node:test'
import assert from 'node:assert/strict'
import { fichiersDe, comparerVersions, lireSiteDeploye } from './miseajour.js'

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

// La vérification de version lit la page déployée : si le réseau avale la requête, elle doit s'arrêter au délai (sinon le bouton reste
// sur « Vérification… » jusqu'au rechargement). Le faux `fetch` ne répond que si son signal s'abandonne.
test('lireSiteDeploye : rend le texte de la page, avec un paramètre unique pour passer outre le cache', async () => {
  let appel;
  const fetchFn = async (url, options) => { appel = { url, options }; return new Response('<html></html>', { status: 200 }); };
  assert.equal(await lireSiteDeploye('/Game_Timer/', { fetchFn, maintenant: 42 }), '<html></html>');
  assert.equal(appel.url, '/Game_Timer/?verif=42');
  assert.equal(appel.options.cache, 'no-store');
});

test('lireSiteDeploye : une réponse en erreur lève une erreur', async () => {
  await assert.rejects(lireSiteDeploye('/Game_Timer/', { fetchFn: async () => new Response('', { status: 503 }) }), /503/);
});

test('lireSiteDeploye : s\'arrête au délai maximum quand le réseau avale la requête', { timeout: 2000 }, async () => {
  // Le minuteur de `AbortSignal.timeout` ne garde pas Node en vie : un minuteur de garde évite que le test soit annulé pour boucle vide.
  const avale = (_url, { signal } = {}) => new Promise((_, rejeter) => {
    const garde = setTimeout(() => {}, 1500);
    signal?.addEventListener('abort', () => { clearTimeout(garde); rejeter(signal.reason); });
  });
  await assert.rejects(lireSiteDeploye('/Game_Timer/', { fetchFn: avale, delaiMs: 20 }), (e) => e?.name === 'TimeoutError');
});


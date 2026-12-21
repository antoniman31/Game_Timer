// Service worker écrit à la main (décision d'Antoni : aucune dépendance de plus). Il ne sert qu'à démarrer hors ligne :
// la coquille de l'appli est gardée, jamais les réponses des API (Worker, IGDB), qui doivent rester fraîches et
// échouer proprement sans réseau.
// Le nom change quand une icône change : les fichiers sont servis par le cache d'abord, l'ancienne image resterait sinon à l'écran.
const CACHE = 'game-timer-coquille-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Autre origine (API) ou autre méthode que GET : on ne touche à rien.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Vérification de version (Réglages › À propos) : toujours le réseau, jamais le cache, et rien à y ranger.
  if (url.searchParams.has('verif')) return;
  // Pages : réseau d'abord, pour qu'une nouvelle version arrive dès qu'il y a du réseau ; le cache ne sert qu'hors ligne.
  // `no-cache` : GitHub Pages sert la page avec `max-age=600`, et un simple `fetch(req)` s'en contente (jusqu'à 10 minutes
  // sans toucher au serveur, donc l'ancienne version après un déploiement). `no-cache` revalide à chaque ouverture : un 304
  // presque vide si rien n'a changé, la nouvelle page sinon.
  // Fichiers (noms hachés par Vite, donc immuables) : cache d'abord.
  const page = req.mode === 'navigate';
  e.respondWith(
    (page ? fetch(req, { cache: 'no-cache' }).catch(() => caches.match(req).then((r) => r || caches.match(self.registration.scope))) : caches.match(req).then((r) => r || fetch(req)))
      .then((rep) => {
        if (rep && rep.ok && rep.type === 'basic') {
          const copie = rep.clone();
          caches.open(CACHE).then((c) => c.put(page ? self.registration.scope : req, copie));
        }
        return rep;
      }),
  );
});

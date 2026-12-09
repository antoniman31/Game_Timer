// Service worker écrit à la main (décision d'Antoni : aucune dépendance de plus). Il ne sert qu'à démarrer hors ligne :
// la coquille de l'appli est gardée, jamais les réponses des API (Worker, IGDB), qui doivent rester fraîches et
// échouer proprement sans réseau.
const CACHE = 'game-timer-coquille-v1';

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
  // Pages : réseau d'abord, pour qu'une nouvelle version arrive dès qu'il y a du réseau ; le cache ne sert qu'hors ligne.
  // Fichiers (noms hachés par Vite, donc immuables) : cache d'abord.
  const page = req.mode === 'navigate';
  e.respondWith(
    (page ? fetch(req).catch(() => caches.match(req).then((r) => r || caches.match(self.registration.scope))) : caches.match(req).then((r) => r || fetch(req)))
      .then((rep) => {
        if (rep && rep.ok && rep.type === 'basic') {
          const copie = rep.clone();
          caches.open(CACHE).then((c) => c.put(page ? self.registration.scope : req, copie));
        }
        return rep;
      }),
  );
});

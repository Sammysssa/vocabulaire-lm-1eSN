/* Service worker : rend l'app disponible hors connexion.
   - Pages, scripts, styles et vocabulaire : réseau d'abord (les mises à jour arrivent tout de suite),
     copie en cache en secours si le réseau ne répond pas.
   - Audio, polices et icônes : cache d'abord (ces fichiers ne changent pas).
   Pense à augmenter VERSION si tu supprimes ou renommes des fichiers. */
const VERSION = 'v33';
const SHELL = 'vocab-shell-' + VERSION;
const STATIC = 'vocab-static-' + VERSION;
const SHELL_FILES = [
  './', './index.html', './style.css', './app.js', './cloud.js', './firebase-config.js', './words.json', './grammar.json', './devoirs.json', './manifest.webmanifest',
  './fonts/fonts.css', './icons/icon-192.png', './icons/favicon-32.png', './icons/badge-96.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('vocab-') && k !== SHELL && k !== STATIC).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isStatic(url){ return /\/(audio|fonts|icons)\//.test(url.pathname); }

async function cacheFirst(request){
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok){ const c = await caches.open(STATIC); c.put(request, response.clone()); }
  return response;
}

async function networkFirst(request){
  const cache = await caches.open(SHELL);
  try {
    /* no-cache : revalidate with the server instead of reusing the browser's HTTP copy (GitHub Pages
       allows 10 minutes), so a new index.html never runs with an old app.js after an update. */
    const fresh = new Request(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    const response = await Promise.race([
      fetch(fresh),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000))
    ]);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (e) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate'){ const index = await cache.match('./index.html'); if (index) return index; }
    throw e;
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')){ event.respondWith(cacheFirst(request)); return; }
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('range')) return; // lecture audio en streaming : laisser passer au réseau
  event.respondWith(isStatic(url) ? cacheFirst(request) : networkFirst(request));
});

/* Rappels de révision : affichage des notifications envoyées par tools/send-reminders.mjs */
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (e) {}
  const data = payload.data || {};
  const note = payload.notification || {};
  const title = data.title || note.title || 'Révisions La Madrassa';
  const body = data.body || note.body || 'Des cartes t’attendent.';
  event.waitUntil(self.registration.showNotification(title, {
    body, lang: 'fr', tag: 'rappel-revision', renotify: true,
    icon: 'icons/icon-192.png', badge: 'icons/badge-96.png',
    data: { url: data.url || './' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const hash = new URL(target).hash;
    for (const client of list){
      if (client.url.startsWith(self.registration.scope) && 'focus' in client){
        if (hash) client.postMessage({ type: 'open-link', hash });
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  }));
});

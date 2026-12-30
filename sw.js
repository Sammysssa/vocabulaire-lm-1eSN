/* Service worker : l'app s'ouvre depuis le téléphone, sans attendre le réseau.
   - Pages, scripts, styles, vocabulaire et leçons : tout un lot par VERSION, servi depuis le cache. Une nouvelle
     version se télécharge en arrière-plan, puis remplace l'ancienne d'un bloc (bouton « Mettre à jour »,
     ou au retour dans l'app). Les fichiers de deux versions ne se mélangent donc jamais.
   - Sons, polices, photos, icônes et Firebase : cache permanent. assets.json (tools/empreintes.mjs) donne l'empreinte
     de chaque fichier ; à la mise à jour, seuls ceux qui ont changé sont retéléchargés.
   Augmenter VERSION à chaque publication. */
const VERSION = 'v51';
const SHELL = 'vocab-shell-' + VERSION;
const STATIC = 'vocab-files-1';
const SHELL_FILES = [
  './', './index.html', './style.css', './app.js', './cloud.js', './firebase-config.js', './words.json', './grammar.json', './lexique.json', './devoirs.json', './lecture.json', './coran.json', './manifest.webmanifest',
  './assets.json', './fonts/fonts.css', './ecoute/moteur.js', './ecoute/suivi.js', './ecoute/micro.js'
];

self.addEventListener('install', event => {
  /* cache: 'reload' : jamais une copie gardée 10 minutes par le navigateur. */
  event.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('message', event => { if (event.data === 'skip-waiting') self.skipWaiting(); });

async function readJson(name){ const r = name && await (await caches.open(name)).match('./assets.json'); return r ? r.json() : null; }
async function cleanUp(){
  const keys = await caches.keys();
  const old = keys.filter(k => k.startsWith('vocab-shell-') && k !== SHELL);
  const next = await readJson(SHELL) || {};
  const files = await caches.open(STATIC);
  let prev = null; for (const k of old) prev = (await readJson(k)) || prev;
  for (const req of await files.keys()){
    const u = new URL(req.url); if (u.origin !== self.location.origin) continue;
    const path = u.href.slice(self.registration.scope.length);
    if (!next[path] || (prev && prev[path] !== next[path])) await files.delete(req);
  }
  await Promise.all(keys.filter(k => k.startsWith('vocab-') && k !== SHELL && k !== STATIC).map(k => caches.delete(k)));
}
self.addEventListener('activate', event => event.waitUntil(cleanUp().then(() => self.clients.claim())));

function isStatic(url){ return /\/(audio|fonts|icons|photos|lecture)\//.test(url.pathname) && !url.pathname.endsWith('.css'); }
/* Modèle d'écoute (40 Mo) : la page le télécharge et le range elle-même, à la demande de l'élève (app.js, recDownload).
   Ici on sert la copie gardée ; sinon on laisse passer, sans rien garder. */
function isEcoute(url){ return /\/ecoute\/[^/]+\.(onnx|wasm|mjs|json)$/.test(url.pathname); }

/* Le lecteur audio demande des morceaux de fichier (en-tête Range) : on les découpe dans la copie gardée,
   sinon le son repart chercher le réseau, et il n'y a pas de son en mode avion. */
async function fromFiles(request){
  const files = await caches.open(STATIC);
  let full = await files.match(request.url);
  if (!full){
    const r = await fetch(request.url, { cache: 'no-cache' });
    if (!r.ok) return r;
    await files.put(request.url, r.clone()); full = r;
  }
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  if (!m) return full;
  const blob = await full.blob(), size = blob.size;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2] || 0)), end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': full.headers.get('Content-Type') || 'audio/mp4', 'Accept-Ranges': 'bytes',
    'Content-Length': String(end - start + 1), 'Content-Range': 'bytes ' + start + '-' + end + '/' + size } });
}
async function fromShell(request){
  const shell = await caches.open(SHELL);
  const hit = await shell.match(request, { ignoreSearch: true }) || (request.mode === 'navigate' && await shell.match('./index.html'));
  return hit || fetch(request);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')){
    event.respondWith(caches.open(STATIC).then(async c => { const hit = await c.match(request); if (hit) return hit; const r = await fetch(request); if (r.ok) c.put(request, r.clone()); return r; }));
    return;
  }
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (isEcoute(url)){ event.respondWith(caches.open(STATIC).then(c => c.match(url.href)).then(hit => hit || fetch(request))); return; }
  event.respondWith(isStatic(url) ? fromFiles(request) : fromShell(request));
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

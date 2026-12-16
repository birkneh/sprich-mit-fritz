/* Offline support. Network first, so updates always show when online;
 * the cached copy is used only when there's no connection. */
const CACHE = 'fritz-v4.2.10';
const SHELL = ['./', './index.html', './icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === self.location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!own && !font) return; // the 3D libraries (jsdelivr) too: the browser's own cache keeps them
  if (/\/video\//.test(url.pathname)) return; // videos stream in pieces (range requests): leave them to the browser
  // v4.2.10: Lena's 3D model (7.5 MB) is left to the browser as well. It went through this worker into
  // a cache named after the version, and on an iPhone its download stalled half-way when a new version
  // arrived and cleared that cache mid-download. The browser's own cache keeps it between visits.
  if (/\/avatars\//.test(url.pathname)) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: own }).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});

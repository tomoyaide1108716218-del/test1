const CACHE = 'dw-v20-offline-v5';
const CORE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './rulebook.js',
  './ai-baki.js',
  './grammar.js'
];
const OPTIONAL = ['./icon-64.png', './icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(async c => {
        await Promise.all(
          CORE.map(async u => {
            const res = await fetch(new Request(u, { cache: 'reload' }));
            if (!res.ok) throw new Error('Precache failed: ' + u + ' (' + res.status + ')');
            await c.put(u, res);
          })
        );
        await Promise.allSettled(
          OPTIONAL.map(async u => {
            const res = await fetch(new Request(u, { cache: 'reload' }));
            if (res.ok) await c.put(u, res);
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const isNav = req.mode === 'navigate';

  e.respondWith(
    fetch(req)
      .then(async res => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)));
          return res;
        }
        if (isNav) {
          const cached = (await caches.match(req)) || (await caches.match('./index.html'));
          if (cached) return cached;
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (isNav) {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      })
  );
});

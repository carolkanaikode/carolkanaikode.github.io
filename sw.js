// Offline copy of the carol site. It runs only after someone turns the offline switch on.
const CACHE = 'carol-offline-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    const home = new URL(self.registration.scope).pathname;
    const path = new URL(req.url).pathname;
    if (path === home || path === home + 'index.html') e.respondWith(page(req));
  } else if (['image', 'font', 'style'].includes(req.destination)) {
    e.respondWith(savedFirst(req));
  }
});

// Internet first, so corrections show. The saved page is used when there is no signal
// or the network takes more than 4 seconds.
async function page(req) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match('./', { ignoreVary: true });
  const net = fetch(req).then(res => {
    if (res.ok) cache.put('./', res.clone());
    return res;
  });
  if (!saved) return net;
  const slow = new Promise(ok => setTimeout(() => ok(saved.clone()), 4000));
  return Promise.race([net.then(res => res.ok ? res : saved.clone()), slow]).catch(() => saved.clone());
}

// Pictures and fonts do not change, so the saved copy is used first.
async function savedFirst(req) {
  const cache = await caches.open(CACHE);
  return (await cache.match(req, { ignoreVary: true })) || fetch(req);
}

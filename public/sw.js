// Gjør at appen åpner uten nett. Sider hentes alltid fra nettet først, så nye versjoner vises med en gang.
const CACHE = 'imagecreator-v1';
const MAX_ENTRIES = 120;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add('/')));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function openPage(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put('/', response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match('/');
    if (cached) return cached;
    throw error;
  }
}

async function openAsset(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // Verten svarer med index.html for filer som ikke finnes.
  const isPage = (response.headers.get('content-type') || '').includes('text/html');
  if (response.ok && !isPage) {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    const oldest = keys.filter((k) => new URL(k.url).pathname !== '/');
    await Promise.all(oldest.slice(0, Math.max(0, oldest.length - MAX_ENTRIES)).map((k) => cache.delete(k)));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && !url.pathname.startsWith('/api/')) {
    event.respondWith(openPage(request));
  } else if (/^\/(assets|showcase|icons)\//.test(url.pathname)) {
    event.respondWith(openAsset(request));
  }
});

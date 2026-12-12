const CACHE_PREFIX = 'dyke-polissia-';
const requestedVersion = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE_VERSION = requestedVersion.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'dev';
const SHELL_CACHE = CACHE_PREFIX + 'shell-' + CACHE_VERSION;
const ASSET_CACHE = CACHE_PREFIX + 'assets-' + CACHE_VERSION;
const BASE_PATH = new URL(self.registration.scope).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    // Do not activate a new worker unless it has successfully saved the new app shell.
    // This keeps the previous working cache intact when an update is attempted offline.
    const response = await fetch(BASE_PATH, { cache: 'reload' });
    if (!response.ok) throw new Error('Could not fetch the latest app shell');

    const cache = await caches.open(SHELL_CACHE);
    await cache.put(BASE_PATH, response.clone());

    const html = await response.text();
    const initialAssets = [...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/g)]
      .map((match) => new URL(match[1], self.registration.scope).href)
      .filter((assetUrl) => assetUrl.startsWith(self.location.origin + BASE_PATH));

    // The title screen is lazy-loaded by React; cache its chunk for repeat/offline starts.
    const mainScript = initialAssets.find((assetUrl) => /\.js(?:\?|$)/.test(assetUrl));
    if (mainScript) {
      try {
        const scriptResponse = await fetch(mainScript, { cache: 'reload' });
        if (scriptResponse.ok) {
          const scriptText = await scriptResponse.clone().text();
          const titleChunk = scriptText.match(/TitleScreen-[A-Za-z0-9_-]+\.js/);
          if (titleChunk) initialAssets.push(new URL(titleChunk[0], mainScript).href);
        }
      } catch {
        // The app shell is already safe to activate; runtime caching can fetch this chunk later.
      }
    }

    const assetsCache = await caches.open(ASSET_CACHE);
    await Promise.allSettled(initialAssets.map((assetUrl) => assetsCache.add(assetUrl)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== SHELL_CACHE && name !== ASSET_CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function rememberAsset(request, response) {
  if (!response || !response.ok || response.type === 'opaque') return;
  const cache = await caches.open(ASSET_CACHE);
  await cache.put(request, response.clone());
  const keys = await cache.keys();
  // Keep the runtime cache bounded by entry count; build-versioned caches prevent stale files.
  if (keys.length > 100) {
    await Promise.all(keys.slice(0, keys.length - 100).map((key) => cache.delete(key)));
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        // Always ask Pages for the current HTML so new deployments are not hidden by browser HTTP cache.
        const fresh = await fetch(request, { cache: 'no-store' });
        if (fresh.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(BASE_PATH, fresh.clone());
        }
        return fresh;
      } catch {
        const cached = await caches.match(BASE_PATH);
        return cached || new Response('Гра ще не була завантажена на цьому пристрої. Підключись до інтернету та відкрий її один раз.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })());
    return;
  }

  const isStaticAsset = ['script', 'style', 'image', 'font', 'audio', 'video'].includes(request.destination)
    || /\.(?:webp|png|jpe?g|svg|glb|gltf|mp3|mp4|webm|woff2?)$/i.test(url.pathname);
  if (!isStaticAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(ASSET_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;

    // Bypass the browser's old HTTP cache on a cache miss; save the current response below.
    const response = await fetch(request, { cache: 'reload' });
    event.waitUntil(rememberAsset(request, response));
    return response;
  })());
});

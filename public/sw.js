const CACHE_PREFIX = 'dyke-polissia-';
const requestedVersion = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE_VERSION = requestedVersion.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'dev';
const SHELL_CACHE = CACHE_PREFIX + 'shell-' + CACHE_VERSION;
const ASSET_CACHE = CACHE_PREFIX + 'assets-' + CACHE_VERSION;
const RESERVE_CACHE = CACHE_PREFIX + 'reserve-' + CACHE_VERSION;
const MAX_RESERVE_PACK_BYTES = 48 * 1024 * 1024;
const BASE_PATH = new URL(self.registration.scope).pathname;

// Keep offline storage useful without allowing large media files to fill the device.
const MAX_CACHE_BYTES = 48 * 1024 * 1024;
const MAX_ENTRY_BYTES = 8 * 1024 * 1024;
const MAX_CACHE_ENTRIES = 100;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    // A new worker is installed only after the latest app shell is reachable.
    // The previous active worker and its cache remain available if this fails.
    const response = await fetch(BASE_PATH, { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not fetch the latest app shell');

    const cache = await caches.open(SHELL_CACHE);
    await cache.put(BASE_PATH, response.clone());

    const html = await response.text();
    const initialAssets = [...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/g)]
      .map((match) => new URL(match[1], self.registration.scope).href)
      .filter((assetUrl) => assetUrl.startsWith(self.location.origin + BASE_PATH));

    // The title screen is lazy-loaded by React; precache its chunk when discoverable.
    const mainScript = initialAssets.find((assetUrl) => /\.js(?:\?|$)/.test(assetUrl));
    if (mainScript) {
      try {
        const scriptResponse = await fetch(mainScript, { cache: 'no-store' });
        if (scriptResponse.ok) {
          const scriptText = await scriptResponse.clone().text();
          const titleChunk = scriptText.match(/TitleScreen-[A-Za-z0-9_-]+\.js/);
          if (titleChunk) initialAssets.push(new URL(titleChunk[0], mainScript).href);
        }
      } catch {
        // Runtime caching can fetch this chunk after the app starts.
      }
    }

    // Use the same size limits for install-time assets as runtime downloads.
    // Cache.add() bypasses our per-file and total-size checks.
    await Promise.allSettled(initialAssets.map(async (assetUrl) => {
      try {
        const request = new Request(assetUrl);
        const response = await fetch(request, { cache: 'no-store' });
        await rememberAsset(request, response);
      } catch {
        // The app can fetch this asset normally after startup.
      }
    }));

    // Pre-cache the embedded Reserve document under its exact build URL.
    const reserveDocumentUrl = new URL('assets/reserve-hunt/index.html', self.registration.scope);
    reserveDocumentUrl.searchParams.set('v', requestedVersion);
    try {
      const reserveDocument = await fetch(reserveDocumentUrl.href, { cache: 'no-store' });
      if (reserveDocument.ok) {
        const shellCache = await caches.open(SHELL_CACHE);
        await shellCache.put(new Request(reserveDocumentUrl.href), reserveDocument.clone());
      }
    } catch {
      // The main game can still install; the iframe can retry on first visit.
    }

    // Pre-cache the complete 3D location into its own versioned cache.
    try {
      const manifestUrl = new URL('assets/reserve-hunt/offline-manifest.json', self.registration.scope);
      const manifestResponse = await fetch(manifestUrl.href, { cache: 'no-store' });
      if (!manifestResponse.ok) throw new Error('Reserve offline manifest unavailable');
      const manifest = await manifestResponse.json();
      if (!Array.isArray(manifest.files) || !Number.isFinite(manifest.totalBytes)
        || manifest.totalBytes > MAX_RESERVE_PACK_BYTES) {
        throw new Error('Reserve offline pack exceeds its configured storage budget');
      }
      const reserveCache = await caches.open(RESERVE_CACHE);
      // Reuse unchanged Reserve files from the previous app version before downloading.
      const previousReserveCaches = (await caches.keys()).filter((name) =>
        name.startsWith(CACHE_PREFIX + 'reserve-') && name !== RESERVE_CACHE
      );
      let cachedBytes = 0;
      let cachedFiles = 0;
      for (let offset = 0; offset < manifest.files.length; offset += 4) {
        const batch = manifest.files.slice(offset, offset + 4);
        const results = await Promise.allSettled(batch.map(async (file) => {
          if (typeof file.url !== 'string' || !Number.isFinite(file.bytes) || file.bytes <= 0
            || typeof file.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(file.sha256)) {
            throw new Error('Invalid Reserve offline manifest entry');
          }
          const assetUrl = new URL(file.url, self.registration.scope);
          const reservePath = new URL('assets/reserve-hunt/', self.registration.scope).pathname;
          if (assetUrl.origin !== self.location.origin || !assetUrl.pathname.startsWith(reservePath)) {
            throw new Error('Reserve offline manifest contains an external asset');
          }
          const request = new Request(assetUrl.href);
          let response = await reserveCache.match(request, { ignoreSearch: true, ignoreVary: true });
          if (response && (await getAssetSize(response) !== file.bytes || await getAssetSha256(response) !== file.sha256)) {
            await reserveCache.delete(request);
            response = undefined;
          }
          if (!response) {
            for (const previousName of previousReserveCaches) {
              const previousCache = await caches.open(previousName);
              const previousResponse = await previousCache.match(request, { ignoreSearch: true, ignoreVary: true });
              if (!previousResponse || await getAssetSize(previousResponse) !== file.bytes
                || await getAssetSha256(previousResponse) !== file.sha256) continue;
              response = previousResponse;
              await reserveCache.put(request, previousResponse.clone());
              break;
            }
          }
          if (!response) {
            response = await fetch(assetUrl.href, { cache: 'no-store' });
            if (!response.ok || response.type === 'opaque') throw new Error('Could not download ' + file.url);
            if (await getAssetSize(response) !== file.bytes || await getAssetSha256(response) !== file.sha256) {
              throw new Error('Reserve asset failed size/hash verification: ' + file.url);
            }
            await reserveCache.put(request, response.clone());
          }
          return file.bytes;
        }));
        for (const result of results) {
          if (result.status === 'fulfilled') {
            cachedBytes += result.value;
            cachedFiles += 1;
          }
        }
      }
      if (cachedFiles === manifest.files.length && cachedBytes === manifest.totalBytes) {
        await reserveCache.put(
          new Request(new URL('assets/reserve-hunt/offline-pack-complete', self.registration.scope).href),
          new Response(JSON.stringify({ files: cachedFiles, bytes: cachedBytes }), {
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      } else {
        const incompleteError = new Error('Reserve offline pack is incomplete: ' + cachedFiles + '/' + manifest.files.length + ' files.');
        console.warn(incompleteError.message);
        // Do not activate a partial update over a working offline pack. The
        // previous worker and its complete cache remain available for retry.
        if (self.registration.active) throw incompleteError;
      }
    } catch (error) {
      console.warn('Reserve offline pre-cache skipped; assets will cache on demand:', error);
      // On updates, keep the previous active worker/cache if the new pack fails.
      if (self.registration.active) throw error;
    }

    // Deliberately do not call skipWaiting(): an update must not replace the
    // worker underneath an active game session. It activates after old tabs close.
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Reuse only artwork and media between app versions. JavaScript, CSS and fonts
// are deliberately not migrated: an older visual system must never survive an
// update and compete with the current interface styles.
function isReusableMediaAsset(url) {
  const pathname = new URL(url).pathname;
  // Reserve assets are managed as one versioned offline pack, not copied into
  // the general-purpose media cache during an app update.
  if (pathname.includes('/assets/reserve-hunt/')) return false;
  return /\.(?:webp|png|jpe?g|svg|glb|gltf|bin|mp3|mp4|webm)$/i.test(pathname);
}
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const currentAssets = await caches.open(ASSET_CACHE);

    // Carry forward only image/audio/video/3D media so offline location artwork
    // remains available. Old scripts, stylesheets and fonts are never reused.
    const previousAssetCaches = names.filter((name) =>
      name.startsWith(CACHE_PREFIX + 'assets-') && name !== ASSET_CACHE
    );
    // Keep migration inside the same storage limits as normal runtime caching.
    const migratedKeys = await currentAssets.keys();
    let migratedBytes = 0;
    for (const key of migratedKeys) {
      const cached = await currentAssets.match(key);
      const bytes = cached ? await getAssetSize(cached) : 0;
      if (Number.isFinite(bytes) && bytes > 0) migratedBytes += bytes;
    }
    let migratedEntries = migratedKeys.length;

    for (const cacheName of previousAssetCaches) {
      const previous = await caches.open(cacheName);
      for (const request of await previous.keys()) {
        if (!isReusableMediaAsset(request.url) || await currentAssets.match(request)) continue;
        const response = await previous.match(request);
        const bytes = response ? await getAssetSize(response) : 0;
        if (!response || !Number.isFinite(bytes) || bytes <= 0 || bytes > MAX_ENTRY_BYTES) continue;
        if (migratedEntries >= MAX_CACHE_ENTRIES || migratedBytes + bytes > MAX_CACHE_BYTES) continue;
        await currentAssets.put(request, response);
        migratedEntries += 1;
        migratedBytes += bytes;
      }
    }

    await Promise.all(names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== SHELL_CACHE && name !== ASSET_CACHE && name !== RESERVE_CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function getAssetSize(response) {
  const recordedSize = Number(response.headers.get('x-dyke-cache-size'));
  if (Number.isFinite(recordedSize) && recordedSize > 0) return recordedSize;

  const headerSize = Number(response.headers.get('content-length'));
  if (Number.isFinite(headerSize) && headerSize > 0) return headerSize;

  // GitHub Pages/CDN responses may omit Content-Length. Measure the body instead
  // of silently skipping the cache entry and downloading the same photo again.
  try {
    return (await response.clone().blob()).size;
  } catch {
    return 0;
  }
}

async function getAssetSha256(response) {
  const bytes = await response.clone().arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('');
}

async function rememberAsset(request, response) {
  if (!response || response.status !== 200 || response.type === 'opaque') return;

  const size = await getAssetSize(response);
  if (!Number.isFinite(size) || size <= 0 || size > MAX_ENTRY_BYTES) return;

  const cache = await caches.open(ASSET_CACHE);
  // Record the measured size with the cached response so later limit checks
  // do not need to read every cached image body again.
  const storedHeaders = new Headers(response.headers);
  storedHeaders.set('x-dyke-cache-size', String(size));
  const storedResponse = new Response(response.clone().body, {
    status: response.status,
    statusText: response.statusText,
    headers: storedHeaders,
  });
  await cache.put(request, storedResponse);

  const keys = await cache.keys();
  let totalBytes = 0;
  const entries = [];
  for (const key of keys) {
    const cached = await cache.match(key);
    if (!cached) continue;
    const bytes = await getAssetSize(cached);
    if (bytes > 0) {
      totalBytes += bytes;
      entries.push({ key, bytes });
    }
  }

  // Cache API preserves insertion order; evict oldest entries first.
  while (entries.length > MAX_CACHE_ENTRIES || totalBytes > MAX_CACHE_BYTES) {
    const oldest = entries.shift();
    if (!oldest) break;
    await cache.delete(oldest.key);
    totalBytes -= oldest.bytes;
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH)) return;

  // Three.js is cached with the current build's versioned asset cache.
  // A new VITE_BUILD_ID creates a fresh cache, so old engine modules are not reused.

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const shellUrl = new URL(BASE_PATH, self.location.origin).href;
      const normalizedBasePath = BASE_PATH.endsWith('/') ? BASE_PATH.slice(0, -1) : BASE_PATH;
      const isAppShell = url.pathname === BASE_PATH || url.pathname === normalizedBasePath;
      const cache = await caches.open(SHELL_CACHE);
      const cacheKey = isAppShell ? new Request(shellUrl) : request;

      try {
        const fresh = await fetch(request, { cache: 'no-store' });
        if (fresh.ok) {
          // Keep the app shell and embedded location documents under distinct
          // request keys. An iframe must never overwrite the root HTML cache.
          await cache.put(cacheKey, fresh.clone());
          return fresh;
        }
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
        return fresh;
      } catch {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
        return new Response(
          isAppShell
            ? 'Гра ще не була завантажена на цьому пристрої. Підключись до інтернету та відкрий її один раз.'
            : 'Ця 3D-локація ще не збережена для офлайн-режиму. Відкрий її один раз із підключенням до інтернету.',
          { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
        );
      }
    })());
    return;
  }

  // Do not cache range/video requests: partial media responses cannot be stored
  // safely and large videos should be streamed instead of filling offline storage.
  if (request.headers.has('range') || request.destination === 'video') return;

  const isReserveAsset = url.pathname.includes('/assets/reserve-hunt/');
  const isStaticAsset = ['script', 'style', 'image', 'font', 'audio'].includes(request.destination)
    || /\.(?:js|css|webp|png|jpe?g|svg|glb|gltf|bin|mp3|woff2?)$/i.test(url.pathname);
  if (!isStaticAsset) return;

  const isImageAsset = request.destination === 'image'
    || /\.(?:webp|png|jpe?g|svg)$/i.test(url.pathname);
  // Public photo URLs can carry changing query strings without changing the
  // actual file. Use one stable cache key so revisiting a location reuses it.
  const cacheKey = isImageAsset
    ? new Request(url.origin + url.pathname, { method: 'GET' })
    : request;

  event.respondWith((async () => {
    const cache = await caches.open(isReserveAsset ? RESERVE_CACHE : ASSET_CACHE);
    const cached = await cache.match(cacheKey, { ignoreSearch: true, ignoreVary: true });
    if (cached) {
      // Refresh insertion order for normal media hits so the 100-entry budget
      // behaves like least-recently-used. The Reserve pack has its own manifest.
      if (!isReserveAsset) {
        event.waitUntil((async () => {
          await cache.put(cacheKey, cached.clone());
        })().catch(() => undefined));
      }
      return cached;
    }

    const response = await fetch(request);
    if (isReserveAsset && response.ok && response.type !== 'opaque') {
      event.waitUntil(cache.put(cacheKey, response.clone()).catch(() => undefined));
    } else {
      event.waitUntil(rememberAsset(cacheKey, response).catch(() => undefined));
    }
    return response;
  })());});

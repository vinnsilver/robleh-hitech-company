const CACHE_NAME = "robleh-hitech-v12";
const MAX_CACHED_ASSETS = 220;
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./assets/style.css",
  "./assets/app.js",
  "./assets/products.json",
  "./manifest.webmanifest",
  "./assets/images/logo/roblehlogo.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function storeResponse(request, response) {
  if (!response.ok) return;
  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, response.clone());
  const requests = await cache.keys();
  if (requests.length > MAX_CACHED_ASSETS) {
    await Promise.all(requests.slice(0, requests.length - MAX_CACHED_ASSETS).map(key => cache.delete(key)));
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isCoreFile = request.mode === "navigate" || /\/(?:index\.html|assets\/(?:app\.js|style\.css|products\.json))$/.test(url.pathname);
  const refresh = isCoreFile ? fetch(request).then(async response => {
    if (response.ok) await storeResponse(request, response);
    return response;
  }).catch(() => null) : null;
  if (refresh) event.waitUntil(refresh);

  event.respondWith((async () => {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;

    const response = await (refresh || fetch(request).then(async result => {
      if (result.ok) await storeResponse(request, result);
      return result;
    }));
    if (response) return response;
    if (request.mode === "navigate") {
      return await caches.match("./index.html") || Response.error();
    }
    return Response.error();
  })());
});
"use strict";

const CACHE_VERSION = "__CACHE_VERSION__";
const STATIC_CACHE = "freepdf-static-" + CACHE_VERSION;
const RUNTIME_CACHE = "freepdf-runtime-" + CACHE_VERSION;
const PRECACHE_URLS = /*__PRECACHE_URLS__*/[];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(STATIC_CACHE).then(function (cache) {
    return cache.addAll(PRECACHE_URLS);
  }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key.startsWith("freepdf-") && key !== STATIC_CACHE && key !== RUNTIME_CACHE;
    }).map(function (key) {
      return caches.delete(key);
    }));
  }).then(function () {
    return self.clients.claim();
  }));
});

self.addEventListener("message", function (event) {
  if (event.data?.type !== "cache-open-tool" || !Array.isArray(event.data.assets) || !event.source?.url) return;
  const page = new URL(event.source.url);
  if (page.origin !== self.location.origin || !/^\/tools\/[a-z0-9-]+$/.test(page.pathname)) return;
  const scripts = event.data.assets.filter((url) =>
    typeof url === "string" && /^\/assets\/(?:js|vendor)\/[\w./-]+\.(?:m?js|wasm)(?:\?v=[\w.-]+)?$/.test(url) &&
    !url.includes("..") && !PRECACHE_URLS.includes(url)
  );
  event.waitUntil(caches.open(RUNTIME_CACHE).then(function (cache) {
    return cache.addAll([page.pathname, ...new Set(scripts)]);
  }));
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // Revalidate the document on every navigation so a deployment is picked up
    // on ordinary reloads. The runtime cache remains an offline fallback only.
    event.respondWith(fetch(request, { cache: "no-cache" }).then(function (response) {
      if (!response.ok) return response;

      const copy = response.clone();
      event.waitUntil(caches.open(RUNTIME_CACHE).then(function (cache) {
        return cache.put(url.pathname, copy);
      }));
      return response;
    }).catch(function () {
      return caches.match(request, { ignoreSearch: true }).then(function (cached) {
        return cached || caches.match("/offline").then(function (offline) {
          return offline || caches.match("/offline.html");
        });
      });
    }));
    return;
  }

  // Treat every executable/style asset as network-first. Cache-Control plus
  // cache:"no-cache" forces revalidation even when a stable URL was cached
  // before deployment; the Cache API is only the offline fallback.
  const isCodeAsset =
    url.pathname.startsWith("/assets/js/") ||
    url.pathname.startsWith("/assets/css/") ||
    url.pathname.startsWith("/assets/vendor/");

  if (isCodeAsset) {
    event.respondWith(fetch(request, { cache: "no-cache" }).then(function (response) {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(RUNTIME_CACHE).then(function (cache) {
          return cache.put(request, copy);
        }));
      }
      return response;
    }).catch(function () {
      return caches.match(request).then(function (cached) {
        return cached || Response.error();
      });
    }));
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(caches.match(request).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(RUNTIME_CACHE).then(function (cache) {
            return cache.put(request, copy);
          }));
        }
        return response;
      });
    }));
  }
});

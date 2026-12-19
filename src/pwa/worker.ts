/// <reference lib="webworker" />

declare const RELEASE: string;
declare const PRECACHE: { path: string; integrity: string }[];

const worker = self as unknown as ServiceWorkerGlobalScope;
const scope = worker.registration.scope;
// Other games under the same github.io origin share Cache Storage.
const prefix = "winter-spells:" + scope + ":";
const cacheName = prefix + RELEASE;
const requests = PRECACHE.map(({ path, integrity }) => {
  const url = new URL(path, scope);
  url.searchParams.set("release", RELEASE);
  return new Request(url, { integrity, cache: "no-store" });
});
// The game switches to #duo on reload. Both views use the same document.
function route(request: Request) {
  const url = new URL(request.url);
  return url.origin + url.pathname;
}

const routes = new Map(requests.map((request) => [route(request), request]));
routes.set(scope, routes.get(scope + "index.html")!);

worker.addEventListener("install", (event) => {
  // All or nothing. A stale HTML response during a CDN rollout must leave
  // the current version active, even if the new worker is already visible.
  event.waitUntil(
    caches.open(cacheName).then((cache) => cache.addAll(requests)),
  );
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(activate());
});

async function activate() {
  const keys = await caches.keys();
  for (const key of keys) {
    if (key.startsWith(prefix) && key !== cacheName) {
      await caches.delete(key);
    }
  }
  await worker.clients.claim();
}

worker.addEventListener("message", (event) => {
  if (event.data === "activate-update") {
    event.waitUntil(worker.skipWaiting());
  }
  if (event.data === "get-release") {
    event.source?.postMessage({ type: "winter-release", version: RELEASE });
  }
});

worker.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }
  const key = routes.get(route(request));
  if (key) {
    event.respondWith(
      caches.open(cacheName).then(async (cache) => {
        return (await cache.match(key)) ?? fetch(request);
      }),
    );
  }
});

export {};

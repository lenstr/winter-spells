/// <reference lib="webworker" />

import { boundaries, directoryOffset, blockPath, type Block } from "./pack";

declare const BLOCKS: Block[];

type FileInfo = {
  path: string;
  bytes: number;
  digest: string;
  type: string;
};
declare const VERSION: string;
declare const FILES: FileInfo[];

const scope = self as unknown as ServiceWorkerGlobalScope;
const base = scope.registration.scope;
const prefix = "winter-school-godot:" + base + ":";
const legacyPrefix = "winter-spells:" + base + ":";
const store = prefix + VERSION;
const directory = new URL(".winter-contents", base).href;
const names = new Map(
  FILES.map((file) => [new URL(file.path, base).href, file]),
);
names.set(base, names.get(base + "index.html")!);
const total = FILES.reduce((n, file) => n + file.bytes, 0);
let loaded = 0;
let lastUpdate = -1;

async function report(bytes: number) {
  loaded += bytes;
  const fraction = Math.floor((100 * loaded) / total);
  if (fraction <= lastUpdate) return;
  lastUpdate = fraction;
  const windows = await scope.clients.matchAll({
    includeUncontrolled: true,
    type: "window",
  });
  for (const client of windows) {
    if (client.url.startsWith(base)) {
      client.postMessage({
        type: "school-install",
        loaded,
        total,
        version: VERSION,
      });
    }
  }
}

async function download(file: FileInfo, bytes: Uint8Array) {
  const url = new URL(file.path, base);
  url.searchParams.set("release", VERSION);
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok || !response.body) {
    throw new Error("Missing file " + file.path);
  }
  const stream = response.body.getReader();
  let at = 0;
  try {
    while (true) {
      const chunk = await stream.read();
      if (chunk.done) break;
      if (at + chunk.value.length > bytes.length) {
        throw new Error("Unexpected size for " + file.path);
      }
      bytes.set(chunk.value, at);
      at += chunk.value.length;
      void report(chunk.value.length);
    }
  } finally {
    stream.releaseLock();
  }
  if (at !== file.bytes) {
    throw new Error("Incomplete file " + file.path);
  }
}

async function digest(bytes: Uint8Array) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return btoa(String.fromCharCode(...new Uint8Array(hash)));
}

// Old installations already have the complete pack. Index it locally, even
// when their service worker predates block updates. Read one slice at a time
// to avoid keeping two full packs on the JavaScript heap.
async function reusePack(old: Blob, bytes: Uint8Array) {
  const header = new DataView(await old.slice(0, 40).arrayBuffer());
  const directory = new DataView(
    await old.slice(directoryOffset(header)).arrayBuffer(),
  );
  const cuts = boundaries(header, directory);
  const missing = new Map<string, Block[]>();
  for (const block of BLOCKS) {
    const matches = missing.get(block.digest) ?? [];
    matches.push(block);
    missing.set(block.digest, matches);
  }
  for (let i = 1; i < cuts.length; i++) {
    const data = new Uint8Array(
      await old.slice(cuts[i - 1], cuts[i]).arrayBuffer(),
    );
    const tag = await digest(data);
    const matches = missing.get(tag);
    if (!matches) continue;
    for (const block of matches) {
      bytes.set(data, block.offset);
      void report(block.bytes);
    }
    missing.delete(tag);
  }
  return [...missing.values()];
}

async function verified(
  file: FileInfo,
  previousPack?: Response,
): Promise<Response> {
  const bytes = new Uint8Array(file.bytes);
  let missing: Block[][] | undefined;
  if (previousPack) {
    try {
      missing = await reusePack(await previousPack.blob(), bytes);
    } catch {
      // A damaged or incompatible local directory needs a fresh full pack.
      missing = undefined;
    }
  }
  if (!missing) {
    await download(file, bytes);
  } else {
    const fetchBlock = async ([block, ...copies]: Block[]) => {
      const part = bytes.subarray(block.offset, block.offset + block.bytes);
      await download(
        { ...block, path: blockPath(block.digest), type: file.type },
        part,
      );
      for (const copy of copies) {
        bytes.set(part, copy.offset);
        void report(copy.bytes);
      }
    };
    for (let i = 0; i < missing.length; i += 6) {
      await Promise.all(missing.slice(i, i + 6).map(fetchBlock));
    }
  }
  if ((await digest(bytes)) !== file.digest) {
    throw new Error("Release mismatch " + file.path);
  }
  // Serve the decoded bytes with the correct MIME even when the static
  // host stored a compressed response or guessed the type of the WASM.
  return new Response(bytes, {
    headers: {
      "Content-Type": file.type,
      "Content-Length": String(bytes.length),
      "X-Winter-Release": VERSION,
    },
  });
}

async function previous() {
  for (const key of await caches.keys()) {
    if (!key.startsWith(prefix) || key === store) continue;
    const cache = await caches.open(key);
    const metadata = await cache.match(directory);
    if (metadata) {
      const files: FileInfo[] = await metadata.json();
      return {
        cache,
        files: new Map(files.map((file) => [file.path, file.digest])),
      };
    }
  }
}

async function prepare() {
  const last = await previous();
  const next = await caches.open(store);
  try {
    // Do not activate a partially downloaded update. A previous validated
    // release can supply the unchanged engine without another 30 MB fetch.
    const large = FILES.filter((file) => file.bytes >= 1048576);
    const small = FILES.filter((file) => file.bytes < 1048576);
    const copy = async (file: FileInfo) => {
      const url = new URL(file.path, base).href;
      let content: Response | undefined;
      if (last?.files.get(file.path) === file.digest) {
        content = await last.cache.match(url);
        if (content) {
          void report(file.bytes);
        }
      }
      if (!content) {
        const oldPack =
          file.path === "index.pck" ? await last?.cache.match(url) : undefined;
        content = await verified(file, oldPack);
      }
      await next.put(url, content);
    };
    for (let i = 0; i < small.length; i += 6) {
      await Promise.all(small.slice(i, i + 6).map(copy));
    }
    await Promise.all(large.map(copy));
    await next.put(directory, new Response(JSON.stringify(FILES)));
  } catch (error) {
    await caches.delete(store);
    throw error;
  }
}

scope.addEventListener("install", (event) => event.waitUntil(prepare()));
scope.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await scope.clients.claim();
      for (const key of await caches.keys()) {
        if (
          key.startsWith(legacyPrefix) ||
          (key.startsWith(prefix) && key !== store)
        ) {
          await caches.delete(key);
        }
      }
    })(),
  );
});
scope.addEventListener("message", (event) => {
  // Installed Three.js clients use the same registration and the old messages.
  if (event.data === "school-activate" || event.data === "activate-update") {
    event.waitUntil(scope.skipWaiting());
  } else if (event.data === "get-release") {
    event.source?.postMessage({ type: "winter-release", version: VERSION });
  } else if (event.data === "school-version") {
    event.source?.postMessage({ type: "school-version", version: VERSION });
  }
});
scope.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const known = names.get(url.origin + url.pathname);
  if (!known) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(store);
      const key = new URL(known.path, base).href;
      const item = await cache.match(key);
      if (item) return item;
      try {
        const data = await verified(known);
        await cache.put(key, data.clone());
        return data;
      } catch {
        if (event.request.mode === "navigate") {
          const message = await cache.match(
            new URL("index.offline.html", base).href,
          );
          if (message) return message;
        }
        return Response.error();
      }
    })(),
  );
});

export {};

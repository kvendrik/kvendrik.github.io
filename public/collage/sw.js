/* Collage works offline. The page is fetched from the network first, so a new version arrives as
   soon as there's a connection, and falls back to the saved copy when there isn't (or after 3s on a
   connection that hangs). Everything else (scripts with ?v=, fonts, icons, the export worker) never
   changes behind the same address, so it comes from the cache at once.
   What to keep is read from the app itself (the page, its stylesheet and its scripts), not a list
   kept by hand, so a new version can't forget a file. Each time the app opens online it asks for
   this again ("warm"), and the files of older versions are dropped. Photos never pass through here:
   they live in IndexedDB. */
const CACHE = "collage-v1";
const PAGE = "/collage/";
const ROOT = new URL(PAGE, self.location).href;

// every file this version of the app uses, found by reading it
async function shellFiles() {
  const found = new Set([PAGE, "/collage/manifest.webmanifest", "/collage/icon-192.png", "/collage/icon-512.png"]);
  const read = async (url) => { try { const r = await fetch(url, { cache: "no-cache" }); return r.ok ? await r.text() : ""; } catch { return ""; } };
  const add = (path, base) => {
    try {
      const u = new URL(path, base);
      if (u.origin === self.location.origin && !u.pathname.endsWith("/llms.txt")) found.add(u.pathname + u.search);
    } catch {}
  };
  const html = await read(ROOT);
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) add(m[1], ROOT);
  const scripts = [...found].filter((p) => /\.m?js(\?|$)/.test(p));
  const styles = [...found].filter((p) => /\.css(\?|$)/.test(p));
  for (const s of styles) {
    const css = await read(new URL(s, ROOT));
    for (const m of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) add(m[1], new URL(s, ROOT));
  }
  // scripts: their imports, workers and fetched files, followed one level down at a time
  const seen = new Set();
  while (scripts.length) {
    const s = scripts.shift();
    if (seen.has(s)) continue;
    seen.add(s);
    const base = new URL(s, ROOT), js = await read(base);
    for (const m of js.matchAll(/(?:import\s[^"']*?from\s*|import\(\s*|new Worker\(\s*|importScripts\(\s*|fetch\(\s*)["']([^"']+\.(?:m?js|woff2|json|png|svg)(?:\?[^"']*)?)["']/g)) {
      add(m[1], base);
      const u = new URL(m[1], base);
      if (/\.m?js$/.test(u.pathname)) scripts.push(u.pathname + u.search);
    }
  }
  return [...found];
}

async function warm() {
  const cache = await caches.open(CACHE);
  const files = await shellFiles();
  if (files.length < 4) return; // offline or a bad fetch: keep what's there
  await Promise.all(files.map(async (f) => {
    if (f !== PAGE && (await cache.match(f))) return;
    try { const r = await fetch(f, { cache: "no-cache" }); if (r.ok) await cache.put(f, r); } catch {}
  }));
  // drop files of older versions: same address, another ?v=
  const keep = new Set(files.map((f) => new URL(f, ROOT).href));
  const paths = new Set([...keep].map((h) => new URL(h).pathname));
  for (const req of await cache.keys()) {
    const u = new URL(req.url);
    if (!keep.has(u.href) && paths.has(u.pathname) && u.search) await cache.delete(req);
  }
}

self.addEventListener("install", (e) => { e.waitUntil(warm().then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("collage-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("message", (e) => { if (e.data === "warm") e.waitUntil(warm()); });

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate" && url.origin === self.location.origin && url.pathname.startsWith("/collage")) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const r = await Promise.race([fetch(req), timeout(3000)]);
        if (r.ok) cache.put(PAGE, r.clone());
        return r;
      } catch {
        return (await cache.match(PAGE)) || (await cache.match(req, { ignoreSearch: true })) || Response.error();
      }
    })());
    return;
  }
  // HEIC conversion for browsers that can't read HEIC: kept once it has been needed
  const heic = url.hostname === "cdn.jsdelivr.net" && url.pathname.includes("heic2any");
  if (url.origin !== self.location.origin && !heic) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if ((r.ok || (heic && r.type === "opaque")) && (heic || url.pathname.startsWith("/collage/") || url.pathname.startsWith("/bodega/fonts/"))) cache.put(req, r.clone());
      return r;
    } catch {
      return (await cache.match(req, { ignoreSearch: true })) || Response.error();
    }
  })());
});

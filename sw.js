/* Makau Card service worker: sirf app shell + static icons cache hote hain.
   Supabase (auth/API/storage/functions), Razorpay, Google Translate aur har non-GET request
   ko ye kabhi nahi chhuta - sab seedha network se jata hai. */
const VER = "mc-v1";
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;                       // POST/PATCH/RPC: bypass
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;        // supabase.co, razorpay, translate: bypass
  if (u.pathname.startsWith("/.well-known/")) return;   // assetlinks.json hamesha fresh
  if (r.mode === "navigate") {                          // page: network-first, offline par cached shell
    e.respondWith(fetch(r).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put("/index.html", cp)).catch(() => {}); }
      return res;
    }).catch(() => caches.match("/index.html").then(m => m || caches.match("/"))));
    return;
  }
  if (u.pathname.startsWith("/icons/") || u.pathname === "/manifest.webmanifest") {   // static: cache-first
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(r, cp)).catch(() => {}); }
      return res;
    })));
  }
  // baaki sab (sw.js, version.json etc.) default network
});

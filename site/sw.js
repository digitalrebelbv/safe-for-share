// Offline cache for the app shell. The page never sends anything, so only these files pass through here.
const CACHE = "safe-to-share-v1";
const FILES = [
  "./", "./index.html", "./styles.css", "./engine.js", "./app.js", "./manifest.webmanifest",
  "./fonts/inter-latin.woff2", "./fonts/nunito-latin.woff2", "./fonts/jetbrains-mono-latin.woff2",
  "./img/lead-with-humanity.png", "./img/urban-curry.png", "./img/digital-rebel.png",
  "./icons/favicon-32.png", "./icons/favicon-16.png", "./icons/apple-touch-icon.png",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-192.png", "./icons/maskable-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  // Pages come from the same cache version as their scripts; updates land on the next launch.
  if (req.mode === "navigate") {
    e.respondWith(caches.match("./index.html").then(hit => hit || fetch(req)));
    return;
  }

  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});

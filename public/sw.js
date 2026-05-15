// File pancingan agar Chrome mengizinkan PWA di-install
self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  console.log("Service Worker aktif!");
});

self.addEventListener("fetch", (e) => {
  // Wajib ada event fetch meskipun kosong
});

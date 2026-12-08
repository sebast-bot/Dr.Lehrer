// Einfacher Service Worker, damit man Dr.Lehrer als App auf den Startbildschirm legen kann.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});

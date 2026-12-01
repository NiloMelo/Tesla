// Service worker mínimo (necessário para instalação). Sem cache por enquanto, para nunca servir versão velha.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});

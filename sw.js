// ============================================================
// REVERSE LIFE — service worker
// Cacheia o "app shell" (HTML/CSS/JS estáticos) pra abrir mais
// rápido e funcionar minimamente offline. NUNCA intercepta
// chamadas de outra origem (Firebase, fontes do Google etc.) —
// essas sempre vão direto pra rede, pra não quebrar login,
// rolagens em tempo real ou dados das campanhas.
//
// Ao publicar uma nova versão do site, aumente o número em
// CACHE_NAME (ex: "reverse-life-v106") pra forçar os navegadores
// a buscarem os arquivos atualizados em vez de usar o cache antigo.
// ============================================================

const CACHE_NAME = "reverse-life-v209";
const FONT_CACHE = "reverse-life-fonts";      // fontes do Google: ficam guardadas para o app abrir bonito offline

const APP_SHELL = [
  "./",
  "./index.html",
  "./css/style.css",
  "./css/olympus-ui.css",
  "./css/guides.css",
  "./css/bestiary.css",
  "./css/percy-ui.css",
  "./css/zeus.css",
  "./css/hecate.css",
  "./css/drachmas.css",
  "./css/hermes.css",
  "./js/percy/marionete.js",
  "./js/percy/monster-target.js",
  "./js/percy/circe-help.js",
  "./js/percy/ares-help.js",
  "./js/ui/result-card.js",
  "./js/ui/gift-icons.js",
  "./js/percy/percy-energy.js",
  "./css/design-system.css",
  "./css/intro.css",
  "./js/ui/intro.js",
  "./js/ui/emoji-icons.js",
  "./js/ui/icon-set.js",
  "./js/base/app.js",
  "./js/campanha/campaigns.js",
  "./js/percy/guides.js",
  "./js/base/identity.js",
  "./js/base/firebase-core.js",
  "./js/base/firebase-config.js",
  "./js/base/sound.js",
  "./js/ui/dice3d.js",
  "./js/base/rules.js",
  "./js/ui/icons.js", "./js/ui/percy-item-icons.js",
  "./js/percy/olympus-data.js",
  "./js/percy/olympus-lines.js",
  "./js/percy/percy-engine.js",
  "./js/percy/atena.js", "./css/atena.css", "./css/poseidon.css", "./css/hecate.css",
  "./js/percy/percy.js",
  "./js/percy/bonds.js",
  "./js/percy/impostor.js",
  "./js/percy/percy-screens.js",
  "./css/percy-screens.css",
  "./js/ui/target-picker.js",
  "./js/campanha/combat.js",
  "./js/campanha/char-filters.js",
  "./css/char-toolbar.css",
  "./js/champ/champ.js",
  "./js/champ/champ-medals.js",
  "./js/champ/champ-honors.js",
  "./js/champ/champ-scene.js",
  "./js/champ/champ-score.js",
  "./css/champ-arena.css",
  "./css/combat.css",
  "./js/base/dialogs.js",
  "./js/percy/percy-items.js", "./js/percy/upgrades.js", "./js/percy/news.js", "./js/campanha/updates.js", "./css/updates.css",
  "./js/percy/bounty.js",
  "./js/champ/champ-perks.js",
  "./js/champ/champ-help.js",
  "./js/champ/champ-draft.js",
  "./js/champ/champ-rank.js",
  "./js/percy/divine-missions.js",
  "./js/percy/joint-missions.js",
  "./js/percy/joint-board.js",
  "./js/percy/percy-fx.js",
  "./js/ui/fx-aura.js",
  "./css/fx-aura.css",
  "./js/ui/fx-power.js",
  "./css/fx-power.css",
  "./js/campanha/scene.js",
  "./js/campanha/bestiary.js",
  "./js/campanha/monster-lore.js",
  "./js/campanha/bestiary-data.js",
  "./js/hunger/hunger-data.js",
  "./js/hunger/hunger-engine.js",
  "./js/hunger/hunger-events.js",
  "./js/hunger/hunger.js",
  "./js/hunger/hunger-arena.js",
  "./js/hunger/hunger-fx.js",
  "./js/hunger/hunger-map.js",
  "./js/ui/dice-data.js",
  "./js/base/pwa.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((u) => new Request(u, { cache: "reload" }))))
      .catch((err) => console.error("Falha ao pré-cachear o app shell:", err))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME && key !== FONT_CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // fontes do Google (folha de estilo e arquivos): usa o que já está guardado e atualiza em segundo plano
  if (event.request.method === "GET" && (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com")) {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(event.request).then((cached) => {
          const net = fetch(event.request).then((resp) => { if (resp && (resp.status === 200 || resp.type === "opaque")) cache.put(event.request, resp.clone()); return resp; }).catch(() => cached);
          return cached || net;
        })
      )
    );
    return;
  }

  // só cuida de requisições GET da própria origem do site — tudo
  // que for pro Firebase/Firestore/Auth passa direto
  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  // REDE PRIMEIRO: sempre busca a versão mais nova (sem usar o cache HTTP do
  // navegador) e guarda uma cópia. O cache só é usado quando está offline.
  // Isso evita misturar arquivos antigos e novos depois de uma atualização.
  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) =>
          cached || (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error())
        )
      )
  );
});

// clique em uma notificação: foca numa aba já aberta do site, ou abre uma nova
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("./index.html");
    })
  );
});


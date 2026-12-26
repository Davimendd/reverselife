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

const CACHE_NAME = "reverse-life-v120";
const FONT_CACHE = "reverse-life-fonts";      // fontes do Google: ficam guardadas para o app abrir bonito offline

const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./olympus-ui.css",
  "./guides.css",
  "./bestiary.css",
  "./percy-ui.css",
  "./circe-help.js",
  "./ares-help.js",
  "./result-card.js",
  "./gift-icons.js",
  "./percy-energy.js",
  "./design-system.css",
  "./intro.css",
  "./intro.js",
  "./emoji-icons.js",
  "./icon-set.js",
  "./app.js",
  "./campaigns.js",
  "./guides.js",
  "./identity.js",
  "./firebase-core.js",
  "./firebase-config.js",
  "./sound.js",
  "./dice3d.js",
  "./rules.js",
  "./icons.js",
  "./olympus-data.js",
  "./olympus-lines.js",
  "./percy-engine.js",
  "./atena.js", "./atena.css",
  "./percy.js",
  "./bonds.js",
  "./impostor.js",
  "./percy-screens.js",
  "./percy-screens.css",
  "./target-picker.js",
  "./combat.js",
  "./champ.js",
  "./champ-medals.js",
  "./champ-honors.js",
  "./champ-scene.js",
  "./champ-score.js",
  "./champ-arena.css",
  "./combat.css",
  "./dialogs.js",
  "./percy-items.js",
  "./champ-perks.js",
  "./champ-help.js",
  "./champ-draft.js",
  "./champ-rank.js",
  "./divine-missions.js",
  "./percy-fx.js",
  "./fx-aura.js",
  "./fx-aura.css",
  "./scene.js",
  "./bestiary.js",
  "./monster-lore.js",
  "./bestiary-data.js",
  "./hunger-data.js",
  "./hunger-engine.js",
  "./hunger-events.js",
  "./hunger.js",
  "./hunger-arena.js",
  "./hunger-fx.js",
  "./hunger-map.js",
  "./dice-data.js",
  "./pwa.js",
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


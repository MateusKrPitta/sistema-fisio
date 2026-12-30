// Service Worker para FisMovie PWA (Lightweight, Safe & Lock-Screen Web Push)
const CACHE_NAME = 'fismovie-pwa-v5';
const OFFLINE_URL = '/offline';

const PRECACHE_ASSETS = [
  '/offline',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png',
];

// Install: Pré-armazena apenas os ativos essenciais de emergência
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch(() => {});
    })
  );
  self.skipWaiting();
});

// Activate: Limpa caches legados
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch: Apenas intercepta se a navegação falhar por estar sem internet (Fallback Offline)
// NUNCA duplica requisições e NUNCA intercepta arquivos internos de compilação (_next)
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Apenas requisições GET normais
  if (request.method !== 'GET') return;
  if (!request.url.startsWith('http')) return;

  const url = new URL(request.url);

  // Ignora chamadas de API, hot reload, dev server e chunks dinâmicos
  if (
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/_next') ||
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1' ||
    url.port === '3000' ||
    url.port === '3001' ||
    url.port === '3333'
  ) {
    return; // Pass-through direto e nativo do navegador
  }

  // Se for navegação de página HTML, tenta a rede; se falhar (sem internet), serve o /offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedFallback = await cache.match(OFFLINE_URL);
        return cachedFallback || new Response('Offline', { status: 503, statusText: 'Offline' });
      })
    );
  }
});

// Web Push: Exibe notificação nativa na tela de bloqueio do celular/desktop mesmo com o app fechado
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {
    title: 'FisMovie',
    body: 'Você recebeu uma nova notificação.',
    url: '/notifications',
    tag: 'fismovie-general-' + Date.now(),
    timestamp: Date.now(),
  };

  try {
    const parsed = event.data.json();
    payload = {
      title: parsed.title || payload.title,
      body: parsed.body || payload.body,
      url: parsed.url || payload.url,
      tag: parsed.tag || payload.tag,
      timestamp: parsed.timestamp || Date.now(),
    };
  } catch {
    try {
      payload.body = event.data.text() || payload.body;
    } catch {
      // fallback default
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
      tag: payload.tag,
      renotify: true,
      silent: false,
      vibrate: [200, 100, 200],
      timestamp: payload.timestamp,
      data: { url: payload.url },
    })
  );
});

// Ao tocar na notificação, foca a aba existente do FisMovie ou abre direto na tela do evento
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/notifications';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(targetUrl).catch(() => client);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

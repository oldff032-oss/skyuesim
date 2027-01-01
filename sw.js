// sw.js — Signal service worker (v120).
//
// Стратегiя:
//   • маленький precache (тiльки оболонка додатку) — швидка установка;
//   • навiгацiя: network-first з таймаутом, далi кеш, далi /offline.html;
//   • статика (css/js/шрифти/зображення): stale-while-revalidate — миттєво
//     з кешу, оновлення у фонi;
//   • /api/* нiколи не кешується — данi акаунта завжди свiжi.

const VERSION = 'signal-v145-cosmic8100';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const NAV_TIMEOUT = 3500;

// Мiнiмальна оболонка: те, що потрiбно, щоб вiдкрити додаток офлайн.
const SHELL = [
  '/index.html',
  '/welcome.html',
  '/login.html',
  '/register-email.html',
  '/verify-code.html',
  '/account-created.html',
  '/set-password.html',
  '/security.html',
  '/security-setup.html',
  '/security-pin.html',
  '/security-pattern.html',
  '/security-recovery.html',
  '/dashboard.html',
  '/profile.html',
  '/plans.html',
  '/theme.js',
  '/theme.css',
  '/usage.html',
  '/travel-assistant.html',
  '/esim-topup.html',
  '/family-share.html',
  '/notifications.html',
  '/activity.html',
  '/savings.html',
  '/family-center.html',
  '/signal-universe.html',
  '/signal-passport.html',
  '/signal-club.html',
  '/smart-assist.html',
  '/family-trip.html',
  '/wallet-pass.html',
  '/rescue-mode.html',
  '/esim-management.html',
  '/offline-esim.html',
  '/offline-esim.js',
  '/offline.html',
  '/style.css',
  '/signal-v5.css',
  '/experience.css',
  '/assets/fonts.css',
  '/pwa.js',
  '/config.js',
  '/experience.js',
  '/i18n.js',
  '/cosmic.css',
  '/support.css',
  '/profile.css',
  '/admin-theme.css',
  '/security.css',
  '/manifest.json',
  '/assets/logo.webp',
'/assets/logo-signal-glow.png',
  '/icon-192.png',
];

const STATIC_EXTENSIONS = /\.(?:css|js|mjs|woff2?|ttf|otf|png|jpe?g|webp|avif|svg|ico|json|webmanifest)$/i;

// Файли, якi мають оновлюватися негайно пiсля деплою: локалiзацiя, тема,
// режим технiчних робiт i сам PWA-скрипт. Для них — network-first.
const NETWORK_FIRST = new Set([
  '/pwa.js',
  '/config.js',
  '/i18n.js',
  '/style.css',
  '/signal-v5.css',
  '/experience.css',
  '/experience.js',
  '/signal-pattern.js',
  '/admin-common.js',
  '/dashboard-polish.js',
'/home-destinations.js',
  '/manifest.json',
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => { /* частковий прогрів не має ламати установку */ }),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Зворотна сумiснiсть: адмiнка просить скинути критичнi файли.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'REFRESH_CRITICAL') return;
  const assets = (event.data.assets || []).filter((item) => typeof item === 'string' && item.startsWith('/'));
  event.waitUntil((async () => {
    const cache = await caches.open(RUNTIME_CACHE);
    await Promise.all(assets.map((path) => cache.delete(path)));
  })());
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NAV_TIMEOUT);
  try {
    const response = await fetch(request, { signal: controller.signal });
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await caches.match(request)) || (await caches.match('/offline.html')) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  return cached || (await network) || Response.error();
}

async function networkFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (NETWORK_FIRST.has(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (STATIC_EXTENSIONS.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(self.registration.showNotification(data.title || 'Нове повідомлення', {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag || 'signal-update',
    renotify: false,
    requireInteraction: data.requireInteraction === true,
    actions: Array.isArray(data.actions) ? data.actions.slice(0, 2) : [],
    data: { url: data.url || '/dashboard.html' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const actionUrl = event.action === 'topup' ? '/esim-topup.html' : event.action === 'usage' ? '/usage.html' : event.notification.data?.url;
  const target = new URL(actionUrl || '/dashboard.html', self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    const existing = windows.find((client) => client.url.startsWith(self.location.origin));
    if (existing) { existing.navigate(target); return existing.focus(); }
    return clients.openWindow(target);
  }));
});

/* Barni Service Worker v2 — Web Push (Android Chrome & iOS Safari 16.4+ PWA) */

const SW_VERSION = 'barni-sw-v2';

function sanitizeSameOriginPath(raw) {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (
    !trimmed ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\')
  ) {
    return '/';
  }
  try {
    const resolved = new URL(trimmed, self.location.origin);
    if (resolved.origin !== self.location.origin) return '/';
    return resolved.pathname + resolved.search + resolved.hash;
  } catch {
    return '/';
  }
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith('miamor-') ||
                key.startsWith('barmy-') ||
                (key.startsWith('barni-sw-') && key !== SW_VERSION)
            )
            .map((key) => caches.delete(key))
        )
      )
      .catch(() => undefined)
      .then(() => self.clients.claim())
  );
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  const payload = {
    title: 'עדכון חדש',
    body: 'התקבל עדכון חדש מהחצי השני שלך 💌',
    url: '/',
    tag: 'barni-update',
    timestamp: undefined,
  };

  try {
    const parsed = event.data.json();
    if (parsed && typeof parsed === 'object') {
      if (typeof parsed.title === 'string' && parsed.title.trim()) {
        payload.title = parsed.title.trim();
      }
      if (typeof parsed.body === 'string' && parsed.body.trim()) {
        payload.body = parsed.body.trim();
      }
      const candidateUrl =
        typeof parsed.url === 'string'
          ? parsed.url
          : parsed.data && typeof parsed.data.url === 'string'
          ? parsed.data.url
          : '/';
      payload.url = sanitizeSameOriginPath(candidateUrl);
      if (typeof parsed.tag === 'string' && parsed.tag.trim()) {
        payload.tag = parsed.tag.trim();
      }
      if (
        typeof parsed.timestamp === 'number' &&
        Number.isFinite(parsed.timestamp) &&
        parsed.timestamp > 0
      ) {
        payload.timestamp = parsed.timestamp;
      }
    }
  } catch {
    try {
      const text = event.data.text();
      if (text && text.trim()) payload.body = text.trim();
    } catch {
      // Fall back to default body
    }
  }

  const options = {
    body: payload.body,
    dir: 'rtl',
    lang: 'he',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-heart-96.png',
    tag: payload.tag || 'barni-update',
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: sanitizeSameOriginPath(payload.url) },
  };

  if (payload.timestamp !== undefined) {
    options.timestamp = payload.timestamp;
  }

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const rawPath =
    event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/';
  const safePath = sanitizeSameOriginPath(rawPath);
  const targetUrl = new URL(safePath, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      const sameOriginClients = clientList.filter((client) => {
        if (!client || typeof client.url !== 'string') return false;
        try {
          return new URL(client.url).origin === self.location.origin;
        } catch {
          return false;
        }
      });

      const existingClient =
        sameOriginClients.find((c) => c.focused) ||
        sameOriginClients.find((c) => c.visibilityState === 'visible') ||
        sameOriginClients[0];

      if (existingClient) {
        try {
          let targetClient = existingClient;
          if (
            'navigate' in existingClient &&
            typeof existingClient.navigate === 'function' &&
            existingClient.url !== targetUrl
          ) {
            try {
              const navigated = await existingClient.navigate(targetUrl);
              if (navigated) {
                targetClient = navigated;
              }
            } catch {
              // Frozen mobile tab may reject navigate — still try focusing it
            }
          }
          if (
            'focus' in targetClient &&
            typeof targetClient.focus === 'function'
          ) {
            const focused = await targetClient.focus();
            if (focused) return focused;
          }
        } catch {
          // Focus/navigate failed on frozen or discarded tab — fall back to openWindow
        }
      }

      if (typeof self.clients.openWindow === 'function') {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })()
  );
});

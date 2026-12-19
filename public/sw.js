/* Barni Service Worker — Web Push (Android Chrome & iOS Safari 16.4+ PWA) */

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
            .filter((key) => key.startsWith('miamor-') || key.startsWith('barmy-'))
            .map((key) => caches.delete(key))
        )
      )
      .catch(() => undefined)
      .then(() => self.clients.claim())
  );
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {
    title: 'Barni 💌',
    body: 'התקבל עדכון חדש מהחצי השני שלך',
    url: '/',
    tag: 'barni-update',
  };

  try {
    const parsed = event.data.json();
    if (parsed && typeof parsed === 'object') {
      if (typeof parsed.title === 'string') payload.title = parsed.title;
      if (typeof parsed.body === 'string') payload.body = parsed.body;
      if (
        typeof parsed.url === 'string' &&
        parsed.url.startsWith('/') &&
        !parsed.url.startsWith('//')
      ) {
        payload.url = parsed.url;
      }
      if (typeof parsed.tag === 'string') payload.tag = parsed.tag;
    }
  } catch {
    const text = event.data.text();
    if (text) payload.body = text;
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      dir: 'rtl',
      lang: 'he',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: payload.tag || 'barni-update',
      renotify: true,
      vibrate: [120, 60, 120],
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || '/';
  const safePath =
    typeof rawUrl === 'string' && rawUrl.startsWith('/') && !rawUrl.startsWith('//')
      ? rawUrl
      : '/';
  const absoluteUrl = new URL(safePath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            if ('navigate' in client && typeof client.navigate === 'function') {
              try {
                await client.navigate(absoluteUrl);
              } catch {
                // Frozen iOS PWA tab may reject navigate — still focus it
              }
            }
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(absoluteUrl);
        }
        return undefined;
      })
  );
});

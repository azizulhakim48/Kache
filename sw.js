const CACHE_NAME = 'kache-pwa-v3';

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

// Real Background Web Push notification (unique tag so Chrome never swallows back-to-back messages)
self.addEventListener('push', event => {
  let data = { title: 'Kache', body: 'New message', room_id: null };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (e) {
    try { data.body = event.data.text(); } catch (_) {}
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Kache', {
      body: data.body || 'New message',
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: 'kache-' + (data.room_id || 'msg') + '-' + Date.now(),
      renotify: true,
      vibrate: [120, 60, 120],
      data: { room_id: data.room_id || null }
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('/');
    })
  );
});
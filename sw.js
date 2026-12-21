const CACHE_NAME = 'kache-pwa-v5';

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

// Real Background Web Push notification (messages + incoming calls with direct Answer/Decline buttons)
self.addEventListener('push', event => {
  let data = { title: 'Kache', body: 'New message', room_id: null };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (e) {
    try { data.body = event.data.text(); } catch (_) {}
  }

  const bodyText = String(data.body || 'New message');
  const isCall = /incoming\s+(audio|video)\s+call/i.test(bodyText);

  const options = {
    body: bodyText,
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: (isCall ? 'kache-call-' : 'kache-') + (data.room_id || 'msg') + '-' + Date.now(),
    renotify: true,
    requireInteraction: isCall,
    vibrate: isCall ? [450, 180, 450, 180, 450] : [120, 60, 120],
    data: {
      room_id: data.room_id || null,
      is_call: isCall,
      call_id: data.call_id || null,
      peer_id: data.peer_id || null
    }
  };

  if (isCall) {
    options.actions = [
      { action: 'answer', title: '✅ Answer' },
      { action: 'decline', title: '❌ Decline' }
    ];
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Kache', options)
  );
});

self.addEventListener('notificationclick', event => {
  const notif = event.notification;
  const action = event.action;
  const data = notif.data || {};
  notif.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async list => {
      if (action === 'decline') {
        for (const client of list) {
          client.postMessage({ type: 'CALL_ACTION', action: 'decline', data });
        }
        return;
      }
      if (list.length > 0) {
        const client = list[0];
        if ('focus' in client) await client.focus();
        if (action === 'answer') {
          client.postMessage({ type: 'CALL_ACTION', action: 'answer', data });
        }
        return;
      }
      if (self.clients.openWindow) {
        const url = action === 'answer' && data.room_id ? `/?call_answer=1&room=${encodeURIComponent(data.room_id)}` : '/';
        return self.clients.openWindow(url);
      }
    })
  );
});
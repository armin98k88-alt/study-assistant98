// کش کردن فایل‌های اصلی برای اجرای کاملاً آفلاین در اندروید
const CACHE_NAME = 'study-assistant-offline-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// نصب سرویس‌ورکر و ذخیره فایل‌های اصلی در حافظه گوشی
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch(() => {});
    })
  );
  self.skipWaiting();
});

// فعال‌سازی و پاکسازی کش‌های قدیمی
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// پاسخ‌گویی به درخواست‌ها حتی در حالت آفلاین (بدون اینترنت)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});

// نمایش اعلان سیستمی اندروید هنگام زنگ هشدار
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_STUDY_NOTIFICATION') {
    const { title, body, tag } = event.data;
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        tag: tag || 'study-alarm',
        renotify: true,
        requireInteraction: true,
        vibrate: [400, 200, 400, 200, 400],
        dir: 'rtl',
        lang: 'fa'
      })
    );
  }
});

// کلیک روی اعلان، کاربر را به برنامه بازمی‌گرداند
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('./index.html');
    })
  );
});

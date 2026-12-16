
const CACHE_NAME = "passion-ams-v4";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./passion_ams_192x192.png",
  "./passion_ams_512x512.png",
  "./ams-hero.jpg"
];

// تثبيت النسخة الجديدة
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES_TO_CACHE))
  );

  self.skipWaiting();
});

// حذف النسخ القديمة
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key =>
            key.startsWith("passion-ams-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// الإنترنت أولاً، ثم النسخة المخزنة عند انقطاع الاتصال
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();

          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, copy);
          });
        }

        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// Firebase Cloud Messaging
importScripts(
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyC6QBYuhOVv99tBR-mE89rvm7dx94C_o8A",
  authDomain: "passion-ams.firebaseapp.com",
  projectId: "passion-ams",
  storageBucket: "passion-ams.firebasestorage.app",
  messagingSenderId: "331591442240",
  appId: "1:331591442240:web:23943da606e8793dcea4a5",
  measurementId: "G-L3KRZ7DWXK"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(payload => {
  const title = payload.notification?.title || "PASSION AMS";

  const options = {
    body: payload.notification?.body ||
      "لديك إشعار جديد من الجمعية",
    icon: "./passion_ams_192x192.png",
    badge: "./passion_ams_192x192.png",
    data: {
      url: payload.data?.url || "./"
    }
  };

  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || "./",
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(windowClients => {
      for (const client of windowClients) {
        if (
          client.url.startsWith(self.location.origin) &&
          "focus" in client
        ) {
          return client.focus();
        }
      }

      return clients.openWindow(targetUrl);
    })
  );
});

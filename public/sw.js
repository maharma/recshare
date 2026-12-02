// Tipster service worker.
// - Pages and API calls always go to the network (they're personal and change often), with an
//   offline page as the fallback when there's no connection.
// - Next.js build assets (/_next/static, content-hashed and immutable) and icons are cached
//   so the app shell loads fast on repeat visits (not on localhost, where dev assets aren't hashed).
// - Push notifications from the server are shown, and tapping one opens the page it's about.

// v2: drops the old heart icons cached under /icons/ (see ICON_VERSION in lib/appIcon.tsx).
const VERSION = "v2";
const STATIC_CACHE = `recshare-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll([OFFLINE_URL])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (self.location.hostname === "localhost") return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res.ok) cache.put(request, res.clone());
        return res;
      }),
    );
  }
});

// Payload from lib/push.ts: { title, body, url, tag, badge? }
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const jobs = [
    // Always show something: browsers (Safari especially) revoke push for sites that push silently.
    self.registration.showNotification(data.title || "Tipster", {
      body: data.body || "You have a new notification",
      icon: "/icons/192.png?v=2", // keep ?v= equal to ICON_VERSION in lib/appIcon.tsx
      tag: data.tag,
      data: { url: data.url || "/notifications" },
    }),
  ];
  if (typeof data.badge === "number" && self.navigator.setAppBadge) {
    jobs.push(self.navigator.setAppBadge(data.badge).catch(() => {}));
  }
  event.waitUntil(Promise.all(jobs));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/notifications", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
      // Reuse an open Tipster window if there is one, otherwise open the app.
      const win = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (win) {
        await win.focus();
        return win.navigate(target).catch(() => self.clients.openWindow(target));
      }
      return self.clients.openWindow(target);
    }),
  );
});

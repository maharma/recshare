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
    event.respondWith(navigate(event));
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

// --- Launch splash ---
// Opening the app runs the sign-in check and server render before the first byte, which can show a blank screen
// for a few seconds. When no Tipster window is on screen (a launch, not a reload or a link inside the app), answer at
// once with a splash page and start loading the real page in the background. The splash then replaces itself with
// the same URL, and that navigation gets the page already loading. The browser keeps the splash on screen until the
// real page can paint.
const pending = new Map(); // url -> { response: Promise<Response>, at: ms, done: () => void }
const PENDING_TTL = 30_000;
const NO_SPLASH = ["/auth", "/api", "/email"];

async function navigate(event) {
  const { request } = event;
  const offline = () => caches.match(OFFLINE_URL);
  const now = Date.now();
  for (const [url, p] of pending) {
    if (now - p.at > PENDING_TTL) {
      pending.delete(url);
      p.done();
    }
  }

  // The splash's own replace() navigation: hand over the page that's already loading.
  const started = pending.get(request.url);
  if (started) {
    pending.delete(request.url);
    started.done();
    return started.response.catch(() => fetch(request)).catch(offline);
  }

  const path = new URL(request.url).pathname;
  // Only windows on screen count: a Tipster tab left in the background (or an app window the OS kept in memory) must
  // not stop a launch from getting the splash.
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const onScreen = windows.some((w) => w.visibilityState === "visible");
  if (onScreen || NO_SPLASH.some((p) => path === p || path.startsWith(p + "/"))) {
    return fetch(request).catch(offline);
  }

  const response = fetch(request);
  response.catch(() => {}); // handled when the splash's navigation picks it up
  // Keep the worker alive until the splash's navigation picks the page up: a stopped worker loses it, and the splash
  // would then wait on a second request from scratch.
  let done = () => {};
  event.waitUntil(
    new Promise((resolve) => {
      done = resolve;
      setTimeout(resolve, PENDING_TTL);
    }),
  );
  pending.set(request.url, { response, at: now, done });
  return new Response(SPLASH_HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// Keep in step with app/loading.tsx and the colours in app/globals.css.
const SPLASH_HTML = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#faf8f5">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#131110">
<title>Tipster</title>
<style>
  :root { --bg: #faf8f5; --ink: #1c1917; --accent: #e8590c; color-scheme: light dark; }
  @media (prefers-color-scheme: dark) { :root { --bg: #131110; --ink: #f5f5f4; --accent: #fb8a3c; } }
  html, body { margin: 0; height: 100%; background: var(--bg); color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; }
  .logo { width: 64px; height: 64px; border-radius: 16px; background: var(--accent); display: flex;
    align-items: center; justify-content: center; font-size: 30px;
    box-shadow: 0 10px 15px -3px color-mix(in srgb, var(--accent) 30%, transparent);
    animation: pulse 2s cubic-bezier(.4,0,.6,1) infinite; }
  .name { font-size: 20px; font-weight: 700; letter-spacing: -0.025em; }
  .dots { display: flex; gap: 6px; }
  .dots span { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); animation: bounce 1s infinite; }
  .dots span:nth-child(2) { animation-delay: 150ms; } .dots span:nth-child(3) { animation-delay: 300ms; }
  @keyframes pulse { 50% { opacity: .5; } }
  @keyframes bounce { 0%, 100% { transform: translateY(-25%); animation-timing-function: cubic-bezier(.8,0,1,1); }
    50% { transform: none; animation-timing-function: cubic-bezier(0,0,.2,1); } }
</style>
</head><body role="status" aria-label="Loading Tipster">
<div class="logo">⭐</div><div class="name">Tipster</div><div class="dots" aria-hidden="true"><span></span><span></span><span></span></div>
<script>location.replace(location.href);</script>
</body></html>`;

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

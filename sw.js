// Lockspace service worker: only shows push notifications (daily reminders and admin announcements). It does not cache pages,
// so site updates keep loading exactly as before.
// Version 4.6.1: pages call registration.update() on each visit so phones pick up icon changes.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("push", event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data?.text() || "" }; }
  event.waitUntil(self.registration.showNotification(data.title || "Lockspace", {
    body: data.body || "",
    tag: typeof data.tag === "string" && data.tag.startsWith("lockspace-") ? data.tag : "lockspace-daily-reminder",
    renotify: true,
    // `icon` is the large picture on the right of an Android notification. Without one, Chrome draws a grey letter circle ("L"),
    // so we pass a fully transparent image to leave that spot empty; the app icon already shows on the left.
    icon: new URL("public/notification-blank.png?v=2", self.registration.scope).href,
    // The badge is the small status-bar icon; Android only uses its alpha channel, so it is the Lockspace logo as a white silhouette on transparent.
    badge: new URL("public/badge-96.png?v=3", self.registration.scope).href,
    data: { url: new URL(data.url || "./", self.registration.scope).href }
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = event.notification.data?.url || self.registration.scope;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    // Admin-console pushes open admin.html; member pushes reuse any open member page.
    const target = new URL(url);
    const same = windows.find(client => new URL(client.url).pathname === target.pathname);
    if (same) return same.focus();
    const adminTarget = target.pathname.endsWith("/admin.html");
    const open = !adminTarget && windows.find(client => client.url.startsWith(self.registration.scope) && !new URL(client.url).pathname.endsWith("/admin.html"));
    if (open) return open.focus();
    return self.clients.openWindow(url);
  })());
});

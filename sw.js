// Lockspace service worker: only shows push notifications (daily reminders and admin announcements). It does not cache pages,
// so site updates keep loading exactly as before.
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
    icon: "public/notification-blank.png",
    // The badge is the small status-bar icon; Android only uses its alpha channel, so it must be a white lock on transparent.
    badge: "public/badge-96.png",
    data: { url: new URL(data.url || "./", self.registration.scope).href }
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = event.notification.data?.url || self.registration.scope;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = windows.find(client => client.url.startsWith(self.registration.scope));
    if (open) return open.focus();
    return self.clients.openWindow(url);
  })());
});

// Shows new-order notifications for the studio, even when it isn't open.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // Show the fallback text below.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "New order", {
      body: message.body || "Open the studio to see it.",
      tag: message.tag,
      icon: "/icon.png",
      data: { url: message.url || "/studio/orders" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then(async (windows) => {
      const open = windows.find((w) => new URL(w.url).pathname.startsWith("/studio"));
      if (!open) return self.clients.openWindow(url);
      await open.focus();
      return open.navigate(url);
    }),
  );
});

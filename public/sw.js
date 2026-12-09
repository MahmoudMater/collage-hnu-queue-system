// Only here so a phone can show the turn reminder: mobile browsers refuse a
// notification made by the page itself. It caches nothing and handles no requests.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => {
      const open = tabs.find((tab) => tab.url === url) ?? tabs[0];
      return open ? open.focus() : self.clients.openWindow(url);
    }),
  );
});

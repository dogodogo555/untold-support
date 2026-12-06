// UNTOLD Mod service worker: shows moderator notifications and opens the right tab when tapped.
// It caches nothing, so the page is always the latest version and no story ever sits on disk.
const VIEWS = ['review', 'reports', 'comments', 'commentReports'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const view = VIEWS.includes(data.view) ? data.view : 'review';
  const count = Number.isInteger(data.count) ? data.count : null;
  event.waitUntil(Promise.all([
    self.registration.showNotification(String(data.title || 'UNTOLD'), {
      body: String(data.body || ''),
      // One notification at a time: a newer one replaces the last.
      tag: 'untold-queue',
      renotify: true,
      icon: 'icon-192.png',
      data: { view },
    }),
    count !== null && self.navigator.setAppBadge
      ? (count > 0 ? self.navigator.setAppBadge(count) : self.navigator.clearAppBadge()).catch(() => {})
      : null,
  ]));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const view = VIEWS.includes(event.notification.data?.view) ? event.notification.data.view : 'review';
  const url = new URL(`./?view=${view}`, self.registration.scope).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.registration.scope)) {
        await client.focus();
        return client.navigate ? client.navigate(url) : undefined;
      }
    }
    return self.clients.openWindow(url);
  })());
});

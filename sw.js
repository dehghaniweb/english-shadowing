// Service worker: برنامه فوراً از حافظهٔ گوشی باز می‌شود (stale-while-revalidate) و در پس‌زمینه نسخهٔ تازه گرفته می‌شود.
// فقط درخواست‌های GET هم‌مبدأ کش می‌شوند؛ درخواست‌های POST به Apps Script دست‌نخورده می‌روند.
const C = 'shadowing-shell-v21';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(function (c) { return c.addAll([new Request('./', { cache: 'reload' }), new Request('index.html', { cache: 'reload' })]); }).catch(function () {}));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function tag(r) { return r ? (r.headers.get('etag') || r.headers.get('last-modified') || '') : ''; }
function notify() { self.clients.matchAll().then(function (cs) { cs.forEach(function (c) { c.postMessage('upd'); }); }); }
self.addEventListener('fetch', function (e) {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(C).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (hit) {
      const net = fetch(r, { cache: 'no-cache' }).then(function (res) {
        if (res && res.ok) {
          const was = tag(hit), now = tag(res);
          c.put(r, res.clone());
          if (hit && was && now && was !== now) notify();
        }
        return res;
      }).catch(function () { return null; });
      if (hit) { e.waitUntil(net); return hit; }
      return net.then(function (res) { return res || c.match('index.html') || c.match('./') || Response.error(); });
    });
  }));
});

/* Study Hub — 오프라인 캐시 서비스 워커
   파일을 고쳐 올릴 때는 CACHE 이름의 v 숫자를 올려 주세요(v2, v3 …). */
var CACHE = 'study-hub-v1';
var CORE = [
  './',
  './index.html',
  './styles.css',
  './data-history.js',
  './data-arch.js',
  './data-safety.js',
  './data-zh.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      var reqs = CORE.map(function (u) { return new Request(u, { cache: 'reload' }); });
      return cache.addAll(reqs).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      // 이 앱이 만든 이전 버전 캐시만 지운다(같은 도메인의 다른 앱 캐시는 건드리지 않음)
      return Promise.all(keys.filter(function (k) { return k.indexOf('study-hub-') === 0 && k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* 온라인일 때 새 파일을 먼저 받고, 실패하면 캐시로 돌아간다 */
  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200 && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});

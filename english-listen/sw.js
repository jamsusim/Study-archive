/* 오프라인에서도 열리도록 핵심 파일을 저장해 두는 서비스 워커
   파일을 고쳐서 올릴 때는 아래 CACHE 이름의 v 숫자와 index.html 의 ?v= 숫자를 함께 올려 주세요. */
var CACHE = 'english-listen-v3';
var ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/styles.css?v=3',
  './assets/data.js?v=3',
  './assets/core.js?v=3',
  './assets/app.js?v=3',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      var reqs = ASSETS.map(function (u) { return new Request(u, { cache: 'reload' }); });
      return cache.addAll(reqs).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('english-listen-') === 0 && k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // YouTube·썸네일 등 바깥 주소는 그대로 지나가게 둔다
  if (url.pathname.indexOf(self.registration.scope.replace(location.origin, '')) !== 0) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }

  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || Response.error(); });
    })
  );
});

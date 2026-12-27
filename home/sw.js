/* 오늘의 학습 홈 서비스 워커
   - 화면을 열 때: 인터넷이 되면 새 index.html을 먼저 받고(업데이트가 바로 보임), 안 되면 저장해 둔 화면으로 연다.
   - 아이콘·매니페스트 같은 파일: 저장해 둔 것을 바로 쓰고 뒤에서 새 파일로 슬쩍 바꿔 둔다.
   파일을 고쳐 올릴 때는 아래 CACHE 이름의 v 숫자를 올려 주세요(v2, v3 …). */
var CACHE = 'study-home-v1';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // 브라우저 HTTP 캐시에 남은 옛 파일을 쓰지 않도록 새로 받아 온다
      var reqs = ASSETS.map(function (u) { return new Request(u, { cache: 'reload' }); });
      return cache.addAll(reqs).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k.indexOf('study-home-') === 0 && k !== CACHE; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) { return hit || caches.match('./'); });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
      if (hit) {
        net.catch(function () {});
        return hit;
      }
      return net.catch(function () { return hit; });
    })
  );
});

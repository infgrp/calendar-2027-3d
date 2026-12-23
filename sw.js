// 앱 설치용 서비스 워커: 이 사이트 파일은 새것 먼저(안 되면 저장본), 글꼴·Babylon.js 는 저장본 먼저.
// 구글 로그인·캘린더 API 는 손대지 않는다.
const V = 'cal3d-v3';
const SHELL = ['./', './index.html', './widget.html', './holidays.js', './glass.js', './manifest.webmanifest', './widget.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(V).then((ca) => ca.put(req, c)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))));
  } else if (CDN.includes(u.hostname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then((ca) => ca.put(req, c)); } return r; })));
  }
});

// 오프라인 실행용 서비스 워커: 페이지는 네트워크 우선, 빌드 자산·글꼴은 캐시 우선
const C = 'ashen-crown-v1';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', './manifest.webmanifest', './icon-192.png']))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const put = res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; };
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(put).catch(() => caches.match(r).then(m => m || caches.match('./')))); return; }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(put)));
});

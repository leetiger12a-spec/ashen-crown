// 오프라인 실행용 서비스 워커: 페이지는 네트워크 우선(브라우저 HTTP 캐시도 건너뜀: 배포 직후 새로고침해도 옛 화면이 10분간 남던 문제), 빌드 자산·글꼴은 캐시 우선
const C3 = 'ashen-crown-3d', C = 'ashen-crown-v2';   // v2: 시험 페이지(lab/)의 옛 파일이 캐시에 남던 것 지움
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', './manifest.webmanifest', './icon-192.png']))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== C3).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.pathname.includes('/lab/3d/') && u.searchParams.has('h')) {   // 게임 3D 파일: 주소에 내용 표시가 있어 저장해 두고 씀. 새 내용이 오면 같은 파일의 옛것은 지움(12-23)
    e.respondWith(caches.open(C3).then(async c => { const m = await c.match(r); if (m) return m; const res = await fetch(r); if (res.ok) { const cp = res.clone(); e.waitUntil(c.delete(r, { ignoreSearch: true }).then(() => c.put(r, cp)).catch(() => {})); } return res; })); return;
  }
  if (u.pathname.includes('/lab/')) return;   // 시험 페이지는 캐시 안 함(동작 자료 목록이 처음 받은 판으로 굳어 새 동작이 안 보이던 문제, 12-11)
  const put = res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; };
  if (r.mode === 'navigate') { e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(put).catch(() => caches.match(r).then(m => m || caches.match('./')))); return; }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(put)));
});

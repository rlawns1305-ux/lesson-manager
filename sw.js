/* ================================================
   sw.js -- Service Worker (오프라인 + 캐시)
   ================================================ */

const CACHE = 'lesson-mgr-v1';

// 앱 쉘: 로컬 파일 (반드시 캐싱)
const SHELL = [
  './',
  './index.html',
  './css/style.css',
  './js/data.js',
  './js/app.js',
  './js/dashboard.js',
  './js/members.js',
  './js/lessons.js',
  './js/fees.js',
  './js/messages.js',
  './js/settings.js',
  './js/excel.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// CDN 리소스 (네트워크 우선, 실패 시 캐시)
const CDN_URLS = [
  'https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.2/css/bootstrap.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/bootstrap-icons/1.11.3/font/bootstrap-icons.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.2/js/bootstrap.bundle.min.js',
  'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'
];

// 설치: 앱 쉘 + CDN 캐싱
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => {
      // 로컬 파일 캐싱
      const shellPromise = cache.addAll(SHELL).catch(err => {
        console.warn('[SW] shell cache error:', err);
      });
      // CDN 파일 캐싱 (실패해도 설치 진행)
      const cdnPromises = CDN_URLS.map(url =>
        fetch(url).then(res => cache.put(url, res)).catch(() => {})
      );
      return Promise.all([shellPromise, ...cdnPromises]);
    }).then(() => self.skipWaiting())
  );
});

// 활성화: 이전 캐시 삭제
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 요청 처리 전략
self.addEventListener('fetch', e => {
  const url = e.request.url;

  // 로컬 파일: 캐시 우선 (Cache First)
  if (url.startsWith(self.location.origin) || url.includes('/ClaudeWork')) {
    e.respondWith(
      caches.match(e.request).then(cached => {
        if (cached) return cached;
        return fetch(e.request).then(res => {
          if (res && res.status === 200) {
            caches.open(CACHE).then(c => c.put(e.request, res.clone()));
          }
          return res;
        }).catch(() => caches.match('./index.html'));
      })
    );
    return;
  }

  // CDN: 네트워크 우선, 실패 시 캐시 (Stale-While-Revalidate)
  if (CDN_URLS.some(cdn => url.startsWith(cdn.split('/').slice(0,3).join('/')))) {
    e.respondWith(
      caches.open(CACHE).then(cache =>
        fetch(e.request).then(res => {
          cache.put(e.request, res.clone());
          return res;
        }).catch(() => cache.match(e.request))
      )
    );
  }
});

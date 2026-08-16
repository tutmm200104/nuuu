// Service Worker 版本号，用于触发更新
const CACHE_NAME = 'spb-mobile-v2';
const ASSETS_TO_CACHE = [
  './index.html',
  './icon.svg',
  './manifest.json',
  './css/global.css',
  './css/base-mobile.css',
  './js/system.js',
  './js/utils.js',
  './js/api.js',
  './js/db.js'
  // 具体的图片和应用文件会在运行时动态缓存，或根据需要添加
];

// 安装阶段：缓存关键资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Caching all: app shell and content');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .then(() => self.skipWaiting()) // 强制跳过等待，立即接管
  );
});

// 激活阶段：清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim()) // 立即接管所有页面
  );
});

// 拦截请求：网络优先策略（Network First）
// 对于这种应用，为了保证数据和逻辑的实时性，我们优先使用网络
// 如果网络失败（离线），则使用缓存
self.addEventListener('fetch', (event) => {
  // 跳过非 GET 请求和 API 请求（Supabase 等外部 API）
  if (event.request.method !== 'GET' || event.request.url.includes('supabase')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // 如果网络请求成功，克隆响应并存入缓存
        // 注意：只缓存有效的响应（status 200）
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        const responseToCache = response.clone();
        caches.open(CACHE_NAME)
          .then((cache) => {
            cache.put(event.request, responseToCache);
          });

        return response;
      })
      .catch(() => {
        // 网络请求失败，尝试从缓存获取
        console.log('[Service Worker] Network failed, serving from cache:', event.request.url);
        return caches.match(event.request);
      })
  );
});

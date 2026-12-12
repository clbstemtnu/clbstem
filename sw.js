// Service worker CLB STEM: mở nhanh và vẫn vào được giao diện khi mạng yếu.
// Dữ liệu (Firebase, Google Sheet, Cloudinary...) luôn lấy trực tiếp từ mạng, không lưu cache.
const CACHE = "clb-stem-v1";
const STATIC_HOSTS = ["cdn.tailwindcss.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];
self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  if (!sameOrigin && !STATIC_HOSTS.includes(url.hostname)) return;
  if (req.mode === "navigate" || (sameOrigin && /\.(html|webmanifest)$/.test(url.pathname))) {
    // trang chính: ưu tiên bản mới nhất, mất mạng thì dùng bản đã lưu
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(ch => ch.put(req, c)); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("./"))));
    return;
  }
  // thư viện, font, icon: dùng bản lưu và cập nhật ngầm
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(CACHE).then(ch => ch.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});

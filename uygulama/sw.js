// İnternetsiz çalışma. Derlemede vite.config.ts dosya listesini ve sürümü doldurur.
const DOSYALAR = ["assets/android-b-1LHWOO.js","assets/index-B1zY0-qa.js","assets/index-DI3GPr-H.css","assets/onest-latin-ext-wght-normal-CsKv2t6p.woff2","assets/onest-latin-wght-normal-BQU5jOw5.woff2","assets/web-2E_JsC1k.js","index.html","manifest.webmanifest","simge-180.png","simge-192.png","simge-512.png"]
const ON_EK = 'bilfeed-'
const ONBELLEK = ON_EK + '9f4cf0e2d6ed'

self.addEventListener('install', (olay) => {
  olay.waitUntil(
    caches
      .open(ONBELLEK)
      // 'reload': tarayıcının eski kopyası değil, sunucudaki güncel dosya alınır.
      .then((c) => c.addAll(DOSYALAR.map((d) => new Request(d, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (olay) => {
  olay.waitUntil(
    caches
      .keys()
      .then((adlar) =>
        Promise.all(
          adlar.filter((a) => a.startsWith(ON_EK) && a !== ONBELLEK).map((a) => caches.delete(a)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (olay) => {
  const istek = olay.request
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return
  const aranan = istek.mode === 'navigate' ? 'index.html' : istek
  olay.respondWith(
    caches
      .open(ONBELLEK)
      .then((c) => c.match(aranan, { ignoreSearch: true, ignoreVary: true }))
      .then((kayitli) => kayitli ?? fetch(istek)),
  )
})

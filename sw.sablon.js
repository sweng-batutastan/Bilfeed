// İnternetsiz çalışma. Derlemede vite.config.ts dosya listesini ve sürümü doldurur.
const DOSYALAR = __DOSYALAR__
const ON_EK = 'bilfeed-'
const ONBELLEK = ON_EK + '__SURUM__'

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

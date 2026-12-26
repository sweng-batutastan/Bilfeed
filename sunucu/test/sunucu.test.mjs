// Worker'ı gerçek Workers ortamında çalıştırır; Google'ın yerine sahte cevap verir.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, beforeEach, test } from 'node:test'
import { createTestHarness } from 'wrangler'

const FIS = { kalemler: [{ ad: 'Ayran', adet: 3, tutar: 150 }], servis: 0, toplam: 150 }
const resim = await readFile(new URL('../ornek-fis.jpg', import.meta.url))
let sunucu
let istekler
let google

// Worker'ın dışarı yaptığı istekler buradan geçer.
globalThis.fetch = async (adres, istek) => {
  istekler.push({
    adres: String(adres),
    anahtar: istek.headers.get('x-goog-api-key'),
    govde: await istek.json(),
  })
  return google()
}

const geminiCevabi = (metin) =>
  Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: metin }] } }] })

async function baslat(anahtar = 'gizli-anahtar') {
  await sunucu?.close()
  sunucu = createTestHarness({
    workers: [
      {
        configPath: new URL('../wrangler.jsonc', import.meta.url),
        vars: { GUNLUK_SINIR: 3, KISI_SINIRI: 2 },
        secrets: { GEMINI_API_KEY: anahtar },
      },
    ],
  })
  await sunucu.listen()
}

const gonder = ({ ip = '1.1.1.1', headers, ...secenek } = {}) =>
  sunucu.fetch('/', {
    method: 'POST',
    body: resim,
    ...secenek,
    headers: {
      Origin: 'https://localhost',
      'Content-Type': 'image/jpeg',
      'CF-Connecting-IP': ip,
      ...headers,
    },
  })

beforeEach(async () => {
  istekler = []
  google = () => geminiCevabi(JSON.stringify(FIS))
  await baslat()
})
after(() => sunucu?.close())

test('fişi okutur ve anahtarı cevaba koymaz', async () => {
  const yanit = await gonder()
  const metin = await yanit.text()
  assert.equal(yanit.status, 200)
  assert.equal(yanit.headers.get('Access-Control-Allow-Origin'), 'https://localhost')
  assert.deepEqual(JSON.parse(metin), FIS)
  assert.ok(!metin.includes('gizli-anahtar'))
  assert.equal(istekler[0].anahtar, 'gizli-anahtar')
  assert.match(istekler[0].adres, /models\/gemini-3\.8-flash:generateContent$/)
  assert.equal(istekler[0].govde.contents[0].parts[0].inlineData.data, resim.toString('base64'))
})

test('ön isteğe izin verir', async () => {
  const yanit = await gonder({ method: 'OPTIONS', body: undefined })
  assert.equal(yanit.status, 204)
  assert.equal(yanit.headers.get('Access-Control-Allow-Headers'), 'Content-Type')
})

test('bağlantı başına ve toplam günlük sınırı uygular', async () => {
  const durumlar = []
  for (const ip of ['1.1.1.1', '1.1.1.1', '1.1.1.1', '2.2.2.2', '3.3.3.3']) {
    durumlar.push((await gonder({ ip })).status)
  }
  assert.deepEqual(durumlar, [200, 200, 429, 200, 429])
  assert.equal(istekler.length, 3)
})

test('aynı anda gelen istekler sınırı aşamaz', async () => {
  const yanitlar = await Promise.all(
    Array.from({ length: 8 }, (_, i) => gonder({ ip: `9.9.9.${i}` })),
  )
  assert.equal(yanitlar.filter((y) => y.status === 200).length, 3)
})

test('aynı IPv6 bloğunu tek bağlantı sayar', async () => {
  const durumlar = []
  for (const ip of ['2a02:ff0:1:2::1', '2a02:ff0:1:2:a:b:c:d', '2a02:ff0:1:2::9', '2a02:ff0::1']) {
    durumlar.push((await gonder({ ip })).status)
  }
  assert.deepEqual(durumlar, [200, 200, 429, 200])
})

test('uygunsuz istekleri Google’a göndermez', async () => {
  assert.equal((await gonder({ headers: { Origin: 'https://baska.site' } })).status, 403)
  assert.equal((await gonder({ method: 'GET', body: undefined })).status, 405)
  assert.equal((await gonder({ body: 'merhaba' })).status, 415)
  assert.equal((await gonder({ body: Buffer.alloc(3 * 1024 * 1024 + 1, 0xff) })).status, 413)
  assert.equal(istekler.length, 0)
})

test('Google hatalarını ayırır', async () => {
  google = () => new Response('kota', { status: 429 })
  assert.deepEqual(await (await gonder({ ip: 'a' })).json(), { hata: 'yogun' })
  google = () => new Response('konum', { status: 400 })
  assert.deepEqual(await (await gonder({ ip: 'b' })).json(), { hata: 'okunamadi' })
  google = () => geminiCevabi('{"kalemler": [')
  assert.deepEqual(await (await gonder({ ip: 'c' })).json(), { hata: 'okunamadi' })
})

test('anahtar girilmemişse Google’a gitmez', async () => {
  await baslat('')
  assert.equal((await gonder()).status, 500)
  assert.equal(istekler.length, 0)
})

import { describe, expect, test } from 'vitest'
import { hesapla, orantiliBol, servisTutari, type Hesap, type Kalem, type Servis } from './hesap'

const SERVIS_YOK: Servis = { tur: 'tutar', tutar: 0 }
const kisi = (id: string) => ({ id, ad: id })
let sayac = 0
const kalem = (birimFiyat: number, kisiler: string[], adet = 1): Kalem => ({
  id: `k${++sayac}`,
  ad: 'Kalem',
  adet,
  birimFiyat,
  kisiler,
})
const topla = (sayilar: number[]) => sayilar.reduce((t, s) => t + s, 0)
const toplamlar = (hesap: Hesap) => hesapla(hesap).paylar.map((p) => p.toplam)

describe('eşit bölme', () => {
  test('100 TL üç kişiye 33,34 + 33,33 + 33,33 bölünür', () => {
    const kisiler = ['ali', 'ayşe', 'can'].map(kisi)
    const kalemler = [kalem(10000, ['ali', 'ayşe', 'can'])]
    expect(toplamlar({ kisiler, kalemler, servis: SERVIS_YOK })).toEqual([3334, 3333, 3333])
  })

  test('adet birim fiyatla çarpılır, kalem yalnızca paylaşanlara yazılır', () => {
    const kisiler = ['ali', 'ayşe', 'can'].map(kisi)
    const kalemler = [kalem(15000, ['ali', 'can'], 2), kalem(4000, ['ayşe'])]
    expect(toplamlar({ kisiler, kalemler, servis: SERVIS_YOK })).toEqual([15000, 4000, 15000])
  })

  test('artan kuruş hep aynı kişiye kalmaz', () => {
    const kisiler = ['ali', 'ayşe', 'can'].map(kisi)
    const kalemler = [1, 2, 3].map(() => kalem(10000, ['ali', 'ayşe', 'can']))
    expect(toplamlar({ kisiler, kalemler, servis: SERVIS_YOK })).toEqual([10000, 10000, 10000])
  })
})

describe('servis', () => {
  test('yüzde servis harcamayla orantılı dağılır', () => {
    const sonuc = hesapla({
      kisiler: ['ali', 'ayşe'].map(kisi),
      kalemler: [kalem(30000, ['ali']), kalem(10000, ['ayşe'])],
      servis: { tur: 'yuzde', oran: 1000 },
    })
    expect(sonuc.servis).toBe(4000)
    expect(sonuc.paylar.map((p) => p.servis)).toEqual([3000, 1000])
    expect(sonuc.toplam).toBe(44000)
  })

  test('sabit tutar bölünemeyince artan kuruş kaybolmaz', () => {
    const sonuc = hesapla({
      kisiler: ['ali', 'ayşe', 'can'].map(kisi),
      kalemler: [kalem(5000, ['ali']), kalem(5000, ['ayşe']), kalem(5000, ['can'])],
      servis: { tur: 'tutar', tutar: 1000 },
    })
    expect(sonuc.paylar.map((p) => p.servis)).toEqual([334, 333, 333])
  })

  test('yüzde hesabında yarım kuruş yukarı yuvarlanır', () => {
    expect(servisTutari(5, { tur: 'yuzde', oran: 1000 })).toBe(1)
    expect(servisTutari(4, { tur: 'yuzde', oran: 1000 })).toBe(0)
    expect(servisTutari(10000, { tur: 'yuzde', oran: 1250 })).toBe(1250)
  })

  test('artan kuruş küsuratı en büyük olana gider', () => {
    expect(orantiliBol(10, [1, 2, 3])).toEqual([2, 3, 5])
  })

  test('harcaması olmayan kişi servis ödemez', () => {
    const kisiler = ['ali', 'ayşe'].map(kisi)
    const servis: Servis = { tur: 'tutar', tutar: 777 }
    expect(toplamlar({ kisiler, kalemler: [kalem(1000, ['ayşe'])], servis })).toEqual([0, 1777])
  })
})

describe('atanmamış kalem', () => {
  test('ayrı gösterilir, servis payı kişilere binmez', () => {
    const bos = kalem(10000, [])
    const sonuc = hesapla({
      kisiler: [kisi('ali')],
      kalemler: [kalem(10000, ['ali']), bos],
      servis: { tur: 'yuzde', oran: 1000 },
    })
    expect(sonuc.atanmamisKalemler).toEqual([bos.id])
    expect(sonuc.atanmamisTutar).toBe(11000)
    expect(sonuc.paylar[0]!.toplam).toBe(11000)
  })

  test('yalnızca silinmiş kişiye atanmış kalem atanmamış sayılır', () => {
    const kalemler = [kalem(10000, ['silinen'])]
    const sonuc = hesapla({ kisiler: [kisi('ali')], kalemler, servis: SERVIS_YOK })
    expect(sonuc.atanmamisTutar).toBe(10000)
  })

  test('boş hesap sıfırdır; kalemsiz servis kimseye yazılmaz', () => {
    expect(hesapla({ kisiler: [], kalemler: [], servis: SERVIS_YOK }).toplam).toBe(0)
    const servis: Servis = { tur: 'tutar', tutar: 500 }
    expect(hesapla({ kisiler: [kisi('ali')], kalemler: [], servis }).atanmamisTutar).toBe(500)
  })
})

test.each([
  ['küsuratlı fiyat', 10.5, 1],
  ['eksi fiyat', -100, 1],
  ['sıfır adet', 100, 0],
  ['küsuratlı adet', 100, 1.5],
])('%s kabul edilmez', (_ad, fiyat, adet) => {
  const kalemler = [kalem(fiyat, ['ali'], adet)]
  expect(() => hesapla({ kisiler: [kisi('ali')], kalemler, servis: SERVIS_YOK })).toThrow(RangeError)
})

// Sabit tohumlu üreteç: hesaplar rastgeledir ama her çalıştırmada aynıdır.
function rastgele(tohum: number) {
  return (enAz: number, enCok: number) => {
    tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0
    return enAz + Math.floor((tohum / 2 ** 32) * (enCok - enAz + 1))
  }
}

test('5000 rastgele hesapta kişi toplamları hesap toplamına tam eşittir', () => {
  const sayi = rastgele(2026)
  for (let n = 0; n < 5000; n++) {
    const kisiler = Array.from({ length: sayi(1, 12) }, (_, i) => kisi(`kisi${i}`))
    const kalemler = Array.from({ length: sayi(1, 20) }, () => {
      const paylasan = kisiler.filter(() => sayi(0, 1) === 1).map((k) => k.id)
      const enAzBiri = paylasan.length ? paylasan : [kisiler[0]!.id]
      // Her on hesaptan birinde en büyük tutarlar denenir.
      return kalem(n % 10 ? sayi(1, 100_000) : 100_000_000 - sayi(0, 9), enAzBiri, sayi(1, 99))
    })
    const servis: Servis = sayi(0, 1)
      ? { tur: 'yuzde', oran: sayi(0, 3000) }
      : { tur: 'tutar', tutar: sayi(0, 500_000) }

    const sonuc = hesapla({ kisiler, kalemler, servis })
    const beklenenAraToplam = topla(kalemler.map((k) => k.adet * k.birimFiyat))

    expect(sonuc.araToplam).toBe(beklenenAraToplam)
    expect(sonuc.toplam).toBe(beklenenAraToplam + sonuc.servis)
    expect(topla(sonuc.paylar.map((p) => p.harcama))).toBe(sonuc.araToplam)
    expect(topla(sonuc.paylar.map((p) => p.servis))).toBe(sonuc.servis)
    expect(topla(sonuc.paylar.map((p) => p.toplam))).toBe(sonuc.toplam)
    expect(sonuc.atanmamisTutar).toBe(0)

    for (const p of sonuc.paylar) {
      expect(Number.isSafeInteger(p.toplam) && p.toplam >= 0).toBe(true)
      // Servis payı, tam orantıdan bir kuruştan az sapar.
      const fark =
        BigInt(p.servis) * BigInt(sonuc.araToplam) - BigInt(sonuc.servis) * BigInt(p.harcama)
      expect((fark < 0n ? -fark : fark) < BigInt(sonuc.araToplam)).toBe(true)
    }
  }
})

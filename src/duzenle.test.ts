import { expect, test } from 'vitest'
import {
  bosHesap,
  GirdiHatasi,
  kalemDegistir,
  kalemEkle,
  kalemleriEkle,
  kalemSil,
  kisiDegistir,
  kisiEkle,
  kisiSil,
  servisDegistir,
} from './duzenle'

const corba = { ad: 'Çorba', adet: '2', fiyat: '120,50', kisiler: [] as string[] }

test('kişi eklenir, adı değişir, silinir', () => {
  let h = kisiEkle(kisiEkle(bosHesap(), '  Ali   Can '), 'Ayşe')
  expect(h.kisiler.map((k) => k.ad)).toEqual(['Ali Can', 'Ayşe'])
  const id = h.kisiler[0]!.id
  h = kisiDegistir(h, id, 'Ali')
  expect(h.kisiler[0]).toMatchObject({ id, ad: 'Ali' })
  expect(kisiSil(h, id).kisiler.map((k) => k.ad)).toEqual(['Ayşe'])
})

test('boş ve aynı kişi adı reddedilir, büyük/küçük harf Türkçe karşılaştırılır', () => {
  const h = kisiEkle(kisiEkle(bosHesap(), 'Işıl'), 'Can')
  expect(() => kisiEkle(h, '   ')).toThrow(GirdiHatasi)
  expect(() => kisiEkle(h, 'IŞIL')).toThrow(GirdiHatasi)
  expect(() => kisiDegistir(h, h.kisiler[1]!.id, 'ışıl')).toThrow(GirdiHatasi)
  // Kendi adının yazımını düzeltmek serbesttir.
  expect(kisiDegistir(h, h.kisiler[1]!.id, 'CAN').kisiler[1]!.ad).toBe('CAN')
})

test('kalem kuruş olarak eklenir ve silinir', () => {
  const h = kalemEkle(bosHesap(), corba)
  expect(h.kalemler[0]).toMatchObject({ ad: 'Çorba', adet: 2, birimFiyat: 12050, kisiler: [] })
  expect(kalemSil(h, h.kalemler[0]!.id).kalemler).toEqual([])
})

test('paylaşanlar kaydedilir ve değişir, kişi silinince kalemden çıkar', () => {
  let h = kisiEkle(kisiEkle(bosHesap(), 'Ali'), 'Ayşe')
  const [ali, ayse] = h.kisiler.map((k) => k.id) as [string, string]
  h = kalemEkle(h, { ...corba, kisiler: [ayse] })
  expect(h.kalemler[0]!.kisiler).toEqual([ayse])
  h = kalemDegistir(h, h.kalemler[0]!.id, { ...corba, adet: '3', kisiler: [ali, ayse] })
  expect(h.kalemler[0]).toMatchObject({ adet: 3, kisiler: [ali, ayse] })
  expect(kisiSil(h, ali).kalemler[0]!.kisiler).toEqual([ayse])
})

test('boş bırakılan adet 1 sayılır', () => {
  expect(kalemEkle(bosHesap(), { ...corba, adet: ' ' }).kalemler[0]!.adet).toBe(1)
})

test.each([
  { ad: ' ' },
  { adet: '0' },
  { adet: '1,5' },
  { adet: '1000' },
  { fiyat: '' },
  { fiyat: '-5' },
  { fiyat: 'abc' },
])('geçersiz kalem reddedilir: %o', (hatali) => {
  expect(() => kalemEkle(bosHesap(), { ...corba, ...hatali })).toThrow(GirdiHatasi)
})

test('servis yüzde veya tutar olarak okunur', () => {
  const h = bosHesap()
  expect(servisDegistir(h, 'yuzde', '10').servis).toEqual({ tur: 'yuzde', oran: 1000 })
  expect(servisDegistir(h, 'yuzde', '12,5').servis).toEqual({ tur: 'yuzde', oran: 1250 })
  expect(servisDegistir(h, 'yuzde', '12,').servis).toEqual({ tur: 'yuzde', oran: 1200 })
  expect(servisDegistir(h, 'tutar', '200,50').servis).toEqual({ tur: 'tutar', tutar: 20050 })
  expect(servisDegistir(h, 'tutar', '').servis).toEqual({ tur: 'tutar', tutar: 0 })
})

test('geçersiz servis reddedilir', () => {
  expect(() => servisDegistir(bosHesap(), 'yuzde', '100,01')).toThrow(GirdiHatasi)
  expect(() => servisDegistir(bosHesap(), 'yuzde', '-5')).toThrow(GirdiHatasi)
  expect(() => servisDegistir(bosHesap(), 'tutar', 'abc')).toThrow(GirdiHatasi)
})

test('her kişi ayrı renk alır, silinenin rengi yeniden kullanılır', () => {
  let h = ['Ali', 'Ayşe', 'Can'].reduce(kisiEkle, bosHesap())
  expect(h.kisiler.map((k) => k.renk)).toEqual([0, 1, 2])
  h = kisiEkle(kisiSil(h, h.kisiler[1]!.id), 'Zeynep')
  expect(h.kisiler.map((k) => k.renk)).toEqual([0, 2, 1])
})

test('fişten gelen kalemler birlikte eklenir, hatalı satırın sırası söylenir', () => {
  const h = kalemEkle(bosHesap(), corba)
  expect(kalemleriEkle(h, [corba, corba]).kalemler).toHaveLength(3)
  expect(() => kalemleriEkle(h, [corba, { ...corba, ad: '' }])).toThrow('2. satır: Kalemin adını yaz.')
})

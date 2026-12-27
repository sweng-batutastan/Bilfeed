import { expect, test } from 'vitest'
import {
  arkadaslar,
  gecmiseEkle,
  gecmistenSil,
  grupKaydet,
  grupSil,
  gunMu,
  gunuOku,
  gunYaz,
  tarihYaz,
  yenidenAc,
  yeniHesap,
} from './arsiv'
import { bosHesap, GirdiHatasi, kalemEkle, kisiEkle, kisileriEkle } from './duzenle'

const corba = { ad: 'Çorba', adet: '1', fiyat: '100', kisiler: [] }
const hesapYap = (...adlar: string[]) =>
  kalemEkle(adlar.reduce((h, ad) => kisiEkle(h, ad), bosHesap()), corba)

test('günler yerel saatle yazılır, geçersiz gün tanınır', () => {
  expect(gunYaz(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05')
  expect(tarihYaz('2026-12-27')).toBe('27 Aralık 2026 Pazar')
  expect(gunYaz(gunuOku('2026-12-27'))).toBe('2026-12-27')
  expect(gunuOku(undefined)).toBeUndefined()
  expect(gunMu('2024-02-29')).toBe(true)
  for (const x of ['2026-02-30', '2026-13-01', '', undefined]) expect(gunMu(x)).toBe(false)
})

test('hesabın tarihi ilk kalemde konur, sonraki kalemler değiştirmez', () => {
  expect(bosHesap().tarih).toBeUndefined()
  const h = hesapYap('Ali')
  expect(h.tarih).toBe(gunYaz())
  expect(kalemEkle({ ...h, tarih: '2026-01-02' }, corba).tarih).toBe('2026-01-02')
  // Güncellemeden önceki hesabın günü bilinmez; bugünmüş gibi gösterilmez.
  expect(kalemEkle({ ...h, tarih: undefined }, corba).tarih).toBeUndefined()
})

test('yeni hesap eskisini geçmişe koyar, kalemsiz hesap kaydedilmez', () => {
  const eski = hesapYap('Ali', 'Ayşe')
  const { hesap, gecmis } = yeniHesap([], eski, eski.kisiler, '  Köşe  Lokantası ', '2026-12-20')
  expect(hesap).toEqual({ ...bosHesap(), kisiler: eski.kisiler })
  expect(gecmis).toHaveLength(1)
  expect(gecmis[0]!.hesap).toEqual({ ...eski, yer: 'Köşe Lokantası', tarih: '2026-12-20' })
  expect(yeniHesap(gecmis, hesap, [], '', '').gecmis).toBe(gecmis)
  // Tarih alanı boşaltılırsa bugün sayılır.
  expect(gecmiseEkle([], eski, '', '')[0]!.hesap.tarih).toBe(gunYaz())
})

test('geçmiş tarihe göre sıralanır, aynı günün son kaydı öndedir', () => {
  const h = hesapYap('Ali')
  let g = gecmiseEkle([], h, 'A', '2026-12-10')
  g = gecmiseEkle(g, h, 'B', '2026-12-20')
  g = gecmiseEkle(g, h, 'C', '2026-12-10')
  expect(g.map((x) => x.hesap.yer)).toEqual(['B', 'C', 'A'])
  expect(gecmistenSil(g, g[1]!.id).map((x) => x.hesap.yer)).toEqual(['B', 'A'])
})

test('yeniden açılan hesap geçmişten çıkar, açık olan geçmişe geçer', () => {
  const g = gecmiseEkle([], hesapYap('Ali'), 'Eski', '2026-12-10')
  const acik = hesapYap('Can')
  const sonra = yenidenAc(g, acik, g[0]!.id)
  expect(sonra.hesap).toEqual(g[0]!.hesap)
  expect(sonra.gecmis.map((x) => x.hesap.kisiler[0]!.ad)).toEqual(['Can'])
  expect(yenidenAc(g, bosHesap(), g[0]!.id).gecmis).toEqual([])
  // Yeniden kapatılınca yeri ve tarihi korunur.
  expect(gecmiseEkle([], sonra.hesap)[0]!.hesap).toMatchObject({ yer: 'Eski', tarih: '2026-12-10' })
})

test('grup kaydedilir, değişir, silinir', () => {
  const uyeler = [{ ad: 'Ali', renk: 3 }]
  let g = grupKaydet([], ' Ev  arkadaşları ', uyeler)
  expect(g[0]).toMatchObject({ ad: 'Ev arkadaşları', uyeler })
  expect(() => grupKaydet(g, 'EV ARKADAŞLARI', uyeler)).toThrow(GirdiHatasi)
  expect(() => grupKaydet(g, ' ', uyeler)).toThrow(GirdiHatasi)
  expect(() => grupKaydet(g, 'İş', [])).toThrow(GirdiHatasi)
  g = grupKaydet(g, 'Ev', uyeler, g[0]!.id)
  expect(g.map((x) => x.ad)).toEqual(['Ev'])
  expect(grupSil(g, g[0]!.id)).toEqual([])
})

test('grup masaya eklenir: masadaki tekrar eklenmez, renkler çakışmaz', () => {
  const h = kisiEkle(bosHesap(), 'Işıl') // rengi 0
  const sonra = kisileriEkle(h, [
    { ad: 'IŞIL', renk: 5 },
    { ad: 'Ali', renk: 4 },
    { ad: 'Can', renk: 0 },
  ])
  expect(sonra.kisiler.map((k) => [k.ad, k.renk])).toEqual([['Işıl', 0], ['Ali', 4], ['Can', 1]])
  expect(new Set(sonra.kisiler.map((k) => k.id)).size).toBe(3)
})

test('önceki arkadaşlar geçmişten ve gruplardan tekrarsız çıkar', () => {
  const gecmis = gecmiseEkle([], hesapYap('Ali', 'Ayşe'))
  const gruplar = grupKaydet([], 'Ev', [{ ad: 'ALİ', renk: 7 }, { ad: 'Can', renk: 2 }])
  expect(arkadaslar(gecmis, gruplar).map((u) => u.ad)).toEqual(['Ali', 'Ayşe', 'Can'])
})

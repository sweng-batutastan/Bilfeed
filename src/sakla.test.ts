import { expect, test } from 'vitest'
import { bosHesap, kalemEkle, kisiEkle, servisDegistir } from './duzenle'
import { hesabiOku, hesabiSakla } from './sakla'

function sahteDepo(ilk: string | null = null) {
  let deger = ilk
  const depo = { getItem: () => deger, setItem: (_: string, d: string) => void (deger = d) }
  return () => depo
}

const ornek = servisDegistir(
  kalemEkle(kisiEkle(bosHesap(), 'Ayşe'), { ad: 'Çorba', adet: '2', fiyat: '120,50', kisiler: [] }),
  'yuzde',
  '12,5',
)

test('saklanan hesap aynen geri okunur', () => {
  const depo = sahteDepo()
  expect(hesabiSakla(ornek, depo)).toBe(true)
  expect(hesabiOku(depo)).toEqual(ornek)
})

test.each([
  ['kayıt yok', null],
  ['bozuk metin', '{yarım'],
  ['bilinmeyen sürüm', JSON.stringify({ surum: 99, hesap: ornek })],
  ['eksik alan', JSON.stringify({ surum: 1, hesap: { kisiler: [] } })],
  [
    'küsuratlı kuruş',
    JSON.stringify({
      surum: 1,
      hesap: { ...ornek, kalemler: [{ ...ornek.kalemler[0], birimFiyat: 1.5 }] },
    }),
  ],
])('okunamayan kayıt uygulamayı bozmaz: %s', (_ad, kayit) => {
  expect(hesabiOku(sahteDepo(kayit))).toBeNull()
})

test('depo kapalıysa hata fırlatmaz', () => {
  const kapali = () => {
    throw new Error('SecurityError')
  }
  expect(hesabiSakla(ornek, kapali)).toBe(false)
  expect(hesabiOku(kapali)).toBeNull()
})

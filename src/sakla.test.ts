import { expect, test } from 'vitest'
import { gecmiseEkle, grupKaydet } from './arsiv'
import { bosHesap, kalemEkle, kisiEkle, servisDegistir } from './duzenle'
import {
  gecmisiOku,
  gecmisiSakla,
  gruplariOku,
  gruplariSakla,
  hesabiOku,
  hesabiSakla,
} from './sakla'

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

test('1.4.1 ile kaydedilmiş hesap güncellemeden sonra aynen açılır', () => {
  // Telefondaki kaydın birebir biçimi; bu metin değiştirilmemeli.
  const kayit =
    '{"surum":1,"hesap":{"kisiler":[{"id":"a","ad":"Ali","renk":0},{"id":"b","ad":"Ayşe"}],"kalemler":[{"id":"k","ad":"Çorba","adet":2,"birimFiyat":12050,"kisiler":["a","b"]}],"servis":{"tur":"yuzde","oran":1000}}}'
  const depo = { getItem: (a: string) => (a === 'bilfeed.hesap' ? kayit : null), setItem: () => {} }
  expect(hesabiOku(() => depo)).toEqual(JSON.parse(kayit).hesap)
  expect(gecmisiOku(() => depo)).toEqual([])
  expect(gruplariOku(() => depo)).toEqual([])
})

test('geçmiş ve gruplar aynen geri okunur, bozuk olan tek başına atlanır', () => {
  const depo = sahteDepo()
  const gecmis = gecmiseEkle([], ornek, 'Lokanta', '2026-12-20')
  expect(gecmisiSakla([...gecmis, { id: 'x' } as never], depo)).toBe(true)
  expect(gecmisiOku(depo)).toEqual(gecmis)
  const gruplar = grupKaydet([], 'Ev', [{ ad: 'Ali', renk: 1 }])
  expect(gruplariSakla([{ id: 'x', ad: 'Bozuk' } as never, ...gruplar], depo)).toBe(true)
  expect(gruplariOku(depo)).toEqual(gruplar)
})

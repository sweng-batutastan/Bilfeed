import { expect, test } from 'vitest'
import { kurusaCevir, tlYaz } from './para'

test.each([
  ['150', 15000],
  ['150,5', 15050],
  ['150,05', 15005],
  ['150.50', 15050],
  ['1.250', 125000],
  ['1.250,50', 125050],
  [' 0,29 ', 29],
  ['0', 0],
  ['1000000', 100_000_000],
])('"%s" → %i kuruş', (metin, kurus) => {
  expect(kurusaCevir(metin)).toBe(kurus)
})

test.each(['', 'abc', '-5', '1,234', '1,2,3', '12.50,00', '1e3', ',50', '1000000,01'])(
  'geçersiz tutar reddedilir: "%s"',
  (metin) => {
    expect(kurusaCevir(metin)).toBeNull()
  },
)

test.each([
  [0, '0,00 TL'],
  [5, '0,05 TL'],
  [15050, '150,50 TL'],
  [125050, '1.250,50 TL'],
  [123456789, '1.234.567,89 TL'],
])('%i kuruş → "%s"', (kurus, metin) => {
  expect(tlYaz(kurus)).toBe(metin)
})

import { expect, test } from 'vitest'
import { hesapla, type Hesap } from './hesap'
import { ozetEngeli, ozetMetni } from './ozet'
import { kurusaCevir } from './para'

const ornek: Hesap = {
  kisiler: [
    { id: 'a', ad: 'Ali' },
    { id: 'b', ad: 'Ayşe' },
    { id: 'c', ad: 'Can' },
  ],
  kalemler: [
    { id: '1', ad: 'Adana', adet: 2, birimFiyat: 35050, kisiler: ['a', 'c'] },
    { id: '2', ad: 'Ayran', adet: 1, birimFiyat: 10000, kisiler: ['a', 'b', 'c'] },
  ],
  servis: { tur: 'yuzde', oran: 1000 },
}
const metin = (h: Hesap) => ozetMetni(h, hesapla(h))
const engel = (h: Hesap) => ozetEngeli(h, hesapla(h))

test('mesaj kişileri ve toplamı yazar', () => {
  expect(metin(ornek)).toBe(
    [
      'Hesap özeti',
      '',
      'Ali: 422,23 TL',
      'Ayşe: 36,66 TL',
      'Can: 422,21 TL',
      '',
      'Toplam: 881,10 TL (80,10 TL servis/bahşiş dahil)',
    ].join('\n'),
  )
})

test('mesajda yazan kişi tutarlarının toplamı, yazan toplama eşittir', () => {
  const tutarlar = [...metin(ornek).matchAll(/: ([\d.,]+) TL/g)].map((m) => kurusaCevir(m[1]!)!)
  const toplam = tutarlar.pop()
  expect(tutarlar.reduce((t, x) => t + x, 0)).toBe(toplam)
})

test('servis yoksa mesajda geçmez', () => {
  expect(metin({ ...ornek, servis: { tur: 'yuzde', oran: 0 } })).not.toContain('servis')
})

test('eksik hesap paylaşılamaz', () => {
  expect(engel(ornek)).toBeNull()
  expect(engel({ ...ornek, kisiler: [] })).toContain('kişi ekle')
  expect(engel({ ...ornek, kalemler: [] })).toContain('kalem ekle')
  const [ilk, ikinci] = ornek.kalemler as [Hesap['kalemler'][0], Hesap['kalemler'][0]]
  expect(engel({ ...ornek, kalemler: [ilk, { ...ikinci, kisiler: [] }] })).toContain('seç')
  const bedava = { ...ornek, kalemler: [{ ...ilk, birimFiyat: 0 }] }
  expect(engel(bedava)).toBeNull()
  expect(engel({ ...bedava, servis: { tur: 'tutar', tutar: 500 } })).toContain('0 TL')
})

import { expect, test } from 'vitest'
import type { Hesap } from './hesap'
import { satirlaraBol, yedikleri } from './kartMetni'

/** Her harf bir birim genişliktedir. */
const bol = (metin: string, en: number, enCok = 2) =>
  satirlaraBol(metin, en, enCok, (m) => [...m].length)

test('metin kelimelerden bölünür', () => {
  expect(bol('Adana, Ayran', 20)).toEqual(['Adana, Ayran'])
  expect(bol('Adana, Ayran, Künefe', 13)).toEqual(['Adana, Ayran,', 'Künefe'])
  expect(bol('', 10)).toEqual([])
})

test('sığmayan son satır üç noktayla biter', () => {
  expect(bol('Adana, Ayran, Künefe, Çay', 8)).toEqual(['Adana,', 'Ayran,…'])
  expect(bol('Çokuzunbirkelime', 6)).toEqual(['Çokuz…'])
  for (const satir of bol('Karışık ızgara, Mercimek çorbası, Su', 9)) {
    expect([...satir].length).toBeLessThanOrEqual(9)
  }
})

test('kişinin payı olan kalemler fişteki sırayla yazılır', () => {
  const kalem = { adet: 1, birimFiyat: 100 }
  const hesap: Hesap = {
    kisiler: [
      { id: 'a', ad: 'Ali' },
      { id: 'b', ad: 'Ayşe' },
    ],
    kalemler: [
      { ...kalem, id: '1', ad: 'Adana', kisiler: ['a'] },
      { ...kalem, id: '2', ad: 'Ayran', kisiler: ['a', 'b'] },
    ],
    servis: { tur: 'yuzde', oran: 0 },
  }
  expect(yedikleri(hesap, 'a')).toBe('Adana, Ayran')
  expect(yedikleri(hesap, 'b')).toBe('Ayran')
  expect(yedikleri(hesap, 'c')).toBe('')
})

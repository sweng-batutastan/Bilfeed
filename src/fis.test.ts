import { describe, expect, it } from 'vitest'
import { fisiCoz, satirlaraAyir, type YaziParcasi } from './fis'

const kalem = (ad: string, adet: number, birimFiyat: number) => ({ ad, adet, birimFiyat })

/** Verilen açıyla (derece) döndürülmüş bir yazı kutusu. */
function parca(metin: string, x: number, y: number, en: number, aci = 0): YaziParcasi {
  const r = (aci * Math.PI) / 180
  const don = (px: number, py: number) => ({
    x: px * Math.cos(r) - py * Math.sin(r),
    y: px * Math.sin(r) + py * Math.cos(r),
  })
  return { metin, koseler: [don(x, y), don(x + en, y), don(x + en, y + 20), don(x, y + 20)] }
}

describe('satirlaraAyir', () => {
  it.each([0, 7, -12, 90, 180])('%i derece dönük fişte ad ile fiyatı eşler', (aci) => {
    const parcalar = [
      parca('*240,00', 400, 3, 80, aci),
      parca('*40,00', 410, 33, 70, aci),
      parca('AYRAN', 0, 30, 90, aci),
      parca('ADANA', 0, 0, 90, aci),
    ]
    expect(satirlaraAyir(parcalar)).toEqual(['ADANA *240,00', 'AYRAN *40,00'])
  })

  it('kıvrık kâğıtta giderek kayan satırı bölmez', () => {
    const parcalar = [parca('A', 0, 0, 100), parca('B', 110, 9, 100), parca('C', 220, 18, 100)]
    expect(satirlaraAyir(parcalar)).toEqual(['A B C'])
  })

  it('boş girdide boş döner', () => expect(satirlaraAyir([])).toEqual([]))
})

describe('fisiCoz', () => {
  it('yazarkasa fişini okur', () => {
    expect(
      fisiCoz([
        'LEZZET LOKANTASI LTD. ŞTİ.',
        'KADIKÖY V.D. 1234567890',
        'TARİH: 26.12.2026 SAAT: 19:45',
        'FİŞ NO: 0042',
        '2 ADET X 120,00',
        'ADANA KEBAP %10 *240,00',
        'AYRAN %10 *40,00',
        'KÜNEFE % 10 *1.150,50',
        'TOPKDV *130,05',
        'TOPLAM *1.430,50',
        'KREDİ KARTI *1.430,50',
      ]),
    ).toEqual({
      kalemler: [kalem('ADANA KEBAP', 2, 12000), kalem('AYRAN', 1, 4000), kalem('KÜNEFE', 1, 115050)],
      servis: 0,
      toplam: 143050,
    })
  })

  it('sütunlu adisyonu, servisi ve genel toplamı okur', () => {
    expect(
      fisiCoz([
        'Masa 12 Garson Ali',
        'Ürün Adet Fiyat Toplam',
        'Adana Kebap 2 120,00 240,00',
        'Efes 50 1 90,00 90,00',
        '3 Çay 15,00 45,00',
        'Ara Toplam 375,00',
        'Servis Ücreti %10 37,50',
        'Genel Toplam 412,50 TL',
      ]),
    ).toEqual({
      kalemler: [kalem('Adana Kebap', 2, 12000), kalem('Efes 50', 1, 9000), kalem('Çay', 3, 1500)],
      servis: 3750,
      toplam: 41250,
    })
  })

  it.each([
    ['2 x Ayran 80,00 TL', kalem('Ayran', 2, 4000)],
    ['2 Ayran ₺80,00', kalem('Ayran', 2, 4000)],
    ['Ayran 2 adet 80,00', kalem('Ayran', 2, 4000)],
    ['Ayran 2 x 40,00 80,00', kalem('Ayran', 2, 4000)],
    ['Efes 50 90,00', kalem('Efes 50', 1, 9000)],
    ['1,5 Adana 360,00', kalem('1,5 Adana', 1, 36000)],
    ['3 Meze 100,00', kalem('3 × Meze', 1, 10000)],
    ['Tel Kadayıf 120,00', kalem('Tel Kadayıf', 1, 12000)],
    ['Ayran 4O, OO', kalem('Ayran', 1, 4000)],
    ['Adana 1.250,00', kalem('Adana', 1, 125000)],
  ])('%s', (satir, beklenen) => expect(fisiCoz([satir]).kalemler).toEqual([beklenen]))

  it('adedi kalemin altında yazan fişi okur', () => {
    expect(fisiCoz(['ADANA *240,00', '2 X 120,00']).kalemler).toEqual([kalem('ADANA', 2, 12000)])
  })

  it('adı üst satırda kalan fiyatı eşler', () => {
    expect(fisiCoz(['Karışık Izgara', '*650,00']).kalemler).toEqual([
      kalem('Karışık Izgara', 1, 65000),
    ])
  })

  it('kuruşsuz adisyonu okur', () => {
    expect(fisiCoz(['Adana 240', '2 Ayran 80 TL', 'Toplam 320'])).toEqual({
      kalemler: [kalem('Adana', 1, 24000), kalem('Ayran', 2, 4000)],
      servis: 0,
      toplam: 32000,
    })
  })

  it('indirimi, ikramı ve ödeme satırlarını kalem saymaz', () => {
    expect(
      fisiCoz(['Çay İkram 0,00', 'Çorba 90,00', 'Kampanya -10,00', 'İndirim 10,00', 'Nakit 100,00'])
        .kalemler,
    ).toEqual([kalem('Çorba', 1, 9000)])
  })

  it('fiyat yoksa kalem bulmaz', () => {
    expect(fisiCoz(['Merhaba', 'dünya'])).toEqual({ kalemler: [], servis: 0, toplam: null })
  })
})

it('adet satırı üstteki kalemin tutarını da tutuyorsa fişin düzenine uyulur', () => {
  const { kalemler } = fisiCoz([
    '2 ADET x 120,00',
    'MERCİMEK ÇORBASI *240,00',
    'ÇOBAN SALATA *150,00',
    '3 ADET x 50,00',
    'AYRAN *150,00',
    'TOPLAM *540,00',
  ])
  expect(kalemler.map((k) => [k.ad, k.adet, k.birimFiyat])).toEqual([
    ['MERCİMEK ÇORBASI', 2, 12000],
    ['ÇOBAN SALATA', 1, 15000],
    ['AYRAN', 3, 5000],
  ])
})

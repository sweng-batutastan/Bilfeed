import { afterEach, describe, expect, it, vi } from 'vitest'
import { aiCevabiniCoz, aiOku } from './aiFis'

describe('aiCevabiniCoz', () => {
  it('lirayı kuruşa, satır tutarını birim fiyata çevirir', () => {
    expect(
      aiCevabiniCoz({
        kalemler: [
          { ad: ' Ayran ', adet: 3, tutar: 150 },
          { ad: 'Künefe', adet: 1, tutar: 1150.55 },
          { ad: 'Meze', adet: 3, tutar: 100 },
        ],
        servis: 37.5,
        toplam: 1438.05,
      }),
    ).toEqual({
      kalemler: [
        { ad: 'Ayran', adet: 3, birimFiyat: 5000 },
        { ad: 'Künefe', adet: 1, birimFiyat: 115055 },
        { ad: '3 × Meze', adet: 1, birimFiyat: 10000 },
      ],
      servis: 3750,
      toplam: 143805,
    })
  })

  it('bozuk satırları atlar', () => {
    expect(
      aiCevabiniCoz({
        kalemler: [
          null,
          'Çay',
          { ad: '', adet: 1, tutar: 10 },
          { ad: 'İkram', adet: 1, tutar: 0 },
          { ad: 'İndirim', adet: 1, tutar: -10 },
          { ad: 'Pahalı', adet: 1, tutar: 1e9 },
          { ad: 'Çay', adet: 0, tutar: 15 },
        ],
        servis: '10',
        toplam: null,
      }),
    ).toEqual({ kalemler: [{ ad: 'Çay', adet: 1, birimFiyat: 1500 }], servis: 0, toplam: null })
  })

  it.each([null, 'metin', [], {}, { kalemler: {} }])('anlaşılmayan cevapta null döner: %j', (c) =>
    expect(aiCevabiniCoz(c)).toBeNull(),
  )
})

describe('aiOku', () => {
  afterEach(() => vi.unstubAllGlobals())
  const oku = (iptal = new AbortController().signal) => aiOku(new Blob(['x']), iptal)
  const yanit = (durum: number, govde: unknown) =>
    vi.stubGlobal('fetch', async () => Response.json(govde, { status: durum }))

  it.each([
    [429, { hata: 'sinir' }, /sınırı doldu/],
    [503, { hata: 'yogun' }, /yanıt vermiyor/],
    [502, { hata: 'okunamadi' }, /okuyamadı/],
    [200, { kalemler: [], servis: 0, toplam: null }, /bulamadı/],
  ])('%i %j', async (durum, govde, mesaj) => {
    yanit(durum, govde)
    await expect(oku()).rejects.toThrow(mesaj)
  })

  it('internet yoksa bunu söyler', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(oku()).rejects.toThrow(/İnternet/)
  })

  it('iptal edilince isteği keser', async () => {
    const kesici = new AbortController()
    vi.stubGlobal(
      'fetch',
      (_: string, { signal }: RequestInit) =>
        new Promise((_, hata) => signal!.addEventListener('abort', () => hata(signal!.reason))),
    )
    const okuma = oku(kesici.signal)
    kesici.abort()
    await expect(okuma).rejects.toThrow()
  })
})

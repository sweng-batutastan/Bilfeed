// Arkadaşlara gönderilecek özet mesajı.
import type { Hesap, Sonuc } from './hesap'
import { tlYaz } from './para'

/** Özet henüz paylaşılamıyorsa nedenini, paylaşılabiliyorsa null döner. */
export function ozetEngeli(hesap: Hesap, sonuc: Sonuc): string | null {
  if (hesap.kisiler.length === 0) return 'Özet için önce kişi ekle.'
  if (hesap.kalemler.length === 0) return 'Özet için önce kalem ekle.'
  if (sonuc.atanmamisKalemler.length > 0) {
    return 'Kopyalamak için önce her kalemi kimin paylaştığını seç.'
  }
  // Bütün kalemler 0 TL ise sabit servisin dağıtılacağı bir oran yoktur.
  if (sonuc.atanmamisTutar > 0) return 'Harcama 0 TL olduğu için servis kişilere dağıtılamıyor.'
  return null
}

export function ozetMetni(hesap: Hesap, sonuc: Sonuc): string {
  const adlar = new Map(hesap.kisiler.map((k) => [k.id, k.ad]))
  const servis = sonuc.servis > 0 ? ` (${tlYaz(sonuc.servis)} servis/bahşiş dahil)` : ''
  return [
    'Hesap özeti',
    '',
    ...sonuc.paylar.map((p) => `${adlar.get(p.kisiId)}: ${tlYaz(p.toplam)}`),
    '',
    `Toplam: ${tlYaz(sonuc.toplam)}${servis}`,
  ].join('\n')
}

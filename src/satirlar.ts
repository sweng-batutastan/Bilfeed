// Hem açık hesapta hem geçmişte görünen satırlar.
import { basHarfler, el, renkStili, rozet } from './arayuz'
import { kalemTutari, type Hesap, type Kalem, type Kisi, type Sonuc } from './hesap'
import { tlYaz, tutarYaz } from './para'

export function kalemIcerigi(kisiler: Kisi[], kalem: Kalem): HTMLElement[] {
  const paylasanlar = kisiler.filter((k) => kalem.kisiler.includes(k.id))
  // Dar şeride uzun adlar sığmaz.
  const adYaz = paylasanlar.length > 4 ? basHarfler : (ad: string) => ad
  return [
    el(
      'span',
      { class: 'kalem-ad' },
      kalem.ad,
      ...(kalem.adet > 1
        ? [el('small', { metin: ` ${kalem.adet} × ${tutarYaz(kalem.birimFiyat)}` })]
        : []),
    ),
    el('span', { class: 'tutar', metin: tutarYaz(kalemTutari(kalem)) }),
    el(
      'span',
      { class: 'paylasanlar' },
      ...(paylasanlar.length
        ? paylasanlar.map((k) => el('span', { style: renkStili(kisiler, k.id), metin: adYaz(k.ad) }))
        : [el('span', { class: 'eksik', metin: 'Kim yedi?' })]),
    ),
  ]
}

export function paySatirlari(hesap: Hesap, sonuc: Sonuc): HTMLElement[] {
  return sonuc.paylar.map((pay, i) => {
    const kisi = hesap.kisiler[i]!
    return el(
      'li',
      { class: 'pay' },
      rozet(hesap.kisiler, kisi),
      el(
        'span',
        { class: 'pay-bilgi' },
        el('span', { class: 'kisi-ad', metin: kisi.ad }),
        ...(sonuc.servis > 0
          ? [el('small', { metin: `${tutarYaz(pay.harcama)} + ${tutarYaz(pay.servis)} servis` })]
          : []),
      ),
      el('strong', { class: 'tutar', metin: tlYaz(pay.toplam) }),
    )
  })
}

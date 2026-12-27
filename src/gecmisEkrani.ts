// Geçmiş ekranı: kapatılmış hesapların listesi ve tek hesabın dökümü.
import { el, panelAc, rozet } from './arayuz'
import { gecmistenSil, gunuOku, tarihYaz, yenidenAc, type GecmisHesap } from './arsiv'
import { durumuDegistir, gecmis, hesap } from './durum'
import { hesapla } from './hesap'
import { ozetEngeli } from './ozet'
import { tlYaz } from './para'
import { kartiPaylas } from './paylas'
import { kalemIcerigi, paySatirlari } from './satirlar'

const EN_COK_ROZET = 5

const yerAdi = (kayit: GecmisHesap) => kayit.hesap.yer || 'Adsız hesap'

export function gecmisEkraniniCiz(acilinca: () => void): void {
  document.getElementById('gecmis-bos')!.hidden = gecmis.length > 0
  document.getElementById('gecmis-listesi')!.replaceChildren(
    ...gecmis.map((kayit) => {
      const { kisiler, tarih } = kayit.hesap
      const gizli = kisiler.length - EN_COK_ROZET
      return el(
        'li',
        {},
        el(
          'button',
          {
            type: 'button',
            class: 'gecmis-karti',
            'data-odak': kayit.id,
            onclick: () => gecmisPaneli(kayit, acilinca),
          },
          el('span', { class: 'kisi-ad', metin: yerAdi(kayit) }),
          el('strong', { class: 'tutar', metin: tlYaz(hesapla(kayit.hesap).toplam) }),
          el('small', { metin: tarihYaz(tarih) }),
          el(
            'span',
            { class: 'rozetler', 'aria-label': `${kisiler.length} kişi`, role: 'img' },
            ...kisiler.slice(0, EN_COK_ROZET).map((k) => rozet(kisiler, k)),
            ...(gizli > 0 ? [el('span', { metin: `+${gizli}` })] : []),
          ),
        ),
      )
    }),
  )
}

function gecmisPaneli(kayit: GecmisHesap, acilinca: () => void): void {
  const eski = kayit.hesap
  const sonuc = hesapla(eski)
  const paylasimDurumu = el('p', { role: 'status' })
  const paylas = async () => {
    paylasimDurumu.textContent = ''
    try {
      if ((await kartiPaylas(eski, sonuc, gunuOku(eski.tarih))) === 'indirildi') {
        paylasimDurumu.textContent = 'Kart indirildi. Mesajına resim olarak ekleyebilirsin.'
      }
    } catch (e) {
      console.warn('Kart paylaşılamadı:', e)
      paylasimDurumu.textContent = 'Kart paylaşılamadı.'
    }
  }
  const panel = panelAc(
    yerAdi(kayit),
    el(
      'div',
      { class: 'gecmis-dokumu' },
      el('p', { class: 'soluk', metin: tarihYaz(eski.tarih) }),
      ...(eski.kisiler.length
        ? [el('ul', { class: 'paylar', 'aria-label': 'Kişi başı tutarlar' }, ...paySatirlari(eski, sonuc))]
        : []),
      el(
        'div',
        { class: 'gecmis-fisi' },
        el(
          'ul',
          { 'aria-label': 'Kalemler' },
          ...eski.kalemler.map((k) => el('li', { class: 'kalem' }, ...kalemIcerigi(eski.kisiler, k))),
        ),
        ...(sonuc.servis > 0
          ? [
              el(
                'p',
                { class: 'gecmis-servis' },
                el('span', { metin: 'Servis' }),
                el('span', { class: 'tutar', metin: tlYaz(sonuc.servis) }),
              ),
            ]
          : []),
        el(
          'p',
          { class: 'fis-toplam' },
          el('span', { metin: 'Toplam' }),
          el('strong', { metin: tlYaz(sonuc.toplam) }),
        ),
      ),
      ...(hesap.kalemler.length
        ? [el('p', { class: 'soluk', metin: 'Yeniden açarsan şu an açık olan hesap Geçmiş’e geçer.' })]
        : []),
      paylasimDurumu,
    ),
    el(
      'div',
      { class: 'dugmeler' },
      el('button', {
        type: 'button',
        class: 'sil',
        metin: 'Hesabı sil',
        onclick: () => {
          durumuDegistir({ gecmis: gecmistenSil(gecmis, kayit.id) }, `${yerAdi(kayit)} silindi.`)
          panel.close()
        },
      }),
      el('button', {
        type: 'button',
        metin: 'Yeniden aç',
        onclick: () => {
          durumuDegistir(yenidenAc(gecmis, hesap, kayit.id), `${yerAdi(kayit)} yeniden açıldı.`)
          panel.close()
          acilinca()
        },
      }),
      // Paylaşanı seçilmemiş kalem varsa kart eksik çıkardı; önce yeniden açılmalı.
      ...(ozetEngeli(eski, sonuc) === null
        ? [el('button', { type: 'button', class: 'ana', metin: 'Kartı paylaş', onclick: paylas })]
        : []),
    ),
  )
}

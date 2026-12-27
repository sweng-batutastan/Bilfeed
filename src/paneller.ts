// Kişi, kalem ve yeni hesap panelleri.
import { basHarfler, dene, el, panelAc, renkStili } from './arayuz'
import { gunYaz, yeniHesap } from './arsiv'
import { degistir, durumuDegistir, gecmis, hesap, sil } from './durum'
import {
  EN_BUYUK_ADET,
  kalemDegistir,
  kalemEkle,
  kalemSil,
  kisiDegistir,
  kisiSil,
} from './duzenle'
import type { Kalem, Kisi } from './hesap'
import { kurusaCevir, tlYaz, tutarYaz } from './para'

export const hataKutusu = () => el('p', { class: 'hata', role: 'alert' })

export function alan(etiket: string, ozellikler: Record<string, string | number>) {
  const input = el('input', { autocomplete: 'off', ...ozellikler })
  return { input, kutu: el('label', { class: 'alan' }, etiket, input) }
}

export function formYap(gonderilince: () => void, ...icerik: HTMLElement[]): HTMLFormElement {
  return el(
    'form',
    {
      novalidate: true,
      onsubmit: (olay) => {
        olay.preventDefault()
        gonderilince()
      },
    },
    ...icerik,
  )
}

export function kisiDuzenlePaneli(kisi: Kisi): void {
  const ad = alan('Ad', { maxlength: 30, value: kisi.ad, enterkeyhint: 'done' })
  const hata = hataKutusu()
  const panel = panelAc(
    'Kişiyi düzenle',
    formYap(
      () => {
        if (dene(hata, () => degistir(kisiDegistir(hesap, kisi.id, ad.input.value)))) panel.close()
      },
      ad.kutu,
      hata,
      el(
        'div',
        { class: 'dugmeler' },
        el('button', {
          type: 'button',
          class: 'sil',
          metin: 'Kişiyi sil',
          onclick: () => {
            sil(`${kisi.ad} silindi.`, kisiSil(hesap, kisi.id))
            panel.close()
          },
        }),
        el('button', { class: 'ana', metin: 'Kaydet' }),
      ),
    ),
  )
}

/** Paylaşanı seçilmemiş ilk kalem; fişten gelen kalemler böylece art arda geçilir. */
function siradaki(haricId: string): Kalem | undefined {
  const masada = new Set(hesap.kisiler.map((k) => k.id))
  return hesap.kalemler.find((k) => k.id !== haricId && !k.kisiler.some((id) => masada.has(id)))
}

export function kalemPaneli(kalem?: Kalem): void {
  const kisiler = hesap.kisiler
  const secili = new Set(kalem?.kisiler)
  const ad = alan('Kalem', { maxlength: 60, value: kalem?.ad ?? '', enterkeyhint: 'next' })
  // Hazır "1" yazılı gelseydi, alana dokunup 3 yazınca 13 olurdu.
  const adet = alan('Adet', {
    inputmode: 'numeric',
    maxlength: 3,
    placeholder: 1,
    value: kalem?.adet ?? '',
    enterkeyhint: 'next',
  })
  const fiyat = alan('Birim fiyat', {
    inputmode: 'decimal',
    maxlength: 12,
    placeholder: '0,00',
    value: kalem ? tutarYaz(kalem.birimFiyat) : '',
    enterkeyhint: 'done',
  })
  const hata = hataKutusu()
  const durum = el('p', { class: 'soluk', role: 'status' })
  const onizleme = el('p', { class: 'onizleme', role: 'status' })

  const herkes = el('button', {
    type: 'button',
    class: 'herkes',
    metin: 'Herkes',
    onclick: () => {
      const hepsi = secili.size === kisiler.length
      secili.clear()
      if (!hepsi) kisiler.forEach((k) => secili.add(k.id))
      guncelle()
    },
  })
  const kisiDugmeleri = kisiler.map((k) =>
    el(
      'button',
      {
        type: 'button',
        class: 'kisi-sec',
        style: renkStili(kisiler, k.id),
        onclick: () => {
          if (!secili.delete(k.id)) secili.add(k.id)
          guncelle()
        },
      },
      el('span', { class: 'rozet', 'aria-hidden': 'true', 'data-harf': basHarfler(k.ad) }),
      el('span', { class: 'kisi-ad', metin: k.ad }),
    ),
  )

  function guncelle(): void {
    kisiDugmeleri.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(secili.has(kisiler[i]!.id))),
    )
    herkes.setAttribute('aria-pressed', String(secili.size === kisiler.length))

    const birim = kurusaCevir(fiyat.input.value)
    const adetMetni = adet.input.value.trim() || '1'
    const sayi = /^\d+$/.test(adetMetni) ? Number(adetMetni) : 0
    let metin = kisiler.length ? 'Paylaşanları seç.' : 'Paylaşanları seçmek için önce kişi ekle.'
    if (secili.size > 0) {
      metin = `${secili.size} kişi`
      if (birim !== null && sayi >= 1 && sayi <= EN_BUYUK_ADET) {
        const tutar = birim * sayi
        const yaklasik = tutar % secili.size ? 'yaklaşık ' : ''
        metin += `, kişi başı ${yaklasik}${tlYaz(Math.floor(tutar / secili.size))}`
      }
    }
    onizleme.textContent = metin
  }
  adet.input.addEventListener('input', guncelle)
  fiyat.input.addEventListener('input', guncelle)

  const kaydet = () =>
    dene(hata, () => {
      const girdi = {
        ad: ad.input.value,
        adet: adet.input.value,
        fiyat: fiyat.input.value,
        kisiler: kisiler.filter((k) => secili.has(k.id)).map((k) => k.id),
      }
      degistir(kalem ? kalemDegistir(hesap, kalem.id, girdi) : kalemEkle(hesap, girdi))
    })
  const kaydetVeDevam = () => {
    const eklenen = ad.input.value.trim()
    if (!kaydet()) return
    durum.textContent = `${eklenen} eklendi. Sıradakini yaz.`
    for (const { input } of [ad, adet, fiyat]) input.value = ''
    secili.clear()
    guncelle()
    ad.input.focus()
  }

  const dugmeler = kalem
    ? [
        el('button', {
          type: 'button',
          class: 'sil',
          metin: 'Kalemi sil',
          onclick: () => {
            sil(`${kalem.ad} silindi.`, kalemSil(hesap, kalem.id))
            panel.close()
          },
        }),
        el('button', { class: 'ana', metin: siradaki(kalem.id) ? 'Sıradaki kalem' : 'Kaydet' }),
      ]
    : [
        el('button', { type: 'button', metin: 'Ekle, sıradakine geç', onclick: kaydetVeDevam }),
        el('button', { class: 'ana', metin: 'Ekle' }),
      ]

  const alanlar = el('div', { class: 'kalem-alanlari' }, ad.kutu, adet.kutu, fiyat.kutu)
  const secim = el(
    'div',
    { class: 'secim', role: 'group', 'aria-label': 'Kim yedi?' },
    el('div', { class: 'secimler' }, ...kisiDugmeleri),
    el('div', { class: 'secim-alt' }, onizleme, ...(kisiler.length > 1 ? [herkes] : [])),
  )
  guncelle()
  const panel = panelAc(
    kalem ? kalem.ad : 'Yeni kalem',
    formYap(
      () => {
        if (!kaydet()) return
        panel.close()
        const sonraki = kalem && secili.size > 0 && siradaki(kalem.id)
        if (sonraki) kalemPaneli(sonraki)
      },
      // Var olan kalemde asıl iş kişileri seçmektir, yeni kalemde adını yazmak.
      ...(kalem ? [secim, alanlar] : [alanlar, secim]),
      hata,
      durum,
      el('div', { class: 'dugmeler' }, ...dugmeler),
    ),
  )
  if (!kalem) ad.input.focus()
}

export function yeniHesapPaneli(bitince: () => void): void {
  const dolu = hesap.kalemler.length > 0
  const yer = alan('Neredeydiniz?', {
    maxlength: 40,
    value: hesap.yer ?? '',
    placeholder: 'İstersen yaz',
    enterkeyhint: 'done',
  })
  const tarih = alan('Tarih', { type: 'date', value: hesap.tarih ?? gunYaz(), max: gunYaz() })
  const basla = (kisiler: Kisi[]) => {
    durumuDegistir(
      yeniHesap(gecmis, hesap, kisiler, yer.input.value, tarih.input.value),
      dolu ? 'Hesap Geçmiş’e kaydedildi.' : 'Yeni hesap açıldı.',
    )
    panel.close()
    bitince()
  }
  const panel = panelAc(
    'Yeni hesap',
    formYap(
      () => basla(hesap.kisiler),
      ...(dolu
        ? [
            el('p', { metin: 'Şu anki hesap Geçmiş’e kaydedilir, oradan yeniden bakabilirsin.' }),
            el('div', { class: 'yer-ve-tarih' }, yer.kutu, tarih.kutu),
          ]
        : [el('p', { metin: 'Aynı kişilerle devam edebilir ya da masayı boşaltabilirsin.' })]),
      el(
        'div',
        { class: 'dugmeler' },
        el('button', { type: 'button', metin: 'Masayı boşalt', onclick: () => basla([]) }),
        el('button', { class: 'ana', metin: 'Kişiler kalsın' }),
      ),
    ),
  )
}

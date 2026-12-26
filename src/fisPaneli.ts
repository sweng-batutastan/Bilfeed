// Fiş çekme: fotoğraf alınır, telefonda okunur, kalemler düzeltilip hesaba eklenir.
import { dene, el, panelAc } from './arayuz'
import { degistir, hesap } from './durum'
import { EN_BUYUK_ADET, kalemleriEkle, servisDegistir } from './duzenle'
import { fisiCoz, satirlaraAyir, type Fis, type FisKalemi } from './fis'
import { alan, formYap, hataKutusu } from './paneller'
import { kurusaCevir, tlYaz, tutarYaz } from './para'

/** Uzun fişte küçük harfler okunur kalsın, ama köprüden geçen resim de şişmesin. */
const EN_UZUN_KENAR = 3200

async function kucult(dosya: File): Promise<string> {
  const resim = await createImageBitmap(dosya)
  const oran = Math.min(1, EN_UZUN_KENAR / Math.max(resim.width, resim.height))
  const tuval = el('canvas', {
    width: Math.round(resim.width * oran),
    height: Math.round(resim.height * oran),
  })
  tuval.getContext('2d')!.drawImage(resim, 0, 0, tuval.width, tuval.height)
  resim.close()
  return tuval.toDataURL('image/jpeg', 0.9).split(',')[1]!
}

async function fisiOku(dosya: File): Promise<Fis> {
  const { yaziyiOku } = await import('./android')
  return fisiCoz(satirlaraAyir(await yaziyiOku(await kucult(dosya))))
}

let secici: HTMLInputElement | null = null

/** `bitince`, fişteki servis hesaba yazıldığında formun yenilenmesi içindir. */
export function fisCek(kamera: boolean, bitince: () => void): void {
  secici?.remove()
  secici = el('input', {
    type: 'file',
    accept: 'image/*',
    capture: kamera ? 'environment' : undefined,
    hidden: true,
    onchange: () => {
      const dosya = secici?.files?.[0]
      if (dosya) void okumaPaneli(dosya, kamera, bitince)
    },
  })
  document.body.append(secici)
  secici.click()
}

async function okumaPaneli(dosya: File, kamera: boolean, bitince: () => void): Promise<void> {
  const durum = el('p', { role: 'status', metin: 'Fiş okunuyor…' })
  const panel = panelAc('Fiş', durum)
  let fis: Fis | null = null
  try {
    fis = await fisiOku(dosya)
  } catch (e) {
    console.warn('Fiş okunamadı:', e)
  }
  // Beklemeden kapatıldıysa sonuç gösterilmez.
  if (!panel.open) return
  if (fis?.kalemler.length) {
    durum.replaceWith(kontrolFormu(fis, panel, bitince))
    return
  }
  durum.textContent = fis
    ? 'Fişte fiyatlı bir satır bulunamadı. Fişi düz bir yere koy, gölge düşürmeden yakından çek.'
    : 'Fotoğraf okunamadı. Bir daha dene.'
  panel.append(
    el(
      'div',
      { class: 'dugmeler' },
      el('button', {
        type: 'button',
        class: 'ana',
        metin: kamera ? 'Yeniden çek' : 'Başka fotoğraf seç',
        onclick: () => {
          panel.close()
          fisCek(kamera, bitince)
        },
      }),
    ),
  )
}

function kontrolFormu(fis: Fis, panel: HTMLDialogElement, bitince: () => void): HTMLElement {
  type Satir = Record<'ad' | 'adet' | 'fiyat', HTMLInputElement>
  let satirlar: Satir[] = []
  const liste = el('ul', { 'aria-label': 'Fişteki kalemler' })
  const karsilastirma = el('p', { role: 'status' })
  const hata = hataKutusu()
  const servisKutusu = el('input', { type: 'checkbox', checked: true, onchange: () => guncelle() })
  const ekleDugmesi = el('button', { class: 'ana' })

  /** Okunan kalemler fişteki toplamı tutmuyorsa eksik ya da yanlış satır vardır. */
  function guncelle(): void {
    let toplam = fis.servis && servisKutusu.checked ? fis.servis : 0
    for (const s of satirlar) {
      toplam += (kurusaCevir(s.fiyat.value) ?? 0) * (Number(s.adet.value.trim() || 1) || 0)
    }
    ekleDugmesi.textContent = `${satirlar.length} kalemi ekle`
    ekleDugmesi.disabled = satirlar.length === 0
    const fark = fis.toplam === null ? 0 : toplam - fis.toplam
    karsilastirma.className = fark ? 'hata' : 'soluk'
    karsilastirma.textContent =
      fis.toplam === null
        ? `Toplam ${tlYaz(toplam)}. Fişteki toplam okunamadı, kendin karşılaştır.`
        : fark
          ? `Fişte ${tlYaz(fis.toplam)} yazıyor, burada ${tlYaz(toplam)} var. ${tlYaz(Math.abs(fark))} ${fark > 0 ? 'fazla' : 'eksik'}.`
          : `Toplam ${tlYaz(toplam)}, fişle tutuyor.`
  }

  function satirEkle(kalem?: FisKalemi): Satir {
    const ad = alan('Kalem', { maxlength: 60, value: kalem?.ad ?? '' })
    const adet = alan('Adet', {
      inputmode: 'numeric',
      maxlength: String(EN_BUYUK_ADET).length,
      placeholder: 1,
      value: kalem?.adet ?? '',
    })
    const fiyat = alan('Birim fiyat', {
      inputmode: 'decimal',
      maxlength: 12,
      placeholder: '0,00',
      value: kalem ? tutarYaz(kalem.birimFiyat) : '',
    })
    ad.kutu.classList.add('fis-ad')
    const satir: Satir = { ad: ad.input, adet: adet.input, fiyat: fiyat.input }
    const kutu = el(
      'li',
      { class: 'fis-satiri', oninput: guncelle },
      ad.kutu,
      adet.kutu,
      fiyat.kutu,
      el('button', {
        type: 'button',
        class: 'sil',
        'aria-label': 'Satırı çıkar',
        metin: '✕',
        onclick: () => {
          satirlar = satirlar.filter((s) => s !== satir)
          kutu.remove()
          guncelle()
        },
      }),
    )
    satirlar.push(satir)
    liste.append(kutu)
    return satir
  }

  fis.kalemler.forEach((k) => satirEkle(k))
  guncelle()
  return formYap(
    () => {
      const oldu = dene(hata, () => {
        let yeni = kalemleriEkle(
          hesap,
          satirlar.map((s) => ({
            ad: s.ad.value,
            adet: s.adet.value,
            fiyat: s.fiyat.value,
            kisiler: [],
          })),
        )
        if (fis.servis && servisKutusu.checked) {
          yeni = servisDegistir(yeni, 'tutar', tutarYaz(fis.servis))
        }
        degistir(yeni)
      })
      if (!oldu) return
      panel.close()
      bitince()
    },
    el('p', { metin: 'Okunanları fişle karşılaştır, yanlış olanı düzelt.' }),
    liste,
    el('button', {
      type: 'button',
      metin: 'Eksik satır ekle',
      onclick: () => {
        const satir = satirEkle()
        guncelle()
        satir.ad.focus()
      },
    }),
    ...(fis.servis
      ? [
          el(
            'label',
            { class: 'onay' },
            servisKutusu,
            hesap.servis.tur === 'yuzde' && hesap.servis.oran === 0
              ? `Fişteki servisi de ekle: ${tlYaz(fis.servis)}`
              : `Servisi fiştekiyle değiştir: ${tlYaz(fis.servis)}`,
          ),
        ]
      : []),
    karsilastirma,
    hata,
    el('div', { class: 'dugmeler' }, ekleDugmesi),
  )
}

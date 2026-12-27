// Fiş çekme: fotoğraf alınır, telefonda okunur, kalemler düzeltilip hesaba eklenir.
import { AI_ADRESI, AiHatasi, aiOku } from './aiFis'
import { dene, el, panelAc } from './arayuz'
import { degistir, hesap } from './durum'
import { EN_BUYUK_ADET, kalemleriEkle, servisDegistir } from './duzenle'
import { fisiCoz, satirlaraAyir, type Fis, type FisKalemi } from './fis'
import { izinIste } from './hakkinda'
import { kameraAc, type Kamera } from './kamera'
import { alan, formYap, hataKutusu, kalemPaneli } from './paneller'
import { kurusaCevir, tlYaz, tutarYaz } from './para'

/** Uzun fişte küçük harfler okunur kalsın, ama köprüden geçen resim de şişmesin. */
const EN_UZUN_KENAR = 3200
/** AI'a giden resim mobil internette de çabuk yüklensin. */
const AI_KENARI = 2000

/** Yeniden çizilen resimde konum gibi fotoğraf bilgileri kalmaz. */
async function kucult(dosya: Blob, kenar: number): Promise<HTMLCanvasElement> {
  const resim = await createImageBitmap(dosya)
  const oran = Math.min(1, kenar / Math.max(resim.width, resim.height))
  const tuval = el('canvas', {
    width: Math.round(resim.width * oran),
    height: Math.round(resim.height * oran),
  })
  tuval.getContext('2d')!.drawImage(resim, 0, 0, tuval.width, tuval.height)
  resim.close()
  return tuval
}

async function aiIcinHazirla(dosya: Blob): Promise<Blob> {
  const tuval = await kucult(dosya, AI_KENARI)
  return new Promise((tamam, hata) =>
    tuval.toBlob((b) => (b ? tamam(b) : hata(new Error('Resim hazırlanamadı'))), 'image/jpeg', 0.85),
  )
}

async function fisiOku(dosya: Blob): Promise<Fis> {
  const { yaziyiOku } = await import('./android')
  const resim = (await kucult(dosya, EN_UZUN_KENAR)).toDataURL('image/jpeg', 0.9).split(',')[1]!
  return fisiCoz(satirlaraAyir(await yaziyiOku(resim)))
}

/** Okunamazsa nedenini günlüğe yazar, null döner. */
async function fisiDene(resim: Blob): Promise<Fis | null> {
  try {
    return await fisiOku(resim)
  } catch (e) {
    console.warn('Fiş okunamadı:', e)
    return null
  }
}

let secici: HTMLInputElement | null = null

/** Galeriyi ya da telefonun kendi kamerasını açar. */
function dosyaSec(kamera: boolean, secilince: (resim: Blob) => void): void {
  secici?.remove()
  secici = el('input', {
    type: 'file',
    accept: 'image/*',
    capture: kamera ? 'environment' : undefined,
    hidden: true,
    onchange: () => {
      const dosya = secici?.files?.[0]
      if (dosya) secilince(dosya)
    },
  })
  document.body.append(secici)
  secici.click()
}

/** Galeriden fiş okur. `bitince`, fişteki servis hesaba yazılınca formun yenilenmesi içindir. */
export function galeridenOku(bitince: () => void): void {
  dosyaSec(false, (resim) => void okumaPaneli(resim, 'Başka fotoğraf seç', bitince))
}

export function fisCek(bitince: () => void): void {
  const kamera: Kamera = kameraAc({
    cekilince: async (resim) => {
      const fis = await fisiDene(resim)
      if (!kamera.acik()) return
      let eklendi = false
      const panel = sonucPaneli(resim, fis, 'Yeniden çek', () => {}, () => {
        eklendi = true
        kamera.kapat()
        bitince()
      })
      // Panel eklemeden kapatılırsa kameraya dönülür.
      panel.addEventListener('close', () => {
        if (!eklendi) kamera.devam()
      })
    },
    galeri: () =>
      dosyaSec(false, (resim) => {
        kamera.kapat()
        void okumaPaneli(resim, 'Başka fotoğraf seç', bitince)
      }),
    elleYaz: () => {
      kamera.kapat()
      kalemPaneli()
    },
    telefonKamerasi: () =>
      dosyaSec(true, (resim) => {
        kamera.kapat()
        void okumaPaneli(resim, 'Başka fotoğraf seç', bitince)
      }),
  })
}

async function okumaPaneli(resim: Blob, tekrar: string, bitince: () => void): Promise<void> {
  const bekleme = panelAc('Fiş', el('p', { role: 'status', metin: 'Fiş okunuyor…' }))
  const fis = await fisiDene(resim)
  // Beklemeden kapatıldıysa sonuç gösterilmez.
  if (!bekleme.open) return
  bekleme.close()
  sonucPaneli(resim, fis, tekrar, () => galeridenOku(bitince), bitince)
}

function sonucPaneli(
  resim: Blob,
  fis: Fis | null,
  tekrar: string,
  tekrarla: () => void,
  bitince: () => void,
): HTMLDialogElement {
  if (!fis?.kalemler.length) return okunamadiPaneli(resim, fis, tekrar, tekrarla, bitince)
  const panel = panelAc(kalemBasligi(fis))
  const ai = aiKutusu(resim, panel, bitince)
  panel.append(kontrolFormu(fis, panel, bitince, ai))
  return panel
}

const kalemBasligi = (fis: Fis) => `${fis.kalemler.length} kalem bulundu`

function okunamadiPaneli(
  resim: Blob,
  fis: Fis | null,
  tekrar: string,
  tekrarla: () => void,
  bitince: () => void,
): HTMLDialogElement {
  const panel = panelAc(
    'Fiş okunamadı',
    el('p', {
      role: 'status',
      metin: fis
        ? 'Fişte fiyatlı bir satır bulunamadı. Fişi düz bir yere koy, gölge düşürmeden yakından çek.'
        : 'Fotoğraf okunamadı. Bir daha dene.',
    }),
  )
  // Karanlık, bulanık ya da yarım çıkmış fotoğrafı kullanıcı kendisi görsün.
  const adres = URL.createObjectURL(resim)
  panel.addEventListener('close', () => URL.revokeObjectURL(adres))
  const onizleme = el('img', {
    class: 'okunan-foto',
    src: adres,
    alt: 'Okunmaya çalışılan fotoğraf',
    onerror: () => onizleme.remove(),
  })
  panel.append(onizleme)
  const ai = aiKutusu(resim, panel, bitince)
  if (ai) panel.append(ai)
  panel.append(
    el(
      'div',
      { class: 'dugmeler' },
      el('button', {
        type: 'button',
        class: 'ana',
        metin: tekrar,
        onclick: () => {
          panel.close()
          tekrarla()
        },
      }),
    ),
  )
  return panel
}

/** Fotoğraf ancak buradaki düğmeye basılınca telefondan çıkar. Sonuç aynı panelde gösterilir. */
function aiKutusu(
  resim: Blob,
  panel: HTMLDialogElement,
  bitince: () => void,
): HTMLElement | undefined {
  if (!AI_ADRESI) return
  const kesici = new AbortController()
  panel.addEventListener('close', () => kesici.abort())
  const hata = hataKutusu()
  const oku = async () => {
    dugme.disabled = true
    dugme.textContent = 'AI okuyor…'
    hata.textContent = ''
    try {
      const jpeg = await aiIcinHazirla(resim).catch((e: unknown) => {
        console.warn('Fotoğraf hazırlanamadı:', e)
        throw new AiHatasi('Fotoğraf açılamadı. Fişi yeniden çek.')
      })
      const fis = await aiOku(jpeg, kesici.signal)
      if (!panel.open) return
      panel.querySelector('h2')!.textContent = kalemBasligi(fis)
      panel.setAttribute('aria-label', kalemBasligi(fis))
      panel.querySelector('.panel-ust')!.after(kontrolFormu(fis, panel, bitince))
      // Telefonun okuduğu kalemlerin ya da "okunamadı" yazısının yerini alır.
      while (panel.children.length > 2) panel.lastElementChild!.remove()
      panel.scrollTop = 0
    } catch (e) {
      if (!panel.open) return
      console.warn('AI okuyamadı:', e)
      hata.textContent = e instanceof AiHatasi ? e.message : 'AI fişi okuyamadı.'
      dugme.disabled = false
      dugme.textContent = 'AI ile yeniden oku'
    }
  }
  const dugme = el('button', {
    type: 'button',
    metin: 'AI ile yeniden oku',
    'data-odak': 'ai-oku',
    onclick: () => izinIste(() => void oku()),
  })
  return el(
    'div',
    { class: 'ai-kutusu' },
    dugme,
    el('p', {
      class: 'soluk',
      metin:
        'Fişin fotoğrafı internet üzerinden Google’a gönderilir. Google onu ürünlerini geliştirmek için kullanabilir. Üstünde kişisel bilgi varsa gönderme.',
    }),
    hata,
  )
}

function kontrolFormu(
  fis: Fis,
  panel: HTMLDialogElement,
  bitince: () => void,
  ai?: HTMLElement,
): HTMLElement {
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
    // Okunanlar fişle tutuyorsa fotoğrafı göndermeye gerek yoktur.
    if (ai) ai.hidden = fis.toplam !== null && !fark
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
    ...(ai ? [ai] : []),
    hata,
    el('div', { class: 'dugmeler' }, ekleDugmesi),
  )
}

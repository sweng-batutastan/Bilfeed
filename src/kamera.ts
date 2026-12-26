// Uygulama içindeki tam ekran kamera. Yalnızca fotoğrafı alır; okuma fisPaneli.ts'dedir.
import { el } from './arayuz'

/** Bazı telefonlar fotoğraf isteğini yanıtsız bırakır; o zaman görüntüdeki kare alınır. */
const FOTOGRAF_BEKLEME = 4000

/** TypeScript'in tanımadığı, Android'de bulunan flaş ve netleme ayarları. */
type KameraAyari = MediaTrackConstraintSet & { torch?: boolean; focusMode?: string }
type KameraOzelligi = MediaTrackCapabilities & { torch?: boolean; focusMode?: string[] }

interface KameraOlaylari {
  /** Fotoğraf çekilince çağrılır; bitene kadar ekranda "Okunuyor" yazar. */
  cekilince: (resim: Blob) => Promise<void>
  galeri: () => void
  elleYaz: () => void
  telefonKamerasi: () => void
}

export interface Kamera {
  kapat: () => void
  /** Donan görüntüyü yeniden canlandırır. */
  devam: () => void
  acik: () => boolean
}

const SVG = 'http://www.w3.org/2000/svg'

function cizim(sinif: string, kutu: string, yol: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('class', sinif)
  svg.setAttribute('viewBox', kutu)
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(SVG, 'path')
  path.setAttribute('d', yol)
  svg.append(path)
  return svg
}

function hataMetni(e: unknown): string {
  const ad = e instanceof DOMException ? e.name : ''
  if (ad === 'NotAllowedError') {
    return 'Fişi çekmek için kamera izni gerekiyor. Tekrar dene; izin sorulmazsa telefonun ayarlarından Bilfeed’e kamera izni ver.'
  }
  if (ad === 'NotReadableError') return 'Kamerayı başka bir uygulama kullanıyor olabilir.'
  return 'Kamera burada açılamadı. Telefonun kamera uygulamasını kullanabilirsin.'
}

/** Görüntüdeki kareyi tuvale alır; okuma sürerken ekranda bu kare durur. */
async function kareAl(video: HTMLVideoElement, tuval: HTMLCanvasElement): Promise<Blob> {
  tuval.width = video.videoWidth
  tuval.height = video.videoHeight
  tuval.getContext('2d')!.drawImage(video, 0, 0)
  return new Promise((tamam, hata) =>
    tuval.toBlob((b) => (b ? tamam(b) : hata(new Error('Kare alınamadı'))), 'image/jpeg', 0.92),
  )
}

/** Tam çözünürlüklü fotoğraf; telefon veremezse null. */
async function fotografAl(iz: MediaStreamTrack): Promise<Blob | null> {
  if (!('ImageCapture' in window)) return null
  const sure = new Promise<null>((tamam) => setTimeout(() => tamam(null), FOTOGRAF_BEKLEME))
  try {
    return await Promise.race([new ImageCapture(iz).takePhoto(), sure])
  } catch {
    return null
  }
}

export function kameraAc(olaylar: KameraOlaylari): Kamera {
  let akis: MediaStream | null = null
  /** Kapatılan ya da yenilenen açma isteğinin geç gelen görüntüsü kullanılmaz. */
  let istek = 0
  let flasAcik = false
  let mesgul = false

  const video = el('video', { playsinline: true, muted: true, 'aria-label': 'Kamera görüntüsü' })
  video.muted = true
  const tuval = el('canvas', { 'aria-hidden': 'true' })
  const durum = el('p', { class: 'cam kamera-durumu', role: 'status' })
  const flas = el(
    'button',
    {
      type: 'button',
      class: 'cam yuvarlak',
      'aria-label': 'Flaş',
      'aria-pressed': 'false',
      hidden: true,
      onclick: () => void flasiAyarla(!flasAcik),
    },
    cizim('ikon', '0 0 24 24', 'M13 2.5L5 13.5h6l-1 8 8-11h-6z'),
  )
  const deklansor = el('button', {
    type: 'button',
    class: 'deklansor',
    'aria-label': 'Çek',
    disabled: true,
    onclick: () => void cek(),
  })
  const kumanda = el(
    'div',
    { class: 'cam kamera-kumanda' },
    el('button', { type: 'button', metin: 'Galeri', onclick: olaylar.galeri }),
    deklansor,
    el('button', { type: 'button', metin: 'Elle yaz', onclick: olaylar.elleYaz }),
  )
  const telefonKamerasi = el('button', {
    type: 'button',
    metin: 'Telefonun kamerası',
    onclick: olaylar.telefonKamerasi,
  })
  const hataYazisi = el('p', { role: 'alert' })
  const hata = el(
    'div',
    { class: 'cam kamera-hatasi', hidden: true },
    hataYazisi,
    el(
      'div',
      { class: 'dugmeler' },
      telefonKamerasi,
      el('button', { type: 'button', class: 'ana', metin: 'Tekrar dene', onclick: () => void ac() }),
    ),
  )
  const ekran = el(
    'dialog',
    { class: 'kamera-ekrani', 'aria-label': 'Fiş çek' },
    video,
    tuval,
    el(
      'div',
      { class: 'cerceve', 'aria-hidden': 'true' },
      ...['sol-ust', 'sag-ust', 'sag-alt', 'sol-alt'].map((k) => el('span', { class: `kose ${k}` })),
      el('span', { class: 'tarama' }),
    ),
    el(
      'div',
      { class: 'kamera-ust' },
      el('button', {
        type: 'button',
        class: 'cam yuvarlak',
        'aria-label': 'Kapat',
        metin: '✕',
        onclick: () => ekran.close(),
      }),
      durum,
      el('span', { class: 'yuvarlak' }, flas),
    ),
    hata,
    kumanda,
  )

  function durumYaz(ad: 'aciliyor' | 'hazir' | 'okunuyor' | 'hata'): void {
    ekran.dataset.durum = ad
    durum.textContent = {
      aciliyor: 'Kamera açılıyor',
      hazir: 'Fişi çerçeveye al',
      okunuyor: 'Okunuyor',
      hata: '',
    }[ad]
    deklansor.disabled = ad !== 'hazir'
    hata.hidden = ad !== 'hata'
  }

  function durdur(): void {
    istek++
    akis?.getTracks().forEach((iz) => iz.stop())
    akis = null
    video.srcObject = null
    flas.hidden = true
    flasAcik = false
    flas.setAttribute('aria-pressed', 'false')
  }

  async function flasiAyarla(acik: boolean): Promise<void> {
    const iz = akis?.getVideoTracks()[0]
    try {
      await iz?.applyConstraints({ advanced: [{ torch: acik } as KameraAyari] })
      flasAcik = acik
      flas.setAttribute('aria-pressed', String(acik))
    } catch {
      flas.hidden = true
    }
  }

  async function ac(): Promise<void> {
    durdur()
    const buIstek = istek
    durumYaz('aciliyor')
    try {
      const yeni = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
      })
      if (buIstek !== istek) {
        yeni.getTracks().forEach((iz) => iz.stop())
        return
      }
      akis = yeni
      video.srcObject = yeni
      await video.play()
      if (buIstek !== istek) return
      durumYaz('hazir')
      const iz = yeni.getVideoTracks()[0]!
      const ozellik = iz.getCapabilities?.() as KameraOzelligi | undefined
      flas.hidden = !ozellik?.torch
      // Bazı telefonlar flaşı kamera açıldıktan biraz sonra bildirir.
      setTimeout(() => {
        const son = iz.getCapabilities?.() as KameraOzelligi | undefined
        if (buIstek === istek) flas.hidden = !son?.torch
      }, 800)
      if (ozellik?.focusMode?.includes('continuous')) {
        await iz.applyConstraints({ advanced: [{ focusMode: 'continuous' } as KameraAyari] })
      }
    } catch (e) {
      if (buIstek !== istek || ekran.dataset.durum === 'hazir') return
      console.warn('Kamera açılamadı:', e)
      hataYazisi.textContent = hataMetni(e)
      // İzin yoksa Android telefonun kamerasını da açtırmaz.
      telefonKamerasi.hidden = e instanceof DOMException && e.name === 'NotAllowedError'
      durdur()
      durumYaz('hata')
    }
  }

  async function cek(): Promise<void> {
    const iz = akis?.getVideoTracks()[0]
    if (!iz || mesgul) return
    mesgul = true
    try {
      const kareIstegi = kareAl(video, tuval)
      durumYaz('okunuyor')
      const kare = await kareIstegi
      // Fotoğraf isteği flaşı söndürebilir; flaş açıkken ekranda görülen kare alınır.
      const resim = (flasAcik ? null : await fotografAl(iz)) ?? kare
      if (!ekran.open) return
      // Okuma sürerken kamera ve flaş boşuna çalışmasın.
      durdur()
      await olaylar.cekilince(resim)
    } catch (e) {
      console.warn('Fotoğraf çekilemedi:', e)
      devam()
    } finally {
      mesgul = false
    }
  }

  function devam(): void {
    if (!ekran.open) return
    void ac()
  }

  // Uygulama arka plandayken kamera açık kalmaz.
  const gorunurluk = () => {
    if (ekran.dataset.durum === 'okunuyor') return
    if (document.hidden) durdur()
    else if (!akis && ekran.dataset.durum !== 'hata') void ac()
  }
  document.addEventListener('visibilitychange', gorunurluk)
  ekran.addEventListener('close', () => {
    document.removeEventListener('visibilitychange', gorunurluk)
    durdur()
    ekran.remove()
  })
  document.body.append(ekran)
  ekran.showModal()
  void ac()
  return { kapat: () => ekran.close(), devam, acik: () => ekran.open }
}

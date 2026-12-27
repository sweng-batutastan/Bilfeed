// Özet kartını paylaşma menüsüne verir.
import { el } from './arayuz'
import type { Hesap, Sonuc } from './hesap'
import { kartiCiz } from './kart'

const DOSYA_ADI = 'bilfeed-hesap.png'

async function base64Yap(resim: Blob): Promise<string> {
  const adres = await new Promise<string>((tamam, hata) => {
    const okuyan = new FileReader()
    okuyan.onload = () => tamam(okuyan.result as string)
    okuyan.onerror = () => hata(okuyan.error)
    okuyan.readAsDataURL(resim)
  })
  return adres.split(',')[1]!
}

function indir(resim: Blob): void {
  const adres = URL.createObjectURL(resim)
  el('a', { href: adres, download: DOSYA_ADI }).click()
  setTimeout(() => URL.revokeObjectURL(adres), 60_000)
}

/** Paylaşma menüsü olmayan tarayıcıda kart indirilir ve 'indirildi' döner. */
export async function kartiPaylas(
  hesap: Hesap,
  sonuc: Sonuc,
  tarih?: Date,
): Promise<'paylasildi' | 'indirildi'> {
  const resim = await kartiCiz(hesap, sonuc, tarih)
  // Android'in WebView'ı navigator.share'i tanımaz; menüyü KartPaylasici.java açar.
  if ('Capacitor' in window && /Android/.test(navigator.userAgent)) {
    const { resmiPaylas } = await import('./android')
    await resmiPaylas(await base64Yap(resim))
    return 'paylasildi'
  }
  const veri = { files: [new File([resim], DOSYA_ADI, { type: 'image/png' })] }
  if (!navigator.canShare?.(veri)) {
    indir(resim)
    return 'indirildi'
  }
  try {
    await navigator.share(veri)
  } catch (e) {
    // Menüyü göndermeden kapatmak hata değildir.
    if (!(e instanceof DOMException && e.name === 'AbortError')) throw e
  }
  return 'paylasildi'
}

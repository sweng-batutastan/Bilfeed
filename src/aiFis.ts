// Zor fişleri sunucu/ içindeki Worker üzerinden Gemini'ye okutur. Yalnızca kullanıcı isteyince çalışır.
import { EN_BUYUK_ADET } from './duzenle'
import { kalemYap, type Fis, type FisKalemi } from './fis'
import { EN_BUYUK_TUTAR } from './para'

/**
 * Yayındaki Worker'ın adresi. Boşsa AI düğmesi hiç görünmez.
 * 1.6'da bilerek kapalı: ücretsiz Gemini'nin koşulları kişisel veri gönderilmesine izin vermez.
 */
export const AI_ADRESI: string = ''

/** Worker en çok 37 saniye bekler; yavaş internette yüklemeye de pay kalsın. */
const BEKLEME = 60_000

/** Kullanıcıya olduğu gibi gösterilecek hata. */
export class AiHatasi extends Error {}

const HATALAR: Record<string, string> = {
  bolge: 'AI ile okuma bulunduğun ülkede kapalı. Kalemleri elle düzeltebilirsin.',
  sinir: 'Bugünkü AI okuma sınırı doldu. Yarın yeniden dene ya da kalemleri elle düzelt.',
  yogun: 'AI şu an yanıt vermiyor. Biraz sonra yeniden dene.',
}

const tamMi = (x: unknown, enCok: number): x is number =>
  Number.isInteger(x) && Number(x) >= 1 && Number(x) <= enCok

/** 240.5 → 24050; tutar değilse 0. */
function kurus(tl: unknown): number {
  const k = typeof tl === 'number' ? Math.round(tl * 100) : 0
  return tamMi(k, EN_BUYUK_TUTAR) ? k : 0
}

/** AI'ın cevabına güvenilmez: biçimi bozuk satırlar atlanır, hiç anlaşılmazsa null döner. */
export function aiCevabiniCoz(cevap: unknown): Fis | null {
  const { kalemler, servis, toplam } = (cevap ?? {}) as Record<string, unknown>
  if (!Array.isArray(kalemler)) return null
  return {
    kalemler: kalemler.flatMap((k): FisKalemi[] => {
      const ad = typeof k?.ad === 'string' ? k.ad.trim().replace(/\s+/g, ' ').slice(0, 60) : ''
      const tutar = kurus(k?.tutar)
      if (!ad || !tutar) return []
      return [kalemYap(ad, tamMi(k.adet, EN_BUYUK_ADET) ? k.adet : 1, tutar)]
    }),
    servis: kurus(servis),
    toplam: kurus(toplam) || null,
  }
}

/** Resim JPEG'dir. `iptal` tetiklenirse istek yarıda kesilir. */
export async function aiOku(resim: Blob, iptal: AbortSignal): Promise<Fis> {
  const kesici = new AbortController()
  const kes = () => kesici.abort()
  iptal.addEventListener('abort', kes)
  const sure = setTimeout(kes, BEKLEME)
  try {
    const yanit = await fetch(AI_ADRESI, {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: resim,
      signal: kesici.signal,
    })
    const cevap = await yanit.json().catch(() => null)
    if (!yanit.ok) throw new AiHatasi(HATALAR[cevap?.hata] ?? 'AI fişi okuyamadı.')
    const fis = aiCevabiniCoz(cevap)
    if (!fis) throw new AiHatasi('AI fişi okuyamadı.')
    if (!fis.kalemler.length) throw new AiHatasi('AI fotoğrafta fiyatlı bir satır bulamadı.')
    return fis
  } catch (e) {
    if (e instanceof AiHatasi) throw e
    if (kesici.signal.aborted) throw new AiHatasi('AI çok geç kaldı. Yeniden dene.')
    throw new AiHatasi('AI’a ulaşılamadı. İnternet bağlantını kontrol et.')
  } finally {
    clearTimeout(sure)
    iptal.removeEventListener('abort', kes)
  }
}

// Hesap yalnızca bu cihazda, tarayıcının yerel deposunda saklanır.
import { hesapla, type Hesap } from './hesap'

// github.io gibi paylaşılan adreslerde başka uygulamalarla karışmasın diye ön ekli.
const ANAHTAR = 'bilfeed.hesap'
const SURUM = 1

type Depo = Pick<Storage, 'getItem' | 'setItem'>

/** Saklanamazsa (depo dolu ya da kapalı) false döner. */
export function hesabiSakla(hesap: Hesap, depo: () => Depo = () => localStorage): boolean {
  try {
    depo().setItem(ANAHTAR, JSON.stringify({ surum: SURUM, hesap }))
    return true
  } catch {
    return false
  }
}

/** Kayıt yoksa ya da okunamıyorsa null döner. */
export function hesabiOku(depo: () => Depo = () => localStorage): Hesap | null {
  try {
    const kayit = JSON.parse(depo().getItem(ANAHTAR) ?? 'null')
    if (kayit?.surum !== SURUM || !hesapMi(kayit.hesap)) return null
    // Geçersiz tutar ya da adet varsa hesapla hata fırlatır, kayıt kullanılmaz.
    hesapla(kayit.hesap)
    return kayit.hesap
  } catch {
    return null
  }
}

const metinMi = (x: unknown) => typeof x === 'string'
const renkMi = (x: unknown) => x === undefined || (Number.isInteger(x) && Number(x) >= 0)

function hesapMi(h: any): h is Hesap {
  return (
    Array.isArray(h?.kisiler) &&
    h.kisiler.every((k: any) => metinMi(k?.id) && metinMi(k.ad) && renkMi(k.renk)) &&
    Array.isArray(h.kalemler) &&
    h.kalemler.every(
      (k: any) =>
        metinMi(k?.id) && metinMi(k.ad) && Array.isArray(k.kisiler) && k.kisiler.every(metinMi),
    ) &&
    (h.servis?.tur === 'yuzde' || h.servis?.tur === 'tutar')
  )
}

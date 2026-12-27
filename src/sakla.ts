// Veriler yalnızca bu cihazda, tarayıcının yerel deposunda saklanır.
import { gunMu, type GecmisHesap, type Grup } from './arsiv'
import { hesapla, type Hesap } from './hesap'

// github.io gibi paylaşılan adreslerde başka uygulamalarla karışmasın diye ön ekli.
// Açık hesabın anahtarı ve sürümü değişirse telefonlardaki hesap güncellemede kaybolur.
const HESAP = 'bilfeed.hesap'
const GECMIS = 'bilfeed.gecmis'
const GRUPLAR = 'bilfeed.gruplar'
const SURUM = 1

type Depo = Pick<Storage, 'getItem' | 'setItem'>
type DepoAl = () => Depo
const yerelDepo: DepoAl = () => localStorage

/** Saklanamazsa (depo dolu ya da kapalı) false döner. */
function yaz(depo: DepoAl, anahtar: string, veri: object): boolean {
  try {
    depo().setItem(anahtar, JSON.stringify({ surum: SURUM, ...veri }))
    return true
  } catch {
    return false
  }
}

/** Kayıt yoksa ya da okunamıyorsa null döner. */
function oku(depo: DepoAl, anahtar: string): any {
  try {
    const kayit = JSON.parse(depo().getItem(anahtar) ?? 'null')
    return kayit?.surum === SURUM ? kayit : null
  } catch {
    return null
  }
}

export function hesabiSakla(hesap: Hesap, depo = yerelDepo): boolean {
  return yaz(depo, HESAP, { hesap })
}

/** Kayıt yoksa ya da okunamıyorsa null döner. */
export function hesabiOku(depo = yerelDepo): Hesap | null {
  const hesap = oku(depo, HESAP)?.hesap
  return hesapMi(hesap) ? hesap : null
}

export function gecmisiSakla(hesaplar: GecmisHesap[], depo = yerelDepo): boolean {
  return yaz(depo, GECMIS, { hesaplar })
}

/** Bozuk bir kayıt yalnızca kendisi atlanır, öteki hesaplar okunur. */
export function gecmisiOku(depo = yerelDepo): GecmisHesap[] {
  return liste(oku(depo, GECMIS)?.hesaplar).filter(
    (g) => metinMi(g?.id) && hesapMi(g.hesap) && gunMu(g.hesap.tarih),
  )
}

export function gruplariSakla(gruplar: Grup[], depo = yerelDepo): boolean {
  return yaz(depo, GRUPLAR, { gruplar })
}

export function gruplariOku(depo = yerelDepo): Grup[] {
  return liste(oku(depo, GRUPLAR)?.gruplar).filter(
    (g) =>
      metinMi(g?.id) &&
      metinMi(g.ad) &&
      Array.isArray(g.uyeler) &&
      g.uyeler.every((u: any) => metinMi(u?.ad) && u.renk !== undefined && renkMi(u.renk)),
  )
}

const liste = (x: unknown): any[] => (Array.isArray(x) ? x : [])
const metinMi = (x: unknown) => typeof x === 'string'
const renkMi = (x: unknown) => x === undefined || (Number.isInteger(x) && Number(x) >= 0)

function hesapMi(h: any): h is Hesap {
  const bicimiTamam =
    Array.isArray(h?.kisiler) &&
    h.kisiler.every((k: any) => metinMi(k?.id) && metinMi(k.ad) && renkMi(k.renk)) &&
    Array.isArray(h.kalemler) &&
    h.kalemler.every(
      (k: any) =>
        metinMi(k?.id) && metinMi(k.ad) && Array.isArray(k.kisiler) && k.kisiler.every(metinMi),
    ) &&
    (h.servis?.tur === 'yuzde' || h.servis?.tur === 'tutar') &&
    (h.tarih === undefined || metinMi(h.tarih)) &&
    (h.yer === undefined || metinMi(h.yer))
  if (!bicimiTamam) return false
  try {
    // Geçersiz tutar ya da adet varsa hesapla hata fırlatır, kayıt kullanılmaz.
    hesapla(h)
    return true
  } catch {
    return false
  }
}

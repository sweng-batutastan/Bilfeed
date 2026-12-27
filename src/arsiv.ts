// Kayıtlı gruplar ve geçmiş hesaplar. Her işlev yeni liste döndürür, eskisini bozmaz.
import { adAnahtari, adiDuzelt, bosHesap, GirdiHatasi, RENK_SAYISI, yeniId } from './duzenle'
import type { Hesap, Kisi } from './hesap'

/** Masada olmayan kişi: adı ve renginin sırası. */
export interface Uye {
  ad: string
  renk: number
}

export interface Grup {
  id: string
  ad: string
  uyeler: Uye[]
}

export interface GecmisHesap {
  id: string
  /** Tarihi her zaman doludur; yeri yazılmamış olabilir. */
  hesap: Hesap & { tarih: string }
}

/** Yerel saatle YYYY-AA-GG. */
export function gunYaz(an = new Date()): string {
  const iki = (n: number) => String(n).padStart(2, '0')
  return `${an.getFullYear()}-${iki(an.getMonth() + 1)}-${iki(an.getDate())}`
}

/** Takvimde olan bir YYYY-AA-GG günü mü? */
export function gunMu(x: unknown): x is string {
  if (typeof x !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(x)) return false
  const an = new Date(`${x}T00:00:00Z`)
  return !Number.isNaN(an.getTime()) && an.toISOString().startsWith(x)
}

/** Yerel saatle o günün öğleni; gün yoksa ya da geçersizse undefined. */
export function gunuOku(gun: string | undefined): Date | undefined {
  return gunMu(gun) ? new Date(`${gun}T12:00:00`) : undefined
}

/** "2026-12-27" → "27 Aralık 2026 Pazar" */
export function tarihYaz(gun: string): string {
  return new Date(`${gun}T00:00:00Z`).toLocaleDateString('tr-TR', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  })
}

/** Hesabı geçmişe koyar. Yeni tarihli üstte durur; aynı günün son kaydedileni öndedir. */
export function gecmiseEkle(
  gecmis: GecmisHesap[],
  hesap: Hesap,
  yer = hesap.yer ?? '',
  tarih = hesap.tarih ?? '',
): GecmisHesap[] {
  // Kalemsiz hesabın saklanacak bir şeyi yoktur.
  if (hesap.kalemler.length === 0) return gecmis
  const kayit: GecmisHesap = {
    id: yeniId(),
    hesap: { ...hesap, yer: adiDuzelt(yer), tarih: gunMu(tarih) ? tarih : gunYaz() },
  }
  return [kayit, ...gecmis].sort((a, b) => b.hesap.tarih.localeCompare(a.hesap.tarih))
}

export function gecmistenSil(gecmis: GecmisHesap[], id: string): GecmisHesap[] {
  return gecmis.filter((g) => g.id !== id)
}

/** Geçmişteki hesabı yeniden açar; o an açık olan hesap geçmişe geçer. */
export function yenidenAc(
  gecmis: GecmisHesap[],
  acik: Hesap,
  id: string,
): { hesap: Hesap; gecmis: GecmisHesap[] } {
  const kayit = gecmis.find((g) => g.id === id)
  if (!kayit) return { hesap: acik, gecmis }
  return { hesap: kayit.hesap, gecmis: gecmiseEkle(gecmistenSil(gecmis, id), acik) }
}

/** Eski hesabı geçmişe koyup verilen kişilerle boş hesap başlatır. */
export function yeniHesap(
  gecmis: GecmisHesap[],
  acik: Hesap,
  kisiler: Kisi[],
  yer: string,
  tarih: string,
): { hesap: Hesap; gecmis: GecmisHesap[] } {
  return { hesap: { ...bosHesap(), kisiler }, gecmis: gecmiseEkle(gecmis, acik, yer, tarih) }
}

/** Rengi kayıtlı olmayan eski kişiler ekranda sıralarına göre renk alır. */
export function uyeYap(kisiler: Kisi[]): Uye[] {
  return kisiler.map((k, i) => ({ ad: k.ad, renk: (k.renk ?? i) % RENK_SAYISI }))
}

/** Aynı adı bir kez bırakır; ilk görülen kalır. */
export function tekille(uyeler: Uye[]): Uye[] {
  const gorulen = new Set<string>()
  return uyeler.filter((u) => {
    const anahtar = adAnahtari(u.ad)
    if (gorulen.has(anahtar)) return false
    gorulen.add(anahtar)
    return true
  })
}

/** Daha önce birlikte hesap bölünenler, en son görülen önde. Ayrıca saklanmaz. */
export function arkadaslar(gecmis: GecmisHesap[], gruplar: Grup[]): Uye[] {
  return tekille([
    ...gecmis.flatMap((g) => uyeYap(g.hesap.kisiler)),
    ...gruplar.flatMap((g) => g.uyeler),
  ])
}

/** `id` verilirse o grubu değiştirir, verilmezse yeni grup ekler. */
export function grupKaydet(gruplar: Grup[], girilen: string, uyeler: Uye[], id?: string): Grup[] {
  const ad = adiDuzelt(girilen)
  if (!ad) throw new GirdiHatasi('Grubun adını yaz.')
  if (gruplar.some((g) => g.id !== id && adAnahtari(g.ad) === adAnahtari(ad))) {
    throw new GirdiHatasi(`"${ad}" adlı bir grup zaten var.`)
  }
  if (uyeler.length === 0) throw new GirdiHatasi('Gruba en az bir kişi seç.')
  const grup: Grup = { id: id ?? yeniId(), ad, uyeler }
  return id ? gruplar.map((g) => (g.id === id ? grup : g)) : [...gruplar, grup]
}

export function grupSil(gruplar: Grup[], id: string): Grup[] {
  return gruplar.filter((g) => g.id !== id)
}

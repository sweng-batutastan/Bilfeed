// Kişi ve kalem değişiklikleri. Her işlev yeni bir hesap döndürür, eskisini bozmaz.
import { gunYaz, type Uye } from './arsiv'
import type { Hesap, Kalem, Kisi, Servis } from './hesap'
import { kurusaCevir } from './para'

export const EN_BUYUK_ADET = 999
export const RENK_SAYISI = 10

/** Kullanıcıya olduğu gibi gösterilecek girdi hatası. */
export class GirdiHatasi extends Error {}

/** Formdan geldiği haliyle kalem bilgisi. */
export interface KalemGirdisi {
  ad: string
  adet: string
  fiyat: string
  /** Paylaşanların id'leri. */
  kisiler: string[]
}

export function bosHesap(): Hesap {
  return { kisiler: [], kalemler: [], servis: { tur: 'yuzde', oran: 0 } }
}

export const yeniId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
export const adiDuzelt = (ad: string) => ad.trim().replace(/\s+/g, ' ')
/** Büyük/küçük harf ayırmadan karşılaştırmak için. */
export const adAnahtari = (ad: string) => ad.toLocaleLowerCase('tr')

function kisiAdi(hesap: Hesap, girilen: string, haricId?: string): string {
  const ad = adiDuzelt(girilen)
  if (!ad) throw new GirdiHatasi('Kişinin adını yaz.')
  // Özet mesajında karışmasın diye aynı ad iki kez kullanılamaz.
  const ayni = (k: Kisi) => adAnahtari(k.ad) === adAnahtari(ad)
  if (hesap.kisiler.some((k) => k.id !== haricId && ayni(k))) {
    throw new GirdiHatasi(`"${ad}" zaten ekli. Ayırt edici bir ad yaz.`)
  }
  return ad
}

function kalemBilgisi(girdi: KalemGirdisi): Omit<Kalem, 'id'> {
  const ad = adiDuzelt(girdi.ad)
  if (!ad) throw new GirdiHatasi('Kalemin adını yaz.')

  // Boş bırakılan adet 1 sayılır; formda ipucu olarak 1 görünür.
  const adetMetni = girdi.adet.trim() || '1'
  const adet = /^\d+$/.test(adetMetni) ? Number(adetMetni) : 0
  if (adet < 1 || adet > EN_BUYUK_ADET) {
    throw new GirdiHatasi(`Adet 1 ile ${EN_BUYUK_ADET} arasında bir tam sayı olmalı.`)
  }

  const birimFiyat = kurusaCevir(girdi.fiyat)
  if (birimFiyat === null) {
    throw new GirdiHatasi('Fiyatı 150 veya 150,50 gibi yaz (en çok 1.000.000 TL).')
  }
  return { ad, adet, birimFiyat, kisiler: [...girdi.kisiler] }
}

/** Kullanılmayan ilk renk; hepsi kullanıldıysa baştan başlar. */
function bosRenk(kisiler: Kisi[]): number {
  for (let r = 0; r < RENK_SAYISI; r++) if (!kisiler.some((k) => k.renk === r)) return r
  return kisiler.length % RENK_SAYISI
}

export function kisiEkle(hesap: Hesap, ad: string): Hesap {
  const kisi: Kisi = { id: yeniId(), ad: kisiAdi(hesap, ad), renk: bosRenk(hesap.kisiler) }
  return { ...hesap, kisiler: [...hesap.kisiler, kisi] }
}

/** Kayıtlı kişileri masaya ekler. Zaten masada olanlar atlanır; rengi boştaysa korunur. */
export function kisileriEkle(hesap: Hesap, uyeler: Uye[]): Hesap {
  const kisiler = [...hesap.kisiler]
  for (const { ad, renk } of uyeler) {
    if (kisiler.some((k) => adAnahtari(k.ad) === adAnahtari(ad))) continue
    const dolu = kisiler.some((k) => k.renk === renk)
    kisiler.push({ id: yeniId(), ad, renk: dolu ? bosRenk(kisiler) : renk })
  }
  return { ...hesap, kisiler }
}

export function kisiDegistir(hesap: Hesap, id: string, girilen: string): Hesap {
  const ad = kisiAdi(hesap, girilen, id)
  return { ...hesap, kisiler: hesap.kisiler.map((k) => (k.id === id ? { ...k, ad } : k)) }
}

/** Kişiyi siler ve paylaştığı kalemlerden de çıkarır. */
export function kisiSil(hesap: Hesap, id: string): Hesap {
  return {
    ...hesap,
    kisiler: hesap.kisiler.filter((k) => k.id !== id),
    kalemler: hesap.kalemler.map((k) => ({ ...k, kisiler: k.kisiler.filter((x) => x !== id) })),
  }
}

export function kalemEkle(hesap: Hesap, girdi: KalemGirdisi): Hesap {
  const kalem: Kalem = { id: yeniId(), ...kalemBilgisi(girdi) }
  // Hesap günler sonra kapatılsa da geçmişte yemeğin günüyle dursun.
  const tarih = hesap.kalemler.length ? hesap.tarih : gunYaz()
  return { ...hesap, tarih, kalemler: [...hesap.kalemler, kalem] }
}

/** Fişten gelen kalemleri birlikte ekler; biri hatalıysa hiçbiri eklenmez. */
export function kalemleriEkle(hesap: Hesap, girdiler: KalemGirdisi[]): Hesap {
  return girdiler.reduce((h, girdi, i) => {
    try {
      return kalemEkle(h, girdi)
    } catch (e) {
      if (e instanceof GirdiHatasi) throw new GirdiHatasi(`${i + 1}. satır: ${e.message}`)
      throw e
    }
  }, hesap)
}

export function kalemDegistir(hesap: Hesap, id: string, girdi: KalemGirdisi): Hesap {
  const bilgi = kalemBilgisi(girdi)
  return { ...hesap, kalemler: hesap.kalemler.map((k) => (k.id === id ? { ...k, ...bilgi } : k)) }
}

export function kalemSil(hesap: Hesap, id: string): Hesap {
  return { ...hesap, kalemler: hesap.kalemler.filter((k) => k.id !== id) }
}

/** Boş giriş "servis yok" demektir. Yüzde en çok 100 olabilir. */
export function servisDegistir(hesap: Hesap, tur: Servis['tur'], metin: string): Hesap {
  // "12," gibi yazımı süren girişler hata sayılmaz.
  const deger = kurusaCevir(metin.trim().replace(/[.,]$/, '') || '0')
  if (tur === 'yuzde') {
    // Yüzde de iki haneli ondalıktır: "12,5" → 1250, yani servis oranının birimi.
    if (deger === null || deger > 10_000) {
      throw new GirdiHatasi('Yüzdeyi 0 ile 100 arasında yaz: 10 veya 12,5 gibi.')
    }
    return { ...hesap, servis: { tur, oran: deger } }
  }
  if (deger === null) {
    throw new GirdiHatasi('Tutarı 200 veya 200,50 gibi yaz (en çok 1.000.000 TL).')
  }
  return { ...hesap, servis: { tur, tutar: deger } }
}

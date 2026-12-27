// Hesap mantığı. Ekrandan bağımsızdır; bütün tutarlar tam sayı kuruştur.

export interface Kisi {
  id: string
  ad: string
  /** Ekrandaki renginin sırası. Eski kayıtlarda bulunmayabilir. */
  renk?: number
}

export interface Kalem {
  id: string
  ad: string
  adet: number
  birimFiyat: number
  /** Kalemi paylaşan kişilerin id'leri. Boşsa kalem atanmamıştır. */
  kisiler: string[]
}

/** oran yüzde birin yüzde biridir: %10 = 1000, %12,5 = 1250. */
export type Servis = { tur: 'yuzde'; oran: number } | { tur: 'tutar'; tutar: number }

export interface Hesap {
  kisiler: Kisi[]
  kalemler: Kalem[]
  servis: Servis
  /** İlk kalemin yazıldığı gün, YYYY-AA-GG. Eski kayıtlarda bulunmaz. */
  tarih?: string
  /** Hesabın ödendiği yer; geçmişe kaydederken yazılır. */
  yer?: string
}

export interface KisiPayi {
  kisiId: string
  harcama: number
  servis: number
  toplam: number
}

export interface Sonuc {
  araToplam: number
  servis: number
  toplam: number
  paylar: KisiPayi[]
  /** Kimseye atanmamış kalemlerin id'leri. */
  atanmamisKalemler: string[]
  /** Kimseye düşmeyen tutar (servis payı dahil). Kişi toplamları + bu = toplam. */
  atanmamisTutar: number
}

function tamSayiOlmali(deger: number, ad: string, enAz = 0): void {
  if (!Number.isSafeInteger(deger) || deger < enAz) {
    throw new RangeError(`${ad} en az ${enAz} olan bir tam sayı olmalı: ${deger}`)
  }
}

export function kalemTutari(kalem: Kalem): number {
  tamSayiOlmali(kalem.adet, 'Adet', 1)
  tamSayiOlmali(kalem.birimFiyat, 'Birim fiyat')
  const tutar = kalem.adet * kalem.birimFiyat
  tamSayiOlmali(tutar, 'Kalem tutarı')
  return tutar
}

export function servisTutari(araToplam: number, servis: Servis): number {
  if (servis.tur === 'tutar') {
    tamSayiOlmali(servis.tutar, 'Servis tutarı')
    return servis.tutar
  }
  tamSayiOlmali(servis.oran, 'Servis oranı')
  // Yarım kuruş yukarı yuvarlanır. BigInt, büyük çarpımlarda kaybı önler.
  return Number((BigInt(araToplam) * BigInt(servis.oran) + 5000n) / 10000n)
}

/**
 * Tutarı ağırlıklarla orantılı böler. Paylar önce aşağı yuvarlanır, artan
 * kuruşlar küsuratı en büyük olanlara birer birer verilir (eşitlikte sıradaki
 * ilk). Ağırlıkların toplamı sıfırdan büyük olmalıdır.
 */
export function orantiliBol(tutar: number, agirliklar: number[]): number[] {
  tamSayiOlmali(tutar, 'Tutar')
  agirliklar.forEach((a) => tamSayiOlmali(a, 'Ağırlık'))
  const toplamAgirlik = agirliklar.reduce((t, a) => t + BigInt(a), 0n)
  if (toplamAgirlik === 0n) throw new RangeError('Ağırlıkların toplamı sıfır olamaz')

  const parcalar = agirliklar.map((a, sira) => {
    const carpim = BigInt(tutar) * BigInt(a)
    return { sira, pay: Number(carpim / toplamAgirlik), kusurat: carpim % toplamAgirlik }
  })
  const artan = tutar - parcalar.reduce((t, p) => t + p.pay, 0)
  const oncelik = [...parcalar].sort((a, b) =>
    a.kusurat === b.kusurat ? a.sira - b.sira : a.kusurat > b.kusurat ? -1 : 1,
  )
  oncelik.slice(0, artan).forEach((p) => p.pay++)
  return parcalar.map((p) => p.pay)
}

export function hesapla({ kisiler, kalemler, servis }: Hesap): Sonuc {
  const harcama = kisiler.map(() => 0)
  // Artan kuruş hep aynı kişiye kalmasın diye kimin kaç tane aldığı sayılır.
  const alinanArtan = kisiler.map(() => 0)
  const atanmamisKalemler: string[] = []
  let atanmamisHarcama = 0
  let araToplam = 0

  for (const kalem of kalemler) {
    const tutar = kalemTutari(kalem)
    araToplam += tutar

    // Listede olmayan (silinmiş) kişiler sayılmaz, tekrar eden id bir kez sayılır.
    const paylasanlar = kisiler.flatMap((k, i) => (kalem.kisiler.includes(k.id) ? [i] : []))
    if (paylasanlar.length === 0) {
      atanmamisKalemler.push(kalem.id)
      atanmamisHarcama += tutar
      continue
    }

    const artan = tutar % paylasanlar.length
    const esitPay = (tutar - artan) / paylasanlar.length
    for (const i of paylasanlar) harcama[i]! += esitPay

    // Artan kuruşlar, o ana kadar en az artan kuruş almış olanlara gider.
    const oncelik = [...paylasanlar].sort((a, b) => alinanArtan[a]! - alinanArtan[b]! || a - b)
    for (const i of oncelik.slice(0, artan)) {
      harcama[i]!++
      alinanArtan[i]!++
    }
  }

  const servisToplami = servisTutari(araToplam, servis)
  const toplam = araToplam + servisToplami
  tamSayiOlmali(toplam, 'Hesap toplamı')

  // Atanmamış kalemler de servisten pay alır; yoksa onların servisi kişilere binerdi.
  // Hiç harcama yoksa orantı kurulamaz, servis atanmamış kalır.
  const servisPaylari =
    araToplam > 0
      ? orantiliBol(servisToplami, [...harcama, atanmamisHarcama])
      : [...harcama, servisToplami]

  return {
    araToplam,
    servis: servisToplami,
    toplam,
    paylar: kisiler.map((k, i) => ({
      kisiId: k.id,
      harcama: harcama[i]!,
      servis: servisPaylari[i]!,
      toplam: harcama[i]! + servisPaylari[i]!,
    })),
    atanmamisKalemler,
    atanmamisTutar: atanmamisHarcama + servisPaylari[kisiler.length]!,
  }
}

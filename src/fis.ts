// Fişten okunan yazı parçalarını kalemlere çevirir. Ekrandan ve kameradan bağımsızdır.
import { EN_BUYUK_ADET } from './duzenle'
import { EN_BUYUK_TUTAR } from './para'

interface Nokta {
  x: number
  y: number
}

/** Köşeler yazının okunma yönüne göre sıralıdır: sol üst, sağ üst, sağ alt, sol alt. */
export interface YaziParcasi {
  metin: string
  koseler: [Nokta, Nokta, Nokta, Nokta]
}

export interface FisKalemi {
  ad: string
  adet: number
  birimFiyat: number
}

export interface Fis {
  kalemler: FisKalemi[]
  /** Fişte ayrıca yazan servis ücreti; yoksa 0. */
  servis: number
  /** Fişte yazan genel toplam; okunamadıysa null. */
  toplam: number | null
}

/** Aynı hizadaki parçaları birleştirir: kalem adı solda, fiyatı sağda ayrı okunur. */
export function satirlaraAyir(parcalar: YaziParcasi[]): string[] {
  // Fotoğraf eğik ya da yan çekilmiş olabilir: yazıların ortak yönü yatay sayılır.
  let yonX = 0
  let yonY = 0
  for (const { koseler: k } of parcalar) {
    yonX += k[1].x - k[0].x
    yonY += k[1].y - k[0].y
  }
  const boy = Math.hypot(yonX, yonY) || 1
  const cos = yonX / boy
  const sin = yonY / boy

  const kutular = parcalar
    .map(({ metin, koseler }) => {
      const xler = koseler.map((n) => n.x * cos + n.y * sin)
      const yler = koseler.map((n) => n.y * cos - n.x * sin)
      return {
        metin,
        sol: Math.min(...xler),
        sag: Math.max(...xler),
        orta: yler.reduce((t, y) => t + y, 0) / 4,
        yukseklik: Math.hypot(koseler[3].x - koseler[0].x, koseler[3].y - koseler[0].y),
      }
    })
    .sort((a, b) => a.orta - b.orta)

  const satirlar: (typeof kutular)[] = []
  for (const kutu of kutular) {
    let enIyi: (typeof satirlar)[number] | undefined
    let enAzFark = Infinity
    for (const satir of satirlar) {
      // Üst üste binen parçalar aynı satırda olamaz.
      const pay = kutu.yukseklik / 2
      if (satir.some((k) => k.sol < kutu.sag - pay && kutu.sol < k.sag - pay)) continue
      // Kıvrık kâğıtta satır kayar; bu yüzden yatayda en yakın parçayla karşılaştırılır.
      const uzaklik = (k: (typeof kutular)[number]) => Math.max(k.sol - kutu.sag, kutu.sol - k.sag)
      const komsu = satir.reduce((a, b) => (uzaklik(b) < uzaklik(a) ? b : a))
      const fark = Math.abs(komsu.orta - kutu.orta)
      if (fark < 0.3 * (komsu.yukseklik + kutu.yukseklik) && fark < enAzFark) {
        enIyi = satir
        enAzFark = fark
      }
    }
    if (enIyi) enIyi.push(kutu)
    else satirlar.push([kutu])
  }
  return satirlar.map((s) =>
    s
      .sort((a, b) => a.sol - b.sol)
      .map((k) => k.metin.trim())
      .join(' '),
  )
}

const TUTAR = String.raw`(?<![\d.,:/])(?:\d{1,3}(?:[.,]\d{3})+|\d+)[.,]\d{2}(?![\d%]|[.,:/]\d)`
const TUTARLAR = new RegExp(TUTAR, 'g')
const BIRIM = String.raw`(?:adet|ad|porsiyon|prs|por)\b\.?`
/** "2 ADET X 120,00" */
const CARPIM = new RegExp(String.raw`(?<![\d.,])(\d{1,3})\s*(?:${BIRIM})?\s*[x×]\s*₺?(${TUTAR})`, 'i')
const BASTAKI_ADET = new RegExp(String.raw`^([1-9]\d{0,2})\s*(?:${BIRIM}|[x×](?=\s))?\s+(?=\p{L})`, 'iu')
const SONDAKI_ADET = new RegExp(String.raw`\s([1-9]\d{0,2})\s*(?:${BIRIM}|[x×])$`, 'i')

// Aranan sözler Türkçe harfler sadeleştirildikten sonra karşılaştırılır.
const VERGI = /kdv|\bvergi|\bmatrah/
const ARA_TOPLAM = /\bara ?top/
const TOPLAM = /\btoplam\b|\bodenecek\b/
const SERVIS = /\bservis\b|\bgarsoniye\b/
const KALEM_DEGIL =
  /\bnakit|\bkredi|\bkart|\bvisa\b|\bmaster|\bbanka|\bpara ustu|\biskonto|\bindirim|\btarih|\bsaat\b|\bfis\b|\bmasa\b|\badisyon|\bgarson\b|\bkasiyer|\bkasa\b|\bvkn\b|\btckn\b|\bmersis|\btutar\b|\bonay|\btel(efon)?\b[ .:]*\d|\beku\b|\bz no\b/

const sade = (metin: string) =>
  metin
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ı', 'i')

/** Tutarda hep iki kuruş hanesi vardır; ayırıcılar atılınca kalan sayı kuruştur. */
const kurus = (tutar: string) => Number(tutar.replace(/\D/g, ''))

function duzelt(satir: string): string {
  return (
    satir
      .replace(/\s+/g, ' ')
      .trim()
      // "240 ,00" ve "240, 00"
      .replace(/(\d[Oo]*) ?([.,]) ?([\dOo]{2})(?![\p{L}\d])/gu, '$1$2$3')
      // "24O,OO": sıfır yerine O okunmuş
      .replace(/(?<![\p{L}\d])[\dOo]*\d[\dOo]*[.,][\dOo]{2}(?![\p{L}\d])/gu, (t) =>
        t.replace(/o/gi, '0'),
      )
      // KDV oranı
      .replace(/% ?\d{1,2}(?:[.,]\d{1,2})?(?!\d)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

function adiTemizle(metin: string): string {
  const ad = metin
    .replace(/₺|(?<!\p{L})(?:TL|TRY)(?!\p{L})/gu, ' ')
    // Ürün kodu
    .replace(/^\s*(?:0\d+|\d{4,})\s+/, '')
    .replace(/^[^\p{L}\d(]+|[^\p{L}\d)]+$/gu, '')
    .replace(/\s+/g, ' ')
  return (ad.match(/\p{L}/gu)?.length ?? 0) >= 2 ? ad.slice(0, 60).trim() : ''
}

/** Tutar adede tam bölünmüyorsa satır tek kalem olur, adet ada yazılır. */
export function kalemYap(ad: string, adet: number, toplam: number): FisKalemi {
  return toplam % adet === 0
    ? { ad, adet, birimFiyat: toplam / adet }
    : { ad: `${adet} × ${ad}`.slice(0, 60), adet: 1, birimFiyat: toplam }
}

export function fisiCoz(hamSatirlar: string[]): Fis {
  let satirlar = hamSatirlar.map(duzelt)
  // Bazı adisyonlarda kuruş hiç yazmaz: "Adana 240"
  if (!satirlar.some((s) => s.match(TUTARLAR))) {
    satirlar = satirlar.map((s) =>
      s.replace(
        /(?<![\d.,:/-])(\d{1,3}(?:\.\d{3})+|\d{1,6})\s*(?:TL|₺)?$/i,
        '$1,00',
      ),
    )
  }

  const kalemler: FisKalemi[] = []
  let servis = 0
  let toplam: number | null = null
  let araToplam: number | null = null
  let bitti = false
  let bekleyenAd = ''
  let bekleyenCarpim: { adet: number; birim: number } | null = null
  // Bu fişte adet satırının kalemin üstüne yazıldığı kesinleşti mi?
  let carpimUstte = false

  for (const satir of satirlar) {
    const s = sade(satir)
    const tutarlar = [...satir.matchAll(TUTARLAR)]
    const son = tutarlar.at(-1)
    const tutar = son ? kurus(son[0]) : 0

    if (VERGI.test(s)) continue
    if (ARA_TOPLAM.test(s) || TOPLAM.test(s)) {
      // Tutarsız "Toplam" bir sütun başlığı olabilir.
      if (!tutar && kalemler.length === 0) continue
      if (tutar && ARA_TOPLAM.test(s)) araToplam = tutar
      else if (tutar) toplam = tutar
      bitti = true
      continue
    }
    if (SERVIS.test(s)) {
      if (tutar) servis = tutar
      continue
    }
    if (bitti || KALEM_DEGIL.test(s)) continue

    if (!son) {
      if (!/\d/.test(satir)) bekleyenAd = adiTemizle(satir)
      continue
    }
    // Eksi tutar indirimdir; tartılı ürünün "0,350 kg x 900,00" satırı kalem değildir.
    const oncesi = satir.slice(0, son.index)
    if (/-\s*[*₺]?\s*$/.test(oncesi) || /\d\s*kg\s*[x×]/i.test(satir)) continue

    const carpim = CARPIM.exec(satir)
    if (carpim) {
      const adet = Number(carpim[1])
      const birim = kurus(carpim[2]!)
      const kalan = satir.replace(carpim[0], ' ')
      const ad = adiTemizle(kalan.replace(TUTARLAR, ' '))
      if (adet < 1) continue
      if (ad) {
        const yazan = [...kalan.matchAll(TUTARLAR)].at(-1)
        const satirToplami = yazan ? kurus(yazan[0]) : adet * birim
        if (satirToplami > 0) kalemler.push(kalemYap(ad, adet, satirToplami))
        bekleyenAd = ''
        bekleyenCarpim = null
        continue
      }
      // Adet ayrı satırdaysa ya üstteki ya alttaki kaleme aittir; tutar hangisini tutuyorsa.
      const onceki = kalemler.at(-1)
      if (!carpimUstte && onceki && adet > 1 && onceki.adet === 1 && onceki.birimFiyat === adet * birim) {
        kalemler[kalemler.length - 1] = { ...onceki, adet, birimFiyat: birim }
      } else {
        bekleyenCarpim = { adet, birim }
      }
      continue
    }
    if (tutar === 0) continue

    let ad = satir.replace(TUTARLAR, ' ').replace(/[*₺]|(?<!\p{L})TL(?!\p{L})/gu, ' ').trim()
    let adet = 1
    const birim = tutarlar.length > 1 ? kurus(tutarlar.at(-2)![0]) : 0
    const bolum = birim > 0 && tutar % birim === 0 ? tutar / birim : 0
    if (bolum >= 1 && bolum <= EN_BUYUK_ADET) {
      // "Adana 2 120,00 240,00": birim fiyat ve tutar adedi doğrular.
      adet = bolum
      ad = ad
        .replace(new RegExp(String.raw`^${adet}\s*(?:${BIRIM}|[x×](?=\s))?\s+`, 'i'), '')
        .replace(new RegExp(String.raw`\s+${adet}\s*(?:${BIRIM}|[x×])?$`, 'i'), '')
    } else {
      const eslesme = BASTAKI_ADET.exec(ad) ?? SONDAKI_ADET.exec(ad)
      if (eslesme) {
        adet = Number(eslesme[1])
        ad = ad.replace(eslesme[0], ' ')
      }
    }
    ad = adiTemizle(ad) || bekleyenAd
    if (ad) {
      if (bekleyenCarpim && bekleyenCarpim.adet * bekleyenCarpim.birim === tutar) {
        adet = bekleyenCarpim.adet
        carpimUstte = true
      }
      kalemler.push(kalemYap(ad, adet, tutar))
    }
    bekleyenAd = ''
    bekleyenCarpim = null
  }

  return {
    kalemler: kalemler.filter((k) => k.birimFiyat <= EN_BUYUK_TUTAR),
    servis: servis <= EN_BUYUK_TUTAR ? servis : 0,
    toplam: toplam ?? araToplam,
  }
}

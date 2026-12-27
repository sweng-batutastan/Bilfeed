// Özetin fiş görünümlü resmi. Kâğıt iki temada da aynıdır; karanlık temadan gönderilen kart değişmez.
import { basHarfler, kisiRengi } from './arayuz'
import type { Hesap, Sonuc } from './hesap'
import { satirlaraBol, yedikleri } from './kartMetni'
import { tlYaz, tutarYaz } from './para'

/** Ölçüler telefon ekranındaki gibi yazılır, resim üç katı büyüklükte çizilir. */
const OLCEK = 3
const EN = 360
const KENAR = 20
const SOL = 42
const SAG = EN - SOL
const YAZI_SOL = SOL + 52
const ALT_BOY = 46

const ZEMIN = '#0b0b0c'
const FILIGRAN = '#19191b'
const KAGIT = '#fafaf8'
const MUREKKEP = '#121213'
const SOLUK = '#55555a'
const KESIK = '#c9c9cd'

export async function kartiCiz(hesap: Hesap, sonuc: Sonuc, tarih = new Date()): Promise<Blob> {
  const tuval = document.createElement('canvas')
  const c = tuval.getContext('2d')!
  const yaziTipi = (kalinlik: number, boy: number) => `${kalinlik} ${boy}px Onest, system-ui, sans-serif`

  // Tuval yazı tipinin inmesini beklemez; Türkçe harfler ayrı dosyadadır.
  const harfler = `ğışİĞŞ${hesap.kisiler.map((k) => k.ad).join('')}${hesap.kalemler.map((k) => k.ad).join('')}`
  await Promise.all([400, 600, 700, 800].map((k) => document.fonts.load(yaziTipi(k, 16), harfler))).catch(
    (e: unknown) => console.warn('Kartın yazı tipi yüklenemedi:', e),
  )

  const olc = (font: string) => (metin: string) => {
    c.font = font
    return c.measureText(metin).width
  }
  const yaz = (
    metin: string,
    x: number,
    y: number,
    font: string,
    renk = MUREKKEP,
    hiza: CanvasTextAlign = 'left',
  ) => {
    c.font = font
    c.fillStyle = renk
    c.textAlign = hiza
    c.fillText(metin, x, y)
  }

  // Önce satırlar ölçülür, kartın boyu buna göre belirlenir.
  const adFontu = yaziTipi(600, 17)
  const tutarFontu = yaziTipi(800, 19)
  const kalemFontu = yaziTipi(400, 13)
  const kisiler = sonuc.paylar.map((pay, i) => {
    const kisi = hesap.kisiler[i]!
    const tutar = tlYaz(pay.toplam)
    const adlar = satirlaraBol(kisi.ad, SAG - YAZI_SOL - 12 - olc(tutarFontu)(tutar), 2, olc(adFontu))
    const kalemler = satirlaraBol(yedikleri(hesap, kisi.id), SAG - YAZI_SOL, 2, olc(kalemFontu))
    const yaziBoyu = adlar.length * 21 + kalemler.length * 17
    return { kisi, pay, tutar, adlar, kalemler, yaziBoyu, boy: Math.max(yaziBoyu, 40) + 22 }
  })
  const servisli = sonuc.servis > 0
  const listeBasi = KENAR + (servisli ? 202 : 180)
  const kagitSonu = listeBasi + kisiler.reduce((t, k) => t + k.boy, 0) + 6
  const boy = kagitSonu + ALT_BOY + KENAR

  tuval.width = EN * OLCEK
  tuval.height = boy * OLCEK
  c.scale(OLCEK, OLCEK)
  c.fillStyle = ZEMIN
  c.fillRect(0, 0, EN, boy)

  // Logo sayfadaki <symbol id="logo"> çiziminden alınır (577 × 563).
  const logoYolu = new Path2D(document.querySelector('#logo path')!.getAttribute('d')!)
  const logo = (x: number, y: number, en: number, renk: string) => {
    c.save()
    c.translate(x, y)
    c.scale(en / 577, en / 577)
    c.fillStyle = renk
    c.fill(logoYolu, 'evenodd')
    c.restore()
  }
  logo(90, -50, 420, FILIGRAN)

  // Kâğıt, sol alt köşesi logodaki gibi kıvrık. Yollar index.html'deki .fis ile aynıdır.
  const sagKenar = EN - KENAR
  const altSon = kagitSonu + ALT_BOY
  c.fillStyle = KAGIT
  c.beginPath()
  c.roundRect(KENAR, KENAR, sagKenar - KENAR, kagitSonu - KENAR + 0.5, [20, 20, 0, 0])
  c.fill()
  c.beginPath()
  c.moveTo(KENAR + 101, kagitSonu)
  c.lineTo(sagKenar, kagitSonu)
  c.lineTo(sagKenar, altSon - 20)
  c.quadraticCurveTo(sagKenar, altSon, sagKenar - 20, altSon)
  c.lineTo(KENAR + 101, altSon)
  c.fill()
  c.save()
  c.translate(KENAR, kagitSonu)
  c.fill(new Path2D('M0 0H102V46H70C66 26 54 5 30 5H0Z'))
  const kivrim = c.createLinearGradient(0, 10, 0, 46)
  kivrim.addColorStop(0, '#a9a9ad')
  kivrim.addColorStop(1, '#ffffff')
  c.fillStyle = kivrim
  c.fill(new Path2D('M0 46L25 17C30 11 37 11 43 13C56 18 62 32 66 46Z'))
  c.restore()

  const kesikCizgi = (y: number) => {
    c.save()
    c.strokeStyle = KESIK
    c.setLineDash([4, 3])
    c.beginPath()
    c.moveTo(SOL, y)
    c.lineTo(SAG, y)
    c.stroke()
    c.restore()
  }

  // Üst bölüm
  logo(SOL, KENAR + 20, 28, MUREKKEP)
  yaz('Bilfeed', SOL + 37, KENAR + 41, yaziTipi(800, 20))
  const gun = tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
  yaz(gun, SAG, KENAR + 39, yaziTipi(400, 13), SOLUK, 'right')
  kesikCizgi(KENAR + 64)

  const toplam = tlYaz(sonuc.toplam)
  const toplamBoyu = Math.min(42, (42 * (SAG - SOL)) / olc(yaziTipi(800, 42))(toplam))
  yaz('Hesap toplamı', SOL, KENAR + 90, yaziTipi(400, 14), SOLUK)
  yaz(toplam, SOL - 1, KENAR + 130, yaziTipi(800, toplamBoyu))
  if (servisli) {
    const dokum = `${tutarYaz(sonuc.araToplam)} + ${tutarYaz(sonuc.servis)} servis`
    yaz(dokum, SOL, KENAR + 153, yaziTipi(400, 14), SOLUK)
  }

  // Kimin ne kadar ödediği, kişi renkleriyle. Çok küçük pay da görünür kalır.
  const dolu = kisiler.filter((k) => k.pay.toplam > 0)
  const seritY = listeBasi - 34
  if (dolu.length) {
    const enAz = 6
    const kalan = SAG - SOL - 3 * (dolu.length - 1) - enAz * dolu.length
    let x = SOL
    for (const { kisi, pay } of dolu) {
      const en = enAz + (kalan * pay.toplam) / sonuc.toplam
      c.fillStyle = kisiRengi(hesap.kisiler, kisi.id)
      c.beginPath()
      c.roundRect(x, seritY, en, 16, Math.min(6, en / 2))
      c.fill()
      x += en + 3
    }
  }

  // Kişiler
  let y = listeBasi
  kisiler.forEach((k, i) => {
    if (i > 0) kesikCizgi(y)
    const orta = y + k.boy / 2
    c.fillStyle = kisiRengi(hesap.kisiler, k.kisi.id)
    c.beginPath()
    c.arc(SOL + 20, orta, 20, 0, Math.PI * 2)
    c.fill()
    yaz(basHarfler(k.kisi.ad), SOL + 20, orta + 5, yaziTipi(700, 15), MUREKKEP, 'center')

    let satirY = orta - k.yaziBoyu / 2 + 16
    yaz(k.tutar, SAG, satirY, tutarFontu, MUREKKEP, 'right')
    for (const ad of k.adlar) {
      yaz(ad, YAZI_SOL, satirY, adFontu)
      satirY += 21
    }
    satirY -= 3
    for (const satir of k.kalemler) {
      yaz(satir, YAZI_SOL, satirY, kalemFontu, SOLUK)
      satirY += 17
    }
    y += k.boy
  })

  yaz('Bilfeed ile bölündü', SAG, altSon - 20, yaziTipi(400, 13), SOLUK, 'right')

  return new Promise((tamam, hata) =>
    tuval.toBlob((b) => (b ? tamam(b) : hata(new Error('Kart resme çevrilemedi'))), 'image/png'),
  )
}

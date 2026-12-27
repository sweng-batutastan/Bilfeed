import './style.css'
import { anaEkranOnerisi } from './anaEkran'
import { basHarfler, bolusSeridi, dene, el, renkStili, rozet } from './arayuz'
import { degistir, dinle, hesap, saklandi, silinen } from './durum'
import { kisiEkle, servisDegistir } from './duzenle'
import { fisCek, galeridenOku } from './fisPaneli'
import { hesapla, kalemTutari, type Kalem, type Servis, type Sonuc } from './hesap'
import { ozetEngeli, ozetMetni } from './ozet'
import { kalemPaneli, kisiDuzenlePaneli, yeniHesapPaneli } from './paneller'
import { tlYaz, tutarYaz } from './para'
import { kartiPaylas } from './paylas'

const bul = (id: string) => document.getElementById(id)!

const servisFormu = bul('servis') as HTMLFormElement
const servisDegeri = servisFormu.elements.namedItem('deger') as HTMLInputElement
const servisHatasi = bul('servis-hata')

/** Hızlı servis seçenekleri, yüzdenin yüzde biri cinsinden. */
const HIZLI_SERVIS = [0, 500, 1000, 1500]
/** "Başka" seçildiyse yüzde ve tutar alanı açık kalır. */
let ozelServis = false

function kalemSatiri(kalem: Kalem): HTMLElement {
  const paylasanlar = hesap.kisiler.filter((k) => kalem.kisiler.includes(k.id))
  // Dar şeride uzun adlar sığmaz.
  const adYaz = paylasanlar.length > 4 ? basHarfler : (ad: string) => ad
  return el(
    'li',
    {},
    el(
      'button',
      {
        type: 'button',
        class: 'kalem',
        'data-odak': kalem.id,
        onclick: () => kalemPaneli(kalem),
      },
      el(
        'span',
        { class: 'kalem-ad' },
        kalem.ad,
        ...(kalem.adet > 1
          ? [el('small', { metin: ` ${kalem.adet} × ${tutarYaz(kalem.birimFiyat)}` })]
          : []),
      ),
      el('span', { class: 'tutar', metin: tutarYaz(kalemTutari(kalem)) }),
      el(
        'span',
        { class: 'paylasanlar' },
        ...(paylasanlar.length
          ? paylasanlar.map((k) =>
              el('span', { style: renkStili(hesap.kisiler, k.id), metin: adYaz(k.ad) }),
            )
          : [el('span', { class: 'eksik', metin: 'Kim yedi?' })]),
      ),
    ),
  )
}

function hesapEkraniniCiz(sonuc: Sonuc): void {
  bul('kisiler').replaceChildren(
    ...hesap.kisiler.map((k) =>
      el('li', {}, el('a', { href: '#kisiler', 'aria-label': k.ad }, rozet(hesap.kisiler, k))),
    ),
    el(
      'li',
      {},
      el(
        'a',
        { href: '#kisiler', 'aria-label': 'Kişi ekle' },
        el('span', { class: 'rozet ekle', 'aria-hidden': 'true', metin: '+' }),
      ),
    ),
  )

  const bos = hesap.kalemler.length === 0
  bul('fis-bos').hidden = !bos
  bul('fis-dolu').hidden = bos
  bul('kalemler').replaceChildren(...hesap.kalemler.map(kalemSatiri))
  const eksik = sonuc.atanmamisKalemler.length
  bul('fis-durumu').textContent = eksik ? `${eksik} kalem seçilmedi` : 'Hepsi paylaşıldı'
  bul('ara-toplam').textContent = tlYaz(sonuc.araToplam)
}

function kisilerEkraniniCiz(sonuc: Sonuc): void {
  const sayi = hesap.kisiler.length
  bul('masa-baslik').textContent = sayi ? `Masada ${sayi} kişi var` : 'Masada kimler var?'
  bul('kisi-kartlari').replaceChildren(
    ...hesap.kisiler.map((k, i) => {
      const adet = hesap.kalemler.filter((m) => m.kisiler.includes(k.id)).length
      return el(
        'li',
        {},
        el(
          'button',
          {
            type: 'button',
            class: 'kisi-karti',
            style: renkStili(hesap.kisiler, k.id),
            'data-odak': k.id,
            onclick: () => kisiDuzenlePaneli(k),
          },
          el('span', { class: 'kisi-ad', metin: k.ad }),
          el(
            'span',
            { class: 'kisi-harcama' },
            el('small', { metin: `${adet} kalem` }),
            el('strong', { metin: tlYaz(sonuc.paylar[i]!.harcama) }),
          ),
        ),
      )
    }),
  )
}

function servisSeciminiCiz(): void {
  const { servis } = hesap
  const oran = servis.tur === 'yuzde' ? servis.oran : -1
  const ozel = ozelServis || !HIZLI_SERVIS.includes(oran)
  const secenek = (metin: string, secili: boolean, onclick: () => void) =>
    el('button', { type: 'button', 'aria-pressed': String(secili), metin, onclick })
  const odak = [...bul('servis-hizli').children].indexOf(document.activeElement!)
  bul('servis-hizli').replaceChildren(
    ...HIZLI_SERVIS.map((o) =>
      secenek(o ? `%${o / 100}` : 'Yok', !ozel && oran === o, () => {
        ozelServis = false
        degistir({ ...hesap, servis: { tur: 'yuzde', oran: o } })
        servisiYaz()
      }),
    ),
    secenek('Başka', ozel, () => {
      ozelServis = true
      ciz()
      servisDegeri.focus()
    }),
  )
  if (odak >= 0) (bul('servis-hizli').children[odak] as HTMLElement).focus()
  bul('servis-ozel').hidden = !ozel
}

function ozetEkraniniCiz(sonuc: Sonuc): void {
  bul('hesap-toplam').textContent = tlYaz(sonuc.toplam)
  bul('toplam-dokumu').textContent =
    sonuc.servis > 0 ? `${tlYaz(sonuc.araToplam)} + ${tlYaz(sonuc.servis)} servis` : 'Servis yok'
  bul('toplam-serit').replaceChildren(
    bolusSeridi(
      hesap.kisiler,
      sonuc.paylar.map((p) => ({ id: p.kisiId, pay: p.toplam })),
      sonuc.atanmamisTutar,
    ),
  )
  servisSeciminiCiz()
  bul('ozet').hidden = hesap.kisiler.length === 0
  bul('ozet').replaceChildren(
    ...sonuc.paylar.map((pay, i) => {
      const kisi = hesap.kisiler[i]!
      return el(
        'li',
        { class: 'pay' },
        rozet(hesap.kisiler, kisi),
        el(
          'span',
          { class: 'pay-bilgi' },
          el('span', { class: 'kisi-ad', metin: kisi.ad }),
          ...(sonuc.servis > 0
            ? [
                el('small', {
                  metin: `${tutarYaz(pay.harcama)} + ${tutarYaz(pay.servis)} servis`,
                }),
              ]
            : []),
        ),
        el('strong', { class: 'tutar', metin: tlYaz(pay.toplam) }),
      )
    }),
  )

  const eksik = sonuc.atanmamisKalemler.length
  bul('atanmamis').hidden = eksik === 0
  bul('atanmamis').textContent =
    `${eksik} kalemi kimin paylaştığı seçilmedi. Servis payıyla ${tlYaz(sonuc.atanmamisTutar)} açıkta. Seç`
  const engel = servisHatasi.textContent
    ? 'Paylaşmak için önce servis alanını düzelt.'
    : ozetEngeli(hesap, sonuc)
  // Seçilmemiş kalemleri yukarıdaki uyarı zaten söylüyor.
  bul('ozet-engeli').textContent = eksik ? '' : (engel ?? '')
  for (const id of ['kart-paylas', 'kopyala']) {
    ;(bul(id) as HTMLButtonElement).disabled = engel !== null
  }
  // Hesap değişince önceki kopya eskimiştir.
  bul('kopya-durumu').textContent = ''
  bul('kopya-metni').hidden = true
}

function ciz(): void {
  const sonuc = hesapla(hesap)
  hesapEkraniniCiz(sonuc)
  kisilerEkraniniCiz(sonuc)
  ozetEkraniniCiz(sonuc)
  bul('saklama-uyarisi').textContent = saklandi
    ? ''
    : 'Hesap bu cihaza kaydedilemedi. Uygulamayı kapatırsan girdiklerin silinir.'

  const bildirim = bul('geri-al')
  bildirim.replaceChildren()
  if (silinen) {
    const { mesaj, onceki } = silinen
    bildirim.append(
      el('span', { metin: mesaj }),
      el('button', {
        type: 'button',
        metin: 'Geri al',
        onclick: () => {
          degistir(onceki)
          servisiYaz()
        },
      }),
    )
  }
}

/** Saklanan ya da geri alınan servisi forma yazar. */
function servisiYaz(): void {
  const { servis } = hesap
  const deger = servis.tur === 'yuzde' ? servis.oran : servis.tutar
  ;(servisFormu.elements.namedItem('tur') as RadioNodeList).value = servis.tur
  servisDegeri.value = deger ? tutarYaz(deger).replace(/,00$/, '') : ''
  servisEtiketiniYaz(servis.tur)
  servisHatasi.textContent = ''
  ciz()
}

function servisEtiketiniYaz(tur: Servis['tur']): void {
  servisDegeri.setAttribute('aria-label', tur === 'yuzde' ? 'Servis yüzdesi' : 'Servis tutarı, TL')
}

function servisiOku(): void {
  const tur = new FormData(servisFormu).get('tur') === 'tutar' ? 'tutar' : 'yuzde'
  servisEtiketiniYaz(tur)
  if (dene(servisHatasi, () => degistir(servisDegistir(hesap, tur, servisDegeri.value)))) {
    // Hata yazısı degistir'den sonra silinir; kopyalama düğmesi onu görmeli.
    ciz()
    return
  }
  // Eski servis toplamda gizlice kalmasın diye düzeltilene kadar sıfır sayılır.
  servisHatasi.textContent += ' Düzeltene kadar servis eklenmez.'
  degistir(servisDegistir(hesap, tur, ''))
}

async function ozetKartiniPaylas(): Promise<void> {
  const durum = bul('kopya-durumu')
  durum.textContent = ''
  try {
    if ((await kartiPaylas(hesap, hesapla(hesap))) === 'indirildi') {
      durum.textContent = 'Kart indirildi. Mesajına resim olarak ekleyebilirsin.'
    }
  } catch (e) {
    console.warn('Kart paylaşılamadı:', e)
    durum.textContent = 'Kart paylaşılamadı. Özeti metin olarak kopyalayabilirsin.'
  }
}

async function ozetiKopyala(): Promise<void> {
  const metin = ozetMetni(hesap, hesapla(hesap))
  const kutu = bul('kopya-metni') as HTMLTextAreaElement
  try {
    await navigator.clipboard.writeText(metin)
    kutu.hidden = true
    bul('kopya-durumu').textContent = 'Kopyalandı. Mesaj uygulamasına yapıştırabilirsin.'
  } catch {
    // Pano kapalıysa (izin yok ya da HTTPS değil) metin elle kopyalanabilsin.
    kutu.value = metin
    kutu.hidden = false
    kutu.focus()
    kutu.select()
    bul('kopya-durumu').textContent = 'Otomatik kopyalanamadı. Aşağıdaki metni seçip kopyala.'
  }
}

/** Ekran adresteki #ozet ile seçilir; telefonun geri tuşu da böylece çalışır. */
function ekraniSec(): void {
  const ekran = location.hash === '#ozet' ? 'ozet' : location.hash === '#kisiler' ? 'kisiler' : 'hesap'
  for (const ad of ['hesap', 'kisiler', 'ozet']) bul(`${ad}-ekrani`).hidden = ad !== ekran
  document.body.dataset.ekran = ekran
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.getAttribute('href') === (ekran === 'hesap' ? '#' : `#${ekran}`)) {
      a.setAttribute('aria-current', 'page')
    } else a.removeAttribute('aria-current')
  })
  bul('kisi-hata').textContent = ''
  scrollTo(0, 0)
}

servisDegeri.addEventListener('input', servisiOku)
servisFormu.addEventListener('change', (olay) => {
  if (olay.target === servisDegeri) return
  // Tür değişince eski sayı anlamını yitirir: %10, 10 TL olmasın.
  servisDegeri.value = ''
  servisiOku()
})
servisFormu.addEventListener('submit', (olay) => {
  olay.preventDefault()
  servisDegeri.blur()
})
document
  .querySelectorAll('.kalem-ekle')
  .forEach((d) => d.addEventListener('click', () => kalemPaneli()))
const kisiFormu = bul('kisi-formu') as HTMLFormElement
kisiFormu.addEventListener('submit', (olay) => {
  olay.preventDefault()
  const ad = kisiFormu.elements.namedItem('ad') as HTMLInputElement
  if (dene(bul('kisi-hata'), () => degistir(kisiEkle(hesap, ad.value)))) ad.value = ''
  ad.focus()
})
kisiFormu.addEventListener('input', () => (bul('kisi-hata').textContent = ''))
bul('yeni-hesap').addEventListener('click', () =>
  yeniHesapPaneli(() => {
    ozelServis = false
    servisiYaz()
    location.hash = ''
  }),
)
bul('kart-paylas').addEventListener('click', () => void ozetKartiniPaylas())
bul('kopyala').addEventListener('click', () => void ozetiKopyala())
addEventListener('hashchange', () => {
  ekraniSec()
  document.querySelector<HTMLElement>('.ekran:not([hidden]) :not([hidden]) > h1, .ekran:not([hidden]) > h1')?.focus()
})

dinle(ciz)
servisiYaz()
ekraniSec()

// Capacitor'ı sayfaya APK yerleştirir; tarayıcıda bulunmaz.
if ('Capacitor' in window) {
  // Fişi okuyan parça yalnızca APK'da var.
  bul('bos-baslik').textContent = 'Fişi çek, gerisini bölelim.'
  bul('bos-aciklama').textContent =
    'Kalemler ve fiyatlar fişten gelir. Sen yalnızca kimin ne yediğini seçersin.'
  bul('bos-ekle').textContent = 'Elle yaz'
  bul('bos-ekle').classList.replace('ana', 'baglanti')
  const eklenince = () => {
    servisiYaz()
    location.hash = ''
  }
  for (const [secici, oku] of [['.fis-cek', fisCek], ['.fis-galeri', galeridenOku]] as const) {
    document.querySelectorAll<HTMLElement>(secici).forEach((d) => {
      d.hidden = false
      d.addEventListener('click', () => oku(eklenince))
    })
  }
  void import('./android')
} else {
  anaEkranOnerisi()
  // Geliştirirken önbellek eski kodu göstermesin diye yalnızca yayında açılır.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((e: unknown) => {
      console.warn('İnternetsiz çalışma açılamadı:', e)
    })
  }
}

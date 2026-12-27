// Hakkında paneli, yasal metinler ve fotoğrafı AI'a gönderme izni.
import { el, panelAc } from './arayuz'
import { formYap } from './paneller'

declare const __SURUM__: string

const IZIN = 'bilfeed.ai-izni'
/** Gönderilen veri ya da gönderildiği yer değişirse büyütülür; izin yeniden sorulur. */
const IZIN_SURUMU = 1

const METINLER = {
  gizlilik: 'Gizlilik',
  kosullar: 'Kullanım koşulları',
  lisanslar: 'Açık kaynak lisansları',
}

function izinVar(): boolean {
  try {
    return JSON.parse(localStorage.getItem(IZIN) ?? 'null')?.surum === IZIN_SURUMU
  } catch {
    return false
  }
}

function izniYaz(verildi: boolean): void {
  try {
    if (verildi) {
      const tarih = new Date().toISOString()
      localStorage.setItem(IZIN, JSON.stringify({ surum: IZIN_SURUMU, tarih }))
    } else localStorage.removeItem(IZIN)
  } catch {
    // Saklama kapalıysa izin her seferinde yeniden sorulur.
  }
}

/** Ayrı sayfa olarak da yayınlanan metni panelde açar; arkadaki fiş kaybolmaz. */
async function metniAc(ad: keyof typeof METINLER): Promise<void> {
  const govde = el('div', { class: 'metin' }, el('p', { role: 'status', metin: 'Açılıyor…' }))
  panelAc(METINLER[ad], govde)
  try {
    const yanit = await fetch(`./${ad}.html`)
    if (!yanit.ok) throw new Error(`${ad}.html: ${yanit.status}`)
    const sayfa = new DOMParser().parseFromString(await yanit.text(), 'text/html')
    // Başlık panelin üstünde zaten yazıyor.
    sayfa.querySelector('h1')!.remove()
    govde.replaceChildren(...sayfa.querySelector('main')!.children)
  } catch (e) {
    console.warn('Metin açılamadı:', e)
    govde.replaceChildren(el('p', { metin: 'Metin açılamadı. İnternete bağlanıp yeniden dene.' }))
  }
}

// Metinlerin birbirine verdiği bağlantılar da panelde açılsın.
document.addEventListener('click', (olay) => {
  const adres = (olay.target as Element).closest?.('.panel .metin a')?.getAttribute('href')
  const ad = /^\.\/(\w+)\.html$/.exec(adres ?? '')?.[1]
  if (!ad || !(ad in METINLER)) return
  olay.preventDefault()
  void metniAc(ad as keyof typeof METINLER)
})

const metinDugmesi = (ad: keyof typeof METINLER, metin = METINLER[ad]) =>
  el('button', { type: 'button', metin, 'data-odak': `metin-${ad}`, onclick: () => void metniAc(ad) })

export function hakkindaPaneli(): void {
  const izin = el('div', { class: 'hakkinda' })
  if (izinVar()) {
    izin.append(
      el('p', { class: 'soluk', metin: 'Fiş fotoğrafını AI’a göndermeye izin verdin.' }),
      el('button', {
        type: 'button',
        metin: 'AI iznini geri al',
        onclick: () => {
          izniYaz(false)
          izin.replaceChildren(
            el('p', { role: 'status', metin: 'İzin geri alındı. AI’ı bir daha kullanırsan yeniden sorulur.' }),
          )
        },
      }),
    )
  }
  panelAc(
    'Hakkında',
    el(
      'div',
      { class: 'hakkinda' },
      el('p', { metin: `Bilfeed ${__SURUM__}` }),
      el('p', { metin: 'Hesapların, grupların ve geçmişin yalnızca bu cihazda durur.' }),
      metinDugmesi('gizlilik'),
      metinDugmesi('kosullar'),
      metinDugmesi('lisanslar'),
      izin,
    ),
  )
}

/** İzin daha önce verildiyse hemen, verilmediyse onaylanınca `gonder` çalışır. */
export function izinIste(gonder: () => void): void {
  if (izinVar()) return gonder()
  const onay = (metin: string) => {
    const input = el('input', { type: 'checkbox', onchange: () => guncelle() })
    return { input, kutu: el('label', { class: 'onay' }, input, metin) }
  }
  const yas = onay('18 yaşında ya da daha büyüğüm.')
  const riza = onay(
    'Fişin fotoğrafının ve IP adresimin yurt dışındaki Cloudflare’e, fotoğrafın oradan Google’a gönderilmesine açık rıza veriyorum.',
  )
  const kabul = el('button', { class: 'ana', metin: 'Kabul et ve gönder', disabled: true })
  const guncelle = () => (kabul.disabled = !(yas.input.checked && riza.input.checked))
  const panel = panelAc(
    'AI’a göndermeden önce',
    formYap(
      () => {
        izniYaz(true)
        panel.close()
        gonder()
      },
      el('h3', { metin: 'Bilgilendirme' }),
      el('p', {
        metin:
          'Fotoğraf, fişi okumak için Bilfeed’in Cloudflare’deki aracısından geçip Google Gemini’ye gider. IP adresin yalnızca günlük sınır için sayılır, Google’a iletilmez.',
      }),
      el('p', {
        metin:
          'Google fotoğrafı ürünlerini geliştirmek için kullanabilir ve çalışanları görebilir. Gönderilen fotoğraf geri alınamaz. Üstünde ad, telefon ya da kart numarası varsa gönderme.',
      }),
      metinDugmesi('gizlilik', 'Gizlilik metninin tamamı'),
      el('h3', { metin: 'Açık rıza' }),
      el('p', {
        metin:
          'Verilerin yurt dışında Türkiye’deki kadar korunmayabilir ve haklarını orada kullanman zor olabilir. İzin vermezsen kalemleri elle düzeltebilirsin. Verdiğin izni “Hakkında ve gizlilik” bölümünden geri alabilirsin.',
      }),
      yas.kutu,
      riza.kutu,
      el(
        'div',
        { class: 'dugmeler' },
        el('button', { type: 'button', metin: 'Vazgeç', onclick: () => panel.close() }),
        kabul,
      ),
    ),
  )
  panel.classList.add('izin')
}

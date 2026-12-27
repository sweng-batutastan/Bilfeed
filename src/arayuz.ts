// Ekran parçaları. Metinler textContent ile yazılır; kullanıcı girdisi HTML sayılmaz.
import { GirdiHatasi, RENK_SAYISI } from './duzenle'
import type { Kisi } from './hesap'

type Ozellik = string | number | boolean | ((olay: Event) => void) | undefined

/** `on...` olay dinler, `metin` yazı koyar, kalanlar HTML özniteliğidir. */
export function el<K extends keyof HTMLElementTagNameMap>(
  etiket: K,
  ozellikler: Record<string, Ozellik> = {},
  ...cocuklar: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(etiket)
  for (const [ad, deger] of Object.entries(ozellikler)) {
    if (deger === undefined || deger === false) continue
    if (typeof deger === 'function') e.addEventListener(ad.slice(2), deger)
    else if (ad === 'metin') e.textContent = String(deger)
    else e.setAttribute(ad, deger === true ? '' : String(deger))
  }
  e.append(...cocuklar)
  return e
}

/** Kişinin rengini alt öğelerin kullanacağı --renk değişkeni olarak verir. */
export function renkStili(kisiler: Kisi[], id: string): string {
  const sira = kisiler.findIndex((k) => k.id === id)
  return `--renk: var(--kisi-${(kisiler[sira]?.renk ?? Math.max(sira, 0)) % RENK_SAYISI})`
}

/** Tuval CSS değişkeni okuyamaz; kişinin renginin kendisini verir. */
export function kisiRengi(kisiler: Kisi[], id: string): string {
  const ad = /--kisi-\d+/.exec(renkStili(kisiler, id))![0]
  return getComputedStyle(document.documentElement).getPropertyValue(ad).trim()
}

/** "Mehmet Emin" → "ME", "Ali" → "Al" */
export function basHarfler(ad: string): string {
  const [ilk = '', ikinci] = ad.split(' ')
  if (ikinci) return ([...ilk][0]! + [...ikinci][0]!).toLocaleUpperCase('tr')
  const [a = '', b = ''] = [...ilk]
  return a.toLocaleUpperCase('tr') + b.toLocaleLowerCase('tr')
}

export function rozet(kisiler: Kisi[], kisi: Kisi): HTMLElement {
  return el('span', {
    class: 'rozet',
    style: renkStili(kisiler, kisi.id),
    'aria-hidden': 'true',
    metin: basHarfler(kisi.ad),
  })
}

/**
 * Tutarın kimlere bölündüğünü kişi renkleriyle gösteren şerit.
 * `acikta` kimseye yazılmamış kısımdır, kesik çizgili görünür.
 */
export function bolusSeridi(
  kisiler: Kisi[],
  paylar: { id: string; pay: number }[],
  acikta = 0,
): HTMLElement {
  const dolu = paylar.filter((p) => p.pay > 0)
  return el(
    'span',
    { class: dolu.length ? 'serit' : 'serit bos', 'aria-hidden': 'true' },
    ...dolu.map((p) => el('span', { style: `${renkStili(kisiler, p.id)}; flex-grow: ${p.pay}` })),
    ...(dolu.length && acikta > 0
      ? [el('span', { class: 'acikta', style: `flex-grow: ${acikta}` })]
      : []),
  )
}

/** İşlemi yapar; girdi hatalıysa nedenini gösterip false döner. */
export function dene(hata: HTMLElement, islem: () => void): boolean {
  try {
    islem()
  } catch (e) {
    if (!(e instanceof GirdiHatasi)) throw e
    hata.textContent = e.message
    return false
  }
  hata.textContent = ''
  return true
}

/** iPhone klavyesi sayfayı küçültmez; alttaki panel klavyenin üstünde kalsın diye ölçülür. */
function klavyeyiOlc(): void {
  const v = window.visualViewport
  const pay = v ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0
  document.documentElement.style.setProperty('--klavye', `${Math.round(pay)}px`)
}
window.visualViewport?.addEventListener('resize', klavyeyiOlc)
window.visualViewport?.addEventListener('scroll', klavyeyiOlc)

/** Ekranın altından çıkan cam panel. */
export function panelAc(baslik: string, ...icerik: HTMLElement[]): HTMLDialogElement {
  const acan = (document.activeElement as HTMLElement | null)?.dataset.odak
  const panel = el(
    'dialog',
    { class: 'panel cam', 'aria-label': baslik },
    el(
      'div',
      { class: 'panel-ust' },
      el('h2', { metin: baslik }),
      el('button', {
        type: 'button',
        class: 'kapat',
        'aria-label': 'Kapat',
        metin: '✕',
        onclick: () => panel.close(),
      }),
    ),
    ...icerik,
  )
  panel.addEventListener('close', () => {
    panel.remove()
    // Paneli açan düğme bu arada yeniden çizilmiş olabilir.
    if (acan) document.querySelector<HTMLElement>(`[data-odak="${acan}"]`)?.focus()
  })
  document.body.append(panel)
  panel.showModal()
  return panel
}

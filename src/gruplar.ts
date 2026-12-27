// Kişiler ekranındaki kayıtlı gruplar ve önceki arkadaşlar.
import { basHarfler, dene, el, panelAc } from './arayuz'
import { arkadaslar, grupKaydet, grupSil, tekille, uyeYap, type Grup, type Uye } from './arsiv'
import { durumuDegistir, gecmis, gruplar, hesap } from './durum'
import { adAnahtari, adiDuzelt, kisileriEkle, RENK_SAYISI } from './duzenle'
import { alan, formYap, hataKutusu } from './paneller'

/** Daha uzun liste ekranı doldurur; geri kalanlar grup panelinde görünür. */
const EN_COK_ARKADAS = 12

const uyeRengi = (u: Uye) => `--renk: var(--kisi-${u.renk % RENK_SAYISI})`

export function gruplariCiz(): void {
  const masada = new Set(hesap.kisiler.map((k) => adAnahtari(k.ad)))
  const masadaMi = (u: Uye) => masada.has(adAnahtari(u.ad))
  const kisiSayisi = hesap.kisiler.length

  document.getElementById('gruplar')!.replaceChildren(
    ...gruplar.map((g) => {
      const hepsi = g.uyeler.every(masadaMi)
      return el(
        'li',
        { class: 'grup' },
        el(
          'button',
          {
            type: 'button',
            class: 'grup-ekle',
            'data-odak': `ekle-${g.id}`,
            disabled: hepsi,
            onclick: () =>
              durumuDegistir({ hesap: kisileriEkle(hesap, g.uyeler) }, `${g.ad} masaya eklendi.`),
          },
          el('span', { class: 'kisi-ad', metin: g.ad }),
          el('small', { class: 'kisi-ad', metin: g.uyeler.map((u) => u.ad).join(', ') }),
          el('span', { class: 'grup-durumu', metin: hepsi ? 'Masada' : '+ Ekle' }),
        ),
        el('button', {
          type: 'button',
          class: 'grup-duzenle',
          'data-odak': g.id,
          'aria-label': `${g.ad} grubunu düzenle`,
          metin: '⋯',
          onclick: () => grupPaneli(g),
        }),
      )
    }),
  )
  const kaydet = document.getElementById('grup-kaydet')!
  kaydet.textContent = kisiSayisi > 1 ? 'Masadakileri grup yap' : 'Yeni grup'

  const digerleri = arkadaslar(gecmis, gruplar)
    .filter((u) => !masadaMi(u))
    .slice(0, EN_COK_ARKADAS)
  document.getElementById('arkadaslar-bolumu')!.hidden = digerleri.length === 0
  document.getElementById('arkadaslar')!.replaceChildren(
    ...digerleri.map((u) =>
      el(
        'li',
        {},
        el(
          'button',
          {
            type: 'button',
            class: 'arkadas',
            style: uyeRengi(u),
            'aria-label': `${u.ad} kişisini masaya ekle`,
            onclick: () => durumuDegistir({ hesap: kisileriEkle(hesap, [u]) }),
          },
          el('span', { class: 'rozet', 'aria-hidden': 'true', metin: basHarfler(u.ad) }),
          el('span', { class: 'kisi-ad', metin: u.ad }),
        ),
      ),
    ),
  )
}

/** Grup verilmezse masadakiler seçili olarak yeni grup açılır. */
export function grupPaneli(grup?: Grup): void {
  const masa = uyeYap(hesap.kisiler)
  const secili = new Set((grup?.uyeler ?? masa).map((u) => adAnahtari(u.ad)))
  let adaylar = tekille([...(grup?.uyeler ?? []), ...masa, ...arkadaslar(gecmis, gruplar)])

  const ad = alan('Grubun adı', {
    maxlength: 40,
    value: grup?.ad ?? '',
    placeholder: 'Ev arkadaşları',
    enterkeyhint: 'done',
  })
  const yeniKisi = alan('Listede olmayan biri', {
    maxlength: 30,
    placeholder: 'Bir ad yaz',
    enterkeyhint: 'done',
  })
  const hata = hataKutusu()
  const secimler = el('div', { class: 'secimler', role: 'group', 'aria-label': 'Gruptakiler' })

  function ciz(): void {
    const odak = [...secimler.children].indexOf(document.activeElement!)
    secimler.replaceChildren(
      ...adaylar.map((u) => {
        const anahtar = adAnahtari(u.ad)
        return el(
          'button',
          {
            type: 'button',
            class: 'kisi-sec',
            style: uyeRengi(u),
            'aria-pressed': String(secili.has(anahtar)),
            onclick: () => {
              if (!secili.delete(anahtar)) secili.add(anahtar)
              ciz()
            },
          },
          el('span', { class: 'rozet', 'aria-hidden': 'true', 'data-harf': basHarfler(u.ad) }),
          el('span', { class: 'kisi-ad', metin: u.ad }),
        )
      }),
    )
    if (odak >= 0) (secimler.children[odak] as HTMLElement).focus()
  }

  /** Yazılan ad listede varsa yalnızca seçilir. */
  function kisiyiAl(): void {
    const girilen = adiDuzelt(yeniKisi.input.value)
    if (!girilen) return
    const kullanilan = adaylar.filter((u) => secili.has(adAnahtari(u.ad))).map((u) => u.renk)
    const bos = Array.from({ length: RENK_SAYISI }, (_, r) => r).find((r) => !kullanilan.includes(r))
    adaylar = tekille([...adaylar, { ad: girilen, renk: bos ?? adaylar.length % RENK_SAYISI }])
    secili.add(adAnahtari(girilen))
    yeniKisi.input.value = ''
    ciz()
  }
  yeniKisi.input.addEventListener('keydown', (olay) => {
    if (olay.key !== 'Enter' || !yeniKisi.input.value.trim()) return
    olay.preventDefault()
    kisiyiAl()
  })

  ciz()
  const panel = panelAc(
    grup ? 'Grubu düzenle' : 'Yeni grup',
    formYap(
      () => {
        // "Ekle"ye basılmadan yazılı kalan ad da gruba girer.
        kisiyiAl()
        const uyeler = adaylar.filter((u) => secili.has(adAnahtari(u.ad)))
        const oldu = dene(hata, () =>
          durumuDegistir({ gruplar: grupKaydet(gruplar, ad.input.value, uyeler, grup?.id) }),
        )
        if (oldu) panel.close()
      },
      ad.kutu,
      secimler,
      el(
        'div',
        { class: 'grup-kisi-ekle' },
        yeniKisi.kutu,
        el('button', {
          type: 'button',
          metin: 'Ekle',
          onclick: () => {
            kisiyiAl()
            yeniKisi.input.focus()
          },
        }),
      ),
      hata,
      el(
        'div',
        { class: 'dugmeler' },
        ...(grup
          ? [
              el('button', {
                type: 'button',
                class: 'sil',
                metin: 'Grubu sil',
                onclick: () => {
                  durumuDegistir({ gruplar: grupSil(gruplar, grup.id) }, `${grup.ad} silindi.`)
                  panel.close()
                },
              }),
            ]
          : []),
        el('button', { class: 'ana', metin: 'Kaydet' }),
      ),
    ),
  )
  if (!grup) ad.input.focus()
}

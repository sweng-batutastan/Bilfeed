// Sürümler GitHub Releases'ten okunur. Yeni bir release yayınlanınca site kendiliğinden güncellenir.
const DEPO = 'sweng-batutastan/Bilfeed'
const KAYIT = 'bilfeed-site.surumler'
const ILK_KARARLI = '1.6'

const bul = (id) => document.getElementById(id)

function el(ad, ozellikler = {}, ...cocuklar) {
  const e = Object.assign(document.createElement(ad), ozellikler)
  e.append(...cocuklar)
  return e
}

const tarihYaz = (t) =>
  new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
const boyutYaz = (bayt) =>
  `${(bayt / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} MB`

/** GitHub'ın yanıtından yalnızca APK'sı olan sürümleri, yeniden eskiye sıralı verir. */
function surumleriAyikla(yanit) {
  return yanit
    .flatMap((r) => {
      const apk = r.assets.find((a) => a.name.toLowerCase().endsWith('.apk'))
      if (r.draft || !apk) return []
      return {
        no: r.tag_name.replace(/^v/i, ''),
        deneme: r.prerelease,
        tarih: r.published_at,
        // GitHub bu HTML'i güvenli hâle getirip gönderir.
        notlar: r.body_html ?? '',
        adres: apk.browser_download_url,
        boyut: apk.size,
      }
    })
    .sort((a, b) => b.no.localeCompare(a.no, 'en', { numeric: true }))
}

async function surumleriGetir() {
  try {
    const yanit = await fetch(`https://api.github.com/repos/${DEPO}/releases?per_page=100`, {
      headers: { Accept: 'application/vnd.github.html+json' },
    })
    if (!yanit.ok) throw new Error(`GitHub ${yanit.status} döndürdü`)
    const surumler = surumleriAyikla(await yanit.json())
    try {
      localStorage.setItem(KAYIT, JSON.stringify(surumler))
    } catch {
      // Saklama kapalıysa yalnızca yedek liste olmaz.
    }
    return surumler
  } catch (hata) {
    // GitHub'a ulaşılamazsa ya da saatlik sınır dolarsa son görülen liste gösterilir.
    console.warn('Sürümler alınamadı:', hata)
    try {
      return JSON.parse(localStorage.getItem(KAYIT))
    } catch {
      return null
    }
  }
}

function surumKarti(surum, onerilen) {
  const notlar = el('div', { className: 'notlar' })
  if (surum.notlar) notlar.innerHTML = surum.notlar
  else notlar.append(el('p', { textContent: 'Bu sürüm için not yazılmamış.' }))
  const baslik = el('div', { className: 'surum-baslik' }, el('h2', { textContent: surum.no }))
  if (onerilen) baslik.append(el('span', { className: 'etiket', textContent: 'Önerilen' }))
  if (surum.no === ILK_KARARLI && !surum.deneme) {
    baslik.append(el('span', { className: 'etiket', textContent: 'İlk kararlı sürüm' }))
  }
  if (surum.deneme) baslik.append(el('span', { className: 'etiket deneme', textContent: 'Deneme' }))
  return el(
    'article',
    { className: onerilen ? 'surum onerilen' : 'surum' },
    el(
      'div',
      { className: 'surum-ust' },
      baslik,
      el('p', { textContent: `${tarihYaz(surum.tarih)}, ${boyutYaz(surum.boyut)}` }),
    ),
    notlar,
    el('a', {
      className: 'ana',
      href: surum.adres,
      textContent: 'İndir',
      ariaLabel: `Bilfeed ${surum.no} sürümünü indir`,
    }),
  )
}

function ciz(surumler) {
  if (!surumler?.length) {
    bul('durum').replaceChildren(
      surumler ? 'Henüz yayınlanmış sürüm yok. ' : 'Sürümler şu an alınamadı. ',
      el('a', { href: `https://github.com/${DEPO}/releases`, textContent: 'GitHub sayfasına bak' }),
    )
    return
  }
  const son = surumler.find((s) => !s.deneme)
  bul('durum').textContent = ''
  bul('surumler').replaceChildren(...surumler.map((s) => surumKarti(s, s === son)))
  bul('geri-donus').hidden = surumler.length < 2
  if (!son) return
  bul('son-no').textContent = son.no
  if (son.no === ILK_KARARLI) bul('son-etiket').textContent = 'İlk kararlı sürüm'
  bul('son-tarih').textContent = tarihYaz(son.tarih)
  bul('son-boyut').textContent = boyutYaz(son.boyut)
  bul('son-bilgi').hidden = false
  document.querySelectorAll('.son-indir').forEach((a) => (a.href = son.adres))
}

/** Sekme adresteki #versiyonlar ile seçilir; geri tuşu da böylece çalışır. */
function ekraniSec() {
  const ekran = location.hash === '#versiyonlar' ? 'versiyonlar' : 'ana'
  for (const ad of ['ana', 'versiyonlar']) bul(`${ad}-ekrani`).hidden = ad !== ekran
  document.body.dataset.ekran = ekran
  document.title = ekran === 'ana' ? 'Bilfeed' : 'Versiyonlar - Bilfeed'
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === (ekran === 'ana' ? '' : '#versiyonlar')) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  })
  scrollTo(0, 0)
}

addEventListener('hashchange', () => {
  ekraniSec()
  document.querySelector('.ekran:not([hidden]) h1').focus()
})

ekraniSec()
ciz(await surumleriGetir())

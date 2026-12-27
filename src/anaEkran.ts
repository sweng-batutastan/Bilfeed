// iPhone ve iPad'de Safari'den ana ekrana ekleme önerisi. iOS bunu kendisi sormaz.
import { panelAc } from './arayuz'

const GIZLENDI = 'bilfeed.ana-ekran-gizli'

/** `standalone` yalnızca Safari'nin motorunda vardır; dokunmatik olmayan Mac'e öneri gösterilmez. */
function iosTarayicisi(): boolean {
  return (navigator as { standalone?: boolean }).standalone === false && navigator.maxTouchPoints > 1
}

function gizlendi(): boolean {
  try {
    return localStorage.getItem(GIZLENDI) !== null
  } catch {
    return false
  }
}

export function anaEkranOnerisi(): void {
  if (!iosTarayicisi() || gizlendi()) return
  const oneri = document.getElementById('ana-ekran')!
  const adimlar = document.getElementById('ana-ekran-adimlari') as HTMLTemplateElement
  document.getElementById('ana-ekran-goster')!.addEventListener('click', () => {
    const kopya = adimlar.content.cloneNode(true) as DocumentFragment
    panelAc('Ana ekrana ekle', ...([...kopya.children] as HTMLElement[]))
  })
  document.getElementById('ana-ekran-gizle')!.addEventListener('click', () => {
    oneri.hidden = true
    try {
      localStorage.setItem(GIZLENDI, '1')
    } catch {
      // Saklama kapalıysa öneri bir sonraki açılışta yeniden görünür.
    }
  })
  oneri.hidden = false
}

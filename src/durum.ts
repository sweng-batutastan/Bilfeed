// Açık hesabın tek kaynağı. Her değişiklik cihaza kaydedilir ve ekrana bildirilir.
import { bosHesap } from './duzenle'
import type { Hesap } from './hesap'
import { hesabiOku, hesabiSakla } from './sakla'

export let hesap: Hesap = hesabiOku() ?? bosHesap()
/** Son silme; bir sonraki değişikliğe kadar geri alınabilir. */
export let silinen: { mesaj: string; onceki: Hesap } | null = null
export let saklandi = true

let bildir = () => {}

export function dinle(ciz: () => void): void {
  bildir = ciz
}

function uygula(yeni: Hesap): void {
  hesap = yeni
  saklandi = hesabiSakla(hesap)
  bildir()
}

export function degistir(yeni: Hesap): void {
  silinen = null
  uygula(yeni)
}

export function sil(mesaj: string, yeni: Hesap): void {
  silinen = { mesaj, onceki: hesap }
  uygula(yeni)
}

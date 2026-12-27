// Uygulamadaki verinin tek kaynağı. Her değişiklik cihaza kaydedilir ve ekrana bildirilir.
import type { GecmisHesap, Grup } from './arsiv'
import { bosHesap } from './duzenle'
import type { Hesap } from './hesap'
import { gecmisiOku, gecmisiSakla, gruplariOku, gruplariSakla, hesabiOku, hesabiSakla } from './sakla'

interface Durum {
  hesap: Hesap
  gecmis: GecmisHesap[]
  gruplar: Grup[]
}

export let hesap: Hesap
export let gecmis: GecmisHesap[]
export let gruplar: Grup[]
/** Son silme; bir sonraki değişikliğe kadar geri alınabilir. */
export let silinen: { mesaj: string; onceki: Durum } | null = null
export let saklandi = true

let bildir = () => {}

/** Cihazdaki kaydı okur. Tarayıcıda başka bir sekme değiştirince de çağrılır. */
export function yenidenOku(): void {
  hesap = hesabiOku() ?? bosHesap()
  gecmis = gecmisiOku()
  gruplar = gruplariOku()
  silinen = null
}
yenidenOku()

export function dinle(ciz: () => void): void {
  bildir = ciz
}

function uygula(yeni: Partial<Durum>): void {
  if (yeni.hesap) hesap = yeni.hesap
  if (yeni.gecmis) gecmis = yeni.gecmis
  if (yeni.gruplar) gruplar = yeni.gruplar
  // Geçmiş yazılamazsa açık hesabın cihazdaki kaydına dokunulmaz; yoksa eski hesap kaybolurdu.
  saklandi =
    (!yeni.gecmis || gecmisiSakla(gecmis)) &&
    (!yeni.gruplar || gruplariSakla(gruplar)) &&
    hesabiSakla(hesap)
  bildir()
}

export function degistir(yeni: Hesap): void {
  silinen = null
  uygula({ hesap: yeni })
}

/** `mesaj` verilirse ekranda "Geri al" düğmesiyle gösterilir. */
export function durumuDegistir(yeni: Partial<Durum>, mesaj?: string): void {
  silinen = mesaj ? { mesaj, onceki: { hesap, gecmis, gruplar } } : null
  uygula(yeni)
}

export function sil(mesaj: string, yeni: Hesap): void {
  durumuDegistir({ hesap: yeni }, mesaj)
}

export function geriAl(): void {
  if (silinen) durumuDegistir(silinen.onceki)
}

// Paylaşım kartındaki yazılar.
import type { Hesap } from './hesap'

/** Metni en çok `enCok` satıra böler; sığmayan son satır "…" ile biter. */
export function satirlaraBol(
  metin: string,
  en: number,
  enCok: number,
  olc: (metin: string) => number,
): string[] {
  const kisalt = (satir: string) => {
    if (olc(satir) <= en) return satir
    const harfler = [...satir]
    while (harfler.length > 1 && olc(`${harfler.join('').trimEnd()}…`) > en) harfler.pop()
    return `${harfler.join('').trimEnd()}…`
  }
  const kelimeler = metin.split(/\s+/).filter(Boolean)
  const satirlar: string[] = []
  while (kelimeler.length) {
    if (satirlar.length === enCok - 1) {
      satirlar.push(kisalt(kelimeler.join(' ')))
      break
    }
    let satir = kelimeler.shift()!
    while (kelimeler.length && olc(`${satir} ${kelimeler[0]}`) <= en) satir += ` ${kelimeler.shift()}`
    satirlar.push(kisalt(satir))
  }
  return satirlar
}

/** Kişinin payı olan kalemler, fişteki sırayla: "Adana, Ayran" */
export function yedikleri(hesap: Hesap, kisiId: string): string {
  return hesap.kalemler
    .filter((k) => k.kisiler.includes(kisiId))
    .map((k) => k.ad)
    .join(', ')
}

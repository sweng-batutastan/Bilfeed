// Bütün tutarlar tam sayı kuruştur: 150,50 TL = 15050.

/** Tek bir tutar için üst sınır: 1.000.000,00 TL. */
export const EN_BUYUK_TUTAR = 100_000_000

/**
 * Kullanıcının yazdığı tutarı kuruşa çevirir; geçersizse null döner.
 * Kuruş virgülle ya da noktayla yazılabilir: "150,5" ve "150.50" geçerlidir.
 * Noktadan sonra üç hane varsa nokta binlik ayırıcıdır: "1.250" = 1250 TL.
 */
export function kurusaCevir(metin: string): number | null {
  const m = metin.trim()
  const eslesme =
    /^(\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(m) ?? /^(\d+)(?:[.,](\d{1,2}))?$/.exec(m)
  if (!eslesme) return null

  // Ondalık sayıyla çarpma yapılmaz; lira ve kuruş ayrı ayrı tam sayı okunur.
  const lira = Number(eslesme[1]!.replaceAll('.', ''))
  const kurus = Number((eslesme[2] ?? '').padEnd(2, '0'))
  const toplam = lira * 100 + kurus
  return toplam <= EN_BUYUK_TUTAR ? toplam : null
}

/** 125050 → "1.250,50" */
export function tutarYaz(kurus: number): string {
  const lira = String(Math.floor(kurus / 100)).replace(/\B(?=(\d{3})+$)/g, '.')
  return `${lira},${String(kurus % 100).padStart(2, '0')}`
}

/** 125050 → "1.250,50 TL" */
export const tlYaz = (kurus: number) => `${tutarYaz(kurus)} TL`

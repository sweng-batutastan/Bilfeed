// Yalnızca APK içinde yüklenir: geri tuşu, telefonun içindeki yazı okuyucu ve paylaşma menüsü.
import { App } from '@capacitor/app'
import { registerPlugin } from '@capacitor/core'
import type { YaziParcasi } from './fis'

interface FisOkuyucu {
  oku(girdi: { resim: string }): Promise<{ parcalar: YaziParcasi[] }>
}

const okuyucu = registerPlugin<FisOkuyucu>('FisOkuyucu')

/** Resim base64 JPEG'dir. Telefonun içinde, android/ altındaki FisOkuyucu.java okur. */
export async function yaziyiOku(resim: string): Promise<YaziParcasi[]> {
  return (await okuyucu.oku({ resim })).parcalar
}

interface KartPaylasici {
  paylas(girdi: { resim: string }): Promise<void>
}

const paylasici = registerPlugin<KartPaylasici>('KartPaylasici')

/** Resim base64 PNG'dir. Telefonun paylaşma menüsünü açar. */
export const resmiPaylas = (resim: string) => paylasici.paylas({ resim })

void App.addListener('backButton', () => {
  // Kamera ekranının üstünde panel açıksa önce panel kapanır.
  const panel = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)
  if (panel) panel.close()
  else if (location.hash) location.hash = ''
  else void App.minimizeApp()
})

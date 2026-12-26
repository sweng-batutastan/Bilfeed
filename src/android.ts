// Yalnızca APK içinde yüklenir: geri tuşu ve telefonun içindeki yazı okuyucu.
import { App } from '@capacitor/app'
import { registerPlugin } from '@capacitor/core'
import type { YaziParcasi } from './fis'

interface FisOkuyucu {
  oku(girdi: { resim: string }): Promise<{ parcalar: YaziParcasi[] }>
}

const okuyucu = registerPlugin<FisOkuyucu>('FisOkuyucu')

/** Resim base64 JPEG'dir. Fotoğraf telefondan çıkmaz; android/ içindeki FisOkuyucu.java okur. */
export async function yaziyiOku(resim: string): Promise<YaziParcasi[]> {
  return (await okuyucu.oku({ resim })).parcalar
}

void App.addListener('backButton', () => {
  const panel = document.querySelector<HTMLDialogElement>('dialog[open]')
  if (panel) panel.close()
  else if (location.hash) location.hash = ''
  else void App.minimizeApp()
})

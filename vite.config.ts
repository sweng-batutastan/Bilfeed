import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import paket from './package.json' with { type: 'json' }

/** Derleme bitince bütün çıktı dosyalarını önbelleğe alan sw.js'i üretir. */
function internetsizCalisma(): Plugin {
  let kok = ''
  let cikti = ''
  return {
    name: 'bilfeed-internetsiz',
    apply: 'build',
    configResolved(ayar) {
      kok = ayar.root
      cikti = join(ayar.root, ayar.build.outDir)
    },
    closeBundle() {
      const sablon = readFileSync(join(kok, 'sw.sablon.js'), 'utf8')
      const dosyalar = readdirSync(cikti, { recursive: true, withFileTypes: true })
        .filter((d) => d.isFile() && d.name !== 'sw.js')
        .map((d) => join(d.parentPath, d.name).slice(cikti.length + 1).replaceAll('\\', '/'))
        .sort()
      // Herhangi bir dosya değişirse sürüm değişir ve telefonlar yeni sürümü alır.
      const ozet = createHash('sha256').update(sablon)
      for (const d of dosyalar) ozet.update(d).update(readFileSync(join(cikti, d)))
      writeFileSync(
        join(cikti, 'sw.js'),
        sablon
          .replace('__DOSYALAR__', JSON.stringify(dosyalar))
          .replace('__SURUM__', ozet.digest('hex').slice(0, 12)),
      )
    },
  }
}

export default defineConfig({
  // Göreli yollar: aynı derleme hem GitHub Pages alt klasöründe hem APK içinde çalışır.
  base: './',
  plugins: [internetsizCalisma()],
  // Hakkında panelinde yazan sürüm: 1.6.0 → 1.6
  define: { __SURUM__: JSON.stringify(paket.version.replace(/\.0$/, '')) },
  build: {
    rolldownOptions: {
      input: ['index.html', 'gizlilik.html', 'kosullar.html', 'lisanslar.html'],
    },
  },
})

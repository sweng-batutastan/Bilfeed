// Yayındaki Worker'a örnek fişi okutur: npm run dene https://bilfeed-fis.ADIN.workers.dev
import { readFile } from 'node:fs/promises'

const adres = process.argv[2]
if (!adres?.startsWith('https://')) {
  console.error('Adresi yaz: npm run dene https://bilfeed-fis.ADIN.workers.dev')
  process.exit(1)
}
const basla = Date.now()
const yanit = await fetch(adres, {
  method: 'POST',
  headers: { Origin: 'https://localhost', 'Content-Type': 'image/jpeg' },
  body: await readFile(new URL('ornek-fis.jpg', import.meta.url)),
})
const metin = await yanit.text()
console.log(`${yanit.ok ? 'ÇALIŞIYOR' : 'HATA'} (${yanit.status}, ${((Date.now() - basla) / 1000).toFixed(1)} sn)`)
try {
  console.log(JSON.stringify(JSON.parse(metin), null, 2))
} catch {
  console.log(metin.slice(0, 500))
}
if (!yanit.ok) process.exitCode = 1

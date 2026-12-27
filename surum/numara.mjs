// Sürüm numarasını okur, yayınlanmamış yeni bir sürümse yayına hazır mı diye bakar.
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'

const GRADLE = 'android/app/build.gradle'
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' })

function oku(gradle) {
  const surum = gradle.match(/^\s*versionName\s+"(\d+(?:\.\d+){1,2})"/m)?.[1]
  const kod = Number(gradle.match(/^\s*versionCode\s+(\d+)/m)?.[1])
  if (!surum || !kod) dur(`${GRADLE} içinde versionName ya da versionCode okunamadı.`)
  return { surum, kod }
}

function dur(mesaj) {
  console.error(`::error::${mesaj}`)
  process.exit(1)
}

const { surum, kod } = oku(readFileSync(GRADLE, 'utf8'))
const etiketler = git('tag', '--list', 'v*', '--sort=-v:refname').split('\n').filter(Boolean)
const yeni = !etiketler.includes(`v${surum}`)

if (yeni) {
  const paket = JSON.parse(readFileSync('package.json', 'utf8')).version
  const beklenen = surum.split('.').length === 2 ? `${surum}.0` : surum
  if (paket !== beklenen) dur(`package.json sürümü ${paket}, ${beklenen} olmalı.`)

  const not = `surum-notlari/${surum}.md`
  if (!existsSync(not) || !readFileSync(not, 'utf8').trim()) dur(`${not} yok ya da boş.`)

  // Android, versionCode büyümezse güncellemeyi kurmaz.
  if (etiketler[0]) {
    const son = oku(git('show', `${etiketler[0]}:${GRADLE}`))
    if (kod <= son.kod) dur(`versionCode ${kod}, ${etiketler[0]} sürümündeki ${son.kod} değerinden büyük olmalı.`)
  }
}

console.log(yeni ? `Yeni sürüm: ${surum} (${kod})` : `${surum} zaten yayında, yeni sürüm çıkmayacak.`)
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `surum=${surum}\nkod=${kod}\nyeni=${yeni}\n`)
}

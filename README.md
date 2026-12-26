# Bilfeed

Arkadaş grupları için hesap bölme uygulaması. Fişi çek, her kalemi kimin yediğini seç, kimin ne ödeyeceğini gör ve özeti WhatsApp'a yapıştır.

- Fiş önce telefonun içinde okunur. Okunanlar toplamı tutmazsa istersen AI'a okutabilirsin; fotoğraf ancak o düğmeye basınca Google'a gider.
- Hesap yalnızca cihazda saklanır, internetsiz de çalışır.
- Fiş çekme yalnızca Android uygulamasında var. Web sürümünde kalemler elle yazılır.

## Geliştirme

```sh
npm install
npm run dev     # tarayıcıda aç
npm test        # testler
npm run build   # web sürümünü derle
```

## AI ile okuma

Uygulama Gemini'ye [`sunucu/`](sunucu/) içindeki Cloudflare Worker üzerinden ulaşır. Worker'ın adresi `src/aiFis.ts` içindeki `AI_ADRESI` değeridir; boş bırakılırsa AI düğmesi görünmez.

## Android

JDK 21 ve Android SDK gerekir. SDK'nın yerini `android/local.properties` dosyasında `sdk.dir` ile belirt.

```sh
npm run android
cd android
./gradlew assembleRelease
```

Çıkan APK imzasızdır. İmza anahtarı bu depoda yoktur ve hiçbir zaman eklenmemelidir.

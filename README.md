# Bilfeed

Arkadaş grupları için hesap bölme uygulaması. Fişi çek, her kalemi kimin yediğini seç, kimin ne ödeyeceğini gör ve özet kartını WhatsApp'ta paylaş.

- Fiş önce telefonun içinde okunur. Fotoğraf telefondan çıkmaz.
- Sık bölüştüğün kişileri grup olarak kaydet, masaya tek dokunuşla ekle.
- Biten hesaplar tarihi ve yeriyle Geçmiş'te durur.
- Her şey yalnızca cihazda saklanır, internetsiz de çalışır.
- Fiş çekme yalnızca Android uygulamasında var. Web sürümünde kalemler elle yazılır.
- iPhone'da https://sweng-batutastan.github.io/Bilfeed/uygulama/ adresi Safari'de açılıp ana ekrana eklenir.

## Geliştirme

```sh
npm install
npm run dev     # tarayıcıda aç
npm test        # testler
npm run build   # web sürümünü derle
```

`main` dalına giren her değişiklikte [`web.yml`](.github/workflows/web.yml) web sürümünü derler ve `gh-pages` dalındaki `uygulama/` klasörüne koyar. O klasör elle değiştirilmez; dalın kalanı indirme sitesidir.

## AI ile okuma

1.6'da kapalıdır: ücretsiz Gemini'nin koşulları kişisel veri gönderilmesine izin vermez. Yeniden açmadan önce `gizlilik.html` ve `kosullar.html` güncellenmelidir.

Uygulama Gemini'ye [`sunucu/`](sunucu/) içindeki Cloudflare Worker üzerinden ulaşır. Worker'ın adresi `src/aiFis.ts` içindeki `AI_ADRESI` değeridir; boş bırakılırsa AI düğmesi görünmez.

Düğmeye ilk basışta uygulama açık rıza ve 18 yaş onayı ister (`src/hakkinda.ts`). Gönderilen veri ya da gönderildiği yer değişirse oradaki `IZIN_SURUMU` büyütülür ki izin yeniden sorulsun.

## Gizlilik, koşullar ve lisanslar

Metinler `gizlilik.html`, `kosullar.html` ve `lisanslar.html` dosyalarındadır. Uygulama onları panelde gösterir, site de `uygulama/` altındaki aynı sayfalara bağlanır. Uygulamanın sakladığı ya da gönderdiği veri değişirse gizlilik metni de aynı değişiklikte güncellenmelidir.

## Android

JDK 21 ve Android SDK gerekir. SDK'nın yerini `android/local.properties` dosyasında `sdk.dir` ile belirt.

```sh
npm run android
cd android
./gradlew assembleRelease
```

Çıkan APK imzasızdır. İmza anahtarı bu depoda yoktur ve hiçbir zaman eklenmemelidir.

## Yeni sürüm çıkarma

1. `android/app/build.gradle` içinde `versionName` ve `versionCode` değerini, `package.json` içinde `version` değerini büyüt.
2. Yenilikleri Türkçe olarak `surum-notlari/<sürüm>.md` dosyasına yaz.
3. `main` dalına birleştir.

Gerisini GitHub Actions yapar ([`surum.yml`](.github/workflows/surum.yml)): APK'yı derler, `imzalama` ortamındaki onaydan sonra imzalar, imzanın önceki sürümlerle aynı olduğunu doğrular ve ön sürüm olarak yayınlar. Telefonda denedikten sonra sürümün "pre-release" işaretini GitHub'da kaldır. Sürüm numarası değişmeyen birleştirmeler yayın çıkarmaz.

Anahtar ve şifre yalnızca `imzalama` ortamının gizli alanlarında durur (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`). Anahtarı yayın yapmadan denemek için Actions sayfasında "Sürüm" işini `main` dalında elle çalıştır.

# Bilfeed sunucusu

Telefonun okuyamadığı fişi Gemini'ye okutan Cloudflare Worker. Gemini anahtarı uygulamada ya da bu depoda değil, Cloudflare'in gizli değişkeninde durur.

```sh
npm install
npx wrangler login
npm run yayinla     # Worker'ı yayınlar ve adresini yazar
npm run anahtar     # Gemini anahtarını sorar; yazılan ekranda görünmez
npm run dene https://bilfeed-fis.ADIN.workers.dev
```

- Adres herkese açıktır. Kötüye kullanıma karşı günlük okuma sayısı `wrangler.jsonc` içindeki `GUNLUK_SINIR` (herkes) ve `KISI_SINIRI` (tek bağlantı) ile sınırlıdır. Sayaç Türkiye saatiyle 03.00'te sıfırlanır.
- Avrupa Ekonomik Alanı, Birleşik Krallık ve İsviçre'den gelen istekler geri çevrilir: Google ücretsiz Gemini'nin orada sunulmasına izin vermez.
- Fotoğraf saklanmaz, günlüğe yazılmaz. Sınır için bağlantı adresleri sayılır ve ertesi günkü ilk okumada silinir.
- Hataların nedeni `npm run gunluk` ile ya da Cloudflare panelindeki Logs sekmesinde görünür.
- `npm test`, Worker'ı bilgisayarda çalıştırır ve Google'ın yerine sahte cevap verir.

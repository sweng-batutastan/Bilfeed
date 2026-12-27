#!/usr/bin/env bash
# APK doğru anahtarla mı imzalı, içindeki sürüm beklenen mi? SURUM ve KOD ortamdan gelir.
set -euo pipefail
. "$(dirname "$0")/ortak.sh"

# Yayındaki bütün sürümlerin imza sertifikası. Değişirse telefonlar güncellemeyi reddeder.
SERTIFIKA=2f66b259b5a496e954700307973cdb17575fc08268951a329ff15c59a1ba9c8c

apk=$1
imza=$(apksigner verify --print-certs "$apk") || dur "APK'nın imzası geçersiz."
sertifikalar=$(sed -n 's/^.*certificate SHA-256 digest: //p' <<<"$imza" | sort -u)
[ "$sertifikalar" = "$SERTIFIKA" ] || dur "APK başka bir anahtarla imzalanmış."

bilgi=$(aapt2 dump badging "$apk")
paket=$(sed -n "s/^package: name='\([^']*\)' versionCode='\([^']*\)' versionName='\([^']*\)'.*/\1 \2 \3/p" <<<"$bilgi")
[ "$paket" = "com.bilfeed.app $KOD $SURUM" ] || dur "APK'nın içindeki sürüm beklenenden farklı: $paket"
echo "İmza ve sürüm doğru: $paket"

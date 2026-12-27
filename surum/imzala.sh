#!/usr/bin/env bash
# İmzasız APK'yı imzalar. Anahtar (base64) ve şifre GitHub'ın gizli alanından, ortam değişkeniyle gelir.
set -euo pipefail
. "$(dirname "$0")/ortak.sh"

[ -n "${IMZA_ANAHTARI:-}" ] || dur "IMZA_ANAHTARI, GitHub'daki imza ortamına eklenmemiş."
[ -n "${IMZA_SIFRESI:-}" ] || dur "IMZA_SIFRESI, GitHub'daki imza ortamına eklenmemiş."

umask 077
gecici=$(mktemp -d)
trap 'rm -rf "$gecici"' EXIT
printf %s "$IMZA_ANAHTARI" | tr -d '[:space:]' | base64 -d >"$gecici/anahtar.jks" \
  || dur "IMZA_ANAHTARI base64 olarak okunamadı."
unset IMZA_ANAHTARI

apksigner sign --ks "$gecici/anahtar.jks" --ks-key-alias bilfeed \
  --ks-pass env:IMZA_SIFRESI --out "$2" "$1" \
  || dur "İmzalanamadı. Anahtar ya da şifre yanlış olabilir."
unset IMZA_SIFRESI

bash "$(dirname "$0")/denetle.sh" "$2"

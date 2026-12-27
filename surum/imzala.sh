#!/usr/bin/env bash
# İmzasız APK'yı imzalar. Anahtar (base64) ve şifre GitHub'ın gizli alanından, ortam değişkeniyle gelir.
set -euo pipefail
. "$(dirname "$0")/ortak.sh"

[ -n "${KEYSTORE_BASE64:-}" ] || dur "KEYSTORE_BASE64, GitHub'daki imzalama ortamına eklenmemiş."
[ -n "${KEYSTORE_PASSWORD:-}" ] || dur "KEYSTORE_PASSWORD, GitHub'daki imzalama ortamına eklenmemiş."

umask 077
gecici=$(mktemp -d)
trap 'rm -rf "$gecici"' EXIT
printf %s "$KEYSTORE_BASE64" | tr -d '[:space:]' | base64 -d >"$gecici/anahtar.jks" \
  || dur "KEYSTORE_BASE64 base64 olarak okunamadı."
unset KEYSTORE_BASE64

apksigner sign --ks "$gecici/anahtar.jks" --ks-key-alias bilfeed \
  --ks-pass env:KEYSTORE_PASSWORD --out "$2" "$1" \
  || dur "İmzalanamadı. Anahtar ya da şifre yanlış olabilir."
unset KEYSTORE_PASSWORD

bash "$(dirname "$0")/denetle.sh" "$2"

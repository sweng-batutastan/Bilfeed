# Android araçlarını bulur; diğer betikler bunu içeri alır.
if [ -n "${ANDROID_HOME:-}" ]; then
  PATH="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1):$PATH"
fi

dur() {
  echo "::error::$1" >&2
  exit 1
}

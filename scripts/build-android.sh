#!/usr/bin/env bash
# Build the Android APK (WebView wrapper around dist/).
# Needs: JDK 17+, Android build-tools (aapt2, d8, zipalign, apksigner) and a platform android.jar.
# Env: ANDROID_HOME (or BT + PLATFORM_JAR), JAVA_HOME, KEYSTORE (default ~/.android/debug.keystore),
#      KEY_ALIAS (default androiddebugkey), KEY_PASS (default android), OUT (default Carmesim.apk)
#
# IMPORTANT: updates must be signed with the SAME key as the installed APK,
# otherwise Android refuses the update and the local save can be lost.
# Never commit a keystore to the repository.
set -euo pipefail
cd "$(dirname "$0")/.."
BT="${BT:-${ANDROID_HOME:?set ANDROID_HOME or BT}/build-tools/34.0.0}"
PLATFORM_JAR="${PLATFORM_JAR:-$ANDROID_HOME/platforms/android-34/android.jar}"
JAVAC="${JAVA_HOME:+$JAVA_HOME/bin/}javac"
KEYSTORE="${KEYSTORE:-$HOME/.android/debug.keystore}"
OUT="${OUT:-Carmesim.apk}"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT

node scripts/prepare.mjs
mkdir -p "$WORK/assets" "$WORK/classes" "$WORK/dex"
cp -r dist/. "$WORK/assets/"

"$BT/aapt2" compile --dir android/app/res -o "$WORK/compiled.zip"
"$BT/aapt2" link -o "$WORK/unsigned.apk" -I "$PLATFORM_JAR" \
  --manifest android/app/AndroidManifest.xml -A "$WORK/assets" "$WORK/compiled.zip"
"$JAVAC" -source 17 -target 17 -cp "$PLATFORM_JAR" -d "$WORK/classes" \
  android/app/src/io/github/malorgio/carmesim/MainActivity.java
"$BT/d8" --lib "$PLATFORM_JAR" --output "$WORK/dex" "$WORK"/classes/io/github/malorgio/carmesim/*.class
(cd "$WORK/dex" && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
"$BT/apksigner" sign --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --ks "$KEYSTORE" --ks-key-alias "${KEY_ALIAS:-androiddebugkey}" \
  --ks-pass "pass:${KEY_PASS:-android}" --key-pass "pass:${KEY_PASS:-android}" \
  --out "$OUT" "$WORK/aligned.apk"
"$BT/apksigner" verify "$OUT"
echo "APK ready: $OUT"

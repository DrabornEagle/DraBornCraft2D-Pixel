#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Provide Android SDK location}"
: "${STORE_FILE:?Set STORE_FILE to an absolute path outside the repository}"
: "${STORE_PASSWORD_FILE:?Set STORE_PASSWORD_FILE to a file containing only the password}"
BT=${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}
API=${PLATFORM_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
OUT=android/out
npm run build
rm -rf "$OUT"
mkdir -p "$OUT"/{res/drawable-nodpi,assets/client,classes,dex}
cp web/art/icon.png "$OUT/res/drawable-nodpi/"
cp -R dist/. "$OUT/assets/client/"
rm "$OUT/assets/client/art/full-hd.png" "$OUT/assets/client/sw.js"
"$BT/aapt2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$BT/aapt2" link -I "$API" --manifest android/AndroidManifest.xml -A "$OUT/assets" -o "$OUT/base.apk" "$OUT/res.zip"
if test -n "${ECJ:-}";then
 java -jar "$ECJ" -1.8 -encoding UTF-8 -bootclasspath "$API:$BT/core-lambda-stubs.jar" -d "$OUT/classes" android/*.java
else
 javac --release 8 -encoding UTF-8 -classpath "$API" -d "$OUT/classes" android/*.java
fi
"$BT/d8" --lib "$API" --min-api 26 --output "$OUT/dex" "$OUT"/classes/com/draborneagle/craftpixel/*.class
(cd "$OUT/dex" && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"
APK="$OUT/DraBornCraft2D-Pixel.apk"
"$BT/apksigner" sign --ks "$STORE_FILE" --ks-key-alias draborncraft2d --ks-pass "file:$STORE_PASSWORD_FILE" --out "$APK" "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$APK"
"$BT/aapt" dump badging "$APK" | head -n 12
sha256sum "$APK"
